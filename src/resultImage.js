// 結果画像（1080×1350 PNG）を Canvas API で描く
import { SITE_NAME, HASHTAG, COLORS, IMAGE_FILE_PREFIX } from './config.js';
import { TYPES } from './data/types.js';
import { axisResults } from './diagnosis.js';

export const IMAGE_WIDTH = 1080;
export const IMAGE_HEIGHT = 1350;

const FONT_FAMILY = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", "Rounded Mplus 1c", sans-serif';
const ORB_TEXT = '#3D3348'; // 丸の中の文字。どのタイプ色の上でもコントラスト比4.5:1以上

const font = (weight, size) => `${weight} ${size}px ${FONT_FAMILY}`;

export const imageFileName = (code) => `${IMAGE_FILE_PREFIX}-${code}.png`;

/** 描く文字に必要なフォントを読みこむ（日本語フォントは文字ごとに分割配信されるため、文字を指定して読む） */
async function ensureFonts(text) {
  if (!document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`400 40px "Zen Maru Gothic"`, text),
      document.fonts.load(`700 40px "Zen Maru Gothic"`, text),
    ]);
  } catch {
    // 読めなくても代替フォントで描く
  }
  await document.fonts.ready;
}

// 行頭に来てはいけない文字
const NO_LINE_START = /^[、。，．！？!?ー～…ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ」』）)・]/;
const isKana = (c) => /[ぁ-ゖ]/.test(c);

/** 自然な位置で折り返しやすいか（ひらがな→漢字/カタカナ、読点のあと など） */
function isNiceBreak(prev, next) {
  if (/[、。！？]/.test(prev)) return true;
  if (isKana(prev) && !isKana(next)) return true;
  return false;
}

/** 1行に収まらなければ、なるべく自然でバランスのよい位置で2行に分ける */
function splitLines(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return [text];
  const chars = [...text];
  let best = null;
  for (let i = 2; i < chars.length - 1; i++) {
    const a = chars.slice(0, i).join('');
    const b = chars.slice(i).join('');
    if (NO_LINE_START.test(b)) continue;
    const width = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
    const score = width * (isNiceBreak(chars[i - 1], chars[i]) ? 0.82 : 1);
    // 同点なら1行目が長いほうを選ぶ（ミッドナイト／ラベンダー）
    if (!best || score <= best.score) best = { lines: [a, b], width, score };
  }
  return best ? best.lines : [text];
}

/** maxLines 行・maxWidth 以内に収まるまで文字を小さくする */
function fitText(ctx, text, { weight, size, minSize, maxWidth, maxLines, preferSingleLine = false, singleMinSize = minSize }) {
  if (preferSingleLine && maxLines > 1) {
    const single = fitText(ctx, text, { weight, size, minSize: singleMinSize, maxWidth, maxLines: 1 });
    ctx.font = font(weight, single.size);
    if (ctx.measureText(text).width <= maxWidth) return single;
  }
  for (let s = size; s >= minSize; s -= 2) {
    ctx.font = font(weight, s);
    const lines = maxLines === 1 ? [text] : splitLines(ctx, text, maxWidth);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxWidth)) {
      return { lines, size: s };
    }
  }
  ctx.font = font(weight, minSize);
  return { lines: maxLines === 1 ? [text] : splitLines(ctx, text, maxWidth), size: minSize };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 4つの角を持つきらめき */
function sparkle(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx) {
  const W = IMAGE_WIDTH;
  const H = IMAGE_HEIGHT;
  const [c1, c2, c3] = COLORS.bgGradient;
  const g = ctx.createLinearGradient(W * 0.2, 0, W * 0.8, H);
  g.addColorStop(0, c1);
  g.addColorStop(0.5, c2);
  g.addColorStop(1, c3);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // ふんわりした光の玉
  const blobs = [
    [120, 160, 300, 'rgba(247,197,217,0.55)'],
    [980, 120, 280, 'rgba(201,182,228,0.5)'],
    [1000, 880, 320, 'rgba(168,220,217,0.4)'],
    [60, 1180, 280, 'rgba(249,217,118,0.28)'],
  ];
  for (const [x, y, r, c] of blobs) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c);
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  }

  // 小さなきらめき（位置は固定）
  const dots = [
    [90, 420, 4], [180, 300, 3], [960, 380, 4], [890, 250, 3], [140, 760, 3],
    [940, 640, 4], [70, 980, 3], [1010, 1040, 3], [520, 40, 3], [300, 120, 2], [780, 90, 3],
  ];
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  for (const [x, y, r] of dots) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOrb(ctx, cx, cy, r, type) {
  ctx.save();
  ctx.shadowColor = 'rgba(150,130,190,0.35)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = type.color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // つやのハイライト
  const hl = ctx.createRadialGradient(cx - r * 0.36, cy - r * 0.44, 0, cx - r * 0.36, cy - r * 0.44, r * 0.95);
  hl.addColorStop(0, 'rgba(255,255,255,0.85)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  sparkle(ctx, cx + r * 0.92, cy - r * 0.78, 26, '#FFFFFF');
  sparkle(ctx, cx - r * 1.08, cy + r * 0.5, 18, '#FFFFFF');
  sparkle(ctx, cx - r * 0.98, cy - r * 0.62, 12, '#FFFFFF');

  // 色の名前（入りきらなければ文字を小さくし、それでも長ければ2行に）
  const { lines, size } = fitText(ctx, type.colorName, {
    weight: 700,
    size: 40,
    minSize: 30,
    maxWidth: r * 1.66,
    maxLines: 2,
    preferSingleLine: true,
    singleMinSize: 26,
  });
  ctx.font = font(700, size);
  ctx.fillStyle = ORB_TEXT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lh = size * 1.3;
  lines.forEach((line, i) => ctx.fillText(line, cx, cy + 4 + (i - (lines.length - 1) / 2) * lh));
  ctx.textBaseline = 'alphabetic';
}

function drawBars(ctx, top, percents, type) {
  const x = 80;
  const w = IMAGE_WIDTH - 160;
  const rowH = 80;
  const pad = 36;
  const h = pad * 2 + rowH * 4 - 10;

  ctx.save();
  ctx.shadowColor = 'rgba(140,120,185,0.18)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  roundRect(ctx, x, top, w, h, 40);
  ctx.fill();
  ctx.restore();

  const trackX = x + 150;
  const trackW = w - 300;
  axisResults(percents).forEach(({ axis, winner, winnerPercent }, i) => {
    const y = top + pad + i * rowH;
    const leftWins = winner === axis.left;

    // 1行目：説明と、勝った側の割合
    ctx.textAlign = 'left';
    ctx.font = font(400, 26);
    ctx.fillStyle = COLORS.textSub;
    ctx.fillText(axis.desc, trackX, y + 24);
    ctx.textAlign = 'right';
    ctx.font = font(700, 30);
    ctx.fillStyle = COLORS.text;
    ctx.fillText(`${winner.label} ${winnerPercent}%`, trackX + trackW, y + 26);

    // 2行目：左右のラベルとバー
    const barY = y + 46;
    const barH = 22;
    ctx.textAlign = 'center';
    for (const [pole, px, win] of [
      [axis.left, x + 75, leftWins],
      [axis.right, x + w - 75, !leftWins],
    ]) {
      ctx.font = font(win ? 700 : 400, 28);
      ctx.fillStyle = win ? COLORS.text : COLORS.textSub;
      ctx.fillText(pole.label, px, barY + 20);
    }
    ctx.fillStyle = '#F2EDF8';
    roundRect(ctx, trackX, barY, trackW, barH, barH / 2);
    ctx.fill();
    const fillW = (trackW * winnerPercent) / 100;
    ctx.fillStyle = type.color;
    roundRect(ctx, leftWins ? trackX : trackX + trackW - fillW, barY, fillW, barH, barH / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(74,63,85,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  return top + h;
}

/**
 * 結果画像を canvas に描く
 * @param {HTMLCanvasElement} canvas
 * @param {{ code: string, percents: object }} result
 */
export async function drawResultImage(canvas, { code, percents }) {
  const type = TYPES[code];
  await ensureFonts(
    `${SITE_NAME}わたしは…${type.colorName}${type.name}${code}${type.catch}#${HASHTAG}外向内向感覚直観思考感情計画柔軟エネルギーの向きものの見方決め方過ごし方0123456789%✦`,
  );

  canvas.width = IMAGE_WIDTH;
  canvas.height = IMAGE_HEIGHT;
  const ctx = canvas.getContext('2d');
  const W = IMAGE_WIDTH;
  const cx = W / 2;

  drawBackground(ctx);
  ctx.textAlign = 'center';

  // 上部：診断名
  ctx.font = font(700, 32);
  ctx.fillStyle = COLORS.textSub;
  ctx.fillText(`✦ ${SITE_NAME} ✦`, cx, 84);

  // 下から：割合バー（カードの高さ 382px）
  const barsTop = IMAGE_HEIGHT - 110 - 382;
  drawBars(ctx, barsTop, percents, type);

  // 中央：タイプの情報。行数に応じて、上の余白に縦中央で配置する
  const nameFit = fitText(ctx, type.name, { weight: 700, size: 76, minSize: 56, maxWidth: 900, maxLines: 2 });
  const catchFit = fitText(ctx, type.catch, { weight: 400, size: 36, minSize: 28, maxWidth: 900, maxLines: 2 });
  const nameLH = nameFit.size * 1.18;
  const catchLH = catchFit.size * 1.45;
  const orbR = 150;
  const blockH = 50 + 24 + orbR * 2 + 36 + nameLH * nameFit.lines.length + 48 + 16 + catchLH * catchFit.lines.length;
  const areaTop = 110;
  const areaBottom = barsTop - 30;
  let y = areaTop + Math.max(0, (areaBottom - areaTop - blockH) / 2);

  ctx.font = font(400, 38);
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'center';
  y += 50;
  ctx.fillText('わたしは…', cx, y - 10);
  y += 24 + orbR;
  drawOrb(ctx, cx, y, orbR, type);
  y += orbR + 36;

  ctx.textAlign = 'center';
  ctx.font = font(700, nameFit.size);
  ctx.fillStyle = COLORS.text;
  for (const line of nameFit.lines) {
    y += nameLH;
    ctx.fillText(line, cx, y - nameLH * 0.2);
  }

  ctx.font = font(700, 30);
  ctx.fillStyle = COLORS.textSub;
  ctx.letterSpacing = '8px';
  y += 48;
  ctx.fillText(code, cx + 4, y - 6);
  ctx.letterSpacing = '0px';

  ctx.font = font(400, catchFit.size);
  ctx.fillStyle = COLORS.text;
  y += 16;
  for (const line of catchFit.lines) {
    y += catchLH;
    ctx.fillText(line, cx, y - catchLH * 0.25);
  }

  // フッター：診断名とハッシュタグ
  ctx.font = font(700, 30);
  ctx.fillStyle = COLORS.textSub;
  ctx.textAlign = 'center';
  ctx.fillText(`${SITE_NAME}  #${HASHTAG}`, cx, IMAGE_HEIGHT - 52);

  // 崩れチェック用：中央ブロックの下端と、使ってよい範囲の下端
  canvas.dataset.contentBottom = String(Math.round(y));
  canvas.dataset.areaBottom = String(areaBottom);
  return canvas;
}

/** 結果画像を PNG の Blob で作る */
export async function createResultImage(result) {
  const canvas = document.createElement('canvas');
  await drawResultImage(canvas, result);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('画像を作れませんでした'))), 'image/png');
  });
}
