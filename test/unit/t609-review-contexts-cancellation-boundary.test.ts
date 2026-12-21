import assert from "node:assert/strict";
import Module, { createRequire } from "node:module";
import test from "node:test";
import { setImmediate as nextTurn } from "node:timers/promises";

import { settleReviewContextsRepositorySelection } from "../../src/application/review-contexts/repository-selection-cancellation";
import {
  ReviewContextsRepositorySelectionCancelled,
  resolveReviewContextsRepository,
} from "../../src/application/review-contexts/repository-selection";

import {
  CurrentContextCandidateSelection,
  CurrentContextRuntimeComposition,
  type CurrentContextUiSnapshot,
} from "../../src/ui/current-context/index";

const runtimeRequire = createRequire(__filename);

const loadWithVscode = <Runtime>(moduleName: string, vscode: object): Runtime => {
  const loader = Object.getOwnPropertyDescriptor(Module, "_load");
  assert.ok(loader && typeof loader.value === "function");
  Object.defineProperty(Module, "_load", {
    ...loader,
    value(request: string, ...args: unknown[]): unknown {
      return request === "vscode" ? vscode : Reflect.apply(loader.value, Module, [request, ...args]);
    },
  });
  try {
    const modulePath = runtimeRequire.resolve(moduleName);
    delete runtimeRequire.cache[modulePath];
    return runtimeRequire(modulePath);
  } finally {
    Object.defineProperty(Module, "_load", loader);
  }
};

const loadReviewContextsRuntime = () => {
  const commands = new Map<string, (...argumentsList: unknown[]) => Promise<unknown>>();
  const fakeVscode = {
    EventEmitter: class { public readonly event = () => undefined; public fire(): void {} public dispose(): void {} },
    TreeItem: class {}, ThemeIcon: class {}, TreeItemCollapsibleState: { None: 0 },
    window: { createTreeView: () => ({ dispose: () => undefined }) },
    commands: {
      registerCommand: (id: string, callback: (...argumentsList: unknown[]) => Promise<unknown>) => {
        commands.set(id, callback);
        return { dispose: () => undefined };
      },
    },
  };
  const runtime = loadWithVscode<typeof import("../../src/ui/review-contexts/vscode-review-contexts-runtime.js")>(
    "../../src/ui/review-contexts/vscode-review-contexts-runtime.js", fakeVscode,
  );
  return { commands, runtime };
};

test("T609-NR-004 preserves the existing provider projection for multi-root Quick Pick cancel and stale cancellation", async () => {
  const acceptedProjection = ["existing-context"];
  let clearCount = 0;
  let reportCount = 0;
  const boundary = {
    clear: () => { clearCount += 1; acceptedProjection.length = 0; },
    reportTerminalFailure: async () => { reportCount += 1; },
  };

  let cancellation: unknown;
  try {
    await resolveReviewContextsRepository({
      activeDocumentPath: undefined,
      openedDocumentPaths: [],
      knownRootPaths: [],
      workspaceFolderPaths: ["/workspace/one", "/workspace/two"],
      inspectRepository: async (rootPath) => ({
        kind: "repository" as const,
        repository: { rootPath, repositoryId: rootPath },
      }),
      requestSelection: async () => undefined,
    });
  } catch (error) {
    cancellation = error;
  }
  assert.ok(cancellation instanceof ReviewContextsRepositorySelectionCancelled);
  assert.equal(await settleReviewContextsRepositorySelection(cancellation, boundary), "cancelled");
  assert.deepEqual(acceptedProjection, ["existing-context"]);
  assert.equal(clearCount, 0);
  assert.equal(reportCount, 0);

  assert.equal(
    await settleReviewContextsRepositorySelection(new ReviewContextsRepositorySelectionCancelled(), boundary),
    "cancelled",
  );
  assert.deepEqual(acceptedProjection, ["existing-context"]);
  assert.equal(clearCount, 0);
  assert.equal(reportCount, 0);
});

test("Issue #136 superseded redetection cancellation preserves the accepted projection without reporting a failure", async () => {
  const acceptedProjection = ["accepted"];
  let clearCount = 0;
  let reportCount = 0;
  const outcome = await settleReviewContextsRepositorySelection(new DOMException("superseded", "AbortError"), {
    clear: () => { clearCount += 1; acceptedProjection.length = 0; },
    reportTerminalFailure: async () => { reportCount += 1; },
  });

  assert.equal(outcome, "cancelled");
  assert.deepEqual(acceptedProjection, ["accepted"]);
  assert.equal(clearCount, 0);
  assert.equal(reportCount, 0);
});

test("T609-NR-004 cancel and stale typed outcomes run one command without terminal reporting, clear, or post-cancel refresh", async () => {
  for (const selection of ["cancel", "stale"] as const) {
    const { commands, runtime } = loadReviewContextsRuntime();
    let loads = 0;
    let redetects = 0;
    const terminalErrors: unknown[] = [];
    const registered = runtime.registerReviewContextsRuntime({ subscriptions: [] } as never, {
      source: { load: async () => {
        loads += 1;
        return [{ label: "accepted", context: { contextId: "accepted", kind: "branch" } }] as never;
      } },
      controller: {
        redetectPullRequest: async () => {
          redetects += 1;
          throw new ReviewContextsRepositorySelectionCancelled();
        },
      } as never,
      refreshDecorations: async () => undefined,
      reportError: async (error) => { terminalErrors.push(error); },
    });
    await new Promise((resolve) => setImmediate(resolve));
    const loadsBeforeCancellation = loads;

    await commands.get("reviewRange.redetectPullRequest")!();

    assert.equal(redetects, 1, `${selection} runs the T405 command exactly once`);
    assert.equal(loads, loadsBeforeCancellation, `${selection} must not start a post-cancel provider refresh`);
    assert.equal(terminalErrors.length, 0, `${selection} must not report a terminal failure`);
    const projection = registered.getProjectionSnapshotForTest?.();
    assert.ok(projection, `${selection} Test-only projection snapshot must be available`);
    assert.deepEqual(
      projection.map((item) => item.context.contextId),
      ["accepted"],
      `${selection} must not clear the accepted provider projection`,
    );
  }
});

test("Issue #136 coalesces concurrent PR redetection commands into one operation and refresh", async () => {
  const { commands, runtime } = loadReviewContextsRuntime();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let redetectRequests = 0;
  let redetectionOperations = 0;
  let loads = 0;
  let activeRedetection: Promise<"completed"> | undefined;
  runtime.registerReviewContextsRuntime({ subscriptions: [] } as never, {
    source: { load: async () => { loads += 1; return []; } },
    controller: { redetectPullRequest: () => {
      redetectRequests += 1;
      if (activeRedetection !== undefined) return activeRedetection.then(() => "coalesced" as const);
      redetectionOperations += 1;
      activeRedetection = gate.then(() => "completed" as const);
      return activeRedetection;
    } } as never,
    refreshDecorations: async () => undefined,
    reportError: async () => undefined,
  });
  await new Promise((resolve) => setImmediate(resolve));
  const command = commands.get("reviewRange.redetectPullRequest")!;
  const first = command();
  const second = command();
  assert.equal(redetectRequests, 2, "the runtime must inspect the repository generation for a repeated trigger");
  assert.equal(redetectionOperations, 1, "same-generation requests still coalesce to one active operation");
  release();
  await Promise.all([first, second]);
  assert.equal(redetectionOperations, 1);
  assert.equal(loads, 2, "startup and one post-operation refresh are the only provider reads");
});

test("T609 ordinary active-editor refresh joins duplicate document requests without opening a picker", async () => {
  type DocumentName = "startup" | "a" | "b" | "ambiguous";
  type Editor = { readonly document: { readonly uri: { toString(): string } } };
  type Listener = (editor: Editor) => void;
  type Register = typeof import("../../src/ui/current-context/vscode-current-context-runtime.js").registerCurrentContextRuntime;
  type Inputs = Parameters<Register>;
  type TestInputs = [Pick<Inputs[0], "subscriptions">, Inputs[1], Inputs[2], Inputs[3]];
  const disposable = { dispose(): void {} };
  const listeners: Listener[] = [];
  const trees: Array<{ getChildren(): readonly { readonly label: string }[] }> = [];
  const { registerCurrentContextRuntime } = loadWithVscode<
    { registerCurrentContextRuntime(...input: TestInputs): ReturnType<Register> }
  >("../../src/ui/current-context/vscode-current-context-runtime.js", {
    EventEmitter: class { public readonly event = () => disposable; public fire(): void {} public dispose(): void {} },
    StatusBarAlignment: { Left: 1 },
    window: {
      registerTreeDataProvider: (_id: string, tree: typeof trees[number]) => { trees.push(tree); return disposable; },
      createStatusBarItem: () => ({ ...disposable, show(): void {}, hide(): void {} }),
      onDidChangeActiveTextEditor: (listener: Listener) => { listeners.push(listener); return disposable; },
    },
    commands: { registerCommand: () => disposable },
  });

  let active: DocumentName = "startup";
  const hold = () => {
    let release: (() => void) | undefined;
    const promise = new Promise<void>((resolve) => { release = resolve; });
    assert.ok(release);
    return { promise, release };
  };
  const first = hold(), second = hold();
  const lookups: Array<{ readonly document: DocumentName; readonly signal: AbortSignal | undefined }> = [];
  const errors: unknown[] = [];
  let pickerRequests = 0;
  const snapshot = (label: string): CurrentContextUiSnapshot => ({
    context: { kind: "branch", label }, progress: undefined,
  });
  const composition = new CurrentContextRuntimeComposition(new CurrentContextCandidateSelection(), {
    enumerateCandidates: async (signal) => {
      const document = active;
      lookups.push({ document, signal });
      if (document === "a") await first.promise;
      if (document === "b") await second.promise;
      return document === "ambiguous" ? [snapshot("left"), snapshot("right")] : [snapshot(document)];
    },
    resolveFallback: async (candidates) => candidates.length === 1 ? candidates[0] : undefined,
    requestSelection: async () => { pickerRequests++; return undefined; },
  });
  const runtime = registerCurrentContextRuntime({ subscriptions: [] }, {
    recompute: (signal, feedback, options) => composition.recompute(signal, feedback, options),
    selectContext: (signal, feedback) => composition.selectContext(signal, feedback),
  }, { refreshDependents: () => undefined }, (error) => { errors.push(error); });
  try {
    await runtime.startupRefresh;
    const notify = listeners.at(0), tree = trees.at(0);
    assert.ok(notify && tree);
    const moveTo = (document: DocumentName) => {
      active = document;
      notify({ document: { uri: { toString: () => `file:///fixture/${document}.ts` } } });
    };
    const documentsRead = () => lookups.map(({ document }) => document);

    moveTo("a");
    await nextTurn();
    assert.deepEqual(documentsRead(), ["startup", "a"], "ordinary tab must refresh Current Context");

    moveTo("a");
    await nextTurn();
    assert.deepEqual(documentsRead(), ["startup", "a"], "a second editor object for the same pending URI joins the first lookup");
    assert.equal(lookups[1]?.signal?.aborted, false);

    moveTo("b");
    await nextTurn();
    assert.deepEqual(documentsRead(), ["startup", "a", "b"], "another URI starts a new lookup");
    assert.equal(lookups[1]?.signal?.aborted, true);
    second.release();
    await nextTurn();
    assert.deepEqual(tree.getChildren().map(({ label }) => label), ["Branch: b"]);
    first.release();
    await nextTurn();
    assert.deepEqual(tree.getChildren().map(({ label }) => label), ["Branch: b"], "superseded results cannot replace the current tree");

    moveTo("ambiguous");
    await nextTurn();
    assert.deepEqual(documentsRead(), ["startup", "a", "b", "ambiguous"]);
    assert.equal(pickerRequests, 0, "an ordinary tab with two unmatched candidates must not open a picker");
    assert.deepEqual(tree.getChildren().map(({ label }) => label), ["Branch: b"], "an unresolved passive choice keeps the current tree");
    assert.deepEqual(errors, []);
  } finally {
    first.release();
    second.release();
    runtime.dispose();
  }
});
