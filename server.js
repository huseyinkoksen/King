const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const PORT = process.env.PORT || 3000;

const SAVE = path.join(__dirname, 'oyunlar.json');
let rooms = {};
try { rooms = JSON.parse(fs.readFileSync(SAVE, 'utf8')); } catch {}
for (const r of Object.values(rooms)) {
  r.players = [0,1,2,3].map(i => r.players[i] || null);
  r.guests ||= [];
  r.seen ||= Date.now();
}
const ONLINE = 8000;      // bu süre ses çıkmazsa "koptu" görünür
const HOLD = 10e3;        // değişiklik yoksa durum isteği bu kadar bekletilir
const ABANDONED = 90e3;   // bu süre dönmeyenin sandalyesine başkası oturabilir
const away = p => p.bot ? 0 : Date.now() - p.seen; // bot hep masadadır
const people = r => [...r.players.filter(Boolean), ...r.guests];
function save() {
  for (const [code, r] of Object.entries(rooms))
    if (away(r) > 12 * 3600e3) delete rooms[code];
  fs.writeFile(SAVE, JSON.stringify(rooms), e => e && console.log('Kayıt yapılamadı: ' + e.message));
}
const RANKS = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const NAMES = { el:'El almaz', kupa:'Kupa almaz', erkek:'Erkek almaz', kiz:'Kız almaz', son:'Son iki', rifki:'Rıfkı', koz:'Koz' };
const SUITS = { S:'maça', H:'kupa', D:'karo', C:'sinek' };
const val = c => RANKS.indexOf(c.slice(1));
const top = cards => Math.max(-1, ...cards.map(val));

function deal(r) {
  const deck = [];
  for (const s of 'SHDC') for (const k of RANKS) deck.push(s + k);
  for (let i = 51; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  r.hands = [0,1,2,3].map(i => deck.slice(i * 13, i * 13 + 13));
  Object.assign(r, { phase:'choose', contract:null, trump:null, turn:r.chooser, trick:[], last:null, broken:false, tricks:0, taken:0, points:[0,0,0,0], won:[0,0,0,0], eaten:[[],[],[],[]] });
}

function newGame(r) {
  Object.assign(r, { chooser:0, handNo:1, used:{}, rights:[0,1,2,3].map(() => ({ ceza:3, koz:2 })), scores:[0,0,0,0], history:[] });
  deal(r);
}

function legal(r, seat) {
  const hand = r.hands[seat], { contract:g, trump, trick } = r;
  const only = (list, fallback) => list.length ? list : fallback;
  const penalty = c => (g === 'erkek' && 'KJ'.includes(c.slice(1))) || (g === 'kiz' && c.slice(1) === 'Q');

  if (!trick.length) {
    if (['kupa', 'rifki'].includes(g) && !r.broken) return only(hand.filter(c => c[0] !== 'H'), hand);
    if (g === 'koz' && !r.broken) return only(hand.filter(c => c[0] !== trump), hand);
    return hand;
  }

  const led = trick[0].c[0];
  const table = trick.map(t => t.c);
  const same = hand.filter(c => c[0] === led);
  const high = top(table.filter(c => c[0] === led));

  if (same.length) {
    if (g === 'koz') {
      if (led !== trump) return same; // yükseltme zorunluluğu yalnız kozda
      return only(same.filter(c => val(c) > high), same);
    }
    if (g === 'rifki' && led === 'H' && table.includes('HA') && same.includes('HK')) return ['HK'];
    return only(same.filter(c => penalty(c) && val(c) < high), same);
  }

  if (g === 'koz') {
    const trumps = hand.filter(c => c[0] === trump);
    const best = top(table.filter(c => c[0] === trump));
    return only(trumps.filter(c => val(c) > best), only(trumps, hand));
  }
  if (g === 'kupa') return only(hand.filter(c => c[0] === 'H'), hand);
  if (g === 'rifki' && hand.includes('HK')) return ['HK'];
  return only(hand.filter(penalty), hand);
}

function finishTrick(r) {
  const led = r.trick[0].c[0];
  const strength = t => (r.contract === 'koz' && t.c[0] === r.trump ? 100 : t.c[0] === led ? 50 : 0) + val(t.c);
  const win = r.trick.reduce((a, b) => strength(b) > strength(a) ? b : a).p;
  const cards = r.trick.map(t => t.c);
  const count = f => cards.filter(f).length;
  r.tricks++;
  r.won ||= [0,0,0,0];
  r.eaten ||= [[],[],[],[]];
  r.won[win]++;
  const bad = { kupa:c => c[0] === 'H', erkek:c => 'KJ'.includes(c.slice(1)), kiz:c => c.slice(1) === 'Q', rifki:c => c === 'HK' }[r.contract];
  if (bad) r.eaten[win].push(...cards.filter(bad));

  let n = 0, pts = 0;
  switch (r.contract) {
    case 'el': pts = -50; break;
    case 'koz': pts = 50; break;
    case 'son': if (r.tricks > 11) pts = -180; break;
    case 'kupa': n = count(c => c[0] === 'H'); pts = -30 * n; break;
    case 'erkek': n = count(c => 'KJ'.includes(c.slice(1))); pts = -60 * n; break;
    case 'kiz': n = count(c => c.slice(1) === 'Q'); pts = -100 * n; break;
    case 'rifki': n = count(c => c === 'HK'); pts = -320 * n; break;
  }
  r.points[win] += pts;
  r.scores[win] += pts;
  r.taken += n;
  r.last = { cards:r.trick, winner:win };
  r.trick = [];
  r.turn = win;

  const all = { kupa:13, erkek:8, kiz:4, rifki:1 }[r.contract];
  if (r.tricks < 13 && r.taken !== all) return;

  const title = r.contract === 'koz' ? `Koz (${SUITS[r.trump]})` : NAMES[r.contract];
  r.history.push({ g:r.contract, title, by:r.chooser, points:r.points, won:r.won, eaten:r.eaten });
  if (r.handNo === 20) { r.phase = 'over'; return; }
  const last = r.last;
  r.handNo++;
  r.chooser = (r.chooser + 1) % 4;
  deal(r);
  r.last = last;
}

function choose(r, seat, game, trump) {
  if (r.phase !== 'choose' || seat !== r.turn) throw 'Seçme sırası sende değil.';
  if (!Object.hasOwn(NAMES, game)) throw 'Geçersiz oyun.';
  const right = game === 'koz' ? 'koz' : 'ceza';
  if (!r.rights[seat][right]) throw 'Bu türde hakkın kalmadı.';
  if (game === 'koz' && r.rights[seat].ceza === 3) throw 'Herkes bir ceza söylemeden koz söylenemez.'; // seçim sırayla döndüğü için ilk tur hep ceza olur
  if (game === 'koz' && !Object.hasOwn(SUITS, trump)) throw 'Koz rengini seç.';
  if (game !== 'koz' && r.used[game] >= 2) throw 'Bu ceza iki kez oynandı.';
  r.rights[seat][right]--;
  r.used[game] = (r.used[game] || 0) + 1;
  Object.assign(r, { phase:'play', contract:game, trump: game === 'koz' ? trump : null });
}

function play(r, seat, card) {
  if (r.phase !== 'play' || seat !== r.turn) throw 'Sıra sende değil.';
  if (!legal(r, seat).includes(card)) throw 'Bu kartı şimdi oynayamazsın.';
  if (card[0] === (['kupa', 'rifki'].includes(r.contract) ? 'H' : r.trump)) r.broken = true; // kupa ya da koz çıktı, artık onunla başlanabilir
  r.hands[seat] = r.hands[seat].filter(c => c !== card);
  r.trick.push({ p:seat, c:card });
  if (r.trick.length === 4) finishTrick(r);
  else r.turn = (seat + 1) % 4;
}

function view(r, seat) { // seat -1: izleyici, el gönderilmez
  const started = r.phase !== 'lobby';
  const out = {
    seat, v:r.v || 0, online:r.players.map(p => !!p && away(p) < ONLINE), free:r.players.map(p => !p || away(p) > ABANDONED),
    code:r.code, phase:r.phase, names:r.players.map(p => p && p.name), guests:r.guests.filter(p => away(p) < ONLINE).map(p => p.name),
    ...(started && {
      hand:r.hands[seat] || [], turn:r.turn, contract:r.contract, trump:r.trump, trick:r.trick, last:r.last,
      legal: r.phase === 'play' && r.turn === seat ? legal(r, seat) : [],
      handNo:r.handNo, chooser:r.chooser, used:r.used, rights:r.rights, scores:r.scores,
      history:r.history, points:r.points, won:r.won || [0,0,0,0], eaten:r.eaten || [[],[],[],[]], counts:r.hands.map(h => h.length)
    })
  };
  out.h = crypto.createHash('sha1').update(JSON.stringify(out)).digest('base64').slice(0, 12); // görünümün özeti
  return out;
}

function join(r, name) {
  const old = people(r).find(p => p.name === name);
  if (old) {
    if (away(old) < ONLINE) throw 'Bu isim şu an masada.';
    old.seen = Date.now();
    return old;
  }
  r.guests = r.guests.filter(p => away(p) < 10 * 60e3);
  if (r.guests.length >= 12) throw 'Masa çok kalabalık.';
  const p = { name, token:crypto.randomUUID(), seen:Date.now() };
  r.guests.push(p);
  return p;
}

function sit(r, me, seat) {
  if (![0,1,2,3].includes(seat)) throw 'Geçersiz sandalye.';
  const from = r.players.indexOf(me), old = r.players[seat];
  if (from === seat) return;
  if (from >= 0 && r.phase !== 'lobby') throw 'Oyun sırasında yer değiştirilemez.';
  if (old && away(old) <= ABANDONED) throw 'Bu sandalye dolu.';
  if (old) r.guests.push(old);
  if (from >= 0) r.players[from] = null;
  r.guests = r.guests.filter(p => p !== me);
  r.players[seat] = me;
  if (r.phase === 'lobby' && r.players.every(Boolean)) newGame(r);
}

/* Test botları: boş sandalyelere oturur, herkesle aynı kurallarla oynar */
function addBots(r, me) {
  if (!r.players.includes(me)) throw 'Önce bir sandalyeye otur.';
  if (r.players.every(Boolean)) throw 'Boş sandalye yok.';
  for (let i = 0, n = 1; i < 4; i++) {
    if (r.players[i]) continue;
    while (people(r).some(p => p.name === 'Bot ' + n)) n++;
    r.players[i] = { name:'Bot ' + n, token:crypto.randomUUID(), seen:Date.now(), bot:true };
  }
  if (r.phase === 'lobby') newGame(r);
}

function botChoose(r, seat) {
  const count = s => r.hands[seat].filter(c => c[0] === s).length;
  const trump = Object.keys(SUITS).reduce((a, b) => count(b) > count(a) ? b : a);
  const { ceza, koz } = r.rights[seat];
  if (koz && ceza < 3 && (!ceza || count(trump) >= 5)) return choose(r, seat, 'koz', trump);
  const open = Object.keys(NAMES).filter(g => g !== 'koz' && (r.used[g] || 0) < 2);
  choose(r, seat, open[crypto.randomInt(open.length)]);
}

function botCard(r, seat) {
  const list = legal(r, seat).sort((a, b) => val(a) - val(b)), low = list[0], high = list.at(-1);
  if (!r.trick.length) return r.contract === 'koz' ? high : low;
  const led = r.trick[0].c[0];
  if (r.contract === 'koz') { // eli alan en küçük kart, alamıyorsa en küçüğü
    const table = r.trick.map(t => t.c), cut = led !== r.trump && table.some(c => c[0] === r.trump);
    return (low[0] === led && !cut && list.find(c => val(c) > top(table.filter(c => c[0] === led)))) || low;
  }
  if (list[0][0] !== led) return high; // renk yok: en büyüğünden kurtul
  const best = top(r.trick.map(t => t.c).filter(c => c[0] === led));
  return list.filter(c => val(c) < best).at(-1) || low; // eli almadan atılabilecek en büyük kart
}

const botTimers = new Map();
function botTurn(r) { // sıra bottaysa, istemcideki animasyonlar bitecek kadar bekleyip oynar
  clearTimeout(botTimers.get(r.code));
  botTimers.delete(r.code);
  if (!['choose', 'play'].includes(r.phase) || !r.players[r.turn]?.bot) return;
  const delay = r.phase === 'choose' ? 5000 : !r.trick.length ? 2400 : 1000;
  botTimers.set(r.code, setTimeout(() => {
    if (rooms[r.code] !== r) return;
    if (r.phase === 'choose') botChoose(r, r.turn);
    else play(r, r.turn, botCard(r, r.turn));
    changed(r);
  }, delay));
}

function changed(r) { r.v = (r.v || 0) + 1; save(); notify(r.code); botTurn(r); }

function leave(r, me) {
  r.players = r.players.map(p => p === me ? null : p);
  r.guests = r.guests.filter(p => p !== me);
}

function api(body) {
  const { action, token } = body;
  const name = String(body.name || '').trim().slice(0, 16);
  if (action === 'create' || action === 'join') {
    if (!name) throw 'İsmini yaz.';
    let code = String(body.code || '').trim();
    if (action === 'create') {
      if (Object.keys(rooms).length >= 100) throw 'Sunucu dolu.';
      do code = String(crypto.randomInt(1000, 10000)); while (rooms[code]);
      rooms[code] = { code, phase:'lobby', players:[null,null,null,null], guests:[], seen:Date.now() };
    }
    if (!Object.hasOwn(rooms, code)) throw 'Masa bulunamadı.';
    const p = join(rooms[code], name);
    rooms[code].v = (rooms[code].v || 0) + 1;
    save();
    notify(code);
    return { code, token:p.token };
  }
  const r = Object.hasOwn(rooms, body.code) && rooms[body.code];
  const me = r && token && people(r).find(p => p.token === token);
  if (!me) throw 'Oturum bulunamadı. Tekrar giriş yap.';
  me.seen = r.seen = Date.now();
  if (action === 'sit') sit(r, me, body.seat);
  else if (action === 'leave') leave(r, me);
  else if (action === 'bots') addBots(r, me);
  const seat = r.players.indexOf(me);
  if (action === 'choose') choose(r, seat, body.game, body.trump);
  else if (action === 'play') play(r, seat, body.card);
  else if (action === 'again' && r.phase === 'over' && seat >= 0) {
    if (!r.players.every(Boolean)) throw 'Önce boş sandalye dolmalı.';
    newGame(r);
  }
  if (['sit', 'leave', 'bots', 'choose', 'play', 'again'].includes(action)) changed(r);
  return view(r, seat);
}

/* Bekleyen istekler: istemcideki görünüm güncelse yanıt, bir şey değişene kadar tutulur.
   (Cloudflare Quick Tunnel SSE desteklemediği için uzun bekleyen istek kullanılıyor.) */
const waiting = new Set();
const message = e => ({ error: typeof e === 'string' ? e : 'Geçersiz istek.' });
function check(w) {
  try {
    const out = api({ action:'state', code:w.code, token:w.token }); // oyuncuyu çevrimiçi de tutar
    if (out.h === w.h && Date.now() < w.until) return;
    waiting.delete(w);
    w.reply(200, out);
  } catch (e) { waiting.delete(w); w.reply(400, message(e)); }
}
function notify(code) { for (const w of [...waiting]) if (w.code === code) check(w); }
setInterval(() => { for (const w of [...waiting]) check(w); }, 1000); // kopan oyuncular zamanla belli olur

for (const r of Object.values(rooms)) botTurn(r); // sunucu yeniden açılınca botlar kaldığı yerden sürdürür

let publicUrl = ''; // tünel adresi: localhost'ta açan kişi de doğru daveti kopyalasın
http.createServer((req, res) => {
  const send = (status, type, data) => {
    res.writeHead(status, { 'Content-Type':type + '; charset=utf-8', 'Cache-Control':'no-store' });
    res.end(data);
  };
  if (req.method === 'POST' && req.url === '/api') {
    let raw = '';
    req.on('data', d => { raw += d; if (raw.length > 2000) req.destroy(); });
    req.on('end', () => {
      const reply = (status, data) => send(status, 'application/json', JSON.stringify(data));
      try {
        const body = JSON.parse(raw), out = api(body);
        if (body.action !== 'state' || !body.h || body.h !== out.h) return reply(200, out);
        const w = { code:out.code, token:body.token, h:body.h, until:Date.now() + HOLD, reply };
        waiting.add(w);
        res.on('close', () => waiting.delete(w));
      } catch (e) { reply(400, message(e)); }
    });
  } else if (req.url === '/adres') {
    send(200, 'text/plain', publicUrl);
  } else if (req.url.split('?')[0] === '/') {
    send(200, 'text/html', fs.readFileSync(path.join(__dirname, 'index.html')));
  } else if (/^\/desteler\/([a-z]+\/)?[A-Za-z0-9]+\.webp$/.test(req.url)) {
    fs.readFile(path.join(__dirname, req.url), (e, data) => {
      if (e) return send(404, 'text/plain', 'Bulunamadı');
      res.writeHead(200, { 'Content-Type':'image/webp', 'Cache-Control':'public, max-age=604800' });
      res.end(data);
    });
  } else send(404, 'text/plain', 'Bulunamadı');
}).listen(PORT, () => process.env.RENDER ? console.log('Sunucu hazır, port ' + PORT) : tunnel()); // Render kendi adresini verir, tünel gerekmez

function tunnel() {
  console.log('İnternet adresi hazırlanıyor, biraz bekle...');
  const local = [path.join(__dirname, 'cloudflared.exe'),
    'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
    'C:\\Program Files\\cloudflared\\cloudflared.exe'].find(f => fs.existsSync(f));
  const child = spawn(local || 'cloudflared', ['tunnel', '--url', 'http://localhost:' + PORT]);
  let log = '', found = false;
  const read = d => {
    if (found) return;
    log = (log + d).slice(-4000);
    const url = log.match(/https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/);
    if (url) {
      found = true;
      publicUrl = url[0];
      console.log('\n  Oyun adresi: ' + url[0] + '\n\n  Bu adresi sen de aç, arkadaşlarına da gönder. Bu pencereyi kapatma.\n');
    }
  };
  child.stdout.on('data', read);
  child.stderr.on('data', read);
  child.on('error', () => console.log('cloudflared bulunamadı. Kurmak için: winget install --id Cloudflare.cloudflared'));
  child.on('exit', () => { publicUrl = ''; console.log('Tünel kapandı.\n' + log.slice(-800)); });
  process.on('exit', () => child.kill());
}
