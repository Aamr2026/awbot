
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
require('http').createServer((req,res)=>res.end('ok')).listen(process.env.PORT || 10000);

if (process.env.SESSION_ID && process.env.SESSION_ID != 'empty') {
  try { fs.mkdirSync('auth', { recursive: true }); fs.writeFileSync('auth/creds.json', Buffer.from(process.env.SESSION_ID, 'base64').toString()); } catch(e){}
}

let sock = null;
let restarting = false;

async function startBot() {
  if (restarting) return;
  restarting = true;
  try { if (sock) await sock.end(); } catch(e){}
  sock = null;
  restarting = false;

  const { state, saveCreds } = await useMultiFileAuthState('auth');
  sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), browser: ['awbot', 'Chrome', '1.0.0'] });
  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (u) => {
    console.log('CONNECTION:', u.connection);
    if (u.connection === 'close') {
      const code = u.lastDisconnect?.error?.output?.statusCode;
      console.log('CLOSE_CODE:', code);
      if (code === DisconnectReason.loggedOut) {
        console.log('LOGGED_OUT_NEED_PAIRING');
      } else {
        setTimeout(() => { startBot(); }, 5000);
      }
    }
  });

  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode('966542904776');
        console.log('PAIRING_CODE:' + code);
      } catch(e){ console.log('PAIRING_ERROR:' + e.message); }
    }, 3000);
  }

  sock.ev.on('messages.upsert', async (m) => {
    try {
      const msg = m.messages[0];
      if (!msg || msg.key.fromMe) return;
      const text = msg.message?.conversation || msg.message?.extendedTextMessage?.text || msg.message?.ephemeralMessage?.message?.extendedTextMessage?.text || msg.message?.ephemeralMessage?.message?.conversation || '';
      console.log('GOT_MSG:', text);
      if (text && text.includes('المروج')) {
        await sock.sendMessage(msg.key.remoteJid, { text: 'تم' });
        console.log('REPLIED_TM');
      }
    } catch(e){ console.log('MSG_ERROR:' + e.message); }
  });
}
startBot();
