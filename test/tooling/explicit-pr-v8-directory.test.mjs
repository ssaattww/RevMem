import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import Module, { createRequire } from "node:module";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";

const require = createRequire(import.meta.url);
const { createPr108ProductionFixture } = require("../../test-dist/test/helpers/pr108-production-fixture.js");
const { createNodeLocalGitAdapter } = require("../../test-dist/src/adapters/local-git/index.js");
const { CurrentContextCandidateSelection } = require("../../test-dist/src/ui/current-context/index.js");
const {NodeGitCommandExecutor}=require("../../test-dist/src/adapters/local-git/node-git-command-executor.js");
const gitAdapter = createNodeLocalGitAdapter();
const disposable = { dispose() {} };
const barrier = () => {
  let open;
  const pending = new Promise(resolve => {open=resolve;});
  return { pending, open };
};

for (const [injection, setting] of [["manifest","two-same-dir-tabs"]]) {
  test("fresh PR vertical slice: " + injection + "/" + setting, { timeout: 12000 }, async () => {
    let onEditor, execute, registeredView;
    const enumerate = barrier(), releaseEnumeration = barrier();
    const route = barrier(), releaseRoute = barrier();
    const manifest = barrier(), releaseManifest = barrier();
    const picker = barrier(), releasePicker = barrier();
    let changed=0, finalGitPreflights=0; let armed = false, routeEntered = false, fetchRequests = 0, shown = 0;
    const chosen = [], errors = [];
    const fixture = await createPr108ProductionFixture({
      contexts: [], contextHead: "D",
      beforeGitHubResponse: async url => { if(url.pathname.endsWith("/pulls")) fetchRequests++; },
      beforeReviewStatePublication: async file => {
        if (injection!=="manifest" || path.basename(file) !== "manifest.json") return;
        manifest.open();
        await releaseManifest.pending;
      },
    });
    const root = path.join(fixture.root,"repository");
    const git = (...args) => execFileSync("git",args,{cwd:root,stdio:"ignore"});
    const changeSettings = () => {
      if (setting === "remote") git("remote","set-url","origin","https://github.com/other-owner/different.git");
      if (setting === "upstream") git("config","branch.same-branch.merge","refs/heads/different");
    };
    const document = file => ({ document:{uri:{fsPath:file,toString:()=>file}} });
    const switchTo = folder => {
      vscode.window.activeTextEditor = document(path.join(root,folder,"tab.cs"));
      onEditor(vscode.window.activeTextEditor);
    };
    const vscode = {
      EventEmitter: class {event=()=>disposable;fire(){}dispose(){}}, StatusBarAlignment:{Left:0},
      commands:{registerCommand:(id,command)=>{if(id.endsWith(".selectContext"))execute=command;return disposable;}},
      window:{activeTextEditor:document(path.join(root,"tab-a","a.cs")),
        createStatusBarItem:()=>({...disposable,show(){},hide(){}}),
        registerTreeDataProvider:(_id,p)=>{registeredView=p;return disposable;},
        onDidChangeActiveTextEditor:callback=>{onEditor=callback;return disposable;},
        showQuickPick:async candidates=>{
          shown++;
          assert.equal(fixture.metrics().stateCreateCount,0);
          assert.deepEqual(await fixture.durableFiles(),stateBefore,"no durable state before picker");
          assert.deepEqual(fixture.workspaceState.values,selectionBefore);
          picker.open();
          if(injection==="tabs-with-picker-open") await releasePicker.pending;
          return injection==="branch-picker" ? candidates.find(item=>item.snapshot.context.kind==="branch") : candidates.find(item=>item.snapshot.context.kind==="pull-request");
        }},
    };
    const entry = require.resolve("../../test-dist/src/ui/current-context/vscode-current-context-runtime.js");
    delete require.cache[entry];
    const original = Module._load;
    Module._load=(name,...args)=>name==="vscode"?vscode:original.call(Module,name,...args);
    let register, createComposition;
    try {
      register=require(entry).registerCurrentContextRuntime;
      const product=require.resolve("../../test-dist/src/composition/extension.js");
      delete require.cache[product];
      createComposition=require(product).createT305CurrentContextRuntimeComposition;
    } finally {Module._load=original;}
    let stateBefore, selectionBefore, ui, restoreGit;
    try {
      await Promise.all(["tab-a","tab-b"].map(folder=>mkdir(path.join(root,folder))));
      await fixture.checkoutBranch("same-branch","D");
      fixture.remote.clear();
      fixture.remote.set(52,{base:"A",head:"D",state:"open",branch:"same-branch"});
      const branch = {context:{kind:"branch",label:"same-branch",headRevision:fixture.revisions.D},progress:undefined};
      stateBefore = await fixture.durableFiles();
      selectionBefore = new Map(fixture.workspaceState.values);
      const composition = createComposition(new CurrentContextCandidateSelection(),{
        discoverFreshPullRequest:(signal,feedback,guard)=>fixture.runtime.discoverFreshPullRequest(signal,feedback,guard),
        enumerateReadOnlyCandidates:async()=>{enumerate.open();await releaseEnumeration.pending;return [branch];},
        enumerateCandidates:async()=>{assert.fail("fresh selection must not use the mutable legacy enumeration");},
        resolveFallback:async()=>undefined,
        requestSelection:available=>vscode.window.showQuickPick(available.map(snapshot=>({snapshot}))).then(row=>row?.snapshot),
      });
      ui = register({subscriptions:[]},{
        editorGitDirectory:doc=>path.dirname(doc.uri.fsPath),
        resolveEditorGitRoot:async directory=>{
          if (injection==="route" && !routeEntered) {
            routeEntered=true;route.open();await releaseRoute.pending;
          }
          await delay(35);
          const result=await gitAdapter.inspectRepository(directory);
          return result.kind==="repository"?result.repository.rootPath:undefined;
        },
        recompute:async()=>undefined,
        selectContext:(signal,feedback,guard)=>composition.selectContext(signal,feedback,guard),
        acceptExplicit:value=>chosen.push(value),
      },{refreshDependents:()=>{}},error=>errors.push(error));
      await ui.startupRefresh;
      if(injection==="manifest") {
        const old=NodeGitCommandExecutor.prototype.execute;
        restoreGit=()=>{NodeGitCommandExecutor.prototype.execute=old;};
        NodeGitCommandExecutor.prototype.execute=async function(...args){
          const result=await old.apply(this,args);
          if (armed && args[0].cwd === root && args[0].argumentsList[0] === "for-each-ref") {
            const format = args[0].argumentsList[1];
            if (format.includes("upstream:remoteref")) finalGitPreflights++;
            // Deliver one event in each parallel final Git read (tracking
            // revision and PR head), not one event per validation retry.
            if (changed < 2 && format.includes("upstream:remotename")) {
              changed++;
              vscode.window.activeTextEditor = document(path.join(root,"tab-a","tab-" + changed + ".cs"));
              onEditor(vscode.window.activeTextEditor);
            }
          }
          return result;
        };
      }
      const action = execute();
      await Promise.race([enumerate.pending,action.then(()=>assert.fail("read-only enumeration not reached"))]);
      for (let i=0;i<8;i++) {switchTo(i%2===0?"tab-b":"tab-a");await delay(8);}
      releaseEnumeration.open();
      if(injection==="route") {
        await Promise.race([route.pending,action.then(()=>assert.fail("route inspection not reached"))]);
        changeSettings();
        releaseRoute.open();
      }
      if(injection==="manifest") {
        await Promise.race([manifest.pending,action.then(()=>assert.fail("actual manifest publication not reached"))]);
        assert.equal(shown,1);
        armed=true;
        releaseManifest.open();
      }
      if(injection==="tabs-with-picker-open") {
        await Promise.race([picker.pending,action.then(()=>assert.fail("Quick Pick must open"))]);
        switchTo("tab-b");switchTo("tab-a");releasePicker.open();
      }
      await action;
      const shouldSave = true;
      assert.equal(shown,injection==="route"?0:1);
      assert.equal(fetchRequests,1);
      if (injection==="branch-picker") assert.equal(chosen[0]?.context.kind,"branch","choosing the shown branch must be accepted");
      assert.equal(changed,2,"must switch twice during final Git");
      assert.equal(finalGitPreflights,1,"same-directory tabs must not restart the final Git validation");
      assert.equal(fixture.metrics().stateCreateCount,shouldSave?1:0);
      assert.equal(chosen.length,(shouldSave || injection==="branch-picker") ? 1 : 0);
      assert.equal(registeredView.getChildren().some(x=>x.label==="PR #52"),shouldSave);
      assert.equal(registeredView.getChildren().some(x=>x.label==="Branch: same-branch"),injection==="branch-picker");
      assert.equal((await fixture.state(52))?.contextState.pullRequest?.number,shouldSave?52:undefined);
      assert.deepEqual(fixture.workspaceState.values,selectionBefore);
      if(!shouldSave) {
        assert.deepEqual(await fixture.durableFiles(),stateBefore);
        assert.deepEqual(fixture.histories,[]);
      }
      assert.deepEqual(errors,[]);
    } finally {restoreGit?.();releaseEnumeration.open();releaseRoute.open();releaseManifest.open();releasePicker.open();ui?.dispose();await fixture.dispose();}
  });
}
