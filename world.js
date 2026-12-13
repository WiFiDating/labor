'use strict';
/* WiFiDating Labor – Simulationsmodell (alles nur im Arbeitsspeicher, kein Netz, keine Platte) */

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const hex = () => Math.random().toString(16).slice(2, 8);
const clk = vt => { const s = 17 * 3600 + 40 * 60 + Math.floor(vt / 1000); return String(Math.floor(s / 3600) % 24).padStart(2, '0') + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0'); };
const mmss = vt => { const s = Math.floor(vt / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

const AGES = ['18–24', '25–34', '35–44', '45+'];
const INTERESTS = ['Kaffee', 'Bücher', 'Musik', 'Sport', 'Reisen', 'Kochen', 'Natur', 'Filme'];
const INTENTS = ['Plaudern', 'Kennenlernen', 'Etwas Festes'];

/* Avatare aus dem Entwurf (Profil) */
const S = 'fill="none" stroke="#11143a" stroke-width="3.4" stroke-linecap="round"';
const E = '<circle cx="23" cy="26" r="3.6" fill="#11143a"/><circle cx="41" cy="26" r="3.6" fill="#11143a"/>';
const AVS = [
  { n: 'Lächeln', c: '#ff8fab', f: E + `<path d="M20 38 Q32 50 44 38" ${S}/>` },
  { n: 'Grinsen', c: '#6fd0ff', f: E + '<path d="M19 36 H45 Q43 51 32 51 Q21 51 19 36 Z" fill="#11143a"/>' },
  { n: 'Zwinkern', c: '#ffd36e', f: `<path d="M18 28 Q23 22 28 28" ${S}/><circle cx="41" cy="26" r="3.6" fill="#11143a"/><path d="M20 38 Q32 50 44 38" ${S}/>` },
  { n: 'Sonnenbrille', c: '#8fe3c0', f: '<rect x="14" y="21" width="16" height="11" rx="4" fill="#11143a"/><rect x="34" y="21" width="16" height="11" rx="4" fill="#11143a"/><path d="M30 25 H34" stroke="#11143a" stroke-width="3"/>' + `<path d="M22 40 Q32 47 42 40" ${S}/>` },
  { n: 'Staunen', c: '#b9a8ff', f: E + '<ellipse cx="32" cy="43" rx="5" ry="6" fill="#11143a"/>' },
  { n: 'Ruhig', c: '#ff8fab', f: `<path d="M18 27 Q23 32 28 27" ${S}/><path d="M36 27 Q41 32 46 27" ${S}/><path d="M24 41 Q32 46 40 41" ${S}/>` },
  { n: 'Zunge raus', c: '#6fd0ff', f: E + `<path d="M20 38 Q32 50 44 38" ${S}/><path d="M29 45 Q32 55 36 45 Z" fill="#ff6f91"/>` },
  { n: 'Gelassen', c: '#ffd36e', f: E + `<path d="M24 42 H40" ${S}/>` },
];
const avatar = (i, size) => `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" style="flex:none"><circle cx="32" cy="32" r="30" fill="${AVS[i % AVS.length].c}"/>${AVS[i % AVS.length].f}</svg>`;

/* ---------- Zonen (Startstadt Gandia) ---------- */
const ZONES = [
  { id: 'bus', name: 'Café am Busbahnhof', kind: 'Café', day: 'Fr', from: 19, to: 22, x: 62, y: 38, nb: ['markt'] },
  { id: 'markt', name: 'Marktplatz', kind: 'Platz', day: 'Sa', from: 10, to: 13, x: 38, y: 62, nb: ['bus', 'park'] },
  { id: 'park', name: 'Beniopa Park', kind: 'Park', day: 'So', from: 11, to: 14, x: 78, y: 74, nb: ['markt'] },
];
const zoneOf = id => ZONES.find(z => z.id === id) || ZONES[0];
const winText = z => `${z.day} ${z.from}–${z.to} Uhr`;
const isOpen = z => W.clock.day === z.day && W.clock.h >= z.from && W.clock.h < z.to;
const HOUR = 3600000, GREET_LIFE = 48 * HOUR;
const now = () => W.vt + W.skew;
const GREETS = ['Schönen Abend an alle! Ich sitze am Fenster.', 'Heute Spieleabend, wer hat Lust?', 'Neu in Gandia, freue mich über Tipps.', 'Bringe Kuchen mit, ehrlich.', 'Wer kennt die beste Horchata?', 'Spaziergang um 18 Uhr, alle willkommen.'];

/* ---------- Welt ---------- */
const W = {
  vt: 0, skew: 0, speed: 1, paused: false, q: [], qid: 0, P: new Map(), phones: [], logs: [],
  clock: { day: 'Fr', h: 19.5 }, holds: [], android: 13, internet: true, zoneAge: 0, board: { bus: [], markt: [], park: [] }, blocklist: new Set(), blver: 0, holder: {}, threadAt: {}, wait: { bus: [], markt: [], park: [] },
  st: { handovers: 0, hearts: 0, matches: 0, fails: 0, aborts: 0, replies: [], joins: 0, greets: 0, reports: 0, relays: 0, evaded: 0, dropped: 0 },
  cfg: { zoneMax: 12, flux: 'aus', proactive: true, flaky: false, botGreets: true, lonely: true, holdLost: 120000, holdMax: 3, offerMs: 120000, threadWait: 30000, lag: 15 },
  after(ms, fn) { const e = { t: W.vt + ms, fn, id: ++W.qid }; W.q.push(e); return e; },
  step(dt) {
    if (W.paused) return;
    W.vt += dt * W.speed;
    const due = W.q.filter(e => e.t <= W.vt).sort((a, b) => a.t - b.t);
    W.q = W.q.filter(e => e.t > W.vt);
    due.forEach(e => { try { e.fn(); } catch (err) { console.error(err); } });
    if (W.onTick) W.onTick();
  },
  L(msg, kind) { const e = { t: W.vt, msg, kind: kind || '' }; W.logs.push(e); if (W.logs.length > 400) W.logs.shift(); if (W.onLog) W.onLog(e); },
};
let PID = 0;
/* Wechselnde Kennung: aus einem geheimen Seed pro Epoche abgeleitet (Labor-Hash, kein echtes Krypto) */
const hsh = t => { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); };
const EPOCH = 20000;
const epochOf = vt => Math.floor(vt / EPOCH);
const eph = (seed, ep) => hsh(seed + ':' + ep);
const beaconNow = p => p.s.rotate ? eph(p.seed, epochOf(W.vt)) : eph(p.seed, 0);
const printOf = o => `${o.av}|${(o.name || '').trim().toLowerCase()}`;
const DEFAULT_S = () => ({ trusted: true, reach: 'Mittel', onlyAfterHeart: true, seeks: 'Alle', hideEmpty: false, rotate: true, bt: true, bgSearch: false, interval: 'Normal', notifNew: true, notifHeart: true, notifMsg: true, autoDel: false, wifiOnly: true, lock: true, shots: false, noHold: false });
function mkPerson(o) {
  const pp = Object.assign({
    id: 'p' + (++PID), zone: 'bus', name: '', av: 0, age: '25–34', gender: '', seeks: 'Alle', intent: 'Kennenlernen', interests: [], sentence: '',
    inZone: false, visible: true, paused: false, x: .5, y: .5, bot: null, human: false, phone: null,
    sent: new Set(), got: new Set(), match: new Set(), blockList: [], keys: new Map(), seed: hex() + hex(), since: 0, tid: hex(), chats: new Map(), known: new Map(), pend: new Set(),
    link: true, wifi: true, btOn: true, perm: { nearby: 'ask', loc: 'ask', notif: 'ask' }, denied: { nearby: 0, loc: 0, notif: 0 }, bg: false, s: DEFAULT_S(), beacon: '', beaconSince: 0, bgNotes: [], lonely: 0,
  }, o);
  if (!('batt' in o)) pp.batt = o.human ? 80 : Math.round(rnd(25, 100));
  pp.beacon = beaconNow(pp);
  return pp;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ringOf = d => d < .22 ? 0 : d < .45 ? 1 : d < .8 ? 2 : -1;
const REACH = { Kurz: 0, Mittel: 1, Weit: 2 };
/* A7: Schlüssel pro Kontakt. Der Seed bleibt geheim und geht nie an andere. Wer Kontakt hatte (Herz/Chat), teilt mit der anderen Person einen
   eigenen Schlüssel. Daraus entsteht ein Erkennungs-Zeichen pro Richtung und Zeitscheibe. Blockieren widerruft nur diesen einen Schlüssel. */
function ensureKey(a, b) {
  if (a.keys.has(b.id)) return;
  const k = hex() + hex(); a.keys.set(b.id, k); b.keys.set(a.id, k);
}
const tagOf = (o, v, ep) => o.keys.has(v.id) ? eph(o.keys.get(v.id) + ':' + o.id, ep) : null;
function hides(v, o) {
  const ep = epochOf(W.vt);
  return v.blockList.some(b => {
    if (b.kind !== 'stark') return b.print === printOf(o);
    const t = tagOf(o, v, ep), t1 = tagOf(o, v, ep - 1), t0 = tagOf(o, v, 0);
    if (!t) return false;
    return [eph(b.key + ':' + b.sender, ep), eph(b.key + ':' + b.sender, ep - 1), eph(b.key + ':' + b.sender, 0)].some(x => x === t || x === t1 || x === t0);
  });
}
function blockPerson(p, o) {
  const key = p.keys.get(o.id);
  const e = key ? { kind: 'stark', key, sender: o.id, name: o.name, av: o.av } : { kind: 'grob', print: printOf(o), name: o.name, av: o.av };
  p.blockList.push(e); p.known.delete(o.id);
  if (key) {
    p.keys.delete(o.id); /* p sendet o kein Erkennungs-Zeichen mehr; o kann p nicht mehr erkennen. p erkennt o weiter am gemerkten Schlüssel. */
    W.L(`🔑 ${p.name} widerruft den Kontaktschlüssel zu ${o.name}: ${o.name} erkennt ${p.name} nicht mehr. Die ${p.keys.size} anderen Kontakte von ${p.name} bleiben unberührt.`, 'w');
    W.L(`ℹ Zum Vergleich: mit einem gemeinsamen Seed für alle (alter Weg) könnte ${o.name} ${p.name} weiter erkennen.`);
  }
  W.L(`🚫 ${p.name} blockiert ${o.name} (${e.kind === 'stark' ? 'stark: Kontaktschlüssel aus Herz/Chat' : 'grob: nur Avatar, Name'})`, 'w');
  return e.kind;
}
function renewIdentity(p, withLook) {
  const oldPrint = printOf(p);
  const hadKeys = p.keys.size;
  p.seed = hex() + hex(); p.beacon = beaconNow(p); p.beaconSince = W.vt;
  for (const [oid] of p.keys) { const o = W.P.get(oid); if (o) o.keys.delete(p.id); }
  p.keys.clear();
  if (withLook) p.av = (p.av + 3) % 8;
  W.L(`🔁 ${p.name} erneuert die Kennung${withLook ? ' und den Avatar' : ''}${hadKeys ? ` (alle ${hadKeys} Kontaktschlüssel werden verworfen: bisherige Kontakte erkennen ${p.name} nicht mehr)` : ''}`);
  for (const h of people()) for (const b of h.blockList) {
    if ((b.kind === 'stark' && b.sender === p.id) || (b.kind === 'grob' && b.print === oldPrint)) {
      if (!hides(h, p)) { W.st.evaded++; W.L(`⚠ Blockierung von ${h.name} gegen ${p.name} umgangen (${b.kind})`, 'w'); redraw(h); }
    }
  }
  redraw(p);
}
const hasNearby = p => p.perm.nearby === 'granted';
const discoverable = p => hasNearby(p) && p.inZone && p.visible && !p.paused && p.link && !(p.bg && !p.s.bgSearch);
const seeksOK = (seeks, o) => seeks === 'Alle' || !o.gender || (seeks === 'Frauen' && o.gender === 'Frau') || (seeks === 'Männer' && o.gender === 'Mann');
const isEmpty = o => !o.sentence && !o.interests.length && !o.gender;
function canSee(v, o) {
  if (v === o || v.zone !== o.zone || !hasNearby(v) || !v.inZone || !v.link || (v.bg && !v.s.bgSearch) || !discoverable(o) || hides(v, o)) return false;
  const r = ringOf(dist(v, o));
  if (r < 0 || r > REACH[v.s.reach]) return false;
  /* Geschlechtsfilter stillgelegt (13.12.2026): echte Profile geben kein Geschlecht mehr an. s.seeks bleibt 'Alle', Funktion steht für spätere Nutzung bereit. */
  if (!seeksOK(v.s.seeks, o)) return false;
  if (v.s.hideEmpty && isEmpty(o)) return false;
  return true;
}
const linkOK = (a, b) => a.zone === b.zone && hasNearby(a) && hasNearby(b) && a.inZone && b.inZone && a.link && b.link && dist(a, b) < .8 && !(b.bg && !b.s.bgSearch);
const redraw = p => { if (p && p.phone) p.phone.render(); };
const people = () => [...W.P.values()];
const bots = () => people().filter(p => p.bot);
const humans = () => people().filter(p => p.human);

function notify(p, text, kind) {
  if (!p.human) return;
  if (p.perm.notif !== 'granted') { W.L(`🔕 Benachrichtigung unterdrückt (${p.name}: nicht erlaubt): ${text}`); redraw(p); return; }
  if (kind === 'heart' && !p.s.notifHeart) return;
  if (kind === 'msg' && !p.s.notifMsg) return;
  if (kind === 'new' && !p.s.notifNew) return;
  if (p.bg) { p.bgNotes.push(text); W.L(`📳 Benachrichtigung auf gesperrtem ${p.name}-Handy: ${text}`, 'g'); }
  else if (p.phone) p.phone.toast(text, kind === 'warn' ? 'warn' : '');
  redraw(p);
}


/* ---------- Zonenplaetze (Q8): gestaffelte Regel, Warteliste mit Angebot; Fadenhalter (Q7) ---------- */
const GPS_EVERY = 15 * 60000;
const ZIDS = () => Object.keys(W.wait);
const waitOf = z => W.wait[z] || (W.wait[z] = []);
const zoneCount = zone => people().filter(p => p.inZone && p.visible && p.zone === zone).length;
const liveHolds = zone => W.holds.filter(h => h.zone === zone && h.until > W.vt);
function seatInfo(zone, pid) {
  const hs = liveHolds(zone), others = hs.filter(h => h.owner !== pid);
  const n = zoneCount(zone), max = W.cfg.zoneMax, free = max - n - others.length;
  const next = others.filter(h => !h.offer).length ? Math.min(...others.filter(h => !h.offer).map(h => h.until)) : null;
  const mine = hs.find(h => h.owner === pid);
  const wl = waitOf(zone), pos = wl.findIndex(w => w.pid === pid);
  const queuedFirst = wl.filter(w => w.pid !== pid && !hs.some(h => h.offer && h.owner === w.pid)).length;
  const ok = free > 0 && (!!mine || queuedFirst === 0);
  return { n, occ: n + others.length, max, ok, own: !!mine, offer: mine && mine.offer ? mine.until - W.vt : null, wait: next == null ? null : Math.max(0, next - W.vt), pos: pos < 0 ? 0 : pos + 1, waiting: wl.length };
}
const seatsFree = zone => W.cfg.zoneMax - zoneCount(zone) - liveHolds(zone).length;
const battStufe = p => p.batt > 50 ? 'hoch' : p.batt >= 30 ? 'mittel' : 'niedrig';
const reachable = p => p.link && !(p.bg && !p.s.bgSearch);
const canHold = p => p.inZone && p.visible && !p.s.noHold && !p.skipHold && battStufe(p) !== 'niedrig' && reachable(p);
const inZoneMin = p => Math.max(0, Math.floor((W.vt - p.since) / 60000));
function electHolder(zone, why) {
  const c = people().filter(p => p.zone === zone && canHold(p)).sort((a, b) => a.since - b.since || (a.tid < b.tid ? -1 : 1));
  const old = W.holder[zone] || null, nw = c.length ? c[0].id : null;
  if (old === nw) return;
  W.holder[zone] = nw;
  if (nw) {
    const h = W.P.get(nw);
    W.L(`🧵 Fadenhalter in ${zoneOf(zone).name}: ${h.name} (seit ${inZoneMin(h)} Min, Akku ${battStufe(h)})${why ? ' – ' + why : ''}. Liste und Warteliste sind übergeben, jedes Handy hat eine Kopie.`, 'g');
    if (old) W.st.handovers++;
    for (const x of humans()) redraw(x);
  } else if (old) W.L(`🧵 In ${zoneOf(zone).name} ist niemand als Fadenhalter geeignet. Alle zählen nur, was sie selbst sehen.`, 'w');
}
function handHolder(p) {
  if (W.holder[p.zone] !== p.id) return;
  const z = p.zone; p.skipHold = true; W.holder[z] = null; electHolder(z, `${p.name} gibt ab`); p.skipHold = false;
}
function pump(zone) {
  let free = seatsFree(zone);
  for (const w of waitOf(zone)) {
    if (free <= 0) break;
    if (W.holds.some(h => h.offer && h.owner === w.pid && h.until > W.vt)) continue;
    const p = W.P.get(w.pid); if (!p) continue;
    W.holds.push({ zone, until: W.vt + W.cfg.offerMs, owner: p.id, offer: true }); free--;
    W.L(`🎟 Platz frei in ${zoneOf(zone).name}: ${p.name} (Nr. ${waitOf(zone).indexOf(w) + 1} der Warteliste) bekommt ein Angebot, ${Math.round(W.cfg.offerMs / 60000 * 10) / 10} Min Zeit`, 'g');
    notify(p, `Ein Platz in ${zoneOf(zone).name} ist frei. Du hast ${Math.round(W.cfg.offerMs / 60000)} Min Zeit.`, 'warn'); redraw(p);
  }
}
function expireHolds() {
  const gone = W.holds.filter(h => h.until <= W.vt);
  if (gone.length) {
    W.holds = W.holds.filter(h => h.until > W.vt);
    for (const h of gone) if (h.offer) {
      const p = W.P.get(h.owner); W.wait[h.zone] = waitOf(h.zone).filter(w => w.pid !== h.owner);
      W.L(`⌛ Angebot für ${p ? p.name : '?'} abgelaufen, die nächste Person ist dran`);
      if (p) { notify(p, 'Dein Angebot ist abgelaufen. Du bist nicht mehr auf der Warteliste.', 'warn'); redraw(p); }
    } else W.L(`🪑 Reservierter Platz in ${zoneOf(h.zone).name} ist wieder frei`);
  }
  for (const z of ZIDS()) pump(z);
}
function joinWait(p, zone) {
  const wl = waitOf(zone); if (wl.some(w => w.pid === p.id)) return;
  wl.push({ pid: p.id, since: W.vt }); W.L(`📋 ${p.name} steht auf der Warteliste von ${zoneOf(zone).name} (Nr. ${wl.length})`); pump(zone); redraw(p);
}
function leaveWait(p, zone) {
  W.wait[zone] = waitOf(zone).filter(w => w.pid !== p.id); W.holds = W.holds.filter(h => !(h.offer && h.owner === p.id));
  W.L(`📋 ${p.name} verlässt die Warteliste von ${zoneOf(zone).name}`); pump(zone); redraw(p);
}
function clockAfter(ms) { let h = W.clock.h + ms / 3600000; h = h % 24; const hh = Math.floor(h), mm = Math.ceil((h - hh) * 60); return String(mm === 60 ? hh + 1 : hh).padStart(2, '0') + ':' + String(mm === 60 ? 0 : mm).padStart(2, '0'); }

/* ---------- Zone betreten / verlassen ---------- */
function enterZone(p, visible, zone) {
  if (zone) p.zone = zone;
  p.inZone = true; p.visible = visible; p.known.clear(); p.pend.clear(); p.beaconSince = W.vt;
  W.holds = W.holds.filter(h => h.owner !== p.id); W.wait[p.zone] = waitOf(p.zone).filter(w => w.pid !== p.id); p.since = W.vt; p.gpsLast = W.vt; p.gpsDue = W.vt + GPS_EVERY; p.gpsAsk = false;
  if (p.human) W.st.joins++;
  W.L(`${p.name || 'Gast'} betritt ${zoneOf(p.zone).name}${visible ? '' : ' (nur zuschauen)'}`);
  electHolder(p.zone);
  redraw(p);
}
function leaveZone(p, why, lost) {
  if (!p.inZone) return;
  p.inZone = false; p.gpsAsk = false;
  const wasHolder = W.holder[p.zone] === p.id;
  if (p.visible && lost) {
    if (W.cfg.holdLost > 0 && liveHolds(p.zone).filter(h => !h.offer).length < W.cfg.holdMax) { W.holds.push({ zone: p.zone, until: W.vt + W.cfg.holdLost, owner: p.id }); W.L(`⏳ Verbindung zu ${p.name} weg: Platz in ${zoneOf(p.zone).name} bleibt ${Math.round(W.cfg.holdLost / 6000) / 10} Min für ${p.name} reserviert`); }
    else W.L(`⏳ Verbindung zu ${p.name} weg: Platz wird nicht gehalten (schon ${W.cfg.holdMax} reserviert oder Reservierung aus)`, 'w');
  } else if (p.visible) W.L(`🚪 ${p.name} geht bewusst: Platz in ${zoneOf(p.zone).name} sofort frei`);
  for (const [oid, c] of p.chats) {
    const o = W.P.get(oid); const oc = o && o.chats.get(p.id);
    if (oc && !oc.ended) { oc.ended = true; W.st.aborts++; W.L(`⚠ Chat ${o.name}↔${p.name} abgebrochen (${p.name} ist weg)`, 'w'); notify(o, `${p.name} hat die Zone verlassen. Der Chat wird gelöscht.`, 'warn'); redraw(o); }
  }
  p.chats.clear(); p.sent.clear(); p.got.clear(); p.match.clear(); p.known.clear(); p.pend.clear();
  for (const o of people()) { if (o === p) continue; o.got.delete(p.id); o.sent.delete(p.id); o.match.delete(p.id); o.known.delete(p.id); o.pend.delete(p.id); if (o.human) redraw(o); }
  W.L(`${p.name} verlässt die Zone${why ? ' (' + why + ')' : ''}`);
  if (p.bot) { W.P.delete(p.id); if (W.onBots) W.onBots(); }
  if (wasHolder) {
    W.holder[p.zone] = null;
    if (lost) { W.threadAt[p.zone] = W.vt + W.cfg.threadWait; W.L(`🧵 Fadenhalter ${p.name} weg (Verbindung): die anderen warten ${Math.round(W.cfg.threadWait / 1000)} s und wählen dann neu. Das zählt nicht als Ausfall.`, 'w'); }
    else electHolder(p.zone, `${p.name} hat sich abgemeldet`);
  }
  pump(p.zone);
  if (typeof gameAbort === 'function') gameAbort(p);
  redraw(p);
}

/* ---------- Herzen & Nachrichten ---------- */
function sendHeart(from, to) {
  if (from.sent.has(to.id)) return false;
  if (!linkOK(from, to)) { W.st.fails++; W.L(`⚠ Herz ${from.name}→${to.name} nicht zugestellt (keine Funkverbindung)`, 'w'); notify(from, 'Herz nicht zugestellt – keine Verbindung', 'warn'); return false; }
  from.sent.add(to.id); W.st.hearts++;
  W.L(`♥ ${from.name} schickt ${to.name} ein Herz`);
  W.after(rnd(300, 700), () => deliverHeart(from, to));
  redraw(from);
  return true;
}
function deliverHeart(from, to) {
  if (!from.inZone || !to.inZone) return;
  ensureKey(from, to);
  if (hides(to, from)) { W.st.dropped++; W.L(`🚫 Herz von ${from.name} bei ${to.name} still verworfen (blockiert) – ${from.name} merkt nichts`); return; }
  to.got.add(from.id);
  if (from.got.has(to.id)) { makeMatch(from, to); return; }
  notify(to, `${from.name} hat dir ein Herz geschickt`, 'heart');
  if (to.bot) botOnHeart(to, from);
  redraw(to); redraw(from);
}
function chatOf(a, b) {
  let c = a.chats.get(b.id);
  if (!c) { c = { msgs: [], ended: false, unread: 0, typing: false, started: W.vt }; a.chats.set(b.id, c); }
  return c;
}
function makeMatch(a, b) {
  a.match.add(b.id); b.match.add(a.id); W.st.matches++;
  W.L(`💞 Gegenseitiges Herz: ${a.name} & ${b.name}`, 'g');
  [[a, b], [b, a]].forEach(([x, y]) => { const c = chatOf(x, y); c.msgs.push({ sys: true, text: 'Ihr habt euch gegenseitig ein Herz geschickt', t: W.vt }); notify(x, `Gegenseitiges Herz mit ${y.name}`, 'heart'); redraw(x); });
  [a, b].forEach(x => { const o = x === a ? b : a; if (x.bot && o.human) botFirstMessage(x, o); });
  if (a.bot && a.bot.leaveAfter) W.after(a.bot.leaveAfter, () => leaveZone(a, 'geht mitten im Chat'));
  if (b.bot && b.bot.leaveAfter) W.after(b.bot.leaveAfter, () => leaveZone(b, 'geht mitten im Chat'));
}
function transmit(from, to, m) {
  m.st = 'sending'; redraw(from);
  W.after(rnd(250, 700), () => {
    if (!from.inZone) return;
    if (!linkOK(from, to)) { m.st = 'failed'; W.st.fails++; W.L(`⚠ Nachricht ${from.name}→${to.name} nicht zugestellt`, 'w'); redraw(from); return; }
    m.st = 'delivered';
    ensureKey(from, to);
    if (hides(to, from)) { W.st.dropped++; W.L(`🚫 Nachricht von ${from.name} bei ${to.name} still verworfen (blockiert)`); redraw(from); return; }
    const c2 = chatOf(to, from); if (c2.ended) { redraw(from); return; }
    c2.msgs.push({ mine: false, text: m.text, t: W.vt }); c2.unread++;
    W.L(`✉ ${from.name} → ${to.name}: ${m.text.slice(0, 40)}`);
    notify(to, `${from.name}: ${m.text.slice(0, 60)}`, 'msg');
    if (to.bot) botReply(to, from, m.text);
    redraw(from); redraw(to);
  });
}
function sendMsg(from, to, text) {
  text = text.trim().slice(0, 300); if (!text) return;
  const c = chatOf(from, to); if (c.ended) return;
  const m = { mine: true, text, t: W.vt, st: 'sending' }; c.msgs.push(m);
  transmit(from, to, m);
}

/* ---------- Bots ---------- */
const STYLES = {
  freundlich: { label: 'freundlich', reply: [2000, 6000], heartBack: .95, heartMs: [2000, 6000] },
  langsam: { label: 'antwortet langsam', reply: [30000, 50000], heartBack: .8, heartMs: [15000, 30000] },
  schuechtern: { label: 'schüchtern', reply: [8000, 15000], heartBack: .5, heartMs: [10000, 25000] },
  ghost: { label: 'Ghost (antwortet nie)', reply: [0, 0], heartBack: .9, heartMs: [2000, 5000], ghost: true },
  geht: { label: 'geht nach 60 s', reply: [2000, 5000], heartBack: .95, heartMs: [2000, 4000], leaveAfter: 60000 },
  zurueck: { label: 'erwidert kein Herz', reply: [3000, 6000], heartBack: 0, heartMs: [0, 0] },
};
const POOL = [
  { name: 'Lea', av: 0, age: '25–34', gender: 'Frau', seeks: 'Alle', intent: 'Kennenlernen', interests: ['Kaffee', 'Musik'], sentence: 'Ich nehme immer den Cortado.' },
  { name: 'Jonas', av: 1, age: '25–34', gender: 'Mann', seeks: 'Alle', intent: 'Plaudern', interests: ['Sport', 'Reisen'], sentence: 'Spontan ist mein zweiter Vorname.' },
  { name: 'Nora', av: 5, age: '35–44', gender: 'Frau', seeks: 'Männer', intent: 'Etwas Festes', interests: ['Bücher', 'Natur'], sentence: 'Wanderschuhe immer im Auto.' },
  { name: 'Tim', av: 3, age: '18–24', gender: 'Mann', seeks: 'Frauen', intent: 'Kennenlernen', interests: ['Musik', 'Filme'], sentence: '' },
  { name: 'Ela', av: 2, age: '25–34', gender: 'Frau', seeks: 'Alle', intent: 'Kennenlernen', interests: ['Kochen'], sentence: 'Kochen ist meine Therapie.' },
  { name: 'Sven', av: 7, age: '45+', gender: 'Mann', seeks: 'Frauen', intent: 'Plaudern', interests: ['Bücher'], sentence: '' },
  { name: 'Mia', av: 6, age: '18–24', gender: 'Frau', seeks: 'Alle', intent: 'Plaudern', interests: ['Filme', 'Musik', 'Kaffee'], sentence: 'Serien-Marathon-Expertin.' },
  { name: 'Ben', av: 4, age: '35–44', gender: 'Mann', seeks: 'Alle', intent: 'Kennenlernen', interests: ['Kochen', 'Reisen'], sentence: 'Suche die beste Pasta der Stadt.' },
  { name: 'Yara', av: 0, age: '25–34', gender: 'Frau', seeks: 'Frauen', intent: 'Kennenlernen', interests: ['Natur', 'Sport'], sentence: '' },
  { name: 'Paul', av: 7, age: '35–44', gender: 'Mann', seeks: 'Alle', intent: 'Etwas Festes', interests: ['Bücher', 'Natur'], sentence: 'Lieber ein Spaziergang als ein Drink.' },
  { name: 'Clara', av: 2, age: '45+', gender: 'Frau', seeks: 'Männer', intent: 'Plaudern', interests: ['Reisen'], sentence: '' },
  { name: 'Max', av: 3, age: '25–34', gender: 'Mann', seeks: 'Alle', intent: 'Plaudern', interests: ['Sport', 'Kaffee'], sentence: 'Nach dem Lauf kommt der Kaffee.' },
  { name: 'Ines', av: 5, age: '25–34', gender: '', seeks: 'Alle', intent: 'Kennenlernen', interests: [], sentence: '' },
  { name: 'Kai', av: 1, age: '18–24', gender: 'Anders', seeks: 'Alle', intent: 'Plaudern', interests: ['Musik'], sentence: 'Kopfhörer sind mein Zuhause.' },
];
function addBot(tpl, style, opts) {
  tpl = tpl || pick(POOL.filter(t => !people().some(p => p.name === t.name)));
  if (!tpl) return null;
  const st = STYLES[style || 'freundlich'];
  const b = mkPerson(Object.assign({}, tpl, { interests: [...tpl.interests], bot: Object.assign({ style: style || 'freundlich', sent: 0 }, st), x: rnd(.1, .9), y: rnd(.1, .9) }, opts || {}));
  b.perm = { nearby: 'granted', loc: 'granted', notif: 'granted' }; b.inZone = true; b.visible = true; b.carry = []; W.P.set(b.id, b);
  W.L(`${b.name} betritt ${zoneOf(b.zone).name} (Bot: ${st.label}${b.courier ? ', Bote' : ''})`);
  if (W.onBots) W.onBots();
  return b;
}
function botCompat(bot, h) { return seeksOK(bot.seeks, h); }
function botOnHeart(bot, human) {
  const st = bot.bot;
  if (!botCompat(bot, human)) { W.L(`${bot.name} ignoriert das Herz (sucht: ${bot.seeks})`); return; }
  if (Math.random() > st.heartBack) { W.L(`${bot.name} erwidert das Herz nicht`); return; }
  W.after(rnd(st.heartMs[0], st.heartMs[1]), () => { if (bot.inZone && human.inZone) sendHeart(bot, human); });
}
const GREET = ['Hey {n}, schön, dass wir uns hier gefunden haben.', 'Hallo {n}! Schön, dass du auch hier bist.', 'Hi {n}, wie läuft dein Tag?'];
const ANS = ['Ziemlich gut, danke! Und bei dir?', 'Mal sehen, ich bin noch am Ankommen.', 'Ich bin spontan hier, eigentlich wegen des Kaffees.', 'Gute Frage, ich überlege noch.', 'Ja, sehr gern.', 'Klingt gut.'];
const COF = ['Nimm den Cortado, der ist der Grund, wiederzukommen.', 'Ich trinke meistens Flat White. Du?', 'Kaffee geht immer.'];
const TABLE = ['Magst du kurz an den Tisch am Fenster kommen?', 'Ich sitze hinten links, wenn du Lust hast.'];
function botFirstMessage(bot, human) {
  if (bot.bot.ghost) return;
  W.after(rnd(1500, 4000), () => {
    const c = chatOf(human, bot); if (c.ended || !bot.inZone || !human.inZone) return;
    pushBotMsg(bot, human, pick(GREET).replace('{n}', human.name || 'du'));
  });
}
function pushBotMsg(bot, human, text) {
  const m = { mine: true, text, t: W.vt, st: 'sending' }; const c = chatOf(bot, human); c.msgs.push(m); bot.bot.sent++;
  transmit(bot, human, m);
}
function botReply(bot, human, text) {
  const st = bot.bot; if (st.ghost) { W.L(`${bot.name} antwortet nicht (Ghost)`); return; }
  const c = chatOf(human, bot); const first = !c.botReplied;
  const delay = rnd(st.reply[0], st.reply[1]);
  W.after(Math.max(0, delay - 1500), () => { const cc = chatOf(human, bot); if (!cc.ended) { cc.typing = true; redraw(human); } });
  W.after(delay, () => {
    const cc = chatOf(human, bot); cc.typing = false;
    if (cc.ended || !bot.inZone || !human.inZone) { redraw(human); return; }
    let r;
    if (/kaffee|cortado|café|cafe/i.test(text)) r = pick(COF);
    else if (st.sent >= 4 && Math.random() < .5) r = pick(TABLE);
    else if (/hallo|hey|hi\b/i.test(text)) r = pick(GREET).replace('{n}', human.name || 'du');
    else r = pick(ANS);
    if (first) { W.st.replies.push(delay); c.botReplied = true; }
    pushBotMsg(bot, human, r);
    redraw(human);
  });
}

/* ---------- Zonen-Grüße & Boten ---------- */
const greetAge = g => now() - g.t0;
const greetAlive = g => greetAge(g) < GREET_LIFE && !W.blocklist.has(g.id);
const boardOf = zid => W.board[zid].filter(greetAlive);
function myGreet(p) { return W.board[p.zone].find(g => g.authorId === p.id && greetAlive(g)); }
function postGreet(p, text) {
  text = (text || '').trim().slice(0, 80);
  if (!text || myGreet(p) || !p.inZone) return null;
  const g = { id: hex(), zone: p.zone, authorId: p.id, name: p.name || 'Gast', av: p.av, text, t0: now(), via: 'direct', origin: p.zone, hops: 0, reports: 0 };
  W.board[p.zone].push(g); W.st.greets++;
  W.L(`📣 Gruß in ${zoneOf(p.zone).name} von ${g.name}: ${text}`, 'g');
  for (const b of bots()) if (b.courier && b.inZone && b.zone === p.zone) b.carry.push(g);
  for (const h of humans()) redraw(h);
  return g;
}
function reportGreet(p, g) {
  if (g.reportedBy && g.reportedBy.has(p.id)) return false;
  (g.reportedBy = g.reportedBy || new Set()).add(p.id); g.reports++; W.st.reports++;
  W.L(`🚩 ${p.name} meldet Gruß ${g.id} (${g.name}) per E-Mail an das Support-Profil`, 'w');
  return true;
}
function applyBlocklist() {
  let n = 0;
  for (const z of Object.keys(W.board)) for (const g of W.board[z]) if (g.reports > 0 && !W.blocklist.has(g.id)) { W.blocklist.add(g.id); n++; }
  W.blver++; W.L(`🛡 Sperrliste v${W.blver} ausgeliefert: ${n} Gruß/Grüße ausgeblendet`, 'g');
  for (const h of humans()) redraw(h);
  return n;
}
function syncCourier(b) {
  const z = b.zone, board = W.board[z];
  const had = new Set(board.map(g => g.id));
  for (const g of b.carry) if (greetAlive(g) && !had.has(g.id) && g.hops < 3) {
    board.push(Object.assign({}, g, { via: 'Bote', hops: g.hops + 1, reports: g.reports }));
    W.st.relays++; W.L(`🚌 ${b.name} bringt Gruß von ${g.name} nach ${zoneOf(z).name} (aus ${zoneOf(g.origin).name})`, 'g');
  }
  const have = new Set(b.carry.map(g => g.id));
  for (const g of board) if (greetAlive(g) && !have.has(g.id)) b.carry.push(g);
  b.carry = b.carry.filter(greetAlive);
  for (const h of humans()) if (h.zone === z) redraw(h);
}
function moveCourier(b) {
  const z = zoneOf(b.zone); const target = pick(z.nb);
  for (const [oid, c] of b.chats) { const o = W.P.get(oid); const oc = o && o.chats.get(b.id); if (oc && !oc.ended) { oc.ended = true; W.st.aborts++; W.L(`⚠ Chat ${o.name}↔${b.name} abgebrochen (${b.name} ist weg)`, 'w'); notify(o, `${b.name} hat die Zone verlassen. Der Chat wird gelöscht.`, 'warn'); redraw(o); } }
  b.chats.clear(); b.sent.clear(); b.got.clear(); b.match.clear();
  for (const o of people()) { if (o === b) continue; o.got.delete(b.id); o.sent.delete(b.id); o.match.delete(b.id); o.known.delete(b.id); o.pend.delete(b.id); if (o.human) redraw(o); }
  W.L(`🚌 Bote ${b.name} geht von ${z.name} nach ${zoneOf(target).name}`);
  b.zone = target; b.x = rnd(.2, .8); b.y = rnd(.2, .8);
  syncCourier(b); if (W.onBots) W.onBots();
}

/* ---------- Dauerhafte Hintergrundprozesse ---------- */
function loops() {
  /* Reservierungen und Angebote ablaufen lassen, Warteliste bedienen, Fadenhalter prüfen */
  (function seats() { expireHolds(); W.after(1000, seats); })();
  (function thread() {
    for (const z of ZIDS()) {
      const hid = W.holder[z], h = hid && W.P.get(hid);
      if (h && !canHold(h)) { W.L(`🧵 ${h.name} gibt die Liste ab (${!h.inZone ? 'weg' : battStufe(h) === 'niedrig' ? 'Akku unter 30 %' : h.s.noHold ? 'möchte nicht halten' : 'nicht erreichbar'}), Übergabe ohne Funkloch`); W.holder[z] = null; electHolder(z, 'Übergabe'); }
      else if (!h && W.vt >= (W.threadAt[z] || 0)) electHolder(z, W.threadAt[z] ? 'Neuwahl nach Ausfall' : '');
    }
    W.after(3000, thread);
  })();
  /* Standort-Abgleich alle 15 Min (nur mit Standort-Erlaubnis) */
  (function gps() {
    for (const v of humans()) if (v.inZone && v.perm.loc === 'granted' && !v.gpsAsk && W.vt >= v.gpsDue) { v.gpsAsk = true; W.L(`📍 ${v.name}: GPS kurz aktiv, Rückfrage "noch in der Zone?"`); notify(v, '📍 GPS war kurz an: Bist du noch in der Zone?', ''); redraw(v); }
    W.after(1000, gps);
  })();
  /* Entdeckung: jedes Handy "findet" Leute verzögert (Intervall, Bluetooth) */
  (function disc() {
    const base = { Sparsam: 8000, Normal: 3000, Schnell: 1000 };
    for (const v of humans()) {
      if (!v.inZone) continue;
      for (const o of people()) {
        if (o === v) continue;
        const vis = canSee(v, o);
        if (vis && !v.known.has(o.id) && !v.pend.has(o.id)) {
          v.pend.add(o.id);
          const d = base[v.s.interval] * (v.s.bt && v.btOn ? 1 : 3) * rnd(.5, 1.4);
          W.after(d, () => { v.pend.delete(o.id); if (v.inZone && canSee(v, o)) { v.known.set(o.id, W.vt); W.L(`${v.name} entdeckt ${o.name} auf dem Radar`); redraw(v); } });
        } else if (!vis && v.known.has(o.id)) {
          v.known.delete(o.id); W.L(`${o.name} ist für ${v.name} nicht mehr sichtbar`); redraw(v);
        }
      }
    }
    for (const v of humans()) {
      if (!v.inZone) continue;
      const okRadio = v.wifi && hasNearby(v) && v.link;
      if (v.known.size > 0 || !okRadio) v.lonely = 0; else if (!v.lonely) v.lonely = W.vt || 1;
      if (W.cfg.lonely && v.lonely && W.vt - v.lonely >= 30000) {
        W.L(`📭 Zone ${zoneOf(v.zone).name} für ${v.name} nicht erreichbar: 30 s ohne Gegenstelle → zurück zur Zonenübersicht`, 'w');
        const z = v.zone; leaveZone(v, 'keine Gegenstelle'); v.lonely = 0;
        if (v.phone) { v.phone.screen = 'zones'; v.phone.zid = z; v.phone.zNotice = `${zoneOf(z).name} ist gerade nicht erreichbar: 30 Sekunden lang kein anderes Handy gefunden. Versuch es später oder zu den Zeiten der Zone erneut.`; v.phone.built = null; redraw(v); }
      }
    }
    W.after(1000, disc);
  })();
  /* Bots wandern */
  (function wander() {
    for (const b of bots()) {
      if ([...b.chats.values()].some(c => !c.ended)) continue;
      b.x = Math.min(1, Math.max(0, b.x + rnd(-.05, .05))); b.y = Math.min(1, Math.max(0, b.y + rnd(-.05, .05)));
    }
    W.after(3000, wander);
  })();
  /* Kennung wechselt */
  (function rot() {
    for (const p of people()) { const nb = beaconNow(p); if (nb !== p.beacon) { p.beacon = nb; p.beaconSince = W.vt; } }
    W.after(20000, rot);
  })();
  /* Fluktuation */
  (function flux() {
    const iv = { aus: 0, mittel: 12000, hoch: 4000 }[W.cfg.flux];
    if (iv) {
      const bs = bots();
      if (Math.random() < .5 && seatsFree((humans().find(h => h.inZone) || { zone: 'bus' }).zone) > 0 && !waitOf((humans().find(h => h.inZone) || { zone: 'bus' }).zone).length) addBot(null, pick(['freundlich', 'freundlich', 'schuechtern', 'langsam']), { zone: (humans().find(h => h.inZone) || { zone: 'bus' }).zone });
      else { const free = bs.filter(b => ![...b.chats.values()].some(c => !c.ended)); if (free.length && bs.length > 1) { const lostLeave = Math.random() < .35; leaveZone(pick(free), lostLeave ? 'Verbindung weg' : 'geht', lostLeave); } }
    }
    W.after(iv || 2000, flux);
  })();
  /* Bots schicken von sich aus Herzen */
  (function pro() {
    if (W.cfg.proactive) {
      for (const h of humans()) {
        if (!discoverable(h)) continue;
        const c = bots().filter(b => b.zone === h.zone && !b.sent.has(h.id) && !hides(h, b) && botCompat(b, h) && ringOf(dist(b, h)) >= 0 && b.bot.heartBack > 0);
        if (c.length) { sendHeart(pick(c), h); break; }
      }
    }
    W.after(rnd(15000, 30000), pro);
  })();
  /* Boten wechseln die Zone und gleichen Grüße ab */
  (function courier() {
    for (const b of bots()) if (b.courier && b.inZone) { if (Math.random() < .35) moveCourier(b); else syncCourier(b); }
    W.after(20000, courier);
  })();
  /* Bots hinterlassen Grüße */
  (function bg() {
    if (W.cfg.botGreets) {
      const c = bots().filter(b => !b.courier && !myGreet(b));
      if (c.length) { const b = pick(c); postGreet(b, pick(GREETS)); }
    }
    W.after(rnd(25000, 50000), bg);
  })();
  /* Abgelaufene Grüße aufräumen */
  (function prune() {
    for (const z of Object.keys(W.board)) { const before = W.board[z].length; W.board[z] = W.board[z].filter(g => greetAge(g) < GREET_LIFE); if (W.board[z].length < before) { W.L(`🧹 ${before - W.board[z].length} Gruß/Grüße in ${zoneOf(z).name} nach 48 h gelöscht`); for (const h of humans()) redraw(h); } }
    W.after(5000, prune);
  })();
  /* Funk wackelt (Szenario) */
  (function flaky() {
    if (W.cfg.flaky) { const h = humans()[0]; if (h && h.inZone) { h.link = false; W.L(`📡 Funkloch bei ${h.name}`, 'w'); redraw(h); W.after(8000, () => { h.link = true; W.L(`📡 Funk wieder da bei ${h.name}`, 'g'); redraw(h); }); } }
    W.after(30000, flaky);
  })();
}

/* ---------- Szenarien ---------- */
const SCEN = {
  leer: { label: 'Leere Zone', cfg: {}, setup() {} },
  ruhig: { label: 'Ruhiges Café (3 Leute)', cfg: { flux: 'aus' }, setup() { addBot(POOL[0], 'freundlich'); addBot(POOL[1], 'langsam'); addBot(POOL[2], 'schuechtern'); } },
  voll: { label: 'Volles Café (12 Leute = besetzt, viel Bewegung)', cfg: { flux: 'hoch', zoneMax: 12 }, setup() { POOL.slice(0, 12).forEach((t, i) => addBot(t, ['freundlich', 'schuechtern', 'langsam', 'zurueck'][i % 4])); } },
  ghost: { label: 'Geghostet', cfg: { flux: 'aus' }, setup() { addBot(POOL[0], 'ghost'); addBot(POOL[1], 'ghost'); addBot(POOL[4], 'zurueck'); addBot(POOL[7], 'zurueck'); } },
  geht: { label: 'Lea geht mitten im Chat', cfg: { flux: 'aus' }, setup() { addBot(POOL[0], 'geht'); addBot(POOL[1], 'freundlich'); } },
  gandia: { label: 'Gandia: 3 Zonen mit Boten', cfg: { flux: 'aus', botGreets: true }, setup() {
    addBot(POOL[0], 'freundlich', { zone: 'bus' }); addBot(POOL[1], 'langsam', { zone: 'bus' });
    addBot(POOL[2], 'schuechtern', { zone: 'markt' }); addBot(POOL[4], 'freundlich', { zone: 'markt' });
    addBot(POOL[7], 'freundlich', { zone: 'park' }); addBot(POOL[9], 'langsam', { zone: 'park' });
    addBot(POOL[11], 'freundlich', { zone: 'markt', courier: true }); addBot(POOL[13], 'freundlich', { zone: 'park', courier: true });
  } },
  funk: { label: 'Wackeliger Funk', cfg: { flux: 'aus', flaky: true }, setup() { addBot(POOL[0], 'freundlich'); addBot(POOL[4], 'freundlich'); addBot(POOL[7], 'langsam'); } },
};
