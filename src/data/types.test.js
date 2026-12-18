import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TYPES } from './types.js';
import { QUESTIONS } from './questions.js';

// 6-3「タイプ解説の書き方」のルールを機械的に確認する
const len = (s) => [...s].length;

describe('タイプ解説（6-3のルール）', () => {
  it('16タイプがそろっている', () => {
    expect(Object.keys(TYPES)).toHaveLength(16);
  });

  for (const [code, t] of Object.entries(TYPES)) {
    it(`${code} ${t.name}`, () => {
      expect(len(t.catch), 'キャッチコピー25字以内').toBeLessThanOrEqual(25);
      expect(t.charms).toHaveLength(3);
      expect(t.cautions).toHaveLength(2);
      for (const p of [...t.charms, ...t.cautions]) {
        expect(len(p.title), `見出し「${p.title}」`).toBeLessThanOrEqual(13);
        expect(len(p.text), `説明「${p.text}」`).toBeGreaterThanOrEqual(40);
        expect(len(p.text), `説明「${p.text}」`).toBeLessThanOrEqual(60);
      }
      expect(len(t.hint), 'ヒント').toBeGreaterThanOrEqual(40);
      expect(len(t.hint), 'ヒント').toBeLessThanOrEqual(60);
      expect(t.color).toMatch(/^#[0-9A-F]{6}$/);
    });
  }

  it('NGワード（必ず・絶対・恋愛・相性・病気・適職）を使っていない', () => {
    const all = JSON.stringify(TYPES);
    for (const w of ['必ず', '絶対', '恋愛', '相性', '病気', '適職', '恋人']) {
      expect(all.includes(w), w).toBe(false);
    }
  });

  it('説明文の書き出しを使い回していない', () => {
    const texts = Object.values(TYPES).flatMap((t) => [...t.charms, ...t.cautions].map((p) => p.text));
    const heads = texts.map((s) => s.slice(0, 8));
    expect(new Set(heads).size).toBe(heads.length);
  });
});

describe('商標', () => {
  // 禁止ワードはコードに直接書かず、文字を組み立てて使う
  const banned = ['M', 'B', 'T', 'I'].join('');
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const files = [
    'index.html',
    'README.md',
    'package.json',
    'vite.config.js',
    ...readdirSync(join(root, 'src'), { recursive: true })
      .filter((f) => /\.(js|css)$/.test(f))
      .map((f) => join('src', f)),
  ];

  it.each(files)('%s に禁止ワードがない', (file) => {
    let text = '';
    try {
      text = readFileSync(join(root, file), 'utf8');
    } catch {
      return; // まだないファイルは対象外
    }
    expect(text.toUpperCase().includes(banned)).toBe(false);
  });
});
