/* TNT Games — platforma: qeydiyyat, profil, dostluq, dəvətlər, reytinq və səviyyələr (Firebase) */
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const G = TNT.GAMES, G0 = JSON.parse(JSON.stringify(TNT.GAMES)), ALL = Object.keys(G);
let ORDER = ALL.slice().sort((a, b) => G[b].added - G[a].added), IDS = ORDER.slice();
const START = 1000, K = 32, BOT_ELO = [900, 1200, 1500];

firebase.initializeApp(window.TNT_FIREBASE);
const auth = firebase.auth(), db = firebase.firestore();
const FV = firebase.firestore.FieldValue;
const pairId = (a, b) => a < b ? a + '_' + b : b + '_' + a;

/* ---------- state ---------- */
let me = null;            // firebase user
let prof = null;          // users/{uid} document data
let friends = [];         // friends docs (accepted + pending)
let invites = [];         // incoming invites
let people = {};          // uid -> user doc cache
let room = null;          // { game, suffix } — the room open in the player
let inviteQueue = null;   // friend uid to invite once a room is created
let afterLogin = null;    // route to open after sign-in
let unsubs = [];
let registering = false; // profil sənədi yazılana qədər auth hadisəsini gözlət
let isAdmin = false;      // admins/{uid} sənədi varsa
let netWarned = false;
let sess = null;          // açıq oyun seansı (vaxt hesablanması)

/* ---------- sayt məzmunu (admin paneldən dəyişir: config/site) ---------- */
const TEXT_DEF = {
  brand: 'TNT', brandSub: 'GAMES', title: 'TNT Games',
  heroTitle: 'Dostlarınızla oynayın, reytinqinizi yüksəldin!',
  heroText: 'Şahmat, nərd, okey, domino, bilyard, kart və tapmaca oyunları bir yerdə. Heç nə yükləmədən brauzerdə oynayın, hər oyunda səviyyənizi artırın, dostlarınızla yarışın.',
  heroBtn: 'Pulsuz qeydiyyat', playBtn: 'Oyna', search: 'Oyun axtar…',
  navHome: 'Ana səhifə', navGames: 'Oyunlar', navRating: 'Reytinq', navFriends: 'Dostlar',
  allGames: 'Bütün oyunlar', footer: 'TNT Games · Dostlarınızla brauzerdə oynayın · Qeydiyyat pulsuzdur'
};
const SECT_DEF = [
  { id: 'hero', title: 'Giriş banneri (qonaqlar üçün)', on: true },
  { id: 'cats', title: 'Oyun kateqoriyaları', on: true },
  { id: 'replay', title: 'Son oynanılanlar', on: true },
  { id: 'news', title: 'Yeniliklər', on: true },
  { id: 'top', title: 'Ən yaxşı oyunçular', on: true }
];
/* Admin paneldə saxlanmış, amma dəyişdirilməmiş köhnə standart mətnlər: yeni standartı örtməsin */
const OLD_TEXT = new Set(['Dostlarla oyna, reytinqini qaldır!', 'TNT Games · Dostlarla brauzerdə oyunlar · Qeydiyyat pulsuzdur',
  'Şahmat, nərd, okey, domino, şaşki, bilyard və kart — brauzerdə, yükləmədən. Hər oyunda ayrıca səviyyə, ümumi reytinq və dostlarla onlayn oyunlar.',
  'Şahmat, nərd, okey, domino, şaşki, bilyard, snuker, kart, poker, loto, ludo, qutunu bağla, dördlük, üçbucaq zənciri, rəqəm yolu, sudoku, zər, X/0 və solitaire — brauzerdə, yükləmədən. Hər oyunda ayrıca səviyyə, ümumi reytinq və dostlarla onlayn oyunlar.',
  ...(TNT.OLD_DESC || [])]);
let TXT = Object.assign({}, TEXT_DEF), SECTS = SECT_DEF.map(x => Object.assign({}, x));
const GAME_KEYS = ['name', 'desc', 'cx', 'min', 'pl', 'hidden', 'badge', 'img'];
function applyConfig(c) {
  c = c || {};
  ALL.forEach(id => { GAME_KEYS.forEach(k => delete G[id][k]); Object.assign(G[id], G0[id], { hidden: false, badge: '', img: '' }); });
  (c.games || []).forEach(x => { if (!G[x.id]) return; GAME_KEYS.forEach(k => { if (x[k] === undefined || x[k] === null) return; if ((k === 'name' || k === 'desc') && (!String(x[k]).trim() || OLD_TEXT.has(x[k]))) return; G[x.id][k] = x[k]; }); });
  const ord = (c.games || []).map(x => x.id).filter(id => G[id]);
  // admin sırası; sonradan əlavə olunmuş (sırada olmayan) yeni oyunlar ən önə düşür
  ORDER = [...ALL.filter(id => !ord.includes(id)).sort((a, b) => G[b].added - G[a].added), ...ord];
  IDS = ORDER.filter(id => !G[id].hidden);
  TXT = Object.assign({}, TEXT_DEF);
  Object.keys(c.text || {}).forEach(k => { if (k in TEXT_DEF && String(c.text[k]).trim() && !OLD_TEXT.has(c.text[k])) TXT[k] = c.text[k]; });
  const cs = (c.sections || []).filter(x => SECT_DEF.some(d => d.id === x.id)).map(x => Object.assign({}, x));
  // Kateqoriyalar bölməsindən əvvəl saxlanmış sıra köhnədir: yeni standart ardıcıllıq keçir, başlıq və görünmə seçimi qalır
  if (!cs.some(x => x.id === 'cats')) { const at = x => SECT_DEF.findIndex(d => d.id === x.id); cs.forEach(x => { if (x.id === 'replay' && x.title === 'Yenidən oyna') x.title = ''; }); if (cs.length) cs.push(Object.assign({}, SECT_DEF.find(d => d.id === 'cats'))); cs.sort((a, b) => at(a) - at(b)); }
  SECTS = [...cs.map(x => Object.assign({}, SECT_DEF.find(d => d.id === x.id), x)), ...SECT_DEF.filter(d => !cs.some(x => x.id === d.id)).map(x => Object.assign({}, x))];
  SECTS.forEach(x => { if (!String(x.title || '').trim()) x.title = SECT_DEF.find(d => d.id === x.id).title; });
  const set = (sel, v) => { const e = $(sel); if (e) e.textContent = v; };
  set('.logo b', TXT.brand); set('.logo small', TXT.brandSub); set('footer', TXT.footer);
  document.title = TXT.title; $('#q').placeholder = TXT.search;
  [['home', 'navHome'], ['oyunlar', 'navGames'], ['reytinq', 'navRating'], ['dostlar', 'navFriends']].forEach(([r, k]) => { set(`nav a[data-r="${r}"]`, TXT[k]); set(`.tabbar a[data-r="${r}"] span`, TXT[k]); });
  const pb = $('nav > a.btn'); if (pb && pb.firstChild) pb.firstChild.textContent = TXT.playBtn + ' ';
}
const sect = id => SECTS.find(x => x.id === id) || {};
let cfgReady = new Promise(res => {
  const t = setTimeout(res, 4000);
  db.doc('config/site').onSnapshot(d => {
    applyConfig(d.exists ? d.data() : {}); clearTimeout(t); res();
    const r = location.hash.replace(/^#\/?/, '').split('/')[0];
    if (!$('#boot').hidden || $('#player') || r === 'admin') return;
    route();
  }, e => { console.warn(e); clearTimeout(t); res(); });
});

/* ---------- helpers ---------- */
const stat = (u, g) => { const s = (u && u.games && u.games[g]) || {}; return { xp: s.xp || 0, played: s.played || 0, wins: s.wins || 0, losses: s.losses || 0, draws: s.draws || 0, rating: s.rating || START }; };
function totals(u) {
  const t = { xp: 0, played: 0, wins: 0, losses: 0, draws: 0, rating: 0, rated: 0 };
  ALL.forEach(g => { const s = stat(u, g); t.xp += s.xp; t.played += s.played; t.wins += s.wins; t.losses += s.losses; t.draws += s.draws; if (s.played) { t.rating += s.rating; t.rated++; } });
  t.rating = t.rated ? Math.round(t.rating / t.rated) : START; t.level = TNT.levelOf(t.xp / 2); return t;
}
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const fullName = u => [u.first, u.last].filter(Boolean).join(' ');
const COLORS = ['#7c4dff', '#e040fb', '#00bfa5', '#ff6d00', '#2979ff', '#f50057', '#00c853', '#ffab00'];
const colorOf = s => COLORS[[...(s || 'x')].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
function avatar(u, cls = '') {
  if (!u) return `<span class="av ${cls}"></span>`;
  const on = u.lastSeen && Date.now() - (u.lastSeen.toMillis ? u.lastSeen.toMillis() : u.lastSeen) < 150000;
  return u.avatar ? `<span class="av ${cls}${on ? ' on' : ''}"><img src="${esc(u.avatar)}" alt=""></span>`
    : `<span class="av ${cls}${on ? ' on' : ''}" style="background:${colorOf(u.nick)}">${esc((u.first || u.nick || '?')[0].toUpperCase())}</span>`;
}
const isOnline = u => u && u.lastSeen && Date.now() - u.lastSeen.toMillis() < 150000;
function toast(t, sub, actions) {
  const el = document.createElement('div'); el.className = 'toast';
  el.innerHTML = `<b>${esc(t)}</b>${sub ? `<span class="muted">${esc(sub)}</span>` : ''}${actions ? `<div class="tacts">${actions}</div>` : ''}`;
  $('#toasts').appendChild(el); setTimeout(() => el.remove(), actions ? 20000 : 5500); return el;
}
async function user(uid) {
  if (people[uid]) return people[uid];
  const d = await db.doc('users/' + uid).get(); people[uid] = d.exists ? Object.assign({ uid }, d.data()) : null; return people[uid];
}
const errText = e => ({
  'auth/email-already-in-use': 'Bu e-poçt ilə artıq hesab var.',
  'auth/invalid-email': 'E-poçt ünvanı düzgün deyil.',
  'auth/weak-password': 'Şifrə ən azı 6 simvoldan ibarət olmalıdır.',
  'auth/invalid-credential': 'E-poçt və ya şifrə yanlışdır.',
  'auth/wrong-password': 'Şifrə yanlışdır.',
  'auth/user-not-found': 'Bu e-poçt ilə hesab tapılmadı.',
  'auth/too-many-requests': 'Həddən çox cəhd edildi. Bir az sonra yenidən yoxlayın.',
  'auth/requires-recent-login': 'Təhlükəsizlik üçün yenidən daxil olun.',
  'auth/network-request-failed': 'İnternet bağlantısı yoxdur.',
  'permission-denied': 'İcazə yoxdur.'
}[e && e.code] || (e && e.message) || String(e));

/* ---------- cover art ---------- */
let uid0 = 0;
function cover(id) {
  if (G[id] && G[id].img) return `<img class="cimg" src="${esc(G[id].img)}" alt="">`;
  if (id === 'oilrot') return '<img class="cimg" src="oilrot/cover.jpg?v=1" alt="">';   // OILROT: oyunun öz kadrı (neft mədəni, gecə, alov)
  const u = 'c' + (uid0++), W = 400, H = 275;
  if (id === 'sahmat') {
    let sq = ''; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) sq += `<rect x="${c * 50}" y="${r * 34.4}" width="50" height="34.4"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a2a6e"/><stop offset="1" stop-color="#12102a"/></linearGradient><radialGradient id="${u}g"><stop offset="0" stop-color="#ffd76a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#${u})"/><g fill="#fff" opacity=".07">${sq}</g><circle cx="250" cy="110" r="140" fill="url(#${u}g)"/>
      <text x="245" y="200" font-size="210" text-anchor="middle" fill="#f6e7c1" stroke="#6b4c12" stroke-width="3" font-family="Segoe UI Symbol,DejaVu Sans,serif">♞</text>
      <text x="95" y="215" font-size="120" text-anchor="middle" fill="#1b1533" stroke="#c9b5f2" stroke-width="2" font-family="Segoe UI Symbol,DejaVu Sans,serif">♛</text></svg>`;
  }
  if (id === 'sashki') {
    let sq = ''; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) sq += `<rect x="${c * 50}" y="${r * 34.4}" width="50" height="34.4"/>`;
    const pc = (x, y, f, s) => `<g transform="translate(${x} ${y})"><ellipse rx="34" ry="14" cy="9" fill="#0005"/><ellipse rx="34" ry="14" fill="${s}"/><ellipse rx="34" ry="14" cy="-7" fill="${f}"/><ellipse rx="22" ry="8" cy="-7" fill="none" stroke="${s}" stroke-width="2.5"/></g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#f0c98a"/><g fill="#8a2c1c">${sq}</g><rect width="${W}" height="${H}" fill="#ff5a3c" opacity=".15"/>
      ${pc(90, 90, '#fdf3e0', '#c9a77a')}${pc(190, 130, '#262626', '#000')}${pc(300, 80, '#fdf3e0', '#c9a77a')}${pc(140, 200, '#262626', '#000')}${pc(270, 205, '#fdf3e0', '#c9a77a')}${pc(330, 165, '#262626', '#000')}</svg>`;
  }
  if (id === 'domino') {
    const pip = (n, cx, cy) => { const P = { 1: [[0, 0]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n]; return P.map(([a, b]) => `<circle cx="${cx + a * 11}" cy="${cy + b * 11}" r="4.6"/>`).join(''); };
    const tile = (x, y, rot, a, b) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-26" y="-50" width="52" height="100" rx="9" fill="#0006" transform="translate(4 6)"/><rect x="-26" y="-50" width="52" height="100" rx="9" fill="#fffdf6" stroke="#d6cfbd" stroke-width="2"/><line x1="-18" x2="18" y1="0" y2="0" stroke="#bbb" stroke-width="2"/><g fill="#1d1d2b">${pip(a, 0, -25)}${pip(b, 0, 25)}</g></g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${u}" cx=".5" cy=".4"><stop offset="0" stop-color="#1fa37a"/><stop offset="1" stop-color="#0a4a3a"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      ${tile(95, 140, -18, 6, 5)}${tile(170, 120, 8, 5, 5)}${tile(250, 150, -6, 3, 6)}${tile(320, 115, 20, 4, 1)}</svg>`;
  }
  if (id === 'bilyard') {
    const cols = ['#f5c518', '#1d4ed8', '#dc2626', '#6d28d9', '#f97316', '#15803d', '#7f1d1d', '#111'];
    const ball = (x, y, c, n) => `<g transform="translate(${x} ${y})"><circle r="19" cy="4" fill="#0005"/><circle r="19" fill="${c}"/><circle r="8" fill="#fff"/><text y="4" font-size="10" text-anchor="middle" font-weight="900" fill="#111" font-family="Arial">${n}</text><circle r="6" cx="-7" cy="-8" fill="#fff" opacity=".45"/></g>`;
    let b = '', k = 0; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) { b += ball(230 + r * 33, 137 + (i - r / 2) * 39, cols[k % 8], k === 4 ? 8 : k + 1); k++; }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${u}" cx=".45" cy=".5"><stop offset="0" stop-color="#2bb36a"/><stop offset="1" stop-color="#0b5a33"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#4a2513"/><rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="10" fill="url(#${u})"/>
      ${[[14, 14], [200, 10], [386, 14], [14, 261], [200, 265], [386, 261]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#111"/>`).join('')}
      <line x1="20" y1="200" x2="110" y2="150" stroke="#e9c48a" stroke-width="7" stroke-linecap="round"/><line x1="20" y1="200" x2="40" y2="189" stroke="#1d1d1d" stroke-width="7" stroke-linecap="round"/>
      <g transform="translate(130 140)"><circle r="19" cy="4" fill="#0005"/><circle r="19" fill="#fff"/><circle r="6" cx="-7" cy="-8" fill="#fff" opacity=".7"/></g>${b}</svg>`;
  }
  if (id === 'rus' || id === 'snuker') {
    const sn = id === 'snuker';
    const ball = (x, y, c, n) => `<g transform="translate(${x} ${y})"><circle r="17" cy="4" fill="#0005"/><circle r="17" fill="${c}"/>${n ? `<text y="5" font-size="13" text-anchor="middle" font-weight="900" fill="${n % 2 ? '#a3241b' : '#1b1b1b'}" font-family="Arial">${n}</text>` : ''}<circle r="5" cx="-6" cy="-7" fill="#fff" opacity=".55"/></g>`;
    let b = '', k = 0; for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) { k++; b += ball(236 + r * 30, 140 + (i - r / 2) * 35, sn ? '#c8141c' : '#f4efdf', sn ? 0 : k); }
    if (sn) [['#f2c80f', 70, 92], ['#6b3d1c', 70, 140], ['#11874a', 70, 188], ['#1f4fd0', 168, 140], ['#f07aa6', 212, 140], ['#111', 380, 140]].forEach(([c, x, y]) => { b += ball(x, y, c, 0); });
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${u}" cx=".45" cy=".5"><stop offset="0" stop-color="${sn ? '#239a55' : '#2bb36a'}"/><stop offset="1" stop-color="${sn ? '#08451f' : '#0b5a33'}"/></radialGradient></defs><rect width="${W}" height="${H}" fill="${sn ? '#3a1c0c' : '#5a2e14'}"/><rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="10" fill="url(#${u})"/>
      ${[[14, 14], [200, 10], [386, 14], [14, 261], [200, 265], [386, 261]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${sn ? 11 : 9}" fill="#111"/>`).join('')}
      ${sn ? '<line x1="70" y1="20" x2="70" y2="260" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><path d="M70 92 A48 48 0 0 0 70 188" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>' : ''}
      <line x1="20" y1="230" x2="110" y2="${sn ? 150 : 170}" stroke="#e9c48a" stroke-width="7" stroke-linecap="round"/><line x1="20" y1="230" x2="40" y2="${sn ? 212 : 216}" stroke="#1d1d1d" stroke-width="7" stroke-linecap="round"/>
      <g transform="translate(${sn ? 120 : 130} ${sn ? 132 : 155})"><circle r="17" cy="4" fill="#0005"/><circle r="17" fill="${sn ? '#f6f3ea' : '#f0c23a'}"/><circle r="5" cx="-6" cy="-7" fill="#fff" opacity=".7"/></g>${b}</svg>`;
  }
  if (id === 'okey') {
    const KC = ['#d18e00', '#1565c0', '#1f1f1f', '#c62828'];
    const tile = (x, y, r, c, n, wild) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-27" y="-38" width="54" height="76" rx="8" fill="#0007" transform="translate(3 5)"/><rect x="-27" y="-38" width="54" height="76" rx="8" fill="${wild ? '#f7e4a6' : '#fdf8ea'}"/><rect x="-27" y="30" width="54" height="8" rx="4" fill="#d8c9a2"/>
      <text y="6" font-size="${c < 0 ? 40 : 36}" text-anchor="middle" font-weight="800" fill="${c < 0 ? '#17694a' : KC[c]}" font-family="Arial Rounded MT Bold,Arial,sans-serif">${c < 0 ? '★' : n}</text>${c < 0 ? '' : `<circle cy="20" r="5" fill="${KC[c]}"/>`}${wild ? '<text y="33" font-size="8" text-anchor="middle" font-weight="800" fill="#7a5600" font-family="Arial">OKEY</text>' : ''}</g>`;
    let rack = ''; [[0, 4], [0, 5], [0, 6], [1, 9], [3, 9], [2, 9]].forEach(([c, n], i) => { rack += tile(78 + i * 50 + (i > 2 ? 14 : 0), 214, 0, c, n); });
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${u}" cx=".5" cy=".35"><stop offset="0" stop-color="#1f8a5c"/><stop offset="1" stop-color="#0a3a26"/></radialGradient><linearGradient id="${u}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8692f"/><stop offset="1" stop-color="#5e3511"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <g opacity=".9">${tile(150, 92, -10, 3, 12)}${tile(212, 84, 4, 3, 13, true)}${tile(274, 96, 14, -1, 0)}</g>
      <rect x="40" y="246" width="320" height="22" rx="6" fill="url(#${u}w)"/>${rack}</svg>`;
  }
  if (id === 'solitaire') {
    const pc = (x, y, r, rk, su, red, up = true) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-34" y="-48" width="68" height="96" rx="7" fill="#0006" transform="translate(3 5)"/>${up ? `<rect x="-34" y="-48" width="68" height="96" rx="7" fill="#fffdf6" stroke="#0003" stroke-width="1.5"/><text x="-27" y="-28" font-size="17" font-weight="800" fill="${red ? '#cc2233' : '#1c1c24'}" font-family="Arial">${rk}</text><text y="18" font-size="40" text-anchor="middle" fill="${red ? '#cc2233' : '#1c1c24'}" font-family="Segoe UI Symbol,DejaVu Sans,serif">${su}</text>` : `<rect x="-34" y="-48" width="68" height="96" rx="7" fill="#b3262e" stroke="#fbf6ea" stroke-width="4"/><text y="6" font-size="15" text-anchor="middle" font-weight="800" fill="#fbf6ea" font-family="Arial">TNT</text>`}</g>`;
    let col = ''; [['K', '♠', 0], ['Q', '♥', 1], ['J', '♣', 0], ['10', '♦', 1]].forEach(([rk, su, red], i) => { col += pc(230, 118 + i * 30, 0, rk, su, red); });
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${u}" cx=".5" cy=".35"><stop offset="0" stop-color="#22875a"/><stop offset="1" stop-color="#083a25"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      ${pc(70, 80, 0, '', '', 0, false)}${pc(150, 80, 0, '7', '♣', 0)}${pc(150, 196, 0, '', '', 0, false)}${pc(150, 206, 0, '', '', 0, false)}${col}
      ${pc(330, 80, 0, 'A', '♥', 1)}${pc(330, 196, -6, 'A', '♠', 0)}</svg>`;
  }
  if (id === 'poker') {
    const S = { s: '♠', h: '♥', d: '♦', c: '♣' }, pc = (x, y, r, k, su, z) => { const f = su === 'h' || su === 'd' ? '#c4202f' : '#1d1a20'; return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${z})"><rect x="-30" y="-42" width="60" height="84" rx="6" fill="#0007" transform="translate(3 5)"/><rect x="-30" y="-42" width="60" height="84" rx="6" fill="#fffaf0"/><text x="-24" y="-16" font-size="26" font-weight="800" fill="${f}" font-family="Arial">${k}</text><text x="8" y="32" font-size="42" text-anchor="middle" fill="${f}" font-family="Segoe UI Symbol,DejaVu Sans,serif">${S[su]}</text></g>`; };
    const chip = (x, y, c) => `<g transform="translate(${x} ${y})"><ellipse cy="5" rx="21" ry="13" fill="#0008"/><ellipse rx="21" ry="13" fill="${c}"/><ellipse rx="17" ry="10" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="8 7"/></g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${u}" cx=".5" cy=".4"><stop offset="0" stop-color="#a3303c"/><stop offset="1" stop-color="#56111d"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#1e0d11"/><ellipse cx="200" cy="130" rx="214" ry="128" fill="#3a2216"/><ellipse cx="200" cy="128" rx="198" ry="113" fill="url(#${u})"/>
      ${pc(96, 88, 0, '10', 's', .8)}${pc(148, 88, 0, 'J', 's', .8)}${pc(200, 88, 0, 'Q', 's', .8)}${pc(252, 88, 0, '4', 'd', .8)}${pc(304, 88, 0, '7', 'h', .8)}
      ${[0, 1, 2, 3].map(i => chip(86, 192 - i * 8, '#d9912b')).join('')}${[0, 1].map(i => chip(126, 208 - i * 8, '#24405c')).join('')}${[0, 1, 2].map(i => chip(308, 200 - i * 8, '#24405c')).join('')}
      ${pc(180, 200, -9, 'A', 's', 1.2)}${pc(226, 202, 8, 'K', 's', 1.2)}</svg>`;
  }
  if (id === 'xo') {
    const X = (x, y) => `<path d="M${x - 24} ${y - 25}Q${x} ${y - 2} ${x + 25} ${y + 26}M${x + 24} ${y - 26}Q${x + 2} ${y - 3} ${x - 25} ${y + 24}" stroke="#1f55c4"/>`, O = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="25" ry="27" transform="rotate(-12 ${x} ${y})" stroke="#c92f3d"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><pattern id="${u}" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#c9d9e6" stroke-width="1.5"/></pattern></defs><rect width="${W}" height="${H}" fill="#f7f5ec"/><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <g fill="none" stroke-width="10" stroke-linecap="round"><path d="M160 14V226M240 14V226M94 80H306M94 160H306" stroke="#22304a" stroke-width="5"/>${X(120, 42)}${O(200, 42)}${X(280, 42)}${O(120, 120)}${X(200, 120)}${X(120, 198)}${O(280, 198)}<path d="M88 230L312 10" stroke="#22304a" stroke-width="7"/></g></svg>`;
  }
  if (id === 'loto') {
    const keg = (x, y, n, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="25" cy="5" fill="#0006"/><circle r="25" fill="#dba869"/><circle r="20" fill="#f0cb92" stroke="#a86f33" stroke-width="2.5"/><text y="8" font-size="22" text-anchor="middle" font-weight="900" fill="#3b1c06" font-family="Rockwell,Georgia,serif">${n}</text></g>`;
    const nums = [[0, 14, 0, 37, 0, 52, 68, 0, 90], [5, 0, 23, 0, 41, 0, 0, 77, 81], [0, 19, 28, 0, 46, 0, 63, 79, 0]], on = [14, 52, 90, 23, 77, 28, 46];
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><pattern id="${u}" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#8a1c2d"/><path d="M30 4L56 30 30 56 4 30z" fill="none" stroke="#a93343" stroke-width="3"/><path d="M30 22l8 8-8 8-8-8z" fill="#c2454f"/></pattern></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <circle cx="200" cy="72" r="88" fill="#14233f" stroke="#e0a436" stroke-width="8"/>${[[150, 104, 7], [198, 122, 33], [247, 106, 61], [172, 60, 22], [224, 62, 85], [198, 18, 11]].map(a => keg(...a)).join('')}
      <g transform="translate(47 168) rotate(-3)"><rect x="-8" y="-8" width="322" height="106" rx="8" fill="#f6ead2"/>${nums.map((r, y) => r.map((n, x) => `<rect x="${x * 34}" y="${y * 30}" width="33" height="29" fill="${n ? '#fffaf0' : '#8cbcbb'}"/>${!n ? '' : on.includes(n) ? keg(x * 34 + 16.5, y * 30 + 14, n, .56) : `<text x="${x * 34 + 16.5}" y="${y * 30 + 21}" font-size="19" text-anchor="middle" font-weight="900" fill="#21180f" font-family="Rockwell,Georgia,serif">${n}</text>`}`).join('')).join('')}</g></svg>`;
  }
  if (id === 'ludo') {
    const C = ['#e5463c', '#2fa85f', '#f5b921', '#2f86dd'], D = ['#9c1f1a', '#17683a', '#a87400', '#17518f'];
    const pawn = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="33" rx="38" ry="11" fill="#0005"/><path d="M-31 26Q-31 10-13 4-5-16-12-32H12Q5-16 13 4 31 10 31 26 31 40 0 40T-31 26z" fill="${C[k]}" stroke="${D[k]}" stroke-width="4"/><circle cy="-44" r="23" fill="${C[k]}" stroke="${D[k]}" stroke-width="4"/><circle cx="-8" cy="-52" r="7" fill="#fff" opacity=".75"/></g>`;
    const sq = (x, y, f = '#fff8e8') => `<rect x="${x * 24 + 1}" y="${y * 24 + 1}" width="22" height="22" rx="4" fill="${f}"/>`;
    let b = '<rect x="-8" y="-8" width="376" height="376" rx="16" fill="#5d3418"/><rect width="360" height="360" rx="8" fill="#cdb98f"/>';
    [[0, 9, 0], [0, 0, 1], [9, 0, 2], [9, 9, 3]].forEach(a => { b += `<rect x="${a[0] * 24 + 1}" y="${a[1] * 24 + 1}" width="142" height="142" rx="12" fill="${C[a[2]]}"/><rect x="${a[0] * 24 + 22}" y="${a[1] * 24 + 22}" width="100" height="100" rx="20" fill="#fff8e8"/>`; });
    for (let i = 0; i < 15; i++) for (let j = 6; j < 9; j++) if (i < 6 || i > 8) { const m = j === 7 && i > 0 && i < 14; b += sq(i, j, m ? C[i < 6 ? 1 : 3] : undefined) + sq(j, i, m ? C[i < 6 ? 2 : 0] : undefined); }
    b += [['144 216L216 216', 0], ['144 144L144 216', 1], ['144 144L216 144', 2], ['216 144L216 216', 3]].map(a => `<path d="M${a[0]}L180 180z" fill="${C[a[1]]}" stroke="#fff8e8" stroke-width="2"/>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#392450"/><g transform="translate(200 128) rotate(-12) scale(1.12) translate(-180 -180)">${b}</g>
      ${pawn(92, 82, 1, .8)}${pawn(308, 78, 2, .8)}${pawn(112, 178, 0, 1.15)}
      <g transform="translate(292 172) rotate(14)"><rect x="-37" y="-33" width="78" height="78" rx="16" fill="#0005"/><rect x="-39" y="-39" width="78" height="78" rx="16" fill="#fffaf0" stroke="#cdb98f" stroke-width="3"/>${[-20, 0, 20].map(y => `<circle cx="-18" cy="${y}" r="7.500" fill="#2a1838"/><circle cx="18" cy="${y}" r="7.500" fill="#2a1838"/>`).join('')}</g></svg>`;
  }
  if (id === 'qutu') {
    const w = '#e2bf88', tl = (i, y, up) => { const x = 62 + i * 31; return up ? `<rect x="${x}" y="${y}" width="28" height="62" rx="4" fill="#f4dcb0"/><rect x="${x}" y="${y + 57}" width="28" height="5" rx="2" fill="#b98a52"/><text x="${x + 14}" y="${y + 40}" font-size="27" text-anchor="middle" font-weight="700" fill="#1d1209" font-family="Domine,Georgia,serif">${i + 1}</text>` : `<rect x="${x}" y="${y}" width="28" height="62" rx="4" fill="#40270f"/>`; };
    const P = { 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 3: [[1, -1], [0, 0], [-1, 1]] }, dc = (x, y, r, n) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-25" y="-22" width="54" height="54" rx="10" fill="#0006"/><rect x="-27" y="-27" width="54" height="54" rx="10" fill="#f3d3a6" stroke="#a97b4b" stroke-width="2"/>${P[n].map(q => `<circle cx="${q[0] * 14}" cy="${q[1] * 14}" r="5" fill="#1a100a"/>`).join('')}</g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><pattern id="${u}" width="64" height="64" patternUnits="userSpaceOnUse"><rect width="64" height="64" fill="#1b2947"/><path d="M32 4L60 32 32 60 4 32z" fill="none" stroke="#8d1f2e" stroke-width="4"/><path d="M32 22l10 10-10 10-10-10z" fill="#425a8a"/></pattern></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <g transform="rotate(-4 200 125)"><rect x="36" y="-60" width="328" height="284" rx="12" fill="#0007" transform="translate(6 8)"/><rect x="36" y="-60" width="328" height="284" rx="12" fill="${w}" stroke="#7d5429" stroke-width="2"/><rect x="52" y="-50" width="296" height="104" rx="4" fill="#12452f"/><rect x="52" y="68" width="296" height="142" rx="4" fill="#12452f"/>${[110, 250].map(x => `<rect x="${x}" y="57" width="40" height="8" rx="2" fill="#c99a3a"/>`).join('')}
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => tl(i, -14, ![1, 6, 8].includes(i)) + tl(i, 74, ![2, 4].includes(i))).join('')}${dc(165, 173, -14, 3)}${dc(238, 176, 11, 5)}</g></svg>`;
  }
  if (id === 'dord') {
    const G = ['.......', '...1...', '..101..', '.10010.', '0110100'], q = 46, x0 = 39, y0 = 6;   // hər rəqəm bir fişka, nöqtə boş deşikdir
    const hole = G.map((s, r) => [...s].map((v, c) => { const x = x0 + q * (c + .5), y = y0 + q * (r + .5); return `<circle cx="${x}" cy="${y}" r="19" fill="${v === '.' ? '#a79fd0' : v === '1' ? '#f7bd22' : '#dc2436'}" stroke="#191c7c" stroke-width="3"/>` + (v === '.' ? '' : v === '1' ? `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3" transform="rotate(45 ${x} ${y})" fill="none" stroke="#0002" stroke-width="3"/>` : `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="#0002" stroke-width="3"/>`); }).join('')).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#d3c8e2"/><rect y="206" width="${W}" height="60" fill="#f6f4f8"/><rect x="29" y="-20" width="342" height="258" rx="8" fill="#2a2fb8"/>${hole}<path d="M18 236H382L370 262H30z" fill="#23289f"/><path d="M18 236H382" stroke="#5a60e6" stroke-width="3"/></svg>`;
  }
  if (id === 'ucbucaq') {
    const C = [['#86c0ff', '#2f8df0', '#1560b4'], ['#8fe39c', '#35b54a', '#1c7c2e'], ['#ffb37a', '#ff7a1a', '#c04e00'], ['#ffe88a', '#ffc91f', '#c08a00']], q = 78, h = q * .866;
    const P = (c, r) => [44 + c * q + (r % 2 ? q / 2 : 0), 6 + r * h];                                   // dirəklər
    const pc = (x, y, k, up) => { const s = up ? 1 : -1, a = [[0, -25 * s], [22, 13 * s], [-22, 13 * s]], f = (i, j, n) => `<path d="M${a[i]}L${a[j]}L0 -2z" fill="${C[k][n]}"/>`; return `<g transform="translate(${x} ${y})"><path d="M${a.join('L')}z" fill="${C[k][2]}" stroke="${C[k][2]}" stroke-width="7" stroke-linejoin="round" transform="translate(0 5)"/><path d="M${a.join('L')}z" fill="${C[k][1]}" stroke="${C[k][1]}" stroke-width="7" stroke-linejoin="round"/>${f(2, 0, 0)}${f(0, 1, 2)}${f(1, 2, 1)}</g>`; };
    const pit = (x, y, up) => { const s = up ? 1 : -1; return `<path d="M0 ${-24 * s}L21 ${12 * s}L-21 ${12 * s}z" transform="translate(${x} ${y})" fill="#141518" stroke="#141518" stroke-width="6" stroke-linejoin="round"/>`; };
    const on = { '0,0d': 3, '0,1u': 2, '1,1d': 0, '1,1u': 1, '1,2d': 2, '1,2u': 0, '1,3d': 3, '2,1u': 2, '2,1d': 1, '2,2u': 3, '2,2d': 2, '0,2d': 1, '0,2u': 3 }; let t = '', g = '';
    for (let r = 0; r < 4; r++) for (let c = -1; c < 6; c++) { const [x, y] = P(c, r), U = [x + q / 2, y + h / 3], D = [x + q, y + h * 2 / 3], a = on[r + ',' + c + 'd'], b = on[r + ',' + c + 'u']; t += (a === undefined ? pit(...U, 0) : pc(...U, a, 0)) + (b === undefined ? pit(...D, 1) : pc(...D, b, 1)); }
    for (let r = 0; r < 5; r++) for (let c = -1; c < 6; c++) { const [x, y] = P(c, r); g += `<circle cx="${x}" cy="${y + 4}" r="10" fill="#08080a"/><circle cx="${x}" cy="${y}" r="8" fill="#6a6d77"/>`; }
    const band = (a, r, k) => `<rect x="-14" y="-14" width="${q * 3 + 28}" height="28" rx="14" fill="none" stroke="${k || '#f4efe4'}" stroke-width="4" transform="translate(${a}) rotate(${r})"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#2a2b30"/>${t}${band(P(1, 1), 0)}${band(P(1, 2), 0)}${band(P(1, 3), 0)}${band(P(2, 0), 60)}${band(P(3, 0), 120)}${band(P(4, 0), 120, '#ff9240')}${g}</svg>`;
  }
  if (id === 'reqem') {
    const B = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 20, 16, 17, 18, 0, 21, 22, 23, 24, 19], q = 58;
    const t = B.map((v, i) => { const x = i % 5 * q, y = (i / 5 | 0) * q; return v ? `<g transform="translate(${x} ${y})"><rect x="2" y="3" width="54" height="54" rx="8" fill="#b0803f"/><rect x="2" y="1" width="54" height="51" rx="8" fill="#efcd94"/><rect x="7" y="6" width="44" height="41" rx="5" fill="none" stroke="#b98a4b" stroke-opacity=".55" stroke-width="1.5"/><text x="28" y="36" font-size="${v > 9 ? 25 : 29}" text-anchor="middle" font-weight="900" font-style="italic" fill="#8e1b16" font-family="Arial Black,Arial,sans-serif">${v}</text></g>` : ''; }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#cfceb2"/><g transform="translate(92 -34) rotate(12)"><rect x="-22" y="-38" width="334" height="358" rx="30" fill="#6d5326" opacity=".35" transform="translate(8 14)"/><rect x="-22" y="-38" width="334" height="358" rx="30" fill="#a87a3c"/><rect x="-22" y="-42" width="334" height="354" rx="30" fill="#dcb374"/><rect x="-4" y="-4" width="298" height="298" rx="10" fill="#786b5e"/>${t}</g></svg>`;
  }
  if (id === 'sudoku') {
    const q = 46, G0 = '530070000600195000098000060800060003400803001700020006060000280000419005000080079', A = { 2: 4, 3: 6, 11: 2, 15: 3, 18: 1, 21: 3, 22: 4, 28: 5, 29: 9, 32: 1, 38: 6, 40: 5, 47: 3 };
    const t = [...G0].map((v, i) => { const x = i % 9 * q, y = (i / 9 | 0) * q, p = A[i]; return (i === 31 || i === 40 ? `<rect x="${x}" y="${y}" width="${q}" height="${q}" fill="${i === 40 ? '#ffe05c' : '#fff3b8'}"/>` : '') + (+v || p ? `<text x="${x + q / 2}" y="${y + 34}" font-size="${p ? 35 : 31}" text-anchor="middle" font-weight="${p ? 700 : 600}" fill="${p ? '#1c3fbd' : '#17191c'}" font-family="${p ? 'Segoe Print,Comic Sans MS,Bradley Hand,cursive' : 'Arial,sans-serif'}">${p || v}</text>` : ''); }).join('');
    const l = [...Array(10).keys()].sort((a, b) => !(a % 3) - !(b % 3)).map(k => `<path d="M${k * q} 0V${q * 9}M0 ${k * q}H${q * 9}" stroke="${k % 3 ? '#a9b2b4' : '#17191c'}" stroke-width="${k % 3 ? 1 : 4}"/>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#cfd6d6"/><g transform="translate(62 -58) rotate(-9)"><rect x="-26" y="-26" width="${q * 9 + 52}" height="${q * 9 + 52}" fill="#1b2a2e" opacity=".25" transform="translate(9 12)"/><rect x="-26" y="-26" width="${q * 9 + 52}" height="${q * 9 + 52}" fill="#fbfcfb"/>${t}${l}</g></svg>`;
  }
  if (id === 'zer') {
    const P = { 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 2: [[-1, 1], [1, -1]], 1: [[0, 0]] };
    /* İzometrik zər: üst, sol və sağ üz */
    const dc = (x, y, r, s, v, c, p) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><ellipse cx="12" cy="56" rx="62" ry="24" fill="#2a0f04" opacity=".45"/>${[['.866 .5 -.866 .5 0 -30', c[0], v[0]], ['.866 .5 0 1 -26 15', c[1], v[1]], ['.866 -.5 0 1 26 15', c[2], v[2]]].map(f => `<g transform="matrix(${f[0]})"><rect x="-30" y="-30" width="60" height="60" rx="9" fill="${f[1]}" stroke="${f[1]}" stroke-width="1.5"/>${P[f[2]].map(q => `<circle cx="${q[0] * 16}" cy="${q[1] * 16}" r="6" fill="${p}"/>`).join('')}</g>`).join('')}</g>`;
    const I = ['#fffaf0', '#e6d6b4', '#cdb98f'], N = ['#cf2f4b', '#a01a34', '#7a1027'];
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eaa678"/><stop offset=".45" stop-color="#c06f42"/><stop offset=".7" stop-color="#dd9566"/><stop offset="1" stop-color="#a85a31"/></linearGradient></defs><rect width="${W}" height="${H}" fill="#0e3b41"/><ellipse cx="206" cy="166" rx="196" ry="128" fill="#03171a" opacity=".5"/><ellipse cx="200" cy="148" rx="196" ry="128" fill="#8a4726"/><ellipse cx="200" cy="144" rx="190" ry="123" fill="url(#${u})"/><g fill="none" stroke="#6b341a"><ellipse cx="200" cy="144" rx="168" ry="107" stroke-width="3"/><ellipse cx="200" cy="144" rx="156" ry="99" stroke-width="1.5"/></g>${dc(262, 84, 8, .82, [6, 2, 3], N, '#fff8e8')}${dc(132, 98, -10, .82, [3, 1, 5], N, '#fff8e8')}${dc(236, 172, -7, 1.08, [5, 4, 1], I, '#1d140c')}${dc(118, 186, 12, 1.08, [6, 3, 2], I, '#1d140c')}</svg>`;
  }
  if (id === 'eseb') {
    /* Çuxurun üstündən tullanan qəhrəman və ayaqları olan qaçan qapı */
    const sp = (x, n) => [...Array(n).keys()].map(i => `<path d="M${x + i * 20} 196l10-24 10 24z"/>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#ffb52e"/><path d="M0 0H${W}V34H0zM0 196H128V${H}H0zM222 196H${W}V${H}H222z" fill="#7a2a12"/><g fill="#fff4d6">${sp(228, 3)}</g>
      <g stroke="#7a2a12" stroke-width="5" stroke-linecap="round" opacity=".55"><path d="M66 118h30M54 138h36M70 158h24"/></g>
      <g transform="translate(158 118) rotate(-10)"><path d="M-30-14L-35-50-9-30zM30-14L35-50 9-30z" fill="#1c0d12"/><rect x="-34" y="-32" width="68" height="62" rx="16" fill="#1c0d12"/><rect x="-24" y="26" width="17" height="18" fill="#1c0d12"/><rect x="8" y="26" width="17" height="18" fill="#1c0d12"/><rect x="-6" y="-14" width="13" height="22" fill="#fff"/><rect x="15" y="-14" width="13" height="22" fill="#fff"/></g>
      <g transform="translate(330 116) rotate(8)"><path d="M-14 48l-14 26h-12M14 48l20 18 8-8" fill="none" stroke="#7a2a12" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><rect x="-36" y="-58" width="72" height="110" fill="#7a2a12"/><rect x="-28" y="-50" width="56" height="102" fill="#fff4d6"/><circle cx="-10" cy="-18" r="9" fill="#fff" stroke="#7a2a12" stroke-width="4"/><circle cx="14" cy="-18" r="9" fill="#fff" stroke="#7a2a12" stroke-width="4"/><circle cx="-14" cy="-18" r="4" fill="#7a2a12"/><circle cx="10" cy="-18" r="4" fill="#7a2a12"/><circle cx="18" cy="14" r="5" fill="#d9301a"/></g></svg>`;
  }
  if (id === 'futbol') {
    /* Yuxarıdan meydança: mavinin yanından qapıya gedən zərbə */
    const pl = (x, y, c, d, n) => `<ellipse cx="${x + 4}" cy="${y + 8}" rx="32" ry="32" fill="#0004"/><circle cx="${x}" cy="${y}" r="30" fill="${c}" stroke="${d}" stroke-width="6"/><text x="${x}" y="${y + 11}" font-size="32" text-anchor="middle" font-weight="900" fill="#fff" font-family="Arial Narrow,Arial,sans-serif">${n}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#3b7531"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${i * 68 - 10}" y="22" width="68" height="${H - 44}" fill="${i % 2 ? '#4d8f3b' : '#579b43'}"/>`).join('')}
      <g fill="none" stroke="#f2f8ea" stroke-width="5"><path d="M-10 22H330V${H - 22}H-10M330 52H256V${H - 52}H330"/><circle cx="0" cy="${H / 2}" r="82"/></g>
      <path d="M330 78H376V${H - 78}H330z" fill="#0004" stroke="#fff" stroke-width="5"/><g stroke="#fff8" stroke-width="2"><path d="M342 78V${H - 78}M354 78V${H - 78}M366 78V${H - 78}M330 96H376M330 114H376M330 132H376M330 150H376M330 168H376"/></g>
      <circle cx="330" cy="78" r="11" fill="#3f7fff" stroke="#fff" stroke-width="4"/><circle cx="330" cy="${H - 78}" r="11" fill="#3f7fff" stroke="#fff" stroke-width="4"/>
      <path d="M150 178L268 120" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="4 16" opacity=".85"/>${pl(112, 196, '#e5484d', '#7d1c22', 1)}${pl(66, 88, '#e5484d', '#7d1c22', 2)}${pl(214, 72, '#3f7fff', '#173f94', 1)}${pl(262, 196, '#3f7fff', '#173f94', 2)}
      <circle cx="292" cy="116" r="19" fill="#0004"/><circle cx="288" cy="110" r="18" fill="#fff" stroke="#1b2420" stroke-width="4"/><circle cx="288" cy="110" r="6" fill="#1b2420"/></svg>`;
  }
  if (id === 'durna') {
    /* Gecə, qarlı dağ evi, işıqlı pəncərələr və ay önündə durna */
    const w = (x, y, on) => `<rect x="${x}" y="${y}" width="24" height="32" fill="${on ? '#ffcf86' : '#1b1016'}"/><path d="M${x + 12} ${y}v32M${x} ${y + 13}h24" stroke="#2a171c" stroke-width="3"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#1b2a56"/><circle cx="286" cy="78" r="58" fill="#eef3ff"/><path d="M-20 214L70 74l56 82 40-50 96 108zM230 214l98-96 92 96z" fill="#3f5788"/><path d="M70 74l56 82-20-6-18 14-14-28-22 8zM328 118l32 32-20-4-12 12-14-18-16 8z" fill="#c4d3ea"/>
      <g fill="none" stroke="#2a1019" stroke-linecap="round"><path d="M276 128V98M288 128V98" stroke-width="4"/><path d="M302 82c16-12-6-24 6-36" stroke-width="7"/></g><path d="M250 88c12-18 44-18 54-4-8 18-36 20-54 4zM304 40l24 7-22 5z" fill="#2a1019"/>
      <rect x="76" y="156" width="248" height="90" fill="#43252f"/><path d="M58 160l44-42h196l44 42z" fill="#eef4fb"/><path d="M84 156l28-26h176l28 26z" fill="#2f1c26"/><path d="M160 158l40-50 40 50z" fill="#eef4fb"/><path d="M170 158l30-37 30 37z" fill="#43252f"/>${w(96, 174, 1)}${w(136, 174, 0)}${w(240, 174, 0)}${w(280, 174, 1)}<path d="M184 246v-50a16 16 0 0 1 32 0v50z" fill="#8e2f43"/><circle cx="209" cy="220" r="2.5" fill="#ffcf86"/>
      <path d="M-10 250c90-24 150 2 210-6s130-16 210 2v40H-10z" fill="#dbe6f4"/><g fill="#fff">${[[30, 40], [92, 28], [150, 62], [206, 24], [360, 50], [376, 150], [44, 130], [222, 88], [130, 100], [20, 196]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3"/>`).join('')}</g></svg>`;
  }
  if (id === 'koz') {
    /* Gecə səhrası, ay daşından körpü və iki yanan saxsı çıraq */
    const lamp = (x, y, c, d) => `<g transform="translate(${x} ${y})"><circle cy="-46" r="74" fill="#ffb347" opacity=".2"/><circle cx="-31" cy="-32" r="15" fill="none" stroke="${d}" stroke-width="9"/><path d="M-15-70h30q0 14 15 30 0 34-30 34t-30-34q15-16 15-30z" fill="${c}"/><path d="M-20-76h40v10h-40z" fill="${d}"/><ellipse cx="9" cy="-38" rx="12" ry="13" fill="#fff6df"/><circle cx="13" cy="-38" r="6" fill="#2a1330"/><path d="M2-118q24 26 10 42h-24q-14-18 14-42z" fill="#ff7a2f"/><path d="M1-100q13 15 5 24h-12q-7-11 7-24z" fill="#fff3c4"/></g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#3a1d55"/><circle cx="322" cy="58" r="30" fill="#ffe3b0"/><circle cx="335" cy="50" r="27" fill="#3a1d55"/><path d="M-10 190q90-70 200-20t220-30v120H-10z" fill="#8c3f52"/><path d="M-10 206h96v60H-10zM314 206h96v60h-96z" fill="#5a2a35"/><path d="M-10 200h96v10H-10zM314 200h96v10h-96z" fill="#e9b872"/>
      ${[92, 148, 204, 260].map(x => `<rect x="${x}" y="200" width="48" height="16" rx="8" fill="#d9f3ff"/>`).join('')}${lamp(142, 200, '#2fa79b', '#17635f')}${lamp(252, 200, '#c23b55', '#74203a')}<g fill="#fff3c4">${[[40, 40], [96, 74], [190, 30], [246, 52], [372, 118], [28, 118]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.6"/>`).join('')}</g></svg>`;
  }
  if (id === 'toplan') {
    /* Həyət, uçan kolbasa, ona tullanan it və pişik */
    const I = '#33202a', leg = (d, c) => `<path d="${d}" fill="none" stroke="${I}" stroke-width="21" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/>`;
    const pet = (x, y, r, m, c, s, col, cat) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${m} 1)" stroke-linejoin="round">${leg(cat ? 'M-18 34q-40 6-30-34' : 'M-20 32q-24 0-32-22', cat ? c : s)}${leg('M-11 38l-6 34', c)}${leg('M11 38l8 36', c)}${leg('M-20-2l-26-20', c)}<rect x="-30" y="-24" width="60" height="78" rx="28" fill="${c}" stroke="${I}" stroke-width="5"/><ellipse cx="9" cy="24" rx="15" ry="22" fill="#fff8ec"/>${cat ? `<path d="M-32-62l3-34 24 16zM32-62l-3-34-24 16z" fill="${c}" stroke="${I}" stroke-width="5"/>` : ''}<ellipse cy="-52" rx="36" ry="32" fill="${c}" stroke="${I}" stroke-width="5"/>${cat ? `<path d="M-10-82h7l-3 14zM2-83h7l-3 14zM-34-56l13 4-13 5zM-32-42l12 4-10 5z" fill="${s}"/>` : `<ellipse cx="-13" cy="-60" rx="15" ry="17" fill="${s}"/><ellipse cx="-31" cy="-54" rx="11" ry="22" transform="rotate(14 -31 -54)" fill="${s}" stroke="${I}" stroke-width="5"/><ellipse cx="33" cy="-54" rx="11" ry="22" transform="rotate(-14 33 -54)" fill="${s}" stroke="${I}" stroke-width="5"/>`}<ellipse cx="9" cy="-38" rx="18" ry="12" fill="#fff8ec"/><g fill="#fff" stroke="${I}" stroke-width="2.5"><ellipse cx="-4" cy="-58" rx="8" ry="10"/><ellipse cx="20" cy="-58" rx="8" ry="10"/></g><g fill="${I}"><circle cx="-1" cy="-59" r="4.5"/><circle cx="23" cy="-59" r="4.5"/><ellipse cx="10" cy="-45" rx="6" ry="4.5"/></g><path d="M3-37a7 7 0 0 0 14 0z" fill="#8d2437" stroke="${I}" stroke-width="3"/><path d="M-26-19q26 14 52 0" fill="none" stroke="${col}" stroke-width="9"/>${leg('M20-2l26-24', c)}</g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#8fd2f8"/><circle cx="338" cy="50" r="26" fill="#fff3bf"/><g fill="#fff"><path d="M30 66a18 18 0 0 1 20-26 24 24 0 0 1 44 6 14 14 0 0 1 4 20z"/><path d="M282 96a13 13 0 0 1 16-18 17 17 0 0 1 31 4 10 10 0 0 1 3 14z"/></g><path d="M-10 190q80-50 170-22t250-24v120H-10z" fill="#7cc56d"/><path d="M-10 216h420v40H-10z" fill="#9a6236"/><path d="M-10 208h420v14H-10z" fill="#5fc23a" stroke="${I}" stroke-width="4"/>
      <circle cx="200" cy="58" r="42" fill="#fff6c9" opacity=".75"/><g transform="rotate(-18 200 58)" fill="none" stroke-linecap="round"><path d="M174 54q26 20 52 0" stroke="${I}" stroke-width="29"/><path d="M174 54q26 20 52 0" stroke="#c8402f" stroke-width="21"/><path d="M174 50q14 9 28 9" stroke="#ff9d7d" stroke-width="4"/><path d="M157 48l-8-6M243 48l8-6" stroke="${I}" stroke-width="5"/></g>${pet(108, 146, 16, 1, '#f3e3c8', '#9b5b32', '#e5383b', 0)}${pet(292, 146, -16, -1, '#f08a2c', '#b9540f', '#129a8f', 1)}</svg>`;
  }
  if (id === 'xaker') {
    /* Qürub, şəhər və noutbuk arxasında kapüşonlu xaker */
    const I = '#14242b', win = [[34, 128], [54, 128], [34, 150], [54, 150], [98, 112], [98, 134], [118, 134], [320, 122], [320, 144], [356, 142], [356, 164]];
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#ff9e63"/><circle cx="200" cy="92" r="80" fill="#fff0b8"/><path d="M-10 260V150h34v-40h52v60h12V92h50v90h114v-78h56v46h12v-26h48v136z" fill="#a8433c"/>
      <g fill="#ffd27a">${win.map(p => `<rect x="${p[0]}" y="${p[1]}" width="11" height="12"/>`).join('')}</g><path d="M-10 214h420v50H-10z" fill="#c98a52" stroke="${I}" stroke-width="5"/>
      <g stroke="${I}" stroke-width="5" stroke-linejoin="round"><path d="M112 222q4-62 88-62t88 62z" fill="#d8361f"/><path d="M200 22q-22 6-30 18c-34 12-44 46-36 78 6 30 34 46 66 46s60-16 66-46c8-32-2-66-36-78q-8-12-30-18z" fill="#f2452d"/><ellipse cx="200" cy="108" rx="47" ry="43" fill="#f7c7a0"/><path d="M152 100c4-44 92-44 96 0l-16-14-8 14-16-16-12 16-14-15-12 14z" fill="#2a1a1f"/></g>
      <g fill="#fff"><ellipse cx="181" cy="114" rx="11" ry="14"/><ellipse cx="219" cy="114" rx="11" ry="14"/></g><g fill="${I}"><ellipse cx="183" cy="116" rx="7" ry="10"/><ellipse cx="217" cy="116" rx="7" ry="10"/></g><g fill="#fff"><circle cx="186" cy="111" r="3"/><circle cx="220" cy="111" r="3"/></g><path d="M191 137q10 8 20-1" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round"/>
      <g stroke="${I}" stroke-width="5" stroke-linejoin="round"><path d="M132 156h136l8 68H124z" fill="#1f5a5e"/><path d="M108 222h184v12H108z" fill="#fff3dc"/></g><path d="M184 178l14 12-14 12M206 203h18" fill="none" stroke="#ffc545" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  if (id === 'tennis') {
    /* Oyunçunun gözü ilə: mavi masa, tor, qarşıda rəqib, öndə qırmızı raket və top */
    const I = '#0b1626';
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a5fa3"/><stop offset="1" stop-color="#3f86d6"/></linearGradient></defs><rect width="${W}" height="${H}" fill="#a52a24"/><path d="M0 0H400V62H0z" fill="#0c2342"/><path d="M0 62H400" stroke="#f4f4ef" stroke-width="3"/>
      <g stroke="${I}" stroke-width="4" stroke-linejoin="round"><path d="M176 104l4-52q20-12 40 0l4 52z" fill="#f2b63c"/><path d="M182 56l-22 26-6 2" fill="none" stroke-width="15" stroke-linecap="round"/><path d="M182 56l-22 26-6 2" fill="none" stroke="#d9a07c" stroke-width="8" stroke-linecap="round"/><circle cx="200" cy="30" r="15" fill="#d9a07c"/><path d="M184 29q0-19 17-18 16 0 15 17-15-8-32 1z" fill="#2b1c13"/><ellipse cx="146" cy="72" rx="13" ry="14" fill="#d23a30"/></g>
      <path d="M126 100H274L372 250H28z" fill="url(#${u})" stroke="#f4f4ef" stroke-width="6" stroke-linejoin="round"/><path d="M28 250H372V264H28z" fill="#12335c"/><path d="M200 102V248" stroke="#f4f4ef" stroke-width="3"/>
      <path d="M84 116H316V146H84z" fill="#0b1626" opacity=".55"/><path d="M84 116H316" stroke="#fff" stroke-width="6"/><path d="M84 112V150M316 112V150" stroke="${I}" stroke-width="6"/>
      <ellipse cx="150" cy="212" rx="15" ry="5" fill="#0b1626" opacity=".45"/><path d="M106 120Q128 130 142 160" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".45"/><circle cx="149" cy="176" r="14" fill="#fffdf6" stroke="${I}" stroke-width="3"/>
      <g stroke="${I}" stroke-width="4" stroke-linejoin="round"><g transform="translate(262 158) rotate(-24)"><path d="M-10 44h20l5 60h-30z" fill="#b67a45"/><path d="M-22 40L-12 58H12L22 40z" fill="#e8c48e"/><ellipse rx="46" ry="49" fill="#d23a30"/></g><path d="M286 214q22-12 40 8l84 62H322l-40-48q-6-14 4-22z" fill="#d9a07c"/><path d="M284 226q14 4 26-6M290 238q14 4 26-6" fill="none"/></g></svg>`;
  }
  if (id === 'gece') {
    /* Dəhlizin sonunda gözsüz Dinləyən: üzü şaquli ağızdır, əli qulağında; öndə fənər tutan əl */
    const I = '#060b0a', tooth = [...Array(9)].map((_, i) => { const y = 74 + i * 9, w = 15 * Math.sin((i + 1) / 10 * Math.PI); return `<path d="M${200 - w - 1} ${y - 4}l${w * .8} 4-${w * .8} 4zM${200 + w + 1} ${y}l-${w * .8} 4 ${w * .8} 4z"/>`; }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${u}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d6e4c9"/><stop offset=".6" stop-color="#6f8f7d"/><stop offset="1" stop-color="#17302b" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#0b1715"/>
      <path d="M0 0L128 62V206L0 300zM400 0L272 62V206L400 300z" fill="#142824"/><path d="M0 300L128 206H272L400 300z" fill="#1c2f2a"/><path d="M150 300L176 206H224L250 300z" fill="#6b1624"/><path d="M128 62H272V206H128z" fill="#20403a"/>
      <g fill="#0b1715" stroke="#8d7434" stroke-width="5"><path d="M24 74L70 88V170L24 188zM376 74L330 88V170L376 188z"/><path d="M88 92L112 99V158L88 166zM312 92L288 99V158L312 166z"/></g><circle cx="200" cy="140" r="142" fill="url(#${u})"/>
      <path d="M182 34h36v15h-36z" fill="#2fd07f"/>
      <g stroke="${I}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M186 226l-10 74M214 226l10 74" stroke-width="25"/><path d="M186 226l-10 74M214 226l10 74" stroke="#77786c" stroke-width="16"/><path d="M160 156L138 226L146 288" fill="none" stroke-width="23"/><path d="M160 156L138 226L146 288" fill="none" stroke="#8d8e80" stroke-width="14"/>
      <path d="M156 146Q200 128 244 146L228 232H172z" fill="#9b9c8d"/><path d="M178 168q22 10 44 0M180 184q20 10 40 0M182 200q18 9 36 0" fill="none" stroke="#5d5f55" stroke-width="4"/><path d="M190 126h20v18h-20z" fill="#8d8e80"/>
      <path d="M160 84q-22-16-22 12 2 28 26 24zM240 84q22-16 22 12-2 28-26 24z" fill="#8d8e80"/><path d="M200 46q44 0 44 48-2 50-44 50t-44-50q0-48 44-48z" fill="#b9b9a6"/><path d="M200 62Q232 110 200 164Q168 110 200 62z" fill="#3a0a10"/>
      <path d="M242 156L288 176L262 112" fill="none" stroke-width="23"/><path d="M242 156L288 176L262 112" fill="none" stroke="#8d8e80" stroke-width="14"/><path d="M262 112l-6-24M262 112l4-26M262 112l14-20" stroke-width="13"/><path d="M262 112l-6-24M262 112l4-26M262 112l14-20" stroke="#a5a696" stroke-width="6"/></g><g fill="#efe6c4">${tooth}</g>
      <g stroke="${I}" stroke-width="5" stroke-linejoin="round"><path d="M400 262l-46-16-40 34 22 30h70z" fill="#23415f"/><path d="M296 236l70 36-14 28-72-40z" fill="#2b3134"/><path d="M280 224l28 14-18 36-26-16z" fill="#4a5357"/><ellipse cx="272" cy="241" rx="10" ry="20" transform="rotate(26 272 241)" fill="#fff6d0"/><path d="M322 254q14-12 26 0l8 34q-18 12-34-4z" fill="#d9a07c"/></g></svg>`;
  }
  if (id === 'adi') {
    /* Metroda eyni görünən adamlar; ortadakını nişan halqası və çəhrayı boya ələ verir */
    const I = '#1b1a22', man = (x, y, s, t, b, h, k, cap) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-13 58v62M13 58v62" stroke="${b}" stroke-width="19" stroke-linecap="round"/><path d="M-29 2Q-36 34-32 60M29 2Q36 34 32 60" fill="none" stroke="${t}" stroke-width="14" stroke-linecap="round"/><path d="M-27-10Q0-22 27-10L25 68H-25z" fill="${t}"/><path d="M-8-30h16v18H-8z" fill="${k}"/><ellipse cx="0" cy="-50" rx="24" ry="27" fill="${k}"/><path d="M-26-48Q-28-82 0-82T26-48Q18-64 0-64T-26-48z" fill="${h}"/>${cap ? `<path d="M-26-60Q-24-88 0-88T26-60z" fill="${cap}"/><path d="M-4-62h38v7H-4z" fill="${cap}"/>` : ''}<g fill="${I}"><ellipse cx="-9" cy="-48" rx="3.4" ry="4.6"/><ellipse cx="9" cy="-48" rx="3.4" ry="4.6"/></g><path d="M-6-35q6 4 12 0" fill="none" stroke="#7a2f2a" stroke-width="2.6" stroke-linecap="round"/></g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9d2c4"/><stop offset="1" stop-color="#f1ebdc"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/><path d="M0 38h400M0 76h400M0 114h400M0 152h400M50 0v170M110 0v170M170 0v170M230 0v170M290 0v170M350 0v170" stroke="#bdb39e" stroke-width="2"/>
      <path d="M-5 60h410v112H-5z" fill="#e9ecef"/><path d="M-5 132h410v13H-5z" fill="#c22f2f"/><g fill="#33505e">${[8, 92, 236, 320].map(x => `<rect x="${x}" y="74" width="68" height="46" rx="7"/>`).join('')}</g><path d="M168 70h60v102h-60z" fill="#ffe9b4"/><path d="M-5 172h410v12H-5z" fill="#f2c230"/><path d="M-5 184h410v120H-5z" fill="#c9bda8"/><path d="M0 214h400M60 184L10 300M150 184l-20 116M250 184l20 116M340 184l50 116" stroke="#ad9f87" stroke-width="2"/>
      ${man(42, 150, .72, '#3c8a63', '#39424e', '#4a2d1b', '#e2ad84')}${man(362, 150, .72, '#e0a93a', '#4a3b30', '#1d1614', '#c98f66', '#c8483a')}${man(118, 158, .92, '#2f6fa8', '#22252b', '#7a4a26', '#f0c8a4')}${man(290, 158, .92, '#6b4b8a', '#5a6472', '#6d6a68', '#e2ad84')}
      <ellipse cx="204" cy="290" rx="62" ry="13" fill="none" stroke="#ff2f7d" stroke-width="7"/>${man(204, 156, 1.1, '#f4efe2', '#2a3345', '#2c1c14', '#f0c8a4')}<g fill="#ff2f7d"><circle cx="212" cy="184" r="19"/><circle cx="192" cy="172" r="9"/><circle cx="230" cy="168" r="7"/><circle cx="196" cy="204" r="8"/><path d="M208 198h9v28q-4 7-9 0z"/><circle cx="234" cy="196" r="5"/></g></svg>`;
  }
  if (id === 'kelle') {
    /* Alov Qüllələri fonunda iki böyük başlı oyunçu, aralarında odlu top */
    const I = '#120f1c', leg = (x, c) => `<path d="M${x} 236v22" stroke="${c}" stroke-width="15" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14294d"/><stop offset=".75" stop-color="#e58a63"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <g fill="#6d3a56"><path d="M128 190Q112 96 158 30q30 70 22 160z"/><path d="M186 190Q174 70 204 4q42 90 26 186z"/><path d="M240 190Q236 110 250 46q42 66 30 144z"/></g><path d="M-5 172h410v34H-5z" fill="#1b2040"/><g fill="#f2b63c">${[8, 60, 112, 164, 216, 268, 320, 372].map((x, i) => `<circle cx="${x}" cy="${180 + i % 2 * 6}" r="6"/><circle cx="${x + 26}" cy="${186 - i % 2 * 6}" r="6" fill="${i % 2 ? '#e23b3b' : '#f6e3c8'}"/>`).join('')}</g>
      <path d="M-5 200h410v110H-5z" fill="#3a9a45"/><path d="M-5 200h410v8H-5z" fill="#226b31"/><path d="M60 208h70l-30 100H10zM200 208h70l30 100h-90z" fill="#fff" opacity=".1"/>
      <g stroke="${I}" stroke-width="5" stroke-linejoin="round"><g>${leg(82, '#8f1622')}${leg(106, '#e23b3b')}<path d="M66 192h54l5 48H61z" fill="#e23b3b"/><circle cx="96" cy="136" r="66" fill="#e0a479"/><path d="M34 122q-4-62 62-62 48 0 58 38-34-10-62 2-34 14-40 44z" fill="#2a1a14"/><ellipse cx="112" cy="132" rx="13" ry="14" fill="#fff"/><ellipse cx="143" cy="132" rx="10" ry="13" fill="#fff"/><path d="M96 108l26 8M134 116l20-8" fill="none"/><path d="M104 162q24-8 46-2-6 26-26 25-18-1-20-23z" fill="#5a1218"/></g>
      <g>${leg(298, '#2f7fe8')}${leg(322, '#123f8f')}<path d="M284 192h54l5 48h-64z" fill="#2f7fe8"/><circle cx="308" cy="136" r="66" fill="#f0c39c"/><path d="M238 100q14-58 78-54 58 4 62 54-20-10-60-8-20-2-50 14-22 6-30-6z" fill="#6a5a4a"/><ellipse cx="292" cy="132" rx="13" ry="14" fill="#fff"/><ellipse cx="261" cy="132" rx="10" ry="13" fill="#fff"/><path d="M308 108l-26 8M270 116l-20-8" fill="none"/><path d="M302 172q-14-22-32-14-18-8-28 14 14-4 28-2 14 6 32 2z" fill="#1d1512"/></g></g>
      <g fill="${I}"><circle cx="116" cy="134" r="6"/><circle cx="146" cy="134" r="5"/><circle cx="288" cy="134" r="6"/><circle cx="258" cy="134" r="5"/></g>
      <path d="M200 92q-52-34-34-84 16 22 26 18-4-18 14-32 0 24 18 36 8-4 8-16 22 40-32 78z" fill="#ff8a1f"/><path d="M200 88q-24-22-14-50 12 14 18 12 2-10 6-16 18 32-10 54z" fill="#ffd34d"/><circle cx="200" cy="96" r="29" fill="#fffdf6" stroke="${I}" stroke-width="5"/><path d="M200 84l12 9-5 14h-14l-5-14z" fill="${I}"/><path d="M200 84V69M212 93l14-5M207 107l9 12M193 107l-9 12M188 93l-14-5" stroke="${I}" stroke-width="3.5"/></svg>`;
  }
  if (id === 'patrul') {
    /* Axşam yolunda sayrışan polis maşını, qabaqda qaldırılmış jezl */
    const I = '#0b1322', tree = (x, y, s) => `<path d="M${x} ${y}l${-26 * s} ${44 * s}h${12 * s}l${-20 * s} ${36 * s}h${68 * s}l${-20 * s} ${-36 * s}h${12 * s}z"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26406f"/><stop offset=".62" stop-color="#e8865a"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <circle cx="96" cy="128" r="26" fill="#ffd98a"/><g fill="#1d3a3a">${tree(30, 74, 1)}${tree(82, 98, .8)}${tree(330, 84, .95)}${tree(382, 62, 1.1)}${tree(282, 106, .7)}</g><path d="M-10 164h420v150H-10z" fill="#2c3040"/><path d="M-10 164h420v9H-10z" fill="#ffc42e"/><path d="M-6 262h70M104 262h70M214 262h70M324 262h70" stroke="#fff" stroke-width="8"/>
      <circle cx="152" cy="78" r="42" fill="#ff3b4e" opacity=".35"/><circle cx="196" cy="78" r="42" fill="#3b7dff" opacity=".4"/>
      <g stroke="${I}" stroke-width="6" stroke-linejoin="round"><path d="M146 78h28v14h-28z" fill="#ff3b4e"/><path d="M174 78h28v14h-28z" fill="#3b7dff"/><path d="M96 140q8-46 34-48h84q24 2 46 48z" fill="#f2f5f7"/><path d="M114 136q6-28 22-32h26v32zM174 104h34q14 4 28 32h-62z" fill="#8fc4dc"/><path d="M40 150q4-14 30-14h196q58 4 64 26v34q0 10-10 10H48q-10 0-10-10z" fill="#1a2233"/><path d="M108 140h112v64H108z" fill="#f2f5f7"/><path d="M168 140v64" fill="none"/></g>
      <text x="164" y="186" text-anchor="middle" font-family="Rubik,sans-serif" font-weight="900" font-size="27" fill="#2150b8">POLİS</text><path d="M306 162h22v14h-16z" fill="#ffe9a8"/><path d="M40 158h14v16H40z" fill="#ff5147"/>
      <g fill="#12161f" stroke="${I}" stroke-width="5"><circle cx="88" cy="206" r="25"/><circle cx="270" cy="206" r="25"/></g><g fill="#aeb8c4"><circle cx="88" cy="206" r="12"/><circle cx="270" cy="206" r="12"/></g>
      <g transform="rotate(20 340 220)"><path d="M329 74h22v170h-22z" fill="#fff" stroke="${I}" stroke-width="6" stroke-linejoin="round"/><path d="M329 98h22v24h-22zM329 146h22v24h-22zM329 194h22v24h-22z" fill="${I}"/><path d="M322 226q-8 4-4 20l4 60h40l2-62q0-20-14-20z" fill="#eab48f" stroke="${I}" stroke-width="6" stroke-linejoin="round"/><path d="M322 242h28M322 258h28" stroke="${I}" stroke-width="5" stroke-linecap="round"/></g></svg>`;
  }
  if (id === 'dino') {
    /* Çatlamış yumurtadan çıxan bala dinozavr, arxada DNT zənciri və laboratoriya */
    const I = '#07191d', dna = x => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const y = -6 + i * 32, s = Math.sin(i * .9) * 26, c = ['#ff8fa8', '#ffd25e', '#7fe08a', '#7cc7ff'][i % 4]; return `<path d="M${(x - s).toFixed(1)} ${y}h${(2 * s).toFixed(1)}" stroke="${c}" stroke-width="7"/><circle cx="${(x - s).toFixed(1)}" cy="${y}" r="8" fill="#48d6e8"/><circle cx="${(x + s).toFixed(1)}" cy="${y}" r="8" fill="#ffb02e"/>`; }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${u}" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#3f97a0"/><stop offset="1" stop-color="#0e333b"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <g opacity=".55">${dna(52)}${dna(350)}</g><path d="M-10 236h420v60H-10z" fill="#16272d"/><path d="M-10 236h420v10H-10z" fill="#ffb02e"/><path d="M${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `${i * 44 - 8} 246l14-10h18l-14 10z`).join('M')}" fill="${I}"/>
      <g stroke="${I}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M176 170q-10-62 6-88 4-40 52-44 40-2 58 22 20 6 24 22 0 16-24 18l-42 2q-10 24-4 68z" fill="#58b04a"/><path d="M186 92l-16-10 18-10-10-18 22 2 2-20 18 12" fill="#e2622f"/><path d="M212 104q14 8 38 0-8 34-4 66h-46q0-44 12-66z" fill="#cfe79a" stroke="none"/><path d="M314 82q-26 10-56 8" fill="none"/></g>
      <g fill="#fff" stroke="${I}" stroke-width="3" stroke-linejoin="round"><path d="M298 87l4 11 6-13zM280 91l4 10 6-11z"/></g><circle cx="244" cy="66" r="14" fill="#ffd23f" stroke="${I}" stroke-width="5"/><ellipse cx="247" cy="66" rx="4" ry="10" fill="${I}"/><circle cx="250" cy="61" r="3" fill="#fff"/><circle cx="300" cy="66" r="3.500" fill="${I}"/>
      <g stroke="${I}" stroke-width="6" stroke-linejoin="round"><path d="M112 164l26 16 18-24 24 26 24-24 22 24 22-26 18 26 24-20q6 100-90 104-94-4-88-102z" fill="#f3e2bd"/><path d="M96 130l34-34 34 12-14 20 4 20-30-2z" fill="#f3e2bd"/><path d="M174 160q-8 12 4 18M250 158q10 10 0 20" fill="none"/></g>
      <g fill="#b98a55"><ellipse cx="146" cy="212" rx="12" ry="9"/><ellipse cx="196" cy="232" rx="15" ry="10"/><ellipse cx="248" cy="210" rx="11" ry="9"/><circle cx="172" cy="196" r="5"/><circle cx="222" cy="204" r="6"/><circle cx="130" cy="118" r="6"/></g><path d="M130 198q2 32 28 46" fill="none" stroke="#fff8e4" stroke-width="7" stroke-linecap="round" opacity=".8"/></svg>`;
  }
  if (id === 'mafia') {
    /* Lampanın altında papaqlı adam, masada açılmamış kartlar */
    const I = '#0f0b08', card = (x, r, f) => `<g transform="translate(${x} 262) rotate(${r})"><rect x="-23" y="-34" width="46" height="66" rx="5" fill="${f ? '#eadfc6' : '#6d1c20'}" stroke="${I}" stroke-width="4"/>${f ? '<path d="M-13 1q13-5 26 0 1 2-1 3-12-4-24 0-2-1-1-3zM-7 0q0-11 4-11 3 2 6 0 4 0 4 11-7-2-14 0z" fill="#b3262c"/>' : '<path d="M0-20l13 19L0 18-13-1z" fill="none" stroke="#e3a94f" stroke-width="3"/>'}</g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffd58a" stop-opacity=".85"/><stop offset="1" stop-color="#e39a3c" stop-opacity=".15"/></linearGradient></defs><rect width="${W}" height="${H}" fill="#2b1b10"/>
      <g fill="#4a2f18">${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M-10 ${40 + i * 40}L410 ${i * 40 - 22}v17L-10 ${57 + i * 40}z"/>`).join('')}</g><path d="M180 34h40l130 250H50z" fill="url(#${u})"/><path d="M198-4h4v16h-4z" fill="${I}"/><path d="M164 38q4-28 36-28t36 28z" fill="${I}"/><ellipse cx="200" cy="38" rx="25" ry="6" fill="#fff0c4"/>
      <path d="M92 250q6-52 62-64l46-14 46 14q56 12 62 64z" fill="${I}"/><path d="M180 178l20 48 20-48-20-9z" fill="#eadfc6"/><path d="M194 184h12l6 42-12 20-12-20z" fill="#b3262c"/><path d="M168 118h64v28q0 34-32 40-32-6-32-40z" fill="#c9b48e"/><path d="M168 118h64v26q-32 13-64 0z" fill="${I}"/><path d="M200 146v38q26-8 31-34z" fill="${I}" opacity=".4"/>
      <path d="M122 124q78-26 156 0 5 7-6 10-72-20-144 0-11-3-6-10z" fill="${I}"/><path d="M158 116q2-50 24-52 18 8 36 0 22 2 24 52-42-12-84 0z" fill="${I}"/><path d="M157 116q43-13 86 0v-12q-43-13-86 0z" fill="#b3262c"/>
      <ellipse cx="200" cy="290" rx="230" ry="52" fill="#5b3a20" stroke="${I}" stroke-width="5"/>${card(120, -14)}${card(168, -5)}${card(226, 6, 1)}${card(280, 15)}</svg>`;
  }
  if (id === 'butulka') {
    /* Taxta masada fırlanan butulka, ətrafında oyunçuların yastıqları */
    const I = '#04141a', K = ['#1f8fc0', '#ff8a3c', '#3f9a4d', '#ffd23f', '#d84373', '#2a9d92', '#7a63e0', '#e05a4a'], P = 'M-13-104h26v40q0 14 13 28 11 12 11 27v90q0 15-15 15h-44q-15 0-15-15V-9q0-15 11-27 13-14 13-28z';
    const pad = K.map((c, i) => { const z = i * Math.PI / 4 + .39; return `<g transform="translate(${(200 + 172 * Math.sin(z)).toFixed(1)} ${(140 - 122 * Math.cos(z)).toFixed(1)})"><rect x="-27" y="-21" width="54" height="54" rx="17" fill="${I}" opacity=".5"/><rect x="-27" y="-27" width="54" height="54" rx="17" fill="${c}" stroke="${I}" stroke-width="5"/><circle cy="-5" r="8" fill="#fff4e6"/><path d="M-14 15q0-14 14-14t14 14z" fill="#fff4e6"/></g>`; }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#0c5a3c"/><stop offset=".3" stop-color="#2fb877"/><stop offset="1" stop-color="#0a5236"/></linearGradient></defs><rect width="${W}" height="${H}" fill="#1c5561"/>
      <g fill="none" stroke="#3a8390" stroke-width="5"><path d="M0-50L70 20 0 90-70 20zM400-50l70 70-70 70-70-70zM0 185l70 70-70 70-70-70zM400 185l70 70-70 70-70-70z" fill="#174651"/></g><g fill="#f6c453"><path d="M0-10l30 30L0 50zM400-10l-30 30 30 30zM0 225l30 30-30 30zM400 225l-30 30 30 30z"/></g>
      <circle cx="206" cy="150" r="112" fill="${I}" opacity=".5"/><circle cx="200" cy="140" r="110" fill="#6d3514" stroke="${I}" stroke-width="5"/><circle cx="200" cy="140" r="98" fill="#cd8443"/><path d="M107 110h186M102 140h196M107 170h186M125 78h150M125 202h150" stroke="#9a5524" stroke-width="3"/>${pad}
      <path d="M200 140L262 64A98 98 0 0 1 294 112z" fill="#e8402c" opacity=".6"/><path d="M200 140L138 216A98 98 0 0 1 106 168z" fill="#1487c4" opacity=".6"/>
      <g transform="translate(207 150) rotate(56) scale(.86)"><path d="${P}" fill="${I}" opacity=".4"/></g><g transform="translate(200 140) rotate(56) scale(.86)"><path d="${P}" fill="url(#${u})" stroke="${I}" stroke-width="6" stroke-linejoin="round"/><path d="M-17-108h34v16h-34z" fill="#ffd23f" stroke="${I}" stroke-width="5"/><path d="M-34 6h68v58h-68z" fill="#fff4dc"/><path d="M-34 10h68v7h-68zM-34 53h68v7h-68z" fill="#e8402c"/><path d="M0 22l13 13L0 48-13 35z" fill="#e8402c"/><path d="M-24-6V86" stroke="#c9ffe2" stroke-width="6" stroke-linecap="round" opacity=".8"/></g></svg>`;
  }
  if (id === 'peyin') {
    /* Peyin Ferması: kənd otlağı, ləkəli inək, ulduzlu peyin yığını, milçəklər və qırmızı əl arabası */
    const I = '#1e140a', pat = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="8" rx="34" ry="9" fill="${I}" opacity=".35"/><path d="M-32 6q-2-12 14-14 2-12 18-12t18 12q16 2 14 14z" fill="#6a4424" stroke="${I}" stroke-width="5" stroke-linejoin="round"/><path d="M-14-8q2-12 16-12" fill="none" stroke="#9a6a3a" stroke-width="4" stroke-linecap="round"/></g>`;
    const fly = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse cx="-5" cy="-4" rx="6" ry="3.5" fill="#fff" opacity=".8"/><ellipse cx="5" cy="-4" rx="6" ry="3.5" fill="#fff" opacity=".8"/><ellipse rx="3.5" ry="5" fill="${I}"/></g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0f2"/><stop offset="1" stop-color="#e8f4d8"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <path d="M0 120l60-52 40 30 70-70 60 56 50-40 70 64 50-24v120H0z" fill="#9ab4b8"/><path d="M140 52l30-24 22 22-18 4-12-6-10 10z M268 64l22-16 18 16-14 2z" fill="#fff"/>
      <path d="M0 150q100-40 200-14t200-10v149H0z" fill="#6fae3c"/><path d="M0 190q120-24 220-6t180-4v95H0z" fill="#5a9a2e"/>
      <g stroke="${I}" stroke-width="5" stroke-linecap="round"><path d="M14 132v58M64 128v58M114 128v58M164 132v58"/><path d="M8 146h162M8 170h162" stroke="#a37a4a" stroke-width="8"/></g>
      <g transform="translate(-30 -26) scale(.92)" stroke="${I}" stroke-width="5" stroke-linejoin="round">
        <path d="M238 104q4-26 44-26h58q30 0 34 26l4 46q0 12-12 12H244q-12 0-12-12z" fill="#fbf7ee"/>
        <path d="M262 92q16-8 24 8-10 14-26 4z M314 84q22-4 28 12-12 18-30 6z M248 132q16-6 22 10-14 12-24 2z M336 128q14-4 20 8-6 12-20 4z" fill="${I}" stroke="none"/>
        <path d="M244 158v52M268 160v52M330 160v52M354 158v52" stroke="${I}" stroke-width="13" stroke-linecap="round"/><path d="M244 158v46M268 160v46M330 160v46M354 158v46" stroke="#fbf7ee" stroke-width="7" stroke-linecap="round"/>
        <path d="M374 98q28-6 30 18l-2 34q-2 12-14 12h-14q-12 0-12-12z" fill="#fbf7ee"/><ellipse cx="392" cy="152" rx="18" ry="13" fill="#f0a6a2"/><circle cx="386" cy="150" r="2.5" fill="${I}"/><circle cx="398" cy="150" r="2.5" fill="${I}"/><circle cx="380" cy="118" r="4" fill="${I}" stroke="none"/>
        <path d="M368 94l-8-14M398 92l8-14" stroke="#e8dcc0" stroke-width="7" stroke-linecap="round"/><path d="M238 108q-16 10-12 40" fill="none" stroke-width="4"/><ellipse cx="306" cy="168" rx="14" ry="9" fill="#f0a6a2"/>
      </g>
      ${pat(150, 178, 1.15)}${pat(215, 192, 0.85)}${pat(96, 196, 0.75)}
      <g font-family="Rubik,Arial,sans-serif" font-weight="900" font-size="24" fill="#ffcf2a" stroke="${I}" stroke-width="4" paint-order="stroke"><text x="114" y="148">★★★</text></g>
      ${fly(132, 128, 20)}${fly(178, 140, -15)}${fly(226, 166, 10)}
      <g transform="translate(-170 -40)" stroke="${I}" stroke-width="5" stroke-linejoin="round"><path d="M210 236l70-4-8 30h-52z" fill="#c8402a"/><path d="M214 234q34-22 62-2" fill="#7a5030"/><circle cx="276" cy="262" r="11" fill="#2a2a2a"/><path d="M212 240l-34 20" stroke-width="7" stroke-linecap="round"/></g>
      <g transform="translate(-60 -40)" stroke="${I}" stroke-width="5" stroke-linecap="round"><path d="M174 120l-28 96" stroke="#a37a4a" stroke-width="8"/><path d="M132 210l26 10-8 24-24-10z" fill="#c8ccd2" stroke-linejoin="round"/></g></svg>`;
  }
  if (id === 'yaris') {
    /* Bakı Yarışı: qürub, üç alov qülləsi, dəniz və Bulvarda qaçan qırmızı maşın */
    const I = '#1a1020', fl = (x, h, w, c) => `<path d="M${x} 214C${x - w} ${214 - h * .45} ${x - w * .7} ${214 - h * .8} ${x + w * .25} ${214 - h}C${x + w * .2} ${214 - h * .7} ${x + w} ${214 - h * .45} ${x + w * .7} 214z" fill="${c}" stroke="${I}" stroke-width="4" stroke-linejoin="round"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3a6b"/><stop offset=".55" stop-color="#d9786a"/><stop offset="1" stop-color="#ffc27a"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <circle cx="318" cy="150" r="30" fill="#ffe2a0" opacity=".9"/><path d="M0 190h400v30H0z" fill="#2c4a63"/><path d="M0 196h400M0 206h400" stroke="#ffd59a" stroke-width="2" opacity=".35"/>
      <path d="M40 214h18v-60h14v60h26v-84h20v84h18v-40h22v40" fill="#5a3f55" opacity=".7"/>
      ${fl(150, 140, 26, '#ff7a1a')}${fl(196, 120, 22, '#ff9a2a')}${fl(236, 104, 19, '#ffb43a')}
      <path d="M0 214h400v61H0z" fill="#33323a"/><path d="M0 214h400" stroke="#f4f1e6" stroke-width="4"/><path d="M0 222h400" stroke="#c8202a" stroke-width="6" stroke-dasharray="22 22"/>
      <path d="M150 275L196 230M250 275L204 230" stroke="#f4f1e6" stroke-width="5" opacity=".7"/>
      <g stroke="${I}" stroke-width="5" stroke-linejoin="round"><path d="M148 262v-22q2-14 18-17l12-14q6-6 16-6h12q10 0 16 6l12 14q16 3 18 17v22z" fill="#d71920"/><path d="M180 212h40l9 13h-58z" fill="#2a3a52"/><path d="M140 222h120v8H140z" fill="#16181b"/></g>
      <path d="M192 206v56M208 206v56" stroke="#f4f4f0" stroke-width="6"/><g fill="#ff2a2a"><rect x="156" y="240" width="22" height="7" rx="2"/><rect x="222" y="240" width="22" height="7" rx="2"/></g>
      <g stroke="${I}" stroke-width="5"><rect x="152" y="256" width="22" height="16" rx="4" fill="#141414"/><rect x="226" y="256" width="22" height="16" rx="4" fill="#141414"/></g></svg>`;
  }
  if (id === 'moyka') {
    /* Moyka: köpüklü maşın, su şırnağı və neon "MOYKA" lövhəsi */
    const I = '#10182a', bub = [[96, 128, 18], [130, 112, 24], [172, 104, 20], [214, 108, 26], [254, 116, 19], [288, 132, 16], [118, 150, 14], [300, 156, 13], [196, 92, 15]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
    const drops = [...Array(14)].map((_, i) => `<path d="M${330 + (i % 3) * 9} ${40 + i * 9}q-${18 + i * 4} ${8 + i} -${40 + i * 7} ${30 + i * 2}"/>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc8ff"/><stop offset="1" stop-color="#1f6fb5"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <rect x="40" y="24" width="320" height="16" rx="4" fill="#e9ecef" opacity=".85"/><path d="M52 40V214M348 40V214" stroke="#e9ecef" stroke-width="10" opacity=".85"/>
      <rect x="128" y="0" width="144" height="26" rx="6" fill="${I}"/><text x="200" y="20" font-size="20" font-weight="900" text-anchor="middle" fill="#38e1ff" font-family="Rubik,Arial,sans-serif" letter-spacing="3">MOYKA</text>
      <path d="M0 214h400v61H0z" fill="#3c3e42"/><path d="M0 246h60M100 246h60M200 246h60M300 246h60" stroke="#f4f1e6" stroke-width="5"/>
      <g stroke="${I}" stroke-width="5" stroke-linejoin="round"><path d="M70 208V170Q72 150 96 146L136 140 168 110Q178 102 196 102H262Q282 102 292 116L314 142Q340 146 342 170V208z" fill="#e8402c"/><path d="M180 116h38v26h-50zM230 116h34q12 0 18 10l10 16h-62z" fill="#b8e6ff"/></g>
      <g stroke="${I}" stroke-width="5"><circle cx="122" cy="208" r="22" fill="#2a2d34"/><circle cx="292" cy="208" r="22" fill="#2a2d34"/></g><circle cx="122" cy="208" r="8" fill="#c9ced4"/><circle cx="292" cy="208" r="8" fill="#c9ced4"/>
      <g fill="#fff" stroke="#cfe9ff" stroke-width="3">${bub}</g><g fill="none" stroke="#e8fbff" stroke-width="4" stroke-linecap="round" opacity=".9">${drops}</g>
      <g transform="translate(352 34) rotate(28)" stroke="${I}" stroke-width="4"><rect x="-8" y="-6" width="16" height="44" rx="4" fill="#f2c230"/><rect x="-5" y="-26" width="10" height="22" fill="#2a2d34"/></g>
      <path d="M60 120l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z" fill="#ffcf4a" stroke="${I}" stroke-width="3"/></svg>`;
  }
  if (id === 'krab') {
    /* Dəniz dibində koloniyasının qarşısında qısqaclarını qaldıran krab */
    const I = '#04202b', leg = s => [[52, 196, 74, 236], [60, 208, 92, 246], [66, 218, 108, 254]].map(p => `<path d="M${200 + s * 40} ${p[1] - 6}Q${200 + s * (p[2] + 14)} ${p[1] - 16} ${200 + s * p[2]} ${p[3]}"/>`).join('');
    const claw = s => `<g transform="translate(${200 + s * 92} 128) scale(${s} 1) rotate(14)"><path d="M-34 52Q-6 44-4 14" fill="none" stroke="${I}" stroke-width="22" stroke-linecap="round"/><path d="M-34 52Q-6 44-4 14" fill="none" stroke="#ff6a3d" stroke-width="13" stroke-linecap="round"/><path d="M-22 14Q-38-26-6-52-10-26 2-14 10-34 30-46 40-8 20 14 0 32-22 14z" fill="#ff6a3d" stroke="${I}" stroke-width="5" stroke-linejoin="round"/><path d="M-18-8Q-18-26-10-36" fill="none" stroke="#ffc39a" stroke-width="5" stroke-linecap="round"/></g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#45c4d6"/><stop offset=".55" stop-color="#0f7ba6"/><stop offset="1" stop-color="#084a6b"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <g fill="#fff" opacity=".13"><path d="M60 0h50L40 230H-30z"/><path d="M190 0h34l-30 230h-60z"/><path d="M300 0h56l30 230h-80z"/></g>
      <path d="M0 210Q90 180 200 196T400 186V275H0z" fill="#d9b06a"/><path d="M0 238Q120 214 230 232T400 226V275H0z" fill="#c2934f"/>
      <g stroke="${I}" stroke-width="5" stroke-linejoin="round"><path d="M262 206Q258 160 320 158T378 206z" fill="#f0c99a"/><path d="M274 166Q276 124 320 122T366 166Q320 180 274 166z" fill="#f7dcb4"/><path d="M288 128Q292 92 320 90T352 128Q320 140 288 128z" fill="#f0c99a"/><path d="M302 96Q304 66 320 64T338 96Q320 104 302 96z" fill="#f7dcb4"/><path d="M304 206q0-28 18-28t18 28z" fill="#3a2030"/><circle cx="320" cy="54" r="9" fill="#e8fbff"/></g>
      <g fill="none" stroke-linecap="round" stroke-width="11"><path d="M46 222V150M46 190L22 160M46 178L70 142" stroke="#ff5f8e"/><path d="M92 214V172M92 196L112 168" stroke="#ffc861"/></g><g fill="#8a5bff"><rect x="372" y="150" width="15" height="66" rx="7"/><rect x="390" y="172" width="13" height="46" rx="6"/></g>
      <g fill="none" stroke="${I}" stroke-width="15" stroke-linecap="round">${leg(1)}${leg(-1)}</g><g fill="none" stroke="#e24f27" stroke-width="7" stroke-linecap="round">${leg(1)}${leg(-1)}</g>${claw(1)}${claw(-1)}
      <g stroke="${I}" stroke-width="5"><path d="M182 160V124M218 160V124" stroke-width="13"/><path d="M182 160V126M218 160V126" stroke="#ff6a3d" stroke-width="6"/><path d="M130 200Q134 148 200 148T270 200Q256 244 200 244T130 200z" fill="#ff6a3d"/><path d="M146 216Q200 240 254 216 240 241 200 241T146 216z" fill="#ffd2a6" stroke="none"/><circle cx="180" cy="116" r="16" fill="#fff"/><circle cx="220" cy="116" r="16" fill="#fff"/></g><circle cx="184" cy="118" r="7" fill="${I}"/><circle cx="216" cy="118" r="7" fill="${I}"/><path d="M182 202q18 16 36 0" fill="none" stroke="${I}" stroke-width="5" stroke-linecap="round"/>
      <g fill="#ffc39a"><circle cx="156" cy="180" r="6"/><circle cx="174" cy="166" r="4"/><circle cx="244" cy="180" r="6"/><circle cx="228" cy="166" r="4"/></g><g fill="none" stroke="#fff" stroke-width="3" opacity=".8"><circle cx="120" cy="60" r="9"/><circle cx="140" cy="34" r="6"/><circle cx="264" cy="40" r="7"/></g></svg>`;
  }
  if (id === 'himalay') {
    /* Günəşli zirvə, dua bayraqları və dostunu iplə çəkən alpinist */
    const I = '#14213a', F = ['#2f6fc4', '#f7f3e8', '#cf3a2f', '#3f9a55', '#eec23a'], fl = Array.from({ length: 13 }, (_, i) => { const x = 10 + i * 30, y = 26 + Math.sin(i / 12 * Math.PI) * 26; return `<path d="M${x} ${y}h22l-2 24h-20z" fill="${F[i % 5]}"/>`; }).join('');
    const man = (c, d) => `<g stroke="${I}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M-7 34l-6 24M8 34l7 23" stroke="${I}" stroke-width="13"/><path d="M-26-2h14v32h-14z" fill="#eec23a"/><path d="M-15-6h30l3 42h-36z" fill="${c}"/><path d="${d}" fill="none" stroke-width="13"/><circle cy="-22" r="16" fill="#e2ac83"/><path d="M-17-24q2-18 18-18t17 18z" fill="${c}"/><path d="M-6-22h22v9H-6z" fill="#3cc6e8"/></g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d7bc9"/><stop offset="1" stop-color="#cfe9f7"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      <path d="M-10 240L70 120l50 50 40-34 60 104z" fill="#8fb2d6"/><path d="M90 250L236 48l170 202z" fill="#5d7598"/><path d="M236 48l170 202H300l-34-86 14-32z" fill="#44597c"/><path d="M236 48l-52 72 22-6 14 22 18-20 20 22 12-14 30 10z" fill="#fff"/>
      <g fill="#fff"><ellipse cx="60" cy="226" rx="90" ry="26"/><ellipse cx="210" cy="240" rx="110" ry="24"/><ellipse cx="350" cy="232" rx="80" ry="22"/></g>
      <path d="M0 24Q200 82 400 24" fill="none" stroke="${I}" stroke-width="3"/>${fl}
      <g stroke="${I}" stroke-width="5" stroke-linejoin="round"><path d="M216 178h150l-16 40H236z" fill="#7d93b8"/><path d="M210 166h162v16H210z" fill="#fff"/><path d="M40 238h96l-12 40H52z" fill="#7d93b8"/><path d="M34 228h108v14H34z" fill="#fff"/></g>
      <path d="M252 126Q190 130 116 150" fill="none" stroke="${I}" stroke-width="8"/><path d="M252 126Q190 130 116 150" fill="none" stroke="#ffcf3a" stroke-width="4"/><g transform="translate(286 110)">${man('#cf3a2f', 'M-8 6l-26 10')}</g><g transform="translate(86 164) rotate(8)">${man('#2f6fc4', 'M8 4l22-18')}</g></svg>`;
  }
  if (id === 'qacis') {
    /* Gecə divarı, projektor işığı və açıq qapıdan sübhə qaçan qəhrəman */
    const I = '#10201d', br = []; for (let y = 0; y < 8; y++) for (let x = -1; x < 11; x++) br.push(`<rect x="${x * 42 + (y % 2) * 21}" y="${70 + y * 21}" width="39" height="18"/>`);
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d6f93"/><stop offset=".62" stop-color="#ffb074"/><stop offset="1" stop-color="#ffe08a"/></linearGradient></defs><rect width="${W}" height="${H}" fill="#0d1830"/>
      <g fill="#dfe8ff"><circle cx="40" cy="24" r="1.6"/><circle cx="96" cy="44" r="1.2"/><circle cx="168" cy="18" r="1.5"/><circle cx="250" cy="38" r="1.2"/><circle cx="300" cy="16" r="1.6"/></g><rect y="66" width="${W}" height="172" fill="#4a2a20"/><g fill="#74402d">${br.join('')}</g>
      <path d="M0 60q12-14 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0" fill="none" stroke="#9aa6a8" stroke-width="2.5"/><path d="M352 34L30 236h150z" fill="#fff0c0" opacity=".26"/><path d="M340 66h44v172h-44z" fill="#33251f"/><path d="M330 14h64v44h-64z" fill="#e2b12f" stroke="${I}" stroke-width="6"/><path d="M322 10h80" stroke="${I}" stroke-width="9"/>
      <path d="M0 236h${W}v40H0z" fill="#2b3432"/><path d="M136 88h128v150H136z" fill="url(#${u})"/><circle cx="200" cy="188" r="25" fill="#fff6b8"/><path d="M136 206q32-16 64-6t64-2v40H136z" fill="#5d4a55"/><path d="M168 276l22-70h20l22 70z" fill="#3a3436"/><path d="M130 82h140v156" fill="none" stroke="${I}" stroke-width="12"/><path d="M130 82v156" stroke="${I}" stroke-width="12"/>
      <path d="M96 82h34v170l-34 10zM304 82h-34v170l34 10z" fill="#5b6a68" stroke="${I}" stroke-width="5"/><path d="M106 88v168M118 88v165M294 88v168M282 88v165" stroke="${I}" stroke-width="4"/>
      <g stroke="${I}" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M201 184l-6 34M194 218l-20 16-14 20M196 218l22 14 2 24" stroke-width="13"/><path d="M200 178l-24 14-4 20M202 178l22 14 14-12" stroke-width="10"/></g><path d="M186 172h30l-6 48h-26z" fill="#e2762f" stroke="${I}" stroke-width="5" stroke-linejoin="round"/><circle cx="204" cy="156" r="14" fill="#d9a77e" stroke="${I}" stroke-width="5"/><path d="M190 154q2-16 16-14t12 12q-14-6-28 2z" fill="${I}"/></svg>`;
  }
  if (id === 'guve') {
    /* Xalça divar, ona qarışmış kukla və çıraqlı güvə */
    const I = '#2b1a2e', rows = [];
    for (let y = 0; y < 9; y++) for (let x = 0; x < 13; x++) { const k = Math.abs((x + 2) % 6 - 3) + Math.abs((y + 1) % 6 - 3); rows.push(`<rect x="${x * 32 - 8}" y="${y * 26}" width="32.5" height="26.5" fill="${['#e8b13c', '#f0e2c0', '#b3312c', '#1f6a66', '#174f52', '#174f52', '#174f52'][k]}"/>`); }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#174f52"/>${rows.join('')}<path d="M-10 206h420v60H-10z" fill="#a8703f" stroke="${I}" stroke-width="5"/>
      <g stroke="${I}" stroke-width="5" stroke-linejoin="round"><path d="M88 92l-6-32 26 20zM152 92l6-32-26 20z" fill="#b3312c"/><path d="M120 76c40 0 52 14 50 40-1 14-7 18-5 32 4 40-4 72-45 72s-49-32-45-72c2-14-4-18-5-32-2-26 10-40 50-40z" fill="#1f6a66"/></g><path d="M120 110l34 40-34 40-34-40z" fill="#b3312c"/><path d="M120 128l19 22-19 22-19-22z" fill="#f0e2c0"/><path d="M120 140l9 10-9 10-9-10z" fill="#e8b13c"/>
      <g fill="${I}"><circle cx="102" cy="104" r="7"/><circle cx="138" cy="104" r="7"/></g><g fill="#fff"><circle cx="104" cy="102" r="2.5"/><circle cx="140" cy="102" r="2.5"/></g>
      <circle cx="222" cy="150" r="62" fill="#ffd873" opacity=".4"/><g stroke="${I}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M292 120c-20-60-70-50-62-14 6 26 40 40 62 34zM308 120c20-60 78-56 72-14-5 28-48 42-72 34z" fill="#d3b482"/><path d="M270 150c0-26 60-26 60 0 4 40-10 64-30 64s-34-24-30-64z" fill="#e6d3ae"/><path d="M272 168h56M274 188h52" fill="none" stroke="#b99a70"/><path d="M282 66q-8-26-26-28M318 66q8-26 26-28" fill="none"/><circle cx="300" cy="96" r="38" fill="#e6d3ae"/><path d="M266 128q34 18 68 0v14q-34 16-68 0z" fill="#27497a"/><path d="M272 160l-40-22" fill="none"/><circle cx="222" cy="150" r="15" fill="#ffd873"/></g>
      <g fill="${I}"><ellipse cx="284" cy="96" rx="12" ry="15"/><ellipse cx="316" cy="96" rx="12" ry="15"/></g><g fill="#fff"><circle cx="280" cy="91" r="4.5"/><circle cx="312" cy="91" r="4.5"/></g></svg>`;
  }
  if (id === 'kart') {
    const CC = ['#e89a0c', '#1d9bd1', '#24a361', '#8b5cf6'], V = ['7', '+2', '3', '9'];
    const card = (x, y, r, k) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-52" y="-75" width="104" height="150" rx="12" fill="#0007" transform="translate(5 7)"/><rect x="-52" y="-75" width="104" height="150" rx="12" fill="#fbf6ea"/><rect x="-45" y="-68" width="90" height="136" rx="9" fill="none" stroke="${CC[k]}" stroke-width="4"/><text y="${V[k].length > 1 ? 18 : 24}" font-size="${V[k].length > 1 ? 54 : 74}" text-anchor="middle" font-weight="800" fill="${CC[k]}" font-family="Arial Rounded MT Bold,Arial,sans-serif">${V[k]}</text><text x="-34" y="-46" font-size="20" font-weight="800" fill="${CC[k]}" font-family="Arial">${V[k]}</text></g>`;
    const wild = `<g transform="translate(300 150) rotate(16)"><rect x="-52" y="-75" width="104" height="150" rx="12" fill="#0007" transform="translate(5 7)"/><rect x="-52" y="-75" width="104" height="150" rx="12" fill="#221b3b" stroke="#fbf6ea" stroke-width="3"/>
      <path d="M0 0V-34A34 34 0 0 1 34 0z" fill="${CC[0]}"/><path d="M0 0H34A34 34 0 0 1 0 34z" fill="${CC[1]}"/><path d="M0 0V34A34 34 0 0 1-34 0z" fill="${CC[2]}"/><path d="M0 0H-34A34 34 0 0 1 0-34z" fill="${CC[3]}"/><circle r="13" fill="#221b3b"/><text y="62" font-size="24" text-anchor="middle" font-weight="800" fill="#fff" font-family="Arial">+4</text></g>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${u}" cx=".5" cy=".45"><stop offset="0" stop-color="#3b2b7a"/><stop offset="1" stop-color="#140f2a"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${u})"/>
      ${card(100, 150, -22, 0)}${card(160, 135, -8, 1)}${card(225, 135, 4, 2)}${wild}</svg>`;
  }
  let tri = ''; for (let i = 0; i < 6; i++) { for (const x of [22 + i * 30, 212 + i * 30]) tri += `<path d="M${x} 18 l15 100 l15 -100z" fill="${i % 2 ? '#f3e2c0' : '#7a1f1f'}"/><path d="M${x} 257 l15 -100 l15 100z" fill="${i % 2 ? '#7a1f1f' : '#f3e2c0'}"/>`; }
  const die = (x, y, r, n) => { const P = { 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n]; return `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-24" y="-24" width="48" height="48" rx="9" fill="#0005" transform="translate(3 5)"/><rect x="-24" y="-24" width="48" height="48" rx="9" fill="#fff"/>${P.map(([a, b]) => `<circle cx="${a * 12}" cy="${b * 12}" r="5" fill="#b3122a"/>`).join('')}</g>`; };
  let st = ''; for (let i = 0; i < 5; i++) st += `<circle cx="37" cy="${36 + i * 24}" r="12" fill="#fafafa" stroke="#999"/>`; for (let i = 0; i < 4; i++) st += `<circle cx="363" cy="${240 - i * 24}" r="12" fill="#222" stroke="#000"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#6b3a17"/><rect x="12" y="10" width="${W - 24}" height="${H - 20}" rx="6" fill="#d9a35c"/><rect x="196" y="10" width="8" height="${H - 20}" fill="#6b3a17"/>${tri}${st}${die(170, 138, -14, 6)}${die(232, 128, 12, 5)}</svg>`;
}

const ico = {
  bulb: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>',
  clock: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  ppl: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><circle cx="17" cy="7" r="2.6"/><path d="M17 13c3 0 5 2 5 5"/></svg>',
  heart: '<svg width="15" height="15" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5C19 15.6 12 20 12 20z" fill="none" stroke="currentColor" stroke-width="2.3"/></svg>',
  pin: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M12 3a6 6 0 0 1 6 6c0 4-6 11-6 11S6 13 6 9a6 6 0 0 1 6-6z"/><circle cx="12" cy="9" r="2"/></svg>',
  lock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
};

function card(id) {
  const g = G[id], s = prof && stat(prof, id), fav = prof && (prof.favs || []).includes(id);
  const pl = String(g.pl).replace(/\s*-\s*/g, '–');
  return `<article class="card" title="${esc(g.desc)}">
    <div class="cover" data-play="${id}">${cover(id)}${g.badge ? `<span class="gbadge">${esc(g.badge)}</span>` : ''}${s && s.played ? `<span class="lvlchip">Səviyyə ${TNT.levelOf(s.xp)}</span>` : ''}
      <div class="glass meta"><span title="Mürəkkəblik">${ico.bulb} ${g.cx}/5</span><span title="Təxmini müddət">${ico.clock} ${g.min} dəq</span><span title="Oyunçu sayı">${ico.ppl} ${pl}</span></div></div>
    <div class="body"><h3 class="gname">${esc(g.name)}</h3>
      <div class="acts"><button class="btn" data-play="${id}">${esc(TXT.playBtn)} ${me ? ico.pin : ico.lock}</button>
      <button class="fav${fav ? ' on' : ''}" data-fav="${id}" aria-label="Sevimlilərə əlavə et" aria-pressed="${!!fav}">${ico.heart}</button></div></div></article>`;
}
function board(rows, game) {
  return `<table><thead><tr><th>#</th><th>Oyunçu</th><th>Səviyyə</th><th>Reytinq</th><th class="hide-sm">Oyun</th><th class="hide-sm">Qələbə</th><th class="hide-xs">XP</th></tr></thead><tbody>
    ${rows.map((u, i) => { const s = game ? stat(u, game) : totals(u), lvl = game ? TNT.levelOf(s.xp) : s.level;
      return `<tr class="${me && me.uid === u.uid ? 'me' : ''}" data-user="${u.uid}"><td class="pos p${i + 1}">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td>
      <td tabindex="0"><div class="pl">${avatar(u, 'sm')}<div>${esc(fullName(u))}<div class="muted small">@${esc(u.nick)}</div></div></div></td>
      <td><span class="badge">★ ${lvl}</span> <span class="muted small hide-sm">${TNT.rankOf(lvl)}</span></td>
      <td>${s.rating}</td><td class="hide-sm">${s.played}</td><td class="hide-sm">${pct(s.wins, s.played)}%</td><td class="hide-xs">${s.xp}</td></tr>`; }).join('')}</tbody></table>`;
}
/* Himalaya dırmanış: zirvəyə çatanlar, ən yaxşı vaxta görə (ən tez bitirən birinci) */
const RACE = { himalay: 'himalay-1' };
async function winners(game) {
  await pushSaves(); const at = new firebase.firestore.FieldPath('saves', RACE[game], 'rec');
  const snap = await db.collection('users').where(at, '>', 0).orderBy(at).limit(100).get();
  return snap.docs.map(d => { const u = Object.assign({ uid: d.id }, d.data()), s = u.saves[RACE[game]]; return { u, sec: +s.rec, won: Math.max(1, s.won | 0), me: !!me && me.uid === d.id }; });
}
const clock = s => { const t = Math.floor(s * 10 + 1e-6), h = Math.floor(t / 36000), m = Math.floor(t % 36000 / 600), p = n => String(n).padStart(2, '0'); return (h ? h + ':' + p(m) : m) + ':' + p(Math.floor(t % 600 / 10)) + ',' + t % 10; };
const raceBoard = rows => `<table><thead><tr><th>#</th><th>Oyunçu</th><th>Ən yaxşı vaxt</th><th class="hide-xs">Zirvə sayı</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.me ? 'me' : ''}" data-user="${r.u.uid}"><td class="pos p${i + 1}">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td>
  <td tabindex="0"><div class="pl">${avatar(r.u, 'sm')}<div>${esc(fullName(r.u))}<div class="muted small">@${esc(r.u.nick)}</div></div></div></td><td><b>${clock(r.sec)}</b></td><td class="hide-xs">${r.won}</td></tr>`).join('')}</tbody></table>`;
/* Oyunun içindəki "Qaliblər" siyahısı buradan oxuyur */
/* Oyunlar oyunçunun nikneymini və profil şəklini buradan götürür */
window.TNTMe = () => prof ? { nick: prof.nick, avatar: prof.avatar || '' } : null;
window.TNTWinners = async game => { if (!me || !RACE[game]) throw new Error('login'); return (await winners(game)).map(r => ({ name: fullName(r.u) || '@' + r.u.nick, sec: r.sec, won: r.won, me: r.me })); };
const needLogin = what => `<div class="panel empty">${ico.lock}<h2>${what} üçün daxil olun</h2><p>Qeydiyyat pulsuzdur və bir dəqiqə çəkir.</p>
  <button class="btn" data-auth="reg">Pulsuz qeydiyyat</button> <button class="btn ghost" data-auth="login">Daxil ol</button></div>`;

/* ---------- views ---------- */
/* Axtarış diakritikasız da işləsin: "nerd" → "Nərd" */
const fold = s => String(s).toLocaleLowerCase('az').replace(/[əışğçöü]/g, c => ({ 'ə': 'e', 'ı': 'i', 'ş': 's', 'ğ': 'g', 'ç': 'c', 'ö': 'o', 'ü': 'u' }[c]));
const found = () => { const q = fold($('#q').value.trim()); return IDS.filter(id => !q || fold(G[id].name + ' ' + G0[id].name).includes(q)); };
const NONE = '<div class="empty" style="grid-column:1/-1">Bu adda oyun tapılmadı.</div>';
const CATS = {
  board: ['Lövhə', ['sahmat', 'sashki', 'nerd', 'xo', 'dord', 'ucbucaq', 'ludo']],
  cards: ['Kart', ['kart', 'poker', 'solitaire']],
  tiles: ['Daş və loto', ['domino', 'okey', 'loto']],
  cue: ['Bilyard', ['bilyard', 'rus', 'snuker']],
  dice: ['Zər', ['zer', 'qutu', 'nerd', 'ludo']],
  puzzle: ['Tapmaca', ['qacis', 'durna', 'sudoku', 'reqem', 'solitaire']],
  arcade: ['Arkada', ['oilrot', 'peyin', 'yaris', 'moyka', 'gece', 'adi', 'kelle', 'patrul', 'dino', 'tennis', 'mafia', 'butulka', 'krab', 'himalay', 'qacis', 'guve', 'xaker', 'toplan', 'koz', 'futbol', 'eseb']]
};
let gCat = 'all';
async function vHome(el) {
  const q = $('#q').value.trim(), list = found(), HOME = 12;
  if (q) { el.innerHTML = `<div class="sec"><h2>Axtarış: ${esc(q)}</h2><span class="muted">${list.length} oyun</span></div><div class="cards">${list.map(card).join('') || NONE}</div>`; return; }
  const recent = ((prof && prof.recent) || []).filter(id => IDS.includes(id));
  const fresh = IDS.slice().sort((a, b) => G[b].added - G[a].added);   // ən yeni oyun birinci
  const t = id => { const s = stat(prof, id); return `<div class="tile" data-play="${id}" role="button" tabindex="0">${cover(id)}<div class="tname">${esc(G[id].name)}<small>${s.played ? `Səviyyə ${TNT.levelOf(s.xp)} · ${s.rating} reytinq` : 'Davam et'}</small></div></div>`; };
  const cat = (href, name, ids) => ids.length ? `<a class="cat" href="${href}"><span class="ccov">${ids.slice(0, 3).map(id => `<i>${cover(id)}</i>`).join('')}</span><b>${name}</b><small>${ids.length} oyun</small></a>` : '';
  const S = {
    hero: () => me ? '' : `<section class="hero"><div><h1>${esc(TXT.heroTitle)}</h1>
      <p>${esc(TXT.heroText)}</p>
      <div class="hb2"><button class="btn big" data-auth="reg">${esc(TXT.heroBtn)}</button><button class="btn ghost big" data-auth="login">Daxil ol</button></div></div>
      <div class="herocards">${fresh.slice(0, 3).map(id => `<div>${cover(id)}</div>`).join('')}</div></section>`,
    cats: () => `<div class="sec"><h2>${esc(sect('cats').title)}</h2><a href="#/oyunlar" class="btn ghost xs">${esc(TXT.allGames)}</a></div>
      <div class="catgrid">${Object.keys(CATS).map(k => cat('#/oyunlar/' + k, CATS[k][0], CATS[k][1].filter(id => IDS.includes(id)))).join('')}${cat('#/oyunlar/online', 'Dostlarla', IDS.filter(id => !G[id].solo && !/^\s*1\s*$/.test(G[id].pl)))}</div>`,
    news: () => `<div class="sec mt"><h2>${esc(sect('news').title)}</h2></div>
      <div class="cards">${fresh.slice(0, HOME).map(card).join('') || NONE}</div>
      ${IDS.length > HOME ? `<div style="text-align:center;margin-top:20px"><a class="btn ghost" href="#/oyunlar">${esc(TXT.allGames)} (${IDS.length})</a></div>` : ''}`,
    replay: () => recent.length ? `<div class="sec mt"><h2>${esc(sect('replay').title)}</h2></div>
      <div class="recents">${recent.map(t).join('')}</div>` : '',
    top: () => `<div class="sec mt"><h2>${esc(sect('top').title)}</h2><a href="#/reytinq" class="btn ghost xs">Bütün reytinq</a></div><div class="panel" id="topP"><div class="empty">Yüklənir…</div></div>`
  };
  el.innerHTML = SECTS.filter(x => x.on !== false).map(x => S[x.id]()).join('');
  if (!$('#topP')) return;
  if (!me) { $('#topP').innerHTML = '<div class="empty">Reytinqi görmək üçün daxil olun.<br><br><button class="btn ghost" data-auth="login">Daxil ol</button></div>'; return; }
  const snap = await db.collection('users').orderBy('totalXp', 'desc').limit(5).get();
  const rows = snap.docs.map(d => Object.assign({ uid: d.id }, d.data())).filter(u => u.totalXp > 0);
  if ($('#topP')) $('#topP').innerHTML = rows.length ? board(rows) : '<div class="empty">Reytinqdə hələ heç kim yoxdur. İlk qələbəni siz qazanın!</div>';
}
function vGames(el, arg) {
  gCat = arg && (CATS[arg] || arg === 'fav' || arg === 'online') ? arg : 'all';
  const favs = ((prof && prof.favs) || []).filter(id => IDS.includes(id));
  const cats = [['all', 'Hamısı'], ...(favs.length ? [['fav', '♥ Sevimlilər']] : []), ...Object.keys(CATS).map(k => [k, CATS[k][0]]), ['online', 'Dostlarla']];
  if (!cats.some(c => c[0] === gCat)) gCat = 'all';
  const list = found().filter(id => gCat === 'all' || (gCat === 'fav' ? favs.includes(id) : gCat === 'online' ? !G[id].solo : CATS[gCat][1].includes(id)));
  el.innerHTML = `<div class="sec"><h2>${esc(TXT.allGames)}</h2><span class="muted">${list.length} oyun</span></div>
    <div class="catbar" role="group" aria-label="Oyun növü">${cats.map(([k, n]) => `<button data-cat="${k}" class="${gCat === k ? 'on' : ''}" aria-pressed="${gCat === k}">${n}</button>`).join('')}</div>
    <div class="cards">${list.map(card).join('') || NONE}</div>`;
  keepTab(el);
}
/* Üfüqi sürüşən tablarda seçilmiş düymə görünən yerdə qalsın */
function keepTab(el) { const b = el.querySelector('.catbar .on,.tabs .on'); if (b) b.parentNode.scrollLeft = b.offsetLeft - (b.parentNode.clientWidth - b.offsetWidth) / 2; }
let rTab = 'all';
async function vRating(el) {
  if (!me) { el.innerHTML = needLogin('Reytinqi görmək'); return; }
  el.innerHTML = `<div class="sec"><h2>Reytinq</h2><span class="muted hide-sm">Yalnız bota və ya onlayn rəqibə qarşı oyunlar nəzərə alınır</span></div>
    <div class="tabs">${[['all', 'Ümumi'], ...IDS.map(id => [id, G[id].name])].map(([k, n]) => `<button data-tab="${k}" class="${rTab === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>
    <div class="panel" id="rP"><div class="empty">Yüklənir…</div></div>`;
  keepTab(el);
  if (RACE[rTab]) { const g = rTab, w = await winners(g); if (rTab === g && $('#rP')) $('#rP').innerHTML = w.length ? raceBoard(w) : '<div class="empty">Zirvəyə hələ heç kim çatmayıb. Birinci siz olun.</div>'; return; }
  const qy = rTab === 'all' ? db.collection('users').orderBy('totalXp', 'desc') : db.collection('users').orderBy(`games.${rTab}.rating`, 'desc');
  const snap = await qy.limit(100).get();
  const rows = snap.docs.map(d => Object.assign({ uid: d.id }, d.data())).filter(u => rTab === 'all' ? u.totalXp > 0 : stat(u, rTab).played);
  if ($('#rP')) $('#rP').innerHTML = rows.length ? board(rows, rTab === 'all' ? null : rTab) : '<div class="empty">Bu oyunda hələ nəticə yoxdur.</div>';
}
function levels(u) {
  return `<div class="glvl">${ORDER.filter(id => !G[id].hidden || stat(u, id).played).map(id => { const s = stat(u, id), L = TNT.levelOf(s.xp), a = TNT.xpFor(L), b = TNT.xpFor(L + 1);
    return `<div class="panel gl"><div class="mini">${cover(id)}</div><div class="x"><div class="row"><h4>${esc(G[id].name)}</h4><span class="badge">★ ${L}</span></div>
      <div class="bar"><i style="width:${pct(s.xp - a, b - a)}%"></i></div>
      <div class="row"><span>${s.xp - a}/${b - a} XP · ${TNT.rankOf(L)}</span><span>${s.rating} reytinq</span></div>
      <div class="row"><span>${s.played ? `${s.played} oyun · ${s.wins} qələbə` : 'Hələ oynanılmayıb'}</span>${u.uid === (me && me.uid) ? `<button class="btn xs" data-play="${id}">Oyna</button>` : ''}</div></div></div>`; }).join('')}</div>`;
}
function headCard(u, extra) {
  const t = totals(u);
  return `<div class="panel prof">${avatar(u, 'xl')}<div class="pinfo"><h1>${esc(fullName(u))}</h1><div class="muted">@${esc(u.nick)} · ${TNT.rankOf(t.level)}${isOnline(u) ? ' · <span class="online">onlayn</span>' : ''}</div>
    <div class="prow"><span class="badge">Ümumi səviyyə ${t.level}</span>${extra || ''}</div></div>
    <div class="stats"><div><b>${t.rating}</b><small>Reytinq</small></div><div><b>${t.played}</b><small>Oyun</small></div><div><b>${t.wins}</b><small>Qələbə</small></div><div><b>${pct(t.wins, t.played)}%</b><small>Qələbə faizi</small></div></div></div>`;
}
const RES = { win: 'Qələbə', loss: 'Məğlubiyyət', draw: 'Heç-heçə' }, LV = ['asan', 'orta', 'çətin'];
async function history(uid) {
  const snap = await db.collection('users/' + uid + '/history').orderBy('t', 'desc').limit(15).get();
  const hist = snap.docs.map(d => d.data());
  return hist.length ? `<table><thead><tr><th>Oyun</th><th>Nəticə</th><th class="hide-sm">Rəqib</th><th>Reytinq</th><th>XP</th><th class="hide-sm">Tarix</th></tr></thead><tbody>${hist.map(x => `<tr><td>${esc(G[x.g] ? G[x.g].name : x.g)}</td>
    <td class="r-${x.r}">${RES[x.r]}</td><td class="muted hide-sm">${x.m === 'bot' ? 'Bot · ' + (LV[x.l] || 'orta') : 'Onlayn oyunçu'}</td>
    <td>${x.dR >= 0 ? '+' : ''}${x.dR}</td><td>+${x.xp}</td><td class="muted hide-sm">${x.t ? x.t.toDate().toLocaleString('az') : ''}</td></tr>`).join('')}</tbody></table>`
    : '<div class="empty">Hələ oyun oynanılmayıb.</div>';
}
/* Ən çox oynanılanlar: oyun vaxtına görə; vaxt sayılmamış köhnə oyunlar oyun sayına görə sonda gəlir */
const playTime = sec => { const m = Math.round(sec / 60); if (m < 1) return '1 dəqiqədən az'; const h = Math.floor(m / 60); return m < 60 ? m + ' dəqiqə' : h + ' saat' + (m % 60 ? ' ' + m % 60 + ' dəq' : ''); };
function mostPlayed(u) {
  const L = ORDER.filter(id => G[id]).map(id => { const t = (u.time || {})[id] || {}, solo = t.solo || 0, online = t.online || 0; return { id, sec: solo + online, n: Math.max(t.n || 0, stat(u, id).played || 0) }; })
    .filter(x => x.sec > 0 || x.n > 0).sort((a, b) => b.sec - a.sec || b.n - a.n).slice(0, 5);
  const mine = me && u.uid === me.uid, max = L.length && L[0].sec;
  return `<div class="sec mt"><h2>Ən çox oynanılanlar</h2></div>` + (L.length ? `<ol class="mostp">${L.map((x, i) => `<li class="panel"><div class="mcov">${cover(x.id)}<b class="mrank">${i + 1}</b></div>
      <div class="mx"><h4>${esc(G[x.id].name)}</h4><div class="mt1">${x.sec ? playTime(x.sec) : 'Vaxt qeydə alınmayıb'}</div><div class="bar"><i style="width:${max ? pct(x.sec, max) : 0}%"></i></div><div class="muted small">${x.n} dəfə oynanılıb</div>
      ${mine && !G[x.id].hidden ? `<button class="btn xs" data-play="${x.id}">Oyna</button>` : ''}</div></li>`).join('')}</ol>`
    : `<div class="panel empty">${mine ? 'Hələ oyun oynamamısınız. Oynadıqca ən sevimli oyunlarınız burada görünəcək.' : 'Bu oyunçu hələ oyun oynamayıb.'}</div>`);
}
async function vProfile(el) {
  if (!me || !prof) { el.innerHTML = needLogin('Profilinizi görmək'); if (me) askProfile(); return; }
  const u = Object.assign({ uid: me.uid }, prof);
  el.innerHTML = headCard(u) + mostPlayed(u) + `
    <div class="sec mt"><h2>Profil məlumatları</h2></div>
    <div class="pgrid">
      <form class="panel form" id="pForm">
        <h3>Şəxsi məlumatlar</h3>
        <div class="avedit">${avatar(u, 'xl')}<div><label class="btn ghost xs" for="pAv">Şəkil seç</label><input type="file" id="pAv" accept="image/*" hidden>
          ${u.avatar ? '<button type="button" class="btn ghost xs danger" id="pAvDel">Şəkli sil</button>' : ''}<div class="muted small">JPG/PNG, avtomatik kiçildilir</div></div></div>
        <div class="two"><div><label for="pFirst">Ad</label><input id="pFirst" value="${esc(u.first)}" required maxlength="30"></div>
        <div><label for="pLast">Soyad</label><input id="pLast" value="${esc(u.last)}" required maxlength="30"></div></div>
        <label for="pNick">Nikneym</label><input id="pNick" value="${esc(u.nick)}" required maxlength="20">
        <div class="err" id="pErr"></div><button class="btn">Yadda saxla</button>
      </form>
      <form class="panel form" id="sForm">
        <h3>Hesab təhlükəsizliyi</h3>
        <label for="sEmail">E-poçt</label><input id="sEmail" type="email" value="${esc(me.email)}" autocomplete="email">
        <label for="sNew">Yeni şifrə <span class="muted small">(dəyişmək istəmirsinizsə boş qoyun)</span></label><input id="sNew" type="password" autocomplete="new-password">
        <label for="sCur">Cari şifrə <span class="muted small">(təsdiq üçün)</span></label><input id="sCur" type="password" autocomplete="current-password" required>
        <div class="err" id="sErr"></div><button class="btn">Dəyişiklikləri təsdiqlə</button>
      </form>
    </div>
    <div class="sec mt"><h2>Oyunlar üzrə səviyyələr</h2></div>${levels(u)}
    <div class="sec mt"><h2>Son oyunlar</h2></div><div class="panel" id="hP"><div class="empty">Yüklənir…</div></div>`;
  $('#pAv').onchange = e => setAvatar(e.target.files[0]);
  if ($('#pAvDel')) $('#pAvDel').onclick = () => saveProfile({ avatar: FV.delete() }, 'Şəkil silindi');
  $('#pForm').onsubmit = async e => {
    e.preventDefault(); $('#pErr').textContent = '';
    try { await updateInfo($('#pFirst').value, $('#pLast').value, $('#pNick').value); toast('Məlumatlar yadda saxlanıldı'); }
    catch (err) { $('#pErr').textContent = errText(err); }
  };
  $('#sForm').onsubmit = async e => {
    e.preventDefault(); $('#sErr').textContent = '';
    try {
      await me.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(me.email, $('#sCur').value));
      const msgs = [];
      if ($('#sNew').value) { if ($('#sNew').value.length < 6) throw new Error('Yeni şifrə ən azı 6 simvoldan ibarət olmalıdır.'); await me.updatePassword($('#sNew').value); msgs.push('Şifrə dəyişdi.'); }
      const em = $('#sEmail').value.trim();
      if (em && em !== me.email) { await me.verifyBeforeUpdateEmail(em); msgs.push(em + ' ünvanına təsdiq linki göndərildi — linki açdıqdan sonra e-poçt dəyişəcək.'); }
      $('#sCur').value = ''; $('#sNew').value = '';
      toast(msgs.length ? 'Hazırdır' : 'Dəyişiklik yoxdur', msgs.join(' '));
    } catch (err) { $('#sErr').textContent = errText(err); }
  };
  $('#hP').innerHTML = await history(me.uid);
}
async function vUser(el, uid) {
  if (!me) { el.innerHTML = needLogin('Oyunçunun profilini görmək'); return; }
  if (uid === me.uid) { location.hash = '#/profil'; return; }
  delete people[uid]; const u = await user(uid);
  if (!u) { el.innerHTML = '<div class="panel empty">Oyunçu tapılmadı.</div>'; return; }
  el.innerHTML = headCard(u, friendBtn(uid)) + mostPlayed(u) + `<div class="sec mt"><h2>Oyunlar üzrə səviyyələr</h2></div>${levels(u)}
    <div class="sec mt"><h2>Son oyunlar</h2></div><div class="panel" id="hP"><div class="empty">Yüklənir…</div></div>`;
  $('#hP').innerHTML = await history(uid);
}
function friendState(uid) { return friends.find(f => f.users.includes(uid)); }
function friendBtn(uid) {
  const f = friendState(uid);
  if (!f) return `<button class="btn xs" data-addf="${uid}">+ Dost əlavə et</button>`;
  if (f.status === 'accepted') return `<span class="badge teal">✓ Dostsunuz</span><button class="btn xs" data-invite="${uid}">Oyuna dəvət et</button><button class="btn ghost xs" data-unf="${f.id}">Dostlardan sil</button>`;
  if (f.to === me.uid) return `<button class="btn xs" data-acc="${f.id}">Dostluğu qəbul et</button><button class="btn ghost xs" data-unf="${f.id}">Rədd et</button>`;
  return `<span class="badge gray">Sorğu göndərilib</span><button class="btn ghost xs" data-unf="${f.id}">Ləğv et</button>`;
}
async function vFriends(el) {
  if (!me) { el.innerHTML = needLogin('Dostlarınızı görmək'); return; }
  const acc = friends.filter(f => f.status === 'accepted'), inc = friends.filter(f => f.status === 'pending' && f.to === me.uid), out = friends.filter(f => f.status === 'pending' && f.from === me.uid);
  const other = f => f.users.find(x => x !== me.uid);
  await Promise.all(friends.map(f => user(other(f))));
  const row = (f, btns) => { const u = people[other(f)]; if (!u) return ''; return `<div class="frow">${avatar(u)}<div class="fi" data-user="${u.uid}"><b>${esc(fullName(u))}</b><span class="muted small">@${esc(u.nick)} · ★ ${totals(u).level} · ${isOnline(u) ? '<span class="online">onlayn</span>' : 'oflayn'}</span></div><div class="fb">${btns(u)}</div></div>`; };
  el.innerHTML = `<div class="sec"><h2>Dostlar</h2></div>
    <div class="pgrid">
      <div class="panel"><h3>Oyunçu axtar</h3><input id="fq" class="inp" placeholder="Nikneym yazın…" autocomplete="off"><div id="fRes" class="flist"></div></div>
      <div class="panel"><h3>Gələn sorğular ${inc.length ? `<span class="badge">${inc.length}</span>` : ''}</h3><div class="flist">${inc.map(f => row(f, () => `<button class="btn xs" data-acc="${f.id}">Qəbul et</button><button class="btn ghost xs" data-unf="${f.id}">Rədd et</button>`)).join('') || '<div class="muted">Yeni sorğu yoxdur.</div>'}</div>
        ${out.length ? `<h3 class="mt">Göndərilən sorğular</h3><div class="flist">${out.map(f => row(f, () => `<button class="btn ghost xs" data-unf="${f.id}">Ləğv et</button>`)).join('')}</div>` : ''}</div>
    </div>
    <div class="sec mt"><h2>Dostlarım (${acc.length})</h2></div>
    <div class="panel"><div class="flist">${acc.sort((a, b) => isOnline(people[other(b)]) - isOnline(people[other(a)])).map(f => row(f, u => `<button class="btn xs" data-invite="${u.uid}">Oyuna dəvət et</button><button class="btn ghost xs" data-unf="${f.id}" title="Dostlardan sil" aria-label="Dostlardan sil">✕</button>`)).join('') || '<div class="empty">Hələ dostunuz yoxdur. Yuxarıda nikneymlə axtarın və dostluq sorğusu göndərin.</div>'}</div></div>`;
  let tm = 0;
  $('#fq').oninput = () => { clearTimeout(tm); tm = setTimeout(searchPeople, 250); };
}
async function searchPeople() {
  const q = $('#fq').value.trim().toLowerCase().replace(/^@/, ''), box = $('#fRes');
  if (q.length < 2) { box.innerHTML = ''; return; }
  const snap = await db.collection('users').orderBy('nickLower').startAt(q).endAt(q + '\uf8ff').limit(10).get();
  const us = snap.docs.map(d => Object.assign({ uid: d.id }, d.data())).filter(u => u.uid !== me.uid);
  us.forEach(u => people[u.uid] = u);
  box.innerHTML = us.map(u => `<div class="frow">${avatar(u)}<div class="fi" data-user="${u.uid}"><b>${esc(fullName(u))}</b><span class="muted small">@${esc(u.nick)} · ★ ${totals(u).level}</span></div><div class="fb">${friendBtn(u.uid)}</div></div>`).join('') || '<div class="muted">Heç kim tapılmadı.</div>';
}

/* ---------- player ---------- */
/* Üfüqi telefon ekranına sığmayan oyunlar: telefonu çevirməyi xahiş edirik */
const SIDEWAYS = ['eseb', 'koz', 'yaris'];   // enli səhnəli oyunlar: şaquli telefonda çox kiçik görünür
function openPlayer(id, suffix) {
  room = null;
  pullSaves(); TNT_track(id); startSession(id, suffix);
  const s = stat(prof, id), el = document.createElement('div'); el.className = 'player'; el.id = 'player';
  el.innerHTML = `<div class="pbar"><a class="btn ghost xs" id="pBack" href="#/" aria-label="Oyundan çıx">← <span class="lbl">Geri</span></a><span class="t">${esc(G[id].name)}</span>
    ${G[id].solo ? '' : '<button class="btn xs" id="pInv">👥 Dəvət et</button>'}
    <span class="sp"><span class="badge" id="pLvl">★ ${TNT.levelOf(s.xp)}</span> <span id="pRt">${s.rating} reytinq</span>${document.fullscreenEnabled ? '<button id="pFs" aria-label="Tam ekran" title="Tam ekran"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button>' : ''}</span></div>
    <div class="vbar" hidden></div>
    <div class="pload" role="status"><i></i>${esc(G[id].name)} yüklənir…</div>
    <iframe data-src="${id}/${suffix ? esc(suffix) : ''}" title="${esc(G[id].name)}" allow="clipboard-write; fullscreen; autoplay; web-share"></iframe>`;
  if (SIDEWAYS.includes(id)) {
    const r = document.createElement('div'); r.className = 'rot';
    r.innerHTML = '<svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="10" rx="2.2"/><path d="M18.5 11v2"/></svg><b>Telefonu yana çevirin</b><span>Bu oyunun səhnəsi enlidir, yana çevriləndə daha böyük görünür.</span><button class="btn ghost xs" type="button">Belə davam et</button>';
    r.querySelector('button').onclick = () => r.remove(); el.appendChild(r);
  }
  document.body.appendChild(el); document.body.classList.add('playing');
  const loaded = () => { const l = el.querySelector('.pload'); if (l) l.remove(); };
  turnReady.then(() => { const f = el.querySelector('iframe'); if (!el.isConnected) return; f.addEventListener('load', loaded); setTimeout(loaded, 20000); f.contentWindow.location.replace(new URL(f.dataset.src, location.href.split('#')[0])); });
}
function closePlayer() { TNTVoice.leave(); TNTRelay.stop(); endSession(); if (saveT) pushSaves(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); const p = $('#player'); if (p) { p.remove(); inviteQueue = null; } document.body.classList.remove('playing'); room = null; }
function TNT_track(id) {
  if (!prof) return;
  const recent = [id, ...(prof.recent || []).filter(x => x !== id)].slice(0, 6);
  prof.recent = recent; db.doc('users/' + me.uid).update({ recent }).catch(() => {});
}
/* ---------- oyun vaxtı: plays/{id} + users.time.<oyun>.{solo,online} ----------
   solo = tək (bota qarşı və ya bir cihazda), online = dostlarla onlayn otaqda */
function startSession(g, suffix) {
  endSession(); if (!me) return;
  sess = { g, ref: db.collection('plays').doc(), mode: suffix ? 'online' : 'solo', acc: 0, last: Date.now(), vis: !document.hidden, created: false };
  sess.iv = setInterval(() => flushSession(false), 60000);
}
function accum() {
  if (!sess) return; const now = Date.now();
  if (sess.vis) sess.acc += Math.min(now - sess.last, 90000) / 1000;
  sess.last = now; sess.vis = !document.hidden;
}
function flushSession(final) {
  const s = sess; if (!s || !me) return; accum();
  const sec = Math.min(120, Math.floor(s.acc)); s.acc -= sec;
  if (!s.created && sec < (final ? 5 : 1)) return;
  const m = s.mode, ur = db.doc('users/' + me.uid);
  if (!s.created) {
    s.created = true;
    s.ref.set({ uid: me.uid, g: s.g, mode: m, sec, solo: m === 'solo' ? sec : 0, online: m === 'online' ? sec : 0, start: FV.serverTimestamp(), end: FV.serverTimestamp() }).catch(e => console.warn(e));
    ur.update({ ['time.' + s.g + '.n']: FV.increment(1) }).catch(() => {});
  } else if (sec > 0) s.ref.update({ sec: FV.increment(sec), [m]: FV.increment(sec), mode: m, end: FV.serverTimestamp() }).catch(e => console.warn(e));
  if (sec > 0) ur.update({ ['time.' + s.g + '.' + m]: FV.increment(sec), timeTotal: FV.increment(sec) }).catch(() => {});
}
function endSession() { if (!sess) return; flushSession(true); clearInterval(sess.iv); sess = null; }
document.addEventListener('visibilitychange', () => { accum(); if (document.hidden) flushSession(false); });
addEventListener('pagehide', () => flushSession(false));

function platformLink(game, suffix) { return location.origin + location.pathname + '#/oyna/' + game + (suffix ? '/' + encodeURIComponent(suffix) : ''); }

async function openInviteModal(preselect) {
  const acc = friends.filter(f => f.status === 'accepted').map(f => f.users.find(x => x !== me.uid));
  await Promise.all(acc.map(user));
  const inPlayer = !!$('#player'), game = inPlayer ? location.hash.split('/')[2] : null;
  let h = `<h3>Dostunuzu dəvət edin</h3>`;
  if (!inPlayer) {
    h += `<p class="muted">Oyunu seçin. Oyun açılacaq — orada <b>onlayn otaq yaradın</b>, dəvət dostunuza avtomatik göndəriləcək.</p>
      <div class="gpick">${IDS.filter(id => !G[id].solo).map(id => `<button class="gp" data-gpick="${id}">${cover(id)}<span>${esc(G[id].name)}</span></button>`).join('')}</div>`;
  } else if (!room) {
    h += `<p class="muted">Əvvəlcə oyunda <b>onlayn otaq yaradın</b> ("Otaq yarat", "Onlayn oyun yarat" və s.). Dostunuzu indi seçsəniz, otaq yaranan kimi dəvət avtomatik göndəriləcək.</p>`;
  } else {
    h += `<p class="muted">Otaq hazırdır. Dostunuz dəvəti platformada bildiriş kimi görəcək.</p>
      <div class="linkrow"><input class="inp" readonly value="${esc(platformLink(room.game, room.suffix))}" id="invLink"><button class="btn xs" id="cpLink">Linki kopyala</button></div>`;
  }
  if (inPlayer) h += `<div class="flist">${acc.map(uid => { const u = people[uid]; if (!u) return ''; const q = inviteQueue === uid;
      return `<div class="frow">${avatar(u)}<div class="fi"><b>${esc(fullName(u))}</b><span class="muted small">@${esc(u.nick)} · ${isOnline(u) ? '<span class="online">onlayn</span>' : 'oflayn'}</span></div><div class="fb"><button class="btn xs" data-sendinv="${uid}">${q ? 'Gözləyir…' : 'Dəvət göndər'}</button></div></div>`; }).join('')
    || '<div class="empty">Hələ dostunuz yoxdur. <a href="#/dostlar">Dost tapın</a></div>'}</div>`;
  modal(h);
  if (preselect && !inPlayer) $('#mBox').dataset.pre = preselect;
  if ($('#cpLink')) $('#cpLink').onclick = () => { const ok = () => { $('#cpLink').textContent = 'Kopyalandı ✓'; }; navigator.clipboard.writeText($('#invLink').value).then(ok, () => { $('#invLink').select(); document.execCommand('copy'); ok(); }); };
}
async function sendInvite(to) {
  if (!room) { inviteQueue = to; toast('Otaq yaranan kimi dəvət göndəriləcək', 'Oyunda onlayn otaq yaradın.'); closeModal(); return; }
  try {
    await db.collection('invites').add({ from: me.uid, fromNick: prof.nick, fromName: fullName(prof), to, game: room.game, suffix: room.suffix, t: FV.serverTimestamp() });
    const u = people[to]; toast('Dəvət göndərildi', (u ? '@' + u.nick : 'Dost') + ' → ' + G[room.game].name);
  } catch (e) { toast('Dəvət göndərilmədi', errText(e)); }
  inviteQueue = null; closeModal();
}

/* ---------- ötürücü server (TURN): config/turn, admin paneldən yazılır ---------- */
/* Mətn: ya hesabın API linki, ya da xidmətin verdiyi ünvan + istifadəçi adı + şifrə (istənilən formada) */
async function parseTurn(text) {
  text = String(text || '').trim(); if (!text) return [];
  const api = text.match(/https:\/\/[^\s"'`]+\/turn\/credentials\?apiKey=[^\s"'`)]+/i);
  if (api) { const r = await fetch(api[0]); if (!r.ok) throw new Error('API linki cavab vermədi (' + r.status + ')'); const j = await r.json(); return cleanTurn(Array.isArray(j) ? j : j.iceServers || []); }
  const pick = re => { const m = text.match(re); return m ? m[1] : ''; };
  const username = pick(/user\s?(?:name)?["']?\s*[:=]?\s*["']?([^\s"',;]+)/i), credential = pick(/(?:credential|password|pass|şifrə)["']?\s*[:=]?\s*["']?([^\s"',;]+)/i);
  let urls = text.match(/turns?:[a-z0-9.-]+(?::\d+)?(?:\?transport=(?:tcp|udp))?/gi) || [];
  if (!urls.length) urls = (text.match(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)+:\d+/gi) || []).flatMap(h => ['turn:' + h, 'turn:' + h + '?transport=tcp']);
  return cleanTurn([{ urls: [...new Set(urls)], username, credential }]);
}
function cleanTurn(a) {
  return a.map(s => ({ urls: [].concat(s.urls || s.url || []).filter(u => /^turns?:/.test(u)), username: String(s.username || ''), credential: String(s.credential || '') })).filter(s => s.urls.length && s.username && s.credential);
}
try { window.TNT_TURN = JSON.parse(localStorage.getItem('tnt.turn')) || []; } catch (e) { window.TNT_TURN = []; }
const turnReady = Promise.race([new Promise(r => setTimeout(r, 4000)), db.doc('config/turn').get().then(async d => {
  window.TNT_TURN = await parseTurn(d.exists ? d.data().text : ''); localStorage.setItem('tnt.turn', JSON.stringify(window.TNT_TURN));
}).catch(e => console.warn('turn', e))]);

/* ---------- modal ---------- */
function modal(html) { $('#mBox').classList.remove('xwide'); $('#mBox').innerHTML = `<button type="button" class="x" data-close aria-label="Bağla">×</button>` + html; delete $('#mBox').dataset.pre; $('#modal').classList.add('on'); }
function closeModal() { if ($('#mBox').dataset.pre) { inviteQueue = null; delete $('#mBox').dataset.pre; } $('#modal').classList.remove('on'); }   // oyun seçilməyibsə, dəvət növbədə qalmasın

/* ---------- auth ---------- */
let aMode = 'reg';
/* Hesab yaranıb, amma profil yazılmayıb (qeydiyyat zamanı internet kəsilib): ad və nikneymi tamamlat */
function askProfile() { openAuth('reg'); aMode = 'fin'; $('#aT').textContent = 'Profilinizi tamamlayın'; $('#aSub').textContent = 'Hesabınız var, yalnız ad və nikneym qalıb.'; $('#aGo').textContent = 'Yadda saxla'; $('#aSw').innerHTML = ''; finRow(true); }
const finRow = h => { $('#aPassRow').hidden = h || aMode === 'forgot'; $('#aEmail').hidden = h; document.querySelector('label[for=aEmail]').hidden = h; };
async function finish() {
  const first = $('#aFirst').value.trim(), last = $('#aLast').value.trim(), nick = $('#aNick').value.trim(), nl = nick.toLowerCase();
  if (first.length < 2 || last.length < 2) throw new Error('Ad və soyad ən azı 2 hərfdən ibarət olmalıdır.');
  if (!/^[A-Za-z0-9_.]{3,20}$/.test(nick)) throw new Error('Nikneym 3–20 simvoldan ibarət olmalıdır: latın hərfləri, rəqəmlər, _ və .');
  await db.runTransaction(async tx => {
    const nr = db.doc('nicks/' + nl);
    if ((await tx.get(db.doc('users/' + me.uid))).exists) return;   // profil əslində var, sadəcə yüklənməmişdi
    if ((await tx.get(nr)).exists) throw new Error('Bu nikneym artıq tutulub. Başqasını seçin.');
    tx.set(nr, { uid: me.uid });
    tx.set(db.doc('users/' + me.uid), { first, last, nick, nickLower: nl, created: FV.serverTimestamp(), lastSeen: FV.serverTimestamp(), totalXp: 0, games: {}, favs: [], recent: [] });
  });
  await loadProfile(me); listen(); if (afterLogin) { const h = afterLogin; afterLogin = null; location.hash = h; } route(); return 'Xoş gəldiniz, ' + first + '!';
}
function openAuth(m) {
  aMode = m; const r = m === 'reg', f = m === 'forgot';
  $('#aT').innerHTML = r ? 'Qeydiyyat <span class="free">PULSUZ</span>' : f ? 'Şifrəni bərpa et' : 'Daxil ol';
  $('#aSub').textContent = r ? 'Oynamaq, reytinq və dostlar üçün hesab yaradın.' : f ? 'E-poçtunuza şifrəni bərpa etmək üçün link göndərəcəyik.' : 'Xoş gəldiniz! Hesabınıza daxil olun.';
  document.querySelectorAll('.regonly').forEach(x => x.hidden = !r);
  finRow(false);
  $('#aGo').textContent = r ? 'Qeydiyyatdan keç' : f ? 'Link göndər' : 'Daxil ol';
  $('#aPass').autocomplete = r ? 'new-password' : 'current-password';
  $('#aSw').innerHTML = r ? 'Hesabınız var? <button type="button" data-auth="login">Daxil ol</button>'
    : f ? '<button type="button" data-auth="login">Girişə qayıt</button>'
    : 'Hesabınız yoxdur? <button type="button" data-auth="reg">Pulsuz qeydiyyat</button> · <button type="button" data-auth="forgot">Şifrəni unutmusunuz?</button>';
  $('#aErr').textContent = ''; $('#auth').classList.add('on'); setTimeout(() => (r ? $('#aFirst') : $('#aEmail')).focus(), 50);
}
async function register() {
  const first = $('#aFirst').value.trim(), last = $('#aLast').value.trim(), nick = $('#aNick').value.trim(), email = $('#aEmail').value.trim(), pass = $('#aPass').value;
  if (first.length < 2 || last.length < 2) throw new Error('Ad və soyad ən azı 2 hərfdən ibarət olmalıdır.');
  if (!/^[A-Za-z0-9_.]{3,20}$/.test(nick)) throw new Error('Nikneym 3–20 simvoldan ibarət olmalıdır: latın hərfləri, rəqəmlər, _ və .');
  if (pass.length < 6) throw new Error('Şifrə ən azı 6 simvoldan ibarət olmalıdır.');
  const nl = nick.toLowerCase();
  if ((await db.doc('nicks/' + nl).get()).exists) throw new Error('Bu nikneym artıq tutulub. Başqasını seçin.');
  registering = true;
  let cred;
  try { cred = await auth.createUserWithEmailAndPassword(email, pass); } catch (e) { registering = false; throw e; }
  try {
    await db.runTransaction(async tx => {
      const nr = db.doc('nicks/' + nl);
      if ((await tx.get(nr)).exists) throw new Error('Bu nikneym artıq tutulub. Başqasını seçin.');
      tx.set(nr, { uid: cred.user.uid });
      tx.set(db.doc('users/' + cred.user.uid), { first, last, nick, nickLower: nl, created: FV.serverTimestamp(), lastSeen: FV.serverTimestamp(), totalXp: 0, games: {}, favs: [], recent: [] });
    });
  } catch (e) { registering = false; await cred.user.delete().catch(() => {}); throw e; }
  await cred.user.updateProfile({ displayName: nick }).catch(() => {});
  await loadProfile(cred.user);
  registering = false; me = cred.user; listen(); $('#boot').hidden = true;
  if (afterLogin) { const h = afterLogin; afterLogin = null; location.hash = h; } route();
  return 'Xoş gəldiniz, ' + first + '!';
}
async function updateInfo(first, last, nick) {
  first = first.trim(); last = last.trim(); nick = nick.trim();
  if (first.length < 2 || last.length < 2) throw new Error('Ad və soyad ən azı 2 hərfdən ibarət olmalıdır.');
  if (!/^[A-Za-z0-9_.]{3,20}$/.test(nick)) throw new Error('Nikneym 3–20 simvoldan ibarət olmalıdır: latın hərfləri, rəqəmlər, _ və .');
  const nl = nick.toLowerCase(), ur = db.doc('users/' + me.uid);
  await db.runTransaction(async tx => {
    if (nl !== prof.nickLower) {
      const nr = db.doc('nicks/' + nl);
      if ((await tx.get(nr)).exists) throw new Error('Bu nikneym artıq tutulub.');
      tx.set(nr, { uid: me.uid }); tx.delete(db.doc('nicks/' + prof.nickLower));
    }
    tx.update(ur, { first, last, nick, nickLower: nl });
  });
  Object.assign(prof, { first, last, nick, nickLower: nl }); syncNames(); renderAcct(); route();
}
async function saveProfile(upd, msg) {
  try { await db.doc('users/' + me.uid).update(upd); await loadProfile(me); toast(msg); route(); }
  catch (e) { toast('Alınmadı', errText(e)); }
}
function setAvatar(file) {
  if (!file) return;
  if (!/^image\//.test(file.type)) { toast('Şəkil faylı seçin'); return; }
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const S = 192, c = document.createElement('canvas'); c.width = c.height = S;
    const k = Math.max(S / img.width, S / img.height), w = img.width * k, h = img.height * k;
    c.getContext('2d').drawImage(img, (S - w) / 2, (S - h) / 2, w, h); URL.revokeObjectURL(url);
    saveProfile({ avatar: c.toDataURL('image/jpeg', .85) }, 'Profil şəkli yeniləndi');
  };
  img.onerror = () => toast('Şəkil oxunmadı');
  img.src = url;
}
function syncNames() { if (prof) ['moyka-name', 'guve-name', 'futbol-name', 'himalay-name', 'krab-name', 'butulka-name', 'mafia-name', 'tennis-name', 'dino-name', 'patrul-name', 'kelle-name', 'adi-name', 'gece-name', 'sahmatName', 'sashkiName', 'nerd-name', 'dom.name', 'b8name', 'kart-name', 'okey-name', 'poker-name', 'xo-name', 'loto-name', 'ludo-name', 'qutu-name', 'dord-name', 'ucbucaq-name', 'reqem-name', 'sudoku-name', 'zer-name', 'koz-name', 'toplan-name'].forEach(k => { try { localStorage.setItem(k, prof.nick); } catch (e) {} }); }

async function loadProfile(u) {
  const d = await db.doc('users/' + u.uid).get();
  prof = d.exists ? d.data() : null; if (prof) people[u.uid] = Object.assign({ uid: u.uid }, prof);
  syncNames();
  const a = await db.doc('admins/' + u.uid).get().catch(() => null); isAdmin = !!(a && a.exists);
  if (prof && u.email) db.doc('priv/' + u.uid).set({ email: u.email }, { merge: true }).catch(() => {});
}

/* ---------- oyunların öz irəliləyişi (level, rekord) hesabda saxlanılır: users.saves ----------
   Oyunlar bunu localStorage-də saxlayır, yəni yalnız bir cihazda. Platforma onu hesabdakı nüsxə ilə
   birləşdirir (ən yaxşı nəticə qalır), ona görə bütün cihazlarda eyni level görünür. */
const minT = (a, b) => a && b ? Math.min(a, b) : a || b || 0;
const durnaScore = s => (s.g || 0) * 1e4 + (s.done ? 9000 : (s.ch | 0) * 1000 + ['clues', 'ded', 'talked', 'seen', 'asked'].reduce((n, k) => n + (s[k] || []).length, 0));
/* Köz Karvanı: keçilmiş səviyyələr; siyahısı olmayan köhnə yaddaşda açıq səviyyədən əvvəlkilər keçilmiş sayılır */
const kozDone = s => Array.isArray(s.done) ? s.done : Array.from({ length: s.end ? 10 : Math.max(0, (s.open | 0) - 1) }, (_, i) => i);
const SAVES = {
  /* Durna Yuvası: ən son başlanan oyun, eyni oyundursa ən irəli getmişi qalır */
  'durna-yuvasi-1': { json: true, merge: (a, b) => Object.assign({}, durnaScore(a) > durnaScore(b) ? a : b, { won: Math.max(a.won | 0, b.won | 0) }) },
  /* Köz Karvanı: ən irəli səviyyə və hər səviyyədə ən çox qığılcım; dil, səs, oyunçu sayı bu cihazdakı kimi qalır */
  'koz-karvani': { json: true, merge: (a, b) => Object.assign({}, b, a, { open: Math.max(a.open | 0, b.open | 0, 1), end: Math.max(a.end | 0, b.end | 0),
    done: kozDone(a).concat(kozDone(b)).filter((x, i, l) => l.indexOf(x) === i).sort((x, y) => x - y),
    best: Array.from({ length: Math.max((a.best || []).length, (b.best || []).length) }, (_, i) => Math.max((a.best || [])[i] | 0, (b.best || [])[i] | 0)) }) },
  /* Toplan və Məstan: ən irəli səviyyə, yığılmış ulduzlar (bitlər) və ən yaxşı vaxtlar; seçimlər bu cihazdakı kimi qalır */
  'toplan-mestan': { json: true, merge: (a, b) => { const at = (o, k, i) => +((o[k] || [])[i]) || 0, n = Math.max((a.st || []).length, (b.st || []).length), all = f => Array.from({ length: n }, (_, i) => f(i));
    return Object.assign({}, b, a, { open: Math.max(a.open | 0, b.open | 0, 1), st: all(i => at(a, 'st', i) | at(b, 'st', i)), tm: all(i => { const x = at(a, 'tm', i), y = at(b, 'tm', i); return x && y ? Math.min(x, y) : x || y; }) }); } },
  /* Xaker: missiya ulduzları, avadanlıq və qazanılan pul (qalıq oyunda hesablanır); səs bu cihazdakı kimi qalır */
  'xaker-1': { json: true, merge: (a, b) => { const x = a.stars || [], y = b.stars || [], u = a.up || {}, v = b.up || {};
    return Object.assign({}, b, a, { stars: Array.from({ length: Math.max(x.length, y.length) }, (_, i) => Math.max(x[i] | 0, y[i] | 0)), earned: Math.max(a.earned | 0, b.earned | 0),
      up: Object.fromEntries(['speed', 'proxy', 'emp', 'help'].map(k => [k, Math.max(u[k] | 0, v[k] | 0)])) }); } },
  /* Türmədən Qaçış: eyni qaçışdırsa ən irəli getmişi, yoxsa ən son başlanan; neçə dəfə qaçıldığı itmir */
  'qacis-1': { json: true, merge: (a, b) => Object.assign({}, !a.seed ? b : !b.seed ? a : a.seed === b.seed ? ((a.n | 0) >= (b.n | 0) ? a : b) : (a.at || 0) >= (b.at || 0) ? a : b, { won: Math.max(a.won | 0, b.won | 0) }) },
  /* Himalaya dırmanış: ən son yazılan ekspedisiyanın düşərgəsi, ən böyük rekord, zirvə sayı və ən yaxşı vaxt */
  'himalay-1': { json: true, merge: (a, b) => { const x = +a.at || 0, y = +b.at || 0, p = a.run || {}, q = b.run || {}, same = p.id && p.id === q.id; return Object.assign({}, x > y || x === y && (a.camp | 0) >= (b.camp | 0) ? a : b, same ? { camp: Math.max(a.camp | 0, b.camp | 0), run: (+p.time || 0) >= (+q.time || 0) ? p : q } : {}, { best: Math.max(+a.best || 0, +b.best || 0), won: Math.max(a.won | 0, b.won | 0), rec: minT(+a.rec || 0, +b.rec || 0) }); } },
  /* Krab Koloniyası: ən çox oynanılmış (saniyə ilə) koloniya bütöv qalır */
  'dino-1': { json: true, merge: (a, b) => (+a.n || 0) >= (+b.n || 0) ? a : b },
  'patrul-1': { json: true, merge: (a, b) => (+a.n || 0) >= (+b.n || 0) ? a : b },
  'gece-1': { json: true, merge: (a, b) => { const best = { ...(a.best || {}) }; Object.entries(b.best || {}).forEach(([k, v]) => { best[k] = best[k] ? Math.min(best[k], v) : v; }); return { done: [...new Set([...(a.done || []), ...(b.done || [])])].sort((x, y) => x - y), best, won: Math.max(a.won | 0, b.won | 0) }; } },
  'krab-1': { json: true, merge: (a, b) => (+a.n || 0) >= (+b.n || 0) ? a : b },
  /* Moyka: ən çox oynanılmış (saniyə ilə) biznes bütöv qalır */
  'moyka-1': { json: true, merge: (a, b) => (+a.n || 0) >= (+b.n || 0) ? a : b },
  'moyka-2': { json: true, merge: (a, b) => (+a.n || 0) >= (+b.n || 0) ? a : b },
  /* Bakı Yarışı: ayarlar ən çox oynanılandan, rekord dövrələr ən kiçik, qələbələr ən çox */
  'peyin-1': { json: true, merge: (a, b) => (+a.n || 0) >= (+b.n || 0) ? a : b },
  'yaris-1': { json: true, merge: (a, b) => { const best = { ...(b.best || {}) }; Object.entries(a.best || {}).forEach(([k, v]) => { best[k] = best[k] ? Math.min(best[k], v) : v; }); return Object.assign({}, (+a.n || 0) >= (+b.n || 0) ? a : b, { best, wins: Math.max(a.wins | 0, b.wins | 0), n: Math.max(a.n | 0, b.n | 0) }); } },
  eseb30: { json: true, merge: (a, b) => ({ max: Math.max(a.max | 0, b.max | 0), max2: Math.max(a.max2 | 0, b.max2 | 0), deaths: Math.max(a.deaths | 0, b.deaths | 0),
    done: [...new Set([...(a.done || []), ...(b.done || [])])].sort((x, y) => x - y) }) }
};
[0, 1, 2].forEach(i => { SAVES['sol-best-' + i] = { merge: minT }; SAVES['sol-wins-' + i] = { merge: Math.max }; });
[3, 4, 5].forEach(i => { SAVES['reqem-best-' + i] = { merge: minT }; });
[0, 1, 2, 3].forEach(i => { SAVES['sudoku-best-' + i] = { merge: minT }; });
const HALF = ['sol-save', 'reqem-save', 'sudoku-save'];   // yarımçıq oyunlar: yalnız bu cihazda, amma hesaba bağlı
function localSave(k) {
  try { const v = localStorage.getItem(k); if (v === null) return null; if (!SAVES[k].json) return +v || 0; const o = JSON.parse(v); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
}
/* Verilmiş hesab nüsxəsini bu cihazdakı ilə birləşdirir */
function mergedSaves(cloud) {
  const out = Object.assign({}, cloud);
  Object.keys(SAVES).forEach(k => { const l = localSave(k), c = out[k]; if (l || c) out[k] = SAVES[k].json ? SAVES[k].merge(l || {}, c || {}) : SAVES[k].merge(l || 0, c || 0); });
  return out;
}
const canon = o => JSON.stringify(Object.keys(o || {}).sort().map(k => { const v = o[k]; return [k, v && typeof v === 'object' ? Object.keys(v).sort().map(x => [x, v[x]]) : v]; }));
/* Hesab → cihaz. Cihazda başqa oyunçunun irəliləyişi qalıbsa, əvvəlcə silinir */
function pullSaves() {
  if (!me || !prof) return;
  try {
    const owner = localStorage.getItem('tnt.saveUid');
    if (owner && owner !== me.uid) [...Object.keys(SAVES), ...HALF].forEach(k => localStorage.removeItem(k));
    localStorage.setItem('tnt.saveUid', me.uid);
    const m = mergedSaves(prof.saves);
    Object.keys(m).forEach(k => {
      if (!SAVES[k]) return;
      const v = SAVES[k].json ? JSON.stringify(Object.assign({}, localSave(k), m[k])) : String(m[k]);
      if (localStorage.getItem(k) !== v) localStorage.setItem(k, v);
    });
    if (canon(m) !== canon(prof.saves)) pushSaves();
  } catch (e) { console.warn(e); }
}
/* Cihaz → hesab */
let saveT = 0, saveBusy = null;
function pushSaves() {
  clearTimeout(saveT); saveT = 0;
  if (!me || !prof || localStorage.getItem('tnt.saveUid') !== me.uid) return Promise.resolve();
  const ur = db.doc('users/' + me.uid), run = () => db.runTransaction(async tx => {
    const cur = (await tx.get(ur)).data(), m = mergedSaves(cur.saves);
    if (canon(m) !== canon(cur.saves)) tx.update(ur, { saves: m });
  }).catch(e => console.warn('saves', e));
  return saveBusy = (saveBusy || Promise.resolve()).then(run);
}
/* Oyun (iframe) irəliləyişi yazanda bu pəncərəyə "storage" hadisəsi gəlir */
addEventListener('storage', e => { if (SAVES[e.key] && e.newValue && !saveT) saveT = setTimeout(pushSaves, 1500); });
addEventListener('online', () => { if (me && prof) pushSaves(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) pushSaves(); });

/* Səviyyə, reytinq və irəliləyiş başqa cihazda dəyişəndə burada da dərhal yenilənsin */
const scoreKey = p => JSON.stringify([canon(p.games), p.totalXp, p.nick, p.first, p.last, (p.avatar || '').length]);
function onProfile(d) {
  if (!d.exists || !me || d.id !== me.uid) return;
  const old = prof || {}; prof = d.data(); people[me.uid] = Object.assign({ uid: me.uid }, prof);
  if (canon(old.saves) !== canon(prof.saves)) pullSaves();
  if (scoreKey(old) === scoreKey(prof)) return;
  renderAcct();
  if ($('#player')) { const s = stat(prof, location.hash.split('/')[2]); $('#pLvl').textContent = '★ ' + TNT.levelOf(s.xp); $('#pRt').textContent = s.rating + ' reytinq'; return; }
  const r = location.hash.split('/')[1] || '', typing = [...document.querySelectorAll('#view input')].some(i => i.value !== i.defaultValue || i === document.activeElement);
  if (['', 'home', 'oyunlar', 'reytinq', 'profil'].includes(r) && !typing) route();
}

/* ---------- live listeners: friends, invites, presence ---------- */
function listen() {
  unsubs.forEach(f => f()); unsubs = [];
  if (!me) { friends = []; invites = []; renderBell(); return; }
  pullSaves();
  unsubs.push(db.doc('users/' + me.uid).onSnapshot(onProfile, e => console.warn(e)));
  let first = true;
  unsubs.push(db.collection('friends').where('users', 'array-contains', me.uid).onSnapshot(s => {
    const prev = friends; friends = s.docs.map(d => Object.assign({ id: d.id }, d.data()));
    if (!first) s.docChanges().forEach(async ch => {
      const f = ch.doc.data(), o = await user(f.users.find(x => x !== me.uid));
      if (ch.type === 'added' && f.status === 'pending' && f.to === me.uid && o) toast('Yeni dostluq sorğusu', '@' + o.nick + ' sizə dostluq sorğusu göndərdi', `<button class="btn xs" data-acc="${ch.doc.id}">Qəbul et</button><a class="btn ghost xs" href="#/dostlar">Bax</a>`);
      if (ch.type === 'modified' && f.status === 'accepted' && f.from === me.uid && o) toast('Dostluq qəbul edildi', '@' + o.nick + ' artıq dostunuzdur');
    });
    first = false; renderBell();
    const r = location.hash.split('/')[1];
    if (['dostlar', 'u'].includes(r) && !$('#modal').classList.contains('on')) route();
  }, e => console.warn(e)));
  let firstI = true;
  unsubs.push(db.collection('invites').where('to', '==', me.uid).onSnapshot(s => {
    const now = Date.now();
    invites = s.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(i => !i.t || now - i.t.toMillis() < 3600000);
    s.docs.filter(d => d.data().t && now - d.data().t.toMillis() >= 3600000).forEach(d => d.ref.delete().catch(() => {}));
    s.docChanges().forEach(ch => { if (ch.type === 'added' && (!firstI || (ch.doc.data().t && now - ch.doc.data().t.toMillis() < 120000))) { const i = ch.doc.data();
      toast('Oyuna dəvət!', `@${i.fromNick} sizi ${G[i.game] ? G[i.game].name : ''} oynamağa çağırır`, `<button class="btn xs" data-join="${ch.doc.id}">Qoşul</button><button class="btn ghost xs" data-decl="${ch.doc.id}">İmtina et</button>`); } });
    firstI = false; renderBell();
  }, e => console.warn(e)));
  const beat = () => { if (me) db.doc('users/' + me.uid).update({ lastSeen: FV.serverTimestamp() }).catch(() => {}); };
  beat(); const iv = setInterval(beat, 60000); unsubs.push(() => clearInterval(iv));
}
function renderBell() {
  const n = invites.length + friends.filter(f => f.status === 'pending' && f.to === (me && me.uid)).length;
  const b = $('#bellN'); if (b) { b.textContent = n; b.hidden = !n; }
}
async function openBell() {
  const inc = friends.filter(f => f.status === 'pending' && f.to === me.uid);
  await Promise.all([...inc.map(f => user(f.from)), ...invites.map(i => user(i.from))]);
  modal(`<h3>Bildirişlər</h3><div class="flist">
    ${invites.map(i => { const u = people[i.from]; return `<div class="frow">${avatar(u)}<div class="fi"><b>Oyuna dəvət · ${esc(G[i.game] ? G[i.game].name : i.game)}</b><span class="muted small">@${esc(i.fromNick)}</span></div><div class="fb"><button class="btn xs" data-join="${i.id}">Qoşul</button><button class="btn ghost xs" data-decl="${i.id}">İmtina et</button></div></div>`; }).join('')}
    ${inc.map(f => { const u = people[f.from]; return u ? `<div class="frow">${avatar(u)}<div class="fi"><b>Dostluq sorğusu</b><span class="muted small">${esc(fullName(u))} · @${esc(u.nick)}</span></div><div class="fb"><button class="btn xs" data-acc="${f.id}">Qəbul et</button><button class="btn ghost xs" data-unf="${f.id}">Rədd et</button></div></div>` : ''; }).join('')}
    ${!invites.length && !inc.length ? '<div class="empty">Yeni bildiriş yoxdur.</div>' : ''}</div>`);
}

/* ---------- results from games ---------- */
async function onResult(d) {
  if (!me || !prof || !G[d.game] || !['bot', 'online'].includes(d.mode)) return;
  const ur = db.doc('users/' + me.uid);
  try {
    const out = await db.runTransaction(async tx => {
      const cur = (await tx.get(ur)).data(), s = stat(cur, d.game);
      const opp = d.mode === 'bot' ? BOT_ELO[Math.max(0, Math.min(2, d.level | 0))] : 1200;
      const score = d.result === 'win' ? 1 : d.result === 'draw' ? .5 : 0;
      const dR = Math.round(K * (score - 1 / (1 + Math.pow(10, (opp - s.rating) / 400))));
      const xp = (d.result === 'win' ? 30 : d.result === 'draw' ? 15 : 8) + (d.mode === 'online' ? 10 : (d.level | 0) * 5);
      const before = TNT.levelOf(s.xp);
      const ns = { xp: s.xp + xp, rating: Math.max(100, s.rating + dR), played: s.played + 1, wins: s.wins + (d.result === 'win'), draws: s.draws + (d.result === 'draw'), losses: s.losses + (d.result === 'loss') };
      tx.update(ur, { ['games.' + d.game]: ns, totalXp: (cur.totalXp || 0) + xp });
      tx.set(ur.collection('history').doc(), { g: d.game, r: d.result, m: d.mode, l: d.level | 0, dR, xp, t: FV.serverTimestamp() });
      return { dR, xp, ns, up: TNT.levelOf(ns.xp) > before };
    });
    await loadProfile(me);
    const L = TNT.levelOf(out.ns.xp);
    toast(RES[d.result] + ' · ' + G[d.game].name, `${out.dR >= 0 ? '+' : ''}${out.dR} reytinq (${out.ns.rating}) · +${out.xp} XP${out.up ? ' · 🎉 Yeni səviyyə: ' + L : ''}`);
    if ($('#pLvl')) { $('#pLvl').textContent = '★ ' + L; $('#pRt').textContent = out.ns.rating + ' reytinq'; }
  } catch (e) { toast('Nəticə yazılmadı', errText(e)); }
}
addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data) return;
  if (e.data.type === 'tnt-result') { onResult(e.data); if (sess && e.data.mode === 'online') sess.mode = 'online'; }
  if (e.data.type === 'tnt-net' && $('#player') && !netWarned) { netWarned = true; setTimeout(() => { netWarned = false; }, 30000); toast('Dostunuzla əlaqə qurulmur', 'Yenidən cəhd olunur. Alınmasa, hər ikiniz səhifəni yeniləyin.'); }
  if (e.data.type === 'tnt-voice' && $('#player') && e.source === $('#player iframe').contentWindow) { if (e.data.room && prof) TNTVoice.join(e.data.room, prof.nick); else TNTVoice.leave(); }
  if (e.data.type === 'tnt-room' && $('#player')) {
    room = { game: e.data.game, suffix: e.data.suffix };
    if (sess) { accum(); flushSession(false); sess.mode = 'online'; }
    if ($('#pInv')) $('#pInv').classList.add('ready');
    if (inviteQueue) sendInvite(inviteQueue);
  }
});

/* ---------- router ---------- */
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/'), r = parts[0];
  document.body.dataset.r = r || 'home';
  document.querySelectorAll('a[data-r]').forEach(a => { const on = a.dataset.r === (r || 'home'); a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (r === 'oyna' && G[parts[1]]) {
    if (me && !prof) { afterLogin = location.hash; closePlayer(); renderView('home'); askProfile(); return; }
    if (!me) { afterLogin = location.hash; closePlayer(); renderView('home'); openAuth('reg'); toast('Oynamaq üçün daxil olun', 'Qeydiyyat pulsuzdur.'); return; }
    if (G[parts[1]].hidden && !isAdmin) { toast('Bu oyun müvəqqəti olaraq əlçatan deyil'); location.hash = '#/'; return; }
    if ($('#player') && $('#player').dataset.h === location.hash) return;
    closePlayer(); openPlayer(parts[1], parts[2] ? decodeURIComponent(parts[2]) : ''); $('#player').dataset.h = location.hash; return;
  }
  closePlayer(); renderView(r, parts[1]);
}
function renderView(r, arg) {
  const el = $('#view'), v = { '': vHome, home: vHome, oyunlar: vGames, reytinq: vRating, profil: vProfile, dostlar: vFriends, u: vUser, admin: window.vAdmin }[r || ''] || vHome;
  Promise.resolve(v(el, arg)).catch(e => { el.innerHTML = `<div class="panel empty">Xəta: ${esc(errText(e))}</div>`; console.error(e); });
  renderAcct();
}
function renderAcct() {
  const a = $('#acct');
  if (!me || !prof) { a.innerHTML = `<button class="btn ghost" data-auth="login">Daxil ol</button>`; $('#bell').hidden = true; return; }
  $('#bell').hidden = false;
  const t = totals(prof);
  a.innerHTML = `<button class="avbtn" id="avb" aria-label="Hesab menyusu">${avatar(Object.assign({}, prof, { lastSeen: { toMillis: () => Date.now() } }))}</button>
    <div class="menu" id="menu"><div class="who"><b>${esc(fullName(prof))}</b><small>@${esc(prof.nick)} · Səviyyə ${t.level} · ${t.rating} reytinq</small></div>
    ${isAdmin ? '<a href="#/admin" class="adm">⚙ Admin paneli</a>' : ''}<a href="#/profil">Profilim</a><a href="#/dostlar">Dostlar</a><a href="#/reytinq">Reytinq</a><button id="out">Çıxış</button></div>`;
}

/* ---------- events ---------- */
$('#aForm').onsubmit = async e => {
  e.preventDefault(); $('#aErr').textContent = ''; $('#aGo').disabled = true;
  try {
    let msg;
    if (aMode === 'reg') msg = await register();
    else if (aMode === 'fin') msg = await finish();
    else if (aMode === 'forgot') { await auth.sendPasswordResetEmail($('#aEmail').value.trim()); toast('Link göndərildi', 'E-poçtunuzu yoxlayın.'); openAuth('login'); return; }
    else { const c = await auth.signInWithEmailAndPassword($('#aEmail').value.trim(), $('#aPass').value); await loadProfile(c.user); msg = 'Salam, ' + (prof ? prof.first : '') + '!'; }
    $('#auth').classList.remove('on'); $('#aPass').value = '';
    toast(msg, aMode === 'reg' ? 'Hesab yaradıldı. İndi oyunlar, reytinq və dostlar açıqdır.' : '');
  } catch (err) { $('#aErr').textContent = errText(err); }
  finally { $('#aGo').disabled = false; }
};
$('#auth').addEventListener('click', e => { if (e.target.id === 'auth' || e.target.closest('#aX')) $('#auth').classList.remove('on'); });
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

document.addEventListener('click', async e => {
  const t = e.target.closest('[data-play],[data-fav],[data-auth],[data-tab],[data-user],[data-addf],[data-acc],[data-unf],[data-invite],[data-sendinv],[data-gpick],[data-join],[data-decl],[data-close],[data-cat],#dark,#avb,#out,#bell,#pInv,#pFs,#aEye,#pBack,#pLeave');
  if (!t) { $('#menu') && $('#menu').classList.remove('on'); return; }
  const ds = t.dataset;
  if (ds.close !== undefined) return closeModal();
  if (ds.auth) { e.preventDefault(); return openAuth(ds.auth); }
  if (ds.play) { if (!me) { afterLogin = '#/oyna/' + ds.play; return openAuth('reg'); } location.hash = '#/oyna/' + ds.play; return; }
  if (ds.fav) {
    if (!me) return openAuth('reg');
    const favs = prof.favs || [], i = favs.indexOf(ds.fav); if (i < 0) favs.push(ds.fav); else favs.splice(i, 1);
    prof.favs = favs; db.doc('users/' + me.uid).update({ favs }).catch(() => {}); return route();
  }
  if (ds.tab) { rTab = ds.tab; return route(); }
  if (ds.cat) { location.replace('#/oyunlar' + (ds.cat === 'all' ? '' : '/' + ds.cat)); return; }
  if (t.id === 'aEye') { const p = $('#aPass'), show = p.type === 'password'; p.type = show ? 'text' : 'password'; t.textContent = show ? 'Gizlət' : 'Göstər'; t.setAttribute('aria-pressed', show); return; }
  if (t.id === 'pFs') { if (document.fullscreenElement) document.exitFullscreen(); else $('#player').requestFullscreen().catch(() => {}); return; }
  if (ds.user && !e.target.closest('button')) { closeModal(); location.hash = '#/u/' + ds.user; return; }
  if (ds.addf) {
    t.disabled = true;
    try { await db.doc('friends/' + pairId(me.uid, ds.addf)).set({ users: [me.uid, ds.addf], from: me.uid, to: ds.addf, status: 'pending', t: FV.serverTimestamp() }); toast('Dostluq sorğusu göndərildi'); }
    catch (err) { toast('Göndərilmədi', errText(err)); t.disabled = false; } return;
  }
  if (ds.acc) { try { await db.doc('friends/' + ds.acc).update({ status: 'accepted', t: FV.serverTimestamp() }); toast('Dostluq qəbul edildi'); if ($('#modal').classList.contains('on')) openBell(); } catch (err) { toast('Alınmadı', errText(err)); } return; }
  if (ds.unf) { try { await db.doc('friends/' + ds.unf).delete(); if ($('#modal').classList.contains('on')) openBell(); } catch (err) { toast('Alınmadı', errText(err)); } return; }
  if (ds.invite) { inviteQueue = ds.invite; return openInviteModal(ds.invite); }
  if (ds.gpick) { const pre = inviteQueue; closeModal(); location.hash = '#/oyna/' + ds.gpick; inviteQueue = pre;
    const u = people[pre]; toast('Onlayn otaq yaradın', `Otaq yaranan kimi ${u ? '@' + u.nick : 'dost'} dəvəti avtomatik alacaq.`); return; }
  if (ds.sendinv) return sendInvite(ds.sendinv);
  if (ds.join) {
    const i = invites.find(x => x.id === ds.join); closeModal(); t.closest('.toast') && t.closest('.toast').remove();
    if (!i) { const d = await db.doc('invites/' + ds.join).get().catch(() => null); if (!d || !d.exists) return toast('Dəvət artıq etibarsızdır'); Object.assign(t, { _i: d.data() }); }
    const inv = i || t._i; db.doc('invites/' + ds.join).delete().catch(() => {});
    const to = '#/oyna/' + inv.game + '/' + encodeURIComponent(inv.suffix || '');
    if (location.hash === to) { closePlayer(); route(); } else location.hash = to; return;   // eyni otağa təkrar dəvət: oyunu yenidən aç
  }
  if (ds.decl) { db.doc('invites/' + ds.decl).delete().catch(() => {}); t.closest('.toast') && t.closest('.toast').remove(); if ($('#modal').classList.contains('on')) setTimeout(openBell, 300); return; }
  if (t.id === 'pBack') {
    const v = TNTVoice.core, n = room && v && !v.dead ? v.ps.size : 0; if (!n) return;   // otaqda başqa oyunçu yoxdursa, dərhal çıx
    e.preventDefault(); return modal(`<h3>Onlayn oyundan çıxırsınız?</h3><p class="muted">Otaqda ${n === 1 ? 'dostunuz' : n + ' oyunçu'} var. Çıxsanız, oyun yarımçıq qalacaq və səsli söhbət bağlanacaq.</p><div class="linkrow"><button class="btn" data-close>Oyunda qal</button><button class="btn ghost" id="pLeave">Çıx</button></div>`);
  }
  if (t.id === 'pLeave') { closeModal(); location.hash = '#/'; return; }
  if (t.id === 'pInv') return openInviteModal();
  if (t.id === 'bell') return openBell();
  if (t.id === 'dark') { const d = document.documentElement.classList.toggle('dark'); localStorage.setItem('tnt.dark', d ? '1' : ''); darkUi(); return; }
  if (t.id === 'avb') return $('#menu').classList.toggle('on');
  if (t.id === 'out') { endSession(); if (saveT) await Promise.race([pushSaves(), new Promise(r => setTimeout(r, 3000))]); await auth.signOut(); toast('Hesabdan çıxdınız'); location.hash = '#/'; }
});
$('#q').addEventListener('input', () => { const r = location.hash.replace(/^#\/?/, '').split('/')[0]; if (r !== 'oyunlar' && r !== '') location.hash = '#/'; else route(); });
addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.tile,td[tabindex]')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape') { $('#auth').classList.remove('on'); closeModal(); } });
let lastHash = location.hash;
addEventListener('hashchange', () => { const g = h => /^#\/oyunlar/.test(h); if (!(g(lastHash) && g(location.hash))) scrollTo(0, 0); lastHash = location.hash; route(); });
const darkUi = () => { const d = document.documentElement.classList.contains('dark'); $('#dark').setAttribute('aria-pressed', d); $('#dark').title = d ? 'İşıqlı rejim' : 'Qaranlıq rejim'; };
if (localStorage.getItem('tnt.dark')) document.documentElement.classList.add('dark');
darkUi();

auth.onAuthStateChanged(async u => {
  me = u; prof = null; isAdmin = false;
  if (u && registering) return;
  await cfgReady; let noProf = false;
  if (u) { try { await loadProfile(u); noProf = !prof; } catch (e) { console.error(e); } }
  listen(); $('#boot').hidden = true;
  if (u && afterLogin) { const h = afterLogin; afterLogin = null; if (location.hash !== h) { location.hash = h; return; } }
  if (noProf) { if (/^#\/oyna\//.test(location.hash)) { afterLogin = location.hash; location.hash = '#/'; } renderView('home'); askProfile(); return; }
  route();
});
/* İnternet kəsiləndə oyunçu səbəbini bilsin */
addEventListener('tnt-left', e => { if ($('#player')) toast('@' + e.detail + ' oyundan çıxdı', 'Yenidən oynamaq üçün “Dəvət et” düyməsinə basın.'); });
addEventListener('offline', () => toast('İnternet bağlantısı kəsildi', 'Bağlantı qayıdanda davam edəcək.'));
addEventListener('online', () => toast('İnternet qayıtdı'));
