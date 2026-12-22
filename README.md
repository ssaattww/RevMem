# Review Range Tracker

Review Range Tracker は、VS Code 上で「どの行まで確認したか」を記録し、コードレビューやコード理解の進捗を見えるようにする拡張機能です。

確認済み状態は現在の PR / branch / workspace などの **Context** と、repository 全体で共有する **Global** の両方へ保存されます。VS Code 1.125.0 以上が必要です。

## 現状できること

- 選択した行、カーソル行、ファイル全体を確認済み / 未確認にできます。
- 確認済み行をエディタ上でグレー表示し、ガターや Overview Ruler にも表示できます。
- PR の変更行について、ファイルごとの確認進捗を **PR Progress** で確認できます。
- repository やフォルダーの理解状況を **Global Understanding** で確認できます。
- PR / branch / workspace ごとの確認状態を **Review Contexts** で切り替えて管理できます。
- Git の HEAD 変更やファイル編集後も、変更されていない行は可能な範囲で確認済み状態を引き継ぎます。
- Git 管理外のファイルや Remote / UNC 上のファイルにも対応します。

### 全体像

```mermaid
flowchart LR
    E["通常エディタ / PR diff"] --> C["確認済みにする / 解除する"]
    C --> CTX["Current Context の確認状態"]
    C --> G["Global の確認状態"]

    CTX --> D["エディタ装飾"]
    G --> D
    CTX --> P["PR Progress"]
    G --> U["Global Understanding"]

    R["Review Contexts"] --> CTX
    R --> P
```

## インストール方法

Marketplace ではなく VSIX で配布しています。

1. GitHub Releases から最新 Release の `review-range-tracker-<version>.vsix` をダウンロードします。
2. VS Code の拡張機能ビューで `...` を開き、**VSIX からのインストール...** を選びます。
3. ダウンロードした VSIX を指定します。

CLI からインストールする場合は次を実行します。

```powershell
code --install-extension review-range-tracker-<version>.vsix
```

更新時も、新しい VSIX を再インストールしてください。

## 使い方

1. VS Code で対象ファイルを開きます。
2. 確認した行を選択するか、対象行にカーソルを置きます。
3. 右クリックメニューまたはコマンドパレットから **Review Range: 選択範囲を確認済みにする** を実行します。
4. 解除する場合は **Review Range: 選択範囲の確認済みを解除する** を実行します。
5. ファイル全体を対象にする場合は、ファイル全体の確認 / 解除コマンドを使用します。実行前に確認ダイアログが表示されます。
6. Activity Bar の **Review Range** から、Context、PR 進捗、Global 理解率を確認します。

複数 selection がある場合はまとめて処理され、重複・隣接する範囲は正規化されます。

## 4つの View

| View | 役割 |
| --- | --- |
| **Current Context** | 現在選択されている PR / branch / workspace context を表示します。再計算や context の選び直しもここから行えます。 |
| **PR Progress** | 選択中 PR の変更ファイルと確認進捗を表示します。ファイルから PR diff を開くほか、working tree 上の実ファイルを開くこともできます。 |
| **Global Understanding** | repository / folder 単位の理解状況を表示します。folder scope は開始・停止・再開できます。 |
| **Review Contexts** | 現在の PR / branch、保存済み open / closed / merged PR、workspace context を管理します。GitHub PR の再検出、GitHub 再接続、cache 更新、PR layerの設定切替、diff 表示などを行えます。レイヤーの表示への反映には[制限](#レイヤーの切り替え)があります。 |

## 確認済み状態の考え方

### Context と Global

確認操作は、現在の Context と repository 単位の Global 状態へ一緒に反映されます。

- **Context**: 「この PR / branch / workspace で確認した」という状態です。
- **Global**: 「この repository で既に理解済み」という横断的な状態です。

通常エディタでは、現在の Context の確認済み表示に、Global の確認済み表示を重ねられます。

### レイヤーの切り替え

ここでいう**レイヤー**は、確認済みの行をグレー表示するときに使う情報のまとまりです。
「今回の Context で確認した行」と「Global に記録されている確認済みの行」を分けて考えます。
**レイヤーをOFFにすることと、確認済みを解除することは別の操作です。**

| 種類 | 操作する場所 | 切り替わるもの |
| --- | --- | --- |
| **Globalレイヤー** | Global Understanding のタイトル欄、またはコマンドパレットの **Review Range: Global確認済みレイヤーを切り替え** | 通常エディタへGlobalの確認済み表示を重ねるかどうか。設定 `reviewRange.showGlobalReviewed` と同じ切り替えです。 |
| **PRレイヤー** | Review Contexts のPR項目で **PR layerを切り替え** | そのPRのON/OFF設定と、一覧の `Layer: ON` / `Layer: OFF` 表示。**現在は行のグレー表示への反映が未対応です。** |

#### GlobalをOFFにすると、何が変わるか

たとえば、通常エディタで開いたファイルの1〜5行目がGlobalでは確認済みで、現在のブランチでは2〜3行目だけが確認済みだとします。ファイルの内容と保存済み状態が一致している場合、表示は次のようになります。

| 行 | GlobalがON | GlobalがOFF |
| --- | --- | --- |
| 1行目・4〜5行目（Globalだけで確認済み） | グレー表示 | グレー表示しない |
| 2〜3行目（現在のContextでも確認済み） | グレー表示 | グレー表示のまま |

GlobalをOFFにすると、他の作業で確認した範囲を重ねず、現在のContextでの確認状況に集中できます。現在のContextでも確認済みの行は、GlobalをOFFにしてもグレーのままです。
切り替え自体は確認済み範囲を削除せず、PR進捗やGlobal理解率の集計対象・計算方法も変更しません。再びONにすると、その時点で有効なGlobalの確認済み表示を重ねます。
なお、現在のPRでまだ確認していない変更行は、GlobalがONでも、Globalの情報だけを理由に確認済み表示にはなりません。

#### PRレイヤーの現在の制限

PRレイヤーはPRごとの表示設定ですが、現在の実装は設定の保存と一覧表示の更新までです。通常エディタやPR diffの行表示には接続されていないため、**OFFにしても、そのPRの確認済み行を非表示にはできません。** 明示的な設定がない場合は、openのPRがON、closed・mergedのPRがOFFになり、手動で切り替えた設定は保存されます。
どちらの切り替えも、Current Contextで確認操作の対象を選び直す操作や、Global Understandingのフォルダー収集を停止する操作とは別です。

### ファイルが変わった場合

Git 管理下では、branch や HEAD が変わったときに commit 間の差分を使って確認済み範囲を移します。

- 変更されていない行は可能な範囲で引き継ぎます。
- 一意に判定できる rename / move は同じファイルとして追従します。
- 変更行や対応が曖昧な行は、確認済みとは扱いません。

Git 管理外の workspace ファイルでは、圧縮 snapshot と行差分を使って再起動後も追従します。snapshot が利用できない場合や対応が曖昧な場合は、保守的に未確認へ戻します。

Git 管理下のファイルは workspace の内外を問わず Git context を優先します。Git 管理外で workspace 外のファイルは external-file context として保存します。Remote workspace や UNC では authority を含む URI を使って識別します。

## PR をレビューする

Current Context で PR context を選択すると、その選択が通常エディタの確認操作と装飾へ反映されます。Review Contexts では保存済み PR の管理や PR diff の表示を行えます。

PR Progress は repository 全体ではなく、対象 PR に含まれる変更ファイルだけを集計します。ファイルを開くと、RevMem が管理する canonical PR diff を diff editor で表示し、通常エディタと同じ確認状態を共有します。

### PR diff の選択単位

`reviewRange.prDiffSelectionMode` で、PR diff 上の確認単位を切り替えられます。

| 値 | 動作 |
| --- | --- |
| `side` | 既定値。選択した original / modified 側だけを確認対象にします。 |
| `block` | 選択した変更行が属する変更ブロック全体を対象にし、存在する original / modified 両側へ展開します。 |

```mermaid
flowchart LR
    S["PR diff で変更行を選択"] --> M{"prDiffSelectionMode"}
    M -->|"side"| A["選択した側だけ"]
    M -->|"block"| B["変更ブロック全体"]
    B --> O["original 側"]
    B --> N["modified 側"]
```

`block` は RevMem が管理する PR diff の選択操作にだけ適用されます。通常エディタ、任意の VS Code diff、ファイル全体の確認 / 解除には適用されません。

## Global Understanding

Global Understanding は、repository や folder の「どこまで理解済みか」を確認するための View です。

folder ごとに scope を開始・停止・再開できます。停止した scope は自動では再開しません。より深い folder scope を、開いたファイルに応じて自動開始したい場合は `reviewRange.globalUnderstanding.autoStartDescendants` を有効にします。

PR Progress と Global Understanding は同じ除外設定 `reviewRange.exclude` を使用します。

除外対象のファイルでも、通常エディタでは確認済みにして状態を保存できます。ただし、PR Progress と Global Understanding の集計には含まれません。

## 保存と履歴

確認状態は対象に応じた VS Code の拡張保存領域へ保存され、VS Code の再起動後も復元されます。

確認 / 解除、context 作成、Git revision mapping などの履歴は JSON Lines 形式で保存します。現在、履歴を閲覧・検索・export する専用 UI はありません。

## 設定

| 設定 | 既定値 | 内容 |
| --- | --- | --- |
| `reviewRange.prDiffSelectionMode` | `side` | PR diff の確認単位を `side` / `block` から選びます。 |
| `reviewRange.showGlobalReviewed` | `true` | Global 確認済み範囲を通常エディタへ重ねて表示します。 |
| `reviewRange.ignoreWhitespaceChanges` | `false` | 空白だけの編集を確認済み範囲の追従で無視します。 |
| `reviewRange.ignoreEolChanges` | `false` | 改行コードだけの編集を確認済み範囲の追従で無視します。 |
| `reviewRange.showGutterIcon` | `false` | 確認済み行のガターアイコンを表示します。 |
| `reviewRange.showOverviewRuler` | `false` | 確認済み範囲を Overview Ruler に表示します。 |
| `reviewRange.diagnostics.detailed` | `false` | 詳細診断を有効にし、再計算理由・処理段階を Review Range Output と進捗 tooltip へ表示します。通常・詳細のいずれも対象ファイル名/パスは出力しません。 |
| `reviewRange.exclude` | `**/.git/**`、`**/node_modules/**`、`**/bin/**`、`**/obj/**`、`**/dist/**`、`**/build/**` | PR 進捗と Global 理解率の集計対象から除外する glob 配列です。有効な配列は既定値を上書きし、空配列では binary と `.git` 以外を再包含します。 |
| `reviewRange.maxSnapshotFileSizeBytes` | `5242880` | Git 管理外ファイルの 1 snapshot で許可する圧縮後の最大 byte 数です。 |
| `reviewRange.globalUnderstanding.autoStartDescendants` | `false` | 開いたファイルより深い Global Understanding scope を自動開始します。停止済み scope は再開しません。 |



## 現在の制限

- `reviewRange.showGutterIcon` を有効にすると、確認済み行のガターをクリックしても、ブレークポイントを追加できない場合があります。背景とホバーでの確認済み表示は、アイコンを無効にしても使えます。
- untitled editor は確認対象にできません。
- 履歴は保存されますが、専用の履歴 UI はありません。
- binary、無効な文字 encoding、`.git` 配下、`reviewRange.exclude` の対象などは PR Progress / Global Understanding の集計対象外です。
- UNC access は VS Code の `security.restrictUNCAccess` と `security.allowedUNCHosts` に従います。拡張機能から制限を迂回しません。
- Git / GitHub / storage の取得や保存に失敗した場合、不確実な結果を確認済みとして採用しません。

実装中タスクや既知課題の詳細は [tasks/tasks-status.md](tasks/tasks-status.md) を参照してください。

PR Progress の refresh 診断では、operation/generation と `repository=repo-N`、`branch=branch-N`、`pullRequest=pr-N`、`context=context-N`、`snapshot=snapshot-N` によって、検証済み選択から登録・Progress・Tree 公開までを追跡できます。未検証の対象は省略されます。alias は実行中の owner 内だけで有効で、完了・取消時に対応表を破棄し、別更新では同じ対象にも新しい参照を発行します。通常・詳細とも、生の repository/branch/PR番号/URL/revision/context/file/path、source/diff、例外文や秘密値を出力しません。

PR Progress の refresh 診断では、operation/generation と `repository=repo-N`、`branch=branch-N`、`pullRequest=pr-N`、`context=context-N`、`snapshot=snapshot-N` によって、検証済み選択から登録・Progress・Tree 公開までを追跡できます。未検証の対象は省略されます。alias は実行中の owner 内だけで有効で、完了・取消時に対応表を破棄し、別更新では同じ対象にも新しい参照を発行します。通常・詳細とも、生の repository/branch/PR番号/URL/revision/context/file/path、source/diff、例外文や秘密値を出力しません。

## 開発・検証

開発には Node.js 24 を使用します。

```powershell
npm ci
npm run build
npm run typecheck:contracts
npm run validate:architecture
npm run validate:architecture:negative
npm run lint
npm run test:unit
npm test
```

VSIX をローカルで作成する場合は次を実行します。

```powershell
npm run package -- --pre-release --out artifacts/review-range-tracker-0.0.1-pre.vsix
```

pull request の検証では、PR の current HEAD と `head_sha` が一致する成功済み CI run の `review-range-user-validation-<version>` artifact を使用します。

artifact には次が含まれます。

- `review-range-tracker-<version>.vsix`
- 同じ version の tracked source ZIP
- version の解決元、分岐点、HEAD を記録した `version.json`

CI 用 version は、分岐元 main の公開版と PR HEAD の先頭 7 桁を組み合わせます。詳しい規則は [source layout / CI VSIX design](doc/design/source-layout-and-ci-vsix-version.md) を参照してください。

## 詳細仕様

- [VS Code Review Range Tracker 設計](doc/design/vscode-review-range-tracker-design.md)
- [PR diff の確認単位切替](Design/pr-diff-selection-mode.md)
- [Operation diagnostics / refresh scheduling](doc/design/operation-diagnostics-and-refresh-scheduling.md)
- [Source layout / CI VSIX version](doc/design/source-layout-and-ci-vsix-version.md)
- [タスク状況](tasks/tasks-status.md)
