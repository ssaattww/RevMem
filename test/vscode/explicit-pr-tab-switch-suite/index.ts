import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";

import * as vscode from "vscode";

import type { SelectedReviewContext } from "../../../src/application/review-context/index";
import type { ReviewRangeExtensionTestApi } from "../../../src/extension";

interface ExplicitPrHostApi extends ReviewRangeExtensionTestApi {
  drainCurrentContextStartupForTest(): Promise<void>;
  getCurrentContextTreeItemsForTest(): readonly vscode.TreeItem[];
  getCurrentContextSelectionRequestCountForTest(): number;
  getCurrentContextCancellationSnapshotForTest(): { readonly selectedContext: string | undefined };
  setCurrentContextSelectionForTest(choice: "first"): void;
}

const githubRepository = "revmem-fixture/explicit-pr-tabs";
const repositoryId = `github.com/${githubRepository}`;
const contextId = `github-pr:${repositoryId}#52`;
const discoveryWindowMs = 10_000;
const branch = "same-branch";
const tabNames = Array.from({ length: 9 }, (_, index) => `tab-${index}.txt`);
const execFileAsync = promisify(execFile);

const barrier = () => {
  let release: (() => void) | undefined;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  assert.ok(release);
  return { pending, release };
};

/** Holds the first GitHub reply while real VS Code editor events occur, then completes one registered selection. */
export async function run(): Promise<void> {
  const folder = vscode.workspace.workspaceFolders?.[0];
  const extension = vscode.extensions.getExtension<ExplicitPrHostApi>("taiga.review-range-tracker");
  assert.ok(folder && extension);
  const root = folder.uri.fsPath;
  const git = async (...args: string[]) => (await execFileAsync("git", args, { cwd: root, windowsHide: true })).stdout.trim();
  await git("init", "-b", "main");
  await git("config", "user.name", "Review Range Host fixture");
  await git("config", "user.email", "review-range@example.invalid");
  await Promise.all(tabNames.map((name) => vscode.workspace.fs.writeFile(vscode.Uri.joinPath(folder.uri, name), Buffer.from("before\n"))));
  await git("add", ".");
  await git("commit", "-m", "base");
  const base = await git("rev-parse", "HEAD");
  await git("switch", "-c", branch);
  await vscode.workspace.fs.writeFile(vscode.Uri.joinPath(folder.uri, "tab-0.txt"), Buffer.from("after\n"));
  await git("commit", "-am", "head");
  const head = await git("rev-parse", "HEAD");
  await git("remote", "add", "origin", `https://github.com/${githubRepository}.git`);
  await git("update-ref", `refs/remotes/origin/${branch}`, head);
  await git("branch", "--set-upstream-to", `origin/${branch}`);

  const authModule: typeof import("../../../src/adapters/github/vscode-github-authentication-provider") =
    createRequire(join(extension.extensionPath, "package.json"))("./dist/adapters/github/vscode-github-authentication-provider.js");
  const auth = authModule.VsCodeGitHubAuthenticationProvider.prototype;
  const originalAccessToken = auth.getAccessToken;
  const originalFetch = globalThis.fetch;
  const firstList = barrier(), returnList = barrier();
  let requests = 0;
  const metadata = {
    number: 52, title: "Fixture pull request", html_url: `https://github.com/${githubRepository}/pull/52`,
    state: "open", merged_at: null, changed_files: 1, base: { ref: "main", sha: base },
    head: { ref: branch, repo: { full_name: githubRepository }, sha: head }
  };
  auth.getAccessToken = async () => undefined;
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.hostname, "api.github.com");
    const prefix = `/repos/${githubRepository}/`;
    assert.ok(url.pathname.startsWith(prefix), `unexpected GitHub fixture path: ${url.pathname}`);
    const endpoint = url.pathname.slice(prefix.length);
    if (endpoint === "pulls") {
      requests++;
      assert.equal(url.searchParams.get("head"), `revmem-fixture:${branch}`);
      firstList.release();
      await returnList.pending;
      init?.signal?.throwIfAborted();
      return Response.json([metadata]);
    }
    if (endpoint === "pulls/52") return Response.json(metadata);
    if (endpoint.startsWith("compare/")) return Response.json({ merge_base_commit: { sha: base } });
    throw new Error(`unhandled GitHub fixture endpoint: ${endpoint}`);
  };
  try {
    const api = await extension.activate();
    const tabs = await Promise.all(tabNames.map((name) => vscode.workspace.openTextDocument(vscode.Uri.joinPath(folder.uri, name))));
    const initialTab = tabs[0];
    assert.ok(initialTab);
    await vscode.window.showTextDocument(initialTab, { preview: false });
    await api.drainCurrentContextStartupForTest();
    const readSaved = () => api.reviewStateRepository.load({ kind: "pull-request", repositoryId, contextId });
    assert.equal(await readSaved(), undefined, "test must start without a saved PR");

    const initialPickCount = api.getCurrentContextSelectionRequestCountForTest();
    api.setCurrentContextSelectionForTest("first");
    const selection = vscode.commands.executeCommand("reviewRange.selectContext");
    await Promise.race([
      firstList.pending,
      selection.then(() => assert.fail("registered command ended before reaching first GitHub list")),
      delay(discoveryWindowMs, undefined, { ref: false }).then(() => assert.fail("registered command did not reach first GitHub list"))
    ]);
    const editorDeadline = delay(discoveryWindowMs, undefined, { ref: false })
      .then(() => assert.fail("real VS Code did not report all eight active-editor events"));
    for (const tab of tabs.slice(1)) {
      const active = barrier();
      const observer = vscode.window.onDidChangeActiveTextEditor((editor) => {
        if (editor?.document.uri.toString() === tab.uri.toString()) active.release();
      });
      try {
        await Promise.race([
          vscode.window.showTextDocument(tab, { preview: false }).then(() => active.pending),
          editorDeadline
        ]);
      } finally {
        observer.dispose();
      }
    }
    assert.equal(await readSaved(), undefined, "switching tabs before the reply must not save a PR");
    returnList.release();
    await selection;

    const pickCount = api.getCurrentContextSelectionRequestCountForTest() - initialPickCount;
    const saved = await readSaved();
    assert.deepEqual({ requests, pickCount, savedPr: saved?.contextState.pullRequest?.number },
      { requests: 1, pickCount: 1, savedPr: 52 }, "the original command must pick and save, with no re-run");
    const selectedContext = api.getCurrentContextCancellationSnapshotForTest().selectedContext;
    assert.ok(selectedContext);
    assert.deepEqual(JSON.parse(selectedContext), {
      kind: "pull-request", repositoryId, repositoryRoot: root, contextId, pullRequestNumber: 52, headRevision: head
    } satisfies SelectedReviewContext);
    const progress = api.getActivePullRequestProgressTreeForTest().find(({ openTarget }) =>
      openTarget.contextId === contextId && openTarget.baseSha === base &&
      openTarget.headSha === head && openTarget.originalDiffId.length > 0);
    assert.ok(progress, "PR Progress must contain the selected PR");
    const rows = api.getCurrentContextTreeItemsForTest().map(({ label, contextValue }) => ({ label, contextValue }));
    assert.deepEqual(rows, [{ label: "PR #52", contextValue: "reviewRange.currentContext" }]);
    console.log("explicit-pr-tab-switch/current-context", JSON.stringify({
      savedPr: saved?.contextState.pullRequest?.number, progressContextId: progress.openTarget.contextId, rows
    }));
  } finally {
    returnList.release();
    globalThis.fetch = originalFetch;
    auth.getAccessToken = originalAccessToken;
  }
}
