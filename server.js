// =====================================================
//  QUE DESENHO É ESSE? — Jogo de LIVE automática (TikTok)
//  Comentário = palpite (vale ponto) | Presente = revela letra
// =====================================================
//  Uso:
//    npm install
//    node server.js seu_usuario_tiktok      (ou só "node server.js" e conecte pela tela)
//    Abra http://localhost:3000 e capture a janela no TikTok LIVE Studio
// =====================================================

const path = require('path');
const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');
const { TikTokLiveConnection, WebcastEvent, ControlEvent } = require('tiktok-live-connector');

const PORT = process.env.PORT || 3000;
const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

let tiktok = null;
let currentUser = null;
let status = { connected: false, user: null, message: 'Desconectado' };

function broadcast(msg) {
  const data = JSON.stringify(msg);
  wss.clients.forEach((c) => c.readyState === 1 && c.send(data));
}

function setStatus(connected, message) {
  status = { connected, user: currentUser, message };
  broadcast({ type: 'status', ...status });
  console.log(`[status] ${message}`);
}

function userOf(data) {
  const u = data.user || data;
  return {
    id: u.uniqueId || u.userId || 'anon',
    name: u.nickname || u.uniqueId || 'anônimo',
    avatar: u.profilePicture?.url?.[0] || u.profilePictureUrl || '',
  };
}

async function connectTikTok(username) {
  username = String(username || '').trim().replace(/^@/, '');
  if (!username) return;
  if (tiktok) {
    try { tiktok.disconnect(); } catch (_) {}
    tiktok = null;
  }
  currentUser = username;
  setStatus(false, `Conectando em @${username}...`);

  tiktok = new TikTokLiveConnection(username, { enableExtendedGiftInfo: true });

  tiktok.on(WebcastEvent.CHAT, (data) => {
    broadcast({ type: 'chat', user: userOf(data), comment: data.comment || '' });
  });

  tiktok.on(WebcastEvent.GIFT, (data) => {
    const giftType = data.giftDetails?.giftType ?? data.giftType;
    // Presentes em sequência (streak): só conta quando a sequência termina
    if (giftType === 1 && !data.repeatEnd) return;
    broadcast({
      type: 'gift',
      user: userOf(data),
      giftName: data.giftDetails?.giftName || data.giftName || 'Presente',
      count: data.repeatCount || 1,
      diamonds: data.giftDetails?.diamondCount ?? data.diamondCount ?? 1,
    });
  });

  tiktok.on(WebcastEvent.LIKE, (data) => {
    broadcast({ type: 'like', user: userOf(data), count: data.likeCount || 1 });
  });

  tiktok.on(WebcastEvent.FOLLOW, (data) => broadcast({ type: 'follow', user: userOf(data) }));
  tiktok.on(WebcastEvent.STREAM_END, () => setStatus(false, 'A LIVE terminou'));
  tiktok.on(ControlEvent.DISCONNECTED, () => setStatus(false, 'Desconectado da LIVE'));
  tiktok.on(ControlEvent.ERROR, (err) => console.error('[tiktok erro]', err?.message || err));

  try {
    const state = await tiktok.connect();
    setStatus(true, `Conectado na LIVE de @${username} (sala ${state.roomId})`);
  } catch (err) {
    setStatus(false, `Não foi possível conectar em @${username}: ${err?.message || err}. A LIVE está aberta?`);
  }
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'status', ...status }));
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === 'connect') connectTikTok(msg.username);
    if (msg.type === 'disconnect' && tiktok) { tiktok.disconnect(); tiktok = null; }
  });
});

server.listen(PORT, () => {
  console.log('==============================================');
  console.log(`  🎨 Jogo rodando! Abra: http://localhost:${PORT}`);
  console.log('  Capture essa janela no TikTok LIVE Studio.');
  console.log('==============================================');
  const userArg = process.argv[2] || process.env.TIKTOK_USER;
  if (userArg) connectTikTok(userArg);
});
