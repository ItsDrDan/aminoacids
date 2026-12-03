#!/usr/bin/env node
/* Peptide lab embed checks (2026-12-03): ?embed=1&mode=build&seq=<codes>&task=join|cut, used by CHEM 3B Exp 12 Part A (the class peptide).
   From github/:  NODE_PATH=node_modules ~/.local/node/bin/node aminoacids/tools/check-pepembed.js
   In a 375 px frame inside a parent page:
   1. join: opens straight to the task (embed class, no menu, no New Question), the chain end is already on the bench, posts ready and height;
      a half-done build (nothing linked) is a prompt, not a try; wrong builds count as tries and Show Answer appears only after the 3rd;
      the right build (your amino acid after the chain, –OH + H removed as water) posts done {id: 'join-gly-ser', assisted: false};
      a reload keeps the finished task and posts done again; nothing is wider than 375 px; every chip is at least 44 px tall.
   2. cut: the wrong bond is refused (a try) and the right one posts done {id: 'cut-gly-ala-ser'}; a half-done cut survives a reload.
   3. Show Answer after 3 tries posts done with assisted: true.
   axe (WCAG 2.1 A/AA) finds no serious or critical issue in the join task.
   4. Normal play: ?mode=build without seq makes ordinary questions; the plain page shows the menu. */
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
  const tapG = (fr, g) => fr.evaluate(g => { const el = document.querySelector(`#questionArea .grp.hit[data-g="${g}"]`); if (!el) return false; el.dispatchEvent(new MouseEvent('click', {bubbles: true})); return true; }, g);
  const chip = (fr, k) => fr.click(`#questionArea .chip[data-k="${k}"]`);
  const shown = fr => fr.evaluate(() => !document.getElementById('showBtn').hidden && getComputedStyle(document.getElementById('showBtn')).display !== 'none');
  const status = fr => fr.evaluate(() => document.getElementById('feedback').textContent + ' | ' + ((document.querySelector('#questionArea .istatus') || {}).textContent || ''));
  try {
    /* 1. join */
    let {ctx, pg, fr} = await open('?embed=1&mode=build&seq=Gly-Ser&task=join'); let f = fr();
    const s = await f.evaluate(() => ({cls: document.documentElement.className, menu: getComputedStyle(document.getElementById('modeGrid')).display, next: document.getElementById('nextBtn').hidden,
      placed: [...document.querySelectorAll('#questionArea .bench .grp')].length > 0, chips: [...document.querySelectorAll('#questionArea .chip')].map(c => c.dataset.k), wide: document.documentElement.scrollWidth,
      small: [...document.querySelectorAll('#questionArea .chip,#checkBtn,#hintBtn')].filter(e => e.getBoundingClientRect().height && e.getBoundingClientRect().height < 44).length,
      prompt: document.getElementById('questionArea').textContent}));
    ok(/embed/.test(s.cls), 'join: no embed class'); ok(s.menu === 'none', 'join: menu shows'); ok(s.next, 'join: New Question shows');
    ok(s.placed, 'join: the chain end is not on the bench'); ok(s.chips.includes('Ser') && s.chips.length === 3 && !s.chips.includes('Gly'), 'join: tray ' + s.chips);
    ok(s.wide <= 376, 'join: wider than 375 px: ' + s.wide); ok(!s.small, 'join: ' + s.small + ' targets under 44 px');
    ok(/Remove the –OH from the –COOH group at the C-terminus of the chain/.test(s.prompt), 'join: the manual wording is missing');
    let m = await msgs(pg); ok(m.some(x => x.ready && x.id === 'join-gly-ser'), 'join: no ready message'); ok(m.some(x => x.height > 200), 'join: no height message');
    ok(!await shown(f), 'join: Show Answer visible at the start');
    await f.addScriptTag({content: AXE}); const ax = await f.evaluate(async () => (await axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']})).violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => v.id));
    ok(!ax.length, 'join: axe serious/critical: ' + ax.join(', '));
    /* a prompt, not a try: check before linking */
    await chip(f, 'Ser'); await f.click('#checkBtn'); ok(await f.evaluate(() => !document.getElementById('showBtn').hidden) === false, 'join: Show Answer after an unfinished check');
    /* three wrong builds: a distractor after the chain */
    const wrongK = s.chips.find(k => k !== 'Ser');
    for (let i = 0; i < 3; i++){ await f.click('#questionArea .resetbtn'); await chip(f, wrongK); await tapG(f, 'oh-0'); await tapG(f, 'h-1'); await f.click('#questionArea .cutbtn'); await pg.waitForTimeout(800);
      ok(!(await msgs(pg)).some(x => x.done), 'join: a wrong build posted done'); if (i < 2) { await f.click('#checkBtn'); ok(!await shown(f), 'join: Show Answer before 3 tries (try ' + (i + 1) + ')'); } else await f.click('#checkBtn'); }
    ok(await shown(f), 'join: Show Answer hidden after 3 tries');
    /* the right build */
    await f.click('#questionArea .resetbtn'); await chip(f, 'Ser'); ok(await tapG(f, 'oh-0'), 'join: no –OH target on the chain'); ok(await tapG(f, 'h-1'), 'join: no H target on Ser');
    await f.click('#questionArea .cutbtn'); await pg.waitForTimeout(800); await f.click('#checkBtn'); await pg.waitForTimeout(300);
    m = await msgs(pg); const d = m.find(x => x.done); ok(d && d.id === 'join-gly-ser' && d.assisted === false, 'join: right build did not post done: ' + JSON.stringify(d) + ' ' + await status(f));
    ok(!/Gly–Ser|glycylserine/.test(s.prompt), 'join: the prompt names the product');
    await pg.reload(); await pg.waitForTimeout(1000); f = fr(); m = await msgs(pg);
    ok(m.some(x => x.done && x.id === 'join-gly-ser'), 'join: reload did not post done again'); ok(await f.evaluate(() => document.getElementById('checkBtn').disabled), 'join: reload: Check still active');
    await ctx.close();
    /* 2. cut */
    ({ctx, pg, fr} = await open('?embed=1&mode=build&seq=Gly-Ala-Ser&task=cut')); f = fr();
    ok(/Break the peptide bond that joins your amino acid to the chain/.test(await f.evaluate(() => document.getElementById('questionArea').textContent)), 'cut: the manual wording is missing');
    await tapG(f, 'pb-0'); await f.click('#questionArea .addw'); await f.click('#checkBtn'); ok(!(await msgs(pg)).some(x => x.done), 'cut: the wrong bond posted done');
    ok(await f.evaluate(() => /Not quite/.test(document.getElementById('feedback').textContent)), 'cut: the wrong bond was not refused');
    await tapG(f, 'pb-1'); await pg.reload(); await pg.waitForTimeout(1000); f = fr();
    ok(await f.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('amino-pep-embed-cut-gly-ala-ser')).st.sel === 1; } catch (e){ return false; } }), 'cut: the picked bond was not kept across a reload');
    await tapG(f, 'pb-1'); await f.click('#questionArea .addw'); await f.click('#checkBtn'); await pg.waitForTimeout(300);
    m = await msgs(pg); const c = m.find(x => x.done); ok(c && c.id === 'cut-gly-ala-ser' && c.assisted === false, 'cut: right cut did not post done: ' + JSON.stringify(c));
    ok(await f.evaluate(() => document.documentElement.scrollWidth) <= 376, 'cut: wider than 375 px'); await ctx.close();
    /* 3. Show Answer → assisted */
    ({ctx, pg, fr} = await open('?embed=1&mode=build&seq=Ala-Val-Leu&task=cut')); f = fr();
    for (let i = 0; i < 3; i++){ await tapG(f, 'pb-0'); await f.click('#questionArea .addw'); await f.click('#checkBtn'); }
    ok(await shown(f), 'show: Show Answer hidden after 3 wrong cuts'); await f.click('#showBtn'); await pg.waitForTimeout(300);
    m = await msgs(pg); const a = m.find(x => x.done); ok(a && a.assisted === true && a.id === 'cut-ala-val-leu', 'show: Show Answer did not post assisted done: ' + JSON.stringify(a)); await ctx.close();
    /* 4. normal play */
    { const ctx2 = await b.newContext({viewport: {width: 1100, height: 900}}), p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push('plain: ' + e.message)); await p2.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
      await p2.goto(`${base}/aminoacids/?mode=build`); await p2.waitForTimeout(700);
      const r = await p2.evaluate(() => { const out = []; for (let i = 0; i < 30; i++){ nextQ(); out.push(state.q && (state.q.kind || 'mc')); } return {kinds: [...new Set(out)], menu: getComputedStyle(document.getElementById('modeGrid')).display, embed: document.documentElement.classList.contains('embed'), next: document.getElementById('nextBtn').hidden}; });
      ok(r.menu !== 'none' && !r.embed && !r.next, 'plain: page changed ' + JSON.stringify(r)); ok(r.kinds.includes('build') && r.kinds.includes('cut'), 'plain: build mode kinds ' + r.kinds);
      await ctx2.close(); }
  } catch (e){ fails++; console.log('FAIL', e.message); }
  errs.forEach(e => ok(false, 'page error: ' + e));
  await b.close(); srv.close(); console.log(`${n} peptide-embed checks: ${fails ? fails + ' FAILED' : 'all passed'}`); process.exit(fails ? 1 : 0); });
