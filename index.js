const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
require('http').createServer((req,res)=>res.end('ok')).listen(process.env.PORT || 10000);

if (process.env.SESSION_ID && process.env.SESSION_ID != 'empty') {
  try { fs.mkdirSync('auth', { recursive: true }); fs.writeFileSync('auth/creds.json', Buffer.from(process.env.SESSION_ID, 'base64').toString()); } catch {}
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    browser: ['awbot', 'Chrome', '1.0.0'],
    syncFullHistory: false,
    markOnlineOnConnect: false,
    generateHighQualityLinkPreview: false,
    fireInitQueries: false,
    shouldSyncHistoryMessage: () => false,
    keepAliveIntervalMs: 5000,
    connectTimeoutMs: 5000,
    retryRequestDelayMs: 100,
    maxMsgRetryCount: 0,
    getMessage: async () => undefined
  });

  let pairingSent = false;
  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (u) => {
    if (u.connection === 'close' && u.lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) startBot();
    if (!sock.authState.creds.registered && !pairingSent) {
      pairingSent = true;
      setTimeout(async () => {
        try { const code = await sock.requestPairingCode('966542904776'); console.log('PAIRING_CODE:' + code); }
