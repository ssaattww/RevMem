# #103：通常の VS Code を閉じて開き直した後の表示選択

[Issue #103](https://github.com/ssaattww/RevMem/issues/103) ／ [PR #150](https://github.com/ssaattww/RevMem/pull/150)。同じフォルダーを開き直したとき、拡張機能は前回の表示選択を復元し、共有設定ファイルを書き換えないかを検証した。**Ubuntu の通常版 VS Code で確認済み。通常レビューは合格、残る必須指摘は0件。** 今回の独立最終レビューと本人のマージ判断はこれから。

- 技術対象：[1b342b22](https://github.com/ssaattww/RevMem/commit/1b342b2234cc19332c1e4a31e830c268bf8c2c6e)（tree `da5b91a6f8bcc9476cbab4e9c86866842d6a4775`）。`task/issue-103-keep-workspace-settings-unchanged` → `main`。
- [設計](../doc/design/issue-103-workspace-setting-readonly.md)と[製品実装の記録](issue-103-pr150-implementation-20261128.md)が根拠。11月の[独立最終レビュー](issue-103-pr150-independent-final-review-20261128.md)以後の技術差分は、CI と試験スクリプトの2ファイルのみ（92行追加）。製品の保存処理は変えていない。

## 同一の通常レビュアーによる指摘と閉鎖

1. 初版 `5af216aa`。必須指摘 **R103-N1**：試験スクリプトが通常版実行ファイルと同名の CLI の両方を見つけ、正規構成で1回目の起動前に停止する。製品本体を厳密に選び、両者が同居する試験を追加する必要があった。
2. 修正版 `32f00a17`。製品本体だけを選択し、両者の同居、実行不可、CLI のみの3条件を確認して R103-N1 を閉鎖。ただし[実際の PR CI](https://github.com/ssaattww/RevMem/actions/runs/51099351557)は非 root の Electron が標準ランナーの環境で起動できず失敗した。ここでは状態の復元を検証できていない。
3. 技術対象版 `1b342b22`。使い捨てランナーで、Microsoft の署名付き索引とパッケージのダイジェストを検証して固定版を導入し、通常ユーザーで正規の製品を起動するようにした。レビューで起動経路を確認し、次の実行結果で残る検証を閉鎖した。

## どの値が復元されたか

[PR CI のジョブ・ステップ38](https://github.com/ssaattww/RevMem/actions/runs/51103044196/job/157803072495#step:38:1)。
専用プロファイルと単一フォルダーを2回とも使用し、通常版 VS Code 1.130.0 とビルド済み拡張機能で、公開コマンドを各起動につき1回実行して正常終了した。

| 起動 | 拡張ホスト PID | 起動後に切り替えた結果（selected） | 保存時の設定値 | 設定ファイル |
| --- | ---: | --- | --- | --- |
| 1回目 | 26171 | false | true | 元と同一バイト |
| 2回目 | 26740 | true | true | 元と同一バイト |

設定の既定値は2回とも true。もし2回目にその値から初期化し直していたら、同じ切り替え操作の後は false になる。実際は true になり、前回選んだ false を引き継いだと判別できた。各行の製品モードと設定不変の判定は `production=true`、`settingsBytesUnchanged=true`。[push CI](https://github.com/ssaattww/RevMem/actions/runs/51103023105) も成功したが、通常再起動の試験は PR 側のみ。両方とも技術対象版の証跡であり、この記録を加えた後の CI 結果ではない。

## 親担当の判断と次の工程

- 強制終了、保存失敗後の補償処理自体の失敗、実際の報告者端末は未検証。今回の結果は、元の端末で発生した事象の原因特定ではない。
- 親担当の判断：今回の問題は通常版を Ubuntu の標準ランナーで起動する構成差。既存の再起動試験・CI に対策を組み込んだため、新たな汎用スキルや外部フィードバック台帳の変更は不要。組織全体での反復有無を評価したものではない。
- 本記録とタスク・フェーズの3件は文書のみ。作成時の状態は `commit_pending`、`technical_head` と `administrative_parent` はともに `1b342b2234cc19332c1e4a31e830c268bf8c2c6e`。隔離環境で検証可能（`local_execution_available`）。非公開の記録コミットは同じ通常担当による差分限定の再確認へ渡す。
- その後、親担当が新しい独立サイクルの予約をメタデータとして一度だけ確保し、全資料が揃った正確な HEAD・tree を凍結して別の担当へ渡す。11月の予約・報告は履歴として保持する。新しい独立報告ファイル・判定・マージ承認はここでは作らない。

## 通常レビュアーの実 CI 確認原文

以下は同一担当から受領した閉鎖記録の原文。SHA-256: `2cbe91b8b4951a533c98c151326fd2aa2f6ca4d4baaaa6b1090d1dd0e96000c9`。

<details>
<summary>原文を開く</summary>

````text
# #103 / #150 通常レビュー・実CI閉鎖（2026-12-23 JST）
技術判定 GO、通常レビュー必須0。独立最終レビューは別ゲート。対象1b342b2234cc19332c1e4a31e830c268bf8c2c6e、対815c79bc差分はCI＋通常再起動試験2ファイル92追加のみ。製品に変更なし。GitHubコネクタで該当SHAのPR CI 51103044196 / push CI 51103023105 success を再取得し、PR job 157803072495 の生ログを直接確認。VSCode 1.130.0 Production 拡張ホスト PID26171/26740、workspaceStateのselected false→true、settingAtSave=true・settingsBytesUnchanged=true が両方に記録された。証明範囲は同じ単一フォルダを通常終了して起動し直したUbuntu実製品。OS強制終了、保存失敗後の補償自体が失敗するケース、報告者端末は対象外。push側では該当試験は実行されない。実装修正・push・PR変更なし。
凍結前の不足: 旧11月の独立報告・予約は当時のHEADの履歴であり、通常再起動は未実施と書かれている。今回の差分後の通常集約記録、タスク・フェーズ記録、親のSkill-gap判断・feedback分類、通常引継ぎが現在の技術HEADにはない。既存#146先例と同様に次の最小3ファイルで対応できる。
1. reports/issue-103-pr150-normal-restart-20261223.md を新規作成し、上記実証、R103-N1と旧CI→v3の閉鎖、失敗した試験を含む経過、証跡リンク（技術SHAとjob）、残る3事項・非対象、通常引継ぎ先、親のSkill-gap/feedback判断を集約する。旧独立報告は変更しない。親が事実認定できれば通常報告内に「no skill action needed、今回判明したLinux製品起動要件はCI自体に反映済み；再利用すべきfeedbackがなければ新規ledgerなし」の旨を記載。所属組織全体の反復事例の有無までは本レビューの証明範囲外。
2. tasks/tasks-status.md はprogress-sync-manager経由で#103通常検証閉鎖／独立未完了／merge未承認と報告リンクを記録。
3. tasks/phases-status.md も同じ状態・証跡に同期。統合記録で通常handoffが満たせれば別YAML・新規Issue・追加PRは不要。
3ファイル差分のみを確認、repoのMarkdown/リンク/整合性ゲート、別commitで同じ通常担当による差分限定再確認。独立最終はreview-enforcerがreport-output-manager予約専用で新たな独立サイクルのID/pathを一度だけ事前確保（例 reports/issue-103-pr150-normal-restart-independent-final-<UTC時刻>.md、予約はメタデータだけ、実ファイル作成なし）。既存旧予約ID・旧独立報告を上書きしない。全非最終資料がそろったHEAD＋treeを凍結し、別担当が対象と実CI証跡を検証。報告用コミットを加えた場合、この技術HEADのCIをその後のHEADのCI成功とはしない。独立通過後のattestationは予約パス限定とし、その後のhead固有CI・本人マージ判断は別。
````

</details>
