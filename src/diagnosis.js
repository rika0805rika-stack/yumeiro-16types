// 判定と割合の計算
import { QUESTIONS, AXES } from './data/questions.js';
import { TYPES } from './data/types.js';

/** 1つの指標あたりの問題数 */
export const QUESTIONS_PER_AXIS = 5;

/** 割合として取りうる値（20%刻み） */
export const VALID_PERCENTS = [0, 20, 40, 60, 80, 100];

/**
 * 回答から各極の点数を数える
 * @param {Array<'a'|'b'>} answers 質問順の回答
 * @param {Array} questions 質問データ
 * @returns {{E:number,I:number,S:number,N:number,T:number,F:number,J:number,P:number}}
 */
export function countScores(answers, questions = QUESTIONS) {
  if (!Array.isArray(answers) || answers.length !== questions.length) {
    throw new Error(`回答は${questions.length}問分必要です`);
  }
  const scores = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
  answers.forEach((choice, i) => {
    if (choice !== 'a' && choice !== 'b') throw new Error(`${i + 1}問目の回答が不正です`);
    scores[questions[i][choice].pole] += 1;
  });
  return scores;
}

/** 点数を割合（%）にする */
export function toPercent(score) {
  return Math.round((score / QUESTIONS_PER_AXIS) * 100);
}

/**
 * 回答からタイプを判定する
 * @returns {{ code: string, percents: { E:number, S:number, T:number, J:number } }}
 *   percents は E・S・T・J（各指標の左側）の割合
 */
export function judge(answers, questions = QUESTIONS) {
  const scores = countScores(answers, questions);
  const code = AXES.map(({ left, right }) =>
    scores[left.pole] >= 3 ? left.pole : right.pole,
  ).join('');
  const percents = {};
  for (const { left } of AXES) percents[left.pole] = toPercent(scores[left.pole]);
  return { code, percents };
}

/**
 * 割合バー表示用に、各指標の「勝った側」と割合を返す
 * @param {{E:number,S:number,T:number,J:number}} percents
 */
export function axisResults(percents) {
  return AXES.map((axis) => {
    const leftPercent = percents[axis.left.pole];
    const winner = leftPercent >= 60 ? axis.left : axis.right;
    const winnerPercent = leftPercent >= 60 ? leftPercent : 100 - leftPercent;
    return { axis, leftPercent, winner, winnerPercent };
  });
}

/** タイプコードとして正しいか */
export function isValidCode(code) {
  return typeof code === 'string' && Object.hasOwn(TYPES, code);
}

/** percents を URL 用の文字列（例：40-60-80-60）にする */
export function formatPercents(percents) {
  return AXES.map(({ left }) => percents[left.pole]).join('-');
}

/**
 * URL の r と s を検証して結果に戻す。おかしな値なら null。
 * - r：16タイプのどれか
 * - s：E-S-T-J の割合。20%刻みで、タイプコードと矛盾しないこと
 */
export function parseResult(r, s) {
  if (!isValidCode(r) || typeof s !== 'string') return null;
  const parts = s.split('-');
  if (parts.length !== AXES.length) return null;
  const percents = {};
  for (let i = 0; i < AXES.length; i++) {
    if (!/^\d{1,3}$/.test(parts[i])) return null;
    const value = Number(parts[i]);
    if (!VALID_PERCENTS.includes(value)) return null;
    const { left, right } = AXES[i];
    const expected = value >= 60 ? left.pole : right.pole;
    if (r[i] !== expected) return null;
    percents[left.pole] = value;
  }
  return { code: r, percents };
}
