const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
require('http').createServer((req,res)=>res.end('ok')).listen(process.env.PORT || 10000);
if (process.env.SESSION_ID && process.env.SESSION_ID != 'empty') {
  try { fs.mkdirSync('auth', { recursive: true }); fs.writeFileSync('auth/creds.json', Buffer.from(process.env.SESSION_ID, 'base64').toString()); } catch (e) { }
}
async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), browser: ['awbot', 'Chrome', '1.0.0'], syncFullHistory: false, markOnlineOnConnect: false, generateHighQualityLinkPreview: false, fireInitQueries: false, shouldSyncHistoryMessage: () => false, keepAliveIntervalMs: 5000, connectTimeoutMs: 5000, retryRequestDelayMs: 100, maxMsgRetryCount: 0, getMessage: async () => undefined });
  let pairingSent = false;
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => {
    if (u.connection === 'close' && u.lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) startBot();
    if (u.connection === 'open') { try { console.log('NEW_SESSION_ID:' + Buffer.from(fs.readFileSync('auth/creds.json')).toString('base64')); } catch (e) { } }
    if (!sock.authState.creds.registered && !pairingSent) { pairingSent = true; setTimeout(async () => { try { const code = await sock.requestPairingCode('966542904776'); console.log('PAIRING_CODE:' + code); } catch (e) { } }, 2000); }
  });
  sock.ev.on('messages.upsert', ({ messages }) => {
    const msg = messages[0];
    if (!msg || msg.key.fromMe) return;
    const m = msg.message;
    if (!m) return;
    const text = m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || '';
    if (text.includes("المروج")) { sock.sendMessage(msg.key.remoteJid, { text: "تم" }).catch((e) => { }); }
  });
}
startBot();
