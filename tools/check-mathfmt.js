// OpenStax-style equations check: node tools/check-mathfmt.js
// Runs the page's own script in Node (a do-nothing DOM stub), with the shared games/brand/mathfmt.v1.js loaded the way the page loads it,
// generates questions in every mode plus the Exam Practice (Final Boss) items, and runs the same display transforms the page runs (MD for "why" text/reasons, MT for prompts/choices/hints).
// MD falls back to fractions-only when disp() would change the wording (listed as a note).
// Fails if the wording changes (ddMath.verify), an equation line is empty, a choice/hint gets a block equation, something is set in italic
// (this game has no italic variables), or a codon change is centered.
const fs = require('fs'), vm = require('vm'), path = require('path');
const ddMath = require('../../games/brand/mathfmt.v1.js');
const file = path.join(__dirname, '..', 'index.html'), src = fs.readFileSync(file, 'utf8');
function stub() { const P = new Proxy(function () {}, { get(t, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'length') return 0; if (k === Symbol.iterator) return function* () {}; if (k === 'then') return undefined; return P; }, set() { return true; }, apply() { return P; }, construct() { return P; }, has() { return true; } }); return P; }
const S = stub(), store = {};
const ctx = { console: { log() {}, warn() {}, error() {} }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, requestAnimationFrame: () => 0,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: S, location: { search: '', href: 'https://x/', hash: '', pathname: '/' }, navigator: { userAgent: 'node' }, matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {}, removeEventListener() {}, URLSearchParams, fetch: () => new Promise(() => {}), innerWidth: 375, innerHeight: 812, history: { replaceState() {} },
  getComputedStyle: () => S, Image: function () { return S; }, performance: { now: () => 0 }, IntersectionObserver: function () { return S; }, ResizeObserver: function () { return S; }, MutationObserver: function () { return S; }, ddMath };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
for (const m of src.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (/application\/json/.test(m[1])) continue; const sr = (m[1].match(/src="([^"]+)"/) || [])[1];
  const code = sr ? (/^https?:/.test(sr) ? '' : fs.readFileSync(path.join(__dirname, '..', sr.split('?')[0]), 'utf8')) : m[2];
  if (code.trim()) try { vm.runInContext(code, ctx); } catch (e) { /* page start-up code that needs a real DOM */ }
}
vm.runInContext('this.__g = { GEN, MD, MT, reasonFor };', ctx);
const { GEN, MD, MT, reasonFor } = ctx.__g;
const fbx = JSON.parse(src.match(/<script type="application\/json" id="fbxItems">([\s\S]*?)<\/script>/)[1]);

let n = 0, fail = 0, eqs = 0, frs = 0, kept = []; const bad = (m) => { fail++; if (fail <= 25) console.log('FAIL', m); };
const seen = new Set();
function test(kind, s, where) {
  if (typeof s !== 'string' || !s || seen.has(kind + s)) return; seen.add(kind + s); n++;
  const out = kind === 'D' ? MD(s) : MT(s);
  if (kind === 'D' && ddMath.verify(s, ddMath.disp(s)).length) kept.push(s.replace(/<[^>]+>/g, '').slice(0, 70));
  const v = ddMath.verify(s, out); if (v.length) bad(`${where}: ${v.join('; ')} | ${s.slice(0, 90)}`);
  if (/<span class="dd-eq">\s*(<span class="dd-nw">\s*<\/span>)?\s*<\/span>/.test(out)) bad(`${where}: empty equation | ${s.slice(0, 90)}`);
  if (kind === 'T' && /dd-eq/.test(out)) bad(`${where}: block equation in a prompt/choice/hint | ${s.slice(0, 90)}`);
  if (/<i class="dd-v">/.test(out)) bad(`${where}: italic letter (no variables in this game) | ${s.slice(0, 90)}`);
  if (/<span class="dd-eq">(?:(?!<\/span><\/span>)[\s\S])*\b[ACGU]{3} → [ACGU]{3}\b/.test(out)) bad(`${where}: codon change centered | ${s.slice(0, 90)}`);
  eqs += (out.match(/class="dd-eq"/g) || []).length; frs += (out.match(/class="dd-fr"/g) || []).length;
}
const ROUNDS = +process.argv[2] || 200;
for (const m of Object.keys(GEN)) for (let i = 0; i < ROUNDS; i++) {
  let q; try { q = GEN[m](); } catch (e) { continue; /* a few generators need the real 3-D kit; the browser check covers them */ } if (!q) continue;
  test('D', q.why, m + ' why'); test('T', q.hint, m + ' hint'); test('T', q.html, m + ' prompt');
  (q.options || []).forEach(o => { test('T', o.html, m + ' choice'); if (o.key !== q.answer) test('D', reasonFor(q, o.key), m + ' reason'); });
}
for (const it of fbx.items) { test('D', it.w, it.id + ' w'); (it.y || []).forEach(y => test('D', y, it.id + ' y')); test('T', it.h, it.id + ' h'); }
// worked lines that must be centered, and a codon change that must stay in the sentence
for (const s of ['Formal charges: N with 4 bonds and 0 lone pairs: 5 − 0 − 4 = <b>+1</b>. Net charge <b>+1</b>.', '2 choices for position 1, 1 for position 2: 2 × 1 = <b>2</b>. For example Phe–His and His–Phe are different.'])
  if (!/dd-eq/.test(MD(s))) bad('worked line was not centered: ' + s);
if (/dd-eq/.test(MD('Only the second codon differs: GCU → GCC. The table shows both code for <b>alanine</b>.'))) bad('codon change was centered');
if (kept.length) console.log(`note: ${kept.length} text(s) kept inline because disp() would drop a character, e.g. "${kept[0]}"`);
console.log(`${n} strings from ${Object.keys(GEN).length} modes + ${fbx.items.length} exam items: ${eqs} centered equations, ${frs} stacked fractions, ${fail ? fail + ' FAILED' : 'all passed'}`);
process.exit(fail ? 1 : 0);
