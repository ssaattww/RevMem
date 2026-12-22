import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import Module from "node:module";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
const require = createRequire(import.meta.url);
const { createPr108ProductionFixture } = require("../../test-dist/test/helpers/pr108-production-fixture.js");
const { createNodeLocalGitAdapter } = require("../../test-dist/src/adapters/local-git/index.js");
const gitAdapter = createNodeLocalGitAdapter();
const resolveRoot = async directory => {
  const result = await gitAdapter.inspectRepository(directory);
  return result.kind === "repository" ? result.repository.rootPath : undefined;
};
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
const disposable = { dispose() {} };
for (const change of ["same", "repository", "branch", "head", "unknown", "remote", "upstream", "fetched-upstream",
  "remote-no-editor-event", "upstream-no-editor-event", "fetched-upstream-no-editor-event"]) {
  test("explicit pre-save branch-to-PR during editor changes: " + change, async () => {
    let onEditor;
    let select;
    const pending = deferred(), reply = deferred(), requestSignals = [];
    const provider = {};
    const vscode = {
      StatusBarAlignment: {Left: 0}, EventEmitter: class { event = () => disposable; fire() {} dispose() {} },
      window: {
        createStatusBarItem: () => ({...disposable,show(){},hide(){}}),
        onDidChangeActiveTextEditor: cb => {onEditor = cb; return disposable;},
        registerTreeDataProvider: (id, p) => {provider.tree = p; return disposable;},
      },
      commands: {registerCommand: (id, cb) => {if(id.endsWith(".selectContext")) select = cb; return disposable;}},
    };
    const f = await createPr108ProductionFixture({contexts:[],contextHead:"D", beforeGitHubResponse: async (url, signal) => {
      if (!url.pathname.endsWith("/pulls")) return;
      requestSignals.push(signal); pending.resolve(); await reply.promise;
    }});
    const actual = Module._load;
    const uiPath = require.resolve("../../test-dist/src/ui/current-context/vscode-current-context-runtime.js");
    delete require.cache[uiPath]; Module._load = (id,...rest) => id === "vscode" ? vscode : actual.call(Module,id,...rest);
    let register;
    try {register = require(uiPath).registerCurrentContextRuntime;} finally {Module._load = actual;}
    const dir = path.join(f.root, "repository");
    const editor = fsPath => ({document:{uri:{fsPath,toString:()=>fsPath}}});
    const switchTo = p => {vscode.window.activeTextEditor = p === undefined ? undefined : editor(p);onEditor(vscode.window.activeTextEditor);};
    const gate = deferred();
    const snapshot = { context:{kind:"pull-request",label:"#52",selection:{kind:"pull-request",contextId:"pr-52",repositoryId:"opaque",repositoryRoot:dir,pullRequestNumber:52,headRevision:f.revisions.D}},progress:undefined};
    const accepted = [], uiErrors = [];
    let deliveredTabs = 0;
    let ui;
    try {
      await f.checkoutBranch("same-branch",change.startsWith("fetched-upstream") ? "C" : "D");
      await Promise.all(["tab-a","tab-b"].map(part=>mkdir(path.join(dir,part))));
      f.remote.clear();f.remote.set(52,{base:"A",head:change.startsWith("fetched-upstream") ? "C" : "D",state:"open",branch:"same-branch"});
      vscode.window.activeTextEditor=editor(path.join(dir,"tab-a","a.cs"));
      let startup = true;
      ui = register({subscriptions:[]},{
        editorGitDirectory: document => path.dirname(document.uri.fsPath),
        resolveEditorGitRoot: async directory=>{if(change==="same") await delay(150); return resolveRoot(directory);},
        recompute: async()=>{if(!startup) await gate.promise;return undefined;},
        selectContext: async(signal,feedback,guard)=>{
          await f.runtime.preparePullRequestCandidateForExplicitContextSelection(signal,feedback,guard);
          await guard?.beginPresentation?.();
          return snapshot;
        },
        acceptExplicit: value => accepted.push({value, deliveredTabs}),
      }, {refreshDependents:()=>{}}, e=>uiErrors.push(e));
      await ui.startupRefresh; startup = false;
      let done=false; const action = select().then(()=>{done=true;});await pending.promise;
      const before = f.metrics().stateCreateCount;
      if (change === "branch") await f.checkoutBranch("another-branch","D");
      if (change === "head") await f.checkoutBranch("same-branch","C");
      const git = (...args) => execFileSync("git", args, {cwd:dir, stdio:"ignore"});
      if (change.startsWith("remote")) {
        git("remote", "set-url", "origin", "https://github.com/another-owner/another-repository.git");
      }
      if (change.startsWith("upstream")) git("config", "branch.same-branch.merge", "refs/heads/unfetched");
      if (change.startsWith("fetched-upstream")) {
        // Start at C (HEAD remains C), then move only the effective fetched SHA to its descendant D.
        git("update-ref", "refs/remotes/origin/same-branch", f.revisions.D);
      }
      const noEditorEvent = change.endsWith("no-editor-event");
      for (let n=0;n<8;n++) {
        if (!noEditorEvent) {
          deliveredTabs += 1;
          switchTo(change === "repository" ? path.join(process.cwd(),"README.md") :
            change === "unknown" ? undefined : path.join(dir,n%2===0?"tab-b":"tab-a","tab.cs"));
        }
        if(n===0) reply.resolve();
        await delay(change==="same"? 175 : 115);
      }
      assert.ok(done, "must finish while eight tab changes are still being delivered");
      await action;
      assert.equal(requestSignals.length,1);
      assert.equal(requestSignals[0].aborted,false,"read must not restart for raw editor events");
      assert.equal(f.metrics().stateCreateCount-before, change==="same"?1:0);
      assert.equal(accepted.length,change==="same"?1:0);
      if(change==="same") assert.ok(accepted[0].deliveredTabs < 8,"must publish before the eighth tab switch");
      const saved = await f.atomic.listRepositoryContexts("github.com/ssaattww/revmem");
      assert.deepEqual(saved.filter(row=>row.kind==="pull-request").map(row=>row.pullRequest.number),change==="same"?[52]:[]);
      if(change!=="same") assert.equal(provider.tree.getChildren().some(row=>row.label==="PR #52"),false);
      assert.deepEqual(uiErrors,[]);
    } finally {gate.resolve();reply.resolve();ui?.dispose();await f.dispose();}
  });
}

test("a delayed real Review Contexts tree cannot publish A while B's passive refresh is pending", async () => {
  let onEditor, select;
  const a = path.join(process.cwd(),"README.md");
  const entered = deferred(), load = deferred(), ownerB = deferred();
  let stalePublications = 0;
  const editor = fsPath=>({document:{uri:{fsPath,toString:()=>fsPath}}});
  const vscode = {
    EventEmitter: class {event=()=>disposable;fire(){}dispose(){}}, StatusBarAlignment:{Left:0},
    commands:{registerCommand:(id,handler)=>{if(id.endsWith(".selectContext"))select=handler;return disposable;}},
    window:{activeTextEditor:editor(a),createStatusBarItem:()=>({...disposable,show(){},hide(){}}),
      registerTreeDataProvider:()=>disposable,onDidChangeActiveTextEditor:cb=>{onEditor=cb;return disposable;}},
  };
  const mod = name => {
    const p=require.resolve(name);delete require.cache[p];const original=Module._load;
    Module._load=(id,...args)=>id==="vscode"?vscode:original.call(Module,id,...args);
    try {return require(p);} finally {Module._load=original;}
  };
  const {registerCurrentContextRuntime}=mod("../../test-dist/src/ui/current-context/vscode-current-context-runtime.js");
  const {ReviewContextsTreeProvider}=mod("../../test-dist/src/ui/review-contexts/vscode-review-contexts-runtime.js");
  const rows = new ReviewContextsTreeProvider({
    load: async()=>{entered.resolve();await load.promise;return [];},
    publishLoaded: async()=>{stalePublications++;return [];},
  });
  let startup=true, activeSignal;
  const ui = registerCurrentContextRuntime({subscriptions:[]},{
    editorGitDirectory:doc=>path.dirname(doc.uri.fsPath), resolveEditorGitRoot:resolveRoot,
    recompute:async()=>{if(!startup)await ownerB.promise;return undefined;},
    selectContext:async()=>({context:{kind:"branch",label:"A"},progress:undefined}),
  },{refreshDependents:async owner=>{if(owner.trigger==="current-context-selection"){
    activeSignal=owner.signal;await rows.refresh(undefined,owner.signal);
  }}},()=>{});
  try {
    await ui.startupRefresh;startup=false;
    const action=select();await entered.promise;
    vscode.window.activeTextEditor=editor(path.join(path.dirname(process.cwd()),"unowned-file.ts"));
    onEditor(vscode.window.activeTextEditor);
    assert.equal(activeSignal.aborted,true,"invalidation happens before asynchronous B lookup");
    load.resolve();await action;
    assert.equal(stalePublications,0);
  } finally {ownerB.resolve();load.resolve();ui.dispose();rows.dispose();}
});

test("no editor event: remote changed while saved siblings are being synchronized", async () => {
  const readSibling = deferred(), finishSibling = deferred();
  let armed = false;
  const f = await createPr108ProductionFixture({contexts:[53],contextHead:"D",contextHeads:{53:"B"},
    beforeGitHubResponse:async url=>{
      if(armed && url.pathname.endsWith("/pulls/53")) {readSibling.resolve();await finishSibling.promise;}
    },
  });
  try {
    await f.checkoutBranch("same-branch","D");
    f.remote.set(53,{base:"A",head:"B",state:"open",branch:"unrelated"});
    f.remote.set(52,{base:"A",head:"D",state:"open",branch:"same-branch"});
    const before = f.metrics();
    armed = true;
    const action = f.runtime.preparePullRequestCandidateForExplicitContextSelection();
    await Promise.race([readSibling.promise, action.then(()=>assert.fail("expected a delayed sibling read"))]);
    execFileSync("git", ["remote","set-url","origin","https://github.com/another-owner/another-repository.git"],
      {cwd:path.join(f.root,"repository"),stdio:"ignore"});
    finishSibling.resolve();
    await assert.rejects(action,{name:"OperationCancelledError"});
    const after = f.metrics();
    assert.equal(after.stateCreateCount,before.stateCreateCount);
    assert.equal(after.stateCommitCount,before.stateCommitCount);
    assert.equal(after.ownerPublications,before.ownerPublications);
    const saved=await f.atomic.listRepositoryContexts("github.com/ssaattww/revmem");
    assert.deepEqual(saved.filter(row=>row.kind==="pull-request").map(row=>row.pullRequest.number),[53]);
  } finally {finishSibling.resolve();await f.dispose();}
});
