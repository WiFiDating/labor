/* ============================================================
   Faden-Spiel (Prototyp)
   Lotse sieht das Labyrinth. Der Blinde sieht nur den leuchtenden Punkt (den Faden) und zieht ihn mit dem Finger.
   Berührt der Faden eine Wand, reißt er. Gesprochen wird in echt, hier im Labor rufst du dem anderen Handy selbst zu
   (oder nutzt die Zuruf-Knöpfe, wenn der Blinde ein Bot ist).
   Gebaut als Eisbrecher und als Last-Test: Der Blinde schickt 30 Mal pro Sekunde seine Position (16 Byte) an den Lotsen.
   ============================================================ */
const GAME = { cols: 5, rows: 6, T: 0.04, R: 0.075, HZ: 30, BYTES: 16 };
const gRng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function gMakeMaze(seed) {
  const r = gRng(seed), C = GAME.cols, R = GAME.rows, T = GAME.T;
  const v = Array.from({ length: R }, () => Array(C).fill(true));   /* Wand rechts der Zelle */
  const h = Array.from({ length: R }, () => Array(C).fill(true));   /* Wand unter der Zelle */
  const seen = Array.from({ length: R }, () => Array(C).fill(false)); const st = [[0, 0]]; seen[0][0] = true;
  while (st.length) {
    const [x, y] = st[st.length - 1];
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy, dx, dy]).filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < C && ny < R && !seen[ny][nx]);
    if (!nb.length) { st.pop(); continue; }
    const [nx, ny, dx, dy] = nb[Math.floor(r() * nb.length)];
    if (dx === 1) v[y][x] = false; else if (dx === -1) v[ny][nx] = false; else if (dy === 1) h[y][x] = false; else h[ny][nx] = false;
    seen[ny][nx] = true; st.push([nx, ny]);
  }
  const rects = [[-T, -T, C + T, T], [-T, R - T, C + T, R + T], [-T, -T, T, R + T], [C - T, -T, C + T, R + T]];
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
    if (x < C - 1 && v[y][x]) rects.push([x + 1 - T, y - T, x + 1 + T, y + 1 + T]);
    if (y < R - 1 && h[y][x]) rects.push([x - T, y + 1 - T, x + 1 + T, y + 1 + T]);
  }
  const open = (x, y) => { const o = []; if (x < C - 1 && !v[y][x]) o.push([x + 1, y]); if (x > 0 && !v[y][x - 1]) o.push([x - 1, y]); if (y < R - 1 && !h[y][x]) o.push([x, y + 1]); if (y > 0 && !h[y - 1][x]) o.push([x, y - 1]); return o; };
  return { rects, open };
}
function gPath(m, sx, sy) {      /* kürzester Weg von Zelle (sx, sy) zum Ziel */
  const C = GAME.cols, R = GAME.rows, prev = new Map(), q = [[sx, sy]]; prev.set(sx + ',' + sy, null);
  while (q.length) { const [x, y] = q.shift(); if (x === C - 1 && y === R - 1) break; for (const [nx, ny] of m.open(x, y)) { const k = nx + ',' + ny; if (!prev.has(k)) { prev.set(k, [x, y]); q.push([nx, ny]); } } }
  const out = []; let c = [C - 1, R - 1]; while (c) { out.unshift(c); c = prev.get(c[0] + ',' + c[1]); } return out;
}
function gHit(m, x, y) {
  for (const [x0, y0, x1, y1] of m.rects) { const cx = Math.max(x0, Math.min(x, x1)), cy = Math.max(y0, Math.min(y, y1)); if ((x - cx) ** 2 + (y - cy) ** 2 < GAME.R ** 2) return true; }
  return false;
}

/* ---------- Ablauf ---------- */
const gOther = (g, p) => W.P.get(p.id === g.from ? g.to : g.from);
function gameBusy() { return W.game && W.game.state !== 'done'; }
function gameInvite(from, to) {
  if (!from || !to) return;
  if (W.game) { if (from.phone) from.phone.toast('Es läuft schon ein Faden-Spiel.'); return; }
  const c = chatOf(from, to); if (c.ended || !from.inZone || !to.inZone) return;
  W.game = { from: from.id, to: to.id, a: from.id, b: to.id, state: 'invite', round: 1, seed: Math.floor(Math.random() * 1e9), left: {} };
  W.L(`🧵 ${from.name} lädt ${to.name} zum Faden-Spiel ein (${from.name} ist Lotse, ${to.name} ist blind)`);
  if (typeof gameNet === 'function' && !from.real) gameNet('invite', W.game);
  notify(to, `${from.name} lädt dich zum Faden-Spiel ein`, 'msg');
  redraw(from); redraw(to);
  if (to.bot) W.after(1500 + Math.random() * 2500, () => { if (W.game && W.game.state === 'invite' && W.game.to === to.id) { if (Math.random() < .85) gameAnswer(to, true); else { sendBotLine(to, from, 'Heute lieber nicht, aber danke 🙂'); gameAnswer(to, false); } } });
}
function sendBotLine(bot, human, text) {
  const c = chatOf(human, bot); const m = { mine: false, text, t: W.vt }; c.msgs.push(m); c.unread++; redraw(human);
}
function gameAnswer(p, yes) {
  const g = W.game; if (!g || g.state !== 'invite') return;
  const inviter = W.P.get(g.from), invitee = W.P.get(g.to);
  if (p.id !== g.to && p.id !== g.from) return;
  if (p.id === g.from || !yes) {   /* Zurückziehen oder Ablehnen: ohne Druck, ohne Begründung */
    W.L(`🧵 Faden-Spiel nicht gestartet (${p.id === g.from ? inviter.name + ' zieht zurück' : invitee.name + ' möchte gerade nicht'})`);
    const ph = [inviter, invitee].filter(x => x && !x.bot && x.phone);
    if (!p.real && typeof gameNet === 'function') gameNet('no', g);
    W.game = null; ph.forEach(x => { if (x.phone.screen === 'spiel') { x.phone.screen = 'chat'; x.phone.built = null; } redraw(x); });
    if (p.id === g.to && inviter && inviter.phone) inviter.phone.toast(`${invitee.name} möchte gerade nicht. Kein Problem.`);
    return;
  }
  if (!p.real && typeof gameNet === 'function') gameNet('yes', g);
  const mz = gMakeMaze(g.seed);
  Object.assign(g, { state: 'play', maze: mz, t0: performance.now(), tEnd: 0, bx: .5, by: .5, tx: null, ty: null, hist: [{ t: performance.now(), x: .5, y: .5 }], sent: 0, lastHist: 0, dir: [0, 0], hint: '', hintAt: 0, lastHintAt: 0, vx: 0, vy: 0, _px: null, _py: null, holeAt: 0, left: {} });
  W.L(`🧵 Faden-Spiel startet (Runde ${g.round}): ${W.P.get(g.a).name} ist Lotse, ${W.P.get(g.b).name} ist blind`);
  gamePhones().forEach(x => { x.phone.screen = 'spiel'; x.phone.built = null; x.phone.render(); });
  gameLoop();
}
function gameAgain(p) {
  const g = W.game; if (!g || (g.state !== 'torn' && g.state !== 'won')) return;
  const o = gOther(g, p); if (!o || !o.inZone) return;
  [g.a, g.b] = [g.b, g.a]; g.from = p.id; g.to = o.id; g.state = 'invite'; g.round++; g.seed = Math.floor(Math.random() * 1e9); g.left = {};
  W.L(`🧵 ${p.name} fragt nach einer neuen Runde (Rollen getauscht)`);
  if (!p.real && typeof gameNet === 'function') gameNet('again', g);
  redraw(p); redraw(o);
  if (o.bot) W.after(1200 + Math.random() * 1500, () => { if (W.game && W.game.state === 'invite' && W.game.to === o.id) gameAnswer(o, Math.random() < .8); });
}
function gameBack(p) {
  const g = W.game; if (!g) return;
  if (g.state === 'invite') return gameAnswer(p, false);
  const o = gOther(g, p); g.left[p.id] = true;
  if (!p.real && typeof gameNet === 'function') gameNet('bye', g);
  if (g.state === 'play') { gameEnd(g, 'abort', p); }
  p.phone.screen = 'chat'; p.phone.chatWith = o.id; p.phone.built = null; p.phone.render();
  if (g.left[g.from] && g.left[g.to] || (o && (o.bot || o.real))) W.game = null;
}
function gameAbort(p) {      /* Spieler hat die Zone verlassen */
  const g = W.game; if (!g || (p.id !== g.from && p.id !== g.to)) return;
  const o = gOther(g, p); W.L(`🧵 Faden-Spiel beendet (${p.name} hat die Zone verlassen)`);
  W.game = null; if (o && o.phone) { if (o.phone.screen === 'spiel') { o.phone.screen = 'chat'; o.phone.built = null; } o.phone.toast('Faden-Spiel beendet, die andere Person ist weg.'); redraw(o); }
}
function gameCmd(p, d) {     /* Zuruf-Knöpfe: nur, wenn der Blinde ein Bot ist */
  const g = W.game; if (!g || g.state !== 'play') return; const b = W.P.get(g.b); if (!b || !b.bot) return;
  const dirs = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1], s: [0, 0] };
  const to = dirs[d]; if (!to) return;
  W.after(350 + Math.random() * 500, () => { if (W.game === g && g.state === 'play') g.dir = to; });
}
function gamePhones() { const g = W.game; return g ? [W.P.get(g.a), W.P.get(g.b)].filter(x => x && !x.bot && x.phone) : []; }
function gameEnd(g, how, who) {
  if (g.state !== 'play') return;
  g.state = how === 'abort' ? 'done' : how; g.tEnd = performance.now();
  if (how !== 'abort' && typeof gameNet === 'function') gameNet('end', g);
  const secs = ((g.tEnd - g.t0) / 1000), mmss = `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`;
  const kb = (g.sent * GAME.BYTES / 1024).toFixed(1), lag = Math.round(typeof ECHT !== 'undefined' && ECHT.on ? (ECHT.rtt || 0) : (W.cfg.lag != null ? W.cfg.lag : 15));
  if (how === 'abort') { W.L(`🧵 Faden-Spiel abgebrochen von ${who.name} nach ${mmss}`); return; }
  g.mmss = mmss; g.kb = kb;
  const txt = how === 'won' ? `Geschafft in ${mmss}` : `Faden gerissen nach ${mmss}`;
  W.L(`🧵 Faden-Spiel: ${txt}. ${g.sent} Positionspakete (${GAME.HZ} pro Sekunde, ${GAME.BYTES} Byte), zusammen ${kb} KB, Funkverzögerung ${lag} ms`, how === 'won' ? 'g' : 'w');
  const a = W.P.get(g.a), b = W.P.get(g.b);
  for (const [x, y] of [[a, b], [b, a]]) if (x && y && !x.bot) { const c = chatOf(x, y); c.msgs.push({ sys: true, game: true, text: `Faden-Spiel: ${txt}`, t: W.vt }); }
  if (navigator.vibrate && how === 'torn') try { navigator.vibrate(120); } catch (e) {}
  gamePhones().forEach(x => x.phone.render());
}
function gameHole() { if (W.game && W.game.state === 'play') { W.game.holeAt = performance.now(); W.L('📡 Funkloch im Faden-Spiel (1 s): Der Lotse sieht den Faden kurz nicht weiter laufen'); } }

/* ---------- Schleife ---------- */
let gLoop = 0, gLast = 0;
function gameLoop() {
  if (gLoop) return; gLoop = 1; gLast = performance.now();
  const f = () => {
    const g = W.game;
    if (!g || g.state === 'invite' || g.state === 'done' && !gamePhones().length) { gLoop = 0; if (!g) return; }
    const now = performance.now(), dt = Math.min(.05, (now - gLast) / 1000); gLast = now;
    if (g && g.state === 'play') gameStep(g, dt, now);
    if (g) gamePhones().forEach(x => { if (x.phone.screen === 'spiel') spielFrame(x.phone, now); });
    if (gLoop) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}
function gameStep(g, dt, now) {
  const b = W.P.get(g.b), a = W.P.get(g.a); if (!a || !b) return;
  if (b.real) return;                                /* Echt: Der Blinde ist auf dem anderen Handy, Positionen kommen per Funk */
  let speed = 0, tx = null, ty = null;
  if (!b.bot) {
    const t = b.phone && b.phone._gt; if (t) { tx = t.x; ty = t.y; speed = 5; }
  } else {                                           /* Bot ist blind: läuft in die zugerufene Richtung */
    const [dx, dy] = g.dir; if (dx || dy) { tx = g.bx + dx * 5; ty = g.by + dy * 5; speed = 1.5; }
  }
  if (tx != null) {
    let left = Math.min(speed * dt, Math.hypot(tx - g.bx, ty - g.by)); const d = Math.hypot(tx - g.bx, ty - g.by) || 1;
    const sx = (tx - g.bx) / d * .02, sy = (ty - g.by) / d * .02;
    while (left > 0) {
      const st = Math.min(.02, left); left -= st; const nx = g.bx + sx * st / .02, ny = g.by + sy * st / .02;
      if (gHit(g.maze, nx, ny)) {
        if (b.bot && Math.random() < .6) { g.dir = [0, 0]; break; }      /* vorsichtiger Bot tastet und bleibt stehen */
        gameEnd(g, 'torn'); return;
      }
      g.bx = nx; g.by = ny;
    }
  }
  g.vx = (g.bx - (g._px == null ? g.bx : g._px)); g.vy = (g.by - (g._py == null ? g.by : g._py)); g._px = g.bx; g._py = g.by;
  if (now - g.lastHist >= 1000 / GAME.HZ) { g.hist.push({ t: now, x: g.bx, y: g.by }); g.sent++; g.lastHist = now; if (g.hist.length > 4000) g.hist.splice(0, 1000); if (typeof gameNet === 'function') gameNet('pos', g); }
  if (Math.hypot(g.bx - (GAME.cols - .5), g.by - (GAME.rows - .5)) < .3) { gameEnd(g, 'won'); return; }
  if (a.bot && now - g.lastHintAt > 900) { g.lastHintAt = now; gBotHint(g, a); }
}
function gBotHint(g, bot) {      /* Bot ist Lotse und ruft dem Blinden etwas zu */
  const cx = Math.max(0, Math.min(GAME.cols - 1, Math.floor(g.bx))), cy = Math.max(0, Math.min(GAME.rows - 1, Math.floor(g.by)));
  const p = gPath(g.maze, cx, cy), nx = p[1] ? p[1][0] : cx, ny = p[1] ? p[1][1] : cy;
  const tx = nx + .5 - g.bx, ty = ny + .5 - g.by; let w;
  const moving = Math.hypot(g.vx, g.vy) > .002;
  const ahead = moving && gHit(g.maze, g.bx + g.vx * 30, g.by + g.vy * 30);
  if (ahead) w = 'Stopp!'; else if (Math.abs(tx) > Math.abs(ty)) w = tx > 0 ? 'Rechts!' : 'Links!'; else w = ty > 0 ? 'Runter!' : 'Hoch!';
  if (Math.random() < .12) w = ['Langsam…', 'Gut so!', 'Vorsicht!'][Math.floor(Math.random() * 3)];
  g.hint = `${bot.name}: ${w}`; g.hintAt = performance.now();
}

/* ---------- Anzeige (je Handy) ---------- */
function spielBuild(ph) {
  const g = W.game; if (!g) return '';
  const p = ph.p, role = p.id === g.a ? 'lotse' : 'blind', o = gOther(g, p);
  const bar = role === 'lotse'
    ? `Du bist der <b>Lotse</b>. ${o && o.bot ? `${esc(o.name)} ist blind und hört auf deine Zurufe.` : `Führ ${esc(o ? o.name : '?')} mit deiner Stimme durch das Labyrinth.`}`
    : `Du bist <b>blind</b>. Zieh den Faden mit dem Finger und hör auf ${esc(o ? o.name : '?')}.`;
  const cmds = role === 'lotse' && o && o.bot ? `<div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap" id="gCmd"><button class="chip" data-act="gamecmd" data-d="l">← Links</button><button class="chip" data-act="gamecmd" data-d="u">↑ Hoch</button><button class="chip" data-act="gamecmd" data-d="d">↓ Runter</button><button class="chip" data-act="gamecmd" data-d="r">Rechts →</button><button class="chip" data-act="gamecmd" data-d="s">✋ Stopp</button></div>` : '';
  return `<div class="row" style="padding:28px 20px 8px;gap:10px"><button class="ib" data-act="gameback" aria-label="Abbrechen">${I.back}</button><span style="font-size:calc(18px*var(--fs,1));font-weight:700">🧵 Faden-Spiel</span><span class="sub" id="gInfo" style="margin-left:auto"></span></div>
<div class="col" style="padding:0 16px 16px;gap:10px;flex:1">
<span class="sub" style="font-weight:400">${bar}</span>
<div style="position:relative"><canvas id="gCv" width="600" height="720" style="width:100%;aspect-ratio:5/6;border-radius:16px;touch-action:none;display:block;background:#05050f"></canvas><div id="gRes" style="position:absolute;inset:0"></div></div>${cmds}
<span class="sub" style="font-weight:400;font-size:calc(12px*var(--fs,1))">${typeof ECHT !== 'undefined' && ECHT.on ? 'Ihr sitzt nebeneinander: sprecht miteinander. Die Positionen laufen per Wi-Fi Direct.' : 'Prototyp: In echt sprecht ihr miteinander. Hier im Labor rufst du dem anderen Handy selbst zu.'}</span></div>`;
}
function spielAttach(ph) {
  const cv = ph.body.querySelector('#gCv'); if (!cv) return;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * GAME.cols, y: (e.clientY - r.top) / r.height * GAME.rows }; };
  const g = W.game; if (!g || g.b !== ph.p.id) return;       /* nur der Blinde zieht */
  ph._gt = null;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ph._gt = pos(e); });
  cv.addEventListener('pointermove', e => { if (ph._gt) ph._gt = pos(e); });
  const up = () => { ph._gt = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
function spielFrame(ph, now) {
  const g = W.game, cv = ph.body.querySelector('#gCv'); if (!g || !cv) return;
  const p = ph.p, role = p.id === g.a ? 'lotse' : 'blind', ctx = cv.getContext('2d'), S = cv.width / GAME.cols;
  const lag = typeof ECHT !== 'undefined' && ECHT.on ? 0 : (W.cfg.lag != null ? W.cfg.lag : 15);
  const hole = g.holeAt && now < g.holeAt + 1000;
  const viewT = role === 'lotse' ? (hole ? g.holeAt - lag : now - lag) : now;
  let phase = g.state;
  if (role === 'lotse' && (g.state === 'torn' || g.state === 'won') && viewT < g.tEnd) phase = 'play';
  /* Ergebnis-Einblendung nur bei Zustandswechsel */
  const key = phase + ':' + g.round + ':' + (g.state === 'invite' ? (p.id === g.to ? 'to' : 'from') : '');
  if (ph._gkey !== key) { ph._gkey = key; spielOverlay(ph, phase, role); }
  /* Position, wie sie dieses Handy kennt */
  let x = g.bx, y = g.by, trail = g.hist;
  if (role === 'lotse') { let i = g.hist.length - 1; while (i > 0 && g.hist[i].t > viewT) i--; x = g.hist[i].x; y = g.hist[i].y; trail = g.hist.slice(0, i + 1); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  if (role === 'lotse') {
    ctx.fillStyle = '#12122e'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (g.maze) { ctx.fillStyle = '#7f8cff'; for (const [x0, y0, x1, y1] of g.maze.rects) ctx.fillRect(x0 * S, y0 * S, (x1 - x0) * S, (y1 - y0) * S); }
    ctx.font = `${S * .5}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🏁', (GAME.cols - .5) * S, (GAME.rows - .5) * S);
    ctx.strokeStyle = '#ff8fab'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.beginPath(); trail.forEach((q, k) => k ? ctx.lineTo(q.x * S, q.y * S) : ctx.moveTo(q.x * S, q.y * S)); ctx.stroke();
    ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(x * S, y * S, GAME.R * S * 1.4, 0, 7); ctx.fill();
    if (hole) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#fff'; ctx.font = `${S * .22}px sans-serif`; ctx.fillText('📡 Funkloch …', cv.width / 2, cv.height / 2); }
  } else {
    ctx.fillStyle = '#05050f'; ctx.fillRect(0, 0, cv.width, cv.height);
    const gr = ctx.createRadialGradient(x * S, y * S, 2, x * S, y * S, S * .55); gr.addColorStop(0, 'rgba(255,226,122,.55)'); gr.addColorStop(1, 'rgba(255,226,122,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(x * S, y * S, GAME.R * S * 1.4, 0, 7); ctx.fill();
    if (g.state === 'torn') { ctx.fillStyle = 'rgba(255,60,80,.35)'; ctx.fillRect(0, 0, cv.width, cv.height); }
    if (g.hint && now - g.hintAt < 1300) { ctx.fillStyle = '#fff'; ctx.font = `600 ${S * .2}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🗣 ' + g.hint, cv.width / 2, cv.height - S * .3); }
    if (!ph._gt && phase === 'play' && now - g.t0 < 6000) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = `${S * .17}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('Finger auf den Bildschirm und ziehen', cv.width / 2, S * .3); }
  }
  const secs = ((g.tEnd && phase !== 'play' ? g.tEnd : now) - g.t0) / 1000;
  const info = ph.body.querySelector('#gInfo'); if (info) info.textContent = `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')} · Funk ${Math.round(typeof ECHT !== 'undefined' && ECHT.on ? (ECHT.rtt || 0) : lag)} ms`;
}
function spielOverlay(ph, phase, role) {
  const g = W.game, ov = ph.body.querySelector('#gRes'); if (!ov) return;
  const p = ph.p, o = gOther(g, p);
  const box = (t, sub, btns) => `<div style="position:absolute;inset:0;border-radius:16px;background:rgba(5,5,15,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:18px;text-align:center"><span style="font-size:calc(22px*var(--fs,1));font-weight:700">${t}</span><span class="sub" style="font-weight:400">${sub}</span><div class="col" style="gap:8px;width:100%">${btns}</div></div>`;
  if (phase === 'play') { ov.innerHTML = ''; return; }
  const note = `Funkverkehr: ${GAME.HZ} Pakete pro Sekunde à ${GAME.BYTES} Byte, zusammen ${g.kb || '0'} KB. Das ist wenig. Teurer für den Akku ist, dass das Funkmodul die ganze Zeit wach bleibt.`;
  if (phase === 'done') { ov.innerHTML = box('Spiel beendet', `${esc(o ? o.name : 'Die andere Person')} hat das Spiel verlassen.`, '<button class="btn ghost" data-act="gameback">Zurück zum Chat</button>'); return; }
  if (phase === 'invite') {
    if (p.id === g.to) ov.innerHTML = box('🧵 Nochmal?', `${esc(o.name)} möchte eine neue Runde. Du bist ${p.id === g.b ? 'diesmal blind' : 'diesmal Lotse'}.`, '<button class="btn" data-act="gameyes">Mitspielen</button><button class="btn ghost" data-act="gameno">Nein danke</button>');
    else ov.innerHTML = box('Einladung gesendet', `Warte auf ${esc(o.name)}. Du kannst jederzeit zurückziehen.`, '<button class="btn ghost" data-act="gameno">Zurückziehen</button>');
    return;
  }
  const head = phase === 'won' ? `🎉 Geschafft in ${g.mmss}` : `💥 Faden gerissen nach ${g.mmss}`;
  ov.innerHTML = box(head, note, '<button class="btn" data-act="gameagain">Nochmal mit getauschten Rollen</button><button class="btn ghost" data-act="gameback">Zurück zum Chat</button>');
}
function gameChatCard(p, o) {
  const g = W.game; if (!g || g.state !== 'invite') return '';
  if (!((g.from === p.id && g.to === o.id) || (g.to === p.id && g.from === o.id))) return '';
  const role = g.to === g.b ? 'blind' : 'Lotse';
  if (g.to === p.id) return `<div class="sysmsg" style="flex-direction:column;align-items:stretch;gap:8px;text-align:left"><span>🧵 ${esc(o.name)} lädt dich zum Faden-Spiel ein. Einer lotst, der andere ist blind und führt einen Faden durch ein Labyrinth. Du bist ${role}.</span><div class="row" style="gap:8px"><button class="chip" data-act="gameyes">Mitspielen</button><button class="chip" data-act="gameno">Nein danke</button></div></div>`;
  return `<div class="sysmsg" style="flex-direction:column;align-items:stretch;gap:8px;text-align:left"><span>🧵 Einladung an ${esc(o.name)} gesendet. Du bist ${g.from === g.a ? 'Lotse' : 'blind'}.</span><div class="row"><button class="chip" data-act="gameno">Zurückziehen</button></div></div>`;
}
