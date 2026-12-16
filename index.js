const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');

if (process.env.SESSION_ID && process.env.SESSION_ID != 'empty') {
  try {
    fs.mkdirSync('auth', { recursive: true });
    fs.writeFileSync('auth/creds.json', Buffer.from(process.env.SESSION_ID, 'base64').toString());
  } catch {}
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    browser: ['awbot', 'Chrome', '1.0.0'],
    syncFullHistory: false,
    markOnlineOnConnect: false,
    generateHighQualityLinkPreview: false
  });

  let pairingRequested = false;

  sock.ev.on('creds.update', async () => {
    await saveCreds();
    try {
      if (fs.existsSync('auth/creds.json')) {
        console.log('NEW_SESSION_ID:' + Buffer.from(fs.readFileSync('auth/creds.json', 'utf-8')).toString('base64'));
      }
    } catch {}
  });

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('connection closed, reconnecting:', shouldReconnect);
      if (shouldReconnect) startBot();
    } else if (connection === 'open') {
      console.log('Connected to WhatsApp!');
    }

    // طلب كود الربط مرة وحدة بس
    if (!sock.authState.creds.registered && !pairingRequested) {
      pairingRequested = true;
      setTimeout(async () => {
        try {
          const code = await sock.requestPairingCode('966542904776');
          console.log('PAIRING_CODE:' + code);
        } catch (e) {
          console.log('pairing error', e.message);
        }
      }, 3000);
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg || !msg.message || msg.key.fromMe) return;

    const text = msg.message.conversation
      || msg.message.extendedTextMessage?.text
      || msg.message.imageMessage?.caption
      || msg.message.videoMessage?.caption
      || "";

    if (!text) return;

    if (text.includes("المروج")) {
      await sock.sendMessage(msg.key.remoteJid, { text: "تم" });
    }
  });
}

startBot();
