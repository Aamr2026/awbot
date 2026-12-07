
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const http = require('http');

const PHONE = '966542904776';

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('awbot is running');
}).listen(PORT, () => console.log('Server on ' + PORT));

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth2');
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: true,
    browser: ['Chrome (Linux)', '', '']
  });

  sock.ev.on('creds.update', saveCreds);

  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(PHONE);
        console.log('=== PAIRING CODE: ' + code + ' ===');
      } catch (e) {
        console.log('Pairing error:', e.message);
      }
    }, 3000);
  }

  sock.ev.on('connection.update', (u) => {
    if (u.connection === 'open') console.log('Connected - البوت شغال ✅');
    if (u.connection === 'close' && u.lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) start();
  });

  sock.ev.on('messages.upsert', async (n) => {
    const msg = n.messages[0];
    if (!msg.message || msg.key.fromMe) return;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    console.log('Received:', text);
    if (text.includes('المروج')) {
      await sock.sendMessage(msg.key.remoteJid, { text: 'القنص تم' }, { quoted: msg });
      console.log('تم الرد على المروج ✅');
    }
  });
}
start();
