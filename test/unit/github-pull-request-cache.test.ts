import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import type {
  PullRequestDiffAcquisitionRequest,
  PullRequestDiffAcquisitionResult,
  PullRequestRemoteMetadata
} from "../../src/application/github-pr-diff/index";
import {
  GitHubPullRequestCacheService,
  InMemoryGitHubPullRequestCacheStorage,
  type GitHubPullRequestCacheEntry,
  type PullRequestDiffAcquisitionPort
} from "../../src/application/github-pr-cache/index";
import { NodeGitHubPullRequestCacheStorage } from "../../src/adapters/github/index";
import { NodeAtomicTextFileStore } from "../../src/adapters/state-repository/index";
import type { PullRequestDiffSnapshot } from "../../src/core/pr-progress/index";

const BASE_SHA = "1111111111111111111111111111111111111111";
const HEAD_SHA = "2222222222222222222222222222222222222222";
const OTHER_HEAD_SHA = "3333333333333333333333333333333333333333";

const request: PullRequestDiffAcquisitionRequest = {
  contextId: "github:github.com/example/review-range#42",
  repository: {
    host: "github.com",
    owner: "example",
    repository: "review-range"
  },
  number: 42,
  baseSha: BASE_SHA,
  headSha: HEAD_SHA
};

const metadata: PullRequestRemoteMetadata = {
  number: 42,
  title: "T403 cache",
  url: "https://github.com/example/review-range/pull/42",
  state: "open",
  baseSha: BASE_SHA,
  headSha: HEAD_SHA
};

const snapshot: PullRequestDiffSnapshot = {
  contextId: request.contextId,
  baseSha: BASE_SHA,
  headSha: HEAD_SHA,
  originalDiffId: `${BASE_SHA}..${HEAD_SHA}`,
  files: [{
    fileId: "src/value.ts",
    oldPath: "src/value.ts",
    newPath: "src/value.ts",
    status: "modified",
    additions: 1,
    deletions: 1,
    hunks: [{
      oldStart: 1,
      oldCount: 1,
      newStart: 1,
      newCount: 1,
      lines: [
        { kind: "deletion", oldLine: 1, text: "source-secret-old" },
        { kind: "addition", newLine: 1, text: "source-secret-new" }
      ]
    }]
  }]
};

const acquired: PullRequestDiffAcquisitionResult = {
  kind: "acquired",
  source: "github-patch",
  snapshot,
  metadata
};

class MutableAcquisition implements PullRequestDiffAcquisitionPort {
  public result: PullRequestDiffAcquisitionResult = acquired;
  public async acquire(): Promise<PullRequestDiffAcquisitionResult> {
    return this.result;
  }
}

const fixedDate = (milliseconds: number): (() => Date) => () => new Date(milliseconds);

test("live GitHub acquisition stores metadata and a source-redacted diff with explicit timestamps", async () => {
  const acquisition = new MutableAcquisition();
  const storage = new InMemoryGitHubPullRequestCacheStorage();
  const service = new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(1_000)
  });

  const result = await service.acquire(request);

  assert.equal(result.kind, "acquired");
  assert.equal(result.source, "github-patch");
  assert.deepEqual(result.cache, {
    origin: "live",
    freshness: "fresh",
    updatedAt: "1970-01-01T00:00:01.000Z",
    expiresAt: "1970-01-01T00:01:01.000Z"
  });
  assert.equal(result.snapshot.files[0]?.hunks[0]?.lines[0]?.text, "source-secret-old");

  const stored = await storage.read(request);
  assert.equal(stored?.metadata.title, "T403 cache");
  assert.equal(stored?.snapshot.files[0]?.hunks[0]?.lines[0]?.text, "");
  assert.equal(stored?.snapshot.files[0]?.hunks[0]?.lines[1]?.text, "");
  assert.equal(JSON.stringify(stored).includes("source-secret"), false);
});

test("rate-limit failure uses an exact cached PR and marks expired data stale", async () => {
  const acquisition = new MutableAcquisition();
  const storage = new InMemoryGitHubPullRequestCacheStorage();
  const initial = new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(1_000)
  });
  await initial.acquire(request);

  acquisition.result = {
    kind: "unavailable",
    attempts: [
      { source: "local-git", reason: "missing-revision" },
      { source: "github-patch", reason: "rate-limit" },
      { source: "github-content", reason: "rate-limit" }
    ]
  };
  const offline = new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(70_000)
  });

  const result = await offline.acquire(request);

  assert.equal(result.kind, "acquired");
  assert.equal(result.source, "offline-cache");
  assert.equal(result.metadata.title, "T403 cache");
  assert.equal(result.snapshot.files[0]?.hunks[0]?.lines[0]?.text, "");
  assert.deepEqual(result.cache, {
    origin: "offline",
    freshness: "stale",
    updatedAt: "1970-01-01T00:00:01.000Z",
    expiresAt: "1970-01-01T00:01:01.000Z"
  });
  assert.deepEqual(result.attempts, acquisition.result.attempts);
});

test("network failure uses an unexpired exact cache and marks it fresh", async () => {
  const acquisition = new MutableAcquisition();
  const storage = new InMemoryGitHubPullRequestCacheStorage();
  await new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(1_000)
  }).acquire(request);
  acquisition.result = {
    kind: "unavailable",
    attempts: [
      { source: "local-git", reason: "missing-revision" },
      { source: "github-patch", reason: "network" },
      { source: "github-content", reason: "network" }
    ]
  };

  const result = await new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(2_000)
  }).acquire(request);

  assert.equal(result.kind, "acquired");
  assert.equal(result.source, "offline-cache");
  assert.deepEqual(result.cache, {
    origin: "offline",
    freshness: "fresh",
    updatedAt: "1970-01-01T00:00:01.000Z",
    expiresAt: "1970-01-01T00:01:01.000Z"
  });
});

test("patch fallback followed by network failure still uses an exact cache", async () => {
  const acquisition = new MutableAcquisition();
  const storage = new InMemoryGitHubPullRequestCacheStorage();
  await new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(1_000)
  }).acquire(request);

  for (const patchReason of ["missing-patch", "incomplete-patch"] as const) {
    acquisition.result = {
      kind: "unavailable",
      attempts: [
        { source: "local-git", reason: "missing-revision" },
        { source: "github-patch", reason: patchReason },
        { source: "github-content", reason: "network" }
      ]
    };

    const result = await new GitHubPullRequestCacheService({
      acquisition,
      storage,
      freshnessMs: 60_000,
      now: fixedDate(2_000)
    }).acquire(request);

    assert.equal(result.kind, "acquired", patchReason);
    assert.equal(result.source, "offline-cache", patchReason);
  }
});

test("non-offline API failures do not substitute cached data", async () => {
  const acquisition = new MutableAcquisition();
  const storage = new InMemoryGitHubPullRequestCacheStorage();
  await new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(1_000)
  }).acquire(request);
  acquisition.result = {
    kind: "unavailable",
    attempts: [
      { source: "local-git", reason: "missing-revision" },
      { source: "github-patch", reason: "api" },
      { source: "github-content", reason: "api" }
    ]
  };

  const result = await new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(2_000)
  }).acquire(request);

  assert.deepEqual(result, acquisition.result);
});

test("authentication failure never reads or substitutes an exact offline cache", async () => {
  const acquisition = new MutableAcquisition();
  const durableStorage = new InMemoryGitHubPullRequestCacheStorage();
  await new GitHubPullRequestCacheService({
    acquisition,
    storage: durableStorage,
    freshnessMs: 60_000,
    now: fixedDate(1_000),
  }).acquire(request);

  let readCount = 0;
  const storage = {
    read: async (...args: Parameters<typeof durableStorage.read>) => {
      readCount += 1;
      return durableStorage.read(...args);
    },
    write: (...args: Parameters<typeof durableStorage.write>) => durableStorage.write(...args),
  };
  acquisition.result = {
    kind: "unavailable",
    attempts: [
      { source: "local-git", reason: "missing-revision" },
      { source: "github-patch", reason: "authentication" },
      { source: "github-content", reason: "authentication" },
    ],
  };

  const result = await new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(2_000),
  }).acquire(request);

  assert.deepEqual(result, acquisition.result);
  assert.equal(readCount, 0, "authentication failures are never eligible for offline cache fallback");
});

test("offline-eligible acquisition remains unavailable when reading the cache fails", async () => {
  const acquisition = new MutableAcquisition();
  acquisition.result = {
    kind: "unavailable",
    attempts: [
      { source: "local-git", reason: "missing-revision" },
      { source: "github-patch", reason: "network" },
      { source: "github-content", reason: "network" },
    ],
  };
  const storage = {
    read: async () => { throw Object.assign(new Error("private path must not be logged"), { code: "EACCES" }); },
    write: async () => undefined,
  };

  const result = await new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(2_000),
  }).acquire(request);

  assert.deepEqual(result, acquisition.result, "a failed cache read cannot provide stale or unverifiable data");
});

test("cache write cancellation is not converted into a successful uncached result", async () => {
  const controller = new AbortController();
  const acquisition = new MutableAcquisition();
  const storage = {
    read: async () => undefined,
    write: async () => {
      controller.abort();
      throw Object.assign(new Error("write interrupted"), { code: "EACCES" });
    },
  };

  await assert.rejects(
    new GitHubPullRequestCacheService({
      acquisition,
      storage,
      freshnessMs: 60_000,
      now: fixedDate(2_000),
    }).acquire(request, undefined, controller.signal),
    (error: unknown) => error instanceof DOMException && error.name === "AbortError",
  );
});

test("mixed offline-eligible and API failures do not substitute cached data", async () => {
  const acquisition = new MutableAcquisition();
  const storage = new InMemoryGitHubPullRequestCacheStorage();
  await new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(1_000)
  }).acquire(request);
  const mixedReasons = [
    ["rate-limit", "api"],
    ["api", "rate-limit"],
    ["network", "api"],
    ["api", "network"]
  ] as const;

  for (const [patchReason, contentReason] of mixedReasons) {
    acquisition.result = {
      kind: "unavailable",
      attempts: [
        { source: "local-git", reason: "missing-revision" },
        { source: "github-patch", reason: patchReason },
        { source: "github-content", reason: contentReason }
      ]
    };

    const result = await new GitHubPullRequestCacheService({
      acquisition,
      storage,
      freshnessMs: 60_000,
      now: fixedDate(2_000)
    }).acquire(request);

    assert.deepEqual(
      result,
      acquisition.result,
      `${patchReason} + ${contentReason} must not use offline cache`
    );
  }
});

test("cache entries are bound to the exact context, repository, PR, base, and head identity", async () => {
  const storage = new InMemoryGitHubPullRequestCacheStorage();
  const mismatchedRequest = { ...request, headSha: OTHER_HEAD_SHA };
  const entry: GitHubPullRequestCacheEntry = {
    schemaVersion: 1,
    request: mismatchedRequest,
    metadata: { ...metadata, headSha: OTHER_HEAD_SHA },
    snapshot: {
      ...snapshot,
      headSha: OTHER_HEAD_SHA,
      originalDiffId: `${BASE_SHA}..${OTHER_HEAD_SHA}`,
      files: snapshot.files.map(file => ({
        ...file,
        hunks: file.hunks.map(hunk => ({
          ...hunk,
          lines: hunk.lines.map(line => ({ ...line, text: "" }))
        }))
      }))
    },
    updatedAt: "1970-01-01T00:00:01.000Z",
    expiresAt: "1970-01-01T00:01:01.000Z"
  };
  await storage.write(entry);
  const acquisition = new MutableAcquisition();
  acquisition.result = {
    kind: "unavailable",
    attempts: [
      { source: "local-git", reason: "missing-revision" },
      { source: "github-patch", reason: "network" },
      { source: "github-content", reason: "network" }
    ]
  };

  const result = await new GitHubPullRequestCacheService({
    acquisition,
    storage,
    freshnessMs: 60_000,
    now: fixedDate(2_000)
  }).acquire(request);

  assert.equal(result.kind, "unavailable");
});

test("filesystem cache publishes metadata and redacted diff through one generation pointer", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "review-range-t403-"));
  try {
    const storage = new NodeGitHubPullRequestCacheStorage({
      cacheDirectory: root,
      createGenerationId: () => "generation-1"
    });
    const inMemory = new InMemoryGitHubPullRequestCacheStorage();
    const acquisition = new MutableAcquisition();
    await new GitHubPullRequestCacheService({
      acquisition,
      storage: inMemory,
      freshnessMs: 60_000,
      now: fixedDate(1_000)
    }).acquire(request);
    const entry = await inMemory.read(request);
    assert.ok(entry);

    await assert.rejects(
      storage.write({ ...entry, snapshot }),
      /source-redacted/u
    );
    await storage.write({ ...entry, token: "test-token" } as GitHubPullRequestCacheEntry);
    const restored = await storage.read(request);

    assert.deepEqual(restored, entry);
    const jsonFiles = await collectJsonFiles(root);
    assert.ok(jsonFiles.some((file) => file.includes(`${path.sep}github${path.sep}`)));
    assert.ok(jsonFiles.some((file) => file.includes(`${path.sep}diffs${path.sep}`)));
    const persisted = (await Promise.all(jsonFiles.map((file) => readFile(file, "utf8")))).join("\n");
    assert.equal(persisted.includes("source-secret"), false);
    assert.equal(persisted.includes("test-token"), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("cleanup failure after pointer publication retains the complete newly published exact generation", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "review-range-t403-cleanup-"));
  try {
    const files = new NodeAtomicTextFileStore(root);
    let generation = 0;
    let attemptedCleanup = false;
    const storage = new NodeGitHubPullRequestCacheStorage({
      cacheDirectory: root,
      createGenerationId: () => `generation-${++generation}`,
      atomicFileStore: {
        readText: (filePath) => files.readText(filePath),
        writeTextAtomically: (filePath, content, signal) => files.writeTextAtomically(filePath, content, signal),
        deleteText: async () => {
          attemptedCleanup = true;
          throw Object.assign(new Error("cleanup path is private"), { code: "EACCES" });
        },
      },
    });
    const inMemory = new InMemoryGitHubPullRequestCacheStorage();
    await new GitHubPullRequestCacheService({
      acquisition: new MutableAcquisition(),
      storage: inMemory,
      freshnessMs: 60_000,
      now: fixedDate(1_000),
    }).acquire(request);
    const entry = await inMemory.read(request);
    assert.ok(entry);
    await storage.write(entry);

    await assert.rejects(storage.write({
      ...entry,
      metadata: { ...entry.metadata, title: "latest exact generation" },
      updatedAt: "1970-01-01T00:00:02.000Z",
      expiresAt: "1970-01-01T00:01:02.000Z",
    }), (error: unknown) => typeof error === "object" && error !== null && "code" in error && error.code === "EACCES");

    assert.equal(attemptedCleanup, true);
    assert.equal((await storage.read(request))?.metadata.title, "latest exact generation",
      "cleanup runs after atomic pointer publication, so its failure leaves the complete latest metadata/diff pair reachable");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

const collectJsonFiles = async (directory: string): Promise<string[]> => {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectJsonFiles(fullPath));
    else if (entry.isFile() && entry.name.endsWith(".json")) files.push(fullPath);
  }
  return files;
};

test("optional cache failure preserves exact live content without evaluating private exception fields; explicit update rethrows the original", async () => {
  let reads = 0;
  const opaque = Object.defineProperties({}, Object.fromEntries(["message", "stack", "cause"].map(key => [key, {
    get() { reads++; throw new Error("private field must not be read"); },
  }])));
  const service = new GitHubPullRequestCacheService({
    acquisition: new MutableAcquisition(),
    storage: { read: async () => undefined, write: async () => { throw opaque; } },
    freshnessMs: 60_000, now: fixedDate(1_000),
  });
  const live = await service.acquireRead(request);
  const optional = await service.publish(request, live, undefined, undefined, "preserve-live");
  assert.deepEqual(optional, live);
  await assert.rejects(service.publish(request, live), (caught: unknown) => caught === opaque);
  assert.equal(reads, 0);
});

for (const policy of ["throw", "preserve-live"] as const) {
  test(`cache publication (${policy}) never evaluates the thrown value's name getter`, async () => {
    let reads = 0;
    const unknownFailure = { get name(): string { ++reads; throw new Error("name read"); } };
    const service = new GitHubPullRequestCacheService({
      acquisition: new MutableAcquisition(),
      storage: { read: async () => undefined, write: async () => { throw unknownFailure; } },
      freshnessMs: 60_000, now: fixedDate(1_000),
    });
    const live = await service.acquireRead(request);
    const actual = await service.publish(request, live, undefined, undefined, policy).then(v => v, (e: unknown) => e);
    assert.equal(reads, 0);
    if (policy === "throw") assert.strictEqual(actual, unknownFailure);
    else assert.deepEqual(actual, live);
  });
}

test("optional cache write recognizes only a genuine AbortError without consulting its public name", async () => {
  const abort = new DOMException("cancelled", "AbortError");
  let reads = 0;
  Object.defineProperty(abort, "name", { get() { ++reads; throw new Error("name read"); } });
  const other = new DOMException("not cancellation", "InvalidStateError");
  Object.defineProperty(other, "name", { value: "AbortError" });
  for (const failure of [abort, other, { name: "AbortError" }, Object.create(DOMException.prototype) as object]) {
    const service = new GitHubPullRequestCacheService({
      acquisition: new MutableAcquisition(),
      storage: { read: async () => undefined, write: async () => { throw failure; } },
      freshnessMs: 60_000, now: fixedDate(1_000),
    });
    const live = await service.acquireRead(request);
    const actual = await service.publish(request, live, undefined, undefined, "preserve-live").then(v => v, (e: unknown) => e);
    assert.equal(reads, 0);
    if (failure === abort) assert.strictEqual(actual, abort);
    else assert.deepEqual(actual, live);
  }
});
