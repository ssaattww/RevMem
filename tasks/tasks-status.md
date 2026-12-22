# Review Range Tracker タスク状況

> 更新ルール: このファイルは `task-breakdown-planner`、`task-consistency-manager`、または `progress-sync-manager` を通してのみ更新する。

## Issue #142：明示選択の失敗診断

- 現在：旧#143の履歴を保ち、任意／明示キャッシュ保存と取り消しの挙動を限定統合。技術版 `8debbae` は通常再判定GO、必須0。設計記述の確認と統合版の独立レビューが次。元症状・旧P0・公開CIは未解決。[限定統合の通常報告](../reports/issue-142-scoped-cache-integration-normal-20261222.md)。

- P4・通常再レビュー必須0。main基準の独立候補のみ。旧PR #143の別変更を守るため統合・公開なし。現物・元事象の原因は未確定。[検証と判断](../reports/issue-142-selection-safe-diagnostics-normal-20261222.md)。
- P4・既知製品例外の安全な診断を本人が選択。技術版 `787fb0b9a1ec4c9b07375a9668ea1344519939bf` の通常必須0、対象61件・unit1049件等成功。[通常統合報告](../reports/issue-142-known-product-diagnostics-normal-20261222.md)。独立確認、旧#143の固有差分保護、公開CI、本人環境の根因が残る。未知生データは今回対象外。

## Issue #126 / PR #155 ロック試験の失敗処理

- I126-PRE-FREEZE（P4、残作業S）: 通常レビューの必須指摘0件。CI は初回版と診断追加版とも成功。動作と検証の[通常記録](../reports/issue-126-pr155-normal-consolidated-20261127.md)、通常引継ぎは `handoffs/issue-126-pr155-normal-review-closure-20261127.yaml`。依存は既存T604/T605/T606統合検証。管理版での確認を残す。
- I126-INDEPENDENT: 未実施。管理版の検証後に別担当。終了条件は #126 のみ。Windowsでの新規実測、製品とT607の変更は対象外。

## Issue #146 PR #145 比較元不一致（2026-11-27）

- I146-IMPL / I146-NORMAL-VERIFY (P4, S): 実装・対象回帰・通常再レビュー完了。technical_head `250d667b8d0e830632d047dbdcdfe4968418b82c`、対象101/101、通常再レビュー前回必須1件解消・新規必須0件（親担当提供）、自動push/PR CI 45962097811/45962103916 success。通常工程統合記録: [issue-146-pr145-normal-consolidated-20261127.md](../reports/issue-146-pr145-normal-consolidated-20261127.md)。記録HEAD `eda5220fd9e5151481e5f6c73e4a61063a3d1fce` の自動CI両方success。親判断: Skill変更不要、実装回帰として通常工程で閉鎖。所定検証構成は同技術HEAD CIで確認済み（ローカル一括全gateは未再実行）。通常引継ぎ記録追補commit_pending、後続HEADは外部引継ぎ。
- I146-INDEPENDENT-REVIEW: 未着手（別担当）。予約・freeze・判定・公開は未実施。終了条件は #146 のみ、親 #142 の本人症状は未確定のためOpen、#143は維持、マージなし。

## Issues #136/#137 PR Progress refresh coordination and safe diagnostics (2026-10-06)

- Current task: I137-ANONYMOUS-IDENTITY (P4, M), IR138-REQ-003 at `cc59c2c6357786afc8f03809088c540d90db22f2`. Existing branch `issue-136-137-refresh-and-safe-diagnostics`; implement the accepted short-lived alias contract, retain earlier fixes, correct the Issue136 evidence wording, validate and publish ordinary review-target commits. Independent closure follows the new fixed HEAD.
- Evidence correction: Issue136 already contains an [Output excerpt](https://github.com/ssaattww/RevMem/issues/136#issuecomment-6027111986). The missing evidence is a version/identified branch and PR with corresponding checkout-before/after selection, registered snapshot and Tree trace, not the absence of all Output. IR138-HOST-002 and IR138-MAIN141-001 are closed by the independent reviewer at cc59; original device reproduction remains separate.
- Independent review follow-up (2026-10-10 UTC): IR138-MAIN141-001 remote missing-file mapping corrected after two real Red cases; typed matrix32 and composed reader matrix8 pass within runtime44/44. compile/build/lint pass; small ordinary publication followed by closure review remains. Host timeout causal relation unconfirmed and separate investigation continues.
- Current CI failure follow-up (2026-10-10 UTC): published41c883d CI PR38028200208 and push38028197029 both timed out in T609 single-root after300s with actual Host PIDs. Read raw logs/artifacts, locate the unresolved wait, minimally fix the author-owned Host test/fixture or observed product defect, validate/build and ordinary push/comment on the same branch. No timeout extension, added skip, environment/auth/dependency changes, new branch/PR, main push or PR merge. Parent reviewer remains pinned41c until the new fixed HEAD is supplied; only the author edits code.
- Current authorized integration follow-up (2026-10-10 UTC): after published test increment `e4698f0ca694c75b57dcd3ed60b18d3e2a0243e8`, integrate fixed main `72082d336f8d00480f3e50908f929e88529bcaf8` (merged PR141) into the same PR138 branch with a history-preserving local merge. This explicitly supersedes the earlier PR141-integration exclusion below. Preserve PR141 timeout retry/termination output/path overlap/common oversized type/pre-I/O cancellation and PR138 diagnostics/signal/generation/cache/Issue139 fences. Existing dependencies only; validate, ordinary non-main commit/push, PR138 evidence comment, then freeze HEAD for independent review. PR138 GitHub merge and main push remain prohibited.
- Accepted verification follow-up (2026-10-10 UTC): start at published 92207925967454ce86331938859c4377878ef7a6 on existing PR138. Add only missing combinations for Issues136/137 and Issue123 tracking ahead; test-only coverage has no manufactured TDD Red, while any production behavior fix requires an observed Red. Use existing dependencies/VS Code cache, retain failures/logs, ordinary non-main commit/push and Japanese PR138 evidence comment. No new dependencies/environment/PR/Issue/branch, force push, merge, or PR141 integration.
- Accepted maintenance scope (2026-10-09 UTC): I136137-MAIN139-INTEGRATION starts from PR138 `cc3c53cc2845afaaed84ad00af5ea7645fae5c67` and integrates fixed main `6ab5736d148fff0d403d250f2a262ab426dde714` with a history-preserving merge commit on the existing branch. Preserve Issue #139 all-state branch/remote discovery and branch preference together with PR138 diagnostics OFF/ON, cancellation, refresh, and operation caches. The user explicitly authorizes this local integration, relevant validation, ordinary commit/push, and a PR138 result comment; GitHub PR merge, main push, new branches, dependencies, and PR141 integration remain out of scope. Independent review follows the committed handoff.
- Requirements: Issue #136 common refresh coordination and fail-closed PR Progress behavior; Issue #137 correlated, privacy-safe lifecycle diagnostics. Accepted design is recorded in [Issue #136](https://github.com/ssaattww/RevMem/issues/136#issuecomment-6007647587) and [Issue #137](https://github.com/ssaattww/RevMem/issues/137#issuecomment-6007653447).
- TDD: required by `tasks/phases-status.md` behavior-change policy and the user's explicit instruction. Restore evidence: T405 passes 85/85 on the unchanged starting HEAD. The prior Issue #136 runtime race case is Green and is not itself evidence for the refresh-entry defect.
- Privacy boundary: log only operation/generation correlation, allowlisted trigger/stage/status/reason codes, UTC, durations, and numeric counts. Do not record raw repository, branch, URL, SHA, path, source/diff, exception text, or secret values. Ephemeral aliases may correlate identities only within one operation.
- Execution constraints: use existing dependencies; do not create Issues/PRs, add/update dependencies, change auth/permissions/environment, publish externally, merge, or deploy. Manual UI confirmation requiring the real device remains separate from local runtime evidence.
- Latest reviewer lifecycle: prior R1 at H2 closed NR-002/004/005, recovered R2 closed NR-003. Parent supplied the read-only same-reviewer chat verdict at `5d0320aa037624022494fe877b08e317651b2541`: NR-001 closed, NR-003 retained; NR-006 leaves the three paths below. No persisted report exists for that chat review; lifecycle facts are explicitly attributed in the appended R2 regressions report.
- Current active scope: NR-006 only — early PR acquisition failure/recovery provenance, rejected acquisition identity terminal, explicit-selection failed publication terminal. Real production Red then final focused 40/40 Green; final executable input `b387a25790daf381d7692543b3fc6fa25fe49a5b19f5c0895dd8bca8c6aad3af`, source-only `ff48df1838f3f0eb867de7b0a2a00895c76e2c7776ac8ab0ca2727862d67b441`. T305/T405/T406/T606/T609/I116/tooling, compile/lint/build/architecture pass. Baseline/prior reviewed HEAD and intended commit first parent `5d0320aa037624022494fe877b08e317651b2541`; local review-target commit_pending, resulting SHA and post-commit exact-HEAD replay recorded externally. Full outputs/hashes/corrections retained in `reports/issue-136-137-r2-regressions-20261006.md`. No push/CI/publication/deployment; Extension Host/device/full gate held/unrun.

| Unit | State | Size | Scope | Dependencies | Exit condition |
| --- | --- | --- | --- | --- | --- |
| I137-ANONYMOUS-IDENTITY | local implementation Green; review-target commit/push pending; independent closure pending | M | P4: replace identity-presence-only diagnostics with operation/generation-local allocator-issued typed aliases, propagated only for verified selection/registration/snapshot/Tree identities | I137-IMPL-001, I136137-T609-HOST-TIMEOUT, IR138-REQ-003 at cc59 | Actual Red6 and ownerless Red; OFF/ON same/different target, failure/cancel/supersession/privacy and provenance/cleanup Green. Build/compile/lint/contracts/architecture pass, final tooling32/unit1015, Git67+3existing skip/GitHub49/T50211 pass. Ordinary publication identity and current-head CI recorded externally for independent closure; full local Host component unsupported by existing FA780 updater mutex |
| I136-DESIGN-001 | completed | S | Align the canonical design doc with shared refresh entry, selection/failure behavior, stale handling, and generation fencing | Issue #136/#137 comments | Design contract was made explicit before behavior implementation; no repository Markdown lint/check entry point exists, so Markdown was reviewed manually and `git diff --check` passed |
| I136-IMPL-001 | completed | M | Shared Current Context / Review Contexts refresh coordinator, PR selection and Progress publication behavior | I136-DESIGN-001 | Shared refresh path and failure handling are covered by coordinator/Current Context tests, production T405 integration, T305 and T609 suites; Extension Host and device UI checks remain explicitly held |
| I137-IMPL-001 | completed | M | Correlate PR Progress lifecycle diagnostics to operation/generation with allowlisted privacy-safe fields | I136-IMPL-001 | Contract tests cover operation/generation correlation, allowlisted lifecycle fields, formatted privacy boundary, and separation of refresh-stage status from operation terminal events |
| I136-137-REVIEW | NR-006 fix target pending | S | Reuse `/root/issue_136_137_review` for bounded verification of the three NR-006 paths on the new local commit | I136-IMPL-001, I137-IMPL-001, I136-137-FIX-VERIFY | Retain prior closed NR-001/002/003/004/005; reviewer decides NR-006 closure; host/device remain held |
| I136-137-FIX-VERIFY | local validation Green; commit_pending | M | NR-006 safe early-acquisition recovery provenance and exactly one failure/interruption terminal per started stage | I136-137-REVIEW | Actual T405/controller/coordinator/PR runtime tests expose all three paths Red then pass Green; focused 40/40, relevant broader suites/lint/build/architecture pass; exact committed content and HEAD replay handed off |
| I136-137-REFRESH-PERF-DIAG | in progress | L | Reproduce same-target refresh duplication and long PR re-detection waits; coalesce duplicate refresh requests, abort/bound stale API work, and log safe per-phase timing and supersession causality | I136-IMPL-001, I137-IMPL-001 | Fake delayed/unresponsive API and refresh-trigger chain have deterministic Red/Green tests; no duplicate same-target work, stale request is promptly cancelled, detection phases have bounded durations and privacy-safe correlation; build/lint/focused suites pass; normal and independent bounded reviews complete; pushed to existing PR #138. Physical UI acceptance remains held |
| I136137-CHECKOUT-PROGRESS-VERIFY | local focused Green; FA780 Host blocked; review pending | S | Extend only missing checkout/list/target PR immutable snapshot/Progress and operation-generation correlation combinations, including stale branch and Issue123 tracking ahead | I136-137-REFRESH-PERF-DIAG, I136137-MAIN139-INTEGRATION | OFF/ON chain6, existing45, failure/cancel trace4, tooling16, compile/build/lint pass. Real accepted PR/snapshot/Tree and safe logs verified; existing-cache FA780 Host blocked before startup by vscode-updating mutex. Report plus ordinary review-target commit/push handed off; no physical UI or Host success claim |
| I136137-T609-HOST-TIMEOUT | investigation in progress | S | Locate and repair the actual CI single-root Host wait on published41c without weakening300s/assertions | I136137-MAIN141-INTEGRATION | Diagnostic1ee8 artifact11661617371: init/checkout passed; public list refresh hangs. Compiled composition Red confirms Test old-PR pin overrides branch identity and awaits error callback. First guard3a9 passes T609 all phases but breaks legacy PR diff fixture Tree assertion. Narrow with optional Test input followCurrentContextSelection=true only in T609 checkout fixture; default pin retained. Three-path probe/compile/build/lint/focused100 pass; next exact-head full Host/VSIX CI pending. FA780 updater mutex held |
| I136137-MAIN141-INTEGRATION | local validation Green; review-target commit_pending; independent review pending | S | Integrate fixed main72082 into published PR138 e469 while retaining both contracts | I136137-CHECKOUT-PROGRESS-VERIFY, merged PR141 | Nine files/41 blocks resolved; compile/build/lint/contracts/architecture pass; tooling31/unit1011, supplemental255 then corrected T6061 pass with8existing Windows skip. Exact safe diagnostics and actual Tree identity retain both contracts. Report complete, normal merge commit/push/fixed HEAD recorded externally. Host updater mutex/device remain held |
| I136137-MAIN139-INTEGRATION | implementation Green; independent review pending | S | Resolve fixed-main conflicts on existing PR138 while retaining Issue139 and PR138 contracts; no behavior expansion | I136-137-REFRESH-PERF-DIAG, merged Issue139 | compile:test/build/lint/contracts/architecture pass; tooling31, unit972, GitHub49, T40510 pass; Git65 pass/0fail/3existing skip. Review-target merge commit, ordinary push and remote verification are recorded externally after commit; physical UI and Linux/subreaper remain separate |
| I136137-NR-001 | closed by same-reviewer chat verification at 5d0320aa037624022494fe877b08e317651b2541 (parent supplied) | P1 | Prevent superseded dependent work from clearing/publishing over newer accepted progress | I136-137-FIX-VERIFY | Closure source is parent-provided read-only reviewer chat, no persisted report; actual cancellation/list/runtime/immutable-tree regressions remain Green |
| I136137-NR-002 | closed by normal fix verification R1 at H2 | P1 | Remove private PR file targets from detailed operation diagnostics | I136-137-FIX-VERIFY | Same reviewer verified production formatter/queue/path redaction in OFF/ON plus actual T405 activation privacy fixture |
| I136137-NR-003 | closed by same reviewer R2 at efe6730b6a3357df48a4ef4eb0725945e8a28f56 | P2 | Keep verified local branch and fixed PR failure outcome when Current Context entry encounters PR-only acquisition failure | I136-137-FIX-VERIFY | Actual Current Context and Review Contexts runtime fixtures preserve the same verified branch and clear obsolete PR progress on list/lifecycle/snapshot failure |
| I136137-NR-004 | closed by normal fix verification R1 at H2 | P2 | Correlate operation lifecycle and retain refresh payload in production formatter | I136-137-FIX-VERIFY | Same reviewer verified owner IDs/formatter with concurrent same-label success/failure/cancel/superseded outcomes in OFF/ON |
| I136137-NR-005 | closed by normal fix verification R1 at H2 | P2 | Make failed shared PR recalculation terminate as failed without successful publication | I136-137-FIX-VERIFY | Same reviewer verified real PR activation failure through both triggers: one failed terminal, no success, unrelated dependents complete |
| I136137-NR-006 | three remaining paths implementation Green; reviewer verification pending | P2 | Retain safe early acquisition failure/recovery provenance; close rejected identity and failed explicit publication once | I136-137-FIX-VERIFY | Actual T405 acquisition, production branch fallback and diagnostic helper, real PR runtime cover both refresh entries, explicit selection, failure/cancellation/supersession; emitted records contain no secret/identity/exception text |
| I136-DEVICE-VERIFY | held for device | S | Reproduce checkout/list-refresh behavior and inspect real UI presentation on the existing physical-device setup | Local runtime implementation and review | Record real device/version/repository/branch evidence without exposing secrets; do not claim local Extension Host as device UI evidence |

## Issue #123 origin-ahead PR Progress refresh (2026-09-26)

## Issue #123 origin-ahead PR Progress refresh (2026-09-26)

- Current task: I123-FINAL (normal fix verification passed; I123-NR-001 closed; independent final review pending).
- Branch: `fix/issue-123-pr-progress-stale-local`; base: `c307868fef33e2e24a3a7a24e4cc54403f77ef93`.
- Technical/test HEAD: `1231d64a70e50c7fa24e0bb184a0141a2671923b`, pushed and equal to the branch upstream.
- Requirement: when local branch HEAD is stale but the same identity-remote tracking branch has advanced, PR Progress must refresh to the verified PR HEAD.
- Design: local HEAD remains branch/editor ownership. Only a locally available upstream commit on the identity remote, with local HEAD as its ancestor, may become the PR synchronization revision. No implicit fetch/pull/checkout/reset/merge.
- Dirty working tree follow-up: when local HEAD is stale and tracked files have uncommitted changes, fetched identity-remote tracking still drives PR synchronization; local HEAD and file contents remain untouched. Adapter regression added at `f359575f1f6de7f2d441957ec921eb95cc7dd9c6`; production-composition regression added at `b75defb2d297f75d1750f451b493ab5e766c87f2`. Both were Green on the existing product implementation, so no additional product-code change was required.
- TDD Red: `a2a51b2...` reproduced 0 pass / 2 fail: stale PR Progress and missing tracking-revision resolver.
- Green after I123-NR-001 fix: #123 focused 4/4; i116 20/20; t405 84/84; t609 81/81; T609 Extension Host single-root/prepare/restart-reopen all succeeded.
- Static validation: compile:test, build, lint, contracts, architecture positive/negative, and diff-check Green.
- Implementation report: `reports/pr-progress-tracking-revision-implementation-20260926.md`. Review-follow-up report: `reports/pr-progress-tracking-revision-review-followup-20260928.md`. Normal fix-verification report: `reports/pr-progress-tracking-revision-normal-fix-verification-20260928.md`.
- CI failure diagnostics: existing workflow already uploads test-output plus stdout/stderr and diagnostic evidence; no workflow edit required.
- I123-NR-001 / High: closed by normal fix verification. The visible-editor duplicate candidate no longer overwrites the earlier tracking-aware Current Context snapshot; no new required finding was identified.
- CI evidence on technical HEAD `1231d64a70e50c7fa24e0bb184a0141a2671923b`: pull_request run 36352116242 and push run 36352114252 both succeeded with exact matching head SHA. Any later administrative documentation/tracking commit requires a new exact-head run.
- Merge is left to the user.

| Unit | State | Size | Scope | Exit condition |
| --- | --- | --- | --- | --- |
| I123-IMPL-001 | complete / normal review closed | M | Local Git tracking revision, Current Context synchronization identity, owner PR/Global mapping, PR Progress refresh | Red->Green, direct regressions Green, and I123-NR-001 closed |
| I123-REVIEW | complete / pass | S | Normal review and required finding closure | I123-NR-001 closed; no new required finding; final report published |
| I123-FINAL | pending | S | Full local gate, independent final review, report attestation, PR publication, exact-head CI | Independent verdict passes and current PR HEAD equals required CI run head SHA |

## Issue #128 Global Understanding 明示folder集計・失敗診断（2026-09-23）

- 現在のタスク: I128-FINAL（P6 / T610保守、I129-IFR-001 R2実装・local検証完了 / same independent reviewer限定closure待ち）。Red-only `4fa17efe7f88983a7f36da8476f0f634d017ad85` でopened count `0 != 1`、excluded/pruned `[0,0] != [1,1]` を確認し、fix `2a0369301c140d758a3fdba2d6a07aca080b617d` でGreen。I129-IFR-002〜004はindependent closed済み。
- branch: `fix/issue-128-global-understanding-folder-scan`。base: `df1501358be6ad0e6e03989ddc9e08f67a6e1996`。
- 要求根拠: Issue #128。明示開始したfolder subtreeの未オープンfile本文・行数が集計されず `100% (0/0)` になり、後段失敗でdiscovery済みfile件数も消え、一般errorのOutputが `details were redacted` のみになる問題を修正する。
- TDD: `tasks/phases-status.md` の計画前提とIssue #128受け入れ条件に従い、未オープン実filesystem fixture・失敗注入・diagnostic contractのRedを先に確認してから実装する。
- CI失敗診断: `.github/workflows/ci.yml` の `Upload failure diagnostics` が `test-output/`、stdout/stderr log、生成物、source/testをartifact保存するため追加変更不要。
- 設計判断: repository-wide自動scanを復活させず、既存の「folder rowの明示開始は選択folderとsubtreeを計算する」契約へ実装を一致させる。設計書11.3/16.5に実読込したline-reviewable fileを分母へ入れる契約が既にあるため、I128-IMPL-001で設計変更は不要と確認済み。
- I128-IMPL-001: **製品実装完了 / original TDD Red chronologyはunverified**。実装後のGreenと回帰は確認済み。2026-09-24にpre-implementation HEAD `af71e1f9571380853c4753537620e1b04c9cf38d`へ同等testだけを一時適用したretrospective reproductionで `0 != 5` を確認したが、これは当時のRed-before-Green実行証明として扱わない。
- I128-IMPL-002: **完了**。invalid UTF-8失敗注入でdiscovered path消失のRedを確認し、本文失敗前に判明したpath/file countをpartial lifecycle snapshotへ保持。T610 89/89 Green。
- I128-IMPL-003: **完了**。元例外の型・messageを変えずWeakMapでsafe diagnostic metadataを関連付け、Outputへstage/operation/scope/error name/allowlist code/category/discovered/processedを出力。raw path/sourceは非出力。focused 4/4、T610 90/90、T606 223 pass / 2 skip / 0 fail。
- mergeは行わない。

| 単位 | 状態 | 目安 | 変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| I128-IMPL-001 | 完了 | M | explicit folder startでsubtree対象fileを再帰列挙し、未オープンfile本文を読み、line-reviewable判定後の非空行数をfolder/repository totalへ反映する | T610 | 文書0件openのroot/nested fixtureでRed→Green、2行+3行=5行、ordinary refresh/file openで無制限repository-wide本文scanを行わない |
| I128-IMPL-002 | 完了 | S | discovery済みpath/file countとcontent/line evidenceを分離し、後段失敗でも既知件数を保持してfailed/incompleteをpartial aggregateとして扱う | I128-IMPL-001 | invalid UTF-8失敗注入でRed（discoveredFilePaths undefined）→Green、2件保持・repository partial・failed scope・status非%を確認。T610 89/89 Green |
| I128-IMPL-003 | 完了 | S | privacy boundaryを維持しつつstage、error name、allowlist code、failure category、scope/operation、関連件数をOutputへ構造化記録する | I128-IMPL-002 | Red=`details were redacted`のみ→Green。raw errorを保持したままsafe metadataをOutputへ投影し、EACCES allowlistとpath非露出を回帰で確認 |
| I128-NR-001 | 実装・local検証完了 | S | explicit-folder filesystem evidenceに既存binary/invalid UTF-8分類を適用し、動的除外をdenominatorへ入れずexcluded file countへ反映する | I128-IMPL-001 | Red commit `d7481d1` でbinary `1 != 0` / invalid UTF-8例外を確認。fix `1895d41` で両方excluded・total 0・scope complete、T610 94/94 Green |
| I128-NR-002 | normal review closed | S | pull-request ownerではfilesystem fallbackだけでなくworking-tree open-document evidenceもPR line evidenceへ昇格・上書きしない | I128-NR-001 closed | normal fix verification R2でclosed。production reader 2ケースはimmutable PR total 1を維持し、normal review findings I128-NR-001〜003は全件closed |
| I128-NR-003 | 記録訂正完了 | S | I128-IMPL-001のRed-before-Greenを未検証として正確に記録し、pre-implementation baseでのretrospective reproductionは時系列証明と区別して保存する | normal review | original chronologyはunverifiedと明記。baseline `af71e1f` + test patch hash `9aa84344...` で後日 `0 != 5` を再現し、NR-001/002はtest-only Red commitとCI failure artifactでTDD証跡を保存 |
| I128-FINAL | I129-IFR-001限定closure待ち | S | normal review closure後の独立final review対応 | I129-IFR-002〜004 closed、I129-IFR-001 R2実装完了 | fix `2a03693` でfocused 3/3、T610 98/98、build/contracts/architecture正負/lint/npm test Green。same independent reviewerへI129-IFR-001とCI deltaだけの限定closureを依頼する |
| I129-IFR-001 | R2実装・local検証完了 / independent限定closure待ち | M | sibling scope後段失敗時もcurrent-generation成功scopeのline evidenceに加えopened/unopened分類・excluded file count・pruned directory count等metadataをpartial snapshotへ保持 | independent closure review | Red `4fa17ef`: opened 0!=1、excluded/pruned [0,0]!=[1,1]。fix `2a03693`: opened 1/unopened 1、excluded 1/pruned 1、既存partial 0/2/root row 0/2維持。T610 98/98、full local gate Green |
| I129-IFR-002 | independent closed | S | Node Global file loaderがAbortSignalをbounded content analysis中に確認し、abort後の追加chunk処理を停止 | independent closure review | closed。first-yield abortはAbortError、追加yieldなし |
| I129-IFR-003 | independent closed | S | binary/invalid-encoding exclusion確定前にもpost-analysis file stability validationを必須化 | independent closure review | closed。stale invalid-encoding exclusionを採用せずfile-changed error |
| I129-IFR-004 | independent closed | S | normal review全件closedとindependent findings対応中のcurrent stateへ台帳同期 | independent closure review | closed。normal-review待ちの古い表記は解消済み |

## Issue #124 Global Understanding View改善（record-only final sync 2026-09-23）

- 現在のタスク: I124-IFR-002-RECORD-SYNC-VERIFY。normal fix verification R3 `beb997fd929219599d46f0894d1944a91580db05` でnormal-review required findingsは全件closed、verdictは `pass_with_held`。I124-IFR-002のrecord-only syncは実施済みで、同じnormal reviewerによる限定確認待ち。
- branch: `fix/issue-124-global-understanding-view`。base: `eb8dc52f1c329a5768c263a8773289c9865f5dd4`。
- technical implementation HEAD: `cd0f2a288e762d8d2406e78a6ca3bacea03bbdc8`。normal closure record HEAD: `beb997fd929219599d46f0894d1944a91580db05`。独立closure record parent: `f193f9e2539aea4d7bcd77f65b1ae4c97bf1bfa1`。
- I124-IFR-001 / High: **normal closed / independent closed**。stopped body access=0、running→stopped後のprior row/progress/open target保持、source/public STOP runtime regressionとoriginal independent probeを確認済み。
- I124-IFR-002 / Low: **record-only sync実施済み / normal限定確認待ち**。normal closure後も残っていた「normal closure待ち / verdict fail」の古いtrackingを削除し、現在状態へ同期済み。製品コード・test・design・workflow・configurationは変更していない。
- I124-IFR-003 / High: **normal closed / issuing independent reviewer closure待ち**。
- I124-IFR-004 / Medium: **normal closed / issuing independent reviewer closure待ち**。
- I124-IFR-005 / Medium: **normal closed / issuing independent reviewer closure待ち**。
- product evidence: T505 26/26、T610 86/86、Global performance focused 6/6、`npm run test:t607` 89/92（既知baseline 3件のみ）、build/lint/contracts/architecture正負Green、default `npm test` exit 0。
- current parent `f193f9e...` のexact-head CIは run `35781572088` / CI #4662 **success**。artifact `review-range-user-validation-0.1.55-pre+f193f9e` / id `10718995339`、artifact head SHA一致。
- 今回はユーザーの明示的な今回限りの指示により、元のIFR-001/002 independent reviewer chatがrecord-only syncを実装する例外運用。これにより同chatはI124-IFR-002のterminal independent closureを行わず、same normal reviewerのrecord-only確認後は別independent reviewerへIFR-002/CI-delta限定closureを引き継ぐ。
- TDD: record-only metadata syncのためnot applicable。
- report: `reports/issue-124-global-understanding-view-ifr002-record-sync-exception-20260923.md`。
- mergeは行わない。

| 単位 | 状態 | 変更範囲 | 次の条件 |
| --- | --- | --- | --- |
| I124-IFR-001 | normal closed / independent closed | candidate-aware body filter + accepted-generation retention | 完了 |
| I124-IFR-002 | record-only sync実施 / normal限定確認待ち | task ledger + PR summaryのみ | same normal reviewer確認後、別independent reviewerでIFR-002/CI-delta限定closure |
| I124-IFR-003 | normal closed / independent limited closure待ち | actual source + runtime/provider spinner | 発行元independent reviewerで限定closure |
| I124-IFR-004 | normal closed / independent limited closure待ち | actual PR source + runtime/provider | 発行元independent reviewerで限定closure |
| I124-IFR-005 | normal closed / independent limited closure待ち | source-path abort stale-publication fence | 発行元independent reviewerで限定closure |
| I124-FINAL | independent limited closure待ち | IFR-002 record sync + IFR-003〜005 closure | 全independent finding closure後に利用者がmerge判断 |

## Issue #116 Current Context / PR進捗更新の遅延（2026-09-07）

- 現在のタスク: I116-FINAL（P3保守）。PR #115はsquash merge d86f2da0cfc5d19cac14e90ffbf5c5a85fd08c9a、最終PR CI34042269971成功、artifact9992115923照合済み、remote/local reviewブランチ削除済み。
- branch: fix/issue-116-context-refresh。base: d86f2da0cfc5d19cac14e90ffbf5c5a85fd08c9a。
- 要求根拠: Issue #116。0.1.52-preでPR進捗計算36msに対してCurrent Context全体更新14303ms、続く更新4786ms。
- 方針: 設計・通常/独立レビューはsol high、実装はterra high。100人の利用で月1回以上遭遇する程度の問題だけ対応し、それ未満はheldに記録する。
- TDD: 挙動実装は本フェーズ計画の明示方針に従い、原因を再現する小さなRedを先に観測する。
- 成果: 設計・実装・focused/full検証・通常レビュー・独立レビューとPR提出。Issue #116のmergeは今回未指定。
- 設計補正: 既存immutable cache/runtime副作用の全面延期・rollbackは不要。受理selection/snapshot一致、stale非表示、generationごとの再取得を必須とする。根拠は設計レポート後記。
- Skill/feedback判断: no skill action needed。今回の範囲絞込みは既存のユーザー指定優先・設計維持・held運用で表現できるため新規FP・Skill編集・外部Issue作成は不要。既存別件FPは変更しない。
- 検証経路: local_execution_available。関連focusedとstatic後にreview-target commit、通常レビュー収束後のcandidateで非性能full gateを1回実行し、最終exact-head Linux PR CIを確認する。Windows既存baselineは成功へ丸めない。
- 過去の現在位置とPR #115の保存時点状態は以下に履歴として保持する。

| 単位 | 状態 | 目安 | 対象 | 依存 | 終了条件 |
| --- | --- | --- | --- | --- | --- |
| I116-DESIGN | 完了 | 0.5h単位 | 更新全体の遅延経路を調査し既存設計へ最小改善を反映する | PR #115統合済み | 原因根拠、対応範囲、held、再現/検証方針を確定する |
| I116-IMPL-A | 完了・通常レビューclosed | 0.5h単位 | refresh generation内で同じGit inspection start pathと返却済みcanonical rootの重複を除去する | I116-DESIGN | 回数Red→Green、次generation再検査、未検査descendantを推測しない |
| I116-IMPL-B | 完了・通常レビューclosed | 0.5h単位 | Current Context準備結果を直後のReview Contexts更新へ渡し同じPR取得を重複させない | I116-IMPL-A | identity/generation一致時のみ共有し、cancel/stale/failureと独立refresh、既存publish順序を回帰検証する |
| I116-REVIEW | pass_with_held | S | 通常レビューと必要指摘の解消 | I116-IMPL-B | 頻度基準以上のrequired findingなし |
| I116-NR-001 | High保持・closed at 1ed77fe | 0.5h単位 | Currentから依存Review Contextsまでlocal候補/inspectionを渡しfallbackも統合する | I116-REVIEW | actual extension compositionで総inspection1回、次/独立refreshで各1回、同じreviewer closure |
| I116-FINAL | full gate・独立review待ち | S | 全体検証、独立レビュー、報告attestation、PR・exact-head CI | I116-REVIEW | 独立review合格と最終CI、成果物の証拠を保存する |

## PR #115 レビューと統合（2026-09-06）

- 現在のタスク: PR115-FINAL。以下の過去の現在位置は履歴として保持する。
- Phase: P0 開発基盤保守。source配置とCI VSIX版の変更をレビューする。
- 対象HEAD: be8beb815d2d8d1445aa47c6c9ba8fdefa134fe7。
- 通常レビュー: reports/pr-115-normal-review-20260906.md（通常レビューpass_with_held、NR001/ADM001 closed、reviewed HEAD 2d8956c3c01b8c84fbad9f35a8c45518ead7e30c）。独立レビューと最終CIは未実施。
- 実行方針: 設計・レビューはsol high、実装はterra high。100人の利用で月1回以上遭遇する程度の問題のみ修正し、それ未満はheldとして記録する。
- 開始承認: ユーザーがPR #115レビュー、squash merge、ブランチ削除、続いてIssue #116の設計・実装・通常レビュー・独立レビューを明示した。
- Skill判断: 今回の頻度基準は本作業のスコープ制約として記録する。既存Skillのユーザー指定優先とheld運用で表現できるため、Skill更新・新規FP・外部Issue作成は不要。既存の別件FPは変更しない。
- TDD: レビューのみの工程では対象外。挙動修正が必要になれば計画前提に従いRedを先に記録する。
- commit / push / CI: 追跡更新はcommit_pending / push_pending。既存HEADのCI証拠はレビューで照合し、最終HEADのCIと分離する。

| 単位 | 状態 | 目安 | 変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| PR115-REVIEW | 完了 | 各修正0.5h目安 | source配置・entry・import・CI VSIX版の通常レビューと必要修正 | PR #115実装 | 頻度基準以上の指摘を閉じ、検証証拠を保存する |
| PR115-NR001 | closed | 0.5h以内 | 失敗診断のtested SHAを実checkout HEADと一致させ、event SHA/refと区別する | PR115-REVIEW | Red→Greenのworkflow contractと同じ通常レビュワーのclosure |
| PR115-FINAL | full gate・独立レビュー待ち | S | 独立レビュー、報告attestation、最終CI、squash mergeとブランチ削除 | PR115-REVIEW | 独立レビュー合格、exact-head CI成功、mergeと削除確認 |
| ISSUE116-START | 待機 | 設計後に分割 | PR進捗更新遅延の設計・実装・通常レビュー・独立レビュー | PR115-FINAL | 原因と改善を再現可能な検証で確認し、レビュー済みPRを提出する |

## 現在位置

- 設計根拠: `doc/design/vscode-review-range-tracker-design.md` rev9
- GitHub Issue: #112（PR #113の通常レビュー指摘対応）
- 現在のPhase: P1 ローカル行範囲管理（完了）、P2 編集・Git差分追従（完了）、P3 diff editorとPR進捗（Issue #112保守対応中）、P4 GitHub PR連携（完了）、P5 Global確認済みと理解率（完了）、P6 Gitなし対応と堅牢化（進行中）
- 直近実装タスク: T609 repository解決とmixed encoding耐障害化（Issue #81、PR #82、squash merge `477725632177f5c4fcbca5eb587644fdef06e4df`）
- 現在のタスク: `PR113-IFR-001/002`は通常review closed。candidate `ebe8e91becd1c09c1b49dc14201401b2a20d8abf`のfull gate R2を完了し、同じ独立reviewerの限定closureへ進む
- 次のタスク: 同じ独立reviewerのIFR/CI-delta限定closure、reserved report attestation、exact-head required CI、squash merge
- 実装状態: T405、T406、T506、T603〜T607はmainへ統合済み。T607はPR #80をsquash mergeし、merge commit `3bba5defe32b7da134817492427e09c70c97beaf`で統合済み
- 独立review verdict: T506とT603はいずれも一度限りの全範囲独立review後、同一reviewerのfinding限定closureで`pass_with_held`。T604はPR #73をsquash mergeし、merge `64e47c590960a810a2439bd33f250ecbda9c41bf`、exact-head CI `32367553522` Greenで統合済み。T605は一度限りのindependent reviewでIFR001〜003を確定し、same reviewer closure R2で全件closed、`pass_with_held`
- ブロッカー: なし。`PR113-NR-002`〜`005`のactual composition focused 10/10、compile、build、lintはGreen。最小NR-007はexact-head CIのExtension Host証拠待ち
- Gitブランチ: `fix/pr113-review-followup`（remote PR branch `codex/issue-112-pr-progress-regressions`へpushする）
- Pull Request: #113（Draft、base `main`、開始remote HEAD `4940ab4c45744b344b4369c675753564dbabcff6`、mergeable）

## Issue #112 / PR #113 normal-review follow-up

| 単位 | 状態 | 目安 | 変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| PR113-NR-002 | closed / normal fix verification R2 | 0.5h以内 | await後のcurrent source確認とfire-and-forget rejectionの既存error boundary接続だけでstale decoration publishを防ぐ | なし | actual tree compositionとfocused GreenをSol/high reviewerがCompleteと判定 |
| PR113-NR-003 | closed / normal fix verification R2 | 0.5h以内 | durable mutation成功時の`applied`を維持し、各derived projectionを個別attempt・報告する | なし | actual runtime command compositionとfocused GreenをSol/high reviewerがCompleteと判定 |
| PR113-NR-004 | closed / normal fix verification R2 | 0.5h以内 | actual VS Code wrapperのtarget分岐にもcurrent-node/current-snapshot membership検証を適用する | なし | actual provider/runtime compositionのRed→Greenとhost未呼出しをSol/high reviewerがCompleteと判定 |
| PR113-NR-005 | closed / normal fix verification R2 | 0.5h以内 | routing、command、pair validation、side/session resolutionのURI identityをcanonical表現へ統一する | なし | VS Code互換Uri adapterの代表回帰とproduction pathをSol/high reviewerがCompleteと判定 |
| PR113-NR-007-MIN | 実装済み・CI確認待ち | 0.5h以内 | actual Extension Hostでprovider経由の`.ts` documentのlanguage判定を確認する最小testを追加する | PR113-NR-005 | testはcompile済み。`document.languageId === "typescript"`をexact-head CIのExtension Host testで確認する |

- 後続scope: `PR113-NR-001`、`006`、`008`、`009`、`010`。PR #113の製品実装へ混在させない
- 設計判断: 既存のcurrent identity、durable mutation、working-tree membership契約を満たす不具合修正であり、新規・破壊的契約変更はないため設計書と`Design/BreakingChanges.md`は変更しない
- governing TDD source: `tasks/phases-status.md`の計画前提「挙動実装では失敗するテストを先に追加」と更新済み通常レビュー報告の回帰5ケース
- 全体終了条件: Red/Green、focused/broader local validation、Sol/high通常レビュー、full local equivalence gate、独立final review、report attestation、新candidate exact-head required pull_request CI、squash merge
- 通常review verdict: `pass_with_held`、reviewed HEAD `7c88cd43f938b5afbe9bca6b1b44d749e0031ea1`。heldは最小NR-007のactual Host実行、full gate、exact-head CI、既知Windows別scope failures、後続finding
- end-of-Issue Skill-gap判断: `no skill action needed`。既存review completeness gateが迂回を検出しており、Skillの不足や新しい再利用可能規則は確認されなかった
- feedback分類: 新規feedback pointなし。早期リリースscopeとworktree削除はIssue #112固有の実行条件として扱う

| 単位 | 状態 | 目安 | 変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| PR113-IFR-001 | closed / normal fix verification | 0.5h以内 | source切替で旧refresh全体を終了し、非owned editorのstale clearを防ぐ | PR113-NR-002 | 2 editorのRed→Green、production path、actual fixture、focused evidenceを同じSol/high通常reviewerがCompleteと判定 |
| PR113-IFR-002 | closed / normal fix verification | 0.5h以内 | legacy/current URIのwire formを保持してdescriptor identityを検証し、legacy pairとsessionを受理する | PR113-NR-005 | legacy pair/session Red→Greenとdescriptor一致を同じSol/high通常reviewerがCompleteと判定 |

- full local gate: candidate `9ff4b54e664cfd92fca07f76453ed691b073d5b0`のstatic 5項目Green、default `npm test` fail証拠はIFR content deltaでinvalidated。新candidateで1回再実行する
- full local gate R2: candidate `ebe8e91becd1c09c1b49dc14201401b2a20d8abf`でstatic 5項目Green、IFR fixture Green。default `npm test`はR1と同じWindows別scope failuresでfailし、後続stageは未実行。passへ変換せずheldとする

## Issue #92 / PR #94 CI repair and independent review

| 単位 | 状態 | 目安 | 変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| PR94-CI-001 | 完了 | 0.5h以内 | temporary worker・payload・probe・workflow・path-only reportを除去し、整形済みmanifest、4 command predicate、Issue #92 focused test wiringを復元する | なし | temporary 51 pathを除去、manifest 191行、4 predicate・3 test registration、diff-check Green。CI workflow/performance非配線を維持 |
| PR94-CI-002 | 完了 | 0.5h単位 | original-side selection plan、projection、command-service/runtimeのatomic transaction結線をTDDで実体化する | PR94-CI-001 | compile Green、projection/T405/T305 focused 14/14、typed composite transaction、stale/non-PR/別tab拒否、lint/diff-check Green |
| PR94-CI-003 | 完了 | 0.5h単位 | Context・Global・Originalのfull immutable revision snapshot、layer別hit/miss、`A -> B -> C -> A`復元をTDDで実体化する | PR94-CI-002 | core snapshot、PR full/mixed restore、PR/local Git write-throughを実装。直近focused 28/28、snapshot/store 13/13、T405/snapshot 15/15 Green |
| PR94-CI-004 | 完了 | 0.5h単位 | non-performance full local gate、修復commit・push、exact-head required pull_request CIの失敗を順次修正する | PR94-CI-001〜003 | run 33438752543 Green。artifact 9775656596にVSIX/source ZIP、performance CI追加なし |
| PR94-CI-005 | 完了 | 0.5h以内 | Issue #106のatomic redesignを実装せず、PR94 immutable snapshotを整合したsingle-context境界へ限定して既存multi-PR同期を回帰させない | PR94-CI-004、Issue #106 | Sol/high通常レビューでfindingなし。T405 57/57、snapshot 18/18 Green。required CIはPR94-CI-004で確認 |
| ISSUE-106 | 後続Issue登録済み | 0.5h単位で再分解 | 複数PR Contextとowner-wide Global revisionのsemantics、multi-context CAS、partial state/history防止を設計・実装する | PR94-CI-005後 | GitHub Issue #106の完了条件を満たす。PR #94には含めない |
| PR94-NR-001 | 完了 | 0.5h以内 | local Git Context/Global mixed snapshot hit/missをlayer別restore/mapし、single CAS/historyを維持する | PR94-CI-003 | R2 fix verificationでHigh closed。compile:test、関連focused 34/34 Green |
| PR94-NR-002 | 完了 | 0.5h以内 | PR evidence loaderがunchanged Global-only fileを含むcandidate全pathのauthoritative target証拠を供給し、bounds検証を維持する | PR94-CI-003 | R2 fix verificationでHigh closed。actual loader→mapper compositionとfail-closedを確認 |
| PR94-NR-003 | 完了 | 0.5h以内 | ReviewStateTransactionのmodified/original operation discriminated unionを型安全にする | PR94-CI-002 | normal fix verification R2でclosed。negative contract、compile、focused Green |
| PR94-NR-004 | 完了 | 0.5h以内 | Issue #92 context-menu testをrequired test:unitへ配線しCI contractで固定する | PR94-CI-001 | normal fix verification R2でclosed。required test:unit wiring、CI contract Green |
| PR94-IFR-001 | closed / High | 0.5h以内 | PR command targetへauthoritative contentHashを保持し、Context/Global一致をfail closedで検証してsnapshotへwrite-throughする | PR94-CI-005 | normal fix verification R2で全matrix Complete、compile、focused 55/55 Green |
| PR94-IFR-002 | closed / High | 0.5h以内 | same-HEAD/base-onlyで過去original pairを保持し、新pairを未確認から開始する | PR94-IFR-001 | normal fix verificationで全matrix Complete |
| PR94-IFR-003 | closed / Medium | 0.5h以内 | invalid snapshotのauthoritative fail-closed契約を両design・production・actual local-Git fixtureで統一する | PR94-IFR-002 | normal fix verification R2で全matrix Complete、compile、focused 55/55 Green |
| PR94-IFR-004 | closed / Low | 0.5h以内 | NR003/004 closureとdesign rev9をtrackingへ同期する | 独立review `afa7ccf...` | normal fix verificationで全matrix Complete |

## Issue #90 / PR #91 normal-review follow-up

| 単位 | 状態 | 目安 | 変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| NR90-001 | closed / normal fix verification R4 | 0.5h（runtime evidence約6分） | Global triggerのreason/targetをactual production operationへ渡し、start detailを同一operation IDでOutputへpublishする | なし | manual/config/folder/toggle production routeのruntime単体1/1 Green。実機はCI生成VSIXでユーザー確認する |
| NR90-002 | closed / normal fix verification R4 | 0.5h（runtime evidence約9分） | privacy設定と独立してcancellationを非error terminalにし、Global stale dispositionをfeedback境界まで保持する | NR90-001 | runtime単体でOFF/ON user error 0、旧`CANCEL`、最新`OK`、旧publish 0、最新publish 1を確認 |
| NR90-003 | closed / normal fix verification R4 | 0.5h（R5実績約12分） | effective input identityによるrunning single-flight/coalescingを実装する | NR90-002 | 同一normal reviewerがA→B pending→Aのproduction/runtime/focused matrixをcompleteとして確認 |
| NR90-004 | closed / normal fix verification R4 | 0.5h（runtime evidence約9分） | detail更新時にbusy statusを再publishし、tooltipへreasonを含める | NR90-001 | real `VscodeOperationFeedbackHost`とPR runtimeの単体試験でpending read中のreason/phase/targetとstatus再publishを確認 |
| NR90-005 | closed / normal fix verification | 0.5h（実績30分以内） | PR Progress原因調査reportへ必須5観点、code path、観測証拠、影響範囲、修正候補を補う | NR90-001〜004 | 同一normal reviewerがrequired actionとreport証拠をcompleteとして確認済み |
| NR90-006 | closed / normal fix verification | 0.5h（実績30分以内） | Issue #90 / PR #91のscope、finding、validation、review stateをtrackingへ同期する | なし | 同一normal reviewerが両tracking fileをcompleteとして確認済み |
| USR90-001 | satisfied / normal fix verification R4 | 0.5h（実績約6分） | 既存CIゲート成功後にVSIXと追跡済みsource ZIPをartifactとして作成・uploadする | NR90-001〜004 | required `pull_request` success時のみSHA付きVSIXと`git archive HEAD` ZIPを生成するworkflow契約14/14 Green、local VSIX生成成功。performance項目なし |
| USR90-002 | independent限定closure `pass_with_held` | 0.5h単位 | private repositoryの明示PR再検出でinteractive VS Code GitHub sessionを取得し、PR候補表示と切替を成立させる | T401、T405、CI90-002 | 専用最小runtime fixture 3/3でprivate authenticated Red→Green、public anonymous回帰、PR #77→#78切替を確認。required `test:unit`配線、build・contracts・architecture正負・lint・diff-check Green。technical commit `1510c81...`、NR-001 Low closed、同一independent reviewerのbounded range `37cce238...eb0f870`で新規findingなし |
| USR90-002-R2A | normal review closed / independent IFR-001 tracking fix中 | 0.5h以内（実績約25分） | user-explicit Current Context選択の候補列挙前にinteractive GitHub session取得とPR検出を1回行う | USR90-002 | runtime Red 3件→focused 25/25 Green。normal reviewerがpublic compositionを含むmatrixをcompleteとして確認済み |
| USR90-002-R2B | normal review closed / independent IFR-001 tracking fix中 | 0.5h以内（実績30分以内） | tokenありprivate `404/api`時だけaccount preferenceをclearして再選択し、同一operationで1回retryする | USR90-002-R2A | reselect 1・search 2・PR候補成功、取消・retry失敗・anonymous・backgroundのloopなし。normal reviewerがT407 11/11を再実行済み |
| USR90-002-R2-IFR-001 | Low / normal verification closed・independent closure待ち | 0.5h以内 | remote/CI identity、R2A/B review state、exact-head CI/artifactとHost/manual VSIXのheld scopeを同期する | USR90-002-R2A/B | 同じnormal reviewerが4-file accuracy deltaを限定確認。required action/evidence Complete、新規findingなし、verdict `pass_with_held` |
| CI90-003 | normal review closed / independent CI-delta closure待ち | 0.5h以内（実績約10分） | R405-1構造契約を`redetectPullRequest`内の直接update要求から、shared `detectPullRequest`のupdateとredetect委譲の組合せへ更新する | USR90-002-R2 | technical findingなし、test weakeningなし、named R405-1 1/1 Green。normal verdict `pass_with_held` |
| CI90-003-NR-001 | Low / closed | 0.5h以内 | current remote HEAD、failed CI、local reviewed HEADとexact-head CI/artifact未取得を同期する | CI90-003 | 同じSol/high reviewerがrequired action/evidence Complete、新規findingなし、verdict `pass_with_held`を確認 |
| USR90-002-R2-NR-001 | High / closed | 0.5h以内 | superseded explicit PR detectionがReview StateまたはPR/branch preferenceを永続化しないようabort/generation fenceを追加する | USR90-002-R2A | 同じSol/high reviewerがCANCEL/OperationCancelledError、failed/reveal 0、old mutation 0、latest candidate 1とT407 11/11を確認しclosed |
| USR90-002-R2-NR-002A | Medium / closed | 0.5h以内（実績約22分） | T305が実際に使うCurrent Context登録をnarrow production factoryへ抽出し、public commandからT405 refへ到達させる | USR90-002-R2-NR-001 | 同じSol/high reviewerがactivateとtestのfactory一致、public command→real T405 auth/search→Current Context Quick Pickを確認しclosed |
| USR90-002-R2-NR-002B | Medium / closed | 0.5h以内 | NR-002A fixtureへsame-HEAD/background、wrong-account 404、cancel/supersession matrixを追加する | USR90-002-R2-NR-002A | 同じSol/high reviewerがmatrix全セルComplete、T407 11/11 Greenを再実行しclosed |

- governing TDD source: Issue #90「開発・検証」。各behaviorはfocused testのRedを観測してからproductionを変更する
- design disposition: Issue #90診断契約は`doc/design/operation-diagnostics-and-refresh-scheduling.md`、USR90-002認証境界は`doc/design/vscode-review-range-tracker-design.md`を既存契約の修正先とし、`Design/BreakingChanges.md`対象の破壊的変更はない
- 非目標: PR Progress性能アルゴリズム変更、timeout導入、performance suiteのCI追加、GitHub CLI credential依存、background login prompt、YsupWF変更、無関係なT610/T608変更、merge
- USR90-002 implementation report: `reports/issue-90-pr91-private-context-followup-20260829.md`
- USR90-002 normal review: `reports/issue-90-pr91-private-context-normal-review-20260829.md`。technical findingなし、`USR90-002-NR-001 Low`はtrackingの実環境確認claimにdurable identity/evidenceが不足して`fail`。redacted evidence追記済みでfix verification待ち
- USR90-002 normal fix verification: `reports/issue-90-pr91-private-context-normal-fix-verification-20260829.md`。`USR90-002-NR-001 Low` closed、新規findingなし、verdict `pass_with_held`。実VS Code authentication UI/sessionはユーザー実機判断としてheld
- review scope rule: baseline `37cce238...`以前のPR #91差分は再reviewしない。technical `1510c81...`、後続evidence/review commits、USR90-002 CI deltaだけを同一independent reviewerが限定closureする
- USR90-002 independent closure: `reports/issue-90-pr91-independent-final-review-20260826.md`へ既存historyを保持して追記。reviewed implementation HEAD `eb0f87011172983e129984a2ba65b471e1ff9592`、新規/open findingなし、verdict `pass_with_held`
- held: local R2 reviewed HEAD `e996337...`のexact-head CIとartifactは未pushのため未取得。current remote `8cadc843...`のCI/artifactはユーザー実機failureでR2 acceptanceへ転用しない。actual VS Code auth UI/account picker/private targetとユーザーmanual new VSIX判断を保持する
- USR90-002 exact-head publication: attestation `8cadc8431a59358a88902f87d582b373a5b547f6`、pull-request CI `33243908064` Green、artifact `9712292675`生成済み。しかし2026-08-29のユーザー実機logで`GITHUB_PR_DETECTION_UNAVAILABLE reason=api`後にPR context `0/0`を確認したため、technical acceptanceを再openする
- USR90-002-R2 report: `reports/issue-90-pr91-private-context-actual-host-followup-20260829.md`
- USR90-002-R2 normal review report: `reports/issue-90-pr91-private-context-actual-host-normal-review-20260829.md`
- USR90-002-R2 normal fix verification report: `reports/issue-90-pr91-private-context-actual-host-normal-fix-verification-20260829.md`
- USR90-002-R2 independent finding normal verification: `reports/issue-90-pr91-private-context-actual-host-independent-finding-normal-verification-20260829.md`
- CI90-003 implementation report: `reports/issue-90-pr91-exact-head-t405-contract-followup-20260829.md`
- CI90-003 normal verification report: `reports/issue-90-pr91-exact-head-t405-contract-normal-verification-20260829.md`
- CI90-003 normal fix verification report: `reports/issue-90-pr91-exact-head-t405-contract-normal-fix-verification-20260829.md`
- pre-freeze state: technical reviewed head `e996337...`、tracking/report fix parent `40d753d...`、最終normal verification report commitは`commit_pending`。push/CI waitは別工程
- end-of-Issue Skill-gap decision: task sizing/process instructionは既存`FP-20260826-001`と同一であり、今回のR2では適用済み。新規FP、Skill変更、外部Issueは不要。private PR初回連携は製品固有設計としてdesign/reportに保持する
- normal review report: `reports/issue-90-pr91-normal-review-20260826.md`
- implementation follow-up report: `reports/issue-90-pr91-normal-review-followup-20260826.md`
- normal fix verification report: `reports/issue-90-pr91-normal-fix-verification-20260826.md`（NR90-001〜004 open、NR90-005/006 closed、verdict `fail`）
- user validation policy: 2026-08-26ユーザー指示によりruntime単体試験を受け入れ、actual UIはCI成功後のVSIXでユーザーが判断する。CI結果待ちは不要
- R2/R3/R4 reports: `reports/issue-90-pr91-normal-review-followup-r2-20260826.md`、`reports/issue-90-pr91-user-validation-followup-20260826.md`、`reports/issue-90-pr91-runtime-unit-followup-r4-20260826.md`
- normal fix verification R3: `reports/issue-90-pr91-normal-fix-verification-r3-20260826.md`（NR90-003のみopen、他finding closed、USR90-001 satisfied、verdict `fail`）
- R5 implementation report: `reports/issue-90-pr91-normal-review-followup-r5-20260826.md`
- normal fix verification R4: `reports/issue-90-pr91-normal-fix-verification-r4-20260826.md`（全NR90 findings closed、USR90-001 satisfied、verdict `pass_with_held`）
- end-of-Issue Skill decision: product/workflow固有の変更であり、新規Skill actionは不要。ユーザー承認のruntime evidenceとmanual VSIX判断はtracking/reportへ固定済み
- full local gate: `reports/issue-90-pr91-full-local-equivalence-gate-20260826.md`。candidate `5bb32c6889eebb6eb759ea4b5046e47dfaf13d4a`でbuild/contracts/architecture正負Green、default `npm test`はPR差分外のWindows path/signal/owned-host fixture failure。再実行・修正なし、performance未実行

## Issue #90 / PR #91 independent-review follow-up

| 単位 | 状態 | 目安 | 変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| PR91-IFR-001 | closed / independent closure `pass_with_held` | 0.5h（production fix約21分、evidence約12分） | diagnostic detailとactual effective-input generation identityを分離し、同一path/targetなしの連続mutationを新generationとして扱う | なし | 同一independent reviewerがrequired action / production / runtime fixture / focused evidenceを全cell completeとして確認 |
| PR91-IFR-002 | closed / independent closure `pass_with_held` | 0.5h（実績約12分） | runtime routing suiteをrequired `test:unit` / pull-request CI gateへ配線する | IFR-001 | 同一independent reviewerがtest:unit entry、required Unit gate→artifact順、contract evidenceをcompleteとして確認 |

- initial independent reviewed HEAD: `ca21dae869b7877af0a4a15a69844d1dfc248bee`
- independent verdict: initial `fail`（High 1、Medium 1）から同一reviewer限定closureで`pass_with_held`。open findingなし
- independent report: `reports/issue-90-pr91-independent-final-review-20260826.md`（initial reviewとbounded closureを同一reportへ保持し、report-only attestation待ち）
- closure条件: required action / production path / user-approved runtime fixture / focused evidenceの全セルcomplete、normal fix verification、同じindependent reviewerのfinding/CI-delta限定closure
- 非目標: performance CI、Extension Host自動試験、timeout、無関係なT610/T608、merge
- independent follow-up implementation report: `reports/issue-90-pr91-independent-review-followup-20260826.md`
- validation: IFR-001 Red→Green、runtime 5/5、Issue90 8/8、IFR-002 contract 1/1、build、contracts、architecture正負、lint、diff-check Green。default full testは既知Windows heldのため再実行なし
- independent follow-up normal verification: `reports/issue-90-pr91-independent-followup-normal-verification-20260826.md`（IFR-001 fixture partial、IFR-002 closed、verdict `fail`）
- IFR-001 R7 evidence report: `reports/issue-90-pr91-independent-review-followup-r2-20260826.md`
- independent follow-up normal verification R2: `reports/issue-90-pr91-independent-followup-normal-verification-r2-20260826.md`（IFR-001/002 closed、verdict `pass_with_held`）
- full gate evidence: `5bb32c6...`の初回full local gateは後続source deltaでinvalidated。新candidateでR2を1回だけ実行する
- full local gate R2: `reports/issue-90-pr91-full-local-equivalence-gate-r2-20260826.md`。candidate `df299882905b10f125110a8af745f44f804e13e2`でstatic Green、default `npm test`はR1同一のWindows path/signal/owned-host fixture failure。runtime suite/test wiring実行を確認、再実行なし、performanceなし
- local validation: Issue #90 focused 8/8、T305 61/61、T505 24/24、build、contracts、architecture正負、lint、diff-checkはGreen。Markdown lintはrepository wiring不在でunsupported
- independent closure: reviewed implementation HEAD `89764551e835420bc88b193baf55de64f58c805a`、technical source/test identity `e34ed6b07dc88e48b5b9aeaeffd9b703ae7083b5`。runtime 6/6とrequired CI wiring contract 1/1 Green、IFR-001/002 closed、verdict `pass_with_held`
- exact-head CI follow-up: `CI90-001` closed / normal review `pass_with_held`。attestation HEAD `48a719b3237ed01d36a859599cc0a38152734aca` のpull-request CI `32975345620` はT606旧assertion 2件でfail。Terra/highがRed 11/13→Green 13/13、Issue #90 runtime 6/6・focused 8/8、build/lint/diff-check Greenを確認。Sol/highがCANCEL/ERROR/OK内訳、terminal総数、旧publish抑止を厳密化しtest weakeningなしと確認。T606全体は対象2件Green、Windows symlink EPERM 1件のみheld。production/performance変更なし
- CI90-001 normal verification report: `reports/issue-90-pr91-exact-head-ci-normal-verification-20260826.md`
- full local gate R3: `reports/issue-90-pr91-full-local-equivalence-gate-r3-20260826.md`。candidate `0da5becfa06692c2ffbd7da74d1d85a3124cea43`でbuild/contracts/architecture正負/lint Green、default `npm test`はCI90-001対象2件の再発なし。node Git signal期待差とowned Host timeout文言の既知Windows process差2件でheld、再実行なし。performanceなし
- CI90-001 independent closure: reviewed implementation HEAD `8c3d65120b43c052ba26a518274210b7d3cfad91`、CI follow-up test identity `c6e79a15ec16422f35bcbfa0822fac6139e78a76`。同一reviewerがfocused 13/13 Greenを再確認し、test weakeningなし、production/workflow/performance deltaなし、open findingなし、verdict `pass_with_held`
- exact-head T610 follow-up: `CI90-002` closed / normal review `pass_with_held`。`test/unit/t610-folder-understanding.test.ts`が旧initial refreshのtyped `OperationCancelledError`を明示し、production/workflowのnet deltaなし。Terra/high local verificationはT610 72/72、Issue #90 runtime 6/6、diagnostics/cancellation 8/8、build/lint/diff-check Green。Sol/highがtest weakeningなし、running row・stop 1回・latest stopped row・stale cancellation保持を確認。current pull-request CI `33030941296` Green、artifact `review-range-user-validation-aa24445f33713c79356ea9c9ae080648a86e3b10`生成済み。performanceなし
- CI90-002 local verification report: `reports/issue-90-pr91-t610-user-fix-local-verification-20260827.md`
- post-attestation status: `8cadc8431a59358a88902f87d582b373a5b547f6` attestationはUSR90-002-R2実機failureでinvalidated。R2 technical/normal closureは`e996337...`まで完了し、independent `USR90-002-R2-IFR-001` tracking/report精度Lowを修正中
- CI90-002 normal review report: `reports/issue-90-pr91-t610-user-fix-normal-review-20260827.md`
- CI90-002 independent closure: reviewed implementation HEAD `e6221b9cb2dff13763d5404dcdd3cd8458bd1df8`、technical user-fix identity `1ea25a5b5159f36ad4ae978ce3095d3fa7c5064b` / `472a8c14d7ce69f111ee971a5558ab3be639f2c4`。同一reviewerがT610 72/72を再実行し、required action / production path / actual provider composition / focused evidenceをcomplete、open findingなし、verdict `pass_with_held`。heldはユーザーmanual VSIX判断のみ
- 全体終了条件: NR90-001〜006のRed/Green、focused/broader local validation、同一normal reviewerのfix verification、full local gate、独立final review、attestation、PR #91 evidence同期。CI待機と性能CI追加はユーザー指示により行わない

## Issue #84 / PR #85 independent-review follow-up

| 単位 | 状態 | 目安 | 変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| PR85-IFR-001 | closed / independent closure `pass_with_held` | 0.5h（実績約4分） | Review Contexts失敗結果をCurrent Context側へ伝播し、不確実なsnapshotからPR Progressを起動しない | なし | actual production compositionの失敗経路をRed→Green化し、Review Contexts失敗時のPR Progress回数0を確認。independent closureでclosed |
| PR85-IFR-002 | closed / independent closure `pass_with_held` | 0.5h（実績約2分） | 同一immutable snapshotのregistration更新で進行中generationと受理済みTreeを失効させない | IFR-001 | 同値再登録中のselected PR計算がcancelされず、既存Tree `2`を保持するactual composition testがGreen。independent closureでclosed |
| PR85-IFR-003 | closed / independent closure `pass_with_held` | 0.5h（実績約2分） | 同一keyの3件以上のrefreshを共有promiseまたは厳密直列化し、後発同士のcancelを防ぐ | IFR-002 | 3重refresh全成功と失敗後retryをRed→Green化済み。independent closureでclosed |
| PR85-IFR-004 | closed / independent closure `pass_with_held` | 0.5h（R1約6分、R2約2分） | PR-context completion counter authorityをsourceへ一本化し、hidden contextを含む進捗後退と二重報告を除く | IFR-003 | hidden contextを含むactual productionで`0,1,2,3,2`をRed、source最終`3/3`と単調非減少をGreen確認。independent closureでclosed |

- 非目標: PR切替logic、性能CI、timeout導入、無関係なT610/T608変更、PR #87 fixture変更
- 全体終了条件: focused Red/Green、broader local validation、normal fix verification、同一independent reviewerによるIFR-001〜004/CI-delta限定closureは完了。full local gateはstatic pass/default `npm test`の非因果Windows environment-held 4分類を記録済みで、PR85-IFR-005のPR証拠同期とcandidate exact-head CIを残す
- normal R1 report: `reports/issue-84-pr85-independent-review-fix-normal-verification-20260826.md`（IFR-004継続で`fail`）
- normal R2 report: `reports/issue-84-pr85-independent-review-fix-normal-verification-r2-20260826.md`（IFR-001〜004 closed、`pass_with_held`）
- full local gate report: `reports/issue-84-pr85-full-local-equivalence-gate-20260826.md`（static gates pass、default `npm test`はPR85非因果のWindows environment-held 4分類、再実行なし）
- independent closure report: `reports/issue-84-pr85-independent-finding-closure-20260826.md`（IFR-001〜004 closed、`pass_with_held`。PR85-IFR-005の外部PR本文同期、exact-head CI、Extension Hostはheld）
- T609 completion: PR #82をexact-head CI `32565706538` Green後にsquash mergeし、merge `477725632177f5c4fcbca5eb587644fdef06e4df`でmainへ統合済み。
- T610 design: `reviewRange.globalUnderstanding.autoStartDescendants`は既定false。file openは所属folder直下だけを開始し、explicit startだけがsubtreeへ拡張する。stopped markerをrepository単位で永続化し、parentはincomplete childがある間partialとする。設計reportは `reports/issue-78-t610-design-20260822185714.md`。
- T610 implementation: folder scope controller、signal-aware enumeration、stopped marker store、partial aggregate、Tree start/stop/resume、T305 production composition fixture、`test:t610`/CI wiringを実装した。`test:t610` 31/31、build/contracts/lint/architecture正負/diff-check Green。reportsは `reports/issue-78-t610-implementation-20260822190715.md` と `reports/issue-78-t610-implementation-closure-20260822194055.md`。
- T610 normal review: `reports/issue-78-t610-normal-review-20260822195818.md`。verdict `fail`、High 5 / Medium 4 / Low 1。T610-NR-001〜010は全件未closeで、既存consumer回帰、stopped subtree/restart、recursive aggregate、URI identity、automatic recalc、storage、performance、actual composition、API docsを一括修正する。
- T610 normal follow-up R1/R2: `reports/issue-78-t610-normal-review-followup-20260822202251.md` と `reports/issue-78-t610-normal-review-followup-r2-20260822211529.md`。legacy4 37/37、T610 40/40、T607 81/81、static全Green。actual HostはCurrent Context確立前のopenでscopeが開始せずincompleteのため、fixture lifecycle限定R3を残す。
- T610 Host R3: `reports/issue-78-t610-normal-review-followup-r3-host-20260822213428.md`。Current Context readyまで通過後、actual openのGlobal snapshotが`undefined`で停止。focused 40/40とbuild/lint/diff-checkはGreen。R4でopen lifecycle→source refresh→snapshot publicationを限定診断する。
- T610 Host R4: `reports/issue-78-t610-normal-review-followup-r4-host-20260822214714.md`。Context保持、open受理、`observeFileOpen`完了を確認し、source refreshがerrorなし`undefined`となるcontroller前owner/scope-root解決へ限定した。R5でWindows workspace URI identity一致を修正する。
- T610 Host R5: `reports/issue-78-t610-normal-review-followup-r5-host-20260822220339.md`。Windows workspace root URI解決を修正し、Host initial/restart functional phaseは全成功。fixture cleanupのみ10秒timeoutのため、R6でowned lifecycle cleanupを限定修正する。
- T610 Host R6: `reports/issue-78-t610-normal-review-followup-r6-cleanup-20260822221743.md`。exact Host一回でinitial/restart/cleanup全phase成功。T610 41/41、build/lint/diff-check Green。同じ通常reviewerのT610-NR-001〜010限定closureへ進む。
- T610 normal closure R1: `reports/issue-78-t610-normal-review-closure-20260822223637.md`。NR-001/002/003/009はclosed。NR-004/005/006/007/008/010はopenのため、partial UI、real command/menu、startup/watcher、storage diagnostics、global budget、JSDoc contractを修正する。
- T610 open findings R7: `reports/issue-78-t610-normal-review-followup-r7-20260822225009.md`。T610 47/47、T607 81/81、static全Green。actual Host initialが300秒timeoutのため、R8でpublic command/real watcher lifecycleの停止phaseを限定する。
- T610 Host R8: `reports/issue-78-t610-normal-review-followup-r8-host-20260822232116.md`。exact Host一回でinitial/restart/cleanup全成功。T610 48/48、build/lint/diff-check Green。open 6 findingsを同じreviewerが再closureする。
- T610 normal closure R2: `reports/issue-78-t610-normal-review-closure-r2-20260822234112.md`。open 6件はHost UI、state-specific command/menu、startup/owner watcher、actual Output failure、indexed aggregate/cancel-stale、symbol-specific JSDocが未完。R9で6件を限定修正する。
- T610 R9/R10: R9はworker応答不能で中断し、`reports/issue-78-t610-normal-review-followup-r9-20260822235001.md`へpartial diffを記録。R10 `reports/issue-78-t610-normal-review-followup-r10-20260823002028.md`でT610 51/51、T607 81/81、T604 24/24 Green。残るactual composition 4セルをR11へ引き継ぐ。
- T610 R11: `reports/issue-78-t610-normal-review-followup-r11-20260823004521.md`。actual provider node、two-root、failure composition、257-file cancelをlocal Green化。one-shot Host initialが300秒timeout、cleanup成功のため、R12で追加subphaseを限定する。
- T610 R12: `reports/issue-78-t610-normal-review-followup-r12-host-20260823011851.md`。Host initial 915.1秒timeout、最初のsuite marker前でsubphase unavailable、cleanup成功。activation内startup Global refresh awaitをR13でqueue/drainへ分離する。
- T610 R13/R14: startup Global workをnon-blocking queueへ移し、Current Context startup後へ整列した。local focused/staticはGreenだが、one-shot Hostは最初のsuite marker前でtimeoutしたため、追加のHost反復を停止する。
- 性能検証policy: `test:t607`はdeveloper-localの手動検証専用とし、通常unit suiteとCIから除外する。CIはT607を実行せず、local-only wiringだけを軽量な静的契約で確認する。
- CI follow-up: HEAD `400957a`のpull_request/push CIはT506 restart phaseで、T610のfile-open lifecycle完了前にGlobal snapshotを読んで失敗した。T506 fixtureを既存Test drainへ同期し、軽量回帰1/1を確認した。Hostと性能suiteは再実行しない。
- T610 normal closure R3: `reports/issue-78-t610-normal-review-closure-r3-20260823180716.md`。NR004/005/006/007/008/010はblocking継続、重複`editor/context`で既存commandを上書きするHigh NR011を追加。closed NR001/002/003は維持し、NR009とT506 CI deltaはconfirmation-required。
- T610 normal closure R6: `reports/issue-78-t610-normal-review-closure-r6-20260823225128.md`。NR001〜011は全件closed、新規finding・unknown・unexploredは0。current-head focused T610 Hostはinitial/restart/cleanup全成功、exact-head pull_request CI `32643852094`はT506/T610/VS Code Hostを含めGreen。通常review最終verdictは`pass_with_held`で、Markdown lint wiring unsupportedだけを非blocking heldとする。
- T605 R2 follow-up: `reports/issue-74-t605-normal-review-followup-r2-20260820215110.md`。R001のtyped snapshot-aware commit/receiver保持とR006のconcrete focused compositionを記録
- T605 independent R2 follow-up: `reports/issue-74-t605-independent-review-followup-r2-20260820223327.md`。IFR001〜003のRed/Greenとlocal validationを記録
- PR #68 R2実装: `reports/issue-66-pr68-review-followup-r2-20260820081608.md`。`origin/main`（PR #69）統合とPR68-R002/R003のRed/Green/local validationを記録
- PR #68 R2通常closure: `reports/issue-66-pr68-finding-closure-r2-20260820082607.md`。PR68-R002/R003はclosed、normal verdictは`pass_with_held`
- PR #68独立review: `reports/issue-66-pr68-independent-final-review-20260820082950.md`。IFR001 High、IFR002 Medium、IFR003 Lowで`fail`
- PR #68独立finding対応: `reports/issue-66-pr68-independent-review-followup-20260820083815.md` と `handoffs/issue-66-pr68-independent-review-followup-20260820083815.yaml`。IFR001〜003の実装・tracking/handoff同期・外部metadata更新factsを記録
- PR #68 IFR001 R2対応: `reports/issue-66-pr68-independent-review-followup-r2-20260820085010.md`。copied original source reuseを許可しつつcase-fold current identity collisionをfail-closedに維持する
- PR #69 independent final review: `reports/issue-67-pr69-independent-final-review-20260820074231.md` は High finding 2件で`fail`
- PR #69 finding follow-up: `reports/issue-67-pr69-independent-review-followup-20260820075225.md`。immutable present-side open、公開host/selection contract、Breaking Changes、回帰testを同一batchで更新し、通常review・fix verification待ち
- T404実装レポート: `reports/issue-1-t404-implementation-20260806185200.md`
- T404 implementation handoff: `reports/issue-1-t404-handoff-20260806185200.yaml`
- T404初回通常レビューレポート: `reports/issue-1-t404-review-20260806191327.md`
- T404 review handoff: `reports/issue-1-t404-review-handoff-20260806191327.yaml`
- T404通常review指摘対応レポート: `reports/issue-1-t404-review-followup-20260806194000.md`
- T404初回finding fix verificationレポート: `reports/issue-1-t404-fix-verification-20260806194858.md`
- T404 fix verification handoff: `reports/issue-1-t404-fix-verification-handoff-20260806194858.yaml`
- T404通常review指摘対応R2レポート: `reports/issue-1-t404-review-followup-r2-20260806204500.md`
- T404通常review指摘対応R2 handoff: `reports/issue-1-t404-review-followup-r2-handoff-20260806204500.yaml`
- T404 fix verification R2レポート: `reports/issue-1-t404-fix-verification-r2-20260807052300.md`
- T404 fix verification R2 handoff: `reports/issue-1-t404-fix-verification-r2-handoff-20260807052300.yaml`
- T404通常review指摘対応R3レポート: `reports/issue-1-t404-review-followup-r3-20260807054902.md`
- T404通常review指摘対応R3 handoff: `reports/issue-1-t404-review-followup-r3-handoff-20260807054902.yaml`
- T404 fix verification R3レポート: `reports/issue-1-t404-fix-verification-r3-20260807062200.md`
- T404 fix verification R3 handoff: `reports/issue-1-t404-fix-verification-r3-handoff-20260807062200.yaml`
- T404 fix verification R4レポート: `reports/issue-1-t404-fix-verification-r4-20260808124303.md`
- T404独立最終reviewレポート（予約済み）: `reports/issue-1-t404-independent-final-review-20260808124303.md`
- T404 merge commit: `b71db2f0f5230903c8fb5d4d92d4b8fcc7b5447b`
- T602実装レポート: `reports/issue-1-t602-implementation-20260806195000.md`
- T602通常reviewレポート: `reports/issue-1-t602-review-20260806203300.md`
- T602 fix verification R3レポート: `reports/issue-1-t602-fix-verification-r3-20260808130824.md`
- T602独立最終reviewレポート（予約済み）: `reports/issue-1-t602-independent-final-review-20260808130824.md`
- T602 merge commit: `3ec96646442e8b05c39eb8c68b15918b0a038536`
- T505通常review finding closureレポート: `reports/issue-1-t505-fix-verification-r2-20260808135616.md`
- T505独立最終reviewレポート（予約済み）: `reports/issue-1-t505-independent-final-review-20260808135616.md`
- T505 merge commit: `c4788314cec0dc1d05c86451caa33ba3f9554cb0`
- T405独立reviewレポート: `reports/issue-1-t405-independent-final-review-20260817080505.md`
- T405独立review finding対応レポート: `reports/issue-1-t405-independent-review-followup-20260817081448.md`
- T405独立review finding対応R2レポート: `reports/issue-1-t405-independent-review-followup-r2-20260817083317.md`
- T506独立reviewレポート: `reports/issue-1-t506-independent-final-review-20260817085641.md`
- T506独立review finding closureレポート: `reports/issue-1-t506-independent-finding-closure-20260817091926.md`
- T506 merge commit: `8dd8aacbce3c0afb7a2d15091f970e96ec141561`
- T603独立reviewレポート: `reports/issue-1-t603-independent-final-review-20260817093112.md`
- T603独立review finding closure R3レポート: `reports/issue-1-t603-independent-finding-closure-r3-20260817100415.md`
- T604通常review finding closure R3レポート: `reports/issue-72-t604-normal-finding-closure-r3-20260820195213.md`
- T604 independent finding follow-up report: `reports/issue-72-t604-independent-review-followup-20260820201341.md`
- T603 merge commit: `8cbdaa55176105cb02dcd071f2fd9bbcb8484706`
- T306実装レポート: `reports/issue-1-t306-implementation-20260806113611.md`
- T306 Extension Host runner follow-upレポート: `reports/issue-1-t306-extension-host-runner-followup-20260806115832.md`
- T306通常レビューレポート: `reports/issue-1-t306-review-20260806120847.md`
- T306通常review指摘対応レポート: `reports/issue-1-t306-review-followup-20260806121906.md`
- T306通常review finding修正確認レポート: `reports/issue-1-t306-fix-verification-20260806131859.md`
- T306通常review指摘対応R2レポート: `reports/issue-1-t306-review-followup-r2-20260806132432.md`
- T306通常review finding修正確認R2レポート: `reports/issue-1-t306-fix-verification-r2-20260806134727.md`
- T306独立最終レビューレポート: `reports/issue-1-t306-independent-final-review-20260806135357.md`
- T403実装レポート: `reports/issue-1-t403-implementation-20260805050632.md`
- T403 handoff: `reports/issue-1-t403-handoff-20260805050632.yaml`
- T403通常レビューレポート: `reports/issue-1-t403-review-20260805061700.md`
- T403 review follow-upレポート: `reports/issue-1-t403-review-followup-20260805063000.md`
- T403 review follow-up handoff: `reports/issue-1-t403-review-followup-handoff-20260805063000.yaml`
- T501独立レビューレポート: `reports/issue-1-t501-independent-final-review-20260802090100.md`
- T501独立レビュー指摘対応レポート: `reports/issue-1-t501-independent-review-followup-20260802134500.md`
- T501独立finding closureレポート: `reports/issue-1-t501-independent-fix-verification-20260802141500.md`
- T501独立レビュー指摘対応R2レポート: `reports/issue-1-t501-independent-review-followup-r2-20260802144500.md`
- T501独立finding closure R2レポート: `reports/issue-1-t501-independent-fix-verification-r2-20260802150000.md`
- T504実装レポート: `reports/issue-1-t504-implementation-20260802211500.md`
- T504通常レビューレポート: `reports/issue-1-t504-review-20260802214103.md`
- T504 review follow-up R2レポート: `reports/issue-1-t504-review-followup-r2-20260802224000.md`
- T504 fix verification R2レポート: `reports/issue-1-t504-fix-verification-r2-20260802224600.md`
- T504独立最終レビューレポート: `reports/issue-1-t504-independent-final-review-20260803062200.md`
- T504独立review follow-upレポート: `reports/issue-1-t504-independent-review-followup-20260803083000.md`
- T402実装レポート: `reports/issue-1-t402-implementation-20260802215000.md`
- T402通常レビューレポート: `reports/issue-1-t402-review-20260802221650.md`
- T402 review follow-upレポート: `reports/issue-1-t402-review-followup-20260802225300.md`
- T402 fix verificationレポート: `reports/issue-1-t402-fix-verification-20260802230000.md`
- T402残存finding follow-upレポート: `reports/issue-1-t402-fix-verification-followup-20260802233000.md`
- T402独立最終レビューレポート: `reports/issue-1-t402-independent-final-review-20260803062300.md`
- T402独立review follow-upレポート: `reports/issue-1-t402-independent-review-followup-20260803091500.md`
- T001実装レポート: `reports/issue-1-t001-implementation-20260723104931.md`
- T001レビューレポート: `reports/issue-1-t001-review-20260723110231.md`
- T002実装レポート: `reports/issue-1-t002-implementation-20260723111412.md`
- T002初回レビューレポート: `reports/issue-1-t002-review-20260723112423.md`
- T002修正レポート: `reports/issue-1-t002-rework-20260723112951.md`
- T002再レビューレポート: `reports/issue-1-t002-rereview-20260723113759.md`
- T002追加修正レポート: `reports/issue-1-t002-rework-2-20260723114207.md`
- T002最終レビューレポート: `reports/issue-1-t002-rereview-2-20260723114440.md`
- T003実装レポート: `reports/issue-1-t003-implementation-20260723114808.md`
- T003初回レビューレポート: `reports/issue-1-t003-review-20260723115746.md`
- T003修正レポート: `reports/issue-1-t003-rework-20260723120313.md`
- T003最終レビューレポート: `reports/issue-1-t003-rereview-20260723120507.md`
- T101実装レポート: `reports/issue-1-t101-implementation-20260723123000.md`
- T101レビューレポート: `reports/issue-1-t101-review-20260723123200.md`
- T101独立再レビューレポート: `reports/issue-1-t101-review-r2-20260723123638.md`
- T101 review follow-upレポート: `reports/issue-1-t101-review-followup-20260723124645.md`
- T101最終再レビューレポート: `reports/issue-1-t101-review-r3-20260723125125.md`
- T102実装レポート: `reports/issue-1-t102-implementation-20260723132500.md`
- T102レビューレポート: `reports/issue-1-t102-review-20260723133000.md`
- T102初回レビューレポート: `reports/issue-1-t102-review-20260723132249.md`
- T102 review follow-upレポート: `reports/issue-1-t102-review-followup-20260723133429.md`
- T102最終再レビューレポート: `reports/issue-1-t102-review-r2-20260723134447.md`
- T103実装レポート: `reports/issue-1-t103-implementation-20260723135000.md`
- T103レビューレポート: `reports/issue-1-t103-review-20260723135500.md`
- T103独立再レビューレポート: `reports/issue-1-t103-review-r2-20260723140033.md`
- T103 review follow-upレポート: `reports/issue-1-t103-review-followup-20260723140931.md`
- T103最終再レビューレポート: `reports/issue-1-t103-review-r3-20260723141902.md`
- T104実装レポート: `reports/issue-1-t104-implementation-20260723142500.md`
- T104レビューレポート: `reports/issue-1-t104-review-20260723143000.md`
- T104独立再レビューレポート: `reports/issue-1-t104-review-r2-20260723144001.md`
- T104 review follow-upレポート: `reports/issue-1-t104-review-followup-20260723144622.md`
- T104再レビューレポート: `reports/issue-1-t104-review-r3-20260723145327.md`
- T104追加review follow-upレポート: `reports/issue-1-t104-review-followup-r2-20260723145703.md`
- T104最終再レビューレポート: `reports/issue-1-t104-review-r4-20260723150344.md`
- T104-2復旧実装レポート: `reports/issue-1-t104-2-implementation-20260724205127.md`
- T104-2初回レビューレポート: `reports/issue-1-t104-2-review-20260724210309.md`
- T104-2最終再レビューレポート: `reports/issue-1-t104-2-review-r2-20260724211200.md`
- T105実装レポート: `reports/issue-1-t105-implementation-20260723155600.md`
- T105レビューレポート: `reports/issue-1-t105-review-20260723155800.md`
- T106実装レポート: `reports/issue-1-t106-implementation-20260723175644.md`
- T106レビューレポート: `reports/issue-1-t106-review-20260723175800.md`
- T107実装レポート: `reports/issue-1-t107-implementation-20260723201924.md`
- T107レビューレポート: `reports/issue-1-t107-review-20260723201924.md`
- T108調査レポート: `reports/issue-1-t108-investigation-20260723225437.md`
- T108実装レポート: `reports/issue-1-t108-implementation-20260723230550.md`
- T108初回レビューレポート: `reports/issue-1-t108-review-20260723231514.md`
- T108 review follow-upレポート: `reports/issue-1-t108-review-followup-20260723232037.md`
- T108最終再レビューレポート: `reports/issue-1-t108-review-r2-20260723232331.md`
- T109調査レポート: `reports/issue-1-t109-investigation-20260724201518.md`
- T109実装レポート: `reports/issue-1-t109-implementation-20260724202210.md`
- T109要件変更follow-upレポート: `reports/issue-1-t109-requirement-followup-20260724203235.md`
- T109レビューレポート: `reports/issue-1-t109-review-20260724202930.md`
- T201実装レポート: `reports/issue-1-t201-implementation-20260723142751.md`
- T201初回レビューレポート: `reports/issue-1-t201-review-20260723142751.md`
- T201独立再レビューレポート: `reports/issue-1-t201-review-r2-20260724193522.md`
- T201 review follow-upレポート: `reports/issue-1-t201-review-followup-20260724194226.md`
- T201最終再レビューレポート: `reports/issue-1-t201-review-r3-20260724194817.md`
- T202実装レポート: `reports/issue-1-t202-implementation-20260723143500.md`
- T202初回レビューレポート: `reports/issue-1-t202-review-20260723144000.md`
- T202独立再レビューレポート: `reports/issue-1-t202-review-r2-20260724195352.md`
- T202 review follow-upレポート: `reports/issue-1-t202-review-followup-20260724200119.md`
- T202最終再レビューレポート: `reports/issue-1-t202-review-r3-20260724200649.md`
- T300実装レポート: `reports/issue-1-t300-implementation-20260724205000.md`
- T300初回レビューレポート: `reports/issue-1-t300-review-20260724205100.md`
- T300 R2レビューレポート: `reports/issue-1-t300-review-r2-20260724212500.md`
- T300 review follow-upレポート: `reports/issue-1-t300-review-followup-20260724214500.md`
- T203実装レポート: `reports/issue-1-t203-implementation-20260724204000.md`
- T203初回レビューレポート: `reports/issue-1-t203-review-20260724212419.md`
- T203 review follow-upレポート: `reports/issue-1-t203-review-followup-20260724213540.md`
- T203再レビューレポート: `reports/issue-1-t203-review-r2-20260724214315.md`
- T203追加review follow-upレポート: `reports/issue-1-t203-review-followup-r2-20260724215028.md`
- T203最終再レビューレポート: `reports/issue-1-t203-review-r3-20260724215350.md`
- T300 R5レビューレポート: `reports/issue-1-t300-review-r5-20260725074608.md`
- T300 R5 review follow-upレポート: `reports/issue-1-t300-review-followup-r5-20260725080046.md`
- T300 R6レビューレポート: `reports/issue-1-t300-review-r6-20260725081226.md`
- T300 R6 review follow-upレポート: `reports/issue-1-t300-review-followup-r6-20260725082128.md`
- T300 R7最終再レビューレポート: `reports/issue-1-t300-review-r7-20260725082924.md`
- T302実装レポート: `reports/issue-1-t302-implementation-20260725102242.md`
- T302レビューレポート: `reports/issue-1-t302-review-20260725102242.md`
- T302再レビュー対応レポートR2: `reports/issue-1-t302-review-followup-r2-20260725143000.md`
- T302最終再レビューレポートR2: `reports/issue-1-t302-review-r2-20260725143500.md`
- T302レビュー対応レポートR3: `reports/issue-1-t302-review-followup-r3-20260725160000.md`
- T302最終再レビューレポートR3: `reports/issue-1-t302-review-r3-20260725160500.md`
- T302レビュー対応レポートR4: `reports/issue-1-t302-review-followup-r4-20260725164000.md`
- T302最終再レビューレポートR4: `reports/issue-1-t302-review-r4-20260725164500.md`
- T302レビュー対応レポートR5: `reports/issue-1-t302-review-followup-r5-20260726113000.md`
- T302最終再レビューレポートR5: `reports/issue-1-t302-review-r5-20260726113500.md`
- T302 current main統合レポート: `reports/issue-1-t302-main-integration-20260726160000.md`
- T302 R6レビューレポート: `reports/issue-1-t302-review-r6-20260726160636.md`
- T302 R6 review follow-upレポート: `reports/issue-1-t302-review-followup-r6-20260726163000.md`
- T302 R7最終再レビューレポート: `reports/issue-1-t302-review-r7-20260726162652.md`
- T302進捗同期レポート: `reports/issue-1-t302-progress-sync-20260726162652.md`
- T204 current main統合レポート: `reports/issue-1-t204-main-integration-20260726131355.md`
- T204設計更新レポート: `reports/issue-1-t204-design-update-20260726132156.md`
- T204 R9レビューレポート: `reports/issue-1-t204-review-r9-20260726132635.md`
- T204 R9 review follow-upレポート: `reports/issue-1-t204-review-followup-r9-20260726133527.md`
- T204 R10レビューレポート: `reports/issue-1-t204-review-r10-20260726134419.md`
- T204 R10 review follow-upレポート: `reports/issue-1-t204-review-followup-r10-20260726135004.md`
- T204 R11レビューレポート: `reports/issue-1-t204-review-r11-20260726135810.md`
- T204 R11 review follow-upレポート: `reports/issue-1-t204-review-followup-r11-20260726140411.md`
- T204 R12レビューレポート: `reports/issue-1-t204-review-r12-20260726141246.md`
- T204 R12 review follow-upレポート: `reports/issue-1-t204-review-followup-r12-20260726143000.md`
- T204 R13最終再レビューレポート: `reports/issue-1-t204-review-r13-20260726142730.md`
- T204進捗同期レポート: `reports/issue-1-t204-progress-sync-20260726142730.md`
- T205実装レポート: `reports/issue-1-t205-implementation-20260801150646.md`
- T205初回レビューレポート: `reports/issue-1-t205-review-20260801155600.md`
- T205 review follow-upレポート: `reports/issue-1-t205-review-followup-20260801160638.md`
- T205 fix verificationレポート: `reports/issue-1-t205-review-r2-20260801164200.md`
- T205進捗同期レポート: `reports/issue-1-t205-progress-sync-20260801172324.md`
- T205 R3レビューレポート: `reports/issue-1-t205-review-r3-20260801173000.md`
- T205 R3 review follow-upレポート: `reports/issue-1-t205-review-followup-r3-20260801180000.md`
- T205 R4 fix verificationレポート: `reports/issue-1-t205-review-r4-20260801190000.md`
- T205 R4 review follow-upレポート: `reports/issue-1-t205-review-followup-r4-20260801193000.md`
- T205 R5 fix verificationレポート: `reports/issue-1-t205-review-r5-20260801202000.md`
- T205 R5 review follow-upレポート: `reports/issue-1-t205-review-followup-r5-20260801210000.md`
- T205 R6 fix verificationレポート: `reports/issue-1-t205-review-r6-20260801214000.md`
- T205 R6 review follow-upレポート: `reports/issue-1-t205-review-followup-r6-20260801221000.md`
- T205 R7 fix verificationレポート: `reports/issue-1-t205-review-r7-20260801224000.md`
- T205 R7 review follow-upレポート: `reports/issue-1-t205-review-followup-r7-20260801231000.md`
- T205 R8最終fix verificationレポート: `reports/issue-1-t205-review-r8-20260801234000.md`
- T205独立レビュー1回目レポート: `reports/issue-1-t205-independent-final-review-20260801172324.md`
- T205 IFR1設計更新レポート: `reports/issue-1-t205-ifr1-design-update-20260801194500.md`
- T205 IFR1-P1 review follow-upレポート: `reports/issue-1-t205-independent-review-followup-20260801194000.md`
- T205 IFR1-P2 review follow-upレポート: `reports/issue-1-t205-independent-review-followup-p2-20260801201500.md`
- T205 IFR1検証レポート: `reports/issue-1-t205-ifr1-verification-20260801204500.md`
- T205 IFR1 focused fix verificationレポート: `reports/issue-1-t205-ifr1-fix-verification-20260801213000.md`
- T205 IFR1-P2 R2 review follow-upレポート: `reports/issue-1-t205-independent-review-followup-p2-r2-20260801215500.md`
- T205 IFR1 focused fix verification R2レポート: `reports/issue-1-t205-ifr1-fix-verification-r2-20260801222500.md`
- T205独立最終レビュー2回目レポート: `reports/issue-1-t205-independent-final-review-r2-20260801192938.md`
- T206実装レポート: `reports/issue-1-t206-implementation-20260801215844.md`
- T206初回通常レビューレポート: `reports/issue-1-t206-review-20260801223000.md`
- T206 review follow-upレポート: `reports/issue-1-t206-review-followup-20260801224500.md`
- T206 fix verificationレポート: `reports/issue-1-t206-fix-verification-20260801230500.md`
- T206独立最終レビューレポート: `reports/issue-1-t206-independent-final-review-20260801233000.md`
- T206独立review follow-upレポート: `reports/issue-1-t206-independent-review-followup-20260801235500.md`
- T206独立finding fix verificationレポート: `reports/issue-1-t206-independent-fix-verification-20260802002000.md`
- T206独立review follow-up R2レポート: `reports/issue-1-t206-independent-review-followup-r2-20260802003500.md`
- T206独立finding最終fix verificationレポート: `reports/issue-1-t206-independent-fix-verification-r2-20260802005000.md`
- T207実装レポート: `reports/issue-1-t207-implementation-20260802011000.md`
- T207通常レビューレポート: `reports/issue-1-t207-review-20260802013500.md`
- T207 review follow-upレポート: `reports/issue-1-t207-review-followup-20260802015000.md`
- T207 fix verificationレポート: `reports/issue-1-t207-fix-verification-20260802021500.md`
- T207独立最終レビューレポート: `reports/issue-1-t207-independent-final-review-20260802024500.md`
- T207独立review follow-upレポート: `reports/issue-1-t207-independent-review-followup-20260802031000.md`
- T207独立finding通常verificationレポート: `reports/issue-1-t207-independent-finding-normal-verification-20260802034500.md`
- T207独立finding closure限定verificationレポート: `reports/issue-1-t207-independent-fix-verification-20260802034530.md`
- T303独立最終レビューレポート: `reports/issue-1-t303-independent-final-review-20260802090000.md`
- T303独立review follow-upレポート: `reports/issue-1-t303-independent-review-followup-20260802093100.md`
- T303独立finding fix verificationレポート: `reports/issue-1-t303-independent-fix-verification-20260802103000.md`
- T303独立review follow-up R2レポート: `reports/issue-1-t303-independent-review-followup-r2-20260802110000.md`
- T303独立finding closure R2レポート: `reports/issue-1-t303-independent-fix-verification-r2-20260802113000.md`
- T401独立最終レビューレポート: `reports/issue-1-t401-independent-final-review-20260802090030.md`
- T401独立review follow-upレポート: `reports/issue-1-t401-independent-review-followup-20260802121500.md`
- T401独立finding closureレポート: `reports/issue-1-t401-independent-fix-verification-20260802124500.md`
- T601独立最終レビューレポート: `reports/issue-1-t601-independent-final-review-20260802093000.md`
- T601独立review follow-upレポート: `reports/issue-1-t601-independent-review-followup-20260802154500.md`
- T601独立finding closureレポート: `reports/issue-1-t601-independent-fix-verification-20260802163000.md`
- T601独立review follow-up R2レポート: `reports/issue-1-t601-independent-review-followup-r2-20260802170000.md`
- T601独立finding closure R2レポート: `reports/issue-1-t601-independent-fix-verification-r2-20260802173000.md`
- T503独立最終レビューレポート: `reports/issue-1-t503-independent-final-review-20260802093030.md`
- T503独立review follow-upレポート: `reports/issue-1-t503-independent-review-followup-20260802181500.md`
- T301実装レポート: `reports/issue-1-t301-implementation-20260725094000.md`
- T301 current main統合レポート: `reports/issue-1-t301-main-integration-20260726144530.md`
- T301設計更新レポート: `reports/issue-1-t301-design-update-20260726145300.md`
- T301初回レビューレポート: `reports/issue-1-t301-review-20260725095025.md`
- T301 R2レビューレポート: `reports/issue-1-t301-review-r2-20260725101507.md`
- T301 R3レビューレポート: `reports/issue-1-t301-review-r3-20260725131530.md`
- T301 R4レビューレポート: `reports/issue-1-t301-review-r4-20260725134500.md`
- T301 R5レビューレポート: `reports/issue-1-t301-review-r5-20260725151610.md`
- T301 R6レビューレポート: `reports/issue-1-t301-review-r6-20260725154116.md`
- T301 R7レビューレポート: `reports/issue-1-t301-review-r7-20260725162649.md`
- T301 R8レビューレポート: `reports/issue-1-t301-review-r8-20260726145022.md`
- T301 R8 review follow-upレポート: `reports/issue-1-t301-review-followup-r8-20260726151000.md`
- T301 R9レビューレポート: `reports/issue-1-t301-review-r9-20260726151101.md`
- T301 R9 review follow-upレポート: `reports/issue-1-t301-review-followup-r9-20260726152000.md`
- T301 R10最終再レビューレポート: `reports/issue-1-t301-review-r10-20260726152625.md`
- T301進捗同期レポート: `reports/issue-1-t301-progress-sync-20260726152625.md`
- PR方針: 完了済み通常reviewと1名の独立reviewerによる証跡を保持する。独立reviewの広域確認は1回とし、fail後は同じ独立reviewerが既存findingのclosureだけを確認して新規観点・新規findingを追加しない。全finding closureと対象HEAD一致CI成功後に利用者がmergeする

## 状態と規模

| 値 | 意味 |
| --- | --- |
| 次 | 依存関係が解消済みで、次回選択する唯一のタスク |
| 未着手 | 依存タスクまたは前段の完了を待つタスク |
| 進行中 | 現在実装しているタスク。常に最大1件 |
| 完了 | 必要な検証、レビュー、進捗同期、task commitまで完了したタスク。Phase単位PRを指定された場合は最終task後にまとめて提出する |
| S | 0.5〜1日程度 |
| M | 2〜3日程度 |
| L | 4〜5日程度。超過見込みなら再分解する |

各タスクは、記載した検証に加えて、挙動実装では変更範囲の単体テスト、全タスクで専用レビューと進捗同期を通過してから完了とする。Markdown lintは本repositoryの完了条件に含めない。環境・scaffold-onlyタスクはテスト適用可否を明示し、test harnessを担当する後続タスクと重複させない。

## P0 開発基盤

| ID | 状態 | 規模 | タスクと変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| T001 | 完了 | M | VS Code TypeScript拡張のmanifest、ビルド、lint、CIを初期化する。現在`package.json`とlockfileを除外している`.gitignore`を修正し、再現可能な依存管理にする | なし | clean checkoutでinstall、build、lintが成功し、Extension Development Hostでactivationできる構造になっている |
| T002 | 完了 | M | `core`、`application`、`adapters`、`ui`の依存方向を定義し、設計書13章のlayer contractと共通model・設定contractを配置する | T001 | coreからVS Code、GitHub、Node filesystemへのimportがなく、設計依存行列とvalidatorが一致し、全型fixtureがcompileする |
| T003 | 完了 | M | 単体テスト、temporary Git repository統合テスト、mock GitHub、VS Code Extension Hostの共通fixtureと実行コマンドを整備する | T001、T002 | 4種類の最小テストが独立実行でき、失敗時にfixtureを後始末し、CIから同じコマンドを実行できる |

## P1 ローカル行範囲管理

| ID | 状態 | 規模 | タスクと変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| T101 | 完了 | M | 0始まり半開区間の正規化、長さ、検索、重複・隣接結合、減算・分割と、空選択・複数選択の行範囲変換を純粋ロジックで実装する | T003 | 0行、最終行、逆向き選択、重複、隣接、包含、部分解除の境界テストが通る。AC-04、AC-05を満たす |
| T102 | 完了 | M | Review State Serviceの範囲確認、解除、ファイル全体確認・解除、context/global更新用transaction contractを実装する | T101、T002 | 状態更新が正規化済みintervalだけを返し、ファイル全解除でoriginal側を含む全状態を消去し、未mapping revisionを拒否し、storage adapterがstale transactionを確実に検出でき、部分失敗で片側だけ更新されない。AC-01、AC-03〜AC-05のcore部分を満たす |
| T103 | 完了 | M | workspace folder、document URI、相対pathからworkspace context、file ID、非Git repository IDを安定生成する | T002、T003 | 同じworkspace/fileは再起動後も同じID、別rootは別IDとなり、Windows・POSIX・remote URI fixtureが通る |
| T104 | 完了 | L | Git・PR用`globalStorageUri`とGitなし用`storageUri`を選択する共通状態repositoryを実装し、manifest、context、schema version、atomic temp-write/flush/replace、書き込み失敗通知contractを定義する | T002、T003 | repository種別ごとに設計どおり保存先が分離され、保存中断で直前状態を壊さず、成功時だけメモリ状態を確定し、再読み込み結果が一致する。後続のhistory、cache、Global保存も同じrouting contractを利用できる |
| T104-2 | 完了 | M | T104のsquash merge後に旧worktreeへ残った最終レビュー修正を最新mainへ復旧し、同一instanceのsave/commit直列化、complete snapshot CAS、target/context identity、公開API documentationと恒久回帰testを反映する | T104、T105 | T104 focused test、T105の通常エディタ操作、T106の装飾、T107の保存・再起動復元が通り、全unit testにT104-2起因の新規失敗がない。origin/main由来のrelease contract既知失敗はheldとして明示し、build、lint、contract typecheck、architecture検証、専用レビューが通る |
| T105 | 完了 | M | 選択確認・解除、ファイル全体確認・解除の4コマンドを通常エディタへ接続し、ファイル全体操作だけ仕様どおり確認ダイアログを表示する | T102、T103、T104 | 単一・複数選択とカーソル1行が動き、キャンセル時は状態と履歴要求を変更しない。AC-01、AC-03、AC-06を満たす |
| T106 | 完了 | M | visible editorだけを対象に、テーマ対応グレー背景、ガター、任意overview ruler、確認日時とcontextのhoverを描画する | T102、T105 | editor切替・状態更新後100ms目標で装飾が更新され、未確認は通常背景になる。AC-02を満たす |
| T107 | 完了 | M | activation、deactivation、保存デバウンス、確認直後の即時保存、再起動復元を結ぶExtension Host試験を追加する | T101〜T106 | 再起動後に確認・解除状態と装飾が復元され、未保存の確認操作を成功表示しない。AC-23のローカル部分を満たす |
| T108 | 完了 | S | 初回`main`マージ時に`0.0.1-pre`のGitHub prereleaseを作成して同版のVSIXをRelease assetとして添付し、現時点で利用できる機能、インストール方法、使い方を日本語READMEへ記載する | T001、T107 | Release workflowが再現可能な依存導入、検証、`review-range-tracker-0.0.1-pre.vsix`生成・冪等な添付を行い、ローカルpackage検証が成功し、READMEの説明がmanifestと実装に一致し、専用レビューと進捗同期を通過する |
| T109 | 完了 | S | SSCのRelease workflowを基準に、`release: published`、`push: main`、version指定の`workflow_dispatch`、main更新ごとの動的pre-release version解決を移植し、NuGet配布部分だけをVSIXのGitHub Release assetへ置換する | T108 | 既存最新`0.0.1-pre`の次を`0.0.2-pre`とし、過去の未配布commitは補填せず、以後の各main pushでpatchを1ずつ進めたpre-releaseと同版VSIXを作成する。契約test、package検証、専用review、進捗同期を通過する |

## P2 編集・Git差分追従

| ID | 状態 | 規模 | タスクと変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| T201 | 完了 | L | `TextDocumentContentChangeEvent`相当の変更列を後方から適用するRange Mapping Engineを実装し、前方維持、後方shift、重複部分無効化、挿入未確認と`ignoreWhitespaceChanges`・`ignoreEolChanges`を扱う | T101、T102 | 挿入、削除、置換、複数変更、CRLF/LF、CR、空白変更を既定値`false`では無効化し、各設定が`true`の場合だけ該当差分を無視する。末尾改行1個の差と追加・削除空行を区別する単体テストを含め、最新`main`上の全検証と専用レビューが通る |
| T202 | 完了 | L | 引数配列で実行するLocal Git Adapterを実装し、Git可否、root、remote正規化、Repository ID、branch完全ref、detached HEAD、HEAD、merge-base、object有無を取得する | T003 | shell文字列連結がなく、remote有無、fork、detached HEAD、Git未導入をfixtureで識別できる。Windowsを含む最新`main`上のfocused・Git・全回帰testと専用レビューが通る |
| T203 | 完了 | L | `--unified=0 --find-renames`のdiff parserとrevision間interval mappingを実装し、hunk前後・重複・追加・削除と空白・EOL無視設定を処理する | T201、T202 | 連続commitと複数hunkで未変更行を維持し変更行だけを解除する。空白・EOLは既定値`false`で変更扱い、設定`true`でのみ無視される。AC-07、AC-08を満たす |
| T204 | 完了 | M | rename、directory move、rename同時変更、deleteをfile stateへ適用し、copy・分割・統合・複数候補を新規未確認にする | T203 | 100% renameと一意なrenameだけを追従し、曖昧なケースを確認済みにしない。AC-09、AC-10を満たす |
| T205 | 完了 | L | branch context resolver、detached commit context、Git状態監視、context revision更新と再計算を実装する | T104、T202〜T204 | branch切替で状態が分離され、commit追加後に正しいcontextへmappingされる。AC-12を満たす |
| T206 | 完了 | M | 設計書15.4のイベントをJSON Linesへ追記し、session、repository、context、revision、side、前後範囲、理由を保存する | T102、T104、T201〜T205 | 全操作とedit・Git diff・rename・context revision mapping結果が1イベントとして適切な保存先へ追記され、現在状態を履歴から毎回再構築しない |
| T207 | 完了 | L | edit、commit追加、branch切替、rename、deleteを連続実行するtemporary Git repository統合試験を追加する | T201〜T206 | AC-07〜AC-10、AC-12を一連の操作で再現し、再起動後もstateとhistoryが整合する |

## P3 diff editorとPR進捗

| ID | 状態 | 規模 | タスクと変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| T300 | 完了 | M | GitHub/Git変更fileに適用できる共通除外policyを実装し、既定glob、ユーザーglob、binary、除外理由、設定変更通知を定義する | T202 | pathとfile属性から除外理由を決定でき、VS Code設定変更で再評価され、上書き可能なeffective globと常時除外を分離し、単一backslash separatorと二重backslash literalを区別し、replay-safe canonical snapshotと設定入力上限を設け、PR進捗と後続Global集計が同じpolicyを利用できる |
| T301 | 完了 | L | PR change/hunk/lineモデルと、ユーザー除外を除いた追加・削除行だけを分母にするPR・file進捗calculatorを純粋ロジックで実装する | T102、T203、T300 | 追加、削除、置換、未変更周辺、Global混入防止、ユーザー除外、binary、rename-onlyのテストが通る。除外対象を分母に含めず理由を返す。AC-16を満たす |
| T302 | 完了 | L | context、file、filesystem semantics、side、immutable revision sourceを復元できる仮想URI codecとoriginal/modified content providerを実装する | T104、T202、T203 | URI round-trip、full commit別内容、missing/fatal分離、POSIX/Windows path、共通Git runtime、design test discovery、architecture positive/negative CI gate、metadata/blob timeout lifecycle、4 MiB超UTF-8、invalid encoding、actual VS Code URI、公開contractが決定的で、異なるcontextが衝突しない |
| T303 | 完了 | L | diff editorを開く処理と両側の選択・ファイル操作を実装し、T102 transaction contractをoriginal側のside・diff ID・削除範囲へ拡張して`originalReviewedByDiff`へ保存する | T206、T301、T302 | 両側で選択確認・解除が動く。ファイル全体確認はfocused sideに関係なくmodified全行とoriginal-only削除行を同時に確認し、全解除はcontext・Global・original削除行をすべて解除する。削除行が進捗へ反映される。AC-14、AC-15を満たす。PR #30の独立review全5 findingをclosureし、exact-head CI成功済み |
| T304 | 完了 | M | PR Progress Tree Viewを実装し、未確認、完了、除外、行以外の変更、行対象外を分類し、未確認数降順・path昇順で表示する。PR #38独立reviewの`T304-IFR-P1`〜`P4`をclosureしcurrent mainへ統合済み | T300、T301、T303 | 各fileの確認数、全変更数、率、追加、削除が一致し、ユーザー除外を理由付きで別表示し、選択でdiffを開く。AC-17を満たす。独立review全4 findingをclosureし、current mainへ統合済み |
| T305 | 完了 | M | Activity Bar、Current Context View、Status Bar、refresh/select contextの最小UIを実装する | T103、T205、T304 | PR相当、branch、workspaceの表示が切り替わり、再計算後にTreeとStatus Barが同期する。独立review findingsをclosureし、PR #42をcurrent mainへ統合済み |
| T306 | 完了 | L | local base/headをPR相当として、diff両側操作から進捗UI更新までのExtension Host試験を追加する | T300〜T305 | AC-14〜AC-17の実UI/runtime操作、両paneのファイル全体確認・全解除、ユーザー除外の分母除外と別表示、rename-only、binary、bounded runner/cleanupを検証した。通常review findingsをclosedし、全範囲独立review `pass_with_held`、exact-head CI成功後にPR #45をcurrent mainへsquash merge済み |

## P4 GitHub PR連携

| ID | 状態 | 規模 | タスクと変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| T401 | 完了 | L | VS Code認証APIとGitHub Adapter、remoteからのhost/owner/repository解決、認証sessionまたは公開repositoryの未認証APIによるHEAD対応PR検索、0・1・複数候補のresolverを実装する。PR #31で通常review済み後、独立reviewの7 findingを一括修正した | T202、T205 | 1件は自動選択、複数はユーザー選択、0件または選択取消はbranchへ戻る。認証なしでも公開repository APIを試し、rate limit・network・API失敗時だけbranchへフォールバックしてローカル操作を止めない。configured Enterprise authority以外へtokenを渡さず、T202 canonical remote identity（case/default・nondefault port）を共有し、malformed/cyclic API応答もbranch fallbackへ遷移する。独立review全7 findingをaddressed、exact-head CI成功済み |
| T402 | 完了 | L | PR metadata/file取得と、local Git diff、PR files API patch、base/head内容差分の3段フォールバックを実装する。local Gitのtextconv無効化、rename/copy検出上限、patchless binary分類、GitHub pagination・changed file完全性、duplicate lineの曖昧alignmentをfail closedにする | T203、T301、T401 | raw blob座標に基づくcomplete immutable snapshotだけを返し、不完全、stale、曖昧、上限超過は理由付きで拒否する。通常review、fix verification、独立review findingをclosureし、PR #40をcurrent mainへ統合済み |
| T403 | 完了 | M | GitHub metadata・source-redacted diff cache、期限、最終更新時刻、429・network failure限定offline読込、fresh/stale表示、pointer-last atomic publicationを実装した | T104、T402 | tokenとsource本文を永続化せず、exact context/repository/PR/base/head cacheだけを利用する。mixed `rate-limit/network`・`api`ではfail closed、patch欠落・不完全後のnetwork failureではfallbackを維持する。通常reviewと一度限りの独立review findingsをclosureし、PR #44をcurrent mainへ統合済み |
| T404 | 完了 | L | host/owner/repository/PR番号のcontext ID、base/head revision更新、open/closed/merged保存、複数PRレイヤー状態を`globalStorageUri`へ実装した | T104、T205、T401、T403 | 通常reviewと一度限りの全範囲独立review findingsをclosedし、PR #48をcurrent mainへsquash merge済み |
| T405 | 完了 | L | Review Contexts View、PR再検出、GitHub再接続、cache更新、layer切替、context表示削除、closed PR diff表示を実装した | T302、T304、T305、T404 | 通常reviewと独立review closureを完了し、PR #54をmerge commit `11c2d517` でmainへ統合済み |
| T406 | 完了 | L | GitHub障害・複数PR・closed PR統合試験を実装した | T401〜T405 | PR #71のreview closureを完了し、merge commit `96057f9edc95a8f38bfc01da39eae350c29e9c39`でmainへ統合済み |

## P5 Global確認済みと理解率

| ID | 状態 | 規模 | タスクと変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| T501 | 完了 | L | Repository Global State repositoryを実装し、確認・解除・ファイル操作を現在contextとGlobalへatomicに反映して履歴を残す | T102、T104、T206 | PR、branch、workspaceの確認がGlobalへ反映され、解除は参照数に関係なくGlobalからも消える。独立review findingをclosed、exact-head CI成功済み |
| T502 | 完了 | L | edit、Git diff、renameによるGlobal mappingと、現在PR未確認変更を最優先する6段階の表示優先順位を実装する | T106、T201、T203、T204、T501 | 現在PR変更行はGlobalだけでグレーにならず、曖昧・変更済みは通常背景になる。通常review・独立review findingをclosureし、PR #37をcurrent mainへ統合済み |
| T503 | 完了 | M | T300の共通除外policyを使うrepository file列挙、gitignore、invalid encoding、空行判定を実装し、Global集計対象と除外診断を構築する | T300 | `included`、`excluded`、`excludedDirectories`を決定的に返し、pruneしたdirectoryを配下fileへ展開・推定しない。独立review findingをclosureし、PR #34をcurrent mainへ統合済み |
| T504 | 完了 | L | repository・file別Global理解率calculator、進捗cache、chunk処理、open file優先のbackground再計算を実装する | T501、T503 | validated immutable evidenceから有効なGlobal非空行だけを集計し、malformed UTF-8を除外し、cooperative処理中のfile変更を再検証する。通常review・独立review findingをclosureし、PR #39をcurrent mainへ統合済み。AC-18のcore部分を満たす |
| T505 | 完了 | M | Global Understanding View、Status Bar併記、Global layer切替、装飾・除外・snapshot上限設定を実装した | T305、T502、T504 | 通常review findings 7件と一度限りの全範囲独立review finding 1件をclosed。T505 4 suiteとCI接続を固定し、PR #43をcurrent mainへsquash merge済み |
| T506 | 完了 | L | 複数contextの確認・解除・変更追従とGlobal集計を通す統合・Extension Host試験を実装した | T501〜T505 | 一度限りの全範囲独立review findingsをclosedし、exact-head CI `31981859602`成功後、PR #55をmerge commit `8dd8aacb`でmainへ統合済み。AC-18〜AC-20を満たす |

## P6 Gitなし対応と堅牢化

| ID | 状態 | 規模 | タスクと変更範囲 | 依存 | 検証・終了条件 |
| --- | --- | --- | --- | --- | --- |
| T601 | 完了 | L | 圧縮snapshot保存、Myers相当の行差分、Git未導入・非Git時のworkspace context追従、snapshot期限と上限を実装する。PR #33で最新generation pointerとpersistent adapterを実装済み | T103、T104、T201 | Gitなしで確認・編集・再起動追従が動き、snapshot欠落・破損・曖昧時は未確認になる。AC-13を満たす。独立review findingをclosed、exact-head CI成功済み |
| T602 | 完了 | L | rebase・force-push時に旧Git object直接diff、snapshot diff、一意mapping、未確認化の順で回復する | T203、T204、T403、T601 | 通常reviewと一度限りの全範囲独立review findingsをclosedし、PR #49をcurrent mainへsquash merge済み |
| T603 | 完了 | L | schema migration chain、移行前backup、JSON/JSONL/snapshot破損検出・隔離・回復を実装した | T104、T206、T601 | 一度限りの全範囲独立review findingsをclosedし、exact-head CI `31983927383`成功後、PR #53をmerge commit `8cbdaa55`でmainへ統合済み。旧schema移行、rollback、quarantine、fail-closed recoveryを固定した |
| T604 | 完了 | L | cross-window storage lock and bounded cleanupを実装した | T104、T403、T603 | PR #73をsquash mergeし、merge `64e47c590960a810a2439bd33f250ecbda9c41bf`、exact-head CI `32367553522` Greenでmainへ統合済み。 |
| T605 | 完了 | L | multi-root、Remote SSH、Dev Containers、Codespacesを想定したworkspace側Extension HostとURI・storage境界を実装・試験した | T103、T202、T401、T601、T604 | PR #75をsquash mergeし、merge `fb7df6ab79bb23ae16b43b61aa66ab743460be69`、exact-head CI `32376730329` Greenでmainへ統合済み。 |
| T606 | 完了 | L | Git、GitHub、storage、容量不足、途中終了のerror policy、再試行、古い状態表示、privacy-safe診断logを実装した | T403、T601〜T605 | PR #77をsquash mergeし、merge `2afa1b6a8299b2d25a1ef2c7186508028bbd5fb6`、exact-head CI `32432473407` Green、all reviews closedでmainへ統合済み。 |
| T607 | 完了 | L | 1万変更行PR、大規模repository集計、多数interval、visible editor装飾の性能測定と最小最適化を行う | T301、T504、T606 | PR #80をsquash mergeし、merge commit `3bba5defe32b7da134817492427e09c70c97beaf`でmainへ統合済み。性能workloadは`test:t607`でローカル手動実行し、通常unit/CIのmerge gateには含めない |
| T608 | 未着手 | L | 受け入れ条件24件の最終suite、手動確認表、利用・設定・データ保存・制限文書、VSIX packaging検証を完成させる | T107、T207、T306、T406、T506、T601〜T607、T609、T610 | AC-01〜AC-24とIssue #81・#78の証跡が揃い、build・全test・lint・package・専用reviewが通り、初期版をPR提出できる |
| T609 | 完了 | L | Git管理folderが開かれていればactive Git editorがなくても単一・multi-rootのrepositoryを決定できるようにし、VS Codeで選択されたfile encodingをGit revision mappingへ連動させ、Shift-JIS・UTF-8・UTF-8 BOM混在や未解決encodingをfile単位で隔離する | T202、T302、T402、T405、T605、T606 | PR #82をsquash mergeし、merge `477725632177f5c4fcbca5eb587644fdef06e4df`、exact-head CI `32565706538` Greenでmainへ統合済み |
| T610 | 独立review待ち | L | Global Understandingをfolder階層で表示し、file openまたはfolder行の開始操作で対象folderだけを計算する。開始・停止・再開を同一位置のbuttonで切り替え、停止状態をrepository単位で永続化し、活動中folderは変更時に自動差分再計算する | T503〜T505、T607、T609 | 通常reviewのT610-NR-001〜011を全件closedし、focused Hostとexact-head CIがGreen。性能workloadはlocal-only。独立final review、attestation、最終CI、PR #83 mergeを残す |

## 受け入れ条件トレーサビリティ

| 設計書21章 | 主担当タスク |
| --- | --- |
| AC-01〜AC-06 基本確認・解除・装飾 | T101、T102、T105、T106 |
| AC-07〜AC-10 変更・rename・曖昧mapping | T201、T203、T204、T207 |
| AC-11 PR単位分離 | T401、T404、T406 |
| AC-12 branch単位動作 | T202、T205、T207 |
| AC-13 Gitなし動作 | T103、T601 |
| AC-14〜AC-15 diff両側・削除行 | T302、T303、T306 |
| AC-16〜AC-17 PR進捗・未確認file一覧 | T301、T304、T306 |
| AC-18 Global理解率 | T503〜T506 |
| AC-19〜AC-20 Global自動反映・解除 | T501、T506 |
| AC-21 closed PR並列管理 | T404、T405 |
| AC-22 履歴保存・履歴UIなし | T206、T603、T604 |
| AC-23 再起動復元 | T104、T107、T603 |
| AC-24 不確実な範囲を表示しない | T201〜T204、T402、T502、T601〜T606 |

## 次回開始時の選択

T610の独立final reviewとattestationを完了し、report-only最終HEADのexact-head CI後にPR #83をsquash mergeする。その後T608へ進む。

- #142／#143 現main統合は台帳のみ競合解消。製品・設計・試験は両親の原本を保持。関連6スイート106/106、build・lint・型・構造成功。全8並列114/115の唯一の人工ハング試験はmain既報と同じ欠落。直列比較・GUI・本人の非公開環境の元症状は未確認。
- #142／#143 局所診断の独立指摘フォロー：技術版 `71c10971` で扱い済み失敗・sink障害を検証。原例外の未知メッセージ／stackのP0は未解決、旧予約維持、正式closureは未実施。[通常記録](../reports/issue-142-selection-safe-diagnostics-normal-20261222.md)。

## Issue #131 / 子 #147・#152：T506 と診断ログの統合
- #153 に #148 を集約する[統合内容と検証範囲](../reports/issue-131-pr153-t506-diagnostics-integration-20261222.md)。両課題は統合PR #153でmain d0f3f49へ取り込み済み、#147/#152 CLOSED、0.1.68-pre公開成功。親 #131 は実配布失敗成果物の確認が残る。
- [統合版の通常レビュー](../reports/issue-131-pr153-t506-diagnostics-normal-review-20261222.md)：必須指摘0件。直列28/28、専用T506は1/1。初回並列の人工ハング試験は27/28。独立最終判定と最終公開HEADのCIは別に確認する。
