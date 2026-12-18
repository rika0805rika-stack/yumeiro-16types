// シェア・URL・コピー
import { SITE_URL, HASHTAG } from './config.js';
import { TYPES } from './data/types.js';
import { formatPercents } from './diagnosis.js';
import { createResultImage, imageFileName } from './resultImage.js';

/** 結果URL（例：https://example.com/?r=INFP&s=20-40-0-20） */
export function buildResultUrl({ code, percents }) {
  const base = SITE_URL ? `${SITE_URL}/` : `${location.origin}${location.pathname}`;
  return `${base}?r=${code}&s=${formatPercents(percents)}`;
}

/** シェア本文 */
export function buildShareText(code) {
  return `わたしは${TYPES[code].name}でした！ #${HASHTAG}`;
}

export function buildXUrl(result) {
  const params = new URLSearchParams({ text: buildShareText(result.code), url: buildResultUrl(result) });
  return `https://x.com/intent/post?${params}`;
}

export function buildLineUrl(result) {
  return `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(buildResultUrl(result))}`;
}

/** Web Share API で画像ファイルを共有できる端末か */
export function canShareImage() {
  try {
    const file = new File([new Blob(['x'], { type: 'image/png' })], 'test.png', { type: 'image/png' });
    return typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [file] });
  } catch {
    return false;
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 古いブラウザ向け
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const ICONS = {
  download: '<path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14"/>',
  share: '<path d="M12 15V4m0 0L8 8m4-4l4 4"/><path d="M7 11H6a2 2 0 00-2 2v5a2 2 0 002 2h12a2 2 0 002-2v-5a2 2 0 00-2-2h-1"/>',
  post: '<path d="M4 20l4-1 11-11a2.1 2.1 0 00-3-3L5 16l-1 4z"/>',
  chat: '<path d="M20 11.5c0 4.1-3.6 7.5-8 7.5-1.2 0-2.3-.2-3.3-.6L4 20l1.3-3.6C4.5 15 4 13.3 4 11.5 4 7.4 7.6 4 12 4s8 3.4 8 7.5z"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

/** 結果画面のシェアエリアを描く */
export function renderShareArea(container, result) {
  const { code } = result;
  const fileName = imageFileName(code);
  const showImageShare = canShareImage();

  container.innerHTML = `
    <section class="card share" aria-labelledby="share-title">
      <h2 class="card__title share__title" id="share-title"><span class="card__icon" aria-hidden="true">✧</span>結果をシェアする</h2>
      <div class="share__main">
        <button type="button" class="btn btn--primary share__btn" data-share="save">${icon('download')}結果画像を保存</button>
        ${showImageShare ? `<button type="button" class="btn btn--secondary share__btn" data-share="image">${icon('share')}画像をシェア</button>` : ''}
      </div>
      <div class="share__sub">
        <button type="button" class="share__chip" data-share="x">${icon('post')}<span>Xで<wbr>シェア</span></button>
        <button type="button" class="share__chip" data-share="line">${icon('chat')}<span>LINEで<wbr>送る</span></button>
        <button type="button" class="share__chip" data-share="copy">${icon('link')}<span>リンクを<wbr>コピー</span></button>
      </div>
      <p class="share__toast" role="status" aria-live="polite"></p>
    </section>`;

  const toast = container.querySelector('.share__toast');
  let toastTimer;
  const showToast = (msg) => {
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toast.classList.add('is-visible');
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
      toast.textContent = '';
    }, 2000);
  };

  // シェアの操作がすぐ反応するよう、画像は先に作っておく
  let imagePromise = null;
  const getImage = () => (imagePromise ??= createResultImage(result));
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600));
  idle(() => getImage().catch(() => (imagePromise = null)));

  container.querySelector('[data-share="save"]').addEventListener('click', async () => {
    try {
      downloadBlob(await getImage(), fileName);
    } catch {
      imagePromise = null;
      showToast('画像を作れませんでした。もう一度ためしてね');
    }
  });

  container.querySelector('[data-share="image"]')?.addEventListener('click', async () => {
    try {
      const file = new File([await getImage()], fileName, { type: 'image/png' });
      await navigator.share({ files: [file], text: `${buildShareText(code)}\n${buildResultUrl(result)}` });
    } catch (err) {
      if (err?.name !== 'AbortError') showToast('シェアできませんでした。画像を保存してから投稿してね');
    }
  });

  container.querySelector('[data-share="x"]').addEventListener('click', () => {
    window.open(buildXUrl(result), '_blank', 'noopener');
  });

  container.querySelector('[data-share="line"]').addEventListener('click', () => {
    window.open(buildLineUrl(result), '_blank', 'noopener');
  });

  container.querySelector('[data-share="copy"]').addEventListener('click', async () => {
    const ok = await copyText(buildResultUrl(result));
    showToast(ok ? 'コピーしました' : 'コピーできませんでした');
  });
}
