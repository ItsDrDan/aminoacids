#!/usr/bin/env node
/* Nucleic Acid Bench checks (2026-12-03, CHEM 3B Exp 15 A.3 and A.4): ?embed=1&mode=na&task=pair&bases=AT|GC|AC and task=strand&seq=GA.
   From github/:  NODE_PATH=node_modules ~/.local/node/bin/node aminoacids/tools/check-naembed.js
   In a 375 px frame inside a parent page:
   1. pair A–T: opens straight to the task (embed class, no menu, no New Question), posts ready and height, uses the manual's wording, nothing wider
      than 375 px, every tap target at least 44 px tall, axe (WCAG 2.1 A/AA) finds no serious or critical issue; no green before Check; checking
      before pushing or drawing is a prompt, not a try; a line from a C–H, N–H to N–H, crossed rows and ✋ are tries; Show Answer only after 3;
      the 2 right lines post done {id: 'pair-at', assisted: false}; a reload keeps the finished task and posts done again.
   2. pair G–C: 2 of 3 lines is a try; all 3 pass. 3. pair A–C: any line is a try; ✋ No H bonds passes.
   4. strand G–A: the swapped water (H from the phosphate, –OH from C3′) is a try; wrong end labels and the parallel partner are tries;
      the right join, 5′ top / 3′ bottom, the partner turned and labeled, posts done {id: 'strand-ga'}; half-done work survives a reload.
   5. Show Answer after 3 tries posts done with assisted: true. 6. Bad parameters fall back to normal play; ?mode=na makes pair and strand
      questions and the plain page shows the menu with the Nucleic Acid Bench card. */
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
let fails = 0, n = 0; const ok = (c, msg) => { n++; if (!c){ fails++; console.log('FAIL', msg); } };
const PARENT = `<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe id="f" title="game" style="width:375px;height:1100px;border:0"></iframe>
<script>window.msgs=[];addEventListener('message',e=>{if(e.data&&e.data.source==='drdan-game')msgs.push(e.data)});document.getElementById('f').src='/aminoacids/index.html'+location.search;</script>`;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/parent.html'){ r.writeHead(200, {'content-type': 'text/html'}); return r.end(PARENT); }
  let f = path.join(ROOT, u); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f)){ r.writeHead(404); r.end(); return; }
  r.writeHead(200, {'content-type': {'.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml'}[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
srv.listen(0, '127.0.0.1', async () => { const base = `http://127.0.0.1:${srv.address().port}`;
  const b = await chromium.launch(); const errs = [];
  const open = async qs => { const ctx = await b.newContext({viewport: {width: 400, height: 1100}}), pg = await ctx.newPage();
    pg.on('pageerror', e => errs.push(qs + ': ' + e.message)); await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await pg.goto(`${base}/parent.html${qs}`); await pg.waitForTimeout(900); return {ctx, pg, fr: () => pg.frame({url: /aminoacids\/index\.html/})}; };
  const msgs = pg => pg.evaluate(() => msgs);
  const tap = (fr, g) => fr.evaluate(g => { const el = document.querySelector(`#questionArea .grp.hit[data-g="${g}"]`); if (!el) return false; el.dispatchEvent(new MouseEvent('click', {bubbles: true})); return true; }, g);
  const line = async (fr, l, r) => { await tap(fr, 'L' + l); await tap(fr, 'R' + r); };
  const btn = (fr, s) => fr.click('#questionArea ' + s);
  const check = async (fr, pg) => { await fr.click('#checkBtn'); await pg.waitForTimeout(150); };
  const shown = fr => fr.evaluate(() => !document.getElementById('showBtn').hidden && getComputedStyle(document.getElementById('showBtn')).display !== 'none');
  const fbk = fr => fr.evaluate(() => document.getElementById('feedback').className + ' | ' + document.getElementById('feedback').textContent);
  const green = fr => fr.evaluate(() => /\bgood\b/.test(document.getElementById('feedback').className) || !!document.querySelector('#questionArea .istatus.ok') || /#2f9a52/.test(document.getElementById('questionArea').innerHTML));
  const layout = fr => fr.evaluate(() => ({cls: document.documentElement.className, menu: getComputedStyle(document.getElementById('modeGrid')).display, next: document.getElementById('nextBtn').hidden, wide: document.documentElement.scrollWidth,
    small: [...document.querySelectorAll('#questionArea .grp.hit .hitbox,#questionArea button,#checkBtn,#hintBtn')].filter(e => { const h = e.getBoundingClientRect().height; return h && h < 44; }).length,
    text: document.getElementById('questionArea').textContent}));
  const axe = async f => { await f.addScriptTag({content: AXE}); return f.evaluate(async () => (await axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']})).violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => v.id)); };
  try {
    /* 1. pair A–T */
    let {ctx, pg, fr} = await open('?embed=1&mode=na&task=pair&bases=AT'); let f = fr();
    let s = await layout(f);
    ok(/embed/.test(s.cls) && s.menu === 'none' && s.next, 'pair: not an embed ' + JSON.stringify(s).slice(0, 200));
    ok(s.wide <= 376, 'pair: wider than 375 px: ' + s.wide); ok(!s.small, 'pair: ' + s.small + ' targets under 44 px');
    ok(/each N–H on one base points at an O or N on the other base, as in Figure 3/.test(s.text), 'pair: the manual wording is missing');
    let m = await msgs(pg); ok(m.some(x => x.ready && x.id === 'pair-at') && m.some(x => x.height > 200), 'pair: no ready/height message');
    let ax = await axe(f); ok(!ax.length, 'pair: axe serious/critical: ' + ax.join(', '));
    await check(f, pg); ok(!await shown(f) && /Push the two bases together/.test(await fbk(f)), 'pair: unpushed check was not a prompt');
    await btn(f, '.pushbtn'); await check(f, pg); ok(!await shown(f), 'pair: an empty check counted as a try');
    ok(!await green(f), 'pair: green before Check');
    await line(f, 2, 2); await check(f, pg); ok(/C–H does not form/.test(await fbk(f)), 'pair: a C–H line was not refused: ' + await fbk(f));
    await btn(f, '.clearbtn'); await line(f, 0, 1); await check(f, pg); ok(/straight across/.test(await fbk(f)), 'pair: a crossed line was not refused');
    ok(!await shown(f), 'pair: Show Answer before 3 tries');
    await btn(f, '.clearbtn'); await btn(f, '.nonebtn'); await check(f, pg); ok(/Look again/.test(await fbk(f)) && await shown(f), 'pair: ✋ was not a try, or Show Answer missing after 3');
    ok(!(await msgs(pg)).some(x => x.done), 'pair: a wrong try posted done');
    await btn(f, '.nonebtn'); await line(f, 0, 0); ok(!await green(f), 'pair: a right line turned green before Check');
    await check(f, pg); ok(/another N–H/.test(await fbk(f)), 'pair: 1 of 2 lines passed');
    await line(f, 1, 1); s = await layout(f); ok(s.wide <= 376, 'pair: wider after drawing'); await check(f, pg);
    m = await msgs(pg); let d = m.find(x => x.done); ok(d && d.id === 'pair-at' && d.assisted === false, 'pair: the right lines did not post done: ' + JSON.stringify(d) + ' ' + await fbk(f));
    ok(/2 hydrogen bonds/.test(await fbk(f)) && /Model done/.test(await fbk(f)), 'pair: no why after done');
    await pg.reload(); await pg.waitForTimeout(1000); f = fr(); m = await msgs(pg);
    ok(m.some(x => x.done && x.id === 'pair-at') && await f.evaluate(() => document.getElementById('checkBtn').disabled), 'pair: reload lost the finished task'); await ctx.close();
    /* 2. G–C */
    ({ctx, pg, fr} = await open('?embed=1&mode=na&task=pair&bases=GC')); f = fr(); await btn(f, '.pushbtn');
    await line(f, 0, 0); await line(f, 1, 1); await check(f, pg); ok(!(await msgs(pg)).some(x => x.done), 'G–C: 2 of 3 lines passed');
    await line(f, 2, 2); await check(f, pg); ok((await msgs(pg)).some(x => x.done && x.id === 'pair-gc'), 'G–C: 3 lines did not pass'); ok(/3 hydrogen bonds/.test(await fbk(f)), 'G–C: why'); await ctx.close();
    /* 3. A–C */
    ({ctx, pg, fr} = await open('?embed=1&mode=na&task=pair&bases=AC')); f = fr(); await btn(f, '.pushbtn');
    await line(f, 0, 0); await check(f, pg); ok(/N–H to an N–H/.test(await fbk(f)), 'A–C: N–H to N–H not refused: ' + await fbk(f));
    await btn(f, '.clearbtn'); await line(f, 1, 1); await check(f, pg); ok(/two lone-pair atoms/.test(await fbk(f)), 'A–C: lone pair to lone pair not refused');
    await btn(f, '.clearbtn'); await btn(f, '.nonebtn'); await check(f, pg); ok((await msgs(pg)).some(x => x.done && x.id === 'pair-ac'), 'A–C: ✋ did not pass'); ok(/no hydrogen bonds/.test(await fbk(f)), 'A–C: why'); await ctx.close();
    /* 4. strand */
    ({ctx, pg, fr} = await open('?embed=1&mode=na&task=strand&seq=GA')); f = fr(); s = await layout(f);
    ok(s.wide <= 376, 'strand: wider than 375 px: ' + s.wide); ok(!s.small, 'strand: ' + s.small + ' targets under 44 px');
    ok(/the phosphate on C5′ of one nucleotide bonds to the O of the –OH on C3′ of the other, and water is removed/.test(s.text), 'strand: the manual wording is missing');
    ax = await axe(f); ok(!ax.length, 'strand: axe serious/critical: ' + ax.join(', '));
    await check(f, pg); ok(/Join your two nucleotides first/.test(await fbk(f)) && !await shown(f), 'strand: unjoined check was not a prompt');
    await btn(f, '[data-p="oh3"]'); await btn(f, '[data-p="ohp"]'); await btn(f, '.cutbtn'); ok(/Water is H–O–H/.test(await f.evaluate(() => document.querySelector('#questionArea .istatus').textContent)), 'strand: two –OH were not refused');
    await btn(f, '[data-p="ohp"]'); await btn(f, '[data-p="hp"]'); await btn(f, '.cutbtn'); await check(f, pg); ok(/which O stays/.test(await fbk(f)), 'strand: the swapped water was not a try: ' + await fbk(f));
    await btn(f, '[data-p="h3"]'); await btn(f, '[data-p="ohp"]'); await btn(f, '.cutbtn'); ok(!await green(f), 'strand: green after joining, before Check');
    await btn(f, '[data-end="t"]'); await btn(f, '[data-end="t"]'); await btn(f, '[data-end="b"]'); /* top 3′, bottom 5′: wrong */
    await btn(f, '[data-end="pf"]'); await btn(f, '[data-end="pf"]'); await btn(f, '[data-end="pt"]'); /* partner: its 5′ end labeled 3′ and its 3′ end 5′ (wrong) */
    await check(f, pg); ok(/labels on your strand/.test(await fbk(f)), 'strand: wrong end labels were not a try: ' + await fbk(f));
    ok(!await shown(f), 'strand: Show Answer after 2 tries');
    await btn(f, '[data-end="t"]'); await btn(f, '[data-end="t"]'); await btn(f, '[data-end="b"]'); /* t: 3′→''→5′; b: 5′→3′ */
    await pg.reload(); await pg.waitForTimeout(1000); f = fr();
    ok(await f.evaluate(() => { try { const W = JSON.parse(sessionStorage.getItem('amino-na-embed-strand-ga')); return W.st.join === 'ok' && W.st.ends.t === '5′' && W.st.ends.b === '3′'; } catch (e){ return false; } }), 'strand: half-done work lost on reload');
    await check(f, pg); ok(/do not pair/.test(await fbk(f)), 'strand: the parallel partner was not refused: ' + await fbk(f));
    ok(await shown(f), 'strand: Show Answer missing after 3 tries');
    await btn(f, '.turnbtn'); await check(f, pg); ok(!(await msgs(pg)).some(x => x.done) && /labels on the other group/.test(await fbk(f)), 'strand: wrong partner labels passed: ' + await fbk(f));
    /* turned: top tag is the partner's 3′ end (pt), bottom its 5′ end (pf); pf is 5′ already, pt was set to 3′ */
    s = await f.evaluate(() => ({pf: document.querySelector('[data-end="pf"]').textContent, pt: document.querySelector('[data-end="pt"]').textContent}));
    if (s.pt !== '3′') { while ((await f.evaluate(() => document.querySelector('[data-end="pt"]').textContent)) !== '3′') await btn(f, '[data-end="pt"]'); }
    while ((await f.evaluate(() => document.querySelector('[data-end="pf"]').textContent)) !== '5′') await btn(f, '[data-end="pf"]');
    await check(f, pg); m = await msgs(pg); d = m.find(x => x.done); ok(d && d.id === 'strand-ga', 'strand: the right strand did not post done: ' + JSON.stringify(d) + ' ' + await fbk(f));
    ok(/antiparallel/.test(await fbk(f)), 'strand: no why'); await ctx.close();
    /* 5. Show Answer */
    ({ctx, pg, fr} = await open('?embed=1&mode=na&task=pair&bases=GC')); f = fr(); await btn(f, '.pushbtn'); await btn(f, '.nonebtn');
    for (let i = 0; i < 3; i++) await check(f, pg);
    ok(await shown(f), 'show: Show Answer hidden after 3 tries'); await f.click('#showBtn'); await pg.waitForTimeout(300);
    d = (await msgs(pg)).find(x => x.done); ok(d && d.assisted === true && d.id === 'pair-gc', 'show: Show Answer did not post assisted done: ' + JSON.stringify(d)); await ctx.close();
    /* 6. bad parameters and normal play */
    ({ctx, pg, fr} = await open('?embed=1&mode=na&task=strand&seq=GC')); f = fr(); ok(!(await msgs(pg)).some(x => x.ready), 'bad seq: posted ready'); await ctx.close();
    { const ctx2 = await b.newContext({viewport: {width: 1100, height: 900}}), p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push('plain: ' + e.message)); await p2.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
      await p2.goto(`${base}/aminoacids/?mode=na`); await p2.waitForTimeout(700);
      const r = await p2.evaluate(() => { const out = []; for (let i = 0; i < 20; i++){ nextQ(); out.push(state.q && state.q.kind); } return {kinds: [...new Set(out)], card: !!document.querySelector('.mode-btn[data-mode="na"] img[src*="mode-codon"]'), embed: document.documentElement.classList.contains('embed'), next: document.getElementById('nextBtn').hidden}; });
      ok(r.card && !r.embed && !r.next, 'plain: page changed ' + JSON.stringify(r)); ok(r.kinds.includes('napair') && r.kinds.includes('nastrand'), 'plain: na kinds ' + r.kinds);
      await ctx2.close(); }
  } catch (e){ fails++; console.log('FAIL', e.message); }
  errs.forEach(e => ok(false, 'page error: ' + e));
  await b.close(); srv.close(); console.log(`${n} nucleic-acid embed checks: ${fails ? fails + ' FAILED' : 'all passed'}`); process.exit(fails ? 1 : 0); });
