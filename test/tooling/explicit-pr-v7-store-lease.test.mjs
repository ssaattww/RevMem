import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url);
const {createPr108ProductionFixture}=require("../../test-dist/test/helpers/pr108-production-fixture.js");
const {FileSystemReviewStateRepository}=require("../../test-dist/src/adapters/state-repository/coherent-file-system-review-state-repository.js");
const {StorageRootLeaseLostError}=require("../../test-dist/src/adapters/state-repository/storage-root-lock.js");
const barrier=()=>{let open;return {pending:new Promise(r=>{open=r}),open};};
test("guarded create must not publish once its storage lease has been lost",async()=>{
 const f=await createPr108ProductionFixture({contexts:[53],contextHead:"D"});
 const guard=barrier(), resume=barrier();let lost=false;
 try {
  const old=await f.state(53); const snap=await f.snapshot(); const repo=new FileSystemReviewStateRepository({storageUris:f.storageUris});
  const contextId=old.contextState.contextId.replace(/53$/,"52");
  const transaction={repositoryId:old.contextState.repositoryId,contextId,
   expected:{contextState:undefined,globalState:snap.globalState},
   next:{contextState:{...old.contextState,contextId,pullRequest:{...old.contextState.pullRequest,number:52}},globalState:snap.globalState},
   beforeManifestPublication:async()=>{guard.open();await resume.pending;}};
  const done=repo.create(transaction,{assertOwned:async()=>{if(lost)throw new StorageRootLeaseLostError();}});
  await Promise.race([guard.pending,done.then(()=>assert.fail("expected guarded create"))]);
  lost=true;resume.open();
  const result=await done.then(()=>"published",e=>e.name);
  assert.equal(result,"StorageRootLeaseLostError");
  assert.equal(await f.state(52),undefined);
 }finally{resume.open();await f.dispose();}
});

test("the editor fence is checked after the final asynchronous lease check", async () => {
 const f = await createPr108ProductionFixture({contexts:[53],contextHead:"D"});
 try {
  const previous = await f.durableFiles();
  const old = await f.state(53);
  const snap = await f.snapshot();
  const repo = new FileSystemReviewStateRepository({storageUris:f.storageUris});
  const contextId = old.contextState.contextId.replace(/53$/,"52");
  let ticketIssued = false, editorCurrent = true, fenceRan = false;
  const transaction = {
   repositoryId:old.contextState.repositoryId, contextId,
   expected:{contextState:undefined,globalState:snap.globalState},
   next:{contextState:{...old.contextState,contextId,pullRequest:{...old.contextState.pullRequest,number:52}},globalState:snap.globalState},
   beforeManifestPublication:async()=>{
    ticketIssued=true;
    return ()=>{fenceRan=true;if (!editorCurrent) throw new Error("editor fence invalidated");};
   },
  };
  await assert.rejects(
    repo.create(transaction,{assertOwned:async()=>{if(ticketIssued)editorCurrent=false;}}),
    /editor fence invalidated/u,
  );
  assert.equal(fenceRan,true);
  assert.equal(await f.state(52),undefined);
  assert.deepEqual(await f.durableFiles(),previous,"manifest and staging are unchanged while the lease is still held");
 }finally {await f.dispose();}
});
