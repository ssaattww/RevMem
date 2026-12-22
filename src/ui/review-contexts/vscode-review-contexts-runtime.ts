import * as vscode from "vscode";

import {
  formatOperationFailureForUser,
  hasOperationFeedbackFailure,
  reportActiveOperationProgress,
  runWithBoundedRetry,
  runWithActiveOperationFeedback,
  type OperationFeedbackContext,
} from "../../application/operation-feedback/index";
import { settleReviewContextsRepositorySelection } from "../../application/review-contexts/repository-selection-cancellation";

import {
  formatReviewContextCacheStatus,
  formatReviewContextProgress,
  type ReviewContextListItem,
  type ReviewContextVisibilityStore,
  type ReviewContextsController,
} from "../../application/review-contexts/index";

const VIEW_ID = "reviewRange.reviewContexts";
const HIDDEN_CONTEXTS_KEY = "reviewRange.hiddenReviewContexts.v1";
const CURRENT_PULL_REQUEST_SELECTIONS_KEY = "reviewRange.currentPullRequestSelections.v1";

export interface ReviewContextsRuntimeSource {
  /** Loads read-only tree data and must stop downstream acquisition when aborted. */
  load(signal?: AbortSignal, feedbackContext?: OperationFeedbackContext): Promise<readonly ReviewContextListItem[]>;
  /** Commits a successful pure acquisition once, immediately before tree publication. */
  publishLoaded?(signal?: AbortSignal): Promise<readonly ReviewContextListItem[] | undefined>;
}

export interface ReviewContextsRuntimeDependencies {
  readonly source: ReviewContextsRuntimeSource;
  readonly controller: ReviewContextsController;
  readonly refreshDecorations: () => Promise<void>;
  /** Routes an explicit list refresh through the shared Current Context coordinator. */
  readonly refreshCurrentContext?: (feedbackContext?: OperationFeedbackContext) => Promise<void>;
  readonly reportError: (error: unknown) => Promise<void>;
}

/**
 * Runs the read-only Review Contexts acquisition boundary with the shared
 * bounded retry policy. Stateful commands deliberately do not call this.
 */
export const runReviewContextsPureRead = async <T>(
  read: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> => (await runWithBoundedRetry(read, { maxAttempts: 3, signal })).value;

/** Stores display-only removals in workspaceState, separate from authoritative Review State and history. */
export class VscodeReviewContextVisibilityStore implements ReviewContextVisibilityStore {
  public constructor(private readonly state: vscode.Memento) {}

  public async readHiddenContextIds(): Promise<readonly string[]> {
    const raw = this.state.get<unknown>(HIDDEN_CONTEXTS_KEY, []);
    if (!Array.isArray(raw)) return [];
    return [...new Set(raw.filter((value): value is string =>
      typeof value === "string" && value.trim().length > 0
    ))].sort();
  }

  public async hide(contextId: string): Promise<void> {
    if (contextId.trim().length === 0) throw new TypeError("contextId must not be empty");
    const hidden = new Set(await this.readHiddenContextIds());
    hidden.add(contextId);
    await this.state.update(HIDDEN_CONTEXTS_KEY, [...hidden].sort());
  }
}

/** Remembers an explicit PR or branch choice for one immutable local repository HEAD. */
export class VscodeCurrentPullRequestSelectionStore {
  public constructor(private readonly state: vscode.Memento) {}

  public read(repositoryId: string, headRevision: string, branchRef?: string): string | undefined {
    const raw = this.state.get<unknown>(CURRENT_PULL_REQUEST_SELECTIONS_KEY, {});
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return undefined;
    const selections = raw as Record<string, unknown>;
    const scopedKey = this.key(repositoryId, headRevision, branchRef);
    // 元branchを証明できない旧HEADのみの選択をbranch付き読取へ継承しない。
    const value = selections[scopedKey];
    return typeof value === "string" && value.trim().length > 0 ? value : undefined;
  }

  public async select(
    repositoryId: string,
    headRevision: string,
    contextId: string,
    branchRef?: string,
  ): Promise<void> {
    if (contextId.trim().length === 0) throw new TypeError("contextId must not be empty");
    const raw = this.state.get<unknown>(CURRENT_PULL_REQUEST_SELECTIONS_KEY, {});
    const selections: Record<string, string | false> = {};
    if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
      for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
        if ((typeof value === "string" && value.trim().length > 0) || value === false) {
          selections[key] = value;
        }
      }
    }
    selections[this.key(repositoryId, headRevision, branchRef)] = contextId;
    await this.state.update(CURRENT_PULL_REQUEST_SELECTIONS_KEY, selections);
  }

  /**
   * Removes only this immutable repository/HEAD preference for compatibility with
   * existing public UI API consumers. New branch fallback uses selectBranch().
   * @deprecated Use selectBranch() when an explicit branch/no-PR choice is required.
   */
  public async clear(repositoryId: string, headRevision: string, branchRef?: string): Promise<void> {
    const raw = this.state.get<unknown>(CURRENT_PULL_REQUEST_SELECTIONS_KEY, {});
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return;
    const selections: Record<string, string | false> = {};
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      if (key !== this.key(repositoryId, headRevision, branchRef) &&
        ((typeof value === "string" && value.trim().length > 0) || value === false)) {
        selections[key] = value;
      }
    }
    await this.state.update(CURRENT_PULL_REQUEST_SELECTIONS_KEY, selections);
  }

  /** Records an explicit branch/no-PR choice that suppresses saved-PR auto-inference. */
  public async selectBranch(repositoryId: string, headRevision: string, branchRef?: string): Promise<void> {
    const raw = this.state.get<unknown>(CURRENT_PULL_REQUEST_SELECTIONS_KEY, {});
    const selections: Record<string, string | false> = {};
    if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
      for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
        if ((typeof value === "string" && value.trim().length > 0) || value === false) selections[key] = value;
      }
    }
    selections[this.key(repositoryId, headRevision, branchRef)] = false;
    await this.state.update(CURRENT_PULL_REQUEST_SELECTIONS_KEY, selections);
  }

  /** Returns whether the immutable repository HEAD has an explicit branch/no-PR choice. */
  public prefersBranch(repositoryId: string, headRevision: string, branchRef?: string): boolean {
    const raw = this.state.get<unknown>(CURRENT_PULL_REQUEST_SELECTIONS_KEY, {});
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return false;
    const selections = raw as Record<string, unknown>;
    const value = selections[this.key(repositoryId, headRevision, branchRef)];
    if (value !== undefined) return value === false;
    // 別branchの明示選択があるSHAは、旧HEADのみの自動推論へ戻さない。
    if (this.hasScopedSelection(selections, repositoryId, headRevision)) return true;
    if (branchRef !== undefined && selections[this.key(repositoryId, headRevision)] !== undefined) return true;
    return selections[this.key(repositoryId, headRevision)] === false;
  }

  /** Existing choices must keep the established explicit selection path. */
  public hasRepositoryPreference(repositoryId: string): boolean {
    const raw = this.state.get<unknown>(CURRENT_PULL_REQUEST_SELECTIONS_KEY, {});
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return false;
    return Object.keys(raw).some(key => key.startsWith(repositoryId + "\0"));
  }

  private hasScopedSelection(selections: Record<string, unknown>, repositoryId: string, headRevision: string): boolean {
    const prefix = `${this.key(repositoryId, headRevision)}\0`;
    return Object.keys(selections).some(key => key.startsWith(prefix));
  }

  private key(repositoryId: string, headRevision: string, branchRef?: string): string {
    return `${repositoryId}\0${headRevision}${branchRef === undefined ? "" : `\0${branchRef}`}`;
  }
}

/** Runtime tree provider with generation-fenced publication. */
export class ReviewContextsTreeProvider implements vscode.TreeDataProvider<ReviewContextListItem> {
  private readonly changed = new vscode.EventEmitter<ReviewContextListItem | undefined | null | void>();
  private items: readonly ReviewContextListItem[] = [];
  private generation = 0;
  private refreshController: AbortController | undefined;

  public readonly onDidChangeTreeData = this.changed.event;

  public constructor(private readonly source: ReviewContextsRuntimeSource) {}

  public getTreeItem(element: ReviewContextListItem): vscode.TreeItem {
    const descriptionParts = [
      element.current ? "現在" : undefined,
      element.description,
      formatReviewContextProgress(element.progress),
      formatReviewContextCacheStatus(element.cache),
      element.layerEnabled === undefined ? undefined : `Layer: ${element.layerEnabled ? "ON" : "OFF"}`,
    ].filter((value): value is string => value !== undefined);
    const item = new vscode.TreeItem(element.label, vscode.TreeItemCollapsibleState.None);
    item.id = `reviewRange.reviewContext:${element.context.contextId}`;
    item.description = descriptionParts.join(" · ");
    item.tooltip = this.tooltip(element);
    item.contextValue = element.context.kind === "pull-request"
      ? "reviewRange.reviewContextPullRequest"
      : "reviewRange.reviewContext";
    item.iconPath = new vscode.ThemeIcon(
      element.context.kind === "pull-request"
        ? "git-pull-request"
        : element.context.kind === "branch"
          ? "git-branch"
          : "folder",
    );
    return item;
  }

  public getChildren(): ReviewContextListItem[] {
    return [...this.items];
  }

  public async refresh(feedbackContext?: OperationFeedbackContext, signal?: AbortSignal): Promise<void> {
    this.refreshController?.abort();
    const controller = new AbortController();
    this.refreshController = controller;
    const abort = (): void => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
    const generation = ++this.generation;
    try {
      if (feedbackContext !== undefined) {
        reportActiveOperationProgress({ stage: "repositories", completed: 0 }, feedbackContext);
        reportActiveOperationProgress({ stage: "pull-request-contexts", completed: 0 }, feedbackContext);
      }
      // The source owns the retryable acquisition; this method performs one
      // publication only after that read has completed successfully.
      let loaded = await runReviewContextsPureRead(
        () => this.source.load(controller.signal, feedbackContext),
        controller.signal,
      );
      if (controller.signal.aborted || generation !== this.generation) return;
      if (hasOperationFeedbackFailure(feedbackContext)) {
        if (generation === this.generation) this.clear();
        return;
      }
      if (generation !== this.generation) return;
      const published = await this.source.publishLoaded?.(controller.signal);
      if (controller.signal.aborted || generation !== this.generation) return;
      // A deferred cache write can change cache status or record a terminal
      // storage failure. Never publish the pre-write projection in either case.
      if (hasOperationFeedbackFailure(feedbackContext)) {
        if (generation === this.generation) this.clear();
        return;
      }
      if (generation !== this.generation) return;
        if (published !== undefined) loaded = published;
        if (feedbackContext !== undefined) {
          const repositoryCount = new Set(loaded.map((item) => item.context.repositoryId)).size;
          reportActiveOperationProgress({
            stage: "repositories",
            completed: repositoryCount,
            total: repositoryCount,
          }, feedbackContext);
        }
      this.items = [...loaded];
      this.changed.fire();
    } catch (error) {
      // An old operation must never erase the newer accepted projection.
      if (generation === this.generation && !controller.signal.aborted) this.clear();
      throw error;
    } finally {
      signal?.removeEventListener("abort", abort);
      if (this.refreshController === controller) this.refreshController = undefined;
    }
  }
  /** Clears the list when its replacement cannot be proven current. */
  public clear(): void {
    this.refreshController?.abort();
    this.refreshController = undefined;
    this.generation += 1;
    this.items = [];
    this.changed.fire();
  }

  public dispose(): void {
    this.refreshController?.abort();
    this.refreshController = undefined;
    this.changed.dispose();
  }

  private tooltip(item: ReviewContextListItem): string {
    const context = item.context;
    const lines = [item.label];
    if (item.description !== undefined) lines.push(item.description);
    if (context.pullRequest !== undefined) {
      const progress = formatReviewContextProgress(item.progress);
      if (progress !== undefined) lines.push(progress);
      const cache = formatReviewContextCacheStatus(item.cache);
      if (cache !== undefined) lines.push(cache);
      lines.push(`Base: ${context.pullRequest.baseSha}`);
      lines.push(`Head: ${context.pullRequest.headSha}`);
      lines.push(`Layer: ${item.layerEnabled === true ? "ON" : "OFF"}`);
    } else if (context.branch !== undefined) {
      lines.push(`Head: ${context.branch.headRevision}`);
    }
    return lines.join("\n");
  }
}

export interface RegisteredReviewContextsRuntime {
  /** Runs the shared Current Context, PR-list, and PR Progress refresh sequence. */
  refresh(): Promise<void>;
  /** Internal projection refresh used by the shared coordinator; never calls the external refresh command. */
  refreshListOnly?(feedbackContext?: OperationFeedbackContext, signal?: AbortSignal): Promise<void>;
  refreshWithErrorBoundary(): Promise<void>;
  /** Optional Test-only read-only snapshot of the accepted tree projection. */
  getProjectionSnapshotForTest?(): readonly ReviewContextListItem[];
  dispose(): void;
}

/** Registers the T405 Review Contexts tree and all commands that operate on it. */
export function registerReviewContextsRuntime(
  context: vscode.ExtensionContext,
  dependencies: ReviewContextsRuntimeDependencies,
): RegisteredReviewContextsRuntime {
  const provider = new ReviewContextsTreeProvider(dependencies.source);
  const tree = vscode.window.createTreeView(VIEW_ID, { treeDataProvider: provider });

  const runOperation = async (
    label: string,
    operation: (feedbackContext: OperationFeedbackContext | undefined) => Promise<void>,
    retry = false,
    clearProviderOnFailure = true,
  ): Promise<"completed" | "cancelled" | "terminal"> => {
    // `retry` documents the command classification for wiring tests; retrying
    // itself is deliberately confined to ReviewContextsTreeProvider.load().
    void retry;
    try {
      await runWithActiveOperationFeedback(
        label,
        (feedbackContext) => operation(feedbackContext),
      );
      return "completed";
    } catch (error) {
      const outcome = await settleReviewContextsRepositorySelection(error, {
        clear: () => { if (clearProviderOnFailure) provider.clear(); },
        reportTerminalFailure: () => dependencies.reportError(formatOperationFailureForUser(error)),
      });
      if (outcome === "cancelled") return "cancelled";
      return "terminal";
    }
  };
  const refreshFromSharedCoordinator = (feedbackContext: OperationFeedbackContext | undefined): Promise<void> =>
    dependencies.refreshCurrentContext === undefined
      ? provider.refresh(feedbackContext)
      : dependencies.refreshCurrentContext(feedbackContext);
  const refreshWithErrorBoundary = async (): Promise<void> => {
    await runOperation("Review Contextsを更新", refreshFromSharedCoordinator, false, true);
  };
  const refreshListAtStartup = (): Promise<"completed" | "cancelled" | "terminal"> =>
    runOperation("Review Contextsを更新", (feedbackContext) => provider.refresh(feedbackContext), true, false);
  const mutate = async (
    operation: (feedbackContext: OperationFeedbackContext | undefined) => Promise<void | "coalesced">,
    refreshDecorations = false,
  ): Promise<void> => {
    let terminalFailure = false;
    const outcome = await runOperation("Review Contextsを更新", async (feedbackContext) => {
      const disposition = await operation(feedbackContext);
      if (refreshDecorations) await dependencies.refreshDecorations();
      terminalFailure = hasOperationFeedbackFailure(feedbackContext);
      // A typed failure may still produce an authoritative branch fallback;
      // refresh the shared context before preserving the terminal failure.
      if (disposition !== "coalesced") await refreshFromSharedCoordinator(feedbackContext);
      terminalFailure ||= hasOperationFeedbackFailure(feedbackContext);
    }, false, false);
    if (outcome === "cancelled") return;
    if (outcome === "terminal" || terminalFailure) {
      provider.clear();
      return;
    }
  };
  let activeRedetectionCommand: {
    readonly requestHint: string | undefined;
    readonly cancellation: AbortController;
    readonly promise: Promise<void>;
  } | undefined;
  const redetectPullRequest = (): Promise<void> => {
    const document = vscode.window.activeTextEditor?.document;
    const requestHint = document === undefined
      ? undefined
      : `${document.uri.fsPath}\u0000${document.version}`;
    const active = activeRedetectionCommand;
    const sameRequest = active !== undefined && active.requestHint === requestHint;
    if (!sameRequest) activeRedetectionCommand?.cancellation.abort();
    const cancellation = new AbortController();
    const record: {
      readonly requestHint: string | undefined;
      readonly cancellation: AbortController;
      promise: Promise<void>;
    } = { requestHint, cancellation, promise: Promise.resolve() };
    const promise = mutate(async (feedbackContext) => {
      const disposition = await dependencies.controller.redetectPullRequest(feedbackContext, cancellation.signal);
      return disposition === "coalesced" ? "coalesced" : undefined;
    });
    record.promise = promise.finally(() => {
      if (activeRedetectionCommand === record) activeRedetectionCommand = undefined;
    });
    activeRedetectionCommand = record;
    return record.promise;
  };
  const requireItem = (item: ReviewContextListItem | undefined): ReviewContextListItem => {
    if (item === undefined) throw new Error("Review Contextsの項目を選択してください。");
    return item;
  };

  context.subscriptions.push(
    tree,
    provider,
    vscode.commands.registerCommand("reviewRange.refreshReviewContexts", refreshWithErrorBoundary),
    vscode.commands.registerCommand("reviewRange.redetectPullRequest", redetectPullRequest),
    vscode.commands.registerCommand("reviewRange.reconnectGitHub", () =>
      mutate((feedbackContext) => dependencies.controller.reconnectGitHub(feedbackContext))),
    vscode.commands.registerCommand("reviewRange.refreshReviewContextCache", (raw?: ReviewContextListItem) => {
      const item = requireItem(raw);
      return mutate((feedbackContext) => dependencies.controller.refreshCache(item.context, feedbackContext));
    }),
    vscode.commands.registerCommand("reviewRange.toggleReviewContextLayer", (raw?: ReviewContextListItem) => {
      const item = requireItem(raw);
      if (item.layerEnabled === undefined) throw new Error("PRコンテキストだけがLayerを持ちます。");
      return mutate(
        (feedbackContext) => dependencies.controller.setLayerEnabled(item.context, !item.layerEnabled, feedbackContext),
        true,
      );
    }),
    vscode.commands.registerCommand("reviewRange.hideReviewContext", (raw?: ReviewContextListItem) => {
      const item = requireItem(raw);
      return mutate(() => dependencies.controller.hide(item.context.contextId));
    }),
    vscode.commands.registerCommand("reviewRange.openReviewContextDiff", (raw?: ReviewContextListItem) => {
      const item = requireItem(raw);
      return runOperation(
        "PR差分を開く",
        (feedbackContext) => dependencies.controller.openDiff(item.context, feedbackContext)
      );
    }),
  );

  // Activation keeps its existing read-only list load. User refresh commands
  // enter the shared Current Context coordinator above.
  void refreshListAtStartup();
  return {
    refresh: async () => {
      const outcome = await runOperation(
        "Review Contextsを更新",
        refreshFromSharedCoordinator,
        false,
        true,
      );
      if (outcome === "terminal") {
        throw new Error("PR Progressの再計算に失敗しました。");
      }
    },
    refreshListOnly: (feedbackContext, signal) => provider.refresh(feedbackContext, signal),
    refreshWithErrorBoundary,
    getProjectionSnapshotForTest: () => provider.getChildren(),
    dispose: () => provider.dispose(),
  };
}
