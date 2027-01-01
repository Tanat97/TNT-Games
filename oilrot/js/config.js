// OILROT: Absheron — shared constants and tuning
export const TICK = 1 / 30;            // host simulation step
export const SNAP_EVERY = 2;           // snapshot every N ticks (15 Hz)
export const MAX_PLAYERS = 4;
export const GRAVITY = 18;

export const SURVIVORS = [
  { id: 'rauf', name: 'Rauf', tex: 'surv_rauf_color.jpg', acc: 'HardHat', color: '#f08a24', role: { az: 'Qazma ustası', en: 'Drilling foreman' } },
  { id: 'leyla', name: 'Leyla', tex: 'surv_leyla_color.jpg', acc: 'HairLong', color: '#e8e8f0', role: { az: 'Təcili yardım həkimi', en: 'Paramedic' } },
  { id: 'timur', name: 'Timur', tex: 'surv_timur_color.jpg', acc: 'Cap', color: '#7fae6a', role: { az: 'Taksi sürücüsü', en: 'Taxi driver' } },
  { id: 'aysel', name: 'Aysel', tex: 'surv_aysel_color.jpg', acc: 'HairBun', color: '#d0465a', role: { az: 'IT tələbəsi', en: 'IT student' } },
];

export const WEAPONS = {
  pistol: { slot: 1, name: 'Pistol', dmg: 24, rpm: 380, auto: false, mag: 15, reserve: Infinity, spread: 0.9, pellets: 1, reload: 1.4, model: 'W_pistol', kick: 0.6, range: 90, sound: 'pistol', cls: 'pistol' },
  smg: { slot: 0, name: 'Avtomat', dmg: 20, rpm: 720, auto: true, mag: 30, reserve: 390, spread: 1.6, pellets: 1, reload: 2.1, model: 'W_rifle', kick: 0.4, range: 110, sound: 'smg', cls: 'rifle' },
  scar: { slot: 0, name: 'Heavy rifle', dmg: 34, rpm: 540, auto: true, mag: 20, reserve: 240, spread: 1.2, pellets: 1, reload: 2.4, model: 'W_scar', kick: 0.75, range: 120, sound: 'scar', cls: 'rifle' },
  shotgun: { slot: 0, name: 'Shotgun', dmg: 17, rpm: 72, auto: false, mag: 8, reserve: 72, spread: 5.5, pellets: 10, reload: 0.5, shell: true, model: 'W_shotgun', kick: 1.8, range: 40, sound: 'shotgun', cls: 'rifle' },
  hunting: { slot: 0, name: 'Hunting rifle', dmg: 120, rpm: 55, auto: false, mag: 5, reserve: 45, spread: 0.3, pellets: 1, reload: 0.6, shell: true, model: 'W_hunting', kick: 2.2, range: 160, sound: 'hunting', cls: 'rifle', pierce: 3 },
  sniper: { slot: 0, name: 'Sniper rifle', dmg: 160, rpm: 45, auto: false, mag: 5, reserve: 35, spread: 0.15, pellets: 1, reload: 2.8, model: 'W_sniper', kick: 2.6, range: 200, sound: 'sniper', cls: 'rifle', pierce: 4 },
};

export const ZOMBIES = {
  rotter: { hp: 50, speed: [4.2, 5.6], walk: 1.2, dmg: 4, rate: 1.0, scale: [0.95, 1.06], radius: 0.32, head: 3 },
  tarred: { hp: 1100, speed: [3.3, 3.5], walk: 1.4, dmg: 14, rate: 1.3, scale: [1.3, 1.3], radius: 0.55, head: 2, frontArmor: 0.15 },
  tanker: { hp: 70, speed: [3.0, 3.2], walk: 1.2, dmg: 0, rate: 1.0, scale: [1.05, 1.05], radius: 0.38, head: 2, blast: 6.5 },
};

export const PLAYER = { hp: 100, downHp: 300, downDrain: 3, reviveTime: 4, healTime: 4, speed: 5.6, walk: 2.6, jump: 6.2, radius: 0.34, eye: 1.62 };

export const STR = {
  az: {
    title: 'OILROT', subtitle: 'ABŞERON', solo: 'Tək oyna (botlarla)', host: 'Co-op oyun qur', join: 'Oyuna qoşul', settings: 'Parametrlər', credits: 'Müəlliflər və lisenziyalar', quit: 'Çıxış',
    hostSteam: 'Steam lobbisi (dostları dəvət et)', hostLan: 'LAN / IP ilə', joinIp: 'IP ünvanı ilə qoşul', back: 'Geri', start: 'Başla', ready: 'Hazır',
    lobby: 'Lobbi', pickSurvivor: 'Qəhrəmanınızı seçin', waiting: 'Otağı quran oyunu başladana qədər gözləyin', connect: 'Qoşul', ip: 'Hostun IP ünvanı',
    graphics: 'Qrafika', sens: 'Siçan həssaslığı', volume: 'Səs', language: 'Dil', low: 'Aşağı', medium: 'Orta', high: 'Yüksək', ultra: 'Ultra',
    resume: 'Davam et', restart: 'Yenidən başla', menu: 'Əsas menyu', paused: 'Fasilə',
    obj_door: 'Sığınacaqdan çıx: qapını aç [E]', obj_road: 'Mədən yolu ilə darvazaya çat', obj_gate: 'Darvazanı aç: idarə qutusundakı düymə [E]',
    obj_gate_open: 'Darvaza açılır! Ordaya qarşı dayan', obj_pier: 'Xəzər sahilindəki körpüyə get', obj_radio: 'Körpünün sonundakı radio ilə qayıq çağır [E]',
    obj_hold: 'Qayıq gələnə qədər dayan', obj_board: 'Qayığa min!', win: 'XİLAS OLDUNUZ', lose: 'HAMINIZ HƏLAK OLDUNUZ',
    press_e: '[E]', revive: 'Ayağa qaldır [E basılı saxla]', heal: 'Müalicə [4 basılı saxla]', downed: 'Yerə yıxıldınız! Komanda sizi qaldırsın',
    take: 'Götür', ammo: 'Sursat', medkit: 'İlk yardım dəsti', pistol: 'Tapança', smg: 'Avtomat', shotgun: 'Pompalı tüfəng', scar: 'Ağır avtomat', hunting: 'Ov tüfəngi', sniper: 'Snayper tüfəngi',
    horde: 'ORDA GƏLİR!', tarred: 'Qatranlı yaxınlaşır', tanker: 'Balonlu! Uzaqdan vur', boat_coming: 'Qayıq yoldadır', boat_here: 'Qayıq körpüdədir!',
    kills: 'Öldürülən', time: 'Vaxt', hint_controls: 'WASD hərəkət · Siçan nişan/atəş · Sağ düymə itələ · R doldur · Q silah · F fənər · E istifadə · 4 müalicə · Z işarə · B hazır sözlər · V mikrofon',
    connecting: 'Qoşulur...', noSteam: 'Steam tapılmadı. Steam açıq olmalıdır, ya da LAN/IP istifadə edin.', hostIp: 'Sizin IP ünvanlarınız', bots: 'Botlar boş yerləri doldurur',
    invite: 'Dostu dəvət et', joined: 'qoşuldu', left: 'ayrıldı', shove: 'İtələ',
    webHost: 'Onlayn otaq yarat (4 nəfərədək)', webJoin: 'Kodla otağa qoşul', roomCode: 'Otaq kodu', copyLink: 'Dəvət linkini kopyala', linkCopied: 'Link kopyalandı',
    codeNote: 'Dostunuzun otaq kodunu yazın. Dəvət linki ilə gəlsəniz, oyun özü qoşulur.',
    voiceNote: 'Səsli söhbət yuxarıdakı zolaqdadır: Mikrofon düyməsi və ya oyunda V. İşarə: Z, hazır sözlər: B. Boş yerləri botlar doldurur.',
    touchNote: 'OILROT kompüter üçündür: klaviatura və siçan lazımdır.',
  },
  en: {
    title: 'OILROT', subtitle: 'ABSHERON', solo: 'Play solo (with bots)', host: 'Host co-op', join: 'Join game', settings: 'Settings', credits: 'Credits and licences', quit: 'Quit',
    hostSteam: 'Steam lobby (invite friends)', hostLan: 'LAN / direct IP', joinIp: 'Join by IP', back: 'Back', start: 'Start', ready: 'Ready',
    lobby: 'Lobby', pickSurvivor: 'Pick your survivor', waiting: 'Waiting for host to start', connect: 'Connect', ip: 'Host IP address',
    graphics: 'Graphics', sens: 'Mouse sensitivity', volume: 'Volume', language: 'Language', low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra',
    resume: 'Resume', restart: 'Restart', menu: 'Main menu', paused: 'Paused',
    obj_door: 'Leave the shelter: open the door [E]', obj_road: 'Follow the oil field road to the gate', obj_gate: 'Open the gate: button on the control box [E]',
    obj_gate_open: 'Gate is opening! Hold off the horde', obj_pier: 'Get to the pier on the Caspian shore', obj_radio: 'Call the boat with the radio at the end of the pier [E]',
    obj_hold: 'Hold out until the boat arrives', obj_board: 'Get on the boat!', win: 'YOU ESCAPED', lose: 'EVERYONE DIED',
    press_e: '[E]', revive: 'Revive [hold E]', heal: 'Heal [hold 4]', downed: 'You are down! Your team must revive you',
    take: 'Take', ammo: 'Ammo', medkit: 'First aid kit', pistol: 'Pistol', smg: 'Assault rifle', shotgun: 'Pump shotgun', scar: 'Battle rifle', hunting: 'Hunting rifle', sniper: 'Sniper rifle',
    horde: 'HORDE INCOMING!', tarred: 'A Tarred is close', tanker: 'Tanker! Shoot it from range', boat_coming: 'The boat is on its way', boat_here: 'The boat is at the pier!',
    kills: 'Kills', time: 'Time', hint_controls: 'WASD move · Mouse aim/fire · Right click shove · R reload · Q swap · F flashlight · E use · 4 heal · Z ping · B quick lines · V microphone',
    connecting: 'Connecting...', noSteam: 'Steam not found. Steam must be running, or use LAN/IP.', hostIp: 'Your IP addresses', bots: 'Bots fill empty slots',
    invite: 'Invite friend', joined: 'joined', left: 'left', shove: 'Shove',
    webHost: 'Create online room (up to 4)', webJoin: 'Join by room code', roomCode: 'Room code', copyLink: 'Copy invite link', linkCopied: 'Link copied',
    codeNote: 'Type your friend\'s room code. Coming from an invite link joins automatically.',
    voiceNote: 'Voice chat is in the bar above: the Microphone button or V in game. Ping: Z, quick lines: B. Bots fill empty seats.',
    touchNote: 'OILROT is made for computers: it needs a keyboard and mouse.',
  },
};
