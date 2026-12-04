#!/usr/bin/env node
/* Zwitterion & pH mode + lab embed checks (2026-12-02, round D).
   From github/:  NODE_PATH=node_modules ~/.local/node/bin/node aminoacids/tools/check-zwitterion.js
   (run-checks.js runs it from aminoacids/ with the same NODE_PATH). Needs Playwright; itsdrdan.github.io and YouTube are blocked.
   1. Chemistry: every model (the generic R amino acid + 13 amino acids x uncharged/zw/base/acid) has the right formula, full octets, and the right formal and net charges.
   2. Kit: ideal VSEPR angles at the alpha C, flat rings, the L amino acid, no balls inside each other, kit colors.
   3. Play: the generic amino acid (pink R ball) first; moving H+ by taps; kit limits; incomplete steps do not count as tries; Show Answer only after 3 tries;
      prompts, hints and wrong-answer feedback never show the product (–NH3+, –COO−) or its net charge.
   4. Embed: ?embed=1&mode=zw&aa=…&form=… posts ready, height and done {id, assisted, charge}; keeps the task across a reload;
      fits 375 px with no side scrolling and 44 px targets; the menu, hero and score are hidden.
   5. Normal play: 9 modes on the menu and every other mode still makes questions with no errors; axe finds no serious issue in the mode. */
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let fails = 0;
/* a finger tap on a ball: at the centre of its target (the page picks the nearest ball centre) */
const tapA = async (pg, frame, sel) => { const h = await frame.$(sel); if (!h) throw new Error('no ' + sel); await h.scrollIntoViewIfNeeded(); const bb = await h.boundingBox(); await pg.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); }; const ok = (c, msg) => { if (!c){ fails++; console.log('FAIL', msg); } };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)){ r.writeHead(404); r.end(); return; }
  r.writeHead(200, {'content-type': {'.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png'}[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
srv.listen(0, async () => { const port = srv.address().port, base = `http://localhost:${port}/aminoacids/`;
  const b = await chromium.launch(); const errs = [];
  const page = async (url, w) => { const p = await b.newPage({viewport: {width: w || 1100, height: 900}}); p.on('pageerror', e => errs.push(url + ': ' + e.message));
    await p.route(/itsdrdan\.github\.io|youtube/, r => r.abort()); await p.goto(base + url); await p.waitForTimeout(500); return p; };
  try {
    /* 1 + 2: chemistry and kit geometry */
    let p = await page('?mode=zw');
    const R = await p.evaluate(() => { const FORM = {R: 'C2H4NO2', Gly: 'C2H5NO2', Ala: 'C3H7NO2', Ser: 'C3H7NO3', Val: 'C5H11NO2', Leu: 'C6H13NO2', Thr: 'C4H9NO3', Cys: 'C3H7NO2S', Met: 'C5H11NO2S',
        Asp: 'C4H7NO4', Asn: 'C4H8N2O3', Lys: 'C6H14N2O2', Phe: 'C9H11NO2', Tyr: 'C9H11NO3'};
      const NET = {zw: 0, base: -1, acid: 1}, out = [];
      const V = {sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2])};
      /* 6-membered rings of heavy atoms (Phe, Tyr) */
      const rings6 = g => { const out = [], seen = new Set(), heavy = i => g.a[i].el !== 'H';
        for (let s = 0; s < g.a.length; s++){ if (!heavy(s)) continue; const path = [s];
          const dfs = v => { if (path.length === 6){ if (Kit3D.nbrs(g, v).some(x => x.k === s)){ const key = path.slice().sort((a, b) => a - b).join(); if (!seen.has(key)){ seen.add(key); out.push(path.slice()); } } return; }
            Kit3D.nbrs(g, v).forEach(x => { if (heavy(x.k) && !path.includes(x.k) && x.k > s){ path.push(x.k); dfs(x.k); path.pop(); } }); };
          dfs(s); }
        return out; };
      const formula = g => { const c = {}; g.a.forEach(x => c[x.el] = (c[x.el] || 0) + 1); return ['C', 'H', 'N', 'O', 'S'].map(e => c[e] ? e + (c[e] > 1 ? c[e] : '') : '').join(''); };
      ZW_AA.forEach(k => { const T = zwTemplate(k);
        if (formula(T.g) !== FORM[k]) out.push(`${k} formula ${formula(T.g)} (want ${FORM[k]})`);
        ['unch', 'zw', 'base', 'acid'].forEach(f => { const g = f === 'unch' ? zwG(T.g) : zwForm(T, f);
          g.a.forEach((x, i) => { if ((x.el === 'C' && Kit3D.bsum(g, i) !== 4) || (x.el !== 'H' && Kit3D.bsum(g, i) > 4) || (x.el !== 'H' && x.el !== 'R' && 2 * Kit3D.bsum(g, i) + 2 * zwLP(g, i) !== 8)) out.push(`${k} ${f}: atom ${i} ${x.el} breaks the octet`); if (x.el === 'H' && Kit3D.bsum(g, i) !== 1) out.push(`${k} ${f}: loose H`); });
          let want = f === 'unch' ? 0 : NET[f]; if (k === 'Asp' && f === 'base') want = -2; if (k === 'Lys' && f === 'acid') want = 2;
          if (zwNet(g) !== want) out.push(`${k} ${f}: net ${zwNet(g)} (want ${want})`);
          /* kit geometry */
          const G = zwLayout(zwG(g), T); if (T.heavy > 5){
            const P2 = G.P, a2 = V.sub(P2[0], P2[1]), b2 = V.sub(P2[2], P2[1]), c2 = V.sub(P2[5], P2[1]); if (!(V.dot(a2, V.cross(b2, c2)) > 0)) out.push(`${k} ${f}: not the L form`); }
          const nb = Kit3D.nbrs(g, 1).map(z => z.k); for (let x = 0; x < nb.length; x++) for (let y = x + 1; y < nb.length; y++){ const u = V.sub(G.P[nb[x]], G.P[1]), v = V.sub(G.P[nb[y]], G.P[1]); const ang = Math.acos(V.dot(u, v) / V.len(u) / V.len(v)) * 180 / Math.PI; if (Math.abs(ang - 109.47) > 1) out.push(`${k} ${f}: alpha-C angle ${ang.toFixed(1)}`); }
          for (let x = 0; x < g.a.length; x++) for (let y = x + 1; y < g.a.length; y++){ if (Kit3D.nbrs(g, x).some(z => z.k === y)) continue; if (V.len(V.sub(G.P[x], G.P[y])) < .9) out.push(`${k} ${f}: balls ${x} and ${y} overlap`); }
          rings6(g).forEach(r => { const P = r.map(i => G.P[i]), n0 = V.cross(V.sub(P[1], P[0]), V.sub(P[2], P[0])), n = n0.map(v => v / (V.len(n0) || 1)); P.forEach(q => { if (Math.abs(V.dot(V.sub(q, P[0]), n)) > .05) out.push(`${k} ${f}: ring not flat`); }); });
        });
        /* the model holds still while the H moves (Kit3D.layout keeps each ball's old position): backbone directions turn < 5 degrees */
        { const g = zwG(T.g), G1 = zwLayout(g, T), h = Kit3D.nbrs(g, 4).find(z => g.a[z.k].el === 'H').k; g.b = g.b.filter(x => x.i !== h && x.j !== h); g.b.push({i: 0, j: h, o: 1});
          const G2 = zwLayout(g, T); [0, 2, 3, 4].forEach(i => { const u = V.sub(G1.P[i], G1.P[1]), v = V.sub(G2.P[i], G2.P[1]), ang = Math.acos(Math.min(1, V.dot(u, v) / V.len(u) / V.len(v))) * 180 / Math.PI; if (ang > 5) out.push(`${k}: atom ${i} turned ${ang.toFixed(0)} degrees when the H moved`); }); }
      });
      const E = Kit3D.EL; if (!(E.C.color === 'black' && E.H.color === 'white' && E.O.color === 'red' && E.N.color === 'blue')) out.push('kit colors changed');
      return out; });
    R.forEach(m => ok(false, m)); console.log(`chemistry + kit: 14 models (R + 13 amino acids) x 4 forms checked${R.length ? ', ' + R.length + ' problems' : ''}`);

    /* 3: play */
    ok(/^Amino acid/.test(await p.textContent('#questionArea .prompt')), 'the first task is not the generic amino acid');
    ok(await p.evaluate(() => { const T = zwTemplate('R'); return T.g.a[5].el === 'R' && Kit3D.nbrs(T.g, 5).length === 1 && Kit3D.holesLeft(T.g, 5, ZKIT) === 0 && zwFormal(T.g, 5) === 0 && zwLP(T.g, 5) === 0; }), 'the R ball is not a one-hole, no-charge side chain');
    await tapA(p, p, '.zw-kit [data-za="5"]'); ok(/side chain/.test(await p.textContent('.zw-bar')), 'tapping the R ball does not explain the side chain'); await tapA(p, p, '.zw-kit [data-za="5"]');
    ok(await p.$eval('#showBtn', x => x.hidden), 'Show Answer visible before any try');
    const giveaway = /NH₃⁺|COO⁻|net charge (is )?[+−-]?\d/i;
    const texts = [await p.textContent('#questionArea')];
    await p.click('#hintBtn'); texts.push(await p.textContent('#hintBox'));
    await p.click('#checkBtn'); const f0 = await p.textContent('#feedback'); texts.push(f0);
    ok(/not changed/.test(f0), 'unchanged model feedback missing'); ok(await p.$eval('#showBtn', x => x.hidden), 'an unchanged model counted as a try');
    await tapA(p, p, '.zw-kit [data-za="9"]'); await tapA(p, p, '.zw-kit [data-za="3"]'); ok(/no open hole/.test(await p.textContent('.zw-msg')), 'kit limit (2-hole O) not enforced');
    for (let t = 0; t < 3; t++){ await p.click('.zw-bar [data-zact="take"]'); await p.click('#checkBtn'); texts.push(await p.textContent('#feedback'));
      ok(await p.$eval('#showBtn', x => x.hidden) === (t < 2), `Show Answer state wrong after try ${t + 1}`); await p.click('[data-ztool="undo"]'); await tapA(p, p, '.zw-kit [data-za="9"]'); }
    texts.forEach(t => ok(!giveaway.test(t), 'giveaway text: ' + t.slice(0, 120)));
    /* every form's hint and starting text, for each amino acid */
    const H = await p.evaluate(() => { const out = []; ZW_AA.forEach(k => ['zw', 'base', 'acid'].forEach(f => { const q = zwQ(k, f, {}); const d = document.createElement('div'); q.mount(d); out.push(d.textContent + ' ' + q.hint); })); return out; });
    H.forEach(t => ok(!giveaway.test(t), 'giveaway in a prompt or hint: ' + t.slice(0, 120)));
    /* solve by taps: move H, set charges, type the net charge */
    await p.click('.zw-bar [data-zact="none"]'); await tapA(p, p, '.zw-kit [data-za="9"]'); await tapA(p, p, '.zw-kit [data-za="0"]');
    await p.click('#checkBtn'); ok(/set the formal charges/.test(await p.textContent('#feedback')), 'charges step message missing');
    await tapA(p, p, '.zw-draw [data-za="0"]'); await p.click('.zw-bar [data-zch="1"]');
    await tapA(p, p, '.zw-kit [data-za="4"]'); await p.click('.zw-bar [data-zch="-1"]'); await p.fill('.zw-net input', '0'); await p.click('#checkBtn');
    ok(/Correct/.test(await p.textContent('#feedback')), 'solving the generic amino acid by taps failed: ' + (await p.textContent('#feedback')).slice(0, 100));
    /* other modes still work, 9 modes on the menu (Nucleic Acid Bench added 2026-12-03) */
    ok((await p.$$('#modeGrid .mode-btn')).length === 9, 'menu does not have 9 modes');
    for (const m of ['aa', 'build', 'codon', 'name', 'levels', 'interact', 'zw', 'na', 'exam', 'aa']){ await p.click(`[data-mode="${m}"]`); await p.waitForTimeout(80); if (m !== 'exam') for (let i = 0; i < 6; i++){ await p.click('#nextBtn'); } }
    /* axe on the mode */
    await p.click('[data-mode="zw"]'); await p.addScriptTag({path: path.join(ROOT, 'node_modules', 'axe-core', 'axe.min.js')});
    const ax = await p.evaluate(async () => (await axe.run('#practice', {runOnly: ['wcag2a', 'wcag2aa']})).violations.filter(v => /serious|critical/.test(v.impact)).map(v => v.id + ': ' + v.nodes.length));
    ok(!ax.length, 'axe: ' + ax.join(', ')); await p.close();

    /* 4: embed */
    const pp = await b.newPage({viewport: {width: 375, height: 800}}); pp.on('pageerror', e => errs.push('embed: ' + e.message)); await pp.route(/itsdrdan\.github\.io|youtube/, r => r.abort());
    await pp.goto(base + "?mode=aa"); await pp.waitForTimeout(300);
    await pp.setContent(`<iframe style="width:375px;height:760px;border:0" src="${base}?embed=1&mode=zw&aa=lys&form=acid"></iframe><script>window.msgs=[];addEventListener("message",e=>msgs.push(e.data))</script>`);
    await pp.waitForTimeout(1200); let fr = pp.frames().find(x => /embed=1/.test(x.url()));
    const m0 = await pp.evaluate(() => msgs); ok(m0.some(m => m.ready && m.id === 'lys-acid' && m.game === 'aminoacids'), 'no ready message'); ok(m0.some(m => m.height > 300), 'no height message');
    ok(/Lysine/.test(await fr.textContent('#questionArea .prompt')), 'embed did not open lysine');
    ok(!(await fr.isVisible('#modeGrid')) && !(await fr.isVisible('.hero')) && !(await fr.isVisible('#nextBtn')), 'embed shows the menu, hero or New Question');
    ok(await fr.evaluate(() => document.documentElement.scrollWidth <= 376), 'embed scrolls sideways at 375 px');
    const small = await fr.evaluate(() => [...document.querySelectorAll('#practice button')].filter(x => x.offsetParent && (x.getBoundingClientRect().width < 43.5 || x.getBoundingClientRect().height < 43.5)).map(x => x.className + ' ' + (x.getAttribute('aria-label') || x.textContent)).slice(0, 5));
    ok(!small.length, 'targets under 44 px: ' + small.join('; '));
    /* acid starts from the zwitterion: add H+ to the –COO− oxygen (index 4), reload, it is still there */
    await tapA(pp, fr, '.zw-kit [data-za="4"]'); await fr.click('.zw-bar [data-zact="add"]');
    await fr.evaluate(() => location.reload()); await pp.waitForTimeout(1200); fr = pp.frames().find(x => /embed=1/.test(x.url()));
    ok(await fr.evaluate(() => /: 2 bonds, 1 H/.test(document.querySelector('.zw-kit [data-za="4"]').getAttribute('aria-label'))), 'half-done task lost on reload');
    /* side-chain N is the last heavy atom (index 10 for Lys: N CA C O O + 5 side atoms) */
    const sideN = await fr.evaluate(() => { const T = zwTemplate('Lys'); return T.sideN; });
    await fr.click('[data-zview="draw"]'); await tapA(pp, fr, `.zw-draw [data-za="${sideN}"]`); await fr.click('.zw-bar [data-zact="add"]');
    for (const [i, v] of [[4, 0], [sideN, 1]]){ await tapA(pp, fr, `.zw-draw [data-za="${i}"]`); await fr.click(`.zw-bar [data-zch="${v}"]`); }
    await fr.fill('.zw-net input', '+2'); await fr.click('#checkBtn'); await pp.waitForTimeout(300);
    const m1 = await pp.evaluate(() => msgs.filter(m => m.done)); ok(m1.length === 1 && m1[0].id === 'lys-acid' && m1[0].charge === 2 && m1[0].assisted === false, 'done message wrong: ' + JSON.stringify(m1));
    const h = await fr.evaluate(() => Math.ceil(document.querySelector('.app').getBoundingClientRect().height)); console.log('embed height at 375 px (Lys acid, done):', h);
    await pp.close();
    for (const [aa, f] of [['gly', 'zw'], ['gly', 'base'], ['gly', 'acid'], ['tyr', 'zw']]){ const q = await page(`?embed=1&mode=zw&aa=${aa}&form=${f}`, 375); console.log(`embed height ${aa}-${f} at 375 px:`, await q.evaluate(() => Math.ceil(document.querySelector('.app').getBoundingClientRect().height))); await q.close(); }
  } catch (e){ fails++; console.log('FAIL (exception)', e.message.split('\n')[0]); }
  errs.forEach(e => ok(false, 'page error ' + e));
  await b.close(); srv.close();
  console.log(fails ? `${fails} problem(s)` : 'all checks pass'); process.exit(fails ? 1 : 0); });
