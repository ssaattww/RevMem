import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Module, { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const extensionPath = "../../test-dist/src/extension.js";

test("reviewed-line gutter icons are opt-in in the extension manifest", () => {
  const manifest = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
  assert.equal(manifest.contributes.configuration.properties["reviewRange.showGutterIcon"].default, false);
});

test("reviewed lines retain their range, background and hover with gutter icons on or off", async (t) => {
  let settings;
  let written;
  const errors = [];
  const disposable = { dispose() {} };
  const uri = {
    scheme: "file", authority: "", path: "/example.ts", fsPath: "/example.ts",
    query: "", fragment: "", toString: () => "file:///example.ts"
  };
  class TabInputText {
    uri = uri;
  }
  const editor = {
    document: {
      uri, version: 1, lineCount: 3, eol: 1, encoding: "utf8",
      lineAt: (line) => ({ text: "x", range: { end: { line, character: 1 } } })
    },
    setDecorations: ({ renderOptions }, ranges) => { written = { renderOptions, ranges }; }
  };
  const vscode = {
    TabInputText,
    EndOfLine: { LF: 1, CRLF: 2 },
    DecorationRangeBehavior: { ClosedClosed: 1 },
    OverviewRulerLane: { Right: 4 },
    ThemeColor: class { constructor(id) { this.id = id; } },
    Position: class { constructor(line, character) { Object.assign(this, { line, character }); } },
    Range: class { constructor(start, end) { Object.assign(this, { start, end }); } },
    MarkdownString: class {
      value = "";
      appendMarkdown(value) { this.value += value; }
      appendText(value) { this.value += value; }
    },
    Uri: { joinPath: (...segments) => segments.join("/") },
    window: {
      visibleTextEditors: [editor],
      tabGroups: { all: [{ activeTab: { input: new TabInputText() } }] },
      createTextEditorDecorationType: (renderOptions) => ({ ...disposable, renderOptions }),
      onDidChangeVisibleTextEditors: () => disposable,
      onDidChangeActiveTextEditor: () => disposable
    },
    workspace: {
      getConfiguration: () => ({ get: (key, fallback) => settings[key] ?? fallback }),
      onDidChangeConfiguration: () => disposable,
      onDidChangeTextDocument: () => disposable
    }
  };
  const originalLoad = Module._load;
  let createNormalEditorDecorationActivation;
  try {
    Module._load = (request, ...args) => request === "vscode"
      ? vscode
      : Reflect.apply(originalLoad, Module, [request, ...args]);
    ({ createNormalEditorDecorationActivation } = require(extensionPath));
  } finally {
    Module._load = originalLoad;
  }

  for (const [name, overrides, icon, overview] of [
    ["unset", {}, false, false],
    ["explicitly enabled", { showGutterIcon: true }, true, false],
    ["explicitly disabled with overview enabled", { showGutterIcon: false, showOverviewRuler: true }, false, true],
    ["both enabled", { showGutterIcon: true, showOverviewRuler: true }, true, true]
  ]) {
    await t.test(name, async () => {
      settings = overrides;
      written = undefined;
      const { controller } = createNormalEditorDecorationActivation({
        context: { extensionUri: "/extension" },
        documentSessionProvider: {
          loadForDecoration: async ({ contentHash }) => {
            const target = { fileId: "file", currentPath: "example.ts", revisionId: "rev", contentHash, lineCount: 3 };
            const updatedAt = "2026-12-22T00:00:00.000Z";
            return {
              target,
              contextState: {
                schemaVersion: 1, contextId: "context", kind: "workspace", repositoryId: "repo",
                displayName: "Workspace", workspace: { workspaceId: "ws", snapshotRevision: "rev" },
                files: { file: {
                  schemaVersion: 1, ...target, previousPaths: [], modifiedReviewed: [{ startLine: 1, endLineExclusive: 3 }],
                  originalReviewedByDiff: {}, updatedAt
                } },
                createdAt: updatedAt, updatedAt
              },
              globalState: { schemaVersion: 1, repositoryId: "repo", currentRevisionId: "rev", files: {}, updatedAt }
            };
          }
        },
        selectedContext: () => undefined,
        reportError: (error) => { errors.push(error); }
      });
      try {
        await controller.start();
        assert.deepEqual(errors, []);
        assert.ok(written);
        const { renderOptions, ranges } = written;
        assert.equal(renderOptions.gutterIconPath, icon ? "/extension/media/reviewed-gutter.svg" : undefined);
        assert.equal(renderOptions.gutterIconSize, icon ? "contain" : undefined);
        assert.equal(renderOptions.overviewRulerColor?.id, overview ? "reviewRange.reviewedOverviewRuler" : undefined);
        assert.equal(renderOptions.overviewRulerLane, overview ? vscode.OverviewRulerLane.Right : undefined);
        assert.equal(renderOptions.isWholeLine, true);
        assert.equal(renderOptions.backgroundColor.id, "reviewRange.reviewedBackground");
        assert.equal(ranges.length, 1);
        assert.equal(ranges[0].range.start.line, 1);
        assert.equal(ranges[0].range.end.line, 2);
        assert.match(ranges[0].hoverMessage.value, /確認済み.*Context: Workspace/su);
      } finally {
        controller.dispose();
      }
    });
  }
});
