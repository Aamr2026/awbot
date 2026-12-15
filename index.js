
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');

if (process.env.SESSION_ID && process.env.SESSION_ID !== 'empty') {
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

  sock.ev.on('creds.update', async () => {
    await saveCreds();
    try {
      if (fs.existsSync('auth/creds.json')) {
        console.log('NEW_SESSION_ID:' + Buffer.from(fs.readFileSync('auth/creds.json', 'utf-8')).toString('base64'));
      }
    } catch {}
  });

  // القنص - رد فوري بدون انتظار
  sock.ev.on('messages.upsert', (upsert) => {
    const msg = upsert.messages[0];
    if (!msg || !msg.message || msg.key.fromMe) return;
    const m = msg.message;
    const text = m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || m.documentMessage?.caption || '';
    if (!text) return;
    // يشيل التشكيل ويقنص اي كلمة فيها مرجوع / مروج
    const clean = text.replace(/[ً-ْ]/g, '');
