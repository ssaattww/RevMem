# RevMem #103／PR #150：通常終了後の表示状態の復元に対する独立最終レビュー

**判定：`pass_with_held`。必須指摘0件、新規指摘0件。** Ubuntu の通常版 VS Code 1.130.0 で、同一プロファイル・単一フォルダーを使い、公開コマンドで変更した表示状態が通常終了を挟んで復元されることを確認した。異常終了時や元の報告者の端末まで保証する判定ではない。

## 判定対象

| 対象 | 識別子と根拠 |
| --- | --- |
| 独立レビュー初回・最終の凍結 HEAD（`reviewed_implementation_head`） | `b7555f3bc79f5258f532e3b5e3f33ecfc1b01ef4`、tree `4c0c1a213b873feb49f399c865514998a83d7bc2`。技術判定の対象はこの版のみ。 |
| 通常版 VS Code の CI を実行した版 | 凍結版の直接親 `1b342b2234cc19332c1e4a31e830c268bf8c2c6e`。親から凍結版への変更は報告書50行、タスク5行、フェーズ2行。製品・試験・ワークフローに差分なし。 |
| 比較範囲 | 本サイクルの起点 `815c79bca42ca92e0cb2b097d1b7227d0fc2b107`。確認時の[PR #150](https://github.com/ssaattww/RevMem/pull/150) の取り込み先は `main`、`1a25b982ae42490e9cb609108ac0372dad82d333`。 |

独立担当は `revmem103_final_independent_0114`。実装・修正・通常レビューに関与していない1名が1回実施し、再委任・再レビューの対象 HEAD はない。実施記録：`independent_workstreams / forbidden / single_agent / prohibited_by_review_lifecycle`（分割可能性／分割方針／実行形態／分割しなかった理由）。照合した bundle の SHA-256 は `439a5e4802e3afc393c481409582ea7bd554646cd476ec7a7039e3a909db5650`。`git bundle verify`、`git diff --check`、`bash -n test/vscode/normal-restart.sh` に成功。追加文中の相対リンク5出現はすべて凍結ツリー内の参照先と一致した。

## 通常終了を挟んで復元された根拠

[PR CI 51103044196：job 157803072495、step 38 の生ログ](https://github.com/ssaattww/RevMem/actions/runs/51103044196/job/157803072495#step:38:1) を独立担当が取得した。通常版 VS Code を2回起動し、各回で同じ公開コマンドを1回実行した結果は次のとおり。

| 起動 | 拡張ホスト PID | 実行モード | 操作後の `state.vscdb`：`selected` | `settingAtSave` | 設定ファイル |
| --- | ---: | --- | --- | --- | --- |
| 1回目 | 26171 | `production:true` | `false` | `true` | `cmp` でバイト一致 |
| 通常終了後の2回目 | 26740 | `production:true` | `true` | `true` | `cmp` でバイト一致 |

2回目に設定の既定値から初期化していれば、操作後の値は再び `false` になる。実際には別プロセスで `true` になったため、前回保存した `false` を復元した場合と整合し、既定値での初期化とは区別できる。[push CI 51103023105](https://github.com/ssaattww/RevMem/actions/runs/51103023105) も成功したが、この再起動試験は PR CI のみ。どちらも直接親の結果であり、凍結版・将来の報告コミットの CI 結果ではない。

## 独立再実行と確認範囲

凍結版ルートで、Node v24.24.0 標準のインメモリ変換を使い、既存の状態単体試験に **10件中10件成功**。ソースや生成先には書き込んでいない。

```sh
node --disable-warning=ExperimentalWarning --input-type=module -e "import {registerHooks,stripTypeScriptTypes} from 'node:module';import {readFileSync,existsSync} from 'node:fs';registerHooks({resolve(s,c,n){if(s.startsWith('.') && !s.endsWith('.ts') && c.parentURL && existsSync(new URL(s+'.ts',c.parentURL)))return {url:new URL(s+'.ts',c.parentURL).href,shortCircuit:true};return n(s,c)},load(u,c,n){if(u.endsWith('.ts'))return {format:'module',shortCircuit:true,source:stripTypeScriptTypes(readFileSync(new URL(u),'utf8'),{mode:'transform'})};return n(u,c)}});await import('./test/unit/global-layer-visibility-state.test.ts');"
```

この10件は保存値の復元、設定の優先順位、連続操作、購読位置、単一の保存失敗に対する補償とその後の操作に対する証拠。型検査、全件テスト、通常版 GUI の独立ローカル再実行ではない。実プロセス間の永続化は前節の CI が根拠となる。

| レビュー観点 | 結果 |
| --- | --- |
| 要件・設計・互換性 | 公開 PR の変更16パスと、凍結版で追加・更新した3文書を確認。README、破壊的変更記録、設定定義、設計は整合し、設定名・既定値は維持されている。 |
| 状態遷移・失敗時の挙動 | `workspaceState` の選択値・設定観測値、トグルと設定変更の直列化、購読後の再読込、失敗時の補償、元のエラーの伝達、後続操作を確認。 |
| 製品への組み込み | 公開コマンドと通常エディターの装飾は同じ状態を参照する。既存の単一・複数フォルダー実ホスト試験では、ファイルの存在・欠落、`.code-workspace`、Global のみ・Context と重複する範囲を区別した。複数フォルダーで通常版の再起動まで実証したという意味ではない。 |
| CI・権限・診断 | PR 限定の使い捨てランナー。提供元の鍵と署名済み索引で固定版を選び、パッケージ管理経由で導入。権限は `contents: read`。通常ユーザーで製品を起動し、sandbox の無効化や helper の手動権限変更はない。導入失敗時は専用ステップで失敗を記録し、復元成功とは判定しない。 |
| 証跡・引き継ぎ | 通常報告の原文 SHA、タスク・フェーズ、親の Skill-gap／feedback 分類、引き継ぎ、旧独立報告の保持を確認。公開 PR 本文にあった「通常版再起動未検証」は過去の記載であり、上記の PR CI を指すものではない。 |
| 図 | 今回変更された設計に照合対象の図はなく、対象外。 |

図を除く上記の各観点は `checked_no_finding`。判定を妨げる未探索項目はない。

## 指摘の処置と保留事項

- **R103-N1：解決。** CLI と製品実行ファイルが競合する候補選択を取り除き、製品実行ファイルを直接選択するようになった。旧 CI は起動失敗で、復元の証拠ではない。新しい PR CI は同じ製品経路で2回の起動に成功した。
- **IFR-01（Medium）：旧サイクルで解決済み。** キャッシュを先に変える保存先で書込みが失敗しても、別キーの保存に失敗値を引き継がない処理を再確認。旧通常指摘 **I01〜I04** の閉鎖記録も維持。新たな再発指摘・重大度の変更なし。必須対応は残っていない。

判定に残る保留は次の3点。

1. 保存失敗への**補償処理自体がもう一度失敗した場合**の保証。
2. **OS またはプロセスを強制終了した場合**の復元。
3. **元の報告者の端末**での再現・原因確認。

実ストレージ障害を注入する試験と、Windows 標準アカウントでの実製品再実行は、今回の根拠に含まない。これらの保証や元環境の原因特定が必要な場合は、通常終了後の復元と分けて扱う。

## 報告の保存とマージの境界

本書は独立判定の**管理上の証跡**。予約者 `review-enforcer`、予約 ID `revmem-103-pr150-normal-restart-final-20261223-v1`。凍結前は `metadata_only` であり、独立担当は予約ファイルが凍結ツリー・作業ツリーのどちらにも存在しないことを確認した。

保存方針は `deferred_attestation`（`report_attestation_allowed: true`）。凍結 HEAD を唯一の直接親として、予約した `reports/issue-103-pr150-normal-restart-independent-final-20261223.md` のみを追加する1コミットに限る。作成前の状態は `commit_pending` で、証跡コミットの SHA は未確定。作成後に親が親 SHA・差分パス・後続コミットがないことを照合し、証跡 SHA をブランチ外に記録する。証跡コミット自体は技術判定の対象ではない。さらにコミットが加われば完了扱いを解除し、通常の修正確認と同じ独立担当による変更部分の再確認が必要になる。最終公開 HEAD の PR CI と本人のマージ判断は別に行う。
