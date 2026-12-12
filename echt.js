'use strict';
/* WiFiDating Labor – Echt-Modus: dieselbe Oberfläche, aber Radar und Chat kommen von echten Handys.
   Quelle: die Funk-Brücke der Hülle (window.Funk). Im Browser gibt es sie nicht, dann bleibt "Echt" aus.
   Echte Leute erscheinen als Personen in der Welt (real:true). Alles andere (Zone, Warteliste, Fadenhalter, Spiel) bleibt Simulation. */

const ECHT = { on: false, timer: 0, seen: new Map(), linked: '' };
const echtGibt = () => typeof Funk !== 'undefined';
const NAH = { nah: .15, mittel: .35, weit: .6 };

function echtPerson(id) {
  let o = ECHT.seen.get(id);
  if (!o) {
    o = mkPerson({ id: 'r_' + id, real: true, rid: id, name: 'Gast ' + id.slice(0, 4), av: parseInt(id.slice(0, 2), 16) % 8, age: 'in der Nähe', intent: '', interests: [], zone: LAB.mara.zone, inZone: true, visible: true, link: true, perm: { nearby: 'granted', loc: 'granted', notif: 'granted' } });
    o.s.noHold = true; o.ang = parseInt(id.slice(2, 4), 16) / 255 * Math.PI * 2;
    W.P.set(o.id, o); ECHT.seen.set(id, o);
  }
  return o;
}
function echtPlatz(o, nah) { const d = NAH[nah] || .35; o.x = LAB.mara.x + d * Math.cos(o.ang) * .7; o.y = LAB.mara.y + d * Math.sin(o.ang) * .7; if (Math.hypot(o.x - LAB.mara.x, o.y - LAB.mara.y) < .001) o.x += d; }

function echtTick() {
  if (!ECHT.on || !echtGibt()) return;
  const me = LAB.mara; let st, l, c;
  try { st = JSON.parse(Funk.status()); l = JSON.parse(Funk.peers()); c = JSON.parse(Funk.chat()); } catch (e) { return; }
  const ids = new Set();
  for (const p of l) { if (p.art !== 'app') continue; ids.add(p.id); const o = echtPerson(p.id); o.inZone = true; o.link = true; o.funk = p.funk; echtPlatz(o, p.nah); }
  for (const [id, o] of ECHT.seen) if (!ids.has(id) && o.inZone && !(c.zustand === 'verbunden' && c.mit === id)) o.inZone = false;
  // Verbindung steht: Match (egal wer eingeladen hat)
  if (c.zustand === 'verbunden' && c.mit) {
    const o = echtPerson(c.mit); o.inZone = true;
    if (!me.match.has(o.id)) {
      me.sent.add(o.id); o.sent.add(me.id); me.got.add(o.id); o.got.add(me.id); makeMatch(me, o);
      chatOf(me, o).msgs.push({ sys: true, text: 'Echt-Test: Wi-Fi-Direct-Verbindung steht. Herzen werden noch nicht übertragen, die Einladung war das Herz.', t: W.vt });
      if (me.phone) me.phone.toast('💬 Verbunden mit ' + o.name);
    }
    ECHT.linked = c.mit;
    for (const m of JSON.parse(Funk.inbox())) { const cc = chatOf(me, o); cc.msgs.push({ mine: false, text: m.text, t: W.vt }); cc.unread++; notify(me, `${o.name}: ${m.text.slice(0, 60)}`, 'msg'); }
    redraw(me);
  } else if (ECHT.linked) {
    const o = ECHT.seen.get(ECHT.linked); ECHT.linked = '';
    if (o) { me.match.delete(o.id); me.sent.delete(o.id); me.got.delete(o.id); o.sent.delete(me.id); o.got.delete(me.id); const cc = me.chats.get(o.id); if (cc) { cc.msgs.push({ sys: true, text: 'Verbindung beendet. Du kannst erneut ein Herz schicken.', t: W.vt }); cc.ended = true; } }
    redraw(me);
  }
  const lab = document.querySelector('.pw .pwl'); if (lab) lab.firstChild.nodeValue = '📡 ECHT: Radar und Chat sind echt (' + st.zustand + ') ';
}

function echtStart() {
  if (!echtGibt()) return false;
  LAB.scn = 'leer'; LAB.two = false; reset();
  const me = LAB.mara; me.perm = { nearby: 'granted', loc: 'granted', notif: 'granted' };
  me.s.interval = 'Schnell'; enterZone(me, true, 'bus');
  ECHT.on = true; ECHT.seen.clear(); ECHT.linked = '';
  try { Funk.start(); } catch (e) { }
  clearInterval(ECHT.timer); ECHT.timer = setInterval(echtTick, 800);
  me.phone && me.phone.act('go', { s: 'main' });
  W.L('📡 Echt-Modus: Radar und Chat über die Funk-Brücke. Zone, Warteliste, Fadenhalter und Spiel bleiben Simulation.', 'g');
  labDraw(); return true;
}
function echtStop() { if (!ECHT.on) return; ECHT.on = false; clearInterval(ECHT.timer); ECHT.seen.clear(); ECHT.linked = ''; try { Funk.stop(); } catch (e) { } }

/* Herz an echte Person = Einladung per Wi-Fi Direct */
const _sendHeart = sendHeart;
sendHeart = function (from, to) {
  if (!to.real) return _sendHeart(from, to);
  if (from.sent.has(to.id)) return false;
  from.sent.add(to.id); W.st.hearts++; W.L(`♥ Einladung an ${to.name} (Wi-Fi Direct)`);
  try { Funk.verbinde(to.rid); } catch (e) { }
  if (from.phone) from.phone.toast(to.funk ? '📶 Einladung gesendet. Die andere Person muss bestätigen.' : 'Noch nicht per Wi-Fi Direct gefunden. Tippe in einer Weile nochmal.', to.funk ? '' : 'warn');
  if (!to.funk) from.sent.delete(to.id);
  redraw(from); return true;
};
const _transmit = transmit;
transmit = function (from, to, m) {
  if (!to.real) return _transmit(from, to, m);
  let ok = false; try { ok = Funk.senden(m.text); } catch (e) { }
  m.st = ok ? 'delivered' : 'failed'; if (!ok) W.st.fails++; redraw(from);
};
const _gameInvite = typeof gameInvite === 'function' ? gameInvite : null;
if (_gameInvite) gameInvite = function (a, b) { if (b && b.real) { if (a.phone) a.phone.toast('🧵 Faden-Spiel über die echte Verbindung kommt in Etappe 3.', 'warn'); return; } return _gameInvite(a, b); };
