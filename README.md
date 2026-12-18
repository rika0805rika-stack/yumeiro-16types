# ゆめいろ16タイプ診断

16の性格タイプを「16の色」にたとえた、パステル・ゆめかわな性格診断です。
20問・A/Bの2択・約3分。スマホでURLを開けばその場で遊べて、結果を画像やリンクでシェアできます。

<p>
  <img src="docs/screenshot-top.png" width="260" alt="トップ画面。16色のパステルの丸と「診断をはじめる」ボタン">
  <img src="docs/screenshot-result.png" width="260" alt="結果画面。タイプの色の丸、タイプ名、4つの指標の割合バー">
</p>

## できること

- 20問に答えると、16タイプのどれかと4つの指標の割合（20%刻み）がわかる
- 結果画面：タイプの色・タイプ名・キャッチコピー・割合バー・魅力／気をつけたいところ／元気になるヒント
- 結果画像（1080×1350 PNG）の保存、画像付きシェア（対応端末のみ）、X・LINE・リンクコピー
- 結果URL（`/?r=INFP&s=20-40-0-20`）を開くと「お友だちの結果」を表示
- 前回の結果を端末に保存（localStorage。回答の中身は保存しない）
- サーバーなし・外部通信は Google Fonts のみ

## 必要なもの

- Node.js 20 以上（開発時は v26 で確認）

## ローカルでの起動

```bash
npm install
```

```bash
npm run dev
```

ブラウザで http://localhost:5173 を開きます。

## テスト

```bash
npm test
```

Vitest で次を確認します。

- 判定：20問の全回答パターン（2^20 = 1,048,576通り）で、多く選んだ側がタイプになり、割合が正しいこと
- 結果URL：正しい値は復元でき、おかしな値（タイプと割合の矛盾・20%刻みでない値など）は弾くこと
- タイプ解説：文字数などのルール（キャッチコピー25字以内、説明40〜60字、NGワードなし）
- 禁止ワードがソースのどこにも含まれていないこと

## ビルド

```bash
npm run build
```

`dist/` に公開用のファイルができます。`npm run preview` で本番と同じ状態を確認できます。
相対パスでビルドするので、ドメイン直下でもサブパス（GitHub Pages）でもそのまま動きます。

## 公開方法

公開する前に、`src/config.js` の `SITE_URL` に公開URLを入れてください（OGP画像の絶対URLに使います）。

### Cloudflare Pages

1. GitHub にリポジトリを作ってプッシュする
2. Cloudflare ダッシュボード → Workers & Pages → Create → Pages → Git に接続
3. ビルド設定：フレームワーク「なし」、ビルドコマンド `npm run build`、出力ディレクトリ `dist`
4. デプロイ後の URL（例：`https://yumeiro.pages.dev`）を `SITE_URL` に入れて、もう一度プッシュ

### GitHub Pages

1. GitHub にリポジトリを作ってプッシュする
2. Settings → Pages → Source を「GitHub Actions」にする
3. 「Static HTML」ではなく、`npm ci && npm run build` を実行して `dist` を公開するワークフローを追加する
   （GitHub が提案する「Deploy static content」のワークフローで、`path` を `dist` にし、その前にビルドの手順を足す）
4. 公開URL（例：`https://ユーザー名.github.io/リポジトリ名`）を `SITE_URL` に入れて、もう一度プッシュ

## 文言・色・診断名の変え方

| 変えたいもの | 触るファイル |
|---|---|
| 診断名・キャッチコピー・説明文・ハッシュタグ・制作者名・公開URL | `src/config.js` |
| 背景・ボタン・文字などの共通の色 | `src/config.js` の `COLORS` |
| 質問文・選択肢 | `src/data/questions.js` |
| タイプ名・色の名前・タイプの色・解説文 | `src/data/types.js` |
| 結果画像のレイアウト | `src/resultImage.js` |
| 見た目（余白・角丸・動き） | `src/styles/main.css` |
| サイト共通のOGP画像 / ファビコン | `public/ogp.png` / `public/favicon.svg` |

`src/config.js` を変えると、ページの `<title>`・meta description・OGP のテキストにも自動で反映されます。
解説文を変えたら `npm test` で文字数ルールを確認できます。

## 仕様からの調整メモ

- **メインボタンの文字色**：仕様の白文字だとコントラスト比が約2:1になるため、本文色 `#4A3F55` に変更（4.6〜5.1:1）
- **補足の文字色**：`#7A6F85` だと背景グラデーション上で約4.2:1になるため、`#6E6379` に変更（背景上で4.9:1以上）
- **タイプの色**：見分けにくかった組み合わせをパステルの範囲で微調整
  - INTJ `#A9A6D9`→`#A8A3DA` / ENTJ `#F2A7A7`→`#F0A09C` / INFJ `#C9B6E4`→`#C6B9EA` / INFP `#F7C5D9`→`#F9CFE0`
  - ENFP `#F9B0A0`→`#FAB596` / ESFJ `#F4B6C2`→`#F3AEC4` / ISFP `#E3C1E6`→`#E6BEE3` / ESTP `#9FD8EF`→`#9DDCEC`

## フォルダ構成

```
index.html            … ページの骨組み（title・OGP は config.js から差しこみ）
public/               … ogp.png・favicon.svg・robots.txt
src/main.js           … 画面の切り替え（トップ・質問・演出・結果・タイプ紹介）
src/config.js         … 診断名・作成者名・共通の色など
src/diagnosis.js      … 判定と割合の計算・結果URLの検証
src/share.js          … シェア・結果URL・コピー
src/resultImage.js    … 結果画像の描画（Canvas API）
src/storage.js        … localStorage（try/catch付き）
src/data/questions.js … 質問
src/data/types.js     … 16タイプ
src/styles/main.css   … スタイル
docs/                 … README 用のスクリーンショット
```
