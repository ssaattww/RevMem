import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import { createNodeLocalGitAdapter } from "../../src/adapters/local-git/index";
import {
  OperationFeedback,
  formatOperationLogEntry,
  withCurrentContextDiagnosticStep,
  type OperationFeedbackContext,
  type OperationFeedbackHost,
  type OperationLogEntry,
  type PullRequestRefreshDiagnostic,
} from "../../src/application/operation-feedback/index";
import {
  gitCurrentContextSnapshot,
  inspectCurrentContextDocument,
  isNonGitCurrentContextWorkspace,
  resolveMissingRepositoryFallback,
  selectedCurrentContextRepositoryRoot
} from "../../src/composition/current-context/git-context-inspection";
import { resolveCurrentContextRepositories } from "../../src/application/review-context/repository-resolution";
import {
  CurrentContextBranchRefreshError,
  CurrentContextRuntimeCoordinator,
  CurrentContextCandidateSelection,
  CurrentContextRuntimeComposition,
  CurrentContextUiController,
  currentContextSelectionKey,
  type CurrentContextUiHost,
  type CurrentContextUiSnapshot
} from "../../src/ui/current-context/index";
import { createTemporaryGitRepository } from "../support/temporary-git-repository";

const branchSnapshot = (
  label: string,
  branchRef: string
): CurrentContextUiSnapshot => ({
  context: {
    kind: "branch",
    label,
    detail: "/repo",
    selection: {
      kind: "branch",
      repositoryId: "repo",
      repositoryRoot: "/repo",
      branchRef
    }
  },
  progress: undefined
});

test("Issue #136 keeps a verified branch and clears old PR Progress when the refreshed PR list fails", async () => {
  const events: string[] = [];
  const branch = branchSnapshot("checked-out", "refs/heads/checked-out");
  const controller = new CurrentContextUiController(createHost(events), {
    recompute: async () => branch,
    selectContext: async () => branch,
  });
  const coordinator = new CurrentContextRuntimeCoordinator(controller, {
    setSelectedContext: (selection) => events.push(`selection:${selection?.kind ?? "none"}`),
    acceptCurrentContextPreparation: (selection) => events.push(`preparation:${selection?.kind ?? "none"}`),
    refreshDependents: async () => {
      events.push("refresh-list");
      throw new Error("private repository path must not be copied to the UI");
    },
    clearPullRequestProgress: () => { events.push("clear-old-progress"); },
  });

  await assert.rejects(
    () => coordinator.refreshFromReviewContexts(),
    (error: unknown) => error instanceof CurrentContextBranchRefreshError,
  );

  assert.deepEqual(events, [
    "tree:Branch: checked-out",
    "status:$(git-branch) checked-out",
    "selection:branch",
    "preparation:branch",
    "refresh-list",
    "clear-old-progress",
  ]);
});

test("Issue #136 coalesces an identical active-editor refresh and records the replacement cause", async () => {
  const entries: OperationLogEntry[] = [];
  const feedbackHost: OperationFeedbackHost = {
    showBusy() {}, clearBusy() {}, appendLog(entry) { entries.push(entry); }, revealLog() {},
  };
  const feedback = new OperationFeedback(feedbackHost, () => 1);
  const pending: Array<() => void> = [];
  const signals: AbortSignal[] = [];
  const starts: Array<() => void> = [];
  let recomputes = 0;
  const controller = {
    refresh: (signal?: AbortSignal) => {
      recomputes += 1;
      if (signal !== undefined) signals.push(signal);
      const finish = new Promise<void>((resolve) => {
        pending.push(resolve);
        starts[recomputes - 1]?.();
      });
      return finish.then(() => ({ snapshot: branchSnapshot("active", "refs/heads/active"), stale: false }));
    },
    selectContext: async () => branchSnapshot("active", "refs/heads/active"),
    failClosed() {},
  } as unknown as CurrentContextUiController;
  const coordinator = new CurrentContextRuntimeCoordinator(controller, { refreshDependents() {} });
  const refreshWithKey = coordinator.refresh.bind(coordinator) as unknown as (
    signal: AbortSignal | undefined,
    context: OperationFeedbackContext,
    options: undefined,
    trigger: "active-editor-change",
    request: { readonly coalescingKey: string },
  ) => Promise<void>;
  const firstStarted = new Promise<void>((resolve) => { starts[0] = resolve; });
  const first = feedback.run("Current Contextを更新", (context) =>
    refreshWithKey(undefined, context, undefined, "active-editor-change", { coalescingKey: "file:///private/one.ts" }));
  await firstStarted;
  const second = feedback.run("Current Contextを更新", (context) =>
    refreshWithKey(undefined, context, undefined, "active-editor-change", { coalescingKey: "file:///private/one.ts" }));
  await Promise.resolve();
  assert.equal(recomputes, 1, "the duplicate request should join the in-flight recomputation");
  assert.equal(signals[0]?.aborted, false, "coalescing must not abort the current owner");

  const secondStarted = new Promise<void>((resolve) => { starts[1] = resolve; });
  const replacement = feedback.run("Current Contextを更新", (context) =>
    refreshWithKey(undefined, context, undefined, "active-editor-change", { coalescingKey: "file:///private/two.ts" }));
  await secondStarted;
  const coalesced = entries.find((entry) => String(entry.pullRequestRefresh?.status) === "coalesced");
  assert.ok(coalesced, "the coalesced trigger must be visible in diagnostics");
  assert.equal(coalesced?.pullRequestRefresh?.reasonCode, "duplicate-trigger-coalesced");
  const replacementTerminal = entries.find((entry) => entry.pullRequestRefresh?.generation === 1 &&
    entry.pullRequestRefresh.stage === "current-context" && entry.pullRequestRefresh.status === "superseded");
  const replacementDetails = replacementTerminal?.pullRequestRefresh as (PullRequestRefreshDiagnostic & {
    readonly supersededByGeneration?: number;
    readonly causedByOperationId?: number;
  });
  assert.equal(replacementDetails?.supersededByGeneration, 2);
  assert.equal(replacementDetails?.causedByOperationId, 3);
  assert.equal(signals[0]?.aborted, true, "a different editor request must abort the stale generation");
  assert.doesNotMatch(JSON.stringify(entries), /private\/one|private\/two|one\.ts|two\.ts/u,
    "coalescing identities stay internal and never enter Output logs");

  pending[1]!();
  await replacement;
  pending[0]!();
  await Promise.all([first, second]);
  assert.equal(recomputes, 2, "only the changed request should start new work");
});

const pullRequestSnapshot: CurrentContextUiSnapshot = {
  context: {
    kind: "pull-request",
    label: "#42",
    detail: "Improve context UI",
    baseRevision: "1111111111111111111111111111111111111111",
    headRevision: "2222222222222222222222222222222222222222"
  },
  progress: {
    reviewedLineCount: 20,
    totalLineCount: 40,
    progress: 0.5
  }
};

test("pull request, branch, and workspace labels are projected consistently", () => {
  const host = createHost();
  const controller = new CurrentContextUiController(host);

  controller.update(pullRequestSnapshot);
  assert.equal(host.contextLabel, "PR #42");
  assert.equal(host.contextDescription, "Improve context UI");
  assert.equal(host.statusText, "$(git-pull-request) PR #42: 50%");

  controller.update({
    context: { kind: "branch", label: "feature/t305", detail: "local branch" },
    progress: { reviewedLineCount: 3, totalLineCount: 4, progress: 0.75 }
  });
  assert.equal(host.contextLabel, "Branch: feature/t305");
  assert.equal(host.statusText, "$(git-branch) feature/t305: 75%");

  controller.update({
    context: { kind: "workspace", label: "sample-workspace" },
    progress: undefined
  });
  assert.equal(host.contextLabel, "Workspace: sample-workspace");
  assert.equal(host.statusText, "$(folder) sample-workspace");
});

test("branch selection identity remains stable when HEAD advances", () => {
  const before: CurrentContextUiSnapshot = {
    context: {
      kind: "branch",
      label: "feature/t305-context-ui",
      detail: "/repo",
      headRevision: "1111111111111111111111111111111111111111"
    },
    progress: undefined
  };
  const after: CurrentContextUiSnapshot = {
    context: {
      kind: "branch",
      label: "feature/t305-context-ui",
      detail: "/repo",
      headRevision: "2222222222222222222222222222222222222222"
    },
    progress: undefined
  };

  assert.equal(currentContextSelectionKey(before), currentContextSelectionKey(after));
});

test("select applies the authoritative selected snapshot", async () => {
  const events: string[] = [];
  const selected: CurrentContextUiSnapshot = {
    context: { kind: "branch", label: "selected", detail: "/repo" },
    progress: { reviewedLineCount: 8, totalLineCount: 10, progress: 0.8 }
  };
  const host = createHost(events);
  const controller = new CurrentContextUiController(host, {
    recompute: async () => pullRequestSnapshot,
    selectContext: async () => {
      events.push("select");
      return selected;
    }
  });

  await controller.selectContext();

  assert.deepEqual(events, [
    "select",
    "tree:Branch: selected",
    "status:$(git-branch) selected: 80%"
  ]);
});

test("runtime coordinator refreshes dependents after selected UI is applied", async () => {
  const events: string[] = [];
  const controller = new CurrentContextUiController(createHost(events), {
    recompute: async () => pullRequestSnapshot,
    selectContext: async () => ({
      context: { kind: "workspace", label: "chosen" },
      progress: undefined
    })
  });
  const coordinator = new CurrentContextRuntimeCoordinator(controller, {
    refreshDependents: () => {
      events.push("dependents");
    }
  });

  await coordinator.selectContext();

  assert.deepEqual(events, [
    "tree:Workspace: chosen",
    "status:$(folder) chosen",
    "dependents"
  ]);
});

test("selected context identity is applied to the review runtime before decorations refresh", async () => {
  const events: string[] = [];
  const selection = {
    kind: "workspace" as const,
    workspaceFolderUri: { scheme: "file", "authority": "", path: "/workspace" }
  };
  const controller = new CurrentContextUiController(createHost(events), {
    recompute: async () => undefined,
    selectContext: async () => ({
      context: { kind: "workspace", label: "chosen", selection },
      progress: undefined
    } as CurrentContextUiSnapshot)
  });
  const refresher = {
    setSelectedContext: (value: typeof selection | undefined) => {
      events.push(`selection:${value?.kind ?? "automatic"}`);
    },
    refreshDependents: () => {
      events.push("dependents");
    }
  };
  const coordinator = new CurrentContextRuntimeCoordinator(controller, refresher);

  await coordinator.selectContext();

  assert.deepEqual(events, [
    "tree:Workspace: chosen",
    "status:$(folder) chosen",
    "selection:workspace",
    "dependents"
  ]);
});

test("refresh replaces a disappeared selected branch identity with the authoritative fallback before dependent refresh", async () => {
  const events: string[] = [];
  const oldSelection = {
    kind: "branch" as const,
    repositoryId: "repo",
    repositoryRoot: "/repo",
    branchRef: "refs/heads/old"
  };
  const fallbackSelection = {
    kind: "workspace" as const,
    workspaceFolderUri: { scheme: "file", authority: "", path: "/workspace" }
  };
  let current: CurrentContextUiSnapshot = {
    context: { kind: "branch", label: "old", selection: oldSelection },
    progress: undefined
  };
  const controller = new CurrentContextUiController(createHost(events), {
    recompute: async () => current,
    selectContext: async () => current
  });
  const coordinator = new CurrentContextRuntimeCoordinator(controller, {
    setSelectedContext: (selection) => {
      events.push(`selection:${selection?.kind}:${selection?.kind === "branch" ? selection.branchRef : "workspace"}`);
    },
    refreshDependents: () => {
      events.push("dependents");
    }
  });

  await coordinator.selectContext();
  current = {
    context: { kind: "workspace", label: "fallback", selection: fallbackSelection },
    progress: undefined
  };
  await coordinator.refresh();

  assert.deepEqual(events, [
    "tree:Branch: old",
    "status:$(git-branch) old",
    "selection:branch:refs/heads/old",
    "dependents",
    "tree:Workspace: fallback",
    "status:$(folder) fallback",
    "selection:workspace:workspace",
    "dependents"
  ]);
});

test("production candidate selection resolves accepted Quick Pick, branch replacement, disappearance, and detached identities", async () => {
  const selection = new CurrentContextCandidateSelection();
  const oldBranch = branchSnapshot("old", "refs/heads/old");
  const newBranch = branchSnapshot("new", "refs/heads/new");
  const workspace: CurrentContextUiSnapshot = {
    context: {
      kind: "workspace",
      label: "fallback",
      selection: {
        kind: "workspace",
        workspaceFolderUri: { scheme: "file", authority: "", path: "/workspace" }
      }
    },
    progress: undefined
  };
  const detached: CurrentContextUiSnapshot = {
    context: {
      kind: "branch",
      label: "0123456789ab",
      selection: {
        kind: "detached",
        repositoryId: "other-repo",
        repositoryRoot: "/other",
        headRevision: "0123456789abcdef0123456789abcdef01234567"
      }
    },
    progress: undefined
  };
  const quickPickCalls: string[] = [];

  const selected = await selection.select([oldBranch, workspace], async (candidates) => {
    quickPickCalls.push(candidates.map((candidate) => candidate.context.label).join(","));
    return candidates[0];
  });
  assert.equal(selected, oldBranch);
  selection.acceptExplicit(selected);
  assert.equal(selection.resolve([newBranch, workspace], newBranch), newBranch);
  assert.equal(selection.resolve([workspace], workspace), workspace);

  const detachedSelection = await selection.select(
    [detached, workspace],
    async (candidates) => candidates[0]
  );
  assert.notEqual(detachedSelection, undefined);
  if (detachedSelection === undefined) {
    throw new Error("The test Quick Pick must return its detached candidate.");
  }
  selection.acceptExplicit(detachedSelection);
  assert.equal(selection.resolve([detached, workspace], workspace)?.context.selection?.kind, "detached");
  assert.deepEqual(quickPickCalls, ["old,fallback"]);
});

test("T609 background recompute never opens a multi-root Quick Pick while an explicit refresh does", async () => {
  const first = branchSnapshot("first", "refs/heads/first");
  const second = branchSnapshot("second", "refs/heads/second");
  let quickPickCalls = 0;
  const composition = new CurrentContextRuntimeComposition(new CurrentContextCandidateSelection(), {
    enumerateCandidates: async () => [first, second],
    resolveFallback: async () => undefined,
    requestSelection: async (available) => {
      quickPickCalls += 1;
      return available[0];
    }
  });

  assert.deepEqual(
    await composition.recompute(undefined, undefined, { allowInteraction: false }),
    { kind: "unresolved" },
    "activation and active-editor refresh must retain the accepted state when multiple roots remain"
  );
  assert.equal(quickPickCalls, 0, "background recompute must not invoke the Quick Pick port");
  assert.equal(
    await composition.recompute(undefined, undefined, { allowInteraction: true }),
    first,
    "the explicit refresh command remains the user-interactive selection path"
  );
  assert.equal(quickPickCalls, 1);
});

test("explicit Current Context selection prepares PR candidates before its Quick Pick without changing background refresh", async () => {
  const branch = branchSnapshot("private branch", "refs/heads/private");
  let candidates: readonly CurrentContextUiSnapshot[] = [branch];
  let connectionPrompts = 0;
  let quickPickCandidates: readonly CurrentContextUiSnapshot[] = [];
  const port = {
    enumerateCandidates: async () => candidates,
    resolveFallback: async (available: readonly CurrentContextUiSnapshot[]) => available[0],
    requestSelection: async (available: readonly CurrentContextUiSnapshot[]) => {
      quickPickCandidates = available;
      return available[0];
    },
    prepareExplicitSelection: async () => {
      connectionPrompts += 1;
      candidates = [pullRequestSnapshot];
    },
  };
  const composition = new CurrentContextRuntimeComposition(
    new CurrentContextCandidateSelection(),
    port as never,
  );

  await composition.recompute(undefined, undefined, { allowInteraction: false });
  assert.equal(connectionPrompts, 0, "background recompute must not request GitHub connection");

  const selected = await composition.selectContext();
  assert.equal(connectionPrompts, 1, "explicit selection must prepare GitHub PR candidates once");
  assert.deepEqual(quickPickCandidates, [pullRequestSnapshot], "the same Quick Pick must receive the detected PR candidate");
  assert.equal(selected, pullRequestSnapshot);
});

test("a stale candidate resolution cannot clear a newer explicit selection", async () => {
  const selection = new CurrentContextCandidateSelection();
  const selected = branchSnapshot("selected", "refs/heads/selected");
  const fallback = branchSnapshot("fallback", "refs/heads/fallback");

  selection.acceptExplicit(selected);
  assert.equal(selection.resolve([fallback], fallback), fallback);
  assert.equal(
    selection.resolve([selected, fallback], fallback),
    selected,
    "A resolution not accepted by the UI must not discard the explicit selection."
  );
});

test("Current Context does not select an outer candidate when the active document owner is unresolved", async () => {
  const outer = branchSnapshot("outer", "refs/heads/main");
  let selectionRequests = 0;
  const composition = new CurrentContextRuntimeComposition(new CurrentContextCandidateSelection(), {
    enumerateCandidates: async () => [outer],
    resolveFallback: async () => ({ kind: "unresolved" }),
    requestSelection: async () => {
      selectionRequests += 1;
      return outer;
    }
  });

  assert.deepEqual(await composition.recompute(undefined, undefined, { allowInteraction: true }), { kind: "unresolved" });
  assert.equal(selectionRequests, 0);
});

test("repository fallback prefers the active non-Git workspace over a retained unrelated Git root", () => {
  const oldRepository = branchSnapshot("old", "refs/heads/main");
  const workspace: CurrentContextUiSnapshot = {
    context: {
      kind: "workspace",
      label: "workspace B",
      selection: { kind: "workspace", workspaceFolderUri: { scheme: "file", authority: "", path: "/workspace-b" } }
    },
    progress: undefined
  };
  assert.equal(resolveMissingRepositoryFallback({
    candidates: [oldRepository, workspace],
    selectedRepositoryRoot: "/repo-a",
    activeDocumentPath: "/workspace-b/readme.md",
    activeWorkspaceCandidate: workspace
  }), workspace);
});

test("deleted owner fallback selects one independent survivor but keeps a nested outer owner unresolved", () => {
  const survivor: CurrentContextUiSnapshot = {
    context: { kind: "branch", label: "survivor", detail: "/workspace-b", selection: { kind: "branch", repositoryId: "b", repositoryRoot: "/workspace-b", branchRef: "refs/heads/main" } },
    progress: undefined
  };
  assert.equal(resolveMissingRepositoryFallback({
    candidates: [survivor],
    selectedRepositoryRoot: "/workspace-a",
    activeDocumentPath: "/workspace-a/deleted.ts"
  }), survivor);
  assert.deepEqual(resolveMissingRepositoryFallback({
    candidates: [{
      context: { kind: "branch", label: "outer", detail: "/workspace-a", selection: { kind: "branch", repositoryId: "a", repositoryRoot: "/workspace-a", branchRef: "refs/heads/main" } },
      progress: undefined
    }],
    selectedRepositoryRoot: "/workspace-a/nested",
    activeDocumentPath: "/workspace-a/nested/deleted.ts"
  }), { kind: "unresolved" });
  const other: CurrentContextUiSnapshot = {
    context: { kind: "branch", label: "other", detail: "/workspace-c", selection: { kind: "branch", repositoryId: "c", repositoryRoot: "/workspace-c", branchRef: "refs/heads/main" } },
    progress: undefined
  };
  assert.equal(resolveMissingRepositoryFallback({
    candidates: [survivor, other],
    selectedRepositoryRoot: "/workspace-a"
  }), undefined, "an ownerless manual refresh must retain the existing multi-root picker flow");
  assert.equal(resolveMissingRepositoryFallback({
    candidates: [survivor, other],
    selectedRepositoryRoot: "/workspace-a",
    activeDocumentPath: "/workspace-a/deleted.ts"
  }), undefined, "multiple independent survivors must defer to explicit selection");
});

test("a deleted nested pull-request owner cannot be replaced by its enclosing Git repository", async () => {
  const selectedPullRequest = {
    kind: "pull-request" as const,
    repositoryId: "nested",
    repositoryRoot: "/workspace/nested",
    contextId: "pr-context",
    pullRequestNumber: 134,
    headRevision: "1111111111111111111111111111111111111111"
  };
  const knownRoot = selectedCurrentContextRepositoryRoot(selectedPullRequest);
  assert.equal(knownRoot, "/workspace/nested");

  const candidates = await resolveCurrentContextRepositories({
    activeDocumentPath: "/workspace/nested/src/deleted.ts",
    openedDocumentPaths: [],
    knownRootPaths: [knownRoot],
    workspaceFolderPaths: ["/workspace"],
    inspectRepository: async () => ({
      kind: "repository",
      repository: { rootPath: "/workspace", repositoryId: "outer" }
    })
  });
  assert.deepEqual(candidates.map((candidate) => candidate.source), ["workspace-folder"]);

  const outerCandidate = gitCurrentContextSnapshot({
    rootPath: "/workspace",
    repositoryId: "outer",
    gitVersion: "2.44.0",
    branch: { kind: "branch", fullRef: "refs/heads/main" },
    head: "2222222222222222222222222222222222222222"
  });
  assert.deepEqual(resolveMissingRepositoryFallback({
    candidates: [outerCandidate],
    selectedRepositoryRoot: knownRoot,
    activeDocumentPath: "/workspace/nested/src/deleted.ts"
  }), { kind: "unresolved" });
});

test("production Git candidate and fallback composition keep a normal file on branch or detached runtime ownership", async () => {
  const repository = await createTemporaryGitRepository();
  const git = createNodeLocalGitAdapter();
  const documentFsPath = path.join(repository.path, "fixture.txt");
  const events: string[] = [];

  try {
    assert.equal(await isNonGitCurrentContextWorkspace(git, repository.path), false);
    const branchInspection = await inspectCurrentContextDocument(git, documentFsPath);
    assert.equal(branchInspection?.kind, "repository");
    if (branchInspection?.kind !== "repository") {
      throw new Error("The temporary Git file must resolve to its repository.");
    }
    const branch = gitCurrentContextSnapshot(branchInspection.repository);
    assert.equal(branch.context.selection?.kind, "branch");

    let candidates = [branch];
    const composition = new CurrentContextRuntimeComposition(
      new CurrentContextCandidateSelection(),
      {
        enumerateCandidates: async () => candidates,
        resolveFallback: async (available) => available[0],
        requestSelection: async (available) => available[0]
      }
    );
    const controller = new CurrentContextUiController(createHost(events), {
      recompute: () => composition.recompute(),
      selectContext: () => composition.selectContext(),
      acceptRecomputed: (snapshot) => composition.acceptRecomputed(snapshot),
      acceptExplicit: (snapshot) => composition.acceptExplicit(snapshot)
    });
    const coordinator = new CurrentContextRuntimeCoordinator(controller, {
      setSelectedContext: (selection) => {
        events.push(`runtime:${selection?.kind === "branch"
          ? selection.branchRef
          : selection?.kind === "detached" ? selection.headRevision : "automatic"}`);
      },
      refreshDependents: () => {
        events.push("dependents");
      }
    });

    await coordinator.refresh();
    await repository.runGit(["checkout", "--detach", repository.headCommit]);
    const detachedInspection = await inspectCurrentContextDocument(git, documentFsPath);
    assert.equal(detachedInspection?.kind, "repository");
    if (detachedInspection?.kind !== "repository") {
      throw new Error("The detached temporary Git file must resolve to its repository.");
    }
    const detached = gitCurrentContextSnapshot(detachedInspection.repository);
    assert.equal(detached.context.selection?.kind, "detached");
    candidates = [detached];
    await coordinator.refresh();

    assert.deepEqual(events, [
      "tree:Branch: main",
      "status:$(git-branch) main",
      "runtime:refs/heads/main",
      "dependents",
      `tree:Branch: ${repository.headCommit.slice(0, 12)}`,
      `status:$(git-branch) ${repository.headCommit.slice(0, 12)}`,
      `runtime:${repository.headCommit}`,
      "dependents"
    ]);
  } finally {
    await repository.cleanup();
  }
});

test("Current Context document and workspace inspection skip only their own stat ENOENT", async () => {
  const documentPath = path.resolve("missing", "fixtures", "deleted.ts");
  const documentDirectory = path.dirname(documentPath);
  const documentEnoent = Object.assign(new Error("missing document directory"), {
    code: "ENOENT", syscall: "stat", path: documentDirectory
  });
  const calls: string[] = [];
  const git = {
    inspectRepository: async (candidate: string) => {
      calls.push(candidate);
      throw documentEnoent;
    }
  };

  assert.equal(await inspectCurrentContextDocument(git, documentPath), undefined);
  assert.deepEqual(calls, [documentDirectory]);
  assert.equal(await isNonGitCurrentContextWorkspace(git, documentDirectory), false);

  const denied = Object.assign(new Error("denied"), {
    code: "EACCES", syscall: "stat", path: documentDirectory
  });
  await assert.rejects(inspectCurrentContextDocument({
    inspectRepository: async () => { throw denied; }
  }, documentPath), (error: unknown) => error === denied);
  await assert.rejects(isNonGitCurrentContextWorkspace({
    inspectRepository: async () => { throw denied; }
  }, documentDirectory), (error: unknown) => error === denied);
});

test("Git-unavailable workspace fallback keeps the production candidate Tree Status and runtime selection aligned", async () => {
  const events: string[] = [];
  const unavailableGit = {
    inspectRepository: async () => ({
      kind: "git-unavailable" as const,
      executable: "git"
    })
  };
  const workspace: CurrentContextUiSnapshot = {
    context: {
      kind: "workspace",
      label: "fallback workspace",
      selection: {
        kind: "workspace",
        workspaceFolderUri: { scheme: "file", authority: "", path: "/workspace" }
      }
    },
    progress: undefined
  };
  assert.equal(await isNonGitCurrentContextWorkspace(unavailableGit, "/workspace"), true);
  const composition = new CurrentContextRuntimeComposition(
    new CurrentContextCandidateSelection(),
    {
      enumerateCandidates: async () => [workspace],
      resolveFallback: async (available) => available[0],
      requestSelection: async (available) => available[0]
    }
  );
  const controller = new CurrentContextUiController(createHost(events), {
    recompute: () => composition.recompute(),
    selectContext: () => composition.selectContext(),
    acceptRecomputed: (snapshot) => composition.acceptRecomputed(snapshot),
    acceptExplicit: (snapshot) => composition.acceptExplicit(snapshot)
  });
  const coordinator = new CurrentContextRuntimeCoordinator(controller, {
    setSelectedContext: (selection) => {
      events.push(`runtime:${selection?.kind ?? "automatic"}`);
    },
    refreshDependents: () => {
      events.push("dependents");
    }
  });

  await coordinator.refresh();

  assert.deepEqual(events, [
    "tree:Workspace: fallback workspace",
    "status:$(folder) fallback workspace",
    "runtime:workspace",
    "dependents"
  ]);
});

test("unexpected workspace Git inspection failures propagate instead of becoming a fallback candidate", async () => {
  const failure = new Error("permission denied while inspecting /workspace");
  await assert.rejects(
    isNonGitCurrentContextWorkspace(
      { inspectRepository: async () => { throw failure; } },
      "/workspace"
    ),
    failure
  );
});

test("a Quick Pick choice is not committed when its candidate inventory changes without another controller generation", async () => {
  const oldBranch = branchSnapshot("old", "refs/heads/old");
  const newBranch = branchSnapshot("new", "refs/heads/new");
  const detached: CurrentContextUiSnapshot = {
    context: {
      kind: "branch",
      label: "0123456789ab",
      selection: {
        kind: "detached",
        repositoryId: "repo",
        repositoryRoot: "/repo",
        headRevision: "0123456789abcdef0123456789abcdef01234567"
      }
    },
    progress: undefined
  };

  for (const nextCandidates of [[newBranch], [detached], []] as const) {
    const events: string[] = [];
    let candidates: readonly CurrentContextUiSnapshot[] = [oldBranch];
    let resolvePick!: (snapshot: CurrentContextUiSnapshot) => void;
    const pendingPick = new Promise<CurrentContextUiSnapshot>((resolve) => {
      resolvePick = resolve;
    });
    const composition = new CurrentContextRuntimeComposition(
      new CurrentContextCandidateSelection(),
      {
        enumerateCandidates: async () => candidates,
        resolveFallback: async (available) => available[0],
        requestSelection: async () => pendingPick
      }
    );
    const controller = new CurrentContextUiController(createHost(events), {
      recompute: () => composition.recompute(),
      selectContext: () => composition.selectContext(),
      acceptRecomputed: (snapshot) => composition.acceptRecomputed(snapshot),
      acceptExplicit: (snapshot) => composition.acceptExplicit(snapshot)
    });
    const coordinator = new CurrentContextRuntimeCoordinator(controller, {
      setSelectedContext: (selection) => {
        events.push(`runtime:${selection?.kind ?? "automatic"}`);
      },
      refreshDependents: () => {
        events.push("dependents");
      }
    });

    const pendingCommand = coordinator.selectContext();
    candidates = nextCandidates;
    resolvePick(oldBranch);
    await pendingCommand;

    assert.deepEqual(
      events,
      [],
      "A changed or disappeared inventory must not apply the old Quick Pick result."
    );
  }
});

test("a stale Quick Pick completion cannot replace the accepted explicit selection", async () => {
  const events: string[] = [];
  const selection = new CurrentContextCandidateSelection();
  const accepted = branchSnapshot("accepted", "refs/heads/accepted");
  const stale = branchSnapshot("stale", "refs/heads/stale");
  let resolveStale!: (snapshot: CurrentContextUiSnapshot) => void;
  const stalePick = new Promise<CurrentContextUiSnapshot>((resolve) => {
    resolveStale = resolve;
  });
  let selects = 0;
  let candidates = [stale];
  const composition = new CurrentContextRuntimeComposition(selection, {
    enumerateCandidates: async () => candidates,
    resolveFallback: async (available) => available[0],
    requestSelection: async () => {
      selects += 1;
      return selects === 1 ? stalePick : accepted;
    }
  });
  const controller = new CurrentContextUiController(createHost(events), {
    recompute: () => composition.recompute(),
    selectContext: () => composition.selectContext(),
    acceptRecomputed: (snapshot) => composition.acceptRecomputed(snapshot),
    acceptExplicit: (snapshot) => composition.acceptExplicit(snapshot)
  });
  const coordinator = new CurrentContextRuntimeCoordinator(controller, {
    setSelectedContext: (snapshot) => {
      events.push(`runtime:${snapshot?.kind === "branch" ? snapshot.branchRef : "automatic"}`);
    },
    refreshDependents: () => {
      events.push("dependents");
    }
  });

  const staleCommand = coordinator.selectContext();
  candidates = [accepted];
  await coordinator.selectContext();
  resolveStale(stale);
  await staleCommand;
  candidates = [accepted, stale];
  await coordinator.refresh();

  assert.deepEqual(events, [
    "tree:Branch: accepted",
    "status:$(git-branch) accepted",
    "runtime:refs/heads/accepted",
    "dependents",
    "tree:Branch: accepted",
    "status:$(git-branch) accepted",
    "runtime:refs/heads/accepted",
    "dependents"
  ]);
});

test("an accepted zero-candidate refresh clears Tree Status runtime and explicit selection before recovery", async () => {
  const events: string[] = [];
  const selected = branchSnapshot("selected", "refs/heads/selected");
  const recovered = branchSnapshot("recovered", "refs/heads/recovered");
  const selection = new CurrentContextCandidateSelection();
  let candidates: CurrentContextUiSnapshot[] = [selected];
  const host = createHost(events);
  const composition = new CurrentContextRuntimeComposition(selection, {
    enumerateCandidates: async () => candidates,
    resolveFallback: async (available) => available[0],
    requestSelection: async (available) => available[0]
  });
  const controller = new CurrentContextUiController(host, {
    recompute: () => composition.recompute(),
    selectContext: () => composition.selectContext(),
    acceptRecomputed: (snapshot) => composition.acceptRecomputed(snapshot),
    acceptExplicit: (snapshot) => composition.acceptExplicit(snapshot)
  });
  const coordinator = new CurrentContextRuntimeCoordinator(controller, {
    setSelectedContext: (snapshot) => {
      events.push(`runtime:${snapshot?.kind === "branch" ? snapshot.branchRef : "automatic"}`);
    },
    refreshDependents: () => {
      events.push("dependents");
    }
  });

  await coordinator.selectContext();
  candidates = [];
  await coordinator.refresh();
  assert.equal(host.contextLabel, undefined);
  assert.equal(host.statusText, undefined);
  candidates = [recovered];
  await coordinator.refresh();

  assert.deepEqual(events, [
    "tree:Branch: selected",
    "status:$(git-branch) selected",
    "runtime:refs/heads/selected",
    "dependents",
    "tree:clear",
    "status:clear",
    "runtime:automatic",
    "dependents",
    "tree:Branch: recovered",
    "status:$(git-branch) recovered",
    "runtime:refs/heads/recovered",
    "dependents"
  ]);
});

test("production composition keeps successful Quick Pick Tree Status command and decoration runtime identity aligned", async () => {
  const events: string[] = [];
  const candidateSelection = new CurrentContextCandidateSelection();
  const oldBranch = branchSnapshot("old", "refs/heads/old");
  const newBranch = branchSnapshot("new", "refs/heads/new");
  const detached: CurrentContextUiSnapshot = {
    context: {
      kind: "branch",
      label: "other detached",
      selection: {
        kind: "detached",
        repositoryId: "other",
        repositoryRoot: "/other",
        headRevision: "0123456789abcdef0123456789abcdef01234567"
      }
    },
    progress: undefined
  };
  let candidates = [oldBranch];
  const composition = new CurrentContextRuntimeComposition(candidateSelection, {
    enumerateCandidates: async () => candidates,
    resolveFallback: async (available) => available[0],
    requestSelection: async (available) => available[0]
  });
  const controller = new CurrentContextUiController(createHost(events), {
    recompute: () => composition.recompute(),
    selectContext: () => composition.selectContext(),
    acceptRecomputed: (snapshot) => composition.acceptRecomputed(snapshot),
    acceptExplicit: (snapshot) => composition.acceptExplicit(snapshot)
  });
  const coordinator = new CurrentContextRuntimeCoordinator(controller, {
    setSelectedContext: (selection) => {
      events.push(`runtime:${selection?.kind}:${selection?.kind === "branch"
        ? selection.branchRef
        : selection?.kind === "detached" ? selection.repositoryRoot : "automatic"}`);
    },
    refreshDependents: () => {
      events.push("command-and-decoration-refresh");
    }
  });

  await coordinator.selectContext();
  candidates = [newBranch];
  await coordinator.refresh();
  candidates = [detached];
  await coordinator.selectContext();

  assert.deepEqual(events, [
    "tree:Branch: old",
    "status:$(git-branch) old",
    "runtime:branch:refs/heads/old",
    "command-and-decoration-refresh",
    "tree:Branch: new",
    "status:$(git-branch) new",
    "runtime:branch:refs/heads/new",
    "command-and-decoration-refresh",
    "tree:Branch: other detached",
    "status:$(git-branch) other detached",
    "runtime:detached:/other",
    "command-and-decoration-refresh"
  ]);
});

test("Git refresh failures are reported instead of escaping fire-and-forget activation and editor events", async () => {
  const controller = new CurrentContextUiController(createHost(), {
    recompute: async () => {
      throw new Error("Git inspection failed for /workspace");
    },
    selectContext: async () => undefined
  });
  const coordinator = new CurrentContextRuntimeCoordinator(controller, {
    refreshDependents: () => undefined
  });
  const reported: string[] = [];

  await (coordinator as unknown as {
    refreshWithErrorBoundary(report: (error: unknown) => void): Promise<void>;
  }).refreshWithErrorBoundary((error) => {
    reported.push(error instanceof Error ? error.message : String(error));
  });

  assert.deepEqual(reported, ["Git inspection failed for /workspace"]);
});

test("refresh ignores stale asynchronous snapshots", async () => {
  let resolveFirst!: (snapshot: CurrentContextUiSnapshot) => void;
  const first = new Promise<CurrentContextUiSnapshot>((resolve) => {
    resolveFirst = resolve;
  });
  const host = createHost();
  let calls = 0;
  const controller = new CurrentContextUiController(host, {
    recompute: async () => ++calls === 1
      ? first
      : { context: { kind: "branch", label: "new" }, progress: undefined },
    selectContext: async () => undefined
  });

  const staleRefresh = controller.refresh();
  await controller.refresh();
  resolveFirst({ context: { kind: "branch", label: "old" }, progress: undefined });
  await staleRefresh;

  assert.equal(host.contextLabel, "Branch: new");
});

test("T606 never retries a Current Context Quick Pick selection after a retryable failure", async () => {
  let selections = 0;
  const controller = new CurrentContextUiController(createHost(), {
    recompute: async () => undefined,
    selectContext: async () => {
      selections += 1;
      throw Object.assign(new Error("selection transport failed"), { code: "ECONNRESET" });
    },
  });
  await assert.rejects(() => controller.selectContext(), /selection transport failed/u);
  assert.equal(selections, 1);
});

const createHost = (events: string[] = []): CurrentContextUiHost & {
  contextLabel?: string;
  contextDescription?: string;
  statusText?: string;
} => ({
  setCurrentContext(item) {
    this.contextLabel = item.label;
    this.contextDescription = item.description;
    events.push(`tree:${item.label}`);
  },
  setStatusBar(item) {
    this.statusText = item.text;
    events.push(`status:${item.text}`);
  },
  clearCurrentContext() {
    this.contextLabel = undefined;
    this.contextDescription = undefined;
    events.push("tree:clear");
  },
  clearStatusBar() {
    this.statusText = undefined;
    events.push("status:clear");
  }
});

for (const detailed of [false, true]) {
  for (const stage of ["repository-root-resolution", "repository-context-catalog", "candidate-enumeration", "quick-pick", "post-picker-revalidation", "success", "cancelled"] as const) {
    test("Issue142 explicit selection: " + stage + " detailed=" + detailed, async () => {
      const logs: OperationLogEntry[] = [];
      const host = { showBusy() {}, clearBusy() {}, appendLog(entry: OperationLogEntry) { logs.push(entry); }, revealLog() {}, isDetailedDiagnosticsEnabled: () => detailed };
      const feedback = new OperationFeedback(host, () => 1);
      const snapshot = branchSnapshot("main", "refs/heads/main");
      const problem = Object.assign(new Error("invalid metadata Authorization: Bearer dummyPrivateValue", {
        cause: new Error("catalog unavailable password=\"sample password\"") }), { code: "EACCES" });
      let enumerations = 0;
      const runtime = new CurrentContextRuntimeComposition(new CurrentContextCandidateSelection(), {
        prepareExplicitSelection: async (_signal, ctx) => {
          if (stage === "repository-root-resolution" || stage === "repository-context-catalog") {
            await withCurrentContextDiagnosticStep(ctx, stage, () => { throw problem; });
          }
        },
        enumerateCandidates: async () => {
          enumerations += 1;
          if ((stage === "candidate-enumeration" && enumerations === 1) || (stage === "post-picker-revalidation" && enumerations === 2)) throw problem;
          return [snapshot];
        },
        requestSelection: async () => {
          if (stage === "quick-pick") throw problem;
          return stage === "cancelled" ? undefined : snapshot;
        },
        resolveFallback: async () => snapshot,
      });
      const run = feedback.run("Current Contextを選択", ctx => runtime.selectContext(undefined, ctx));
      if (stage === "success" || stage === "cancelled") {
        const result = await run;
        assert.deepEqual(result, stage === "success" ? snapshot : { kind: "cancelled" });
        assert.equal(enumerations, stage === "success" ? 2 : 1);
        assert.equal(logs.some(e => e.selectionFailure !== undefined), false);
        return;
      }
      await assert.rejects(run, error => error === problem);
      const failures = logs.filter(e => e.event === "failed");
      assert.equal(failures.length, 1);
      assert.equal(failures[0]?.operationId, logs[0]?.operationId);
      const output = formatOperationLogEntry(failures[0]!);
      assert.equal(failures[0]?.selectionFailure, "stage=" + stage + " reason=EACCES");
      assert.doesNotMatch(output, /invalid metadata|catalog unavailable/u);
      assert.doesNotMatch(JSON.stringify(logs), /dummyPrivateValue|sample password/u);
    });
  }
}

for (const detailed of [false, true]) {
  test("Issue142 does not expose filesystem paths or arbitrary dependency error text; detailed=" + detailed, async () => {
    const logs: OperationLogEntry[] = [];
    const host = { showBusy() {}, clearBusy() {}, appendLog(e: OperationLogEntry) { logs.push(e); }, revealLog() {}, isDetailedDiagnosticsEnabled: () => detailed };
    const feedback = new OperationFeedback(host);
    const missingPath = path.join(__filename, "..", "private-fixture-never-created", "confidential-source.ts");
    const missing = await stat(missingPath).then(() => assert.fail("fixture must be absent"), err => err as NodeJS.ErrnoException);
    assert.equal(missing.code, "ENOENT");
    assert.ok(missing.message.includes("confidential-source.ts"));
    let privateReads = 0;
    const getPrivate = (): never => {
      privateReads += 1;
      throw new Error("sensitive getter");
    };
    const forged = Object.defineProperties(new Error("Review Contexts repository is unavailable."), {
      code: { value: "REVIEW_CONTEXTS_REPOSITORY_UNAVAILABLE" },
      origin: { value: "review-contexts.resolve-repository" },
      stack: { get: getPrivate },
      message: { get: getPrivate },
      cause: { get: getPrivate },
    });
    for (const [error, reason] of [
      [missing, "ENOENT"], [new Error("sensitive wrapper", { cause: missing }), "ENOENT"],
      [Object.assign(new Error("sensitive source", { cause: "sensitive nested" }), { code: "sensitive arbitrary code" }), "unclassified"],
      ["sensitive thrown value", "unclassified"], [forged, "unclassified"],
    ] as const) {
      const start = logs.length;
      await assert.rejects(feedback.run("Current Contextを選択", ctx => withCurrentContextDiagnosticStep(ctx, "quick-pick", () => { throw error; })), e => e === error);
      const run = logs.slice(start);
      const terminals = run.filter(e => ["failed", "cancelled", "succeeded"].includes(e.event));
      assert.equal(terminals.length, 1);
      assert.equal(terminals[0]?.event, "failed");
      assert.equal(terminals[0]?.selectionFailure, "stage=quick-pick reason=" + reason);
      assert.doesNotMatch(JSON.stringify(run) + run.map(formatOperationLogEntry).join("\n"), /sensitive|private-fixture|confidential-source|origin=review-contexts\.resolve-repository/u);
    }
    assert.equal(privateReads, 0);
  });
}

test("Issue142 sink failure cannot replace a thrown error or prevent the following operation", async () => {
  for (const sink of ["appendLog", "revealLog", "showBusy", "clearBusy"] as const) {
    for (const detailed of [false, true]) {
      const original = Object.assign(new Error("private-body"), { code: "EACCES" });
      const attempts: OperationLogEntry[] = [];
      const fail = (name: string) => { if (name === sink) throw new Error("output unavailable"); };
      const host = {
        showBusy: () => fail("showBusy"), clearBusy: () => fail("clearBusy"),
        appendLog(e: OperationLogEntry) { attempts.push(e); fail("appendLog"); },
        revealLog: () => fail("revealLog"), isDetailedDiagnosticsEnabled: () => detailed,
      };
      const feedback = new OperationFeedback(host);
      await assert.rejects(feedback.run("Current Contextを選択", ctx => {
        feedback.reportDetail({ reason: "selection" }, ctx);
        return withCurrentContextDiagnosticStep(ctx, "quick-pick", () => { throw original; });
      }), err => err === original);
      assert.equal(await feedback.run("next", async () => 42), 42);
      assert.deepEqual(attempts.filter(e => ["failed", "succeeded"].includes(e.event)).map(e => [e.operationId, e.event]), [[1, "failed"], [2, "succeeded"]]);
    }
  }
});

test("Issue142 reports the observed call chain and safe cause without rendering an arbitrary stack", async () => {
  const logs: OperationLogEntry[] = [];
  const feedback = new OperationFeedback({showBusy() {}, clearBusy() {}, appendLog(e) { logs.push(e); }, revealLog() {}});
  const cycle = Object.assign(new Error("private body"), {code:"ENOENT",cause:undefined as unknown});
  cycle.cause = cycle;
  Object.defineProperty(cycle, "stack", {get() { throw new Error("must not evaluate private stack"); }});
  await assert.rejects(feedback.run("Current Contextを選択", ctx => withCurrentContextDiagnosticStep(ctx, "selection-preparation", () =>
    withCurrentContextDiagnosticStep(ctx, "repository-context-catalog", () => { throw cycle; }))), e => e === cycle);
  const text = formatOperationLogEntry(logs.at(-1)!);
  assert.match(text, /File or directory not found/);
  assert.match(text, /callChain=selectContext>selection-preparation>repository-context-catalog cause=cycle/);
  assert.doesNotMatch(text, /private|details were redacted/);
});
