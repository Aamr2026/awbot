const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

const PHONE = '966542904776';

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth777');
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    browser: ['Chrome', 'Chrome', '1.0'],
  });
  sock.ev.on('creds.update', saveCreds);

  // كود ربط جديد كل 20 ثانية
  setInterval(async () => {
    try {
      if (!sock.authState.creds.registered) {
        const code = await sock.requestPairingCode(PHONE);
        console.log('=== PAIRING CODE:', code, '===');
      }
    } catch (e) {}
  }, 20000);

  sock.ev.on('connection.update', async (u) => {
    const { connection, lastDisconnect } = u;
    if (connection === 'open') console.log('✅ CONNECTED!');
    if (connection === 'close') {
      if (lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) start();
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.fromMe) return;
    const text = m.message.conversation || m.message.extendedTextMessage?.text || '';
    if (text.toLowerCase() === 'ping') {
      await sock.sendMessage(m.key.remoteJid, { text: 'pong ✅ البوت شغال' });
    }
  });
}
start();
