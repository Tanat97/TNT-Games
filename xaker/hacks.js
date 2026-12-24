/* Sındırma mini-oyunları. Hər biri HACKS[ad](el, səviyyə, api) kimi çağırılır.
   api: win(), err(iz), say(mətn), sfx(ad). Qaytarır: {key(e), hint(), stop(), solve()} */
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const HACK_INFO = {
  code: ['Kod sındırma', 'Rəqəmlər təkrarlanmır. ● düz yerdədir, ◐ kodda var, amma yeri başqadır, ○ kodda yoxdur.'],
  pipe: ['Şəbəkə marşrutu', 'Xanalara toxunub kabelləri çevirin. Siqnal soldakı mənbədən bütün hədəflərə çatmalıdır.'],
  shell: ['Terminal', 'Faylları oxuyun, parolu tapın və unlock əmri ilə açın.'],
  caesar: ['Şifrəli mesaj', 'Hər sözün hərfləri sürüşdürülüb. Söz oxunana qədər çevirin, sonra təsdiqləyin.'],
  lock: ['Firewall kilidi', 'Göstərici rəngli zolağa girəndə Boşluq düyməsini basın və ya dairəyə toxunun.'],
  memory: ['Siqnal yaddaşı', 'Yanan düymələrin ardıcıllığını yadda saxlayın və təkrarlayın.']
};

const HACKS = {
  code(el, L, api) {
    const n = L + 2, tries = 7;
    let code = [], cur = '', used = 0, done = false;
    const fresh = () => code = shuffle([...'0123456789']).slice(0, n);
    fresh();
    el.innerHTML = `<div class="rows"></div><div class="cur"></div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, 'OK'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>`;
    const rows = el.querySelector('.rows'), curEl = el.querySelector('.cur');
    const draw = () => curEl.innerHTML = Array.from({ length: n }, (_, i) => `<b>${cur[i] ?? '_'}</b>`).join('') + `<span>Cəhd: ${tries - used}</span>`;
    const press = k => {
      if (done) return;
      if (k === '⌫') cur = cur.slice(0, -1);
      else if (k === 'OK') {
        if (cur.length < n) return api.say(`${n} rəqəm lazımdır`);
        const st = [...cur].map((c, i) => c === code[i] ? 2 : code.includes(c) ? 1 : 0);
        rows.insertAdjacentHTML('beforeend', `<div>${[...cur].map((c, i) => `<b class="s${st[i]}">${c}<i>${'○◐●'[st[i]]}</i></b>`).join('')}</div>`);
        rows.scrollTop = 1e4; used++; cur = '';
        st.forEach((s, i) => { const b = el.querySelector(`[data-k="${rows.lastChild.children[i].firstChild.data}"]`); if (s === 0) b.classList.add('off'); });
        if (st.every(s => s === 2)) { done = true; draw(); return api.win(); }
        api.sfx('tick');
        if (used >= tries) { used = 0; rows.innerHTML = ''; el.querySelectorAll('.off').forEach(b => b.classList.remove('off')); fresh(); api.err(22); api.say('Cəhdlər bitdi, kod dəyişdi'); }
      } else if (cur.length < n && !cur.includes(k)) { cur += k; api.sfx('key'); }
      draw();
    };
    el.onclick = e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); };
    draw();
    return {
      key(e) { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); else if (e.key === 'Enter') press('OK'); else return; e.preventDefault(); },
      hint() { const i = rnd(n); api.say(`${TNT.ord(i + 1)} rəqəm: ${code[i]}`); },
      solve() { cur = code.join(''); press('OK'); }
    };
  },

  pipe(el, L, api) {
    const N = L + 3, D = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
    const sol = Array(N * N).fill(0), seen = new Set(), sy = rnd(N), start = sy * N;
    (function walk(x, y) {
      seen.add(y * N + x);
      for (const [dx, dy, a, b] of shuffle([...D])) {
        const X = x + dx, Y = y + dy, k = Y * N + X;
        if (X < 0 || Y < 0 || X >= N || Y >= N || seen.has(k)) continue;
        sol[y * N + x] |= a; sol[k] |= b; walk(X, Y);
      }
    })(0, sy);
    const rot = m => ((m << 1) & 15) | (m >> 3), cur = sol.map(m => { for (let r = rnd(4); r--;) m = rot(m); return m; });
    const turn = cur.map(() => 0);
    const goals = shuffle([...Array(N).keys()]).slice(0, L).map(y => y * N + N - 1);
    let done = false;
    el.innerHTML = `<div class="grid" style="--n:${N}">${cur.map((m, i) => `<button data-i="${i}" aria-label="Xana ${i + 1}" class="${i === start ? 'src' : goals.includes(i) ? 'goal' : ''}"><svg viewBox="0 0 40 40"><g>${D.map((d, k) => m >> k & 1 ? `<path d="M20 20L${20 + d[0] * 21} ${20 + d[1] * 21}"/>` : '').join('')}<circle cx="20" cy="20" r="5"/></g></svg></button>`).join('')}</div>`;
    const cells = [...el.querySelectorAll('button')];
    const flow = () => {
      const on = new Set([start]), q = [start];
      while (q.length) {
        const k = q.pop(), x = k % N, y = k / N | 0;
        for (const [dx, dy, a, b] of D) { const X = x + dx, Y = y + dy, j = Y * N + X; if (cur[k] & a && X >= 0 && Y >= 0 && X < N && Y < N && cur[j] & b && !on.has(j)) { on.add(j); q.push(j); } }
      }
      cells.forEach((c, i) => c.classList.toggle('on', on.has(i)));
      if (!done && goals.every(g => on.has(g))) { done = true; api.win(); }
    };
    const spin = i => { cur[i] = rot(cur[i]); cells[i].querySelector('g').style.transform = `rotate(${++turn[i] * 90}deg)`; };
    el.onclick = e => { const b = e.target.closest('[data-i]'); if (b && !done) { spin(+b.dataset.i); api.sfx('key'); flow(); } };
    flow();
    const fix = i => { while (cur[i] !== sol[i]) spin(i); };
    return {
      key() {}, hint() { shuffle([...cur.keys()].filter(i => cur[i] !== sol[i])).slice(0, N).forEach(fix); flow(); api.say('Bir neçə xana düzəldi'); },
      solve() { cur.forEach((_, i) => fix(i)); flow(); }
    };
  },

  caesar(el, L, api) {
    const A = 'ABCÇDEƏFGĞHXIİJKQLMNOÖPRSŞTUÜVYZ';
    const P = [['DƏNİZ', 'KÜLƏK', 'ŞƏHƏR', 'KİTAB', 'GÜNƏŞ'], ['QAPI GECƏ', 'QIZIL AÇAR', 'GİZLİ OTAQ', 'MAVİ SİQNAL'], ['DİV İŞIQDAN QORXUR', 'KÖLGƏ GECƏ GƏLİR', 'QÜLLƏ SAXTA DANIŞIR']][L - 1];
    const words = P[rnd(P.length)].split(' '), off = words.map(() => 3 + rnd(26)), dial = words.map(() => 0);
    const sh = (w, k) => [...w].map(c => A[(A.indexOf(c) + k + 64) % 32]).join('');
    let done = false;
    el.innerHTML = words.map((w, i) => `<div class="word"><button data-i="${i}" data-d="-1" aria-label="Geri çevir">◀</button><output></output><button data-i="${i}" data-d="1" aria-label="İrəli çevir">▶</button><input id="dial${i}" type="range" min="0" max="31" value="0" data-i="${i}" aria-label="${TNT.ord(i + 1)} sözün açarı"></div>`).join('') + '<button class="go">Təsdiqlə</button>';
    const outs = el.querySelectorAll('output'), ins = el.querySelectorAll('input');
    const draw = () => words.forEach((w, i) => { outs[i].textContent = sh(w, off[i] - dial[i]); ins[i].value = dial[i]; });
    const go = () => { if (done) return; if (words.every((w, i) => dial[i] === off[i])) { done = true; api.win(); } else { api.err(12); api.say('Mesaj hələ oxunmur'); } };
    el.oninput = e => { dial[+e.target.dataset.i] = +e.target.value; api.sfx('key'); draw(); };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.className === 'go') return go(); const i = +b.dataset.i; dial[i] = (dial[i] + +b.dataset.d + 32) % 32; api.sfx('key'); draw(); };
    draw(); ins[0].focus({ preventScroll: true });
    return {
      key(e) { if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); go(); } },
      hint() { const i = words.findIndex((w, i) => dial[i] !== off[i]); if (i >= 0) { dial[i] = off[i]; draw(); } api.say(i >= 0 ? `${TNT.ord(i + 1)} söz açıldı` : 'Hamısı düzdür, təsdiqləyin'); },
      solve() { off.forEach((o, i) => dial[i] = o); draw(); go(); }
    };
  },

  lock(el, L, api) {
    const need = L + 2; let ok = 0, a = 0, dir = 1, speed = 1.5 + L * .45, width = .95 - L * .17, zone = 2, done = false, flash = 0;
    el.innerHTML = '<canvas class="ring" width="520" height="520" role="img" aria-label="Fırlanan kilid"></canvas>';
    const cv = el.firstChild, c = cv.getContext('2d');
    const diff = () => Math.abs(Math.atan2(Math.sin(a - zone), Math.cos(a - zone)));
    const hit = () => {
      if (done) return;
      if (diff() < width / 2 + .05) { ok++; dir *= -1; speed *= 1.08; zone = a + dir * (1.4 + Math.random() * 3); flash = .2; api.sfx('ok'); if (ok >= need) { done = true; api.win(); } }
      else { ok = Math.max(0, ok - 1); flash = -.3; api.err(9); }
    };
    const draw = () => {
      c.clearRect(0, 0, 520, 520); c.lineCap = 'butt';
      const arc = (r, w, col, s = 0, e = 7) => { c.beginPath(); c.arc(260, 260, r, s, e); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
      arc(200, 66, '#fff3dc'); arc(200, 54, flash < 0 ? '#f2452d' : '#1f5a5e'); arc(200, 54, flash > 0 ? '#fff' : '#ffc545', zone - width / 2, zone + width / 2);
      c.save(); c.translate(260, 260); c.rotate(a); c.fillStyle = '#fff3dc'; c.fillRect(150, -7, 90, 14); c.fillStyle = '#f2452d'; c.fillRect(158, -3.5, 74, 7); c.restore();
      for (let i = 0; i < need; i++) { const x = 260 + (i - (need - 1) / 2) * 44; c.beginPath(); c.arc(x, 260, 15, 0, 7); c.fillStyle = i < ok ? '#ffc545' : '#1f5a5e'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff3dc'; c.stroke(); }
    };
    cv.onpointerdown = hit; draw();
    return {
      tick(dt) { if (!done) a += dir * speed * dt; flash = Math.abs(flash) < dt ? 0 : flash - Math.sign(flash) * dt; draw(); },
      key(e) { if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) hit(); } },
      hint() { speed *= .6; width *= 1.25; api.say('Kilid yavaşladı'); }, solve() { for (let i = 0; i < 9 && !done; i++) { a = zone; hit(); } }
    };
  },

  memory(el, L, api) {
    const C = ['#f2452d', '#ffc545', '#35a7a0', '#ff8fa3', '#fff3dc', '#5fb8e0', '#f08a3c', '#8fce6a', '#c48be0'];
    const top = L + 4; let seq = [], pos = 0, lock = true, len = L + 1, tm = [], done = false;
    el.innerHTML = `<div class="pads">${C.map((c, i) => `<button data-i="${i}" style="--c:${c}" aria-label="Düymə ${i + 1}"></button>`).join('')}</div><p class="cnt"></p>`;
    const pads = [...el.querySelectorAll('button')], cnt = el.querySelector('.cnt');
    const lit = (i, ms) => { pads[i].classList.add('lit'); api.sfx('n' + i); tm.push(setTimeout(() => pads[i].classList.remove('lit'), ms)); };
    const show = () => {
      lock = true; pos = 0; cnt.textContent = 'Diqqətlə baxın'; const gap = 640 - L * 60; tm.forEach(clearTimeout); tm = [];
      seq.forEach((s, i) => tm.push(setTimeout(() => lit(s, gap * .6), 500 + i * gap)));
      tm.push(setTimeout(() => { lock = false; cnt.textContent = `İndi təkrarlayın: 0 / ${seq.length}`; }, 500 + seq.length * gap));
    };
    const grow = () => { while (seq.length < len) { const k = rnd(9); if (k !== seq[seq.length - 1]) seq.push(k); } show(); };
    const press = i => {
      if (lock || done) return; lit(i, 180);
      if (seq[pos] !== i) { api.err(10); api.say('Səhv düymə, yenidən baxın'); lock = true; tm.push(setTimeout(show, 500)); return; }
      cnt.textContent = `İndi təkrarlayın: ${++pos} / ${seq.length}`;
      if (pos === seq.length) { if (len >= top) { done = true; api.win(); } else { len++; lock = true; tm.push(setTimeout(grow, 500)); } }
    };
    el.onclick = e => { const b = e.target.closest('[data-i]'); if (b) press(+b.dataset.i); };
    grow();
    return { key(e) { if (/^[1-9]$/.test(e.key)) press(+e.key - 1); }, hint() { show(); api.say('Ardıcıllıq təkrar göstərilir'); }, stop() { tm.forEach(clearTimeout); }, solve() { tm.forEach(clearTimeout); len = top; while (seq.length < top) seq.push(rnd(9)); lock = false; pos = 0; [...seq].forEach(press); } };
  },

  shell(el, L, api) {
    const S = [
      { pass: 'mestan2011', hint: 'Pişiyin adı şəkillər qovluğunda, məzuniyyət ili profil.txt faylındadır.', fs: {
        'qeyd.txt': 'Yeni parolum = pişiyimin adı + məktəbi bitirdiyim il.\nBoşluq yoxdur. Bunu heç kim tapmaz :)',
        'profil.txt': 'Ad: Rauf\nDoğum: 1993\nMəktəbi bitirib: 2011\nKitabxanada: 2016-cı ildən',
        sekiller: { 'deniz.txt': 'Dəniz, 2019. Yanımda dostum Toplan (it).', 'pisik.txt': 'Pişiyim Məstan yenə klaviaturada yatıb.' } } },
      { pass: '171', hint: 'ls -a gizli faylları da göstərir.', fs: {
        'oxu.txt': 'Seyfin kodu artıq burada saxlanmır.\nQaydanı gizli fayla köçürdük. (ls -a)',
        'kohne_kod.txt': 'Köhnə kod: 160. LƏĞV OLUNUB.',
        '.qayda': 'Kod = kassaların sayı x 12 + mərtəbənin nömrəsi',
        bina: { 'plan.txt': 'Mərtəbə: 3\nPəncərə: 14\nQapı: 5', 'heyet.txt': 'Kassa: 14\nMühafizə: 6\nMüdir: 1' } } },
      { pass: 'simurq947', hint: 'xeta.log faylında hansı antenanın adı ən çox təkrarlanır?', fs: {
        'tapsiriq.txt': 'Parol = ən çox xəta verən antenanın adı + onun tezliyi.\nMəsələn: tufan100',
        'xeta.log': '02:11 XEZER   xəta\n02:14 SIMURQ  xəta\n02:15 TUFAN   OK\n02:19 SIMURQ  xəta\n02:23 TUFAN   xəta\n02:31 XEZER   OK\n02:40 XEZER   xəta\n02:41 SIMURQ  xəta\n02:55 TUFAN   xəta\n02:58 TUFAN   OK',
        antenalar: { 'xezer.txt': 'Tezlik: 881', 'tufan.txt': 'Tezlik: 1024', 'simurq.txt': 'Tezlik: 947\nQeyd: 749 köhnə tezlikdir' } } }
    ][L - 1];
    let path = [], seen = new Set(), all = false, done = false, hist = [], hi = 0;
    el.innerHTML = '<div class="term"><pre></pre><form><label for="cmd">$</label><input id="cmd" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="əmr yazın, məsələn ls"></form></div><div class="chips"></div>';
    const pre = el.querySelector('pre'), inp = el.querySelector('input'), chips = el.querySelector('.chips');
    const norm = s => s.toLocaleLowerCase('az').replace(/[əçğıöşü]/g, c => 'ecgiosu'['əçğıöşü'.indexOf(c)]).trim();
    const dir = () => path.reduce((d, p) => d[p], S.fs);
    const put = t => { pre.textContent += t + '\n'; pre.scrollTop = 1e6; };
    const refresh = () => {
      const o = path.length ? ['cd ..'] : [];
      if (seen.has(path.join('/'))) Object.keys(dir()).filter(k => all || k[0] !== '.').forEach(k => o.push((typeof dir()[k] === 'string' ? 'cat ' : 'cd ') + k));
      chips.innerHTML = ['ls', ...(L > 1 ? ['ls -a'] : []), ...o, 'unlock '].map(c => `<button data-c="${c}">${c.trim()}${c === 'unlock ' ? ' …' : ''}</button>`).join('');
    };
    const run = line => {
      if (done || !line.trim()) return; hist.push(line); hi = hist.length;
      put('$ ' + line); const [c, ...r] = line.trim().split(/\s+/), a = r.join(' '), d = dir();
      const cmd = norm(c);
      if (cmd === 'help') put('ls       faylların siyahısı\nls -a    gizli fayllarla birlikdə\ncat ad   faylı oxu\ncd ad    qovluğa gir\ncd ..    geri qayıt\nunlock parol');
      else if (cmd === 'ls') { if (a === '-a') all = true; seen.add(path.join('/')); put(Object.keys(d).filter(k => a === '-a' || k[0] !== '.').map(k => typeof d[k] === 'string' ? k : k + '/').join('   ')); }
      else if (cmd === 'cat') put(typeof d[a] === 'string' ? d[a] : 'Belə fayl yoxdur: ' + a);
      else if (cmd === 'cd') { const t = a.replace(/\/$/, ''); if (t === '..' || !t) path.pop(); else if (d[t] && typeof d[t] === 'object') path.push(t); else put('Belə qovluq yoxdur: ' + a); }
      else if (cmd === 'unlock') { if (norm(a) === S.pass) { put('GİRİŞ AÇILDI'); done = true; api.win(); } else { put('Parol səhvdir'); api.err(12); } }
      else put('Naməlum əmr. help yazın.');
      api.sfx('tick'); refresh();
    };
    el.querySelector('form').onsubmit = e => { e.preventDefault(); run(inp.value); inp.value = ''; };
    chips.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c === 'unlock ') { inp.value = 'unlock '; inp.focus(); } else run(b.dataset.c); };
    put('Bağlantı quruldu. Əmrlər: ls, cat, cd, unlock, help'); refresh(); if (matchMedia('(hover:hover)').matches) inp.focus({ preventScroll: true });
    return { key(e) { if (e.key === 'ArrowUp' && hi > 0) { inp.value = hist[--hi]; e.preventDefault(); } }, hint() { put('Köməkçi: ' + S.hint); }, solve() { run('unlock ' + S.pass); } };
  }
};
