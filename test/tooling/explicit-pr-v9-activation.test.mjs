import assert from "node:assert/strict";
import { mkdir, rename } from "node:fs/promises";
import { Buffer } from "node:buffer";
import { execFileSync } from "node:child_process";
import Module, { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";

const require = createRequire(import.meta.url);
const { createPr108ProductionFixture } = require("../../test-dist/test/helpers/pr108-production-fixture.js");
const sourceRoot = require.resolve("../../test-dist/src/composition/extension.js").split("/composition/extension.js")[0]+"/";
const noop = ()=>{};
const disposable = {dispose:noop};
const event = ()=>disposable;
const decorate = ()=>({dispose:noop});
const makeUri = file=>({scheme:"file",authority:"",query:"",fragment:"",path:file,fsPath:file,toString:()=>pathToFileURL(file).href});
const currentCommand = "reviewRange.selectContext";
const repoId = "github.com/ssaattww/revmem";
const barrier = () => {let release; const pending = new Promise(resolve=>{release=resolve;});return {release,pending};};
const Memento = class {
  values = new Map();
  get(key,fallback) {return this.values.has(key)?this.values.get(key):fallback;}
  async update(key,value) {this.values.set(key,value);}
  keys() {return [...this.values.keys()];}
};
class Emitter {
  listeners = new Set();
  event = listener => {this.listeners.add(listener);return {dispose:()=>this.listeners.delete(listener)};};
  fire(value) {for(const listener of this.listeners) listener(value);}
  dispose() {this.listeners.clear();}
}
const install = async ({root,storage,preferences,choose})=>{
  const commands = new Map(), views = new Map(), messages = [];
  const activeEditor = new Emitter();
  const uri = makeUri(path.join(root,"src","example.ts"));
  const folder = {uri:makeUri(root),name:"fixture",index:0};
  const document = {uri,isClosed:false,encoding:"utf8",lineCount:3,languageId:"typescript",
    getText:()=>"fixture\n",lineAt:()=>({text:"fixture",range:{start:{character:0},end:{character:7}}})};
  const vscode = {
    Uri:{file:makeUri,parse:value=>makeUri(fileURLToPath(value)),joinPath:(base,...parts)=>makeUri(path.join(base.fsPath,...parts))},
    EventEmitter:Emitter, Disposable:class {constructor(dispose){this.dispose=dispose;}}, StatusBarAlignment:{Left:1,Right:2}, ExtensionMode:{Production:1,Test:3},
    TreeItemCollapsibleState:{None:0,Collapsed:1,Expanded:2}, DecorationRangeBehavior:{ClosedClosed:0}, OverviewRulerLane:{Right:4},
    ThemeColor:class {},ThemeIcon:class {},TreeItem:class {},RelativePattern:class {},MarkdownString:class {},
    TabInputTextDiff:class {},TabInputText:class {},
    CancellationTokenSource:class {
      changed = new Emitter();
      token = {isCancellationRequested:false,onCancellationRequested:this.changed.event};
      cancel(){this.token.isCancellationRequested=true;this.changed.fire();}
      dispose(){this.changed.dispose();}
    },
    window:{
      activeTextEditor:{document},visibleTextEditors:[],tabGroups:{activeTabGroup:{},onDidChangeTabs:event,onDidChangeTabGroups:event},
      onDidChangeActiveTextEditor:activeEditor.event,onDidChangeVisibleTextEditors:event,onDidChangeTextEditorSelection:event,
      createTextEditorDecorationType:decorate, createStatusBarItem:()=>({show:noop,hide:noop,dispose:noop}),
      createOutputChannel:()=>({appendLine:noop,show:noop,dispose:noop,append:noop,clear:noop}),
      registerTreeDataProvider:(id,provider)=>{views.set(id,provider);return disposable;},
      createTreeView:(id,{treeDataProvider})=>{views.set(id,treeDataProvider);return {...disposable,visible:true,onDidChangeVisibility:event,onDidChangeSelection:event};},
      showErrorMessage:async message=>{messages.push(message);},showInformationMessage:async()=>undefined,
      showWarningMessage:async()=>undefined,showQuickPick:choose,
    },
    workspace:{
      workspaceFolders:[folder],textDocuments:[],getWorkspaceFolder:target=>target.fsPath.startsWith(root+path.sep)?folder:undefined,
      onDidChangeConfiguration:event,onDidChangeWorkspaceFolders:event,onDidChangeTextDocument:event,
      onDidOpenTextDocument:event,onDidCloseTextDocument:event,onDidSaveTextDocument:event,
      getConfiguration:()=>({get:(_key,fallback)=>fallback,update:async()=>undefined}),
      createFileSystemWatcher:()=>({...disposable,onDidCreate:event,onDidDelete:event,onDidChange:event}),
      registerTextDocumentContentProvider:event,decode:async bytes=>Buffer.from(bytes).toString("utf8"),
    },
    commands:{registerCommand:(id,callback)=>{commands.set(id,callback);return disposable;},
      executeCommand:async(id,...args)=>commands.get(id)?.(...args)},
    authentication:{getSession:async()=>undefined},
  };
  for(const filename of Object.keys(require.cache)) if(filename.startsWith(sourceRoot)) delete require.cache[filename];
  const original=Module._load;
  Module._load=(name,...args)=>name==="vscode"?vscode:original.call(Module,name,...args);
  const context={subscriptions:[],extensionMode:3,extensionUri:makeUri(process.cwd()),workspaceState:preferences,globalState:new Memento(),globalStorageUri:makeUri(storage),storageUri:makeUri(path.join(path.dirname(root),"workspace-state"))};
  let entry,api;
  try {
    entry=require("../../test-dist/src/composition/extension.js");
    api=await entry.activate(context);
  } catch(error) {
    await delay(250);
    throw error;
  } finally {Module._load=original;}
  assert.ok(commands.has(currentCommand),"actual activation must register selection");
  await api.drainCurrentContextStartupForTest();
  return {api,commands,views,messages,preferences, switchTo(file,scheme="file"){
    vscode.window.activeTextEditor={document:{...document,uri:{...makeUri(file),scheme}}};
    activeEditor.fire(vscode.window.activeTextEditor);
  }, async dispose(){for(const subscription of context.subscriptions.reverse()) subscription.dispose();await entry.deactivate();}};
};

test("activated command previews exactly one open PR, preserves the choice across editor tabs and restart", {timeout:15000}, async()=>{
  let listRequests=0, pickerCount=0, app;
  const list = barrier(), returnList = barrier();
  const fixture=await createPr108ProductionFixture({contexts:[],contextHead:"D",
    beforeGitHubResponse:async url=>{if(url.pathname.endsWith("/pulls")){listRequests++;list.release();await returnList.pending;}}});
  try {
    const root=path.join(fixture.root,"repository");
    await fixture.checkoutBranch("same-branch","D");
    await mkdir(path.join(root,"tab"),{recursive:true});
    fixture.remote.clear(); fixture.remote.set(52,{base:"A",head:"D",state:"open",branch:"same-branch"});
    const preferences=new Memento();
    const storage=fixture.storageUris.globalStorageUri.fsPath;
    const durableBefore=await fixture.durableFiles();
    app=await install({root,storage,preferences,choose:async items=>{
      pickerCount++;
      assert.equal(items[0]?.snapshot?.context.kind,"pull-request","the standard picker presents PRs before branches");
      assert.deepEqual(await fixture.durableFiles(),durableBefore,"picker must precede Review State write");
      app.switchTo(path.join(root,"src","other.ts"));
      app.switchTo(path.join(root,"tab","other.ts"));
      return items.find(item=>item.snapshot?.context.kind==="pull-request");
    }});
    const selecting = app.commands.get(currentCommand)();
    await Promise.race([list.pending,selecting.then(()=>assert.fail("expected awaited list acquisition"))]);
    for (let i=0;i<8;i++) {
      app.switchTo(path.join(root,i%2===0?"src":"tab", "list-"+i+".ts"));
    }
    returnList.release();
    await selecting;
    assert.equal(listRequests,1);
    assert.equal(pickerCount,1);
    assert.deepEqual(app.messages,[]);
    assert.equal((await fixture.state(52))?.contextState.pullRequest?.number,52);
    const selected=JSON.parse(app.api.getCurrentContextCancellationSnapshotForTest().selectedContext);
    assert.deepEqual([selected.kind,selected.repositoryId,selected.pullRequestNumber,selected.headRevision],
      ["pull-request",repoId,52,fixture.revisions.D]);
    const progress=app.api.getActivePullRequestProgressTreeForTest();
    const immutable = progress.find(node=>node.openTarget.contextId===selected.contextId && node.openTarget.headSha===fixture.revisions.D)?.openTarget;
    assert.equal(immutable?.baseSha,fixture.revisions.A);
    assert.ok(immutable?.originalDiffId);
    assert.ok(app.api.getOperationLogEntriesForTest().some(entry=>entry.pullRequestRefresh?.stage==="pr-selection" &&
      entry.pullRequestRefresh?.status==="succeeded" && entry.pullRequestRefresh?.counts?.pullRequestCandidates===1));
    await app.dispose();
    app=await install({root,storage,preferences,choose:async()=>assert.fail("restart must not need Quick Pick")});
    const restored=JSON.parse(app.api.getCurrentContextCancellationSnapshotForTest().selectedContext);
    assert.deepEqual(restored,selected);
    assert.ok(app.api.getActivePullRequestProgressTreeForTest().some(item=>
      item.openTarget.originalDiffId===immutable.originalDiffId && item.openTarget.headSha===immutable.headSha));
    assert.equal(listRequests,1);
  } finally {returnList.release();await app?.dispose();await fixture.dispose();}
});

for (const scenario of ["branch","cancel","picker-other","late-same","late-other","late-remote","late-tracking-loss","lost-lease"]) {
  test("activated command publication boundary: " + scenario,{timeout:15000},async()=>{
    let listRequests=0, app, restoreStore, restoreGit, armed=false, changes=0;
    const fixture=await createPr108ProductionFixture({contexts:[],contextHead:"D",
      beforeGitHubResponse:async url=>{if(url.pathname.endsWith("/pulls"))listRequests++;}});
    try {
      const root=path.join(fixture.root,"repository");
      await fixture.checkoutBranch("same-branch","D");
      const nested=path.join(root,"new-repo");
      await mkdir(nested);
      execFileSync("git",["init","-b","elsewhere"],{cwd:nested,stdio:"ignore"});
      fixture.remote.clear(); fixture.remote.set(52,{base:"A",head:"D",state:"open",branch:"same-branch"});
      const preferences=new Memento();
      const durableBefore=await fixture.durableFiles();
      app=await install({root,storage:fixture.storageUris.globalStorageUri.fsPath,preferences,choose:async (items,_options,token)=>{
        assert.deepEqual(await fixture.durableFiles(),durableBefore);
        if (scenario==="cancel") return undefined;
        if (scenario==="picker-other") {
          const closed=barrier();
          token.onCancellationRequested(closed.release);
          app.switchTo(path.join(nested,"new.ts"));
          await closed.pending;
          return undefined;
        }
        return items.find(item=>item.snapshot?.context.kind===(scenario==="branch"?"branch":"pull-request"));
      }});
      const { NodeAtomicTextFileStore }=require("../../test-dist/src/adapters/state-repository/atomic-text-file-store.js");
      const { NodeGitCommandExecutor }=require("../../test-dist/src/adapters/local-git/node-git-command-executor.js");
      const store=NodeAtomicTextFileStore.prototype.writeTextAtomically, git=NodeGitCommandExecutor.prototype.execute;
      restoreStore=()=>{NodeAtomicTextFileStore.prototype.writeTextAtomically=store;};
      restoreGit=()=>{NodeGitCommandExecutor.prototype.execute=git;};
      NodeAtomicTextFileStore.prototype.writeTextAtomically=async function(file,text,signal,beforeReplace) {
        if(beforeReplace !== undefined && path.basename(file)==="manifest.json") {
          armed=true;
          if(scenario==="late-remote") execFileSync("git",["remote","set-url","origin","https://github.com/other-owner/other.git"],{cwd:root,stdio:"ignore"});
          if(scenario==="late-tracking-loss") execFileSync("git",["update-ref","-d","refs/remotes/origin/same-branch"],{cwd:root,stdio:"ignore"});
          if(scenario==="lost-lease") await rename(path.join(path.dirname(file),"lock"),path.join(path.dirname(file),"displaced-test-lock"));
        }
        return store.call(this,file,text,signal,beforeReplace);
      };
      NodeGitCommandExecutor.prototype.execute=async function(...args){
        const result=await git.apply(this,args);
        const invocation=args[0];
        if(armed && changes<2 && invocation.cwd===root && invocation.argumentsList[0]==="for-each-ref" &&
            invocation.argumentsList[1].includes("upstream:remotename")) {
          if(scenario==="late-other" && changes===0) {app.switchTo(path.join(nested,"other.ts")); changes++;}
          if(scenario==="late-same") {app.switchTo(path.join(root,"src","tab-"+changes+".ts"));changes++;}
        }
        return result;
      };
      await app.commands.get(currentCommand)();
      const selection=app.api.getCurrentContextCancellationSnapshotForTest().selectedContext;
      const selected=selection===undefined?undefined:JSON.parse(selection);
      const saved = await fixture.state(52);
      assert.equal(listRequests,1);
      if(scenario==="late-same") {
        assert.equal(changes,2); assert.equal(saved?.contextState.pullRequest?.number,52);
        assert.equal(selected?.kind,"pull-request");
      } else {
        assert.equal(saved,undefined);
        assert.notEqual(selected?.kind,"pull-request");
        assert.equal(app.api.getActivePullRequestProgressTreeForTest().length,0);
        assert.equal(preferences.keys().length,0);
        if(scenario==="branch" || scenario==="cancel" || scenario==="picker-other") assert.deepEqual(await fixture.durableFiles(),durableBefore);
        if(scenario==="branch") assert.equal(selected?.branchRef,"refs/heads/same-branch");
        if(scenario==="late-other") {assert.equal(changes,1);assert.equal(armed,true);}
        if(scenario==="lost-lease") {assert.equal(armed,true);assert.ok(app.messages.length>0);}
        if(scenario==="late-remote"||scenario==="late-tracking-loss") {
          assert.equal(armed,true);assert.deepEqual(await fixture.durableFiles(),durableBefore);
        }
      }
    }finally {restoreStore?.();restoreGit?.();await app?.dispose();await fixture.dispose();}
  });
}

for (const scenario of ["none","multiple","closed","saved","unavailable","unauthorized","virtual","untracked"]) {
  test("activated fallback uses existing result with no repeated discovery: "+scenario,{timeout:15000},async()=>{
    let discoveries=0, app, prPicker=0, contextPicker=0;
    const fixture=await createPr108ProductionFixture({contexts:scenario==="saved"?[52]:[],contextHead:"D",
      beforeGitHubResponse:async url=>{
        if(url.pathname.endsWith("/pulls")){
          discoveries++;
          if(scenario==="unavailable") throw new Error("fixture upstream unavailable");
        }
      }});
    if (scenario==="unauthorized") {
      const fixtureFetch=globalThis.fetch;
      globalThis.fetch=async (input,init)=>{
        if (new URL(String(input)).pathname.endsWith("/pulls")) {
          discoveries++;
          return new globalThis.Response("credential rejected",{status:401});
        }
        return fixtureFetch(input,init);
      };
    }
    try {
      const root=path.join(fixture.root,"repository");
      await fixture.checkoutBranch("same-branch","D");
      if(scenario==="untracked") execFileSync("git",["update-ref","-d","refs/remotes/origin/same-branch"],{cwd:root,stdio:"ignore"});
      fixture.remote.clear();
      if(scenario!=="none") fixture.remote.set(52,{base:"A",head:"D",state:scenario==="closed"?"closed":"open",branch:"same-branch"});
      if(scenario==="multiple") fixture.remote.set(53,{base:"A",head:"D",state:"open",branch:"same-branch"});
      const preferences=new Memento();
      app=await install({root,storage:fixture.storageUris.globalStorageUri.fsPath,preferences,choose:async(items,options)=>{
        if(options?.placeHolder==="現在HEADのPRを選択") {
          prPicker++;
          assert.deepEqual(items.map(item=>item.candidate.number),[52,53]);
          return items[0];
        }
        contextPicker++;
        if(["multiple","closed","saved","virtual","untracked"].includes(scenario)) {
          assert.equal((await fixture.state(52))?.contextState.pullRequest?.number,52,
            "this path must retain the established legacy preparation behavior");
          return items.find(item=>item.snapshot?.context.kind==="pull-request");
        }
        return items.find(item=>item.snapshot?.context.kind==="branch");
      }});
      if(scenario==="virtual") app.switchTo(path.join(root,"src","untitled.ts"),"untitled");
      await app.commands.get(currentCommand)();
      assert.equal(prPicker,scenario==="multiple"?1:0);
      assert.equal(contextPicker,1);
      assert.equal(discoveries,scenario==="saved"?0:1);
      const selected=JSON.parse(app.api.getCurrentContextCancellationSnapshotForTest().selectedContext);
      assert.equal(selected.kind,["none","unavailable","unauthorized"].includes(scenario)?"branch":"pull-request");
    } finally {await app?.dispose();await fixture.dispose();}
  });
}

const preferenceKey = "reviewRange.currentPullRequestSelections.v1";
const existingChoice = { [repoId + "\0" + "0".repeat(40)]: false };
for (const [scenario, existingPreference, editorChange] of [
  ["closed at manifest", false, "manifest"],
  ["existing preference at manifest", true, "manifest"],
  ["closed after another repository opens during discovery", false, "list-other"],
  ["closed after another same-directory tab opens during discovery", false, "list-same"],
  ["existing preference without editor changes", true, "none"],
]) {
  test("activated legacy authority: " + scenario,{timeout:15000},async()=>{
    let listRequests=0, pickerCount=0, manifestAttempts=0, app, restoreStore;
    const requested=barrier(), respond=barrier();
    const fixture=await createPr108ProductionFixture({contexts:[],contextHead:"D",
      beforeGitHubResponse:async url=>{
        if(!url.pathname.endsWith("/pulls")) return;
        listRequests++;
        if(editorChange.startsWith("list-")){requested.release();await respond.pending;}
      }});
    try {
      const root=path.join(fixture.root,"repository");
      await fixture.checkoutBranch("same-branch","D");
      const nested=path.join(root,"another-repository");
      await mkdir(nested);
      execFileSync("git",["init","-b","elsewhere"],{cwd:nested,stdio:"ignore"});
      fixture.remote.clear();
      fixture.remote.set(52,{base:"A",head:"D",state:existingPreference?"open":"closed",branch:"same-branch"});
      const preferences=new Memento();
      if(existingPreference) await preferences.update(preferenceKey,existingChoice);
      const durableBefore=await fixture.durableFiles();
      app=await install({root,storage:fixture.storageUris.globalStorageUri.fsPath,preferences,choose:async items=>{
        pickerCount++;
        assert.equal((await fixture.state(52))?.contextState.pullRequest?.number,52,"unchanged legacy picker is prepared from saved PR state");
        return items.find(item=>item.snapshot?.context.kind==="pull-request");
      }});
      const {NodeAtomicTextFileStore}=require("../../test-dist/src/adapters/state-repository/atomic-text-file-store.js");
      const originalWrite=NodeAtomicTextFileStore.prototype.writeTextAtomically;
      restoreStore=()=>{NodeAtomicTextFileStore.prototype.writeTextAtomically=originalWrite;};
      NodeAtomicTextFileStore.prototype.writeTextAtomically=function(file,...args){
        if(path.basename(file)==="manifest.json") {
          manifestAttempts++;
          if(editorChange==="manifest" && manifestAttempts===1) app.switchTo(path.join(nested,"other.ts"));
        }
        return originalWrite.call(this,file,...args);
      };
      const selecting=app.commands.get(currentCommand)();
      if(editorChange.startsWith("list-")) {
        await Promise.race([requested.pending,selecting.then(()=>assert.fail("expected GitHub discovery"))]);
        const nextDirectory=editorChange==="list-same"?path.join(root,"src"):nested;
        app.switchTo(path.join(nextDirectory,"other.ts"));
        respond.release();
      }
      await selecting;
      assert.equal(listRequests,1,"legacy fallback must not issue a second discovery request");
      assert.equal(manifestAttempts,editorChange.startsWith("list-")?0:1);
      const selection=app.api.getCurrentContextCancellationSnapshotForTest().selectedContext;
      const selected=selection===undefined?undefined:JSON.parse(selection);
      if(editorChange==="none") {
        assert.equal(pickerCount,1);
        assert.equal((await fixture.state(52))?.contextState.pullRequest?.number,52);
        assert.equal(selected?.pullRequestNumber,52);
        assert.equal(preferences.get(preferenceKey)[Object.keys(existingChoice)[0]],false);
      } else {
        assert.equal(await fixture.state(52),undefined,"superseded legacy candidate must not be saved");
        assert.equal(pickerCount,0);
        assert.notEqual(selected?.kind,"pull-request");
        assert.equal(app.api.getActivePullRequestProgressTreeForTest().length,0);
        assert.deepEqual(preferences.get(preferenceKey),existingPreference?existingChoice:undefined);
        const historyFiles=files=>Object.fromEntries(Object.entries(files).filter(([filename])=>filename.endsWith(".jsonl")));
        assert.deepEqual(historyFiles(await fixture.durableFiles()),historyFiles(durableBefore),"no history for an abandoned legacy PR");
      }
    } finally {respond.release();restoreStore?.();await app?.dispose();await fixture.dispose();}
  });
}

for (const differentOwner of [false,true]) {
  test("cancelled fallback with an explicit Branch: " + (differentOwner?"new Git owner":"same-directory tab"),{timeout:15000},async()=>{
    const blocked=barrier(), release=barrier();
    let app, restore, requests=0, discoveries=0;
    const fixture=await createPr108ProductionFixture({contexts:[52],contextHead:"D",beforeGitHubResponse:async url=>{
      if(url.pathname.endsWith("/pulls")) discoveries++;
    }});
    try {
      const root=path.join(fixture.root,"repository");
      await fixture.checkoutBranch("same-branch","D");
      const nextRoot=path.join(root,"nested");
      if(differentOwner) {
        await mkdir(nextRoot);
        execFileSync("git",["init","-b","next"],{cwd:nextRoot,stdio:"ignore"});
        execFileSync("git",["-c","user.email=test@example.invalid","-c","user.name=Fixture","commit","--allow-empty","-m","seed"],{cwd:nextRoot,stdio:"ignore"});
      }
      const preferences=new Memento();
      app=await install({root,storage:fixture.storageUris.globalStorageUri.fsPath,preferences,choose:async items=>{
        requests++;
        return items.find(item=>item.snapshot?.context.selection?.kind==="branch" && item.snapshot.context.selection.repositoryRoot===root);
      }});
      const selected=()=>{
        const value=app.api.getCurrentContextCancellationSnapshotForTest().selectedContext;
        return value===undefined?undefined:JSON.parse(value);
      };
      assert.equal(selected()?.kind,"pull-request","fixture has a saved PR as its passive default");
      await app.commands.get(currentCommand)();
      assert.deepEqual([selected()?.kind,selected()?.repositoryRoot],["branch",root]);
      const refreshCount=app.api.getCurrentContextCancellationSnapshotForTest().dependentRefreshCount;
      const {NodeGitCommandExecutor}=require("../../test-dist/src/adapters/local-git/node-git-command-executor.js");
      const original=NodeGitCommandExecutor.prototype.execute;
      restore=()=>{NodeGitCommandExecutor.prototype.execute=original;};
      let held=false;
      NodeGitCommandExecutor.prototype.execute=async function(...args) {
        if(!held && args[0].argumentsList.includes("--show-toplevel")) {
          held=true;
          blocked.release();
          await release.pending;
        }
        return original.apply(this,args);
      };
      const selecting=app.commands.get(currentCommand)();
      await Promise.race([blocked.pending,selecting.then(()=>assert.fail("expected a pending explicit lookup"))]);
      app.switchTo(path.join(differentOwner?nextRoot:path.join(root,"src"),"another-tab.ts"));
      assert.equal(selected(),undefined,"no old selection exposed while the active Git owner is unverified");
      assert.deepEqual(app.views.get("reviewRange.currentContext").getChildren(),[]);
      assert.equal(app.api.getGlobalUnderstandingLifecycleObservationForTest().sourceContext,undefined);
      assert.equal(app.api.getActivePullRequestProgressTreeForTest().length,0);
      release.release();
      await selecting;
      for(let i=0;i<125 && app.api.getCurrentContextCancellationSnapshotForTest().dependentRefreshCount===refreshCount;i++) await delay(20);
      assert.ok(app.api.getCurrentContextCancellationSnapshotForTest().dependentRefreshCount>refreshCount,"passive refresh must run after cancellation");
      assert.equal(requests,1,"cancelled fallback must not reopen Quick Pick");
      assert.equal(discoveries,0);
      assert.deepEqual(app.messages,[]);
      assert.deepEqual([selected()?.kind,selected()?.repositoryRoot],["branch",differentOwner?nextRoot:root]);
      assert.equal(app.api.getActivePullRequestProgressTreeForTest().length,0);
    } finally {release.release();restore?.();await app?.dispose();await fixture.dispose();}
  });
}
