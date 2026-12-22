import * as vscode from "vscode";

import {
  formatOperationFailureForUser,
  OperationCancelledError,
  runWithActiveOperationFeedback,
  type OperationFeedbackContext
} from "../../application/operation-feedback/index";

import {
  CurrentContextRuntimeCoordinator,
  type CurrentContextDependentRefresher
} from "./current-context-runtime-coordinator";
import {
  CurrentContextUiController,
  type CurrentContextTreeItem,
  type CurrentContextUiActions
} from "./current-context-ui-controller";
import type { CurrentContextRecomputeOptions, CurrentContextResolution, CurrentContextEditorGuard, CurrentContextEditorFence } from "./current-context-runtime-composition";

export const CURRENT_CONTEXT_VIEW_ID = "reviewRange.currentContext";
export const REFRESH_CONTEXT_COMMAND_ID = "reviewRange.refreshContext";
export const SELECT_CONTEXT_COMMAND_ID = "reviewRange.selectContext";

export interface CurrentContextRuntimeSource
  extends Pick<CurrentContextUiActions, "acceptRecomputed" | "acceptExplicit" | "invalidateProjection"> {
  editorGitDirectory?(document: vscode.TextDocument): string | undefined;
  resolveEditorGitRoot?(directory: string): Promise<string | undefined>;
  recompute(
    signal?: AbortSignal,
    feedbackContext?: OperationFeedbackContext,
    options?: CurrentContextRecomputeOptions
  ): Promise<CurrentContextResolution>;
  selectContext(signal?: AbortSignal, feedbackContext?: OperationFeedbackContext, assertEditorOwner?: CurrentContextEditorGuard): Promise<CurrentContextResolution>;
}

class CurrentContextTreeDataProvider
implements vscode.TreeDataProvider<CurrentContextTreeItem> {
  private readonly changed = new vscode.EventEmitter<CurrentContextTreeItem | undefined>();
  private current: CurrentContextTreeItem | undefined;

  public readonly onDidChangeTreeData = this.changed.event;

  public setCurrent(item: CurrentContextTreeItem): void {
    this.current = { ...item };
    this.changed.fire(undefined);
  }

  public clear(): void {
    this.current = undefined;
    this.changed.fire(undefined);
  }

  public getTreeItem(item: CurrentContextTreeItem): vscode.TreeItem {
    const treeItem = new vscode.TreeItem(item.label, vscode.TreeItemCollapsibleState.None);
    treeItem.description = item.description;
    treeItem.tooltip = item.tooltip;
    treeItem.contextValue = "reviewRange.currentContext";
    return treeItem;
  }

  public getChildren(): CurrentContextTreeItem[] {
    return this.current === undefined ? [] : [{ ...this.current }];
  }

  public dispose(): void {
    this.changed.dispose();
  }
}

export interface RegisteredCurrentContextRuntime extends vscode.Disposable {
  readonly controller: CurrentContextUiController;
  /** The single startup refresh, including its handled error presentation. */
  readonly startupRefresh: Promise<void>;
  refresh(): Promise<void>;
  refreshFromReviewContexts(feedbackContext?: OperationFeedbackContext): Promise<void>;
  /** 登録済みの提供元が返す表示項目をTest modeで読み取ります。 */
  getTreeItemsForTest?(): readonly vscode.TreeItem[];
}

export const registerCurrentContextRuntime = (
  context: vscode.ExtensionContext,
  source: CurrentContextRuntimeSource,
  dependentRefresher: CurrentContextDependentRefresher,
  reportRefreshError: (error: unknown) => void | Promise<void>,
  exposeTreeItemsForTest = false
): RegisteredCurrentContextRuntime => {
  const tree = new CurrentContextTreeDataProvider();
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  status.name = "Review Range Current Context";
  status.command = SELECT_CONTEXT_COMMAND_ID;

  const controller = new CurrentContextUiController(
    {
      setCurrentContext: (item) => tree.setCurrent(item),
      setStatusBar: (item) => {
        status.text = item.text;
        status.tooltip = item.tooltip;
        status.show();
      },
      clearCurrentContext: () => tree.clear(),
      clearStatusBar: () => {
        status.text = "";
        status.tooltip = undefined;
        status.hide();
      }
    },
    source
  );
  const coordinator = new CurrentContextRuntimeCoordinator(controller, {
    ...dependentRefresher
  });
  let pendingSelection: {
    cancellation: AbortController;
    tabChanged: boolean;
    observeEditorDirectory(directory: string | undefined): void;
    clearProjection?: Promise<void>;
  } | undefined;
  let currentCancellation: AbortController | undefined;
  let currentRefreshCoalescingKey: string | undefined;
  const runRefresh = async (
    options: CurrentContextRecomputeOptions | undefined,
    trigger: "current-context-refresh" | "review-contexts-refresh" | "startup" | "active-editor-change",
    parentContext?: OperationFeedbackContext,
    coalescingKey?: string,
  ): Promise<void> => {
    const coalesceWithCurrent = trigger === "active-editor-change" && coalescingKey !== undefined &&
      coalescingKey === currentRefreshCoalescingKey && currentCancellation?.signal.aborted === false;
    if (!coalesceWithCurrent) {
      currentCancellation?.abort();
      currentCancellation = new AbortController();
      currentRefreshCoalescingKey = trigger === "active-editor-change" ? coalescingKey : undefined;
    }
    const cancellation = currentCancellation!;
    try {
      await runWithActiveOperationFeedback(
        "Current Contextを更新",
        (feedbackContext) => coordinator.refresh(
          cancellation.signal,
          feedbackContext,
          options,
          trigger,
          coalescingKey === undefined ? {} : { coalescingKey },
        ),
        undefined,
        parentContext,
      );
    } catch (error) {
      if (currentCancellation === cancellation) {
        if (!coordinator.isPreservedBranchRefreshFailure(error)) {
          await coordinator.failClosed();
        }
        if (parentContext !== undefined) throw error;
        await reportRefreshError(formatOperationFailureForUser(error));
      }
    } finally {
      if (currentCancellation === cancellation && !coalesceWithCurrent) {
        currentCancellation = undefined;
        currentRefreshCoalescingKey = undefined;
      }
    }
  };
  const runSelection = async (): Promise<void> => {
    currentCancellation?.abort();
    const cancellation = new AbortController();
    currentCancellation = cancellation;
    currentRefreshCoalescingKey = undefined;
    const directory = (): string | undefined => {
      const document = vscode.window.activeTextEditor?.document;
      return document === undefined ? undefined : source.editorGitDirectory?.(document);
    };
    const startingDirectory = directory();
    const resolveRoot = source.resolveEditorGitRoot;
    const recentDirectories: string[] = [];
    let observedDirectory = startingDirectory;
    let editorScopeGeneration = 0;
    let onScopeChanged: (() => void) | undefined;
    const observeEditorDirectory = (path: string | undefined): void => {
      // A document tab is not a new Git scope when its exact filesystem
      // directory stays the same. A change through an unknown directory
      // still revokes any previously issued publication fence.
      if (observedDirectory !== path) {
        observedDirectory = path;
        editorScopeGeneration += 1;
        onScopeChanged?.();
      }
      if (path === undefined || recentDirectories.includes(path)) return;
      if (recentDirectories.length === 2) recentDirectories.shift();
      recentDirectories.push(path);
    };
    observeEditorDirectory(startingDirectory);
    const pending: typeof pendingSelection = startingDirectory === undefined || resolveRoot === undefined ? undefined
      : { cancellation, tabChanged: false, observeEditorDirectory };
    if (pending !== undefined) pendingSelection = pending;
    let verifiedStartingRoot: string | undefined;
    const verifyEditorOwner = async (expectedRoot?: string): Promise<CurrentContextEditorFence> => {
      if (pending === undefined || startingDirectory === undefined || resolveRoot === undefined) throw new OperationCancelledError();
      // A burst of tabs can share a directory. Each verification uses fresh
      // Git results, but never restarts a pending probe for that directory.
      const probes = new Map<string, Promise<string | undefined>>();
      const rootFor = (path: string): Promise<string | undefined> => {
        const existing = probes.get(path);
        if (existing !== undefined) return existing;
        const started = resolveRoot(path).catch(() => undefined);
        probes.set(path, started);
        return started;
      };
      for (const path of recentDirectories) void rootFor(path);
      const root = expectedRoot ?? verifiedStartingRoot ?? await rootFor(startingDirectory);
      while (!cancellation.signal.aborted && root !== undefined) {
        const path = directory();
        if (path === undefined) break;
        const observed = await rootFor(path);
        if (directory() !== path) continue;
        if (observed === root && !cancellation.signal.aborted) {
          verifiedStartingRoot = root;
          const generation = editorScopeGeneration;
          return { isCurrent: () => currentCancellation === cancellation && pendingSelection === pending &&
            !cancellation.signal.aborted && editorScopeGeneration === generation && directory() === path };
        }
        break;
      }
      throw new OperationCancelledError();
    };
    const assertEditorOwner: CurrentContextEditorGuard = async (expectedRoot) => {
      if (pending?.tabChanged === true) await verifyEditorOwner(expectedRoot);
    };
    assertEditorOwner.restoreLegacyCancellation = () => {
      // Legacy selection treats every editor event as superseding the command.
      // Replay that cancellation before handing off from read-only discovery.
      if (pending !== undefined && pendingSelection === pending) {
        pendingSelection = undefined;
        if (pending.tabChanged) cancellation.abort();
      }
      if (cancellation.signal.aborted) throw new OperationCancelledError();
    };
    assertEditorOwner.capturePublicationFence = verifyEditorOwner;
    assertEditorOwner.hasMovedSinceStart = () => editorScopeGeneration !== 0;
    assertEditorOwner.watchPickerOwner = (root, cancel) => {
      const changed = (): void => {
        const generation = editorScopeGeneration;
        void verifyEditorOwner(root).catch(() => {
          if (onScopeChanged === changed && editorScopeGeneration === generation) cancel();
        });
      };
      onScopeChanged = changed;
      return () => { if (onScopeChanged === changed) onScopeChanged = undefined; };
    };
    const beginPresentation = async (): Promise<void> => {
      await pending?.clearProjection;
      await assertEditorOwner();
      if (pendingSelection === pending) pendingSelection = undefined;
    };
    assertEditorOwner.beginPresentation = beginPresentation;
    let published = false;
    try {
      await runWithActiveOperationFeedback("Current Contextを選択", async (feedbackContext) => {
        if (pending === undefined) return coordinator.selectContext(cancellation.signal, feedbackContext);
        const selection = await source.selectContext(cancellation.signal, feedbackContext, assertEditorOwner);
        if (pendingSelection === pending) await beginPresentation();
        if (cancellation.signal.aborted) return;
        await coordinator.selectContext(cancellation.signal, feedbackContext, () => Promise.resolve(selection));
        published = selection !== undefined && !("kind" in selection);
      });
    } catch (error) {
      if (currentCancellation === cancellation) {
        if (error instanceof OperationCancelledError && pending?.clearProjection !== undefined) {
          await pending.clearProjection;
        } else {
          await coordinator.failClosed();
          if (!(error instanceof OperationCancelledError)) await reportRefreshError(formatOperationFailureForUser(error));
        }
      }
    } finally {
      if (pendingSelection === pending) pendingSelection = undefined;
      if (currentCancellation === cancellation) {
        currentCancellation = undefined;
        if (pending?.tabChanged === true && !published) {
          void runRefresh({ allowInteraction: false }, "active-editor-change");
        }
      }
    }
  };

  const registrations: vscode.Disposable[] = [
    vscode.window.registerTreeDataProvider(CURRENT_CONTEXT_VIEW_ID, tree),
    vscode.commands.registerCommand(
      REFRESH_CONTEXT_COMMAND_ID,
      () => runRefresh({ allowInteraction: true }, "current-context-refresh")
    ),
    vscode.commands.registerCommand(
      SELECT_CONTEXT_COMMAND_ID,
      runSelection
    ),
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (pendingSelection !== undefined && currentCancellation === pendingSelection.cancellation &&
          !currentCancellation.signal.aborted) {
        pendingSelection.observeEditorDirectory(editor === undefined ? undefined : source.editorGitDirectory?.(editor.document));
        if (!pendingSelection.tabChanged) {
          pendingSelection.tabChanged = true;
          pendingSelection.clearProjection = coordinator.failClosed("editor-owner-unconfirmed").catch(reportRefreshError);
        }
        return;
      }
      const coalescingKey = editor?.document.uri.toString(true) ?? "no-active-editor";
      void runRefresh({ allowInteraction: false }, "active-editor-change", undefined, coalescingKey);
    }),
    status,
    { dispose: () => tree.dispose() }
  ];

  context.subscriptions.push(...registrations);
  const startupRefresh = runRefresh({ allowInteraction: false }, "startup");

  return {
    controller,
    startupRefresh,
    refresh: () => runRefresh({ allowInteraction: true }, "current-context-refresh"),
    refreshFromReviewContexts: (feedbackContext) =>
      runRefresh({ allowInteraction: false }, "review-contexts-refresh", feedbackContext),
    ...(exposeTreeItemsForTest ? {
      getTreeItemsForTest: () => tree.getChildren().map((item) => tree.getTreeItem(item))
    } : {}),
    dispose: () => {
      currentCancellation?.abort();
      for (const registration of registrations) {
        registration.dispose();
      }
    }
  };
};
