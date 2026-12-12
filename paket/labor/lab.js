'use strict';
/* WiFiDating Labor – Steuerpanel, Start, Zeitschleife */

if (typeof Huelle !== 'undefined') document.documentElement.classList.add('huelle');
const LAB = { scn: 'ruhig', two: false, fs: 1, mara: null, lea: null, loopsOn: false };
const $ = (s, r) => (r || document).querySelector(s);

function reset() {
  if (typeof echtStop === 'function') echtStop();
  W.q = []; W.vt = 0; W.P.clear(); W.logs = []; W.phones = [];
  W.st = { handovers: 0, hearts: 0, matches: 0, fails: 0, aborts: 0, replies: [], joins: 0, greets: 0, reports: 0, relays: 0, evaded: 0, dropped: 0 };
  W.skew = 0; W.board = { bus: [], markt: [], park: [] }; W.blocklist = new Set(); W.blver = 0; W.holds = []; W.game = null; W.holder = {}; W.threadAt = {}; W.wait = { bus: [], markt: [], park: [] };
  W.cfg = Object.assign({ zoneMax: 12, flux: 'aus', proactive: true, flaky: false, botGreets: true, lonely: true, holdLost: 120000, holdMax: 3, offerMs: 120000, threadWait: 30000, lag: 15 }, SCEN[LAB.scn].cfg);
  const mara = mkPerson({ name: 'Mara', av: 0, age: '25–34', seeks: 'Alle', intent: 'Kennenlernen', interests: ['Kaffee', 'Bücher'], human: 1, x: .5, y: .5 });
  W.P.set(mara.id, mara); LAB.mara = mara; LAB.lea = null;
  if (LAB.two) {
    const lea = mkPerson({ name: 'Lea', av: 2, age: '25–34', seeks: 'Alle', intent: 'Kennenlernen', interests: ['Kaffee', 'Musik'], human: 2, x: .62, y: .5 });
    W.P.set(lea.id, lea); LAB.lea = lea;
  }
  SCEN[LAB.scn].setup();
  if (LAB.two) for (const b of bots()) if (b.name === 'Lea') { W.P.delete(b.id); }
  const m = $('#phones'); m.innerHTML = '';
  W.phones = [new Phone(mara, m)]; if (LAB.lea) W.phones.push(new Phone(LAB.lea, m));
  fit(); labDraw(); $('#log').innerHTML = '';
  W.L(`Labor gestartet: ${SCEN[LAB.scn].label}${LAB.two ? ' · zwei Handys' : ''}`);
  if (!LAB.loopsOn) { LAB.loopsOn = true; }
  loops();
}

function fit() {
  const n = LAB.two ? 2 : 1;
  const h = window.innerHeight - 70, w = window.innerWidth - (window.innerWidth > 900 ? 380 + 60 : 32);
  const s = Math.max(.45, Math.min(1, h / 844, (w - (n - 1) * 20) / (390 * n), (window.innerWidth - 32) / 390));
  document.documentElement.style.setProperty('--s', s.toFixed(3));
}
window.addEventListener('resize', fit);

function stats() {
  const r = W.st.replies, avg = r.length ? Math.round(r.reduce((a, b) => a + b, 0) / r.length / 1000) + ' s' : '–';
  return [['Zeit im Labor', mmss(W.vt)], ['Herzen gesendet', W.st.hearts], ['Gegenseitige Herzen', W.st.matches], ['Ø erste Antwort', avg], ['Nicht zugestellt', W.st.fails], ['Chats abgebrochen', W.st.aborts], ['Zone betreten', W.st.joins], ['Grüße geschrieben', W.st.greets], ['Grüße gemeldet', W.st.reports], ['Grüße durch Boten', W.st.relays], ['Blockierungen umgangen', W.st.evaded], ['Nachrichten still verworfen', W.st.dropped]];
}
function labDraw() {
  const L = $('#lab'), ph = W.phones;
  const seg = (items, cur, act) => items.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" data-l="${act}" data-v="${v}">${l}</button>`).join('');
  const hum = [LAB.mara, LAB.lea].filter(Boolean);
  L.innerHTML = `<h1>WiFiDating Labor</h1>${typeof Huelle !== 'undefined' ? '<div class="lrow"><a href="../index.html" style="color:var(--blue)">← Zurück zur Startseite</a></div>' : ''}
<div class="lrow">${seg([['sim', '🧪 Simulation'], ['echt', '📡 Echt']], ECHT.on ? 'echt' : 'sim', 'modus')}</div>
<div class="hint">${ECHT.on ? 'Echt-Modus: Radar und Chat kommen von echten Handys in der Nähe. Zone, Warteliste, Fadenhalter und Spiel sind noch Simulation. Zwei Handys mit der Hülle, auf beiden den Echt-Modus starten.' : (echtGibt() ? 'Simulation ohne Funk: Ablauf und Gefühl testen. Mit „Echt“ nutzt dieselbe Oberfläche den echten Funk.' : 'Simulation ohne Funk: Ablauf und Gefühl testen, bevor ihr real ins Café geht. „Echt“ geht nur in der Hülle (App) auf dem Handy.')}</div>
<h3>Werkzeuge</h3><div class="lrow"><a href="messdaten.html" style="color:var(--blue)">Messdaten der Mess-App auswerten →</a></div><div class="lrow"><a href="../spiel/index.html" style="color:var(--blue)">🧵 Faden-Spiel Demo (2 Handys, QR) →</a></div>
<h3>Maestro</h3><div class="lrow"><button data-l="maereset">Gedächtnis zurücksetzen (Willkommen erscheint neu)</button></div>
<h3>Szenario</h3><div class="lrow"><select id="scn">${Object.entries(SCEN).map(([k, v]) => `<option value="${k}" ${LAB.scn === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select><button class="p" data-l="start">Starten</button></div>
<h3>Zeit</h3><div class="lrow">${seg([[1, '1×'], [5, '5×'], [20, '20×']], W.speed, 'speed')}<button class="${W.paused ? 'on' : ''}" data-l="pause">${W.paused ? '▶ Weiter' : '⏸ Pause'}</button></div>
<h3>Zone</h3>
<div class="lrow"><label>Bewegung (Kommen/Gehen)</label>${seg([['aus', 'Aus'], ['mittel', 'Mittel'], ['hoch', 'Hoch']], W.cfg.flux, 'flux')}</div>
<div class="lrow"><label>Max. Personen: <b id="zmv">${W.cfg.zoneMax}</b></label><input type="range" min="2" max="20" value="${W.cfg.zoneMax}" id="zmax"></div>
<div class="lrow"><label>Reserviert bei Verbindungsverlust: <b id="hlv">${Math.round(W.cfg.holdLost / 6000) / 10} Min</b></label><input type="range" min="0" max="10" step="0.5" value="${W.cfg.holdLost / 60000}" id="hlost"></div>
<div class="lrow"><label>Höchstens reservierte Plätze: <b id="hmv">${W.cfg.holdMax}</b></label><input type="range" min="0" max="6" value="${W.cfg.holdMax}" id="hmax"></div>
<div class="lrow"><label>Angebot an Wartende: <b id="hov">${Math.round(W.cfg.offerMs / 6000) / 10} Min</b></label><input type="range" min="0.5" max="5" step="0.5" value="${W.cfg.offerMs / 60000}" id="hoff"></div>
<div class="lrow"><label>Wartezeit bis Neuwahl Fadenhalter: <b id="htv">${Math.round(W.cfg.threadWait / 1000)} s</b></label><input type="range" min="0" max="60" step="5" value="${W.cfg.threadWait / 1000}" id="hth"></div>
<div id="thread" class="hint"></div>
<div class="lrow"><label>Faden-Spiel, Funk-Verzögerung: <b id="glv">${W.cfg.lag} ms</b></label><input type="range" min="0" max="800" step="5" value="${W.cfg.lag}" id="glag"></div>
<div class="lrow"><button data-l="gamehole">Funkloch 1 s (Faden-Spiel)</button></div>
<div class="lrow"><label>30 s ohne Gegenstelle → Zonenübersicht</label><button class="${W.cfg.lonely ? 'on' : ''}" data-l="lonely">${W.cfg.lonely ? 'An' : 'Aus'}</button></div>
<div class="lrow"><label>Bots schicken von sich aus Herzen</label><button class="${W.cfg.proactive ? 'on' : ''}" data-l="pro">${W.cfg.proactive ? 'An' : 'Aus'}</button></div>
<div class="lrow"><label>Wackeliger Funk (alle 30 s, 8 s weg)</label><button class="${W.cfg.flaky ? 'on' : ''}" data-l="flaky">${W.cfg.flaky ? 'An' : 'Aus'}</button></div>
<h3>Uhrzeit &amp; Grüße</h3>
<div class="lrow"><label>Jetzt ist</label><select id="clk">${[['Fr', 19.5, 'Fr 19:30 (Café aktiv)'], ['Sa', 10.5, 'Sa 10:30 (Markt aktiv)'], ['So', 11.5, 'So 11:30 (Park aktiv)'], ['Mo', 12, 'Mo 12:00 (nichts aktiv)']].map(([d, h, l]) => `<option value="${d}|${h}" ${W.clock.day === d ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
<div class="lrow"><label>Grüße von Bots</label><button class="${W.cfg.botGreets ? 'on' : ''}" data-l="bgreet">${W.cfg.botGreets ? 'An' : 'Aus'}</button></div>
<div class="lrow"><button data-l="skew">+12 h springen (Ablauf 48 h)</button><button data-l="badgreet">Bot: unpassender Gruß</button><button data-l="blocklist">Team: Sperrliste ausliefern</button></div>
<div id="boards" class="hint"></div>
<h3>Android &amp; Netz</h3>
<div class="lrow"><label>Systemschrift (Barrierefreiheit)</label>${seg([[1, 'Normal'], [1.3, 'Groß 1,3×'], [2, 'Max 2×']], LAB.fs, 'fs')}</div>
<div class="lrow"><label>Android-Version</label>${seg([[12, '12'], [13, '13+']], W.android, 'android')}</div>
<div class="lrow"><label>Internet (für Zonenliste &amp; Hilfeseiten)</label><button class="${W.internet ? 'on' : ''}" data-l="net">${W.internet ? 'An' : 'Aus'}</button></div>
<div class="lrow"><label>Zonenliste zuletzt aktualisiert</label><select id="zage">${[[0, 'heute'], [7, 'vor 7 Tagen'], [45, 'vor 45 Tagen']].map(([v, l]) => `<option value="${v}" ${W.zoneAge === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
<div class="lrow"><button data-l="permreset">Berechtigungen zurücksetzen</button><button data-l="permall">Alle erteilen</button></div>
<h3>Zweites Handy</h3><div class="lrow"><label>Lea als zweites echtes Handy</label><button class="${LAB.two ? 'on' : ''}" data-l="two">${LAB.two ? 'An' : 'Aus'}</button></div>
${LAB.lea ? `<div class="lrow"><label>Abstand Mara–Lea: <b id="dmv">${dist(LAB.mara, LAB.lea).toFixed(2)}</b></label><input type="range" min="0.05" max="1" step="0.05" value="${dist(LAB.mara, LAB.lea).toFixed(2)}" id="dsl"></div><div class="hint">Ring 1 &lt; 0,22 · Ring 2 &lt; 0,45 · Ring 3 &lt; 0,8 · darüber außer Reichweite</div>` : ''}
<h3>Störungen</h3>${hum.map(h => `<div class="lrow"><label>${h.name}</label><button class="${!h.link ? 'on' : ''}" data-l="link" data-id="${h.id}">Funk weg</button><button class="${h.bg ? 'on' : ''}" data-l="bg" data-id="${h.id}">App im Hintergrund</button></div><div class="lrow"><label></label><button class="${!h.wifi ? 'on' : ''}" data-l="wifi" data-id="${h.id}">Wi-Fi aus</button><button class="${!h.btOn ? 'on' : ''}" data-l="bt" data-id="${h.id}">Bluetooth aus</button></div><div class="lrow"><label>Akku: <b id="batv${h.id}">${h.batt} %</b></label><input type="range" min="5" max="100" value="${h.batt}" id="bat" data-id="${h.id}"></div><div class="lrow"><button data-l="humanlost" data-id="${h.id}">Handy aus (Verbindung weg)</button></div>`).join('')}
<h3>Bots in der Zone</h3><div id="botList"></div><div class="lrow"><button data-l="addbot">+ Bot kommt</button></div>
<h3>Kennzahlen</h3><div id="stats"></div>
<h3>Lauscher-Ansicht</h3><div class="hint">Was jemand mit einem Funkscanner sieht (vor jedem Herz). Die Kennung wechselt alle 20 s; der geheime Seed dahinter steht nie im Funk:</div><div id="snoop"></div>
<h3>Protokoll</h3><div id="log"></div><div class="lrow"><button data-l="copy">Protokoll kopieren</button></div>`;
  botList(); tickLab();
  const lg = $('#log'); W.logs.forEach(logLine);
}
function botList() {
  const el = $('#botList'); if (!el) return;
  const bs = bots();
  el.innerHTML = bs.length ? bs.map(b => `<div class="bot"><div class="lrow" style="margin:0"><span class="bn">${esc(b.name)}</span><span class="hint">${esc(zoneOf(b.zone).name)}${b.courier ? ' · Bote' : ''} · ${esc(b.age)} · sucht ${esc(b.seeks)}</span></div><div class="lrow" style="margin:4px 0 0"><select data-l="style" data-id="${b.id}">${Object.entries(STYLES).map(([k, v]) => `<option value="${k}" ${b.bot.style === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select><button data-l="botheart" data-id="${b.id}">♥ an Mara</button><button data-l="botleave" data-id="${b.id}">Geht</button><button data-l="botlost" data-id="${b.id}">Verbindung weg</button><button data-l="renew" data-v="id" data-id="${b.id}">Kennung neu</button><button data-l="renew" data-v="look" data-id="${b.id}">Kennung+Avatar neu</button></div></div>`).join('') : '<div class="hint">Keine Bots.</div>';
}
function tickLab() {
  const s = $('#stats'); if (s) s.innerHTML = stats().map(([k, v]) => `<span>${k}</span><b>${v}</b>`).join('');
  const sn = $('#snoop');
  if (sn) {
    const rows = people().filter(discoverable);
    sn.innerHTML = rows.length ? `<table><tr><th>Kennung</th><th>Avatar</th><th>Name</th><th>Alter</th><th>seit</th></tr>${rows.map(p => `<tr><td>${p.beacon}</td><td>${AVS[p.av % 8].n}</td><td>${esc(p.name || '–')}</td><td>${esc(p.age)}</td><td>${p.s.rotate ? mmss(W.vt - p.beaconSince) : '<span style="color:#ff8a8a">' + mmss(W.vt - p.beaconSince) + ' (gleich!)</span>'}</td></tr>`).join('')}</table>` : '<div class="hint">Niemand sendet.</div>';
  }
  const th = $('#thread'); if (th) th.innerHTML = ZONES.map(z => { const h = W.holder[z.id] && W.P.get(W.holder[z.id]); const wl = (W.wait[z.id] || []).length; return `${esc(z.name)}: 🧵 ${h ? esc(h.name) + ' (seit ' + inZoneMin(h) + ' Min, Akku ' + battStufe(h) + ')' : 'niemand'}${wl ? ' · Warteliste ' + wl : ''}`; }).join('<br>');
  const bd = $('#boards'); if (bd) bd.innerHTML = ZONES.map(z => `${esc(z.name)}: ${boardOf(z.id).length} Gruß/Grüße`).join('<br>') + (W.blver ? `<br>Sperrliste v${W.blver}` : '');
  const dm = $('#dmv'); if (dm && LAB.lea) dm.textContent = dist(LAB.mara, LAB.lea).toFixed(2);
}
function logLine(e) {
  const l = $('#log'); if (!l) return;
  const d = document.createElement('div'); d.className = 'e ' + (e.kind || '');
  d.innerHTML = `<span class="t">${mmss(e.t)}</span> ${esc(e.msg)}`; l.appendChild(d); l.scrollTop = l.scrollHeight;
}
W.onLog = logLine;
W.onBots = () => { botList(); };
W.onTick = () => { if (!W.tk || W.vt - W.tk > 900) { W.tk = W.vt; tickLab(); } };

document.addEventListener('click', e => {
  const b = e.target.closest('[data-l]'); if (!b) return;
  const a = b.dataset.l, id = b.dataset.id, v = b.dataset.v;
  if (a === 'modus') { if (v === 'echt') { if (!echtGibt()) { alert('Echt geht nur in der Hülle (App) auf dem Handy.'); return; } echtStart(); } else { LAB.scn = $('#scn') ? $('#scn').value : 'ruhig'; reset(); } return; }
  if (a === 'maereset') { for (const h of humans()) if (h.phone) maeReset(h.phone); W.L('🪄 Maestro-Gedächtnis zurückgesetzt'); return; }
  if (a === 'start') { LAB.scn = $('#scn').value; reset(); return; }
  if (a === 'speed') { W.speed = +v; labDraw(); return; }
  if (a === 'pause') { W.paused = !W.paused; labDraw(); return; }
  if (a === 'flux') { W.cfg.flux = v; labDraw(); return; }
  if (a === 'lonely') { W.cfg.lonely = !W.cfg.lonely; labDraw(); return; }
  if (a === 'renew') { const bt = W.P.get(id); if (bt) renewIdentity(bt, v === 'look'); return; }
  if (a === 'pro') { W.cfg.proactive = !W.cfg.proactive; labDraw(); return; }
  if (a === 'flaky') { W.cfg.flaky = !W.cfg.flaky; labDraw(); return; }
  if (a === 'two') { LAB.two = !LAB.two; reset(); return; }
  if (a === 'link') { const p = W.P.get(id); p.link = !p.link; W.L(`📡 Funk bei ${p.name} ${p.link ? 'wieder da' : 'weg'}`, p.link ? 'g' : 'w'); redraw(p); labDraw(); return; }
  if (a === 'bg') { const p = W.P.get(id); p.bg = !p.bg; if (!p.bg) p.bgNotes = []; W.L(`🔒 ${p.name}: App ${p.bg ? 'im Hintergrund' : 'wieder offen'}`); redraw(p); labDraw(); return; }
  if (a === 'fs') { LAB.fs = +v; document.documentElement.style.setProperty('--fs', LAB.fs); W.L(`🔠 Systemschrift ${LAB.fs}×`); labDraw(); return; }
  if (a === 'android') { W.android = +v; W.L(`📱 Android ${v <= 12 ? '12' : '13+'} im Labor`); labDraw(); return; }
  if (a === 'net') { W.internet = !W.internet; W.L(`🌐 Internet ${W.internet ? 'an' : 'aus'}`); labDraw(); return; }
  if (a === 'wifi') { const p = W.P.get(id); p.wifi = !p.wifi; p.link = p.wifi; W.L(`📶 ${p.name}: Wi-Fi ${p.wifi ? 'an' : 'aus'}`, p.wifi ? 'g' : 'w'); redraw(p); labDraw(); return; }
  if (a === 'bt') { const p = W.P.get(id); p.btOn = !p.btOn; W.L(`🔷 ${p.name}: Bluetooth ${p.btOn ? 'an' : 'aus'}`); redraw(p); labDraw(); return; }
  if (a === 'permreset') { for (const h of humans()) { h.perm = { nearby: 'ask', loc: 'ask', notif: 'ask' }; h.denied = { nearby: 0, loc: 0, notif: 0 }; redraw(h); } W.L('🔐 Berechtigungen zurückgesetzt'); return; }
  if (a === 'permall') { for (const h of humans()) { h.perm = { nearby: 'granted', loc: 'granted', notif: 'granted' }; redraw(h); } W.L('🔐 Alle Berechtigungen erteilt', 'g'); return; }
  if (a === 'bgreet') { W.cfg.botGreets = !W.cfg.botGreets; labDraw(); return; }
  if (a === 'skew') { W.skew += 12 * HOUR; W.L('⏩ +12 h (Grüße altern)'); for (const h of humans()) redraw(h); tickLab(); return; }
  if (a === 'blocklist') { applyBlocklist(); tickLab(); return; }
  if (a === 'badgreet') { const z = LAB.mara.zone; const bt = bots().find(x => x.zone === z && !x.courier && !myGreet(x)) || addBot(null, 'freundlich', { zone: z }); postGreet(bt, '[Test: unpassender Gruß]'); return; }
  if (a === 'addbot') { addBot(null, 'freundlich'); return; }
  if (a === 'botheart') { const bt = W.P.get(id); if (bt && LAB.mara.inZone) sendHeart(bt, LAB.mara); return; }
  if (a === 'botleave') { const bt = W.P.get(id); if (bt) leaveZone(bt, 'Lab'); return; }
  if (a === 'gamehole') { gameHole(); return; }
  if (a === 'botlost') { const bt = W.P.get(id); if (bt) leaveZone(bt, 'Verbindung weg', true); return; }
  if (a === 'humanlost') { const hm = W.P.get(id); if (hm && hm.inZone) { leaveZone(hm, 'Handy aus (Verbindung weg)', true); if (hm.phone) { hm.phone.screen = 'join'; hm.phone.zid = hm.zone; hm.phone.built = null; redraw(hm); } } return; }
  if (a === 'copy') {
    const txt = stats().map(([k, v]) => `${k}: ${v}`).join('\n') + '\n\n' + W.logs.map(e => `${mmss(e.t)} ${e.msg}`).join('\n');
    navigator.clipboard && navigator.clipboard.writeText(txt).then(() => { b.textContent = 'Kopiert ✓'; setTimeout(() => b.textContent = 'Protokoll kopieren', 1500); }).catch(() => {});
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'zage') { W.zoneAge = +t.value; W.L(`🗂 Zonenliste: vor ${W.zoneAge} Tagen aktualisiert`); for (const h of humans()) redraw(h); }
  if (t.id === 'clk') { const [d, h] = t.value.split('|'); W.clock = { day: d, h: +h }; W.L(`🕒 Uhrzeit im Labor: ${d} ${h}`); for (const h2 of humans()) redraw(h2); }
  if (t.dataset.l === 'style') { const bt = W.P.get(t.dataset.id); if (bt) { Object.assign(bt.bot, STYLES[t.value], { style: t.value }); W.L(`${bt.name}: Verhalten → ${STYLES[t.value].label}`); } }
});
document.addEventListener('input', e => {
  if (e.target.id === 'glag') { W.cfg.lag = +e.target.value; $('#glv').textContent = e.target.value + ' ms'; }
  if (e.target.id === 'hlost') { W.cfg.holdLost = +e.target.value * 60000; $('#hlv').textContent = Math.round(W.cfg.holdLost / 6000) / 10 + ' Min'; }
  if (e.target.id === 'hmax') { W.cfg.holdMax = +e.target.value; $('#hmv').textContent = e.target.value; }
  if (e.target.id === 'hoff') { W.cfg.offerMs = +e.target.value * 60000; $('#hov').textContent = Math.round(W.cfg.offerMs / 6000) / 10 + ' Min'; }
  if (e.target.id === 'hth') { W.cfg.threadWait = +e.target.value * 1000; $('#htv').textContent = e.target.value + ' s'; }
  if (e.target.id === 'bat') { const q = W.P.get(e.target.dataset.id); if (q) { q.batt = +e.target.value; $('#batv' + q.id).textContent = q.batt + ' %'; redraw(q); } }
  if (e.target.id === 'zmax') { W.cfg.zoneMax = +e.target.value; $('#zmv').textContent = e.target.value; }
  if (e.target.id === 'dsl') {
    const d = +e.target.value; LAB.lea.x = LAB.mara.x + d; LAB.lea.y = LAB.mara.y; if (LAB.lea.x > 1) { LAB.lea.x = 1; }
    LAB.mara.x = LAB.lea.x - d; $('#dmv').textContent = d.toFixed(2); redraw(LAB.mara); redraw(LAB.lea);
  }
});

let last = performance.now();
let lastSec = 0;
setInterval(() => { const n = performance.now(); W.step(Math.min(500, n - last)); last = n;
  if (n - lastSec > 1000) { lastSec = n; for (const h of humans()) if (h.phone && (h.phone.screen === 'join' || h.phone.waitShown)) h.phone.render(); } }, 100);
reset();
if (new URLSearchParams(location.search).get('modus') === 'echt' && echtGibt()) { echtStart(); if (window.innerWidth < 700) { const f = W.phones[0] && W.phones[0].wrap.querySelector('.pfs'); if (f) f.click(); } }
