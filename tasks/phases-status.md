# Review Range Tracker フェーズ計画

> 更新ルール: このファイルは `task-breakdown-planner`、`task-consistency-manager`、または `progress-sync-manager` を通してのみ更新する。

## 計画の前提
- P4 Issue #142／PR #143 の現main統合候補：旧公開先端 f18439b と main d0f3f49 の実装・検証を保持。台帳の追記位置だけ競合したため両記録を統合した。候補の関連6スイート106/106、build・lint・型・構造の検査成功。8スイート並列114/115で、mainと同一の既報人工ハング試験の nested.pid 未生成が1件。直列対照は接続終了で結果未取得。元症状の原因・実GUI・統合版の正式レビューとCIは未確認。

- P4 Issue #142（最新）：旧PRの限定統合は技術版 `8debbae` で通常再判定GO。設計追記の再確認と統合版の独立レビュー待ち。公開・元原因の確定は別。[限定統合の通常報告](../reports/issue-142-scoped-cache-integration-normal-20261222.md)。

- P4 Issue #142: 明示選択診断の技術版と通常レビューを完了。既存PR #143は未変更、親判断と独立レビューは別。[通常記録](../reports/issue-142-selection-safe-diagnostics-normal-20261222.md)。
- P4 Issue #142 既知製品例外: 本人の2026-12-22選択で狭い診断を追加。固定候補の独立前、通常必須0、[通常統合報告](../reports/issue-142-known-product-diagnostics-normal-20261222.md)。公開・元症状の原因は未確認。

- P4 Issue #126 / PR #155: ロック試験1ファイルの後始末と失敗診断。通常レビューの必須1件を解消し、技術版 `fc08ec04a82719ac74a15c5e8bcea5e0f639b748` の自動CIが成功。[通常記録](../reports/issue-126-pr155-normal-consolidated-20261127.md)。残りは確定版の検証と正式独立レビュー。

- P4 Issue #146 / PR #145 (2026-11-27): 比較元不一致の実装・対象回帰・通常再レビュー完了（技術HEAD `250d667b8d0e830632d047dbdcdfe4968418b82c`、101/101、通常CI success）。[通常工程統合記録](../reports/issue-146-pr145-normal-consolidated-20261127.md) と task tracking を同期。独立最終レビューは別担当の未着手、#142 の本人症状解消は未確定。

- P4 current follow-up (2026-10-10 UTC): I137-ANONYMOUS-IDENTITY (M), IR138-REQ-003 at cc59. Actual alias Red6 and ownerless Red retained; typed short-lived verified selection/registration/snapshot/Tree correspondence, OFF/ON and owner/generation/terminal cleanup/privacy regressions Green. Final tooling32/unit1015, Git67+3existing skip, GitHub49/T50211, build/compile/lint/contracts/architecture pass. Review-target commit/push and exact-head CI status are recorded externally; independent closure pending. Original Issue136 Output excerpt exists; identified-target checkout-before/after evidence remains missing. Full local Host component remains unsupported by FA780 updater mutex.

- 設計根拠: `doc/design/vscode-review-range-tracker-design.md` rev9
- 対象成果物: TypeScriptで実装するVS Code Desktop向けWorkspace Extension
- 開発単位: 原則として1タスクを1コミット・1PRで完了できる大きさにする
- 実装方法: 挙動実装では失敗するテストを先に追加し、実装後に単体、統合、またはExtension Hostテストで終了条件を証明する
- 確実性原則: 対応関係を一意に証明できない範囲は確認済みにしない
- 恒久設計: task名やPR経緯を設計本文へ入れず、単一の設計書へ機能別に統合する

## 規模の目安

| 規模 | 目安 | 意味 |
| --- | --- | --- |
| S | 0.5〜1日 | 単一コンポーネント内で完結する変更 |
| M | 2〜3日 | 複数モジュールまたは1種類の統合試験を含む変更 |
| L | 4〜5日 | 外部API、Extension Host、永続化などの境界をまたぐ変更 |

Lを超える見込みになった場合は再分解する。

## フェーズ一覧

| Phase | 状態 | マイルストーン | タスク | 依存Phase | 現在の終了状況 |
| --- | --- | --- | --- | --- | --- |
| P0 | 完了 | 開発基盤 | T001〜T003 | なし | build、unit、Git fixture、mock GitHub、Extension Host、architecture gate、失敗診断artifactがCIで動作する |
| P1 | 完了 | ローカル行範囲管理 | T101〜T109、T104-2 | P0 | 通常editorの確認・解除・装飾・永続化・restart復元・VSIX配布が動作する |
| P2 | 完了 | 編集・Git差分追従 | T201〜T207 | P1 | edit/Git差分mapping、branch・detached context、rename・move・delete、JSONL履歴、temporary Git統合試験を実装しmainへ統合済み |
| P3 | 保守対応中 | diff editorとPR進捗 | T300〜T306、Issue #112 | P2 | T300〜T306はmainへ統合済み。PR #113でstale decoration、mutation後projection、working-tree node、URI identity、language判定のrelease blockerを修正中 |
| P4 | 保守対応中 | GitHub PR連携 | T401〜T406、USR90-002、Issues #123/#136/#137 | P3 | T401〜T406はmainへ統合済み。Issue #123のtracking revision同期とIssues #136/#137の共通PR Progress refresh・秘匿diagnosticsを保守対応中。初回通常review NR-001..006の修正を実装し、同一reviewerのfix verification待ち |
| P5 | 完了 | Global確認済みと理解率 | T501〜T506 | P2、P4 | T501〜T506をmainへ統合済み。T506は独立review finding closureとexact-head CIを完了 |
| P6 | 進行中 | Gitなし対応と堅牢化 | T601〜T610、Issue #128 | P1〜P5 | T601〜T609はmainへ統合済み。T610 / Issue #78は通常review findingsを全件closedし、独立final review待ち。Issue #128で明示folder startの未オープン本文集計・partial保持・失敗診断を保守対応中。T608は未着手 |

## 現在位置（2026-09-07）

- PR #115はsquash merge d86f2daへ統合、レビュー・最終CI・artifact確認・ブランチ削除を完了。
- P3保守: Issue #116のCurrent Context / PR進捗更新遅延の設計を完了し、generation内Git inspection共有とPR準備結果再利用を実装しfocused 20/20と通常reviewの指摘closureを確認。最終full gate、独立レビュー、PR提出を行う。
- 設計/レビューsol high、実装terra high。100人の利用で月1回以上の頻度基準で対応を絞る。

- P4保守: Issue #123で、local HEADより同一identity remoteのtracking branchが先行している場合のPR Context / PR Progress revision同期を対応中。local editor ownershipはlocal HEADのまま、fetch済みtracking revisionだけをPR synchronization targetとして扱う。
- P4保守: Issues #136/#137はread-only同一reviewerのchat outcome（親提供、reviewed HEAD `5d0320aa037624022494fe877b08e317651b2541`）でNR-001 closed、NR-002/003/004/005 closedを保持。NR-006残る早期acquisition failure/recovery provenance、identity例外終端、explicit publication失敗終端の3経路をactual production Red→Greenで修正。focused 40/40、関連broader/lint/build/architecture pass、実行input指紋 `b387a25790daf381d7692543b3fc6fa25fe49a5b19f5c0895dd8bca8c6aad3af`。同HEADをfirst parentにlocal review-target commit_pending、最終SHA/commit後exact-HEAD検証はhandoffへ。全出力/hash/失敗訂正はR2 regressions reportに追記。同reviewer fix verification待ち、host/device/full gate held/unrun、push/CI/外部公開なし。
- P4 follow-up (2026-10-07): I136-137-REFRESH-PERF-DIAG is active on existing PR #138 at starting HEAD `028f73d74d0da8744c540a8edd43ed94ed2c116f`. Investigate delayed PR re-detection and duplicate/superseding refreshes with fake API/state-change tests, add bounded abort and privacy-safe phase/cause diagnostics, then normal and independent bounded review. No new PR/Issue or real GitHub API re-detection; physical UI acceptance remains held.
- P4 independent finding IR138-MAIN141-001 follow-up: remote missing-file explicit mapping restored; real Red2 then runtime44 Green includes typed32/composed8 matrices. compile/build/lint pass. Small ordinary publication/closure review pending; Host timeout remains separate unresolved work.
- P4 CI failure follow-up (2026-10-10 UTC): I136137-T609-HOST-TIMEOUT is active after both41c883d CI runs failed at the single-root300s Host deadline. Diagnostic1ee8 confirms public list refresh wait after init/checkout. Actual compiled dependency probe reproduces old Test PR pin/branch identity mismatch and pending error callback. First Test owner guard3a9 passes all T609 phases but later legacy PR diff Tree assertion fails; limit followCurrentContextSelection opt-in to T609 fixture. Default immutable PR pin unchanged; three-path probe/compile/build/lint/focused100 pass. Next exact-head full Host/VSIX CI pending. Do not extend deadlines/add skips or conflate this with FA780 updater/POSIX failures. Parent independent review remains pinned41c; author alone edits.
- P4 current integration follow-up (2026-10-10 UTC): explicit continuation authorizes I136137-MAIN141-INTEGRATION, superseding the earlier main/PR141 exclusion. Test increment e4698f0 is published. Merge fixed main72082d3 into the existing PR138 branch and retain both diagnostic/cancellation/cache/Issue139 and batch timeout/path/type contracts. Local validation Green: tooling31/unit1011, supplemental255 plus corrected T6061,8Windows skip; compile/build/lint/contracts/architecture pass. Report complete; normal non-main publication and fixed HEAD are recorded externally before independent review; PR138 GitHub merge is prohibited. Host updater mutex, device UI, and Linux supervisor remain separate held evidence.
- P4 verification follow-up (2026-10-10 UTC): I136137-CHECKOUT-PROGRESS-VERIFY verifies checkout/list/actual target PR snapshot/Progress, stale branch fences, Issue123 tracking ahead and same-operation/generation diagnostics from published9220792. Test-only missing combinations Green: chain6/old45/trace4/tooling16 and compile/build/lint pass. FA780 existing-cache Host is blocked before startup by vscode-updating mutex; report retains failure and cleanup uncertainty. Physical UI/Linux remain held. Production behavior changes require observed Red. No PR141/main integration or environment/dependency changes.
- P4 integration follow-up (2026-10-09 UTC): I136137-MAIN139-INTEGRATION brings fixed main `6ab5736d148fff0d403d250f2a262ab426dde714` into existing PR138 from `cc3c53cc2845afaaed84ad00af5ea7645fae5c67`, preserving Issue139 discovery/branch selection and PR138 diagnostics/cancellation/refresh. Local compile/build/lint/contracts/architecture and focused regression gates are Green (tooling31, unit972, GitHub49, T40510; Git65 pass/0fail/3existing skip). Merge commit/push identity is recorded in the external post-commit handoff; independent review remains pending. No main push, GitHub PR merge, dependency changes, or PR141 integration.

## 過去の現在位置（2026-09-06）

- P0保守: PR #115 source配置・CI VSIX版の通常レビューを完了（NR001/ADM001 closed）。full gateと独立レビュー待ち。設計・レビューsol high、実装terra high。独立レビューと最終CI成功後、ユーザー指示によりsquash mergeとブランチ削除を行う。
- P3保守: PR #115統合後、Issue #116のCurrent Context/PR進捗更新遅延を設計・実装・通常レビュー・独立レビューする。
- 対応基準: 100人の利用で月1回以上遭遇する程度の問題のみ修正。それ未満はheldとして記録する。
- 現在の追跡: tasks/tasks-status.md の PR115-REVIEW / PR115-FINAL / ISSUE116-START。

## 過去の現在位置

- T306 merge commit: `ec74b88c68df73acf84373eeaf2706fae2d1b6f0`
- 直近統合: T609 repository解決とmixed encoding耐障害化（PR #82、squash merge `477725632177f5c4fcbca5eb587644fdef06e4df`）
- 実装中タスク: 独立final review findings `PR113-IFR-001/002`は通常review closed。新candidate full gate R2はstatic Green、default testのWindows別scope failuresをheldとして記録
- 次の工程: 同じ独立reviewerのfinding/CI-delta限定closure、report attestation、exact-head required CI、squash merge
- 一時保留: T610 / Issue #78（PR #83）の独立final reviewとattestation
- 後続候補: T608

## P0 開発基盤

### 目的

後続機能が同じbuild、test、module boundary、fixtureを再利用できる状態を作る。

### 終了チェックポイント

- reproducibleな依存管理がある
- VS Code拡張を起動できるmanifestとentry pointがある
- core層がVS Code、GitHub、filesystemへ直接依存しない
- unit、Git integration、mock GitHub、Extension HostをCIで実行できる
- architecture positive/negative gateを独立CI stepとして実行できる
- CI失敗時に原因調査用artifactを保存できる

## P1 ローカル行範囲管理

### 目的

外部Git・GitHub連携なしで、現在fileに対する確認操作、装飾、永続化を成立させる。

### 終了チェックポイント

- 複数選択を半開区間へ正規化し、重複・隣接を結合できる
- 部分解除とfile全体操作が正しい
- 確認済み行をtheme対応で表示できる
- Git/PR状態とGitなし状態を適切なstorageへ保存する
- restart後に確実な状態だけを復元する
- main更新ごとのVSIX prereleaseを配布できる

## P2 編集・Git差分追従

### 目的

編集とGit revision変更に対して、未変更部分を維持しつつ変更部分だけを無効化する。

### 完了内容

- Range Mapping Engine
- Local Git Adapter
- zero-context diff parserとrevision間interval mapping
- rename、directory move、copy/add/deleteの保守的file-state transition
- branch・detached context resolverとGit状態監視
- append-only JSON Lines履歴
- edit、commit、branch切替、rename、delete、restartのtemporary Git統合試験

### 終了チェックポイント

- editの複数変更を正しく移動・分割できる
- remoteまたはroot URIからstable Repository IDを解決できる
- branch、detached HEAD、commit更新を安全に扱える
- renameは一意な場合だけ追従する
- whitespace/EOLは既定で変更扱い、設定時だけ無視する
- historyとcurrent stateが矛盾しない

## P3 diff editorとPR進捗

### 目的

ローカルbase/head比較を使い、GitHub接続前でもPR相当のdiff操作と進捗計算を完成させる。

### 現在の進捗

- T300 共通除外policy: 完了
- T301 PR差分ベース進捗calculator: 完了
- T302 仮想diff URIとimmutable content provider: 完了
- T303 diff editor両側の確認・解除: 完了
- T304 PR Progress Tree provider: 完了
- T305 Activity Bar、Current Context View、Status Bar、refresh/select context: 完了・PR #42でmain統合済み
- T306 diff操作から進捗UIまでのExtension Host試験: 完了・PR #45でmain統合済み
- PR #69 / Issue #67 follow-up: `PR69-R002`と`PR69-IFR001`のimmutable file-open/contract整合を同一batchで修正し、通常review・fix verification待ち

### 終了チェックポイント

- 仮想URIからcontext、file、filesystem semantics、side、immutable revisionを復元できる
- Local Git metadataとblobが同じruntime executable・timeoutを使用する
- process timeout時のpartial diagnosticと終了lifecycleを保持する
- original削除行とmodified追加行を確認・解除できる
- 置換を削除と追加として数え、GlobalをPR進捗へ混入させない
- 未確認、完了、除外、rename-only、binary/encoding対象外を分類表示する
- Activity Bar、Tree View、Status Barをruntimeへ接続する

## P4 GitHub PR連携

### 目的

GitHub接続を追加しつつ、認証・network・API障害がローカルレビューを停止させない構成にする。

### 現在の進捗

- T401 GitHub PR context resolver: 完了・main統合済み
- T402 local Git、PR files patch、base/head contentの3段差分取得fallback: 完了・main統合済み
- T403 GitHub metadata・diff cacheとoffline読込: 完了・PR #44でmain統合済み
- T404 永続PR context layer: 完了・PR #48でmain統合済み
- T405 Review Contexts ViewとPR管理UI: 完了・PR #54をmerge commit `11c2d517` でmain統合済み
- T406 GitHub障害・複数PR・closed PR統合試験: PR #71のreview closureを完了し、merge commit `96057f9e`でmainへ統合済み
- Issue #123: local branch HEADをeditor ownershipとして維持しつつ、identity remoteのconfigured upstream tracking revisionがexact commitとして存在する場合に限りPR revision同期targetとして利用する保守対応中

### 終了チェックポイント

- 認証sessionまたはpublic APIでPRを検出する
- local Git、PR patch、base/head contentの順で差分取得する
- tokenとsource本文を不要に保存・log出力しない
- open/closed/merged PRを保存し、表示layerを管理できる
- offline時は更新日時付きcacheを使用する

## P5 Global確認済みと理解率

### 目的

context確認状態とGlobalを同期し、PR進捗と分離した理解率を提供する。

### 現在の進捗

- T501 Repository Global State repository: 完了・main統合済み
- T502 Global mappingと表示優先順位: 完了・main統合済み
- T503 repository file列挙とGlobal集計候補: 完了・main統合済み
- T504 Global理解率の再計算基盤: 完了・main統合済み
- T505 Global Understanding View、Status Bar、Global layer設定UI: 完了・PR #43でmain統合済み
- T506 複数contextとGlobal集計の統合・Extension Host試験: 完了・独立review finding closureとexact-head CI `31981859602`成功後、PR #55をmerge commit `8dd8aacb`でmain統合済み

### 終了チェックポイント

- 確認・解除がcontextとGlobalへatomicに反映される
- 現在PR未確認変更をGlobalだけで確認済みにしない
- binary、invalid encoding、gitignore、生成物、user globを共通policyで除外する
- current valid non-empty lineだけで理解率を計算する
- 大規模集計をchunk化する
- PR進捗とGlobal理解率を別UIとして表示する

## P6 Gitなし対応と堅牢化

### 目的

fallback、履歴改変、storage障害、並行実行、大規模dataを含む初期版の受け入れ条件を閉じる。

### 現在の進捗

- T601 圧縮snapshotと非Git行追従: 完了・main統合済み
- T602 rebase・force-push回復: 完了・PR #49でmain統合済み
- T603 schema migration・破損隔離・回復: 完了・独立review finding closureとexact-head CI `31983927383`成功後、PR #53をmerge commit `8cbdaa55`でmain統合済み
- T604: PR #73をsquash mergeし、merge `64e47c590960a810a2439bd33f250ecbda9c41bf`、exact-head CI `32367553522` Greenでmainへ統合済み（Issue #72）
- T605: PR #75をsquash mergeし、merge `fb7df6ab79bb23ae16b43b61aa66ab743460be69`、exact-head CI `32376730329` Greenでmainへ統合済み（Issue #74）
- T606: PR #77をsquash mergeし、merge `2afa1b6a8299b2d25a1ef2c7186508028bbd5fb6`、exact-head CI `32432473407` Green、all reviews closedでmainへ統合済み。
- T607: PR #80をsquash mergeし、merge commit `3bba5defe32b7da134817492427e09c70c97beaf`でmainへ統合済み。性能workloadは`test:t607`のローカル手動検証専用とし、通常unit/CIでは実行しない。
- T609: PR #82をsquash mergeし、merge `477725632177f5c4fcbca5eb587644fdef06e4df`、exact-head CI `32565706538` Greenでmainへ統合済み。
- T610: normal finding NR001〜011を全件closedし、current-head focused Hostのinitial/restart/cleanupとexact-head CI `32643852094`がGreen。性能workloadはlocal-onlyでCIから除外済み。独立final reviewとmergeを残す。
- T608: T609・T610完了後に実施する。

### 終了チェックポイント

- Git未導入・非Gitでsnapshot diffが動く
- rebase・force-push後も証拠がある範囲だけ追従する
- migration backup、破損隔離、stale lock回復が動く
- multi-root、Remote SSH、Dev Containers、Codespaces境界を扱える
- 1万変更行規模でもUIを段階表示する
- 設計書21章の受け入れ条件を自動または明示的手動試験で証明する

## Phase間の依存関係

```mermaid
flowchart LR
    P0["P0 開発基盤"] --> P1["P1 ローカル行範囲管理"]
    P1 --> P2["P2 編集・Git差分追従"]
    P2 --> P3["P3 diff editorとPR進捗"]
    P3 --> P4["P4 GitHub PR連携"]
    P2 --> P5["P5 Global確認済みと理解率"]
    P4 --> P5
    P1 --> P6["P6 Gitなし対応と堅牢化"]
    P2 --> P6
    P3 --> P6
    P4 --> P6
    P5 --> P6
```

### CI・配布診断（#131 / #147・#152）
- 旧版の個別レビューは完了。子2件は[統合版](../reports/issue-131-pr153-t506-diagnostics-integration-20261222.md)のレビューと最終HEADのCIで判定する。親 #131 は実配布失敗時の診断を別途確認する。
- [通常レビューと引き継ぎ](../reports/issue-131-pr153-t506-diagnostics-normal-review-20261222.md)を記録。元の2件の独立判定を今回の統合判定に転用しない。
