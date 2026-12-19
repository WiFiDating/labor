'use strict';
/* WiFilo Labor – ein simuliertes Handy nach den Entwürfen (Beitritt, Radar, Herzen, Chats, Profil, Einstellungen, Austritt) */

const I = {
  wifi: (c, z) => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3.5 9.5a12 12 0 0 1 17 0"/><path d="M7 13a7 7 0 0 1 10 0"/><circle cx="12" cy="17.5" r="1.2" fill="${c}"/></svg>`,
  heart: (c, z, f) => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="${f ? c : 'none'}" stroke="${c}" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>`,
  chat: z => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>`,
  user: z => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>`,
  pin: z => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>`,
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a8aedb" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  up: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  x: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ff8fab" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" style="flex:none"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ok: (c) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${c || '#6fd0ff'}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
};
const RING = [62, 122, 182];
const CAP = [3, 5, 7];
/* Ab mehr als 7 Profilen wird der Radar enger, deshalb mehr Halbringe (4 ab >7, 5 ab >12) im selben Radius-Bereich wie zuvor (62–182), damit das Layout nicht größer wird. */
function radarRings(n) {
  const steps = n > 12 ? 5 : n > 7 ? 4 : 3;
  if (steps === 3) return { ring: RING, cap: CAP };
  const ring = Array.from({ length: steps }, (_, i) => 62 + (182 - 62) * i / (steps - 1));
  const cap = ring.map(r => Math.max(3, Math.round(r / 20)));
  return { ring, cap };
}

const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|es|de|io|me|app|ly|co|info|xyz|link)\b)/i;
function fitFull() { document.documentElement.style.setProperty('--sf', Math.min(window.innerWidth / 390, (window.innerHeight - 38) / 844).toFixed(3)); }
window.addEventListener('resize', fitFull);
class Phone {
  constructor(p, mount) {
    this.p = p; p.phone = this; this.screen = 'join'; this.tab = 'radar'; this.sel = null; this.chatWith = null; this.built = null; this.dismissed = new Set(); this.zid = p.zone || 'bus'; this.seenGreets = new Set(); this.gDraft = ''; this.sup = []; this.draft = null; this.prop = { name: '', kind: 'Café', win: '', note: '' };
    this.wrap = document.createElement('div'); this.wrap.className = 'pw';
    this.wrap.innerHTML = `<div class="pwl">${esc(p.name)} (${p.human === 1 ? 'dein Handy' : 'zweites Handy'}) <button class="pfs" type="button" title="Vollbild">⛶ Vollbild</button></div><button class="pfx" type="button">✕ Vollbild beenden</button><a class="pfh" href="../index.html">← Start</a><div class="phone"><div class="body"></div><div class="toasts"></div><div class="ov"></div></div>`;
    mount.appendChild(this.wrap);
    this.root = this.wrap.querySelector('.phone'); this.body = this.root.querySelector('.body'); this.tz = this.root.querySelector('.toasts'); this.ovEl = this.root.querySelector('.ov');
    const fs = on => { this.wrap.classList.toggle('full', on); document.documentElement.classList.toggle('hasfull', on); fitFull(); };
    this.wrap.querySelector('.pfs').onclick = () => fs(true); this.wrap.querySelector('.pfx').onclick = () => fs(false);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && this.wrap.classList.contains('full')) fs(false); });
    this.root.addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a) this.act(a.dataset.act, a.dataset, a); });
    this.root.addEventListener('input', e => this.onInput(e));
    this.root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'msgIn') { e.preventDefault(); this.sendCur(); } });
    this._draw();
  }
  render() { if (this._r) return; this._r = 1; requestAnimationFrame(() => { this._r = 0; this._draw(); }); }
  toast(t, kind) {
    const d = document.createElement('div'); d.className = 'toast' + (kind === 'warn' ? ' warn' : ''); d.textContent = t; while (this.tz.children.length >= 2) this.tz.firstChild.remove(); this.tz.appendChild(d);
    setTimeout(() => d.remove(), 4500);
  }
  other(id) { return W.P.get(id); }

  /* ---------- Zeichnen ---------- */
  _draw() {
    const p = this.p, sc = this.screen;
    const sArea = this.body.querySelector('.scroll'); const top = sArea ? sArea.scrollTop : 0;
    const ae = document.activeElement; const fid = ae && this.root.contains(ae) && ae.id ? ae.id : null; const fpos = fid && ae.selectionStart != null ? ae.selectionStart : null;
    if (sc === 'support') {
      if (this.built !== 'support') { this.body.innerHTML = this.supportBuild(); this.built = 'support'; }
      this.supportRefresh();
    } else if (sc === 'propose') {
      if (this.built !== 'propose') { this.body.innerHTML = this.proposeHtml(); this.built = 'propose'; }
      this.draftRefresh();
    } else if (sc === 'chat') {
      if (this.built !== 'chat' || this.builtWith !== this.chatWith) { this.body.innerHTML = this.chatBuild(); this.built = 'chat'; this.builtWith = this.chatWith; }
      this.chatRefresh();
    } else if (sc === 'spiel') {
      if (this.built !== 'spiel') { this.body.innerHTML = spielBuild(this); this.built = 'spiel'; spielAttach(this); this._gkey = null; }
      spielFrame(this, performance.now());
    } else if (sc === 'profile') {
      if (this.built !== 'profile') { this.body.innerHTML = this.profileHtml(); this.built = 'profile'; this.profPreview(); }
    } else {
      this.body.innerHTML = this[sc + 'Html'](); this.built = sc;
      const s2 = this.body.querySelector('.scroll'); if (s2) s2.scrollTop = top;
    }
    if (fid) { const n = this.body.querySelector('#' + fid); if (n && n !== document.activeElement) { n.focus(); if (fpos != null && n.setSelectionRange) try { n.setSelectionRange(fpos, fpos); } catch (e) {} } }
    this.ovEl.classList.toggle('on', p.bg);
    if (p.bg) this.ovEl.innerHTML = `<div style="font-size:calc(42px*var(--fs,1))">🔒</div><b style="font-size:calc(20px*var(--fs,1))">App im Hintergrund</b><div class="sub">${p.s.bgSearch ? 'Suche im Hintergrund ist an – du bleibst sichtbar.' : 'Suche im Hintergrund ist aus – andere sehen dich gerade nicht und erreichen dich nicht.'}</div>${p.bgNotes.slice(-4).map(n => `<div class="n">📳 ${esc(n)}</div>`).join('')}`;
  }
  nav() {
    const p = this.p;
    const unreadChats = [...p.chats.values()].reduce((n, c) => n + c.unread, 0);
    const newGreets = this.newGreets();
    const newHearts = [...p.got].filter(id => !p.sent.has(id)).length;
    const b = (id, label, ico, n) => `<button class="${this.tab === id ? 'on' : ''}" data-act="tab" data-t="${id}">${ico}${label}${n ? `<span class="badge">${n}</span>` : ''}</button>`;
    return `<nav class="nav">${b('radar', 'Radar', I.wifi('currentColor', 26))}${b('zone', 'Zone', I.pin(26), newGreets)}${b('herzen', 'Herzen', I.heart('currentColor', 26), newHearts)}${b('chats', 'Chats', I.chat(26), unreadChats)}${b('profil', 'Profil', I.user(26))}</nav>`;
  }
  radarPeople() {
    const p = this.p; const list = [];
    for (const [id] of p.known) { const o = this.other(id); if (o && canSee(p, o)) list.push(o); }
    return list;
  }
  mainHtml() {
    const p = this.p;
    let inner;
    if (this.tab === 'radar') inner = this.radarHtml();
    else if (this.tab === 'zone') inner = this.zoneTabHtml();
    else if (this.tab === 'herzen') inner = this.herzenHtml();
    else if (this.tab === 'chats') inner = this.chatsHtml();
    else inner = this.profilTabHtml();
    const gps = p.gpsAsk ? `<div style="position:absolute;inset:0;background:#000b;display:flex;align-items:center;justify-content:center;padding:24px;z-index:20"><div class="card pad col" style="gap:10px;width:100%;background:#1b1f4d"><span style="font-size:calc(18px*var(--fs,1));font-weight:700">📍 GPS war kurz aktiv</span><span class="sub">Bist du noch im Bereich „${esc(zoneOf(p.zone).name)}“? Dein Standort bleibt auf dem Handy und wird nie an ein Profil geknüpft.</span><button class="btn s" data-act="gpsyes">Ja, noch hier</button><button class="btn ghost s" data-act="gpsnow">Standort neu bestimmen</button><button class="btn red" data-act="gpsno">Nein, ich bin weg</button></div></div>` : '';
    return `<div class="scroll" style="padding:28px 20px 20px">${inner}</div>${this.nav()}${gps}`;
  }
  radarHtml() {
    const p = this.p, list = this.radarPeople();
    const { ring: RINGn, cap: CAPn } = radarRings(list.length);
    const last = RINGn.length - 1;
    const byRing = RINGn.map(() => []);
    list.sort((a, b) => Math.atan2(a.y - p.y, a.x - p.x) - Math.atan2(b.y - p.y, b.x - p.x));
    list.forEach(o => { let r = Math.round(ringOf(dist(p, o)) * last / 2); while (r < last && byRing[r].length >= CAPn[r]) r++; byRing[Math.min(r, last)].push(o); });
    let dots = '';
    byRing.forEach((arr, r) => arr.forEach((o, i) => {
      const a = (.2 + .6 * ((i + 1) / (arr.length + 1))) * Math.PI;
      const x = 195 + RINGn[r] * Math.cos(Math.PI - a), y = 298 - RINGn[r] * Math.sin(Math.PI - a);
      const selected = this.sel === o.id, heart = p.got.has(o.id) && !p.sent.has(o.id), matched = p.match.has(o.id);
      dots += `<g data-act="sel" data-id="${o.id}" style="cursor:pointer" role="button" aria-label="${esc(o.name || 'Person')}">${selected ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="27" fill="none" stroke="#6fd0ff" stroke-width="2"/>` : ''}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="21" fill="${AVS[o.av % 8].c}"/><g transform="translate(${(x - 19).toFixed(1)} ${(y - 19).toFixed(1)}) scale(${(38 / 64).toFixed(3)})">${AVS[o.av % 8].f}</g>${heart || matched ? `<g transform="translate(${(x + 8).toFixed(1)} ${(y - 28).toFixed(1)})"><circle cx="9" cy="9" r="11" fill="#11143a"/><g transform="translate(-1 -1)">${I.heart('#ff8fab', 20, true)}</g></g>` : ''}</g>`;
    }));
    const arcs = [[55.6, 181, 334.4, 182, .55, 12], [101.5, 219.6, 288.5, 122, .55, 12], [147.5, 258.1, 242.5, 62, .95, 12]].map(([x1, y1, x2, r, o, w]) => `<path d="M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y1}" fill="none" stroke="url(#arc)" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`).join('');
    const rmax = REACH[p.s.reach];
    const n = list.length;
    let zone = `${n} ${n === 1 ? 'Mensch' : 'Menschen'} in dieser Zone`;
    if (!p.wifi) zone = 'Wi-Fi aus – keine Suche möglich';
    else if (p.perm.nearby !== 'granted') zone = 'Keine Erlaubnis für „Geräte in der Nähe“';
    else if (!p.link) zone = 'Keine Funkverbindung – suche weiter …';
    else if (!p.visible) zone = `${n} in Reichweite · du schaust nur zu`;
    else if (p.paused) zone = 'Sichtbarkeit pausiert';
    const o = this.sel && this.other(this.sel);
    const sel = o && p.known.has(o.id) ? o : null;
    return `<div class="row" style="align-items:flex-start;justify-content:space-between;gap:16px"><div class="col" style="gap:4px"><span style="font-size:calc(15px*var(--fs,1));color:var(--sub)">Hallo ${esc(p.name || 'du')}</span><h1 style="max-width:270px">Wer ist gerade in deiner Zone?</h1></div><button class="ib" style="width:44px;height:44px;border:2px solid #3f3b94" data-act="tab" data-t="profil" aria-label="Dein Profil">${avatar(p.av, 36)}</button></div>
<div class="card row" style="margin-top:16px;padding:12px 16px;gap:12px">${I.wifi(p.link ? '#6fd0ff' : '#ff8a8a', 22)}<div class="col"><span style="font-size:calc(16px*var(--fs,1));font-weight:500">WiFilo-Zone</span><span class="sub">${zone}</span>${p.inZone ? `<span style="font-size:calc(14px*var(--fs,1));color:var(--blue)">📍 ${esc(zoneOf(p.zone).name)}</span>` : ''}</div></div>
${this.radioBanner()}<svg width="350" height="320" viewBox="20 0 350 320" role="img" aria-label="Radar" style="display:block;margin:4px -10px 0;width:370px"><defs><linearGradient id="arc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6f91"/><stop offset="1" stop-color="#6fd0ff"/></linearGradient></defs>${arcs}<circle cx="195" cy="298" r="20" fill="#ff6f91" opacity=".25"/><circle cx="195" cy="298" r="12" fill="#ff6f91"/>${dots}</svg>
${this.selCard(sel)}`;
  }
  selCard(o) {
    const p = this.p;
    if (!o) {
      const first = [...p.got].map(id => this.other(id)).find(x => x && !p.sent.has(x.id) && !this.dismissed.has(x.id) && p.known.has(x.id));
      if (first) return this.selCard(first);
      return `<div class="card pad" style="margin-top:6px"><span class="sub">${this.radarPeople().length ? 'Tippe auf eine Person, um sie kennenzulernen.' : (p.visible ? 'Noch niemand da. Hinterlasse einen Gruß im Tab Zone – so ist die Zone nicht leer.' : 'Noch niemand in Reichweite.')}</span></div>`;
    }
    const got = p.got.has(o.id), sent = p.sent.has(o.id), match = p.match.has(o.id);
    const showDetails = match || !p.s.onlyAfterHeart;
    const det = showDetails ? [o.intent, ...o.interests].filter(Boolean).join(', ') : 'In deiner Zone';
    let txt, btns;
    if (match) { txt = 'Ihr habt euch gegenseitig ein Herz geschickt.'; btns = `<button class="btn s" data-act="chat" data-id="${o.id}">Chat öffnen</button>`; }
    else if (got && !sent) { txt = `${esc(o.name)} hat dir ein Herz geschickt. Sag Hallo, solange ihr beide in der Zone seid.`; btns = `<button class="btn s" style="flex:1" data-act="heart" data-id="${o.id}">Hallo sagen</button><button class="btn ghost s" style="width:auto;padding:0 20px" data-act="later" data-id="${o.id}">Später</button>`; }
    else if (sent) { txt = 'Herz gesendet. Wir warten, ob es erwidert wird.'; btns = `<button class="btn ghost s" disabled>Herz gesendet</button>`; }
    else { txt = showDetails && o.sentence ? `„${esc(o.sentence)}“` : 'Gefällt dir die Person? Schick ein Herz. Erst wenn beide eins schicken, geht der Chat auf.'; btns = `<button class="btn s" style="flex:1" data-act="heart" data-id="${o.id}">Herz schicken</button><button class="btn ghost s" style="width:auto;padding:0 16px" data-act="block" data-id="${o.id}">Blockieren</button>`; }
    return `<div class="card pad col" style="margin-top:6px;gap:12px"><div class="row">${avatar(o.av, 44)}<div class="col"><span style="font-size:calc(18px*var(--fs,1));font-weight:700">${esc(o.name || 'Gast')}</span><span class="sub">${esc(det)}</span></div></div><p style="margin:0;font-size:calc(15px*var(--fs,1));line-height:calc(22px*var(--fs,1));color:var(--soft)">${txt}</p><div class="row" style="gap:12px">${btns}</div></div>`;
  }
  personRow(o, right) {
    return `<div class="row" style="padding:12px 16px">${avatar(o.av, 44)}<div class="col" style="flex:1"><span style="font-size:calc(16px*var(--fs,1));font-weight:700">${esc(o.name || 'Gast')}</span><span class="sub">${right.sub}</span></div>${right.btn || ''}</div>`;
  }
  herzenHtml() {
    const p = this.p; const get = id => this.other(id);
    const rec = [...p.got].filter(id => !p.sent.has(id)).map(get).filter(Boolean);
    const sent = [...p.sent].filter(id => !p.match.has(id)).map(get).filter(Boolean);
    const mat = [...p.match].map(get).filter(Boolean);
    const sec = (t, arr, fn) => `<h2 class="sec">${t}</h2>` + (arr.length ? `<div class="card">${arr.map((o, i) => (i ? '<div class="sep"></div>' : '') + fn(o)).join('')}</div>` : `<div class="card pad"><span class="sub">Nichts hier.</span></div>`);
    return `<h1>Herzen</h1><p class="t" style="font-size:calc(15px*var(--fs,1))">Herzen gelten nur, solange ihr beide in der Zone seid.</p>
${sec('Erhalten', rec, o => this.personRow(o, { sub: 'hat dir ein Herz geschickt', btn: `<button class="chip on" data-act="heart" data-id="${o.id}">Hallo</button>` }))}
${sec('Gesendet', sent, o => this.personRow(o, { sub: 'wartet auf Antwort' }))}
${sec('Gegenseitig', mat, o => this.personRow(o, { sub: 'Chat offen', btn: `<button class="chip" data-act="chat" data-id="${o.id}">Chat</button>` }))}`;
  }
  chatsHtml() {
    const p = this.p; const rows = [...p.chats.entries()].map(([id, c]) => [this.other(id), c]).filter(([o]) => o);
    const supRow = `<button class="srow" data-act="support"><span class="row"><span style="flex:none;width:44px;height:44px;border-radius:22px;background:var(--grad);color:var(--bg);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:calc(20px*var(--fs,1))">?</span><span class="col"><span style="font-weight:700">Support <span class="tag" style="border-color:#6fd0ff;color:#6fd0ff;margin-left:4px">Offiziell</span></span><span class="sub">Feedback, Problem, Zone vorschlagen</span></span></span>${I.chev}</button>`;
    const body = rows.length ? `<div class="card">${supRow}<div class="sep"></div>${rows.map(([o, c], i) => { const last = [...c.msgs].reverse().find(m => !m.sys); return (i ? '<div class="sep"></div>' : '') + `<button class="srow" data-act="chat" data-id="${o.id}"><span class="row">${avatar(o.av, 44)}<span class="col"><span style="font-weight:700">${esc(o.name)}</span><span class="sub">${last ? esc(last.text.slice(0, 34)) : 'Sag Hallo'}</span></span></span>${c.unread ? `<span class="badge" style="position:static">${c.unread}</span>` : I.chev}</button>`; }).join('')}</div>` : `<div class="card">${supRow}</div><div class="card pad" style="margin-top:12px"><span class="sub">Noch keine Chats. Ein Chat öffnet sich, wenn ihr euch gegenseitig ein Herz schickt.</span></div>`;
    return `<h1>Chats</h1><div style="height:16px"></div>${body}<p class="small" style="margin:12px 4px">Direkt von Handy zu Handy. Chats bleiben auf euren Geräten und verschwinden, wenn eine:r die Zone verlässt.</p>`;
  }
  profilTabHtml() {
    const p = this.p;
    return `<h1>Profil</h1><div class="card row" style="margin-top:16px;padding:14px 16px;gap:14px">${avatar(p.av, 56)}<div class="col" style="flex:1"><span style="font-size:calc(18px*var(--fs,1));font-weight:700">${esc(p.name || 'Ohne Namen')}</span><span class="sub">${esc(p.interests.join(', '))}</span></div></div>
<div class="col" style="gap:10px;margin-top:16px"><button class="btn ghost" data-act="go" data-s="profile">Profil bearbeiten</button><button class="btn ghost" data-act="go" data-s="settings">Einstellungen</button><button class="btn ghost" data-act="go" data-s="zones">Zonenkarte</button><button class="btn red" data-act="leave">Zone verlassen</button></div>`;
  }

  newGreets() { const p = this.p; if (!p.inZone) return 0; return boardOf(p.zone).filter(g => g.authorId !== p.id && !this.seenGreets.has(g.id)).length; }
  zoneBadge(z) { return isOpen(z) ? '<span class="tag" style="border-color:#6fd0ff;color:#6fd0ff">jetzt aktiv</span>' : `<span class="tag dim">${winText(z)}</span>`; }
  zoneTabHtml() {
    const p = this.p, z = zoneOf(p.zone), list = boardOf(p.zone);
    list.forEach(g => this.seenGreets.add(g.id));
    const mine = myGreet(p);
    const hrs = g => { const h = Math.max(0, Math.ceil((GREET_LIFE - greetAge(g)) / HOUR)); return `noch ${h} h`; };
    const rows = list.length ? list.slice().reverse().map(g => `<div class="col" style="padding:12px 16px;gap:6px"><div class="row" style="gap:10px">${avatar(g.av, 36)}<div class="col" style="flex:1"><span style="font-size:calc(15px*var(--fs,1));font-weight:700">${esc(g.name)}${g.authorId === p.id ? ' (du)' : ''}</span><span class="small">${g.via === 'Bote' ? `🚌 von Bote aus ${esc(zoneOf(g.origin).name)}` : 'direkt aus dieser Zone'} · ${hrs(g)} · ✓ signiert</span></div></div><span style="font-size:calc(15px*var(--fs,1));line-height:calc(21px*var(--fs,1))">${esc(g.text)}</span>${g.authorId === p.id ? '' : `<div class="row" style="justify-content:flex-end;gap:10px">${p.match.has(g.authorId) ? `<button class="btn s" style="width:auto;height:36px;padding:0 16px;font-size:calc(13px*var(--fs,1))" data-act="chat" data-id="${g.authorId}">Chat öffnen</button>` : ''}<button class="chip" style="height:36px;padding:0 14px;font-size:calc(13px*var(--fs,1))" data-act="greport" data-id="${g.id}">${g.reportedBy && g.reportedBy.has(p.id) ? 'Gemeldet ✓' : 'Melden'}</button></div>`}</div>`).join('<div class="sep"></div>') : '<div class="pad" style="padding:16px"><span class="sub">Noch kein Gruß hier. Mach den Anfang – so ist die Zone auch gefüllt, wenn niemand da ist.</span></div>';
    const form = mine ? `<div class="card pad col" style="gap:6px"><span style="font-weight:700">Dein Gruß liegt hier</span><span class="sub">${hrs(mine)}. Pro Person und Zone ist ein Gruß erlaubt.</span></div>` : `<div class="card pad col" style="gap:10px"><span style="font-weight:700">Gruß hinterlassen</span><textarea class="tx" id="gIn" maxlength="80" placeholder="Ein kurzer Satz an alle in der Zone" aria-label="Gruß schreiben">${esc(this.gDraft)}</textarea><div class="row" style="justify-content:space-between"><span class="small" id="gCnt">${this.gDraft.length} von 80</span><span class="small">Mit deinem Profil, 48 Stunden, für alle lesbar</span></div><button class="btn s" data-act="gpost">Gruß hinterlassen</button></div>`;
    return `<h1>${esc(z.name)}</h1><div class="row" style="margin-top:8px;gap:8px">${this.zoneBadge(z)}<span class="small">${p.visible ? 'sichtbar' : 'nur zuschauen'}</span></div>${this.holderCard()}
<p class="t" style="font-size:calc(15px*var(--fs,1))">Grüße sind öffentlich und bleiben auf den Handys in der Zone. Boten tragen sie zu Nachbarzonen.</p>
<h2 class="sec">Grüße (${list.length})</h2><div class="card">${rows}</div><h2 class="sec">Dein Gruß</h2>${form}
<h2 class="sec">Standort</h2>${this.gpsCard()}<h2 class="sec">Zone</h2><div class="col" style="gap:10px"><button class="btn ghost" data-act="go" data-s="zones">Zonenkarte</button><button class="btn ghost" data-act="share" data-id="${z.id}">Zone teilen</button></div>`;
  }
  gpsCard() {
    const p = this.p;
    if (p.perm.loc !== 'granted') return `<div class="card pad sub">Standort ist aus. Du hast die Zone von Hand gewählt, GPS wird nicht benutzt.</div>`;
    const ago = Math.floor((W.vt - p.gpsLast) / 60000), nxt = Math.max(0, Math.ceil((p.gpsDue - W.vt) / 60000));
    return `<div class="card pad col" style="gap:8px"><span class="sub">GPS ist nur kurz an: zuletzt vor ${ago} Min, nächster Abgleich in ${nxt} Min. Dann fragt die App, ob du noch hier bist.</span><button class="btn ghost s" data-act="gpsnow">Standort jetzt aktualisieren</button></div>`;
  }
  zonesHtml() {
    const p = this.p;
    const pins = ZONES.map(z => `<g data-act="pickzone" data-id="${z.id}" style="cursor:pointer" role="button" aria-label="${esc(z.name)}"><circle cx="${z.x * 3.3}" cy="${z.y * 1.9}" r="${this.zid === z.id ? 18 : 13}" fill="${isOpen(z) ? '#6fd0ff' : '#ff8fab'}" opacity="${this.zid === z.id ? 1 : .8}"/><text x="${z.x * 3.3}" y="${z.y * 1.9 + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#11143a">${z.id === 'bus' ? 'B' : z.id === 'markt' ? 'M' : 'P'}</text></g>`).join('');
    const lines = ZONES.flatMap(z => z.nb.filter(n => n > z.id).map(n => { const t = zoneOf(n); return `<line x1="${z.x * 3.3}" y1="${z.y * 1.9}" x2="${t.x * 3.3}" y2="${t.y * 1.9}" stroke="#4a4fa8" stroke-dasharray="4 5" stroke-width="2"/>`; })).join('');
    return `<div class="scroll"><div class="row"><button class="ib" data-act="back" aria-label="Zurück">${I.back}</button><h1>Zonenkarte</h1></div>${this.zNotice ? `<div class="card hi pad" style="margin-top:12px;border-color:#ffd36e;font-size:calc(14px*var(--fs,1));line-height:calc(20px*var(--fs,1))">${esc(this.zNotice)}</div>` : ''}${this.staleBanner()}<p class="t" style="font-size:calc(15px*var(--fs,1))">Gandia · feste, geprüfte Zonen. Die Liste lädt die App beim Start aus dem Netz, der Standort bleibt auf dem Handy.</p>
<svg viewBox="0 0 330 190" width="350" height="202" style="margin-top:12px;border:1px solid var(--line);border-radius:20px;background:#1b1f4d;display:block" role="img" aria-label="Karte von Gandia mit drei Zonen"><path d="M0 150 Q80 120 160 140 T330 120" stroke="#2a2e70" stroke-width="10" fill="none"/>${lines}${pins}</svg>
<h2 class="sec">Zonen</h2><div class="card">${ZONES.map((z, i) => `${i ? '<div class="sep"></div>' : ''}<button class="srow" data-act="pickzone" data-id="${z.id}" style="${this.zid === z.id ? 'background:#232766' : ''}"><span class="col"><span>${esc(z.name)}</span><span class="sub" style="font-weight:400">${z.kind} · ${winText(z)}</span></span>${this.zoneBadge(z)}</button>`).join('')}</div>
<div class="col" style="gap:10px;margin-top:16px"><button class="btn" data-act="usezone">${esc(zoneOf(this.zid).name)} auswählen</button><button class="btn blue" data-act="share" data-id="${this.zid}">Zone teilen</button><button class="btn ghost" data-act="go" data-s="propose">Zone vorschlagen</button></div></div>`;
  }
  proposeHtml() {
    const pr = this.prop;
    return `<div class="scroll"><div class="row"><button class="ib" data-act="back" aria-label="Zurück">${I.back}</button><h1>Zone vorschlagen</h1></div><p class="t" style="font-size:calc(15px*var(--fs,1))">Zonen sind fest eingetragen und werden geprüft. Du kannst einen Ort vorschlagen – er muss öffentlich und geeignet sein.</p>
<div class="card pad col" style="margin-top:16px;gap:10px"><span style="font-weight:700">Name des Ortes</span><input class="tx" id="prName" maxlength="40" value="${esc(pr.name)}" placeholder="Zum Beispiel Café Central"><span style="font-weight:700">Art</span><div class="chips">${['Café', 'Platz', 'Park', 'Sonstiges'].map(k => `<button class="chip ${pr.kind === k ? 'on' : ''}" data-act="prkind" data-v="${k}">${k}</button>`).join('')}</div><span style="font-weight:700">Wunsch-Zeitfenster</span><input class="tx" id="prWin" maxlength="30" value="${esc(pr.win)}" placeholder="Zum Beispiel Fr 19–22 Uhr"></div>
<div class="col" style="margin-top:16px;gap:10px"><button class="btn" data-act="prdraft">E-Mail-Entwurf vorbereiten</button><div id="draftBox"></div><span class="small" style="text-align:center">Die App öffnet nur einen Entwurf. Standort und Profil werden nie angehängt. Das Team sieht deine E-Mail-Adresse.</span></div></div>`;
  }
  draftRefresh() { const b = this.body.querySelector('#draftBox'); if (!b) return; const d = this.draft; b.innerHTML = d ? this.draftCard(d) : ''; }
  draftCard(d) { return `<div class="card hi pad col" style="gap:6px"><span class="small">Entwurf in deiner E-Mail-App</span><span style="font-size:calc(14px*var(--fs,1))"><b>An:</b> support@wifidating.example</span><span style="font-size:calc(14px*var(--fs,1))"><b>Betreff:</b> ${esc(d.subject)}</span><span style="font-size:calc(14px*var(--fs,1));white-space:pre-wrap">${esc(d.body)}</span><span class="small">Nicht angehängt: Standort, Profil, Gerätekennung.</span></div>`; }
  makeDraft(kind, body) { this.draft = { subject: kind, body }; W.L(`✉ ${this.p.name || 'Gast'} bereitet E-Mail-Entwurf vor: ${kind}`); }
  /* Support-Profil */
  supportBuild() {
    return `<div class="row" style="padding:28px 20px 12px;border-bottom:1px solid var(--line2)"><button class="ib" data-act="supback" aria-label="Zurück">${I.back}</button><div style="flex:none;width:44px;height:44px;border-radius:22px;background:var(--grad);color:var(--bg);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:calc(20px*var(--fs,1))">?</div><div class="col" style="flex:1"><span style="font-size:calc(18px*var(--fs,1));line-height:calc(22px*var(--fs,1));font-weight:700">Support <span class="tag" style="border-color:#6fd0ff;color:#6fd0ff;margin-left:4px">Offiziell</span></span><span class="sub">Läuft per E-Mail</span></div></div>
<div class="msgs" id="supMsgs"></div>
<div class="col" style="padding:12px 20px 20px;background:var(--deep);border-top:1px solid var(--line2);gap:10px"><div class="row" style="gap:8px;flex-wrap:wrap"><button class="chip" style="height:40px;padding:0 14px" data-act="sq" data-q="Feedback">Feedback</button><button class="chip" style="height:40px;padding:0 14px" data-act="sq" data-q="Problem melden">Problem melden</button><button class="chip" style="height:40px;padding:0 14px" data-act="sq" data-q="Zone vorschlagen">Zone vorschlagen</button></div><div class="row" style="gap:8px"><input class="tx" id="supIn" style="border-radius:22px;height:44px;flex:1;min-width:0" placeholder="Nachricht an den Support" aria-label="Nachricht an den Support" autocomplete="off"><button class="ib" style="background:var(--grad);border:0;color:var(--bg)" data-act="ssend" aria-label="Senden">${I.up}</button></div><span class="small" style="text-align:center;line-height:calc(16px*var(--fs,1))">Der Support fragt nie nach Passwörtern. Das Team sieht deine E-Mail-Adresse, nie dein Profil oder deinen Standort.</span></div>`;
  }
  supportRefresh() {
    const m = this.body.querySelector('#supMsgs'); if (!m) return;
    if (!this.sup.length) this.sup.push({ bot: true, text: 'Hallo! Hier ist der offizielle Support. Wähle unten ein Thema oder schreib uns. Das läuft per E-Mail: Die App bereitet einen Entwurf vor, die Antwort kommt in dein Postfach.' });
    m.innerHTML = this.sup.map(x => x.draft ? this.draftCard(x.draft) : `<div class="col" style="align-self:${x.bot ? 'flex-start' : 'flex-end'};align-items:${x.bot ? 'flex-start' : 'flex-end'};max-width:290px"><div class="bub ${x.bot ? 'in' : 'out'}">${esc(x.text)}</div></div>`).join('');
    m.scrollTop = m.scrollHeight;
  }
  supSay(q) {
    this.sup.push({ bot: false, text: q });
    const reply = { 'Feedback': 'Danke! Schreib uns, was dir gefällt oder fehlt.', 'Problem melden': 'Das tut uns leid. Beschreibe kurz, was passiert ist (ohne persönliche Daten).', 'Zone vorschlagen': 'Gern! Nenne Ort, Art und ein Wunsch-Zeitfenster.' }[q] || 'Danke für deine Nachricht.';
    this.sup.push({ bot: true, text: reply + ' Das läuft per E-Mail, das Team sieht dann deine Adresse. Standort und Profil hängen wir nie an.' });
    const draft = { subject: q === 'Zone vorschlagen' ? 'Zonenvorschlag' : q, body: q === 'Feedback' || !['Problem melden', 'Zone vorschlagen'].includes(q) ? q === 'Feedback' ? 'Mein Feedback:\n' : q + '\n' : q === 'Problem melden' ? 'Problem:\n(Optional: App-/Android-Version)' : 'Ort:\nArt:\nZeitfenster:' };
    this.sup.push({ draft }); W.L(`✉ ${this.p.name || 'Gast'} im Support-Chat: ${q.slice(0, 30)} → E-Mail-Entwurf`);
  }

  /* ---------- Berechtigungen ---------- */
  permInfo(k) {
    const a12 = W.android <= 12;
    return {
      nearby: { icon: '📡', title: 'Geräte in der Nähe', why: a12 ? 'Damit dein Handy per Bluetooth und Wi-Fi Direct andere Handys in der Zone findet. Auf Android 12 braucht Wi-Fi Direct dafür zusätzlich den Standort (nächster Schritt).' : 'Damit dein Handy per Bluetooth und Wi-Fi Direct andere Handys in der Zone findet und sich mit ihnen verbindet. Android bündelt beides unter „Geräte in der Nähe“.', not: ['Kein Zugriff auf deine Kontakte', 'Chats ohne Internet und ohne Server', 'Keine Weitergabe an Dritte'], dlg: 'WiFilo erlauben, Geräte in der Nähe zu finden und sich mit ihnen zu verbinden?', opts: ['Zulassen', 'Nicht zulassen'] },
      loc: { icon: '📍', title: 'Standort', why: 'Nur damit die App auf deinem Handy erkennt, ob du in einer Zone bist. Der Standort wird nie mit deinem Profil verknüpft und verlässt das Handy nicht.' + (a12 ? ' Auf Android 12 verlangt Wi-Fi Direct ihn außerdem.' : ''), not: ['Nie im Profil, Chat oder Funk', 'Kein Bewegungsprofil', 'Keine Weitergabe'], dlg: 'Auf den Standort dieses Geräts zugreifen?', opts: ['Bei Nutzung der App', 'Nur dieses Mal', 'Nicht zulassen'] },
      notif: { icon: '🔔', title: 'Benachrichtigungen', why: 'Damit du merkst, wenn dir jemand ein Herz oder eine Nachricht schickt. Alle Benachrichtigungen entstehen lokal auf deinem Handy.', not: ['Keine Werbung', 'Keine Push-Dienste von Google', 'Du kannst sie jederzeit ausschalten'], dlg: 'WiFilo erlauben, dir Benachrichtigungen zu senden?', opts: ['Zulassen', 'Nicht zulassen'] },
    }[k];
  }
  permStatus(k) { const v = this.p.perm[k]; return v === 'granted' ? 'Erlaubt' : v === 'denied' ? 'Nicht erlaubt' : v === 'blocked' ? 'Gesperrt (Systemeinstellungen)' : 'Nicht gefragt'; }
  needPerm() { const p = this.p; if (p.perm.nearby === 'ask' || p.perm.loc === 'ask' || p.perm.notif === 'ask') return true; return false; }
  startPerm(from) { this.permSteps = ['nearby', 'loc', 'notif'].filter(k => this.p.perm[k] === 'ask'); this.permI = 0; this.permDlg = null; this.screen = 'perm'; this.built = null; }
  permHtml() {
    const k = this.permSteps[this.permI]; const inf = this.permInfo(k);
    const dlg = this.permDlg ? `<div style="position:absolute;inset:0;background:#000b;display:flex;align-items:center;justify-content:center;padding:28px;z-index:20"><div style="background:#2b2d3a;color:#fff;border-radius:28px;padding:24px;width:100%;font-family:system-ui,sans-serif"><div style="font-size:calc(28px*var(--fs,1));text-align:center">${inf.icon}</div><div style="font-size:calc(17px*var(--fs,1));line-height:calc(23px*var(--fs,1));text-align:center;margin:12px 0 16px">${inf.dlg}</div>${inf.opts.map((o, i) => `<button data-act="pdlg" data-v="${i}" style="width:100%;height:46px;margin-top:8px;border-radius:23px;border:0;background:${i === inf.opts.length - 1 ? '#3d4050' : '#a8c7fa'};color:${i === inf.opts.length - 1 ? '#fff' : '#062e6f'};font-size:calc(15px*var(--fs,1));font-weight:600">${o}</button>`).join('')}<div style="margin-top:12px;font-size:calc(11px*var(--fs,1));text-align:center;color:#9aa">Labor-Nachbau (Android ${W.android <= 12 ? '12' : '13+'}). Echte Dialogtexte je Version prüfen.</div></div></div>` : '';
    return `<div class="scroll" style="display:flex;flex-direction:column"><div class="row" style="justify-content:space-between"><span class="small">Schritt ${this.permI + 1} von ${this.permSteps.length}</span><button class="chip" style="height:34px;padding:0 12px;font-size:calc(13px*var(--fs,1))" data-act="permskip">Später</button></div>
<div style="font-size:calc(54px*var(--fs,1));margin-top:24px">${inf.icon}</div><h1 style="margin-top:12px">${inf.title}</h1>
<h2 class="sec" style="margin-top:20px">Wofür?</h2><p class="t" style="margin:0;font-size:calc(15px*var(--fs,1))">${inf.why}</p>
<h2 class="sec">Was nicht passiert</h2><div class="card">${inf.not.map((n, i) => `${i ? '<div class="sep"></div>' : ''}<div class="row" style="min-height:45px;padding:0 16px;font-size:calc(15px*var(--fs,1))">${I.ok()}<span>${n}</span></div>`).join('')}</div>
<div class="col" style="margin-top:auto;padding-top:20px;gap:10px"><button class="btn" data-act="pnext">Weiter</button><span class="small" style="text-align:center">Danach fragt Android noch einmal. Du entscheidest.</span></div></div>${dlg}`;
  }
  permAnswer(k, i) {
    const p = this.p, inf = this.permInfo(k); const label = inf.opts[i];
    const ok = label !== 'Nicht zulassen';
    if (ok) { p.perm[k] = 'granted'; p.denied[k] = 0; }
    else { p.denied[k]++; p.perm[k] = p.denied[k] >= 2 ? 'blocked' : 'denied'; }
    W.L(`🔐 ${p.name || 'Gast'}: ${inf.title} → ${label}${!ok && p.perm[k] === 'blocked' ? ' (Android fragt nicht mehr)' : ''}`, ok ? 'g' : 'w');
    redraw(p);
  }
  permNext() {
    this.permDlg = null; this.permI++;
    if (this.permI >= this.permSteps.length) { if (this.prevSettings) { this.prevSettings = false; this.screen = 'settings'; this.built = null; return; } return this.afterPerm(); }
    this.built = null;
  }
  /* Was fehlt, um die Zone zu betreten? */
  blocker() {
    const p = this.p;
    if (p.perm.nearby !== 'granted') return 'nearby';
    if (W.android <= 12 && p.perm.loc !== 'granted') return 'loc12';
    return null;
  }
  afterPerm() {
    const b = this.blocker();
    if (b) { this.errKind = b; this.screen = 'err'; this.built = null; return; }
    this.doEnter();
  }
  doEnter() {
    const p = this.p;
    if (p.perm.loc !== 'granted') this.toast('Ohne Standort erkennt die App deine Zone nicht selbst. Du hast sie von Hand gewählt.');
    enterZone(p, this.enterVisible, this.zid); this.screen = 'main'; this.tab = 'radar'; this.built = null;
  }
  errHtml() {
    const k = this.errKind;
    const t = {
      nearby: ['📡', 'Ohne „Geräte in der Nähe“ geht es nicht', 'WiFilo findet andere nur über Bluetooth und Wi-Fi Direct. Ohne diese Erlaubnis kannst du die Zone nicht betreten. Zonenkarte und Support funktionieren weiter.'],
      loc12: ['📍', 'Auf Android 12 braucht Wi-Fi Direct den Standort', 'Das verlangt Android, nicht wir. Der Standort wird nur für die Zonenerkennung genutzt und nie mit deinem Profil verknüpft. Ab Android 13 ist er dafür nicht nötig.'],
    }[k] || ['⚠', 'Etwas fehlt', ''];
    const key = k === 'nearby' ? 'nearby' : 'loc'; const blocked = this.p.perm[key] === 'blocked';
    return `<div class="scroll" style="display:flex;flex-direction:column"><div style="font-size:calc(54px*var(--fs,1))">${t[0]}</div><h1 style="margin-top:12px">${t[1]}</h1><p class="t">${t[2]}</p>
<div class="col" style="margin-top:auto;padding-top:20px;gap:10px">${blocked ? `<button class="btn" data-act="sysset" data-k="${key}">Systemeinstellungen öffnen</button><span class="small" style="text-align:center">Android fragt nicht mehr nach. Erlaube es dort von Hand (im Labor simuliert).</span>` : `<button class="btn" data-act="reask" data-k="${key}">Erneut fragen</button>`}<button class="btn ghost" data-act="errback">Zurück zur Zonenübersicht</button></div></div>`;
  }
  radioBanner() {
    const p = this.p; let h = '';
    const det = id => `<button class="chip" style="height:34px;padding:0 12px;font-size:calc(13px*var(--fs,1))" data-act="webhelp" data-id="${id}">Mehr dazu (braucht Internet)</button>`;
    if (!p.wifi) h += `<div class="card hi pad col" style="margin-top:12px;gap:8px;border-color:#ff8a8a"><span style="font-weight:700">Wi-Fi ist aus</span><span class="sub">Schalte Wi-Fi in den Android-Schnelleinstellungen ein. Ohne Wi-Fi findet dein Handy niemanden und niemand dich.</span>${det('wifi-aus')}</div>`;
    else if (!p.btOn) h += `<div class="card pad col" style="margin-top:12px;gap:8px"><span style="font-weight:700">Bluetooth ist aus</span><span class="sub">Es geht weiter, aber die Suche dauert länger. Mit Bluetooth findet dein Handy Leute schneller.</span>${det('bluetooth-aus')}</div>`;
    return h;
  }
  staleBanner() {
    if (W.zoneAge <= 30) return '';
    return `<div class="card pad col" style="margin-top:12px;gap:8px;border-color:#ffd36e"><span style="font-weight:700">Zonenliste veraltet</span><span class="sub">Zuletzt aktualisiert vor ${W.zoneAge} Tagen. Orte und Zeitfenster stimmen vielleicht nicht mehr. Aktualisieren braucht kurz Internet (GitHub sieht dabei deine IP-Adresse).</span><button class="chip" style="height:36px;padding:0 14px;font-size:calc(14px*var(--fs,1))" data-act="zrefresh">Jetzt aktualisieren</button></div>`;
  }
  seatBlock() {
    const s = seatInfo(this.zid, this.p.id); this.waitShown = !s.ok || s.own || s.waiting > 0;
    const t = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
    const card = (txt, sub, col) => `<div class="card hi pad col" style="gap:6px;${col ? 'border-color:' + col : ''}"><span style="font-weight:700">${txt}</span><span class="sub">${sub}</span></div>`;
    if (s.ok) return `${s.offer != null ? card('Platz für dich frei', `Du hast noch ${t(s.offer)} Min Zeit. Danach ist die nächste Person dran.`, '#6fd0ff') : s.own ? card('Dein Platz ist noch für dich reserviert', 'Weil kurz die Verbindung weg war. Du kannst direkt wieder rein.') : ''}<button class="btn" data-act="enter" data-v="1">Zone betreten</button>`;
    const holdMin = Math.round(W.cfg.holdLost / 6000) / 10, offMin = Math.round(W.cfg.offerMs / 6000) / 10;
    const when = s.wait == null ? 'Sobald jemand die Zone bewusst verlässt, wird der Platz sofort frei.' : `Ein reservierter Platz wird in ${t(s.wait)} Min frei (ca. ${clockAfter(s.wait)} Uhr), falls die Person nicht zurückkommt.`;
    const head = card(`Zone voraussichtlich besetzt (${s.occ} von ${s.max})`, `${when} Wer bewusst geht, gibt den Platz sofort frei. Bei Verbindungsverlust bleibt er höchstens ${holdMin} Min reserviert. Du kannst solange zuschauen.`, '#ffd36e');
    const wl = s.pos ? card(`Du bist Nr. ${s.pos} von ${s.waiting} auf der Warteliste`, `Wird ein Platz frei, bekommst du ein Angebot und ${offMin} Min Zeit. Die Liste hält der Fadenhalter, jedes Handy hat eine Kopie.`) + '<button class="btn ghost" data-act="leavewait">Warteliste verlassen</button>' : '<button class="btn" data-act="joinwait">Auf die Warteliste</button>';
    return `${head}${wl}<button class="btn" disabled style="opacity:.45" aria-disabled="true">Zone betreten (besetzt)</button>`;
  }
  holderCard() {
    const p = this.p, hid = W.holder[p.zone], h = hid && W.P.get(hid);
    if (!p.inZone) return '';
    if (hid === p.id) return `<div class="card hi pad col" style="margin-top:12px;gap:8px"><span style="font-weight:700">🧵 Du hältst gerade die Liste</span><span class="sub">Das kostet kaum Akku. Du kannst jederzeit abgeben, die Übergabe läuft ohne Funkloch.</span><button class="chip" style="height:36px;padding:0 14px;font-size:calc(14px*var(--fs,1))" data-act="handover">Abgeben</button></div>`;
    return `<div class="card pad col" style="margin-top:12px;gap:4px"><span class="sub">${h ? `🧵 Die Liste hält gerade ${esc(h.name)}. Wenn jemand ausfällt, übernimmt die nächste Person ohne Pause.` : '🧵 Niemand hält gerade die Liste. Dein Handy zählt nur, was es selbst sieht.'}</span></div>`;
  }
  /* Beitritt */
  joinHtml() {
    const p = this.p;
    const info = (t, s, first) => `${first ? '' : '<div class="sep"></div>'}<div class="col" style="padding:14px 16px;gap:4px"><span style="font-size:calc(16px*var(--fs,1));line-height:calc(22px*var(--fs,1));font-weight:700">${t}</span><span style="font-size:calc(15px*var(--fs,1));line-height:calc(21px*var(--fs,1));color:#c9cdf2">${s}</span></div>`;
    return `<div class="scroll" style="display:flex;flex-direction:column"><div class="row" style="gap:10px">${I.wifi('#ff8fab', 32)}<span style="font-size:calc(18px*var(--fs,1));font-weight:700">${esc(zoneOf(this.zid).name)}</span></div>
<div class="row" style="margin-top:8px;gap:8px">${this.zoneBadge(zoneOf(this.zid))}<button class="chip" style="height:34px;padding:0 12px;font-size:calc(13px*var(--fs,1))" data-act="go" data-s="zones">Andere Zone</button></div>
${this.staleBanner()}${isOpen(zoneOf(this.zid)) ? '' : `<div class="card hi pad" style="margin-top:12px;font-size:calc(14px*var(--fs,1));line-height:calc(20px*var(--fs,1))">Gerade außerhalb des Zeitfensters (${winText(zoneOf(this.zid))}). Du kannst trotzdem betreten, wahrscheinlich ist aber niemand da – Grüße warten trotzdem.</div>`}
<h1 style="margin-top:20px;font-size:calc(32px*var(--fs,1));line-height:calc(38px*var(--fs,1))">Willkommen in der Zone</h1><p class="t">Hier nutzen Menschen WiFilo. Dein Handy verbindet sich direkt mit anderen, ohne Router. Chats laufen von Handy zu Handy und brauchen kein Internet.</p>
<div class="card row" style="margin-top:20px;padding:14px 16px">${avatar(p.av, 48)}<div class="col" style="flex:1"><span style="font-size:calc(18px*var(--fs,1));font-weight:700">${esc(p.name || 'Ohne Namen')}</span><span class="sub">Alles freiwillig. So sehen dich andere.</span></div><button class="chip" style="height:44px;padding:0 14px" data-act="go" data-s="profile">Ändern</button></div>
<div class="card" style="margin-top:16px">${info('Dein Handy sucht direkt', 'Per Wi-Fi Direct, von Handy zu Handy. Der Chat braucht weder Router noch Internet und läuft über keinen Server.', 1)}${info('Andere sehen nur wenig', 'Avatar und Name, wenn du ihn angibst. Keine Fotos, keine Entfernung, kein Standort.')}${info('Beim Gehen wird gelöscht', 'Chats, Herzen und Radar. Nur dein Minimalprofil bleibt für den nächsten Besuch.')}</div>
<div class="col" style="margin-top:auto;padding-top:20px;gap:10px"><span class="small" style="text-align:center">Du kannst jederzeit gehen. Dann wird alles gelöscht.</span>${this.seatBlock()}<button class="btn ghost" data-act="enter" data-v="0">Nur zuschauen, ohne sichtbar zu sein</button></div></div>`;
  }
  /* Austritt */
  leaveHtml() {
    const p = this.p; const li = t => `<div class="row" style="min-height:45px;padding:0 16px;font-size:calc(16px*var(--fs,1))">${I.x}<span>${t}</span></div>`;
    return `<div class="scroll" style="display:flex;flex-direction:column"><div style="width:48px;height:48px;border-radius:24px;border:2px solid #6fd0ff;display:flex;align-items:center;justify-content:center">${I.ok()}</div>
<h1 style="margin-top:16px;font-size:calc(30px*var(--fs,1));line-height:calc(34px*var(--fs,1))">Du hast die Zone verlassen</h1><p class="t">Alles aus dieser Zone ist gelöscht. Nur dein Minimalprofil bleibt für den nächsten Besuch.</p>
<h2 class="sec">Gelöscht</h2><div class="card">${li('Chats und Herzen')}<div class="sep"></div>${li('Radar-Einträge der Zone')}<div class="sep"></div>${li('Interessen und dein Satz')}</div>
<h2 class="sec">Bleibt auf deinem Handy</h2><div class="card row" style="justify-content:space-between;min-height:60px;padding:0 16px"><div class="row" style="font-size:calc(16px*var(--fs,1))">${I.ok()}<span>Avatar und Name</span></div><button class="chip" style="height:44px;padding:0 14px" data-act="go" data-s="profile">Ändern</button></div>
<div class="card hi row" style="margin-top:16px;padding:16px;align-items:flex-start;gap:14px"><div style="width:96px;height:96px;flex:none;border-radius:8px;background:#fff;display:flex;align-items:center;justify-content:center;color:#11143a;font-size:calc(12px*var(--fs,1));text-align:center;line-height:calc(15px*var(--fs,1));padding:6px">QR-Code<br>(im Labor nur Platzhalter)</div><div class="col" style="gap:6px"><span style="font-size:calc(17px*var(--fs,1));line-height:calc(22px*var(--fs,1));font-weight:700">Danke fürs Dabeisein</span><span style="font-size:calc(14px*var(--fs,1));line-height:calc(20px*var(--fs,1));color:var(--soft)">Teile QR-Code und Adresse, damit die Zone wächst.</span><span style="font-size:calc(15px*var(--fs,1));font-weight:700">wifilo.github.io</span></div></div>
<div class="col" style="margin-top:auto;padding-top:20px;gap:10px"><button class="btn blue" data-act="share">QR-Code und Adresse teilen</button><button class="btn" data-act="done">Fertig</button></div></div>`;
  }
  /* Einstellungen */
  settingsHtml() {
    const p = this.p, s = p.s;
    const tg = (label, sub, get, key, fake) => `<div class="sep"></div><div class="srow" style="cursor:default"><span class="col" style="flex:1"><span>${label}</span>${sub ? `<span class="sub" style="font-weight:400">${sub}</span>` : ''}${fake ? '<span class="dim-note">Labor: nur Optik</span>' : ''}</span><button class="sw ${get ? 'on' : ''}" role="switch" aria-checked="${!!get}" aria-label="${label}" data-act="tog" data-k="${key}"></button></div>`;
    const seg = (label, sub, opts, cur, key) => `<div class="sep"></div><div class="col" style="padding:14px 16px;gap:12px"><div class="col"><span style="font-size:calc(16px*var(--fs,1));font-weight:500">${label}</span><span class="sub">${sub}</span></div><div class="seg">${opts.map(o => `<button class="${cur === o ? 'on' : ''}" data-act="seg" data-k="${key}" data-v="${o}">${o}</button>`).join('')}</div></div>`;
    const nav = (label, val, act) => `<div class="sep"></div><button class="srow" data-act="${act || 'noop'}"><span>${label}</span><span class="row" style="gap:6px"><span style="font-size:calc(15px*var(--fs,1));color:var(--sub);font-weight:400">${val}</span>${I.chev}</span></button>`;
    const sec = (t, body, note) => `<h2 class="sec" style="margin-top:28px">${t}</h2><div class="card">${body.replace('<div class="sep"></div>', '')}</div>${note ? `<p class="small" style="margin:8px 4px 0">${note}</p>` : ''}`;
    return `<div class="scroll" style="padding:28px 20px 40px"><div class="row"><button class="ib" data-act="back" aria-label="Zurück">${I.back}</button><h1>Einstellungen</h1></div>
<div class="card hi col" style="margin-top:20px;padding:16px;gap:10px"><div class="row" style="gap:12px">${I.wifi('#ff8fab', 28)}<span style="font-size:calc(20px*var(--fs,1));font-weight:700">Alles bleibt auf deinem Gerät</span></div>${['Kein Konto, keine Cloud für Profile und Chats', 'Profil, Chats und Herzen nur auf diesem Gerät', 'Verschlüsselt mit dem Schlüssel dieses Geräts', 'Keine Entfernungs- und Standortangaben'].map(t => `<div class="row" style="gap:10px;font-size:calc(15px*var(--fs,1));line-height:calc(22px*var(--fs,1));color:var(--soft)">${I.ok()}<span>${t}</span></div>`).join('')}</div>
${sec('Sichtbarkeit', tg('Für andere sichtbar', 'Menschen in deiner Zone können dein Profil entdecken.', p.visible, 'visible') + tg('Nur in vertrauten Zonen', 'Du bist nur in Zonen sichtbar, die du freigegeben hast.', s.trusted, 'trusted', 1) + seg('Reichweite', 'Wie weit deine Suche von Handy zu Handy reicht.', ['Kurz', 'Mittel', 'Weit'], s.reach, 'reach') + tg('Sichtbarkeit pausieren', '', p.paused, 'paused'))}
${sec('Mein Profil (alles freiwillig)', nav('Profil bearbeiten', esc(p.name || '–'), 'prof') + tg('Details erst nach gegenseitigem Herz', 'Vorher sehen andere nur Avatar und Name.', s.onlyAfterHeart, 'onlyAfterHeart'))}
${sec('Wen ich sehe', tg('Profile ohne Angaben ausblenden', '', s.hideEmpty, 'hideEmpty'))}
${sec('Privatsphäre und Sicherheit', tg('App-Sperre', 'Face ID oder Gerätecode beim Öffnen.', s.lock, 'lock', 1) + tg('Wechselnde Gerätekennung', 'Deine Kennung im Netz ändert sich regelmäßig, damit dich niemand verfolgen kann.', s.rotate, 'rotate') + tg('Screenshots verhindern', 'Blendet Profile und Chats in Aufnahmen aus.', s.shots, 'shots', 1) + nav('Blockierte Personen', p.blockList.length ? `${p.blockList.filter(b => b.kind === 'stark').length} stark · ${p.blockList.filter(b => b.kind === 'grob').length} grob · tippen zum Leeren` : '0', 'unblock') + nav('Kennung erneuern', 'Jetzt', 'renew'))}
<p class="small" style="margin:8px 4px 0">Kennung erneuern = neues Profil im Funk. Wer dich blockiert hatte, erkennt dich dann nur noch an Avatar und Name.</p>
${sec('Benachrichtigungen', tg('Neue Personen in der Zone', 'Nur in vertrauten Zonen.', s.notifNew, 'notifNew', 1) + tg('Herz erhalten', '', s.notifHeart, 'notifHeart') + tg('Neue Nachrichten', '', s.notifMsg, 'notifMsg'), 'Alle Benachrichtigungen entstehen lokal auf deinem Gerät.')}
${sec('Verbindung', tg('Nur Wi-Fi Direct', 'Dein Handy verbindet sich direkt, ohne Router. Chats brauchen kein Internet.', s.wifiOnly, 'wifiOnly', 1) + tg('Bluetooth als Ergänzung', 'Hilft Wi-Fi Direct, Menschen in der Nähe zu finden.', s.bt, 'bt') + tg('Suche im Hintergrund', 'Meldet sich auch bei geschlossener App. Verbraucht mehr Akku.', s.bgSearch, 'bgSearch') + seg('Suchintervall', 'Wie oft die App nach Menschen sucht.', ['Sparsam', 'Normal', 'Schnell'], s.interval, 'interval'))}
<div class="card pad col" style="margin-top:10px;gap:8px"><span style="font-weight:700">Wie viele Menschen passen in eine Zone?</span><span class="sub">Höchstens 12. Das ist ein Wert der App, damit es übersichtlich bleibt. Wie viele Handys Wi-Fi Direct tatsächlich gleichzeitig verbindet, hängt vom Gerät ab. Das messen wir mit der Mess-App. Darum zeigt die App „voraussichtlich besetzt“, nicht „besetzt“: Dein Handy kennt nur die, die es selbst sieht.</span></div>
${sec('Was dein Handy in der Zone mitteilt', `<div class="srow" style="cursor:default;align-items:flex-start"><span class="col" style="gap:6px"><span class="sub" style="font-weight:400">Nur diese drei Angaben, ohne Name, Standort oder Gerätekennung. Sie bestimmen, wer die Liste der Zone hält (Fadenhalter). Sehen können sie nur Handys in derselben Zone, beim Verlassen werden sie gelöscht.</span><span>⏱ Zeit in der Zone: ${p.inZone ? 'seit ' + inZoneMin(p) + ' Min' : '–'}</span><span class="sub" style="font-weight:400">Nur die Dauer, keine Uhrzeit. Warum: Wer am längsten da ist, kennt die Zone am besten.</span><span>🔋 Akku: ${battStufe(p)}</span><span class="sub" style="font-weight:400">Nur drei Stufen (über 50 %, 30 bis 50 %, unter 30 %), keine genaue Zahl. Warum: Mit leerem Akku sollte niemand die Liste halten. Unter 30 % gibst du von selbst ab.</span><span>📡 Erreichbar: ${reachable(p) ? 'ja' : 'nein'}</span><span class="sub" style="font-weight:400">Ja, wenn die App offen ist oder die Hintergrundsuche läuft. Warum: Wer nicht erreichbar ist, kann die Liste nicht halten.</span></span></div>` + tg('Ich möchte die Liste nicht halten', 'Dein Handy bleibt normaler Teilnehmer und bekommt weiter alle Angaben.', s.noHold, 'noHold'))}
<div class="card pad col" style="margin-top:10px;gap:8px"><span style="font-weight:700">Wofür nutzt die App das Internet?</span><span class="sub">Nur für die Zonenliste (kommt von GitHub, GitHub sieht dabei deine IP-Adresse) und für den Support (E-Mail-Entwurf). Zone betreten, Radar und Chat gehen auch ohne Internet. Später kann ein Dienst von Cloudflare (US-Firma, sieht ebenfalls die IP-Adresse) dazukommen, zum Beispiel für Zonenvorschläge. Das sagen wir dir vorher und es bleibt freiwillig.</span></div>
<div class="card pad col" style="margin-top:10px;gap:8px"><span style="font-weight:700">Warum zusätzlich Bluetooth?</span><span class="sub">Wi-Fi Direct trägt je nach Handy nur wenige Verbindungen auf einmal. Darum findet Bluetooth die Menschen in der Nähe (wer ist da?). Wi-Fi Direct wird nur für den Chat gebraucht. So bleibt das Radar auch in einem vollen Café vollständig.</span></div>
${sec('Berechtigungen', ['nearby', 'loc', 'notif'].map(k => `<div class="sep"></div><button class="srow" data-act="permrow" data-k="${k}"><span>${this.permInfo(k).title}</span><span class="row" style="gap:6px"><span style="font-size:calc(15px*var(--fs,1));color:var(--sub);font-weight:400">${this.permStatus(k)}</span>${I.chev}</span></button>`).join(''), 'WiFilo braucht nie deine Kontakte und speichert keinen Standort.')}
${sec('Daten und Speicher', tg('Chats automatisch löschen', 'Nachrichten verschwinden nach 7 Tagen von diesem Gerät.', s.autoDel, 'autoDel', 1) + `<div class="sep"></div><div class="col" style="padding:14px 16px;gap:12px"><span class="sub">Profil, Herzen und Chats werden endgültig von diesem Gerät entfernt.</span><button class="btn red" data-act="wipe">Alle Daten löschen</button></div>`)}
<p class="small" style="margin:20px 4px 0">Version 1.0 · Labor-Simulation</p></div>`;
  }
  /* Profil bearbeiten */
  profileHtml() {
    const p = this.p;
    const lab = t => `<div class="row" style="justify-content:space-between"><span style="font-size:calc(16px*var(--fs,1));font-weight:700">${t}</span><span class="tag">freiwillig</span></div>`;
    const chips = (arr, cur, key, multi) => `<div class="chips">${arr.map(v => `<button class="chip ${multi ? (cur.includes(v) ? 'on' : '') : (cur === v ? 'on' : '')}" data-act="pf" data-k="${key}" data-v="${v}" aria-pressed="${multi ? cur.includes(v) : cur === v}">${v}</button>`).join('')}</div>`;
    const sec = (t, inner) => `<div class="card pad col" style="margin-top:16px;gap:10px">${lab(t)}${inner}</div>`;
    return `<div class="scroll" style="padding:28px 20px 30px"><div class="row"><button class="ib" data-act="back" aria-label="Zurück">${I.back}</button><h1>Dein Profil</h1></div><p class="t">Alles hier ist freiwillig. Du musst nichts Echtes angeben, nicht einmal deinen Namen.</p>
<div class="card hi row" style="margin-top:16px;padding:16px;align-items:flex-start;gap:12px">${I.ok('#6fd0ff')}<span style="font-size:calc(15px*var(--fs,1));line-height:calc(21px*var(--fs,1))">Ein bisschen Fantasie ist erlaubt. Wer sich aber komplett neu erfindet, hat es beim echten Kennenlernen schwer.</span></div>
${sec('Dein Avatar', `<span class="sub">Es gibt keine eigenen Fotos, weil es keine Moderation gibt. Darum wählst du einen Avatar.</span><div style="display:flex;flex-wrap:wrap;gap:14px 15px">${AVS.map((a, i) => `<button data-act="pf" data-k="av" data-v="${i}" aria-label="Avatar ${a.n}" aria-pressed="${p.av === i}" style="width:68px;height:68px;padding:0;border:3px solid ${p.av === i ? '#6fd0ff' : 'transparent'};border-radius:34px;background:transparent;display:flex;align-items:center;justify-content:center">${avatar(i, 62)}</button>`).join('')}</div>`)}
${sec('Name oder Spitzname', `<input class="tx" id="pfName" type="text" maxlength="20" value="${esc(p.name)}" placeholder="Zum Beispiel Mara oder Sonnenblume" aria-label="Name oder Spitzname"><span class="sub">Ein Spitzname reicht völlig.</span>`)}
${sec('Interessen', `<span class="sub">Bis zu drei.</span>${chips(INTERESTS, p.interests, 'interests', 1)}`)}
${sec('Ein Satz über dich', `<span class="sub">Bitte keine persönlichen Infos über dich preisgeben. Bleib so weit möglich inkognito.</span><textarea class="tx" id="pfSent" maxlength="80" aria-label="Ein Satz über dich" placeholder="Ein Satz reicht. Bitte keine persönlichen Infos, bleib möglichst anonym.">${esc(p.sentence)}</textarea><span class="small" id="pfCnt" style="align-self:flex-end">${p.sentence.length} von 80</span>`)}
<div class="col" style="margin-top:16px;gap:10px"><span class="small" style="margin:0 4px;font-size:calc(15px*var(--fs,1));font-weight:700">So sehen dich andere</span><div class="card row" style="padding:14px 16px;gap:14px" id="pfPrev"></div></div>
<div class="col" style="margin-top:24px;gap:10px"><button class="btn" data-act="back">Profil speichern</button><button class="btn ghost" data-act="back">Ohne Angaben weiter</button><span class="small" style="text-align:center">Alles bleibt auf deinem Handy. Du kannst es jederzeit ändern oder löschen.</span></div></div>`;
  }
  profPreview() { const p = this.p, el = this.body.querySelector('#pfPrev'); if (el) el.innerHTML = `${avatar(p.av, 56)}<div class="col"><span style="font-size:calc(18px*var(--fs,1));font-weight:700">${esc(p.name || 'Ohne Namen')}</span><span class="sub">${esc(p.interests.join(', ')) || '<span class=\"dim-note\">Noch keine Interessen gewählt</span>'}</span>${p.sentence ? `<span class="sub" style="margin-top:2px">„${esc(p.sentence)}“</span>` : ''}</div>`; }
  /* Chat */
  chatBuild() {
    const o = this.other(this.chatWith) || { name: '?', age: '', av: 0 };
    return `<div class="row" style="padding:28px 20px 12px;border-bottom:1px solid var(--line2)"><button class="ib" data-act="chatback" aria-label="Zurück">${I.back}</button>${avatar(o.av, 44)}<div class="col" style="flex:1"><span style="font-size:calc(18px*var(--fs,1));line-height:calc(22px*var(--fs,1));font-weight:700">${esc(o.name)}, ${esc(o.age)}</span><span class="sub" id="chSt" style="display:flex;align-items:center;gap:6px"></span></div><button class="chip" style="height:36px;padding:0 12px;font-size:calc(13px*var(--fs,1))" data-act="cblock">Blockieren</button></div>
<div class="msgs" id="chMsgs"></div>
<div class="col" style="padding:12px 20px 20px;background:var(--deep);border-top:1px solid var(--line2);gap:10px" id="chFoot"><div class="row" style="gap:8px" id="chChips"><button class="chip" data-act="quick" data-q="Wie ist dein Tag?">Wie ist dein Tag?</button><button class="chip" data-act="quick" data-q="Kaffee zusammen?">Kaffee zusammen?</button><button class="chip" data-act="gameinvite">🧵 Faden-Spiel</button></div><div class="row" style="gap:8px"><input class="tx" id="msgIn" style="border-radius:22px;height:44px;flex:1;min-width:0" placeholder="Nachricht schreiben" aria-label="Nachricht schreiben" autocomplete="off"><button class="ib" style="background:var(--grad);border:0;color:var(--bg)" data-act="send" aria-label="Senden">${I.up}</button></div><span class="small" style="text-align:center;line-height:calc(16px*var(--fs,1))" id="chNote">Direkt von Handy zu Handy. Der Chat bleibt auf euren Geräten.</span></div>`;
  }
  chatRefresh() {
    const p = this.p, o = this.other(this.chatWith), c = o && p.chats.get(o.id);
    const msgs = this.body.querySelector('#chMsgs'); if (!msgs) return;
    if (!o || !c) { this.screen = 'main'; this.tab = 'chats'; this._draw(); return; }
    c.unread = 0;
    const ended = c.ended, gone = !o.inZone, weak = !linkOK(p, o);
    this.body.querySelector('#chSt').innerHTML = ended || gone ? '<span style="color:#ff8a8a">Hat die Zone verlassen</span>' : weak ? `<span style="color:#ff8a8a">Verbindung schwach / weg</span>` : `${I.wifi('#6fd0ff', 14)}In der Zone`;
    let h = '<span class="small" style="align-self:center;font-size:calc(13px*var(--fs,1))">Heute</span><div class="sysmsg">🛡 Schreib nichts Persönliches: keine Adresse, Telefonnummer oder Arbeitsstelle. Links sind im Chat gesperrt.</div>';
    c.msgs.forEach((m, i) => {
      if (m.sys) { h += `<div class="sysmsg">${m.game ? '🧵 ' : I.heart('#ff8fab', 16, true)}${esc(m.text)}</div>`; return; }
      const st = m.mine ? (m.st === 'failed' ? `<span style="color:#ff8a8a">Nicht zugestellt · <a href="#" data-act="retry" data-i="${i}" style="color:#6fd0ff">Erneut senden</a></span>` : m.st === 'delivered' ? clk(m.t) + ', zugestellt' : clk(m.t) + ', sendet …') : clk(m.t);
      h += `<div class="col" style="align-self:${m.mine ? 'flex-end' : 'flex-start'};align-items:${m.mine ? 'flex-end' : 'flex-start'};gap:4px;max-width:280px"><div class="bub ${m.mine ? 'out' : 'in'}">${esc(m.text)}</div><span class="meta">${st}</span></div>`;
    });
    h += gameChatCard(p, o);
    if (c.typing) h += `<span class="meta" style="align-self:flex-start">${esc(o.name)} schreibt …</span>`;
    if (ended) h += `<div class="sysmsg warn">${esc(o.name)} hat die Zone verlassen. Der Chat wird gelöscht, sobald du zurückgehst.</div>`;
    const near = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 60;
    msgs.innerHTML = h; if (near || true) msgs.scrollTop = msgs.scrollHeight;
    const inp = this.body.querySelector('#msgIn'); const dis = ended || gone;
    if (inp) { inp.disabled = dis; inp.placeholder = dis ? 'Chat beendet' : 'Nachricht schreiben'; }
    const ch = this.body.querySelector('#chChips'); if (ch) ch.style.display = dis ? 'none' : 'flex';
  }

  /* ---------- Eingaben ---------- */
  onInput(e) {
    const p = this.p;
    if (e.target.id === 'gIn') { this.gDraft = e.target.value.slice(0, 80); const c = this.body.querySelector('#gCnt'); if (c) c.textContent = this.gDraft.length + ' von 80'; }
    if (e.target.id === 'prName') this.prop.name = e.target.value;
    if (e.target.id === 'prWin') this.prop.win = e.target.value;
    if (e.target.id === 'pfName') { const v = e.target.value.slice(0, 20); if (/^\s*supp?ort\s*$/i.test(v)) { p.name = ''; e.target.value = ''; this.toast('Der Name „Support“ ist reserviert.', 'warn'); W.L(`🛑 ${p.name || 'Gast'} wollte den Namen „Support“ – gesperrt`, 'w'); } else p.name = v; this.profPreview(); }
    if (e.target.id === 'pfSent') { p.sentence = e.target.value.slice(0, 80); const c = this.body.querySelector('#pfCnt'); if (c) c.textContent = p.sentence.length + ' von 80'; }
  }
  sendCur() { const i = this.body.querySelector('#msgIn'); if (!i || !i.value.trim()) return; if (LINK_RE.test(i.value)) { this.toast('Links sind im Chat gesperrt. Schreib den Text ohne Link.', 'warn'); W.L(`🔗 Nachricht von ${this.p.name} mit Link nicht gesendet (gesperrt)`); return; } const o = this.other(this.chatWith); if (o) sendMsg(this.p, o, i.value); i.value = ''; this._draw(); }
  act(a, d, el) {
    const p = this.p; const o = d.id && this.other(d.id);
    switch (a) {
      case 'gameinvite': gameInvite(p, this.other(this.chatWith)); break;
      case 'gameyes': gameAnswer(p, true); break;
      case 'gameno': gameAnswer(p, false); break;
      case 'gameagain': gameAgain(p); break;
      case 'gameback': gameBack(p); break;
      case 'gamecmd': gameCmd(p, d.d); break;
      case 'joinwait': joinWait(p, this.zid); this.built = null; break;
      case 'leavewait': leaveWait(p, this.zid); this.built = null; break;
      case 'handover': handHolder(p); break;
      case 'tab': this.tab = d.t; this.screen = 'main'; break;
      case 'sel': this.sel = d.id; this.dismissed.delete(d.id); break;
      case 'heart': if (o) { sendHeart(p, o); this.sel = o.id; } break;
      case 'later': this.dismissed.add(d.id); this.sel = null; break;
      case 'block': if (o) { const k = blockPerson(p, o); this.sel = null; this.toast(k === 'stark' ? 'Blockiert. Die Person bleibt auch nach einem Kennungswechsel weg, solange sie ihr Profil behält.' : 'Blockiert (grob): Ich kenne nur Avatar und Name. Ändert die Person eins davon, taucht sie wieder auf. Nach dem ersten Herz oder Chat blockiert es stärker.'); } break;
      case 'cblock': { const t = this.other(this.chatWith); if (t) { const k = blockPerson(p, t); p.chats.delete(t.id); p.sent.delete(t.id); p.got.delete(t.id); p.match.delete(t.id); this.screen = 'main'; this.tab = 'chats'; this.built = null; this.toast(k === 'stark' ? 'Blockiert (stark). Chat gelöscht, die Person merkt nichts.' : 'Blockiert (grob). Chat gelöscht.'); } break; }
      case 'renew': renewIdentity(p, false); this.toast('Neue Kennung. Wen du blockiert hattest, kennt dich ab jetzt nur noch an Avatar und Name – und wer dich blockiert hat, erkennt dich so auch nicht mehr an der Kennung.'); break;
      case 'chat': if (o) { this.chatWith = o.id; this.screen = 'chat'; this.built = null; chatOf(p, o).unread = 0; } break;
      case 'chatback': { const c = p.chats.get(this.chatWith); if (c && c.ended) { p.chats.delete(this.chatWith); W.L(`Chat gelöscht bei ${p.name}`); } this.screen = 'main'; this.tab = 'chats'; this.built = null; break; }
      case 'send': this.sendCur(); return;
      case 'support': this.screen = 'support'; this.built = null; break;
      case 'supback': this.screen = 'main'; this.tab = 'chats'; this.built = null; break;
      case 'sq': this.supSay(d.q); break;
      case 'ssend': { const i = this.body.querySelector('#supIn'); if (i && i.value.trim()) { this.supSay(i.value.trim().slice(0, 200)); i.value = ''; } break; }
      case 'pnext': this.permDlg = true; break;
      case 'pdlg': { const k = this.permSteps[this.permI]; this.permAnswer(k, +d.v); this.permNext(); break; }
      case 'permskip': this.permNext(); break;
      case 'reask': { p.perm[d.k] = 'ask'; this.permSteps = [d.k]; this.permI = 0; this.permDlg = null; this.screen = 'perm'; this.built = null; break; }
      case 'sysset': p.perm[d.k] = 'granted'; p.denied[d.k] = 0; W.L(`⚙ ${p.name}: ${d.k} in den Systemeinstellungen erlaubt`, 'g'); this.toast('Erlaubnis in den Systemeinstellungen erteilt (simuliert).'); this.afterPerm(); break;
      case 'errback': this.screen = 'zones'; this.built = null; break;
      case 'webhelp': if (W.internet) this.toast('Hilfeseite auf GitHub geöffnet: wifilo.github.io/hilfe/' + d.id + ' (simuliert)'); else this.toast('Kein Internet. Der kurze Hilfetext hier reicht meist.', 'warn'); break;
      case 'zrefresh': if (W.internet) { W.zoneAge = 0; W.L('🔄 Zonenliste aktualisiert (GitHub sieht die IP-Adresse)'); this.toast('Zonenliste ist aktuell.'); } else this.toast('Kein Internet – Zonenliste bleibt wie sie ist.', 'warn'); break;
      case 'permrow': { const k = d.k; if (p.perm[k] === 'granted') { p.perm[k] = 'denied'; W.L(`⚙ ${p.name}: ${k} widerrufen`, 'w'); this.toast('In den Systemeinstellungen widerrufen (simuliert).'); } else if (p.perm[k] === 'blocked') { this.toast('Android fragt nicht mehr. Bitte in den Systemeinstellungen erlauben.', 'warn'); p.perm[k] = 'granted'; } else { p.perm[k] = 'ask'; this.permSteps = [k]; this.permI = 0; this.permDlg = null; this.prevSettings = true; this.screen = 'perm'; this.built = null; } break; }
      case 'pickzone': this.zid = d.id; this.zNotice = ''; break;
      case 'usezone':
        if (p.inZone && this.zid === p.zone) { this.screen = 'main'; this.tab = 'radar'; this.built = null; }                 /* gewählte Zone = aktuelle Zone: direkt zum Radar */
        else { if (p.inZone) { leaveZone(p, 'wechselt die Zone'); this.sel = null; this.toast('Zone gewechselt. Alles aus der alten Zone ist gelöscht.'); } this.screen = 'join'; this.built = null; }   /* Wechsel mit einem Tipp */
        break;
      case 'gpost': { const g = postGreet(p, this.gDraft); if (g) { this.gDraft = ''; this.seenGreets.add(g.id); } else this.toast('Dein Gruß ist leer oder du hast hier schon einen.', 'warn'); break; }
      case 'greport': { const g = W.board[p.zone].find(x => x.id === d.id); if (g && reportGreet(p, g)) { this.makeDraft('Gruß melden', `Gruß-Kennung: ${g.id}\nZone: ${zoneOf(g.zone).name}\n(Es wird kein Profil und kein Standort angehängt.)`); this.toast('Meldung vorbereitet: E-Mail-Entwurf an das Support-Profil.'); } break; }
      case 'prkind': this.prop.kind = d.v; { const sA = this.body.querySelector('.scroll'), top = sA.scrollTop; this.built = null; this.body.innerHTML = this.proposeHtml(); this.body.querySelector('.scroll').scrollTop = top; this.built = 'propose'; this.draftRefresh(); } return;
      case 'prdraft': this.makeDraft('Zonenvorschlag', `Ort: ${this.prop.name || '(Name fehlt)'}\nArt: ${this.prop.kind}\nWunsch-Zeitfenster: ${this.prop.win || '(offen)'}`); this.draftRefresh(); return;
      case 'quick': { const i = this.body.querySelector('#msgIn'); if (i) { i.value = d.q; this.sendCur(); } return; }
      case 'retry': { const c = p.chats.get(this.chatWith), m = c && c.msgs[+d.i], t = this.other(this.chatWith); if (m && t) transmit(p, t, m); break; }
      case 'go': this.prev = this.screen; this.screen = d.s; this.built = null; break;
      case 'prof': this.prev = 'settings'; this.screen = 'profile'; this.built = null; break;
      case 'back': if (this.screen === 'propose') { this.screen = 'zones'; this.built = null; break; } if (this.screen === 'zones') { this.screen = p.inZone ? 'main' : 'join'; if (p.inZone) this.tab = 'zone'; this.built = null; break; } this.screen = this.screen === 'profile' && this.prev === 'settings' ? 'settings' : (p.inZone ? (this.screen === 'settings' ? 'main' : (this.prev && this.prev !== 'profile' ? this.prev : (p.inZone ? 'main' : 'join'))) : 'join'); if (this.screen === 'main') this.tab = 'profil'; this.built = null; this.prev = null; break;
      case 'gpsyes': case 'gpsnow': p.gpsAsk = false; p.gpsLast = W.vt; p.gpsDue = W.vt + GPS_EVERY; W.L(`📍 ${p.name}: Standort ${a === 'gpsnow' ? 'neu bestimmt' : 'bestätigt, bleibt unverändert'}`); this.toast(a === 'gpsnow' ? '📍 Standort aktualisiert. GPS ist wieder aus.' : 'Okay, Standort bleibt. GPS ist wieder aus.'); this.render(); break;
      case 'gpsno': p.gpsAsk = false; leaveZone(p, 'Nutzer bestätigt: nicht mehr in der Zone'); this.screen = 'join'; this.built = null; this.render(); break;
      case 'enter': this.enterVisible = d.v === '1'; if (this.enterVisible && !seatInfo(this.zid, p.id).ok) { this.toast('Zone ist gerade besetzt.'); this.render(); break; } if (this.needPerm()) this.startPerm(); else this.afterPerm(); break;
      case 'leave': leaveZone(p, 'selbst'); this.screen = 'leave'; this.sel = null; break;
      case 'done': this.screen = 'join'; break;
      case 'share': { const url = d.id ? 'https://wifilo.github.io/z/' + d.id : 'https://wifilo.github.io'; navigator.clipboard && navigator.clipboard.writeText(url).catch(() => {}); this.toast('Link kopiert: ' + url.replace('https://', '')); break; }
      case 'wipe': leaveZone(p, 'Daten gelöscht'); Object.assign(p, { name: '', av: 0, age: '25–34', gender: '', seeks: 'Alle', intent: 'Kennenlernen', interests: [], sentence: '', s: DEFAULT_S(), paused: false, visible: true }); p.blockList = []; this.screen = 'join'; W.L(`${p.name || 'Gast'}: alle Daten gelöscht`); break;
      case 'unblock': p.blockList = []; W.L(`${p.name}: Blockierliste geleert`); break;
      case 'tog': { const k = d.k; if (k === 'visible' || k === 'paused') p[k] = !p[k]; else p.s[k] = !p.s[k]; W.L(`${p.name || 'Gast'}: ${k} → ${k === 'visible' || k === 'paused' ? p[k] : p.s[k]}`); break; }
      case 'seg': p.s[d.k] = d.v; W.L(`${p.name || 'Gast'}: ${d.k} → ${d.v}`); break;
      case 'pf': {
        const k = d.k, v = d.v;
        if (k === 'av') p.av = +v; else if (k === 'interests') { const i = p.interests.indexOf(v); if (i >= 0) p.interests.splice(i, 1); else if (p.interests.length < 3) p.interests.push(v); }
        else if (k === 'gender' || k === 'seeks') { p[k] = p[k] === v ? '' : v; if (k === 'seeks' && !p.seeks) p.seeks = 'Alle'; if (k === 'seeks') p.s.seeks = p.seeks; }
        else p[k] = v;
        const sA = this.body.querySelector('.scroll'), top = sA.scrollTop; this.body.innerHTML = this.profileHtml(); this.body.querySelector('.scroll').scrollTop = top; this.profPreview(); return;
      }
      default: break;
    }
    this._draw();
  }
  /* Für die Hülle: Android-Zurück-Taste. true = selbst behandelt (ein Schritt zurück in der App),
     false = nichts mehr zu tun, die Hülle darf ihr normales Zurück machen (App verlassen/minimieren). */
  goBack() {
    if (this.permDlg) { this.permDlg = null; this.built = null; this._draw(); return true; }
    switch (this.screen) {
      case 'chat': this.act('chatback', {}); return true;
      case 'support': this.act('supback', {}); return true;
      case 'err': this.act('errback', {}); return true;
      case 'propose': case 'zones': case 'profile': case 'settings': this.act('back', {}); return true;
      case 'leave': this.screen = 'join'; this.built = null; this._draw(); return true;
      case 'main':
        if (this.sel) { this.sel = null; this.built = null; this._draw(); return true; }
        if (this.tab !== 'radar') { this.tab = 'radar'; this.built = null; this._draw(); return true; }
        return false;
      default: return false;
    }
  }
}
/* Globaler Haken für die Hülle (Android-Zurück-Taste, siehe MainActivity.kt onBackPressed).
   Im Echt-Modus gibt es genau ein eigenes Handy (W.phones[0]); ohne Labor-Seite läuft das nie. */
window.laborBack = function () { const ph = W.phones && W.phones[0]; return !!(ph && ph.goBack()); };
