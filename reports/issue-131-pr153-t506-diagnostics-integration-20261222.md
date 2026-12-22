# CI 診断と T506 を一緒に確認する（#131、子 #147・#152）

## 取り込み対象
[#153](https://github.com/ssaattww/RevMem/pull/153) に [#148](https://github.com/ssaattww/RevMem/pull/148) の履歴を取り込み、同じテストランナーに関わる二つの変更を一度に検証する。製品と配布設定は変更対象外。

| 子課題 | 期待する動作 | 確認箇所 |
|---|---|---|
| [#147](https://github.com/ssaattww/RevMem/issues/147) | リポジトリの初回読み込みが通知されたら T506 を続ける。通知が来なければ親ランナーが専用の子を停止する。 | T506 統合テスト、専用子の起動、必須 CI 契約 |
| [#152](https://github.com/ssaattww/RevMem/issues/152) | 短いログは全文、長い失敗ログは伏字・文字数上限を保ち先頭と末尾を残す。終了後の出力は含めない。 | 子プロセスの成功・失敗・タイムアウト・長い出力、分割 UTF-8 と遅着の境界 |

## 統合内容と原本
技術コミット `eadec636e5c02391b885b6ff515444a93ffd97f9`（tree `11c4a04cde62743e754896368e8b7b703ab91a55`）の第一親は #153 `35bbbffb`、第二親は #148 `b84c72a2`。main `cadb7975` との差分はテスト・ランナー4件、既存報告5件、進捗台帳2件。競合なし。

旧 #133 の [#132実装報告](issue-131-pr132-deterministic-gates-implementation-20260929.md) は blob `3a9e0669b7a998205559767632db1f0a72ec18db` のまま。[#153の既存審査](issue-131-pr153-independent-consolidated-20261222.md) は `fb0b84f7` の判定、[#147の元の審査](issue-147-independent-final-review-20261128.md) は `8d5239cf` の判定。旧報告5件はすべて元ブランチの blob と一致した。個別ブランチの判定・CI は統合版の判定とは区別する。

## 検証と残件
Linux（Node.js 24）で上記コミットの `npm run compile:test` 成功。T506 の統合4件、CI 契約19件、失敗診断5件の計28件が成功した。テストランナー間では `run-extension-host.ts` が `owned-extension-host-launch.ts` を使用する。Windows・実 VS Code Extension Host・配布はこのローカル検査の対象外。

統合版の通常レビューと独立レビューを新たに行い、最終公開HEADのPR CIで実 VS Code Extension Host と T506 専用ステップを確認する。親 [#131](https://github.com/ssaattww/RevMem/issues/131) の実際の配布失敗時の成果物確認は残件。統合対象の完了時に閉じる課題は子 #147 と #152 のみ。
