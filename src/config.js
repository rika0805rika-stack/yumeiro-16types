// サイト全体の設定。診断名・作成者名・色などはここだけを変えればOK。

/** 診断名 */
export const SITE_NAME = 'ゆめいろ16タイプ診断';

/** キャッチコピー */
export const SITE_CATCH = 'あなたの性格は、何いろ？';

/** トップの説明文 */
export const SITE_LEAD = '20問・約3分。直感でサクサク答えてね';

/** meta description */
export const SITE_DESCRIPTION =
  '20問・約3分でわかる、かわいい16タイプ性格診断。結果画像をシェアしてね。';

/** シェア時のハッシュタグ（# は付けない） */
export const HASHTAG = 'ゆめいろ16タイプ診断';

/** 制作者名（フッターのクレジット） */
export const CREATOR_NAME = '成田里佳';

/**
 * 公開URL（末尾の / なし）。例：'https://yumeiro.pages.dev'
 * OGP画像の絶対URLに使う。空のままなら、結果URLは開いているページのURLから作る。
 */
export const SITE_URL = 'https://rika0805rika-stack.github.io/yumeiro-16types';

/** 結果画像のファイル名の先頭（yumeiro-INFP.png） */
export const IMAGE_FILE_PREFIX = 'yumeiro';

/** 共通の色 */
export const COLORS = {
  bgGradient: ['#F3EEFB', '#FCEEF4', '#EAF4FB'], // ラベンダー → ベビーピンク → 水色
  card: 'rgba(255, 255, 255, 0.9)',
  buttonText: '#4A3F55', // 白文字だとコントラスト比が約2:1になるため本文色に
  buttonGradient: ['#E9A8C8', '#B9A8E6'],
  text: '#4A3F55',
  textSub: '#6E6379', // 仕様の #7A6F85 を、背景上でもコントラスト比4.5:1以上になるよう少し濃く調整
};
