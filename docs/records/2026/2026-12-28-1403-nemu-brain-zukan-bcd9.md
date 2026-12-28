# リポジトリ図鑑にネムの脳を組み込む（作りかけ）

- 日時：2026-12-28 14:03 JST
- 作業キー：branch-feature-nemu-brain-zukan
- Issue：なし
- 領域：管理の仕組み
- AI：claude

<!-- 自動：ここから（dev.mjs record が書き直す。手で直さない） -->
- ブランチ：`feature/nemu-brain-zukan`
- 基準：`d838ede`（origin/main との分かれ目）
- 変わった場所：tools/repo-zukan（7）（コミットしていないもの 7 件）
- 領域の仕様：tools/kit/README.md
- 試験（`dev.mjs test` が残したもの。動かしていないものは通ったことにしない）：
  - 選ばれたが動かしていない：軽いチェック
- 状態：作業中（最終保存 2026-12-28 14:03 JST）
<!-- nemu-tests: [] -->
<!-- 自動：ここまで -->

## 目的

本人の頼み（2026-12-28）：「ネムの脳図鑑」をリポジトリ図鑑の中に組み込む。部品を押すと、中でどう動くか（意思の決まり方、昔の記憶の選ばれ方など）が分かるようにする。

## 判断と理由

- 範囲の列に「ネムの脳」を足し、脳の絵を別のファイル（`brain.js`・`brain.css`）で描く。領域の図とは形が違い、`index.html` に混ぜると読みにくくなるため。
- 説明の文は `brain.json` に手で書き、段ごとに根拠の文（`proof`）を付けた。数・一覧・昔の話は `brain.mjs` が NEMU-Lab のコードから読む。画面に数を書き写すと、コードが変わったときに古くなるため。
- 計算の式だけは `brain.js` に写した。元の式の文を `brain.json` の `formulas` に並べ、NEMU-Lab から消えたら「気をつけるところ」に出す。
- 本人に「画面って何？」と聞かれたので、部品の名前を「作業のようす」に変えた。

## 問題と原因

前に作った単独の図鑑では、ほめられると「信頼」も動くと書いていた。コードで動くのは「喜び」（と少しの「照れ」）だけだったので、`brain.json` で直した。

## 確かめたこと

- `build.mjs` で 5 つのリポジトリから `data.json` を作れた。根拠が見つからないという知らせは 0 件。
- 幅 1360 の明るい画面で、脳の絵と 14 の部品の画面を開き、エラーと横のはみ出しがなかった。
- 12 部品のボタンを順に押し、つまみを両端まで動かして、画面に NaN・undefined が出なかった。
- `node --test tools/dev/tests/repo-zukan.test.mjs` は 15 件が通った（この変更の前からある試験）。

## 未検証・未解決

- 新しいファイルの試験はまだ 1 つも書いていない。`dev.mjs test`・`done` も動かしていない。
- 最後に直した分（リンクの色、「作業のようす」の位置、はじめに選ばれている例など）は、画面で見ていない。
- スマホの幅と暗い画面は見ていない。
- 耳の図にある「〜だけど」が「まだ続きそう」に入るかを、`hear/words.rs` の `ending` で確かめていない。
- 部品の中から「戻る」を押したあと、もう一度「ネムの脳」に入ると、前に見ていた部品が開くことがある。脳の絵から始めるほうが合うかは決めていない。
- claude.ai の図鑑のページは、まだ前のまま。

## 次の再開地点

1. `tools/repo-zukan/brain.js`・`brain.json`・`brain.mjs`・`brain.css` を読む。
2. `node tools/repo-zukan/build.mjs <Git の外の data.json>` で作り、`node tools/dev/dev.mjs zukan` で `#brain`・`#brain-old` などを、幅 390 と暗い画面でも見る。
3. `tools/dev/tests/repo-zukan.test.mjs` に、`brain.mjs` の読み取り・根拠が消えたときの知らせ・`serve.mjs` が返すファイルの試験を足す。
4. `tools/repo-zukan/README.md` に「ネムの脳」の範囲と、`brain.json` の直し方を書く。
5. `node tools/dev/dev.mjs test`・`done` を通して PR を作る。`tools/` は検査にあたるので、マージは本人がその PR を名指しで認めたときだけ。
6. claude.ai の図鑑のページを、`index.html`・`brain.js`・`brain.css`・`data.json` で新しくする。
