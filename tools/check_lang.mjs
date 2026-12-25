// Checks the two-language text of a source file.
//   node tools/check_lang.mjs js/foo.js [more files]
// 1. Replacing every LL(zh, en) by its first argument must give back the file as it is in git (HEAD),
//    so the Chinese game is unchanged. Pass --base=<ref> for another reference, --no-base to skip.
// 2. The English argument must not contain Chinese characters.
// 3. Lists string literals with Chinese characters that are still outside LL (--left to print them all).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const files = args.filter((a) => !a.startsWith('--'));
const baseArg = args.find((a) => a.startsWith('--base='));
const base = args.includes('--no-base') ? null : baseArg ? baseArg.slice(7) : 'HEAD';
const showLeft = args.includes('--left');
const CJK = /[\u3400-\u9fff]/;

// Walks JS source. Calls onTok(kind, start, end) for kind in 'str' | 'tpl' | 'com' | 'code-char'.
// Returns index after a balanced expression list when used through skip().
function scan(src, i, stopAt) {
  // advance from i until one of the characters in stopAt is met at depth 0; returns its index
  let depth = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) i = src.length; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
    if (c === "'" || c === '"') { i = endStr(src, i); continue; }
    if (c === '`') { i = endTpl(src, i); continue; }
    if (c === '/' && regexAllowed(src, i)) { i = endRegex(src, i); continue; }
    if (depth === 0 && stopAt.includes(c)) return i;
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    i++;
  }
  return i;
}
function endStr(src, i) { const q = src[i]; i++; while (i < src.length && src[i] !== q) { if (src[i] === '\\') i++; i++; } return i + 1; }
function endTpl(src, i) {
  i++;
  while (i < src.length && src[i] !== '`') {
    if (src[i] === '\\') { i += 2; continue; }
    if (src[i] === '$' && src[i + 1] === '{') { i = scan(src, i + 2, '}') + 1; continue; }
    i++;
  }
  return i + 1;
}
function regexAllowed(src, i) {
  let j = i - 1; while (j >= 0 && /\s/.test(src[j])) j--;
  if (j < 0) return true;
  if (/[(,=:[!&|?{};+\-*%<>~^]/.test(src[j])) return true;
  const m = /(return|typeof|case|in|of|delete|void|throw)$/.exec(src.slice(Math.max(0, j - 10), j + 1));
  return !!m;
}
function endRegex(src, i) {
  i++; let cls = false;
  while (i < src.length) {
    const c = src[i];
    if (c === '\\') { i += 2; continue; }
    if (c === '\n') return i;
    if (c === '[') cls = true; else if (c === ']') cls = false; else if (c === '/' && !cls) break;
    i++;
  }
  i++; while (/[a-z]/i.test(src[i] || '')) i++;
  return i;
}

// Returns { zhOnly, calls: [{zh, en, line}], left: [{text, line}] }
function process_(src) {
  let out = ''; const calls = []; const left = [];
  const lineOf = (i) => src.slice(0, i).split('\n').length;
  let i = 0;
  const walk = (end, depthInLL) => {
    while (i < end) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { let e = src.indexOf('\n', i); if (e < 0) e = src.length; out += src.slice(i, e); i = e; continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2) + 2; out += src.slice(i, e); i = e; continue; }
      if (c === "'" || c === '"') { const e = endStr(src, i); const t = src.slice(i, e); if (!depthInLL && CJK.test(t)) left.push({ text: t, line: lineOf(i) }); out += t; i = e; continue; }
      if (c === '`') {
        // template: recurse into ${...} so nested LL calls are handled
        const tEnd = endTpl(src, i); let hasZh = false; out += '`'; i++;
        while (i < tEnd - 1) {
          if (src[i] === '\\') { out += src.slice(i, i + 2); i += 2; continue; }
          if (src[i] === '$' && src[i + 1] === '{') { out += '${'; i += 2; const e = scan(src, i, '}'); walk(e, depthInLL); out += '}'; i = e + 1; continue; }
          if (CJK.test(src[i])) hasZh = true;
          out += src[i]; i++;
        }
        out += '`'; i = tEnd;
        if (hasZh && !depthInLL) left.push({ text: '`…`', line: lineOf(tEnd - 1) });
        continue;
      }
      if (c === '/' && regexAllowed(src, i)) { const e = endRegex(src, i); out += src.slice(i, e); i = e; continue; }
      if (src.startsWith('LL(', i) && !/[\w$.]/.test(src[i - 1] || ' ')) {
        const line = lineOf(i); const a0 = i + 3; const comma = scan(src, a0, ',)');
        if (src[comma] !== ',') { // one argument only: leave as is
          out += 'LL('; i = a0; continue;
        }
        const close = scan(src, comma + 1, ')');
        const en = src.slice(comma + 1, close);
        const mark = out.length; i = a0; walk(comma, true); // zh argument, written without the LL( wrapper
        const zh = out.slice(mark);
        out = out.slice(0, mark) + zh.trim();
        calls.push({ zh: zh.trim(), en: en.trim(), line });
        i = close + 1; continue;
      }
      out += c; i++;
    }
  };
  walk(src.length, false);
  return { zhOnly: out, calls, left };
}

let bad = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const r = process_(src);
  const msgs = [];
  if (base) {
    let orig = null;
    try { orig = execFileSync('git', ['show', `${base}:${f}`], { encoding: 'utf8', maxBuffer: 1 << 28 }); } catch (e) { msgs.push(`  (no ${base} version; base check skipped)`); }
    if (orig !== null && orig !== r.zhOnly) {
      const a = orig.split('\n'), b = r.zhOnly.split('\n'); let n = 0;
      for (let k = 0; k < Math.max(a.length, b.length) && n < 6; k++) if (a[k] !== b[k]) { n++; msgs.push(`  CHANGED line ${k + 1}:\n    was: ${(a[k] || '').trim().slice(0, 200)}\n    now: ${(b[k] || '').trim().slice(0, 200)}`); }
      bad++;
    }
  }
  const enZh = r.calls.filter((c) => CJK.test(c.en.replace(/\$\{[^}]*\}/g, '')));
  for (const c of enZh.slice(0, 10)) msgs.push(`  CHINESE IN ENGLISH line ${c.line}: ${c.en.slice(0, 120)}`);
  if (enZh.length) bad++;
  console.log(`${f}: ${r.calls.length} translated, ${r.left.length} Chinese literals outside LL${msgs.length ? '' : '  ok'}`);
  msgs.forEach((m) => console.log(m));
  if (showLeft) r.left.forEach((l) => console.log(`  left ${l.line}: ${l.text.slice(0, 100)}`));
}
process.exit(bad ? 1 : 0);
