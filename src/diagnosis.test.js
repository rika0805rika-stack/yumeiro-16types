import { describe, it, expect } from 'vitest';
import { QUESTIONS, AXES } from './data/questions.js';
import { TYPES } from './data/types.js';
import {
  countScores,
  judge,
  toPercent,
  axisResults,
  parseResult,
  formatPercents,
  isValidCode,
} from './diagnosis.js';

describe('質問データ', () => {
  it('20問で、各指標5問ずつ', () => {
    expect(QUESTIONS).toHaveLength(20);
    for (const { key } of AXES) {
      expect(QUESTIONS.filter((q) => q.axis === key)).toHaveLength(5);
    }
  });

  it('A/B はそれぞれ指標の両極に1つずつ', () => {
    for (const q of QUESTIONS) {
      const axis = AXES.find((a) => a.key === q.axis);
      const poles = [axis.left.pole, axis.right.pole];
      expect(poles).toContain(q.a.pole);
      expect(poles).toContain(q.b.pole);
      expect(q.a.pole).not.toBe(q.b.pole);
    }
  });
});

describe('判定（2^20 = 1,048,576 通りの全回答パターン）', () => {
  it('どの回答パターンでも、各指標で多く選んだ側がタイプになり、割合が正しい', () => {
    const total = 2 ** QUESTIONS.length;
    const answers = new Array(QUESTIONS.length);
    const seenCodes = new Set();
    let mismatches = 0;

    for (let mask = 0; mask < total; mask++) {
      // 独立した方法で期待値を出す：指標ごとに左側の極の点数を数える
      const leftCount = { E: 0, S: 0, T: 0, J: 0 };
      for (let i = 0; i < QUESTIONS.length; i++) {
        const choice = (mask >> i) & 1 ? 'b' : 'a';
        answers[i] = choice;
        const pole = QUESTIONS[i][choice].pole;
        if (pole in leftCount) leftCount[pole] += 1;
      }
      const expectedCode =
        (leftCount.E >= 3 ? 'E' : 'I') +
        (leftCount.S >= 3 ? 'S' : 'N') +
        (leftCount.T >= 3 ? 'T' : 'F') +
        (leftCount.J >= 3 ? 'J' : 'P');

      const { code, percents } = judge(answers);
      seenCodes.add(code);
      if (
        code !== expectedCode ||
        percents.E !== leftCount.E * 20 ||
        percents.S !== leftCount.S * 20 ||
        percents.T !== leftCount.T * 20 ||
        percents.J !== leftCount.J * 20
      ) {
        mismatches++;
      }
    }
    expect(mismatches).toBe(0);
    // 16タイプすべてが出うる
    expect([...seenCodes].sort()).toEqual(Object.keys(TYPES).sort());
  });

  it('INFP の例：I 4点・N 3点・F 5点・P 4点', () => {
    // 各問の回答を極で指定して a/b に変換
    const poles = ['I', 'N', 'F', 'P', 'I', 'S', 'F', 'P', 'E', 'N', 'F', 'P', 'I', 'S', 'F', 'J', 'I', 'N', 'F', 'P'];
    const answers = poles.map((p, i) => (QUESTIONS[i].a.pole === p ? 'a' : 'b'));
    expect(judge(answers)).toEqual({ code: 'INFP', percents: { E: 20, S: 40, T: 0, J: 20 } });
  });

  it('回答数が足りない・不正な値ならエラー', () => {
    expect(() => countScores(['a'])).toThrow();
    expect(() => countScores(new Array(20).fill('c'))).toThrow();
  });
});

describe('割合', () => {
  it('点数 0〜5 が 0〜100% の20%刻みになる', () => {
    expect([0, 1, 2, 3, 4, 5].map(toPercent)).toEqual([0, 20, 40, 60, 80, 100]);
  });

  it('割合バーには勝った側の割合（60/80/100）を出す', () => {
    const rows = axisResults({ E: 20, S: 60, T: 0, J: 40 });
    expect(rows.map((r) => `${r.winner.label} ${r.winnerPercent}%`)).toEqual([
      '内向 80%',
      '感覚 60%',
      '感情 100%',
      '柔軟 60%',
    ]);
    for (const r of rows) expect([60, 80, 100]).toContain(r.winnerPercent);
  });
});

describe('結果URLの検証', () => {
  it('判定結果を URL にして戻すと元に戻る（全パターン）', () => {
    const values = [0, 20, 40, 60, 80, 100];
    let count = 0;
    for (const E of values)
      for (const S of values)
        for (const T of values)
          for (const J of values) {
            const code =
              (E >= 60 ? 'E' : 'I') + (S >= 60 ? 'S' : 'N') + (T >= 60 ? 'T' : 'F') + (J >= 60 ? 'J' : 'P');
            const s = formatPercents({ E, S, T, J });
            expect(parseResult(code, s)).toEqual({ code, percents: { E, S, T, J } });
            count++;
          }
    expect(count).toBe(6 ** 4);
  });

  it.each([
    ['INFP', '40-60-80-60', 'タイプと割合が矛盾'],
    ['ABCD', '20-40-0-20', '存在しないタイプ'],
    ['infp', '20-40-0-20', '小文字'],
    ['INFP', '20-40-0', '数が足りない'],
    ['INFP', '20-40-0-20-20', '数が多い'],
    ['INFP', '20-40-0-30', '20%刻みでない'],
    ['INFP', '20-40-0-120', '100を超える'],
    ['INFP', '20-40-x-20', '数字でない'],
    ['INFP', '20-40--20', '空'],
    ['INFP', null, 's なし'],
    [null, '20-40-0-20', 'r なし'],
    ['toString', '20-40-0-20', 'プロトタイプのキー'],
  ])('%s / %s はエラー扱い（%s）', (r, s) => {
    expect(parseResult(r, s)).toBeNull();
  });

  it('isValidCode は16タイプだけを通す', () => {
    expect(Object.keys(TYPES).every(isValidCode)).toBe(true);
    expect(isValidCode('XXXX')).toBe(false);
    expect(isValidCode(undefined)).toBe(false);
  });
});
