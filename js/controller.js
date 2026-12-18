// Control desde el teléfono: se conecta a la pantalla por WebRTC (PeerJS), muestra tu sopa de letras
// y envía las palabras que marcas deslizando el dedo.
import { PEER_PREFIX, peerOptions } from './net.js';
import { makeBoard } from './board.js';

const $ = (s) => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem('sf-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('sf-' + k, JSON.stringify(v)); } catch { /* */ } },
};
// identificador de este teléfono para recuperar el lugar si se corta la conexión (por pestaña)
let token = sessionStorage.getItem('sf-token');
if (!token) { token = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('sf-token', token); }

let peer = null, conn = null, room = null, me = null, joined = false, wantConnected = false;
let board = null, words = [], state = null, showSolution = false;

function show(id) { for (const s of ['join', 'wait', 'play', 'end']) $('#' + s).classList.toggle('hidden', s !== id); }

const params = new URLSearchParams(location.search);
$('#room').value = (params.get('sala') || store.get('room', '') || '').toUpperCase();
$('#name').value = store.get('name', '');

$('#joinbtn').addEventListener('click', () => {
  const r = $('#room').value.trim().toUpperCase();
  if (r.length !== 4) { setJoinStatus('Escribe el código de 4 letras que aparece en la pantalla.', true); return; }
  store.set('name', $('#name').value.trim()); store.set('room', r);
  room = r;
  requestWakeLock();
  connect();
});
function setJoinStatus(t, err) { const s = $('#joinstatus'); s.textContent = t; s.classList.toggle('err', !!err); }

let wakeLock = null;
async function requestWakeLock() { try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch { /* */ } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wantConnected) {
    requestWakeLock();
    if (!conn || !conn.open) connect();
  }
});

// ---------- conexión ----------
function connect() {
  wantConnected = true;
  $('#joinbtn').disabled = true;
  if (!joined) setJoinStatus('Conectando…');
  if (!peer || peer.destroyed) {
    peer = new Peer(undefined, peerOptions());
    peer.on('open', () => openConn());
    peer.on('error', (e) => {
      if (!joined) {
        setJoinStatus(e.type === 'peer-unavailable' ? 'No encontré la sala ' + room + '. Revisa el código en la pantalla.' : 'Error de conexión (' + e.type + '). Intenta de nuevo.', true);
        $('#joinbtn').disabled = false; wantConnected = false;
      } else retrySoon();
    });
    peer.on('disconnected', () => { if (wantConnected) setTimeout(() => { if (peer && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1000); });
  } else if (peer.open) openConn();
  else if (peer.disconnected) peer.reconnect();
}
let retryT = null;
function retrySoon() { clearTimeout(retryT); retryT = setTimeout(() => { if (wantConnected && (!conn || !conn.open)) connect(); }, 2000); }

function openConn() {
  if (conn) { try { conn.close(); } catch { /* */ } }
  const c = peer.connect(PEER_PREFIX + room, { reliable: true, serialization: 'json' });
  conn = c;
  const timeout = setTimeout(() => {
    if (!c.open && conn === c) {
      if (!joined) { setJoinStatus('La pantalla no responde. ¿Está abierta la sala ' + room + '?', true); $('#joinbtn').disabled = false; wantConnected = false; }
      else retrySoon();
    }
  }, 12000);
  c.on('open', () => { clearTimeout(timeout); $('#conn').classList.add('hidden'); c.send({ t: 'join', name: $('#name').value.trim(), token }); });
  c.on('data', onData);
  c.on('close', () => { if (conn === c && wantConnected && joined) { $('#conn').classList.remove('hidden'); retrySoon(); } });
  c.on('error', () => { if (conn === c && joined) retrySoon(); });
}
function send(msg) { if (conn && conn.open) { try { conn.send(msg); } catch { /* */ } } }
function vibrate(p) { try { navigator.vibrate?.(p); } catch { /* */ } }

// ---------- mensajes de la pantalla ----------
function onData(d) {
  if (!d || typeof d !== 'object') return;
  switch (d.t) {
    case 'welcome':
      me = d; joined = true;
      document.documentElement.style.setProperty('--me', d.color);
      $('#me').style.background = d.color;
      $('#me').textContent = d.name;
      show('wait');
      break;
    case 'lobby': renderLobby(d); break;
    case 'board': setBoard(d); break;
    case 'state': renderState(d); break;
    case 'hit': pending = null; board && board.setPreview(null); vibrate([30, 40, 60]); flash('¡Encontraste ' + (words[d.i] || '').toUpperCase() + '!', 'good'); break;
    case 'miss': missed(); break;
  }
}

function renderLobby(d) {
  state = null; showSolution = false;
  show('wait');
  $('#plist').innerHTML = '';
  for (const p of d.players) {
    const el = document.createElement('div');
    const dot = document.createElement('i'); dot.style.background = p.color;
    el.append(dot, document.createTextNode(p.name)); $('#plist').append(el);
  }
  for (const k of ['mode', 'cat', 'words', 'diff', 'time']) $('#o-' + k).textContent = d.opts[k];
  $('#waitinfo').textContent = [d.opts.mode, d.opts.cat, d.opts.words, d.opts.diff, d.opts.time].join(' · ');
  $('#leaderbox').classList.toggle('hidden', !d.leader);
  $('#waitinfo').classList.toggle('hidden', d.leader);
  $('#waitmsg').classList.toggle('hidden', d.leader);
}
document.querySelectorAll('.pick button').forEach((b) => b.addEventListener('click', () => send({ t: 'opt', k: b.dataset.k, dir: +b.dataset.d })));
$('#startbtn').addEventListener('click', () => send({ t: 'start' }));
$('#againbtn').addEventListener('click', () => send({ t: 'again' }));
$('#lobbybtn').addEventListener('click', () => send({ t: 'lobby' }));
$('#e-see').addEventListener('click', () => { showSolution = true; show('play'); $('#p-back').classList.remove('hidden'); drawLines(); });
$('#p-back').addEventListener('click', () => { showSolution = false; $('#p-back').classList.add('hidden'); drawLines(); if (state && state.end) renderEnd(state); });

// ---------- tablero ----------
function setBoard(d) {
  if (!board) board = makeBoard($('#p-board'));
  board.setGrid(d.size, d.grid);
  words = d.words;
  showSolution = false; pending = null; anchor = null;
  $('#p-back').classList.add('hidden');
  board.setPreview(null);
  $('#p-cat').textContent = d.cat + (d.same ? ' · mismo tablero' : ' · tu propio tablero');
  flash('Desliza el dedo sobre una palabra', '');
  show('play');
  vibrate([60, 40, 60]);
}

function drawLines() {
  if (!board || !state) return;
  const list = state.found.map((x) => ({ ...x, color: me.color }));
  if (showSolution && state.end) {
    const got = new Set(state.found.map((x) => x.i));
    state.end.solution.forEach((s, i) => { if (!got.has(i)) list.push({ ...s, color: '#ffffff', cls: 'missed' }); });
  }
  board.setLines(list);
}

let timerI = null;
function renderState(d) {
  state = d;
  if (d.mode === 'end' && !showSolution) renderEnd(d);
  else if (d.mode !== 'end') show('play');
  drawLines();
  const got = new Set(d.found.map((x) => x.i));
  $('#p-count').textContent = got.size + ' de ' + d.total;
  $('#p-rank').textContent = d.of > 1 ? 'Vas ' + d.pos + 'º de ' + d.of : '';
  if (d.top && !d.top.me && d.of > 1) $('#p-rank').textContent += ' · Líder: ' + d.top.name + ' (' + d.top.found + ')';
  const pw = $('#p-words'); pw.innerHTML = '';
  words.forEach((w, i) => {
    const s = document.createElement('span'); s.className = 'pw' + (got.has(i) ? ' got' : '');
    s.textContent = w.toUpperCase(); pw.append(s);
  });
  // tiempo
  clearInterval(timerI);
  const t0 = performance.now();
  const tick = () => {
    const el = $('#p-timer');
    if (d.mode === 'end') { el.textContent = '🏁'; return; }
    const ms = d.limit ? d.left - (performance.now() - t0) : d.elapsed + (performance.now() - t0);
    const s = Math.max(0, Math.ceil(ms / 1000));
    el.textContent = '⏱ ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    el.classList.toggle('low', !!d.limit && ms < 30000);
  };
  tick();
  if (d.mode === 'play') timerI = setInterval(tick, 500);
}

function renderEnd(d) {
  show('end');
  const e = d.end;
  $('#e-title').textContent = e.win ? '🏆 ¡Ganaste!' : e.title;
  $('#e-sub').textContent = e.sub;
  const ol = $('#e-list'); ol.innerHTML = '';
  e.ranking.forEach((r, i) => {
    const li = document.createElement('li'); li.style.setProperty('--c', r.color);
    if (r.me) li.classList.add('me');
    li.append(document.createTextNode((['🥇', '🥈', '🥉'][i] || (i + 1) + 'º') + ' ' + r.name));
    const b = document.createElement('b'); b.textContent = r.found + '/' + r.total; li.append(b);
    ol.append(li);
  });
  if (!e.ranking.some((r) => r.me)) { const li = document.createElement('li'); li.className = 'me'; li.style.setProperty('--c', me.color); li.textContent = d.pos + 'º ' + me.name; ol.append(li); }
  $('#e-leader').classList.toggle('hidden', !d.leader);
  $('#e-wait').classList.toggle('hidden', d.leader);
  if (e.win) vibrate([100, 50, 100, 50, 200]);
}

// ---------- seleccionar palabras con el dedo ----------
let drag = null, anchor = null, pending = null;
const DIRS = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];

// Ajusta el final a la recta más cercana (horizontal, vertical o diagonal) y lo mantiene dentro del tablero.
function snap(a, b) {
  const dy = b.r - a.r, dx = b.c - a.c;
  if (!dy && !dx) return { r: a.r, c: a.c, dr: 0, dc: 1, len: 1 };
  const k = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
  const [dr, dc] = DIRS[k];
  let len = (dr && dc ? Math.round((Math.abs(dx) + Math.abs(dy)) / 2) : Math.max(Math.abs(dx), Math.abs(dy))) + 1;
  const n = board.size;
  while (len > 1) {
    const er = a.r + dr * (len - 1), ec = a.c + dc * (len - 1);
    if (er >= 0 && ec >= 0 && er < n && ec < n) break;
    len--;
  }
  return { r: a.r, c: a.c, dr, dc, len };
}
function canPlay() { return state && state.mode === 'play' && !showSolution; }
function preview(sel) { board.setPreview(sel, me ? me.color : '#fff'); }

const pb = $('#p-board');
pb.addEventListener('pointerdown', (e) => {
  if (!board || !canPlay()) return;
  e.preventDefault();
  pb.setPointerCapture?.(e.pointerId);
  const cell = board.cellAt(e.clientX, e.clientY);
  if (!cell.inside) return;
  drag = { start: cell, sel: snap(cell, cell), moved: false };
  preview(drag.sel);
});
pb.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const cell = board.cellAt(e.clientX, e.clientY);
  const sel = snap(drag.start, cell);
  if (sel.len > 1) drag.moved = true;
  if (sel.len !== drag.sel.len || sel.dr !== drag.sel.dr || sel.dc !== drag.sel.dc) { drag.sel = sel; preview(sel); if (sel.len > 1) vibrate(5); }
});
function endDrag() {
  if (!drag) return;
  const d = drag; drag = null;
  if (d.moved && d.sel.len > 1) { anchor = null; submit(d.sel); return; }
  // toque sin deslizar: primer toque marca el inicio, segundo toque el final
  if (anchor && (anchor.r !== d.start.r || anchor.c !== d.start.c)) {
    const sel = snap(anchor, d.start); anchor = null;
    preview(sel); submit(sel);
  } else if (anchor) { anchor = null; preview(null); } else { anchor = d.start; preview(d.sel); flash('Ahora toca la última letra (o desliza)', ''); }
}
pb.addEventListener('pointerup', endDrag);
pb.addEventListener('pointercancel', () => { drag = null; preview(null); });

function submit(sel) {
  if (sel.len < 2) { preview(null); return; }
  pending = sel;
  send({ t: 'sel', r1: sel.r, c1: sel.c, r2: sel.r + sel.dr * (sel.len - 1), c2: sel.c + sel.dc * (sel.len - 1) });
  setTimeout(() => { if (pending === sel) { pending = null; preview(null); } }, 3000);
}
function missed() {
  pending = null;
  board.setPreview(null);
  vibrate(120);
  pb.classList.remove('shake'); void pb.offsetWidth; pb.classList.add('shake');
  flash('Esa no es una de tus palabras', 'bad');
}
let flashT = null;
function flash(text, kind) {
  const m = $('#p-msg'); m.textContent = text; m.className = 'pmsg ' + kind;
  clearTimeout(flashT);
  if (kind) flashT = setTimeout(() => { m.textContent = 'Desliza el dedo sobre una palabra'; m.className = 'pmsg'; }, 2200);
}

// mantener viva la conexión
setInterval(() => send({ t: 'ping', ts: Date.now() }), 5000);

// para pruebas automáticas
window.__sfc = { send };
