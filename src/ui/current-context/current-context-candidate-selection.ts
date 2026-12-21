import {
  currentContextSelectionKey,
  type CurrentContextUiSnapshot
} from "./current-context-ui-controller";

const sharesVerifiedGitOwner = (candidate: CurrentContextUiSnapshot, fallback: CurrentContextUiSnapshot | undefined): boolean => {
  const previous = candidate.context.selection;
  const current = fallback?.context.selection;
  return previous !== undefined && previous.kind !== "workspace" && current !== undefined && current.kind !== "workspace" &&
    previous.repositoryId === current.repositoryId && previous.repositoryRoot === current.repositoryRoot;
};

/** Maintains an explicit selection only while its identity remains a current candidate. */
export class CurrentContextCandidateSelection {
  private selected: { readonly key: string; readonly mode: "accepted" | "active-git-owner-only" } | undefined;

  /** Keep the choice only as a hint until a fresh fallback verifies its Git owner. */
  public invalidateProjection(): void {
    if (this.selected !== undefined) this.selected = { ...this.selected, mode: "active-git-owner-only" };
  }

  /** Requests a Quick Pick choice without mutating the shared explicit selection. */
  public async select(
    candidates: readonly CurrentContextUiSnapshot[],
    requestSelection: (
      candidates: readonly CurrentContextUiSnapshot[]
    ) => Promise<CurrentContextUiSnapshot | undefined>
  ): Promise<CurrentContextUiSnapshot | undefined> {
    return requestSelection(candidates);
  }

  /**
   * Returns the still-present explicit selection, otherwise computes an
   * uncommitted fallback. The controller commits a disappeared selection only
   * after it accepts the corresponding snapshot.
   */
  public resolve(
    candidates: readonly CurrentContextUiSnapshot[],
    fallback: CurrentContextUiSnapshot | undefined
  ): CurrentContextUiSnapshot | undefined {
    const choice = this.selected;
    if (choice !== undefined) {
      const selected = candidates.find((candidate) => currentContextSelectionKey(candidate) === choice.key);
      if (selected !== undefined && (choice.mode === "accepted" || sharesVerifiedGitOwner(selected, fallback))) return selected;
    }
    return fallback ?? candidates[0];
  }

  /** Commits that an accepted recomputation no longer represents the explicit selection. */
  public acceptRecomputed(snapshot: CurrentContextUiSnapshot | undefined): void {
    if (this.selected === undefined) return;
    if (snapshot === undefined || currentContextSelectionKey(snapshot) !== this.selected.key) this.selected = undefined;
  }

  /** Commits an accepted explicit Quick Pick selection. */
  public acceptExplicit(snapshot: CurrentContextUiSnapshot): void {
    this.selected = { key: currentContextSelectionKey(snapshot), mode: "accepted" };
  }
}
