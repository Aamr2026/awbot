
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
require('http').createServer((req,res)=>res.end('ok')).listen(process.env.PORT || 10000);

if (process.env.SESSION_ID && process.env.SESSION_ID != 'empty') {
  try { fs.mkdirSync('auth', { recursive: true }); fs.writeFileSync('auth/creds.json', Buffer.from(process.env.SESSION_ID, 'base64').toString()); } catch(e){}
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    browser: ['awbot', 'Chrome', '1.0.0']
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (u) => {
    console.log('CONNECTION:', u.connection);
    if (u.connection === 'close' && u.lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) {
      startBot();
    }
  });

  // اطلب الكود على طول اذا مو مسجل
  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode('966542904776');
        console.log('PAIRING_CODE:' + code);
      } catch(e){ console.log('PAIRING_ERROR:' + e.message); }
    }, 3000);
  }

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg || msg.key.fromMe) return;
    const text = msg.message?.conversation || msg.message?.extendedTextMessage?.text || '';
    if (text && text.includes('المروج')) {
      await sock.sendMessage(msg.key.remoteJid, { text: 'تم' });
    }
  });
}

startBot();
