// Ajustes compartidos entre la pantalla y los teléfonos.
export const PEER_PREFIX = 'sopa-fiesta-v1-';

// Colores de jugador: los primeros 12 son fijos; después se generan por tono.
const BASE = ['#ff4d4d', '#3d8bff', '#2fd36b', '#ffd23d', '#c86bff', '#ff8a3d', '#3de0d0', '#ff6bc1',
  '#a3e635', '#8b9cff', '#f5a3a3', '#e2c290'];
export function colorFor(i) {
  if (i < BASE.length) return BASE[i];
  return `hsl(${Math.round((i * 137.5) % 360)} 80% 62%)`;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function makeCode() {
  let s = '';
  for (let i = 0; i < 4; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return s;
}
// Para pruebas locales: ?afpeer=localhost:9000 usa un PeerServer propio.
export const LOCAL_PEER = new URLSearchParams(location.search).get('afpeer');

export function peerOptions() {
  // Servidor público de señalización de PeerJS; STUN de Google + TURN público de PeerJS.
  const local = LOCAL_PEER ? { host: LOCAL_PEER.split(':')[0], port: +(LOCAL_PEER.split(':')[1] || 9000), path: '/', secure: false } : {};
  return {
    ...local,
    debug: 1,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
      ],
    },
  };
}
