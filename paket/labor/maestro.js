'use strict';
/* WiFiDating Labor – Der Maestro (Guide der App). Quelle: Workplan Maestro 1.
   Goldene Regeln: (1) nie im Chat, (2) nur sanfte Hinweise, (3) Faden-Bilder, (4) schwebender Kopf unten rechts.
   Lokal und persönlich: Gedächtnis = nur Zähler und grobe Zeiten pro Akt, keine Zonen, Kontakte, Chats, Standort. */

const MAE_APP = 'WiFiDating';              /* Platzhalter für den App-Namen (QM5): hier zentral ändern */
const MAE_GAP = 10 * 60000;                /* höchstens eine Meldung alle 10 Minuten (QM6), gemessen in Labor-Zeit */
const MAE_PAUSE = 3 * 86400000;            /* nach zweimal Wegwischen: einige Tage Pause */
const maeTx = t => t.replace(/\{APP\}/g, MAE_APP);

/* Regel-Tabelle: id = Akt-Nummer. prio 1 Fehler, 2 Verantwortung/Warteliste, 3 Spaß/Info. once = nur einmal.
   gap = eigene Wartezeit. free = zählt nicht gegen die 10-Minuten-Grenze (reagiert auf eine Handlung des Nutzers).
   humor = bei Leise-Modus stumm. */
const MAE_RULES = [
  { id: 4, prio: 1, pose: '😵‍💫', gap: 5 * 60000, free: true, still: ph => maeProblem(ph),
    when: ph => !!maeProblem(ph) && ph.screen === 'main',
    texts: ph => [`Huch, ich kann meine Fäden nicht spüren! Bitte schalte ${maeProblem(ph)} ein, damit wir andere finden können.`, `Meine Fäden hängen schlaff. Schalte bitte ${maeProblem(ph)} ein, dann spinnen wir weiter.`] },
  { id: 10, prio: 2, pose: '🪢', gap: MAE_GAP,
    when: ph => ph.screen === 'join' && waitOf(ph.zid).some(w => w.pid === ph.p.id),
    texts: () => ['Hoppla, hier ist der Faden zu straff gespannt: Die Zone ist voll. Du stehst auf der Warteliste, sobald jemand geht, rücke ich dich nach.', 'Die Zone ist gerade voll. Du bist auf der Warteliste, ich halte deinen Platz im Auge.'] },
  { id: 11, prio: 2, pose: '✨', once: true,
    when: ph => ph.p.inZone && W.holder[ph.p.zone] === ph.p.id && zoneCount(ph.p.zone) > 1 && ph.screen === 'main',
    texts: () => ['Du hältst jetzt die Fäden dieser Zone und bist der Anker für die anderen. Wenn du gehen willst, gibst du sie einfach weiter.', 'Die Fäden dieser Zone liegen jetzt bei dir. Wenn es für dein Handy zu viel wird, gebe ich sie für dich weiter.'] },
  { id: 1, prio: 1, pose: '🔞', once: true, free: true,
    when: ph => ph.screen === 'join',
    texts: () => ["Kurz vorab: {APP} ist nur für Erwachsene ab 18. Mit „Los geht's\u201c bestätigst du das."],
    btns: [{ t: "Los geht's", run: () => {} }] },
  { id: 18, prio: 3, pose: '🪄', once: true, free: true,
    when: ph => ph.screen === 'join' && maeAct(maeLoad(ph), 1).n > 0,
    texts: () => ['Willkommen bei {APP}! Ich bin dein Maestro. Sollen wir zuerst deinen Namen (Spitznamen) und deinen Avatar festlegen?'],
    btns: [{ t: 'Profil anlegen', run: ph => ph.act('go', { s: 'profile' }) }, { t: 'Später', run: () => {} }] },
  { id: 12, prio: 3, pose: '🎭', once: true, free: true,
    when: ph => ph.screen === 'profile',
    texts: () => ['Ein Spitzname reicht völlig, ein bisschen Magie ist erlaubt. Dazu wählst du einen Avatar, Fotos gibt es nicht.'] },
  { id: 15, prio: 3, pose: '🎪', once: true, humor: true, still: ph => ph.p.inZone && ph.radarPeople().length === 0,
    when: ph => { const p = ph.p; return p.inZone && p.visible && ph.screen === 'main' && ph.tab === 'radar' && ph.radarPeople().length === 0 && W.vt - p.since > 15000; },
    texts: ph => [`Willkommen im „${zoneOf(ph.p.zone).name}“. Es sieht noch leer aus, oder? Jede große Party beginnt mit dem ersten Gast. Du bist heute der Pionier!`],
    btns: [
      { t: '🧵 Faden-Knoten lösen', run: ph => knOpen(ph) },
      { t: '📜 Flaschenpost lesen', run: ph => { ph.tab = 'zone'; ph.screen = 'main'; ph.built = null; ph.render(); } },
      { t: '✍️ Leuchtturm aufstellen', run: ph => { ph.tab = 'zone'; ph.screen = 'main'; ph.built = null; ph.render(); } },
      { t: '☕ Nur kurz ausruhen', run: () => {} }] },
  { id: 3, prio: 3, pose: '👀', gap: MAE_GAP, humor: true,
    when: ph => ph._mNew > 0 && ph.p.inZone && ph.screen === 'main' && ph.tab === 'radar',
    texts: ph => ph._mNew > 1 ? ['Gleich mehrere Neue sind da! Schau auf dein Radar.', 'Es wird lebendig: Mehrere Menschen sind dazugekommen. Schau mal auf dein Radar.'] : ['Jemand Neues ist hier! Schau mal auf dein Radar. Vielleicht möchte jemand einen Faden mit dir spinnen?', 'Auf dem Radar hat sich etwas getan: Da ist jemand Neues.'],
    done: ph => { ph._mNew = 0; } },
  { id: 13, prio: 3, pose: '💥', humor: true,
    when: ph => W.game && W.game.state === 'torn' && ph.screen === 'spiel' && ph._m13 !== W.game.round + ':' + W.game.seed,
    texts: () => ['Der Faden ist gerissen! Kein Problem, ein neuer Faden ist schnell gesponnen.', 'Peng, der Faden ist gerissen. Beim nächsten Mal klappt es.'],
    done: ph => { ph._m13 = W.game.round + ':' + W.game.seed; } },
  { id: 5, prio: 3, pose: '👋', free: true,
    when: ph => ph.screen === 'leave' && !ph._m5,
    texts: ph => { const g = W.board[ph.p.zone] && W.board[ph.p.zone].some(x => x.authorId === ph.p.id && greetAlive(x));
      return g ? ['Alles klar, wir rollen den Faden auf. Deine Grüße bleiben noch 48 Stunden hier, alles andere wird gelöscht. Komm gut nach Hause!', 'Faden aufgerollt. Deine Grüße bleiben noch 48 Stunden, alles andere ist gelöscht. Bis bald!']
        : ['Alles klar, wir rollen den Faden auf. Alles aus dieser Zone ist gelöscht. Komm gut nach Hause!', 'Faden aufgerollt, alles gelöscht. Bis zum nächsten Mal!']; },
    done: ph => { ph._m5 = true; } },
  { id: 17, prio: 3, pose: '🧭', once: true, free: true,
    when: ph => ph.screen === 'settings',
    texts: () => ['Hier stellst du ein, wer dich sehen kann. Bei jedem ? erkläre ich dir den Schalter.'] },
  { id: 16, prio: 3, pose: '🤫', once: true, free: true,
    when: ph => !!ph._chatLeft && ph.screen === 'main',
    texts: () => ['Im Chat ziehe ich mich immer zurück. Was ihr schreibt, bleibt Handy zu Handy, ich lese nicht mit.'],
    done: ph => { ph._chatLeft = false; } },
];
function maeProblem(ph) { const p = ph.p; if (!p.inZone) return ''; if (!p.btOn && !p.wifi) return 'Bluetooth und WLAN'; if (!p.btOn) return 'Bluetooth'; if (!p.wifi) return 'WLAN'; return ''; }

/* ---------- Gedächtnis (nur Zähler und Zeiten, lokal) ---------- */
const maeKey = ph => 'maestro_v1_h' + (ph.p.human || 1);
function maeLoad(ph) {
  if (ph._mem) return ph._mem;
  let m = null; try { m = JSON.parse(localStorage.getItem(maeKey(ph))); } catch (e) { }
  if (!m || m.v !== 1) m = { v: 1, mode: 'normal', streak: 0, pauseUntil: 0, asked: false, acts: {} };
  return ph._mem = m;
}
function maeSave(ph) { try { localStorage.setItem(maeKey(ph), JSON.stringify(ph._mem)); } catch (e) { } }
const maeAct = (m, id) => m.acts[id] || (m.acts[id] = { n: 0, d: 0, never: false, lv: -1, last: 0 });
function maeReset(ph) { ph._mem = null; try { localStorage.removeItem(maeKey(ph)); } catch (e) { } ph._mae = null; ph._lastAny = null; maeLoad(ph); maeRender(ph); }

/* ---------- Ablauf ---------- */
function maeTick(ph) {
  if (!ph || !ph.root) return;
  const m = maeLoad(ph), cur = ph._mae;
  /* Blase klappt nach 9 s zusammen (Meldung bleibt, der Kopf leuchtet), damit sie nichts verdeckt */
  if (cur && ph._maeOpen && !cur.pinned && cur.id && ph._maeAt && Date.now() - ph._maeAt > 9000) { ph._maeOpen = false; maeRender(ph); }
  /* Chat: der Maestro ist dort nicht vorhanden. Beim Verlassen merken wir uns das für Akt 16. */
  const inChat = ph.screen === 'chat';
  if (ph._wasChat && !inChat) ph._chatLeft = true;
  ph._wasChat = inChat;
  /* Neue Leute auf dem Radar zählen (erst nach 20 s in der Zone, sonst zählt der Einstieg) */
  const kn = ph.p.known.size;
  if (ph._mKnown == null || !ph.p.inZone) ph._mKnown = kn;
  else if (kn > ph._mKnown) { if (W.vt - ph.p.since > 20000) ph._mNew = (ph._mNew || 0) + (kn - ph._mKnown); ph._mKnown = kn; } else ph._mKnown = kn;
  if (ph.screen !== 'leave') ph._m5 = false;
  if (cur) {
    const r = MAE_RULES.find(x => x.id === cur.id);
    if (r && r.still && !r.still(ph)) { ph._mae = null; }                       /* Problem behoben: Hinweis verschwindet */
    else if (!cur.pinned && W.vt - cur.at > 20000 + (cur.text.length * 45)) { ph._mae = null; }  /* ungelesen: zieht sich still zurück */
    if (!ph._mae) { ph._maeOpen = false; maeRender(ph); }
    return;
  }
  if (inChat || m.mode === 'aus') return;
  if (Date.now() < m.pauseUntil) { MAE_RULES.filter(r => r.prio === 1).forEach(r => maeTry(ph, m, r)); return; }
  for (const r of [...MAE_RULES].sort((a, b) => a.prio - b.prio)) { if (maeTry(ph, m, r)) return; }
}
function maeTry(ph, m, r) {
  const a = maeAct(m, r.id);
  if (a.never || (r.once && a.n > 0)) return false;
  if (m.mode === 'leise' && (r.prio > 1 || r.humor)) return false;
  if (a.last && r.gap && W.vt - a.last < r.gap && a.last <= W.vt) return false;
  if (!r.free && r.prio > 1 && ph._lastAny != null && W.vt - ph._lastAny < MAE_GAP && ph._lastAny <= W.vt) return false;
  if (!r.when(ph)) return false;
  const texts = r.texts(ph).map(maeTx); let i = Math.floor(Math.random() * texts.length);
  if (texts.length > 1 && i === a.lv) i = (i + 1) % texts.length;                  /* nie dieselbe Variante zweimal hintereinander */
  a.n++; a.lv = i; a.last = W.vt; ph._lastAny = W.vt; maeSave(ph);
  ph._mae = { id: r.id, pose: r.pose, text: texts[i], btns: (r.btns || []), at: W.vt, pinned: false };
  ph._maeOpen = true; ph._maeAt = Date.now();
  if (r.done) r.done(ph);
  maeRender(ph); return true;
}
function maeClose(ph, how) {
  const cur = ph._mae; if (!cur) { ph._maeOpen = false; maeRender(ph); return; }
  const m = maeLoad(ph), a = maeAct(m, cur.id);
  if (how === 'wipe') {                      /* weggewischt: zählt für "leiser" */
    a.d++; m.streak++;
    const r = MAE_RULES.find(x => x.id === cur.id);
    if (m.streak >= 2 && (!r || r.prio > 1)) { m.pauseUntil = Date.now() + MAE_PAUSE; if (m.streak >= 3 && !m.asked) { m.asked = true; ph._mae = { id: 0, pose: '🙂', text: 'Soll ich ruhiger sein?', btns: [{ t: 'Ja, leiser', run: p => { maeLoad(p).mode = 'leise'; } }, { t: 'Nein, passt', run: () => {} }], at: W.vt, pinned: true }; ph._maeOpen = true; maeSave(ph); maeRender(ph); return; } }
  } else if (how === 'never') a.never = true;
  else m.streak = 0;                         /* Nutzer hat reagiert */
  maeSave(ph); ph._mae = null; ph._maeOpen = false; maeRender(ph);
}

/* ---------- Anzeige ---------- */
const MAE_HEAD = '<svg viewBox="0 0 64 64" width="38" height="38" aria-hidden="true"><circle cx="32" cy="38" r="20" fill="#ff8fab"/><circle cx="25" cy="38" r="2.8" fill="#11143a"/><circle cx="39" cy="38" r="2.8" fill="#11143a"/><path d="M24 46 Q32 53 40 46" fill="none" stroke="#11143a" stroke-width="3" stroke-linecap="round"/><path d="M10 28 H54 Q50 22 44 20 L35 4 Q32 2 29 4 L20 20 Q14 22 10 28Z" fill="#7f6bff"/><rect x="10" y="26" width="44" height="5" rx="2.5" fill="#5a47d6"/><circle cx="32" cy="15" r="2.6" fill="#ffe27a"/></svg>';
function maeRender(ph) {
  if (!ph.root) return;
  let el = ph.root.querySelector('.mae'); if (!el) { el = document.createElement('div'); el.className = 'mae'; ph.root.appendChild(el); }
  const m = maeLoad(ph), cur = ph._mae, hide = ph.screen === 'chat' || ph.screen === 'support' || m.mode === 'aus';
  el.classList.toggle('hi', ph.screen === 'join');
  const sig = JSON.stringify([hide, cur ? [cur.id, cur.text, cur.btns.length] : null, !!ph._maeOpen, m.mode]);
  if (el._sig === sig) return; el._sig = sig;
  if (hide) { el.style.display = 'none'; el.innerHTML = ''; return; }
  el.style.display = '';
  let bub = '';
  if (cur && ph._maeOpen) {
    const b = cur.btns.map((x, i) => `<button class="mbt${x.off ? ' off' : ''}" ${x.off ? 'disabled' : `data-act="maebtn" data-i="${i}"`}>${esc(x.t)}</button>`).join('');
    bub = `<div class="mb" role="status"><span class="mp" aria-hidden="true">${cur.pose}</span><div class="mt">${esc(cur.text)}</div>${b ? `<div class="mbs">${b}</div>` : ''}<div class="mx"><button data-act="maex">Wegwischen</button>${cur.id ? '<button data-act="maenever">Nicht mehr zeigen</button>' : ''}</div></div>`;
  } else if (ph._maeOpen) {
    bub = `<div class="mb" role="status"><span class="mp" aria-hidden="true">🪄</span><div class="mt">Ich bin dein Maestro. Ich melde mich nur, wenn es etwas zu knüpfen gibt.</div><div class="mbs"><button class="mbt" data-act="maemode" data-v="leise">Leiser sein</button><button class="mbt" data-act="maemode" data-v="aus">Ausschalten</button></div><div class="mx"><button data-act="maex">Schließen</button></div></div>`;
  }
  el.innerHTML = `${bub}<button class="mf${cur && !ph._maeOpen ? ' has' : ''}" data-act="maefab" aria-label="Maestro">${MAE_HEAD}</button>`;
}

/* ---------- Einbindung in die Oberfläche ---------- */
const _mDraw = Phone.prototype._draw;
Phone.prototype._draw = function () { _mDraw.call(this); try { maeTick(this); maeRender(this); } catch (e) { console.error(e); } };
const _mAct = Phone.prototype.act;
Phone.prototype.act = function (a, d, el) {
  if (typeof a === 'string' && a.startsWith('mae')) {
    if (a === 'maehelp') { const k = d && d.k; const h = MAE_HELP[k]; if (h) { this._mae = { id: 0, pose: '🧭', text: maeTx(h.t) + (h.fake ? ' Der Schalter ist im Labor noch ohne Funktion und kommt mit der echten App.' : ''), btns: [], at: W.vt, pinned: false }; this._maeOpen = true; this._maeAt = Date.now(); maeRender(this); } }
    else if (a === 'maefab') { this._maeOpen = !this._maeOpen; if (!this._maeOpen && this._mae && !this._mae.pinned) { /* offene Meldung bleibt */ } if (this._mae && this._maeOpen) this._mae.pinned = true; maeLoad(this).streak = 0; maeRender(this); }
    else if (a === 'maex') maeClose(this, 'wipe');
    else if (a === 'maenever') maeClose(this, 'never');
    else if (a === 'maebtn') { const b = this._mae && this._mae.btns[+d.i]; maeClose(this, 'btn'); if (b && b.run) b.run(this); }
    else if (a === 'maemode') { maeLoad(this).mode = d.v; maeSave(this); this._mae = null; this._maeOpen = false; maeRender(this); this.render(); }
    else if (a === 'maereset') { maeReset(this); this.toast('Maestro-Gedächtnis zurückgesetzt.'); this.render(); }
    return;
  }
  return _mAct.call(this, a, d, el);
};
const _mSet = Phone.prototype.settingsHtml;
Phone.prototype.settingsHtml = function () {
  const html = _mSet.call(this), m = maeLoad(this);
  const seg = [['normal', 'Normal'], ['leise', 'Leise'], ['aus', 'Aus']].map(([v, l]) => `<button class="chip${m.mode === v ? ' on' : ''}" data-act="maemode" data-v="${v}" style="${m.mode === v ? 'border-color:#6fd0ff;color:#6fd0ff' : ''}">${l}</button>`).join('');
  const sec = `<h2 class="sec" style="margin-top:28px">Maestro</h2><div class="card col" style="padding:14px 16px;gap:12px"><span class="sub" style="font-weight:400">Dein Guide auf diesem Handy. Er sagt nur etwas, wenn es hilft, nie im Chat, und merkt sich nur Zähler (keine Zonen, Kontakte oder Chats).</span><div class="row" style="gap:8px">${seg}</div><button class="btn ghost s" data-act="maereset">Maestro-Gedächtnis zurücksetzen</button></div>`;
  const i = html.lastIndexOf('</div>');
  return i < 0 ? html + sec : html.slice(0, i) + sec + html.slice(i);
};
setInterval(() => { for (const ph of (W.phones || [])) { try { maeTick(ph); maeRender(ph); } catch (e) { } } }, 1000);


/* ---------- Minispiel "Faden-Knoten lösen" (M-W6, QM11) ----------
   Rein visuell: Knoten mit dem Finger verschieben, bis sich keine Fäden mehr kreuzen.
   Keine Sensoren, kein GPS, keine Verbindung, nichts wird gespeichert oder gesendet. "Zurück" ist immer da. */
function knMake() {
  const n = 7, R = 130, C = 160, pts = [];
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; pts.push([C + R * Math.cos(a), C + R * Math.sin(a)]); }
  const E = []; for (let i = 0; i < n; i++) E.push([i, (i + 1) % n]);
  const tri = (a, b) => { if (b - a < 2) return; const k = a + 1 + Math.floor(Math.random() * (b - a - 1)); if (k - a > 1) E.push([a, k]); if (b - k > 1) E.push([k, b]); tri(a, k); tri(k, b); };
  tri(0, n - 1);
  const uniq = []; E.forEach(e => { const a = Math.min(e[0], e[1]), b = Math.max(e[0], e[1]); if (!uniq.some(u => u[0] === a && u[1] === b)) uniq.push([a, b]); });
  let P, tries = 0;
  do { P = pts.map(() => [30 + Math.random() * 260, 30 + Math.random() * 260]); tries++; } while (knCross(P, uniq) < 3 && tries < 200);
  return { P, E: uniq };
}
function knCross(P, E) {
  let c = 0;
  const o = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
    const [a, b] = E[i], [d, e] = E[j]; if (a === d || a === e || b === d || b === e) continue;
    const A = P[a], B = P[b], D = P[d], F = P[e];
    if (o(A, B, D) * o(A, B, F) < 0 && o(D, F, A) * o(D, F, B) < 0) c++;
  }
  return c;
}
function knOpen(ph) { ph._kn = knMake(); ph._kn.moves = 0; knShow(ph); }
function knClose(ph) { ph._kn = null; const el = ph.root && ph.root.querySelector('.kn'); if (el) el.remove(); }
function knShow(ph) {
  if (!ph.root || !ph._kn) return;
  let el = ph.root.querySelector('.kn');
  if (!el) {
    el = document.createElement('div'); el.className = 'kn'; ph.root.appendChild(el);
    el.innerHTML = '<div class="knh"><b>🧵 Faden-Knoten lösen</b><span class="knc" aria-live="polite"></span></div>' +
      '<div class="knt">Zieh die Knoten, bis sich kein Faden mehr kreuzt.</div>' +
      '<svg class="kns" viewBox="0 0 320 320" role="img" aria-label="Verhedderter Faden"></svg>' +
      '<div class="knr"></div><div class="knb"><button class="mbt" data-k="neu">Neuer Knoten</button><button class="mbt" data-k="zu">← Zurück</button></div>';
    el.addEventListener('click', ev => { const k = ev.target.closest('button'); if (!k) return; if (k.dataset.k === 'zu') knClose(ph); else if (k.dataset.k === 'neu') { ph._kn = knMake(); ph._kn.moves = 0; knDraw(ph); } });
    const svg = el.querySelector('svg'); let drag = -1;
    const pos = ev => { const m = svg.getScreenCTM().inverse(); const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const q = pt.matrixTransform(m); return [Math.max(14, Math.min(306, q.x)), Math.max(14, Math.min(306, q.y))]; };
    svg.addEventListener('pointerdown', ev => { const g = ev.target.closest('[data-n]'); if (!g || !ph._kn || knCross(ph._kn.P, ph._kn.E) === 0) return; drag = +g.dataset.n; try { svg.setPointerCapture(ev.pointerId); } catch (e) { } ev.preventDefault(); });
    svg.addEventListener('pointermove', ev => { if (drag < 0 || !ph._kn) return; ph._kn.P[drag] = pos(ev); knDraw(ph); ev.preventDefault(); });
    const up = () => { if (drag >= 0 && ph._kn) ph._kn.moves++; drag = -1; };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  }
  knDraw(ph);
}
function knDraw(ph) {
  const el = ph.root && ph.root.querySelector('.kn'); if (!el || !ph._kn) return;
  const { P, E } = ph._kn, c = knCross(P, E);
  const bad = new Set(); const o = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
  E.forEach((e1, i) => E.forEach((e2, j) => { if (i >= j) return; const [a, b] = e1, [d, f] = e2; if (a === d || a === f || b === d || b === f) return; if (o(P[a], P[b], P[d]) * o(P[a], P[b], P[f]) < 0 && o(P[d], P[f], P[a]) * o(P[d], P[f], P[b]) < 0) { bad.add(i); bad.add(j); } }));
  el.querySelector('svg').innerHTML = E.map((e, i) => `<line x1="${P[e[0]][0]}" y1="${P[e[0]][1]}" x2="${P[e[1]][0]}" y2="${P[e[1]][1]}" stroke="${bad.has(i) ? '#ff8fab' : '#7fe3b0'}" stroke-width="3" stroke-linecap="round"/>`).join('') +
    P.map((p, i) => `<g data-n="${i}"><circle cx="${p[0]}" cy="${p[1]}" r="22" fill="transparent"/><circle cx="${p[0]}" cy="${p[1]}" r="11" fill="#232866" stroke="#fff" stroke-width="2.5"/></g>`).join('');
  el.querySelector('.knc').textContent = c ? `Kreuzungen: ${c}` : 'Kreuzungen: 0';
  el.querySelector('.knr').textContent = c ? '' : `Entknotet! Der Faden liegt wieder glatt (${ph._kn.moves} Züge).`;
}
const _kDraw = Phone.prototype._draw;
Phone.prototype._draw = function () { _kDraw.call(this); try { if (this._kn && this.root && !this.root.querySelector('.kn')) knShow(this); } catch (e) { console.error(e); } };


/* ---------- Einstellungs-Hilfe: kleines "?" neben unklaren Schaltern (Akt 17) ----------
   Der Maestro meldet sich dort nur auf Nachfrage. Ehrlich: Schalter ohne Funktion sagen das. */
const MAE_HELP = {
  'Nur in vertrauten Zonen': { t: 'Du wärst nur in Zonen sichtbar, die du selbst freigegeben hast.' },
  'Sichtbarkeit pausieren': { t: 'Du bist kurz unsichtbar, bleibst aber in der Zone. Praktisch für eine Pause.' },
  'Reichweite': { t: 'Das bestimmt nur, wie nah jemand sein muss, damit er auf deinem Radar erscheint. Die Funkreichweite deines Handys ändert sich dadurch nicht.' },
  'Wechselnde Gerätekennung': { t: 'Dein Handy zeigt im Funk regelmäßig eine neue Zufallskennung. So kann dich niemand über längere Zeit wiedererkennen.' },
  'Suche im Hintergrund': { t: 'Die App sucht auch bei geschlossenem Bildschirm weiter. Das kostet mehr Akku.' },
  'Suchintervall': { t: 'Wie oft nach Menschen gesucht wird. Seltener spart Akku, findet aber später.' },
  'Details erst nach gegenseitigem Herz': { t: 'Bis ihr euch beide ein Herz gegeben habt, sieht die andere Person nur Avatar, Name und Altersgruppe.' },
  'Ich möchte die Liste nicht halten': { t: 'Ein Handy je Zone hält die Liste der Zone (Fadenhalter). Mit diesem Schalter übernimmst du das nicht.' },
  'Nur Wi-Fi Direct': { t: 'Das Handy verbindet sich direkt mit anderen Handys, ohne Router und ohne Internet.' },
  'Chats automatisch löschen': { t: 'Nachrichten verschwinden nach 7 Tagen von diesem Handy.' },
  'App-Sperre': { t: 'Die App fragt beim Öffnen nach Fingerabdruck, Gesicht oder Gerätecode.' },
};
function maeHelpInject(ph) {
  if (ph.screen !== 'settings' || !ph.root) return;
  ph.root.querySelectorAll('.scroll span').forEach(sp => {
    const k = sp.firstChild && sp.firstChild.nodeType === 3 ? sp.firstChild.nodeValue.trim() : '';
    if (!MAE_HELP[k] || sp.querySelector('.mq')) return;
    const row = sp.closest('.srow, .col'); MAE_HELP[k].fake = !!(row && row.querySelector('.dim-note'));
    const b = document.createElement('button'); b.className = 'mq'; b.type = 'button'; b.textContent = '?'; b.setAttribute('aria-label', 'Erklärung: ' + k);
    b.dataset.act = 'maehelp'; b.dataset.k = k; sp.appendChild(b);
  });
}
const _hDraw = Phone.prototype._draw;
Phone.prototype._draw = function () { _hDraw.call(this); try { maeHelpInject(this); const el = this.root && this.root.querySelector('.mae'); if (el) el.classList.toggle('top', this.screen === 'settings' || this.screen === 'profile'); } catch (e) { console.error(e); } };
