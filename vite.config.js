import { defineConfig } from 'vite';
import { SITE_NAME, SITE_CATCH, SITE_DESCRIPTION, SITE_URL } from './src/config.js';

// index.html の %SITE_NAME% などを config.js の値に置きかえる
function injectConfig() {
  const values = {
    SITE_NAME,
    SITE_CATCH,
    SITE_DESCRIPTION,
    PAGE_TITLE: `${SITE_NAME}｜${SITE_CATCH.replace(/[、,]/g, '')}`,
    OGP_IMAGE: SITE_URL ? `${SITE_URL}/ogp.png` : 'ogp.png',
    OG_URL_TAG: SITE_URL ? `<meta property="og:url" content="${SITE_URL}/" />` : '',
  };
  return {
    name: 'inject-config',
    transformIndexHtml(html) {
      return html.replace(/%(\w+)%/g, (m, key) => (key in values ? values[key] : m));
    },
  };
}

export default defineConfig({
  // 相対パスでビルドし、Cloudflare Pages / GitHub Pages（サブパス）のどちらでも動くようにする
  base: './',
  plugins: [injectConfig()],
});
