// =====================================================
//  QUE DESENHO É ESSE? — lógica do jogo
// =====================================================

// ---------- CONFIGURAÇÕES (mude à vontade) ----------
const CONFIG = {
  roundSeconds: 60,       // tempo de cada rodada
  pointsPerWin: 100,      // pontos por acerto
  likeGoal: 300,          // curtidas para revelar uma letra grátis
  autoHintAt: 20,         // segundos restantes para revelar uma dica automática (0 = desliga)
  pauseAfterRound: 4,     // segundos mostrando a resposta antes da próxima
  keepOneHidden: true,    // presentes nunca revelam a última letra (alguém precisa acertar)
};

// ---------- PALAVRAS (emoji = "desenho") ----------
const WORDS = [
  ['🍕','pizza','comida'], ['🍔','hamburguer','comida'], ['🍟','batata frita','comida'], ['🌭','cachorro quente','comida'],
  ['🍩','rosquinha','comida'], ['🍫','chocolate','comida'], ['🍿','pipoca','comida'], ['🍦','sorvete','comida'],
  ['🎂','bolo','comida'], ['🍉','melancia','fruta'], ['🍌','banana','fruta'], ['🍓','morango','fruta'],
  ['🍍','abacaxi','fruta'], ['🥥','coco','fruta'], ['🍇','uva','fruta'], ['🥑','abacate','fruta'],
  ['🍋','limao','fruta'], ['🍎','maca','fruta'], ['🥕','cenoura','legume'], ['🌽','milho','legume'],
  ['🐶','cachorro','animal'], ['🐱','gato','animal'], ['🦁','leao','animal'], ['🐵','macaco','animal'],
  ['🐘','elefante','animal'], ['🦒','girafa','animal'], ['🐧','pinguim','animal'], ['🐢','tartaruga','animal'],
  ['🦈','tubarao','animal'], ['🐙','polvo','animal'], ['🦋','borboleta','animal'], ['🐝','abelha','animal'],
  ['🐍','cobra','animal'], ['🦓','zebra','animal'], ['🐸','sapo','animal'], ['🦉','coruja','animal'],
  ['🐴','cavalo','animal'], ['🐷','porco','animal'], ['🦄','unicornio','fantasia'], ['🐉','dragao','fantasia'],
  ['👻','fantasma','fantasia'], ['🤖','robo','objeto'], ['🚗','carro','veiculo'], ['✈️','aviao','veiculo'],
  ['🚀','foguete','veiculo'], ['🚲','bicicleta','veiculo'], ['🚢','navio','veiculo'], ['🚁','helicoptero','veiculo'],
  ['🏍️','moto','veiculo'], ['🚂','trem','veiculo'], ['⚽','futebol','esporte'], ['🏀','basquete','esporte'],
  ['🎸','guitarra','objeto'], ['🎹','piano','objeto'], ['📱','celular','objeto'], ['💻','computador','objeto'],
  ['📷','camera','objeto'], ['⌚','relogio','objeto'], ['🔑','chave','objeto'], ['🎈','balao','objeto'],
  ['🎁','presente','objeto'], ['👑','coroa','objeto'], ['💎','diamante','objeto'], ['🕶️','oculos','objeto'],
  ['☂️','guarda chuva','objeto'], ['🔥','fogo','natureza'], ['🌈','arco iris','natureza'], ['🌋','vulcao','natureza'],
  ['🌙','lua','natureza'], ['⭐','estrela','natureza'], ['☀️','sol','natureza'], ['🌵','cacto','natureza'],
  ['🌻','girassol','natureza'], ['🌹','rosa','natureza'], ['⛄','boneco de neve','natureza'], ['🏠','casa','lugar'],
  ['🏰','castelo','lugar'], ['🏖️','praia','lugar'], ['🎃','abobora','festa'], ['🎄','arvore de natal','festa'],
  ['🎅','papai noel','festa'], ['🎆','fogos de artificio','festa'], ['🧲','ima','objeto'], ['🪁','pipa','objeto'],
];

// ---------- ESTADO ----------
const $ = (id) => document.getElementById(id);
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

let state = {
  round: 0, word: '', emoji: '', category: '', revealed: new Set(), giftRevealed: new Set(),
  timeLeft: CONFIG.roundSeconds, active: false, autoHintUsed: false, likes: 0,
};
let scores = JSON.parse(localStorage.getItem('qde_scores') || '{}'); // { id: {name, pts} }
let deck = [];
let timerId = null;

// ---------- SOM (sem arquivos) ----------
let audioCtx;
function beep(freqs, dur = 0.12, type = 'triangle') {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    freqs.forEach((f, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type; o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination);
      const t = audioCtx.currentTime + i * dur;
      g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.start(t); o.stop(t + dur);
    });
  } catch (_) {}
}
const sfx = {
  win: () => beep([523, 659, 784, 1047], 0.11),
  letter: () => beep([880, 1320], 0.08, 'sine'),
  tick: () => beep([440], 0.05, 'square'),
  lose: () => beep([392, 330, 262], 0.16, 'sawtooth'),
};

// ---------- RENDER ----------
function renderWord(solved = false) {
  const el = $('word');
  el.innerHTML = '';
  el.classList.toggle('solved', solved);
  el.style.setProperty('--slot', Math.min(1.6, 15 / (state.word.length * 1.25 + 1)) + 'em');
  [...state.word].forEach((ch, i) => {
    const s = document.createElement('div');
    if (ch === ' ') { s.className = 'slot space'; el.appendChild(s); return; }
    s.className = 'slot';
    if (solved || state.revealed.has(i)) {
      s.textContent = ch.toUpperCase();
      if (state.giftRevealed.has(i) && !solved) s.classList.add('gift');
    }
    if (state._justShown === i) s.classList.add('show');
    el.appendChild(s);
  });
  state._justShown = null;
}

function renderRanking() {
  const top = Object.values(scores).sort((a, b) => b.pts - a.pts).slice(0, 6);
  const medals = ['🥇', '🥈', '🥉'];
  $('ranking').innerHTML = top.length
    ? top.map((p, i) => `<li><span class="pos">${medals[i] || i + 1 + 'º'}</span><span class="nm">${esc(p.name)}</span><span class="pt">${p.pts}</span></li>`).join('')
    : '<li style="opacity:.6;font-weight:600">Ninguém pontuou ainda...</li>';
}

function feed(html, cls = '') {
  const li = document.createElement('li');
  li.className = cls; li.innerHTML = html;
  const f = $('feed');
  f.insertBefore(li, f.firstChild);
  while (f.children.length > 14) f.removeChild(f.lastChild);
}

function banner(html, ms = 2500) {
  const b = $('banner');
  b.innerHTML = html; b.classList.add('on');
  clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), ms);
}

function confetti() {
  const colors = ['#ff6a1a', '#151515', '#22c55e', '#facc15', '#3b82f6', '#ec4899'];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + '%';
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = 1.6 + Math.random() * 1.8 + 's';
    c.style.animationDelay = Math.random() * 0.4 + 's';
    $('stage').appendChild(c);
    setTimeout(() => c.remove(), 4000);
  }
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- RODADAS ----------
function nextWord() {
  if (!deck.length) deck = [...WORDS].sort(() => Math.random() - 0.5);
  return deck.pop();
}

function startRound() {
  const [emoji, word, category] = nextWord();
  state = { ...state, round: state.round + 1, word, emoji, category, revealed: new Set(), giftRevealed: new Set(),
            timeLeft: CONFIG.roundSeconds, active: true, autoHintUsed: false };
  $('roundNum').textContent = state.round;
  $('emoji').textContent = emoji;
  $('category').textContent = `${category} • ${word.replace(/ /g, '').length} letras`;
  renderWord();
  updateTimer();
  clearInterval(timerId);
  timerId = setInterval(tick, 1000);
}

function tick() {
  if (!state.active) return;
  state.timeLeft--;
  updateTimer();
  if (CONFIG.autoHintAt && !state.autoHintUsed && state.timeLeft === CONFIG.autoHintAt) {
    state.autoHintUsed = true;
    if (revealLetter(false)) feed('💡 <b>Dica automática!</b> Uma letra foi revelada');
  }
  if (state.timeLeft <= 5 && state.timeLeft > 0) sfx.tick();
  if (state.timeLeft <= 0) endRound(null);
}

function updateTimer() {
  const t = $('timer');
  t.textContent = Math.max(0, state.timeLeft);
  t.classList.toggle('low', state.timeLeft <= 10);
}

function hiddenIndexes() {
  return [...state.word].map((c, i) => i).filter((i) => state.word[i] !== ' ' && !state.revealed.has(i));
}

// Revela uma letra aleatória. Retorna true se revelou.
function revealLetter(fromGift = true) {
  if (!state.active) return false;
  const hidden = hiddenIndexes();
  if (hidden.length <= (CONFIG.keepOneHidden ? 1 : 0)) return false;
  const i = hidden[Math.floor(Math.random() * hidden.length)];
  // revela todas as ocorrências daquela letra? Não — só uma, pra render mais presentes 😉
  state.revealed.add(i);
  if (fromGift) state.giftRevealed.add(i);
  state._justShown = i;
  renderWord();
  sfx.letter();
  return true;
}

function endRound(winner) {
  if (!state.active) return;
  state.active = false;
  clearInterval(timerId);
  renderWord(true);
  if (winner) {
    const s = scores[winner.id] || { name: winner.name, pts: 0 };
    s.name = winner.name; s.pts += CONFIG.pointsPerWin;
    scores[winner.id] = s;
    localStorage.setItem('qde_scores', JSON.stringify(scores));
    renderRanking();
    feed(`🏆 <b>@${esc(winner.name)}</b> acertou! +${CONFIG.pointsPerWin}`, 'win');
    banner(`🎉 @${esc(winner.name)} ACERTOU!<small>${state.word.toUpperCase()} • +${CONFIG.pointsPerWin} pontos</small>`, CONFIG.pauseAfterRound * 1000 - 300);
    confetti();
    sfx.win();
  } else {
    feed(`⏰ Tempo esgotado! Era <b>${state.word.toUpperCase()}</b>`);
    banner(`⏰ TEMPO ESGOTADO!<small>A resposta era ${state.word.toUpperCase()}</small>`, CONFIG.pauseAfterRound * 1000 - 300);
    sfx.lose();
  }
  setTimeout(startRound, CONFIG.pauseAfterRound * 1000);
}

// ---------- EVENTOS DA LIVE ----------
function onChat(user, comment) {
  const c = norm(comment);
  if (!c) return;
  feed(`<b>${esc(user.name)}:</b> ${esc(comment)}`);
  if (!state.active) return;
  const target = norm(state.word);
  // aceita a palavra com ou sem espaço, e o palpite no meio da frase
  if (c === target || c.replace(/ /g, '') === target.replace(/ /g, '') || (` ${c} `).includes(` ${target} `)) {
    endRound(user);
  }
}

function onGift(user, giftName, count = 1) {
  let revealedAny = 0;
  for (let k = 0; k < Math.min(count, 10); k++) if (revealLetter(true)) revealedAny++;
  feed(`🎁 <b>${esc(user.name)}</b> enviou ${count > 1 ? count + 'x ' : ''}${esc(giftName)}${revealedAny ? ` → ${revealedAny} letra${revealedAny > 1 ? 's' : ''}!` : ''}`, 'gift');
  if (revealedAny) banner(`🎁 ${esc(user.name)} revelou ${revealedAny > 1 ? revealedAny + ' letras' : 'uma letra'}!`, 1600);
}

function onLike(user, count = 1) {
  state.likes += count;
  if (state.likes >= CONFIG.likeGoal) {
    state.likes -= CONFIG.likeGoal;
    if (revealLetter(false)) feed('❤️ <b>Meta de curtidas!</b> Letra grátis revelada');
  }
  $('likeCount').textContent = state.likes;
}

function onFollow(user) { feed(`➕ <b>${esc(user.name)}</b> começou a seguir!`); }

// ---------- CONEXÃO COM O SERVIDOR (server.js) ----------
let ws;
function connectWS() {
  if (location.protocol === 'file:' || location.hostname.endsWith('github.io')) { setStatus(false, 'Modo demonstração — para conectar na LIVE, rode o node server.js'); return; }
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === 'status') { setStatus(m.connected, m.message); if (m.user) $('username').value = '@' + m.user; }
    if (m.type === 'chat') onChat(m.user, m.comment);
    if (m.type === 'gift') onGift(m.user, m.giftName, m.count);
    if (m.type === 'like') onLike(m.user, m.count);
    if (m.type === 'follow') onFollow(m.user);
  };
  ws.onclose = () => { setStatus(false, 'Servidor desligado — reconectando...'); setTimeout(connectWS, 2000); };
}
function setStatus(ok, msg) { const s = $('status'); s.textContent = msg; s.classList.toggle('ok', !!ok); }

// ---------- PAINEL DO STREAMER ----------
$('btnConnect').onclick = () => {
  const u = $('username').value.trim();
  if (!u) return;
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'connect', username: u }));
  else setStatus(false, 'Rode "node server.js" para conectar na LIVE');
};
const fakeUser = () => { const n = $('fakeUser').value.trim() || 'teste'; return { id: 'fake_' + n, name: n }; };
$('btnChat').onclick = () => { onChat(fakeUser(), $('fakeMsg').value || '???'); $('fakeMsg').value = ''; };
$('fakeMsg').addEventListener('keydown', (e) => e.key === 'Enter' && $('btnChat').click());
$('btnGift').onclick = () => onGift(fakeUser(), 'Rosa', 1);
$('btnSkip').onclick = () => { if (state.active) endRound(null); };
$('btnReset').onclick = () => { if (confirm('Zerar o ranking?')) { scores = {}; localStorage.removeItem('qde_scores'); renderRanking(); } };
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key.toLowerCase() === 'h') $('control').classList.toggle('hidden');
});

$('toggle').onclick = () => $('control').classList.toggle('hidden');

// Mantém a tela do tablet/celular ligada durante a LIVE
async function keepAwake() { try { await navigator.wakeLock?.request('screen'); } catch (_) {} }
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && keepAwake());
document.addEventListener('click', keepAwake, { once: true });

// Bots de teste: simulam a galera comentando, curtindo e mandando presentes
const BOT_NAMES = ['bia', 'joao_gamer', 'lari', 'pedrinho', 'mari.s', 'lucas10', 'ana_clara', 'davi'];
const BOT_MSGS = ['kkkkk', 'que isso?', 'sei não', 'muito fácil', 'oi live!', 'manda mais', 'difícil hein', 'ahh'];
let botTimer = null;
$('autoBots').onchange = (e) => {
  clearInterval(botTimer);
  if (!e.target.checked) return;
  botTimer = setInterval(() => {
    const name = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
    const user = { id: 'bot_' + name, name };
    const r = Math.random();
    if (r < 0.08) onGift(user, ['Rosa', 'TikTok', 'Coração', 'GG'][Math.floor(Math.random() * 4)], 1 + Math.floor(Math.random() * 2));
    else if (r < 0.2) onLike(user, 15 + Math.floor(Math.random() * 30));
    else if (r < 0.3 && state.active && state.timeLeft < CONFIG.roundSeconds - 8) onChat(user, state.word);
    else if (r < 0.55) {
      const other = WORDS[Math.floor(Math.random() * WORDS.length)][1];
      onChat(user, other);
    } else onChat(user, BOT_MSGS[Math.floor(Math.random() * BOT_MSGS.length)]);
  }, 1200);
};

// ---------- INÍCIO ----------
$('likeGoal').textContent = CONFIG.likeGoal;
renderRanking();
feed('🎨 Jogo iniciado! Comente seu palpite');
connectWS();
startRound();
