# 🎨 Que desenho é esse? — Jogo de LIVE automática (TikTok)

Jogo de desenhar e adivinhar para a sua LIVE:
- 💬 **Comentário = palpite.** Quem acertar primeiro ganha **+100 pontos**.
- 🎁 **Presente revela uma letra** da palavra.
- ❤️ **Meta de curtidas** (300) revela uma letra grátis.
- ⏰ Rodadas de 60s com dica automática, ranking, confete e sons.

## Como usar (3 passos)

1. **Instale o Node.js** (grátis): https://nodejs.org
2. **Rode o jogo** dentro desta pasta:
   ```bash
   npm install
   node server.js SEU_USUARIO_TIKTOK
   ```
   (ou só `node server.js` e digite o usuário no painel da tela)
3. **Abra a LIVE**: abra http://localhost:3000 no navegador, inicie sua LIVE e, no
   **TikTok LIVE Studio**, adicione uma fonte de *Captura de janela* apontando para o navegador.

> A conexão só funciona com a LIVE **já aberta**. Antes disso, use o modo de teste.

## 📱 Usando no tablet/celular Android (ex.: Galaxy Tab S9 FE)

O TikTok LIVE Studio é só para PC. No tablet, o jogo roda no **Termux** e você transmite a tela
pelo próprio app do TikTok.

1. Instale o **Termux** pela F-Droid (https://f-droid.org/packages/com.termux/). A versão da Play Store está desatualizada.
2. No Termux, rode:
   ```bash
   pkg update -y && pkg install -y nodejs git
   git clone https://github.com/bettiosilva-blip/jogo-live-desenho jogo && cd jogo
   npm install
   termux-wake-lock
   node server.js SEU_USUARIO_TIKTOK
   ```
3. No app do TikTok: **LIVE → Jogos para celular / Compartilhar tela** → iniciar.
4. Abra o **Chrome** em `http://localhost:3000`, deixe o tablet **em pé (retrato)**, toque em ⚙️ para esconder o painel.
   Se não conectou sozinho, abra o painel e toque em **Conectar** (com a LIVE já aberta).

Dicas: em *Configurações → Bateria*, deixe o Termux e o Chrome como **"Sem restrições"** para o Android não fechá-los no meio da LIVE.

## Painel do streamer
- Botão **⚙️** (canto inferior direito) ou tecla **H** esconde/mostra o painel.
- **Testar sem LIVE**: simule comentários e presentes, ou ligue os *bots de teste*.
- **Pular palavra** e **Zerar ranking**.

## Personalizar
No topo de `public/game.js`:
- `CONFIG` → tempo da rodada, pontos, meta de curtidas, dica automática.
- `WORDS` → lista de `['emoji', 'palavra', 'categoria']`. Escreva a palavra sem acento
  (os palpites com acento também são aceitos).

Deu erro? Cole a mensagem na IA 😉
