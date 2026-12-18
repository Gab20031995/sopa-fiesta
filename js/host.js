// Pantalla principal (anfitrión): sala, conexión con los teléfonos y carrera de sopa de letras.
import { CATEGORIES } from './words.js';
import { DIFFICULTIES, pickWords, buildPuzzle, gridSizeFor, checkSelection } from './puzzle.js';
import { PEER_PREFIX, colorFor, makeCode, peerOptions, LOCAL_PEER } from './net.js';
import { makeBoard } from './board.js';

const $ = (s) => document.querySelector(s);
const MODE_OPTIONS = [
  { id: 'same', label: '👥 Mismo tablero para todos' },
  { id: 'diff', label: '🧩 Un tablero distinto para cada uno' },
];
const WORD_OPTIONS = [6, 8, 10, 12, 15];
const TIME_OPTIONS = [0, 2, 3, 5, 8, 12]; // minutos, 0 = sin tiempo

// ---------- estado ----------
const options = { mode: 0, cat: -1, words: 1, diff: 1, time: 0 }; // cat -1 = azar (todos los temas)
const players = []; // en orden de llegada
let nextColor = 0;
let mode = 'lobby'; // lobby | play | end
let game = null;

// ---------- sonido ----------
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function beep(freq, dur = 0.15, type = 'square', vol = 0.1, delay = 0) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  const t = a.currentTime + delay;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
const sfx = {
  join: () => beep(880, 0.1, 'triangle'),
  found: () => { beep(660, 0.1, 'triangle', 0.1); beep(990, 0.14, 'triangle', 0.1, 0.08); },
  tick: () => beep(1200, 0.04, 'square', 0.04),
  start: () => [392, 523, 659].forEach((f, i) => beep(f, 0.18, 'triangle', 0.12, i * 0.12)),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, 0.25, 'triangle', 0.13, i * 0.13)),
  timeup: () => [784, 659, 523, 392].forEach((f, i) => beep(f, 0.25, 'sawtooth', 0.07, i * 0.15)),
};
window.addEventListener('pointerdown', audio);
window.addEventListener('keydown', audio);

// ---------- red (PeerJS) ----------
let peer = null;
let roomCode = sessionStorage.getItem('sf-room') || makeCode();

function controllerUrl() {
  const u = new URL('control.html', location.href);
  u.search = '?sala=' + roomCode + (LOCAL_PEER ? '&afpeer=' + LOCAL_PEER : '');
  u.hash = '';
  return u.toString();
}
function showJoinInfo() {
  $('#code').textContent = roomCode;
  const url = controllerUrl();
  $('#joinurl').textContent = url.replace(/^https?:\/\//, '');
  const qr = qrcode(0, 'M');
  qr.addData(url); qr.make();
  $('#qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
}
function startPeer() {
  const ns = $('#netstatus');
  ns.textContent = 'Conectando con el servidor…'; ns.classList.remove('err');
  peer = new Peer(PEER_PREFIX + roomCode, peerOptions());
  peer.on('open', () => {
    sessionStorage.setItem('sf-room', roomCode);
    showJoinInfo();
    ns.textContent = 'Listo. Esperando jugadores.';
  });
  peer.on('connection', onConnection);
  peer.on('disconnected', () => { ns.textContent = 'Reconectando…'; setTimeout(() => { if (peer && !peer.destroyed) peer.reconnect(); }, 1000); });
  peer.on('error', (e) => {
    if (e.type === 'unavailable-id') { peer.destroy(); roomCode = makeCode(); startPeer(); return; }
    if (e.type === 'peer-unavailable') return;
    console.warn('peer error', e.type, e);
    ns.textContent = 'Problema de conexión (' + e.type + '). Reintentando…'; ns.classList.add('err');
    if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
      setTimeout(() => { if (peer.destroyed || peer.disconnected) { peer.destroy(); startPeer(); } }, 3000);
    }
  });
}

function send(p, msg) { if (p && p.conn && p.conn.open) { try { p.conn.send(msg); } catch { /* ignorar */ } } }

function onConnection(conn) {
  let player = null;
  conn.on('data', (d) => {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'join') {
      const token = String(d.token || '').slice(0, 40);
      const name = String(d.name || '').trim().slice(0, 14) || null;
      let p = token && players.find((s) => s.token === token);
      if (p) { // reconexión
        if (p.conn && p.conn !== conn) { try { p.conn.close(); } catch { /* */ } }
        p.conn = conn; p.connected = true; if (name) p.name = name;
      } else {
        const n = nextColor++;
        p = { id: n, name: name || 'Jugador ' + (players.length + 1), color: colorFor(n), conn, token, connected: true, found: new Set(), lastAt: 0, finishedAt: 0, joinedAt: performance.now() };
        players.push(p);
        sfx.join();
        if (mode !== 'lobby' && game) { giveBoard(p); feed(`${p.name} se unió a la partida`, p.color); }
      }
      player = p;
      send(p, { t: 'welcome', id: p.id, name: p.name, color: p.color });
      if (mode !== 'lobby' && game) sendBoard(p);
      refreshAll();
      return;
    }
    if (!player || !players.includes(player)) return;
    const lead = isLeader(player);
    switch (d.t) {
      case 'sel': onSelect(player, d); break;
      case 'start': if (lead && mode === 'lobby') startGame(); break;
      case 'again': if (lead && mode === 'end') startGame(); break;
      case 'lobby': if (lead && mode === 'end') toLobby(); break;
      case 'opt': if (lead && mode === 'lobby') cycleOption(d.k, d.dir === -1 ? -1 : 1); break;
      case 'ping': send(player, { t: 'pong', ts: d.ts }); break;
    }
  });
  conn.on('close', () => {
    if (!player || player.conn !== conn) return;
    player.connected = false;
    if (mode === 'lobby') players.splice(players.indexOf(player), 1);
    refreshAll();
  });
}

function active() { return players.filter((p) => p.connected); }
function leader() { return players.find((p) => p.connected) || null; }
function isLeader(p) { return leader() === p; }

// ---------- opciones ----------
function catLabel() { return options.cat < 0 ? '🎲 Azar (todos los temas)' : CATEGORIES[options.cat].icon + ' ' + CATEGORIES[options.cat].name; }
function timeLabel() { const t = TIME_OPTIONS[options.time]; return t ? '⏱ ' + t + ' min' : '∞ Sin tiempo'; }
function diffLabel() { const d = DIFFICULTIES[options.diff]; return d.name + ' (' + d.desc + ')'; }
function optLabels() {
  return { mode: MODE_OPTIONS[options.mode].label, cat: catLabel(), words: WORD_OPTIONS[options.words] + ' palabras', diff: diffLabel(), time: timeLabel() };
}
function cycleOption(k, dir) {
  const wrap = (v, n) => (v + dir + n) % n;
  if (k === 'mode') options.mode = wrap(options.mode, MODE_OPTIONS.length);
  else if (k === 'cat') options.cat = ((options.cat + 1 + dir + CATEGORIES.length + 1) % (CATEGORIES.length + 1)) - 1;
  else if (k === 'words') options.words = wrap(options.words, WORD_OPTIONS.length);
  else if (k === 'diff') options.diff = wrap(options.diff, DIFFICULTIES.length);
  else if (k === 'time') options.time = wrap(options.time, TIME_OPTIONS.length);
  else return;
  refreshAll();
}
for (const k of ['mode', 'cat', 'words', 'diff', 'time']) {
  $('#opt-' + k).addEventListener('click', () => cycleOption(k, 1));
  $('#opt-' + k).addEventListener('contextmenu', (e) => { e.preventDefault(); cycleOption(k, -1); });
}
$('#start').addEventListener('click', () => { if (mode === 'lobby') startGame(); });
$('#again').addEventListener('click', () => { if (mode === 'end') startGame(); });
$('#tolobby').addEventListener('click', () => { if (mode === 'end') toLobby(); });
$('#seeboard').addEventListener('click', () => $('#end').classList.add('hidden'));
$('#endnow').addEventListener('click', () => { if (mode === 'play') finish('stop'); else if (mode === 'end') $('#end').classList.remove('hidden'); });

function renderLobby() {
  const box = $('#plist'); box.innerHTML = '';
  if (!players.length) { const e = document.createElement('div'); e.className = 'empty'; e.textContent = 'Esperando jugadores…'; box.append(e); }
  for (const p of players) {
    const el = document.createElement('div'); el.className = 'chip' + (p.connected ? '' : ' off');
    el.style.setProperty('--c', p.color);
    el.textContent = p.name + (isLeader(p) ? ' 👑' : '');
    box.append(el);
  }
  $('#pcount').textContent = players.length;
  const L = optLabels();
  for (const k of Object.keys(L)) $('#opt-' + k).textContent = L[k];
  $('#start').disabled = !active().length;
  $('#start').textContent = active().length ? 'Empezar' : 'Esperando jugadores…';
}

// ---------- partida ----------
function startGame() {
  if (!active().length) return;
  const count = WORD_OPTIONS[options.words];
  const same = MODE_OPTIONS[options.mode].id === 'same';
  game = {
    same, count, cat: options.cat, diff: options.diff,
    catName: catLabel(), timeLimit: TIME_OPTIONS[options.time] * 60000,
    startedAt: performance.now(), winner: null, reason: '', shared: null,
  };
  // quitar a los que se fueron
  for (let i = players.length - 1; i >= 0; i--) if (!players[i].connected) players.splice(i, 1);
  if (same) game.shared = buildPuzzle(pickWords(options.cat, count), options.diff);
  else {
    // mismo tamaño para todos, para que sea parejo
    const sample = pickWords(options.cat, count);
    game.size = Math.max(gridSizeFor(sample), count >= 12 ? 14 : 12);
  }
  for (const p of players) { p.found = new Set(); p.lines = []; p.lastAt = 0; p.finishedAt = 0; p.joinedAt = game.startedAt; giveBoard(p); }
  mode = 'play';
  $('#end').classList.add('hidden');
  $('#feed').innerHTML = '';
  showScreen('game');
  setupGameScreen();
  sfx.start();
  startTimer();
  for (const p of players) sendBoard(p);
  refreshAll();
}

function giveBoard(p) {
  p.found = new Set(); p.lines = []; p.lastAt = 0; p.finishedAt = 0;
  if (game.same) p.puz = game.shared;
  else p.puz = buildPuzzle(pickWords(game.cat, game.count, game.size), game.diff, game.size);
}

function sendBoard(p) {
  send(p, {
    t: 'board', size: p.puz.size, grid: p.puz.grid,
    words: p.puz.placed.map((w) => w.word), same: game.same, cat: game.catName,
  });
}

function onSelect(p, d) {
  if (mode !== 'play' || !p.puz) return;
  const n = (v) => Math.max(0, Math.min(40, Math.floor(+v || 0)));
  const i = checkSelection(p.puz, p.found, n(d.r1), n(d.c1), n(d.r2), n(d.c2));
  if (i < 0) { send(p, { t: 'miss' }); return; }
  const w = p.puz.placed[i];
  p.found.add(i);
  p.lines.push({ i, r: n(d.r1), c: n(d.c1), dr: Math.sign(n(d.r2) - n(d.r1)), dc: Math.sign(n(d.c2) - n(d.c1)), len: w.len });
  p.lastAt = performance.now();
  if (game.same) {
    game.firstBy = game.firstBy || {};
    if (!(i in game.firstBy)) game.firstBy[i] = p.id;
  }
  sfx.found();
  const left = p.puz.placed.length - p.found.size;
  feed(`${p.name} encontró ${game.same ? 'una palabra' : '«' + w.word.toUpperCase() + '»'} · ${left ? 'le faltan ' + left : '¡completó!'}`, p.color);
  send(p, { t: 'hit', i });
  if (p.found.size >= p.puz.placed.length) { p.finishedAt = p.lastAt; finish('all', p); return; }
  refreshAll();
}

function finish(reason, winner = null) {
  if (mode !== 'play') return;
  stopTimer();
  mode = 'end';
  game.reason = reason;
  game.endedAt = performance.now();
  if (!winner) {
    const r = ranking();
    winner = r.length && r[0].found > 0 ? players.find((p) => p.id === r[0].id) : null;
  }
  game.winner = winner ? winner.id : null;
  if (reason === 'time') sfx.timeup(); else sfx.win();
  if (winner) setTimeout(sfx.win, reason === 'time' ? 700 : 0);
  refreshAll();
  clearTimeout(game.overlayT);
  game.overlayT = setTimeout(() => { if (mode === 'end') { renderEnd(); $('#end').classList.remove('hidden'); } }, 1600);
}

function toLobby() {
  stopTimer();
  mode = 'lobby';
  game = null;
  $('#end').classList.add('hidden');
  for (let i = players.length - 1; i >= 0; i--) if (!players[i].connected) players.splice(i, 1);
  showScreen('lobby');
  refreshAll();
}

// Orden: más palabras; empate, quien llegó antes a esa cantidad.
function ranking() {
  return players.filter((p) => p.puz).map((p) => ({
    id: p.id, name: p.name, color: p.color, found: p.found.size, total: p.puz.placed.length,
    at: p.found.size ? p.lastAt - p.joinedAt : Infinity, on: p.connected,
  })).sort((a, b) => b.found - a.found || a.at - b.at);
}

// ---------- tiempo ----------
let timerI = null, lastSec = null;
function startTimer() {
  stopTimer(); lastSec = null;
  timerI = setInterval(() => {
    renderTimer();
    if (!game.timeLimit) return;
    const left = timeLeft();
    const sec = Math.ceil(left / 1000);
    if (sec !== lastSec && sec <= 10 && sec > 0) sfx.tick();
    lastSec = sec;
    if (left <= 0 && mode === 'play') finish('time');
  }, 250);
}
function stopTimer() { clearInterval(timerI); timerI = null; }
function elapsed() { return game ? ((game.endedAt || performance.now()) - game.startedAt) : 0; }
function timeLeft() { return game && game.timeLimit ? Math.max(0, game.timeLimit - elapsed()) : 0; }
function fmt(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function renderTimer() {
  if (!game) return;
  const el = $('#g-timer');
  if (game.timeLimit) { el.textContent = '⏱ ' + fmt(timeLeft()); el.classList.toggle('low', timeLeft() <= 30000 && mode === 'play'); }
  else { el.textContent = '⏱ ' + fmt(elapsed()); el.classList.remove('low'); }
}

// ---------- pantalla de juego ----------
let hostBoard = null;
function setupGameScreen() {
  $('#g-cat').textContent = game.catName;
  $('#g-boardwrap').classList.toggle('hidden', !game.same);
  $('#g-diffinfo').classList.toggle('hidden', game.same);
  $('#g-main').classList.toggle('same', game.same);
  $('#g-wcount').textContent = game.count;
  if (game.same) {
    hostBoard = makeBoard($('#g-board'));
    hostBoard.setGrid(game.shared.size, game.shared.grid);
    hostBoard.setLines([]);
  }
}

function renderGame() {
  if (!game) return;
  renderTimer();
  $('#endnow').textContent = mode === 'play' ? 'Terminar' : 'Resultados';
  if (game.same) {
    // lista de palabras con puntitos de quién la encontró
    const box = $('#g-words'); box.innerHTML = '';
    box.classList.toggle('two', game.shared.placed.length > 8);
    game.shared.placed.forEach((w, i) => {
      const el = document.createElement('div'); el.className = 'wchip';
      const by = players.filter((p) => p.found.has(i));
      if (by.length) el.classList.add('some');
      const t = document.createElement('span'); t.textContent = w.word.toUpperCase();
      const dots = document.createElement('span'); dots.className = 'dots';
      if (game.shared.placed.length > 8) {
        // modo compacto: un puntito con el color del primero que la encontró + cuántos la tienen
        if (by.length) {
          const first = players.find((x) => x.id === (game.firstBy || {})[i]) || by[0];
          const d = document.createElement('i'); d.style.background = first.color; dots.append(d, String(by.length));
        }
      } else {
        for (const p of by.slice(0, 6)) { const d = document.createElement('i'); d.style.background = p.color; dots.append(d); }
        if (by.length > 6) dots.append('+' + (by.length - 6));
      }
      el.append(t, dots);
      box.append(el);
    });
    // al terminar se revelan todas las palabras en el tablero
    if (mode === 'end') {
      hostBoard.setLines(game.shared.placed.map((w, i) => {
        const fid = game.firstBy && game.firstBy[i];
        const p = fid !== undefined ? players.find((x) => x.id === fid) : null;
        return { ...w, color: p ? p.color : '#ffffff', cls: p ? '' : 'missed' };
      }));
    } else hostBoard.setLines([]);
  }
  // carrera
  const ol = $('#g-race'); ol.innerHTML = '';
  const r = ranking();
  ol.classList.toggle('compact', r.length > 8);
  ol.classList.toggle('tiny', r.length > 16);
  r.forEach((x, i) => {
    const li = document.createElement('li');
    li.className = (x.on ? '' : 'off') + (game.winner === x.id ? ' won' : '');
    li.style.setProperty('--c', x.color);
    li.style.setProperty('--p', (100 * x.found / x.total) + '%');
    const pos = document.createElement('span'); pos.className = 'pos'; pos.textContent = i + 1;
    const name = document.createElement('span'); name.className = 'nm'; name.textContent = x.name + (game.winner === x.id ? ' 🏆' : '');
    const bar = document.createElement('span'); bar.className = 'bar';
    const fill = document.createElement('i'); fill.style.width = (100 * x.found / x.total) + '%'; bar.append(fill);
    const cnt = document.createElement('b'); cnt.textContent = x.found + '/' + x.total;
    li.append(pos, name, bar, cnt);
    ol.append(li);
  });
}

function feed(text, color) {
  const f = $('#feed');
  const el = document.createElement('div'); el.className = 'fitem'; el.style.setProperty('--c', color || '#fff');
  el.textContent = text;
  f.prepend(el);
  while (f.children.length > 4) f.lastChild.remove();
  setTimeout(() => el.classList.add('fade'), 4000);
  setTimeout(() => el.remove(), 4800);
}

function endTitle() {
  const w = players.find((p) => p.id === game.winner);
  if (game.reason === 'all' && w) return { title: '🏆 ¡' + w.name + ' encontró todas!', sub: 'Tiempo: ' + fmt(w.finishedAt - w.joinedAt) };
  const head = game.reason === 'time' ? '⏰ ¡Se acabó el tiempo!' : '🏁 Partida terminada';
  return { title: head, sub: w ? 'Gana ' + w.name + ' con más palabras encontradas' : 'Nadie encontró palabras' };
}
function renderEnd() {
  const { title, sub } = endTitle();
  $('#e-title').textContent = title;
  $('#e-sub').textContent = sub;
  const ol = $('#e-rank'); ol.innerHTML = '';
  ranking().slice(0, 10).forEach((r, i) => {
    const li = document.createElement('li'); li.style.setProperty('--c', r.color);
    li.append(document.createTextNode((['🥇', '🥈', '🥉'][i] || (i + 1) + 'º') + ' ' + r.name));
    const b = document.createElement('b'); b.textContent = r.found + '/' + r.total; li.append(b);
    ol.append(li);
  });
  $('#seeboard').classList.toggle('hidden', !game.same);
}

// ---------- sincronización con los teléfonos ----------
function lobbyInfo(p) {
  return { t: 'lobby', leader: isLeader(p), players: players.map((s) => ({ name: s.name, color: s.color, on: s.connected })), opts: optLabels() };
}
function gameInfo(p, r) {
  const pos = r.findIndex((x) => x.id === p.id);
  const top = r[0];
  return {
    t: 'state', mode, leader: isLeader(p),
    found: p.lines || [], total: p.puz ? p.puz.placed.length : 0,
    pos: pos + 1, of: r.length,
    top: top ? { name: top.name, found: top.found, color: top.color, me: top.id === p.id } : null,
    left: Math.round(timeLeft()), limit: game.timeLimit, elapsed: Math.round(elapsed()),
    end: mode === 'end' ? {
      ...endTitle(), win: game.winner === p.id,
      ranking: r.slice(0, 10).map((x) => ({ name: x.name, color: x.color, found: x.found, total: x.total, me: x.id === p.id })),
      solution: p.puz ? p.puz.placed.map((w) => ({ r: w.r, c: w.c, dr: w.dr, dc: w.dc, len: w.len })) : [],
    } : null,
  };
}
function syncPhones() {
  const r = mode === 'lobby' ? null : ranking();
  for (const p of players) {
    if (!p.connected) continue;
    send(p, mode === 'lobby' ? lobbyInfo(p) : gameInfo(p, r));
  }
}

function refreshAll() {
  if (mode === 'lobby') renderLobby(); else renderGame();
  if (mode === 'end' && !$('#end').classList.contains('hidden')) renderEnd();
  syncPhones();
}

function showScreen(id) {
  $('#lobby').classList.toggle('hidden', id !== 'lobby');
  $('#game').classList.toggle('hidden', id !== 'game');
}

$('#fs').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.();
});

// para pruebas automáticas
window.__sf = { get mode() { return mode; }, get game() { return game; }, players, options };

renderLobby();
startPeer();
