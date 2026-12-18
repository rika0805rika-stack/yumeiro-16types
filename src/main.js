// 画面の切り替え
import './styles/main.css';
import { SITE_NAME, SITE_CATCH, SITE_LEAD, CREATOR_NAME, COLORS } from './config.js';
import { QUESTIONS } from './data/questions.js';
import { TYPES, TYPE_ORDER } from './data/types.js';
import { judge, axisResults, parseResult, formatPercents } from './diagnosis.js';
import { saveLastResult, loadLastResult } from './storage.js';
import { renderShareArea } from './share.js';

const app = document.getElementById('app');
const QUESTION_DELAY = 300; // 選んでから次の質問へ進むまで
const LOADING_DELAY = 1500; // 診断中の演出の長さ

/** 回答（質問順に 'a' / 'b'）。ページを閉じたら消える。 */
let answers = [];
let timer = null;
let isFirstRender = true;

// ---------------------------------------------------------------- 共通

/** config.js の色を CSS 変数に流しこむ */
function applyColors() {
  const s = document.documentElement.style;
  s.setProperty('--bg-1', COLORS.bgGradient[0]);
  s.setProperty('--bg-2', COLORS.bgGradient[1]);
  s.setProperty('--bg-3', COLORS.bgGradient[2]);
  s.setProperty('--card', COLORS.card);
  s.setProperty('--btn-1', COLORS.buttonGradient[0]);
  s.setProperty('--btn-2', COLORS.buttonGradient[1]);
  s.setProperty('--btn-text', COLORS.buttonText);
  s.setProperty('--text', COLORS.text);
  s.setProperty('--text-sub', COLORS.textSub);
}

const esc = (str) =>
  String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** 新しい画面を表示する。見出しにフォーカスを移す。 */
function show(html, className) {
  clearTimeout(timer);
  const section = document.createElement('section');
  section.className = `screen ${className}`;
  section.innerHTML = html;
  app.replaceChildren(section);
  if (!isFirstRender) {
    window.scrollTo(0, 0);
    section.querySelector('[data-focus]')?.focus({ preventScroll: true });
  }
  isFirstRender = false;
  return section;
}

/** 診断の入口のURL（クエリなし） */
const baseUrl = () => location.pathname;

function go(state, url) {
  history.pushState(state, '', url);
  render(state);
}

// ---------------------------------------------------------------- トップ

const DOTS_HTML = TYPE_ORDER.map(
  (code, i) => `<span class="dot" style="--c:${TYPES[code].color};--i:${i}"></span>`,
).join('');

function renderTop() {
  const last = loadLastResult();
  const section = show(
    `
    <div class="top">
      <div class="top__dots" aria-hidden="true">${DOTS_HTML}</div>
      <h1 class="top__title" tabindex="-1" data-focus>${esc(SITE_NAME)}</h1>
      <p class="top__catch">${esc(SITE_CATCH)}</p>
      <p class="top__lead">${esc(SITE_LEAD)}</p>
      <div class="top__actions">
        <button type="button" class="btn btn--primary btn--large" data-action="start">診断をはじめる</button>
        ${last ? '<button type="button" class="btn-link" data-action="last">前回の結果を見る</button>' : ''}
      </div>
    </div>`,
    'screen--top',
  );
  section.querySelector('[data-action="start"]').addEventListener('click', startDiagnosis);
  section.querySelector('[data-action="last"]')?.addEventListener('click', () => {
    go({ screen: 'result', ...last });
  });
}

function startDiagnosis() {
  answers = [];
  go({ screen: 'question', index: 0 }, baseUrl());
}

// ---------------------------------------------------------------- 質問

function renderQuestion(index) {
  const q = QUESTIONS[index];
  const total = QUESTIONS.length;
  const num = index + 1;
  const selected = answers[index];
  const choice = (key) => `
    <button type="button" class="choice${selected === key ? ' is-selected' : ''}" data-choice="${key}">
      <span class="choice__mark" aria-hidden="true">${key.toUpperCase()}</span>
      <span class="choice__text">${esc(q[key].text)}</span>
    </button>`;

  const section = show(
    `
    <div class="progress">
      <div class="progress__track" role="progressbar" aria-label="進み具合" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${num}" aria-valuetext="${total}問中${num}問目">
        <span class="progress__fill" style="width:${(num / total) * 100}%"></span>
      </div>
      <p class="progress__text" aria-hidden="true"><span>${num}</span> / ${total}</p>
    </div>
    <div class="question">
      <h1 class="question__text" tabindex="-1" data-focus><span class="sr-only">${total}問中${num}問目。</span>${esc(q.text)}</h1>
    </div>
    <div class="choices">${choice('a')}${choice('b')}</div>
    <button type="button" class="btn-back" data-action="back">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>ひとつ前にもどる
    </button>`,
    'screen--question',
  );

  let locked = false;
  section.querySelectorAll('[data-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (locked) return;
      locked = true;
      answers[index] = btn.dataset.choice;
      section.querySelectorAll('[data-choice]').forEach((b) => b.classList.toggle('is-selected', b === btn));
      timer = setTimeout(() => {
        if (index + 1 < total) go({ screen: 'question', index: index + 1 });
        else renderLoading();
      }, QUESTION_DELAY);
    });
  });
  // 1問目ではトップに戻る（履歴をひとつ戻る）
  section.querySelector('[data-action="back"]').addEventListener('click', () => history.back());
}

// ---------------------------------------------------------------- 診断中の演出

function renderLoading() {
  show(
    `
    <div class="loading">
      <div class="loading__blobs" aria-hidden="true">
        ${['INFP', 'INFJ', 'INTP', 'ESFP'].map((c) => `<span style="--c:${TYPES[c].color}"></span>`).join('')}
      </div>
      <h1 class="loading__text" tabindex="-1" data-focus role="status">あなたのいろを調べています…</h1>
    </div>`,
    'screen--loading',
  );
  const result = judge(answers.slice(0, QUESTIONS.length));
  saveLastResult(result);
  timer = setTimeout(() => go({ screen: 'result', ...result }), LOADING_DELAY);
}

// ---------------------------------------------------------------- 結果

function typeBodyHtml(type) {
  return `
    <section class="card">
      <h2 class="card__title"><span class="card__icon" aria-hidden="true">✦</span>あなたの魅力</h2>
      <ul class="points">
        ${type.charms.map((p) => `<li><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('')}
      </ul>
    </section>
    <section class="card">
      <h2 class="card__title"><span class="card__icon" aria-hidden="true">☁</span>ちょっと気をつけたいところ</h2>
      <ul class="points">
        ${type.cautions.map((p) => `<li><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('')}
      </ul>
    </section>
    <section class="card">
      <h2 class="card__title"><span class="card__icon" aria-hidden="true">♡</span>心が元気になるヒント</h2>
      <p>${esc(type.hint)}</p>
    </section>`;
}

function barsHtml(percents) {
  return `
    <section class="card bars" aria-label="4つの指標の割合">
      ${axisResults(percents)
        .map(({ axis, leftPercent, winner, winnerPercent }) => {
          const leftWins = winner === axis.left;
          return `
        <div class="bar">
          <p class="bar__desc">${esc(axis.desc)}</p>
          <div class="bar__row">
            <span class="bar__pole${leftWins ? ' is-win' : ''}" aria-hidden="true">${axis.left.label}<small>${axis.left.pole}</small></span>
            <span class="bar__track" aria-hidden="true">
              <span class="bar__fill ${leftWins ? 'from-left' : 'from-right'}" style="width:${winnerPercent}%"></span>
            </span>
            <span class="bar__pole${leftWins ? '' : ' is-win'}" aria-hidden="true">${axis.right.label}<small>${axis.right.pole}</small></span>
          </div>
          <p class="bar__value ${leftWins ? 'is-left' : 'is-right'}">${esc(winner.label)} ${winnerPercent}%<span class="sr-only">（${axis.left.label} ${leftPercent}%・${axis.right.label} ${100 - leftPercent}%）</span></p>
        </div>`;
        })
        .join('')}
    </section>`;
}

function typeListHtml(currentCode) {
  return `
    <section class="others">
      <h2 class="others__title">ほかのタイプも見てみる</h2>
      <ul class="others__list">
        ${TYPE_ORDER.map((code) => {
          const t = TYPES[code];
          return `<li><button type="button" class="type-chip" data-type="${code}"${code === currentCode ? ' aria-current="true"' : ''}>
            <span class="type-chip__dot" style="--c:${t.color}" aria-hidden="true"></span>
            <span class="type-chip__name">${esc(t.name)}<small>${code}</small></span>
          </button></li>`;
        }).join('')}
      </ul>
    </section>`;
}

/**
 * 結果画面
 * @param {'own'|'shared'|'type'} mode own＝自分の結果 / shared＝シェアされた結果 / type＝タイプ紹介
 */
function renderResult({ code, percents }, mode) {
  const type = TYPES[code];
  const lead = { own: 'あなたは…', shared: 'お友だちの結果は…', type: 'タイプ紹介' }[mode];

  const section = show(
    `
    ${mode === 'type' ? '<button type="button" class="btn-back" data-action="back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>もどる</button>' : ''}
    <div class="hero">
      <p class="hero__lead">${lead}</p>
      <div class="hero__orb" aria-hidden="true"><span class="sparkle s1">✦</span><span class="sparkle s2">✧</span><span class="sparkle s3">✦</span></div>
      <p class="hero__color">${esc(type.colorName)}</p>
      <h1 class="hero__name" tabindex="-1" data-focus>${esc(type.name)}</h1>
      <p class="hero__code">${code}</p>
      <p class="hero__catch">${esc(type.catch)}</p>
    </div>
    ${mode === 'type' ? '' : barsHtml(percents)}
    ${typeBodyHtml(type)}
    ${mode === 'own' ? '<div class="share-slot"></div>' : ''}
    ${mode === 'shared' ? '<div class="cta"><button type="button" class="btn btn--primary btn--large" data-action="start">自分も診断してみる</button></div>' : ''}
    ${mode === 'own' ? '<div class="retry"><button type="button" class="btn btn--secondary" data-action="start">もう一度診断する</button></div>' : ''}
    ${typeListHtml(code)}`,
    `screen--result screen--${mode}`,
  );
  section.style.setProperty('--type-color', type.color);

  if (mode === 'own') renderShareArea(section.querySelector('.share-slot'), { code, percents });
  section.querySelector('[data-action="start"]')?.addEventListener('click', startDiagnosis);
  section.querySelector('[data-action="back"]')?.addEventListener('click', () => history.back());
  section.querySelectorAll('[data-type]').forEach((btn) =>
    btn.addEventListener('click', () => go({ screen: 'type', code: btn.dataset.type })),
  );
}

// ---------------------------------------------------------------- ルーティング

function render(state) {
  switch (state?.screen) {
    case 'question':
      // 途中で再読みこみした場合など、回答が足りないときはトップへ
      if (state.index > answers.length || state.index >= QUESTIONS.length) {
        history.replaceState({ screen: 'top' }, '', baseUrl());
        return renderTop();
      }
      return renderQuestion(state.index);
    case 'result':
    case 'shared': {
      const valid = state.percents && parseResult(state.code, formatPercents(state.percents));
      if (!valid) return renderTop();
      return renderResult(valid, state.screen === 'result' ? 'own' : 'shared');
    }
    case 'type':
      if (!TYPES[state.code]) return renderTop();
      return renderResult({ code: state.code }, 'type');
    default:
      return renderTop();
  }
}

function init() {
  applyColors();
  document.getElementById('credit').textContent = `制作：${CREATOR_NAME}`;

  const params = new URLSearchParams(location.search);
  if (params.has('r') || params.has('s')) {
    const shared = parseResult(params.get('r'), params.get('s'));
    if (shared) {
      history.replaceState({ screen: 'shared', ...shared }, '');
      return render(history.state);
    }
    // おかしな結果URLは、何も言わずにトップへ
    history.replaceState({ screen: 'top' }, '', baseUrl());
    return render(history.state);
  }
  if (!history.state) history.replaceState({ screen: 'top' }, '');
  render(history.state);
}

window.addEventListener('popstate', (e) => render(e.state));
init();
