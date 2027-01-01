# 韓国語アプリ(korean-learning-app)の作業ルール

公開先: https://shoheikanaya-wq.github.io/korean-learning-app/
使う人: 章平と母(70代)の2人。発音と会話の練習用。作りはシンプルに保つ。

## 週1回の自動更新(フレーズを3つ足す)

1. `lessons.js` `lessons-extra.js` `lessons-weekly.js` を読み、どれとも重ならないフレーズを3つ考える
2. カテゴリは次の順で、件数が少ないものから足す: daily → travel → business → beginner → intermediate。これらがそろったら advanced → super
3. 形式は7項目の配列: `[場面, 韓国語, カタカナ, 抑揚, 日本語, 会話A, 会話B]`
   - 抑揚は空文字 `''` にする(画面では矢印を出さない方針)
   - カタカナは1種類の読みやすい表記(小さい字や記号を使わない)
   - 会話A・Bは、その一言を使う短いやりとり
4. `lessons-weekly.js` の「▼▼」と「▲▲」の印の間に `add('カテゴリ', [ ... ]);` で追記する(前の回の add の下に足していく)
5. 確認: `node -e "global.window={};require('./lessons-weekly.js')"` がエラーなく通ること
6. 変えてよいのは `lessons-weekly.js` だけ。ほかのファイルは変えない
7. コミットして main に push する(データを足すだけなので承認は不要)。メッセージ例: `韓国語 週次更新: daily に3フレーズ追加 (YYYY-MM-DD)`
8. 画面やプログラムを変える必要が出たら、push せずにやめて、終わりのまとめに書く

## 画面やプログラムを変えるとき(手作業のとき)

- 版番号は `update-banner.js` の `APP_VERSION` と `index.html` の「Ver.」をそろえて上げる。上げ方は大幅/通常/ちょこっとの3段階
- `sw.js` の `CACHE` の番号も1つ上げる
- 確認: `python3 -m http.server 8765` を動かしてから `node tests/learning-flow.test.cjs` が PASS すること
- 母が使っているアプリなので、画面の変更は章平に一言伝えてから反映する
- 例外: 定期タスク「アプリ改良」の小さな改良は、一言を待たずに反映してよい(2027-01-01 章平が決めた)。定期タスクの指示文の「自動で反映してよい条件」をすべて満たすときだけ。大きな作り変えと、ボタンの場所や練習の流れが変わるものは、今までどおり章平が決める
