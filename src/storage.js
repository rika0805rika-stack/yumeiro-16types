// 前回の結果の保存（localStorage）。使えない環境でもエラーにしない。
import { parseResult, formatPercents } from './diagnosis.js';

const KEY = 'yumeiro16:last-result';

/** 結果（タイプコードと割合）を保存する。回答の中身は保存しない。 */
export function saveLastResult({ code, percents }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ r: code, s: formatPercents(percents) }));
    return true;
  } catch {
    return false;
  }
}

/** 保存された結果を読む。なければ・壊れていれば null。 */
export function loadLastResult() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const { r, s } = JSON.parse(raw);
    return parseResult(r, s);
  } catch {
    return null;
  }
}
