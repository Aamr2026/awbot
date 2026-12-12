const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers } = require('@whiskeysockets/baileys');
const pino = require('pino');

const app = express();
const PORT = process.env.PORT || 10000;

app.get('/', (req, res) => { res.send('Bot is Running - AWBOT-1'); });
app.listen(PORT, () => console.log('Server running on port ' + PORT));

let sock = null;
let isConnected = false;
let lastCodeTime = 0;

// الرقم محطوط هنا على طول - مش محتاج Environment
const phone = "966510078101";

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./auth');
  sock = makeWASocket({
    logger: pino({ level: 'silent' }),
    auth: state,
    browser: Browsers.macOS('Chrome'),
    printQRInTerminal: false,
  });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'open') {
      isConnected = true;
      console.log('✅ تم الربط بنجاح - CONNECTED');
    }
    if (connection === 'close') {
      isConnected = false;
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('Connection Closed, Reconnecting...', shouldReconnect);
      if (shouldReconnect) setTimeout(startBot, 5000);
    }
  });
  if (!sock.authState.creds.registered) {
    await requestCodeWithDelay();
  }
}

async function requestCodeWithDelay() {
  if (isConnected) return;
  try {
    const now = Date.now();
    const passed = now - lastCodeTime;
    if (passed < 60000 && lastCodeTime !== 0) {
      const wait = 60000 - passed;
      console.log(`⏳ استنى ${Math.ceil(wait / 1000)} ثانية قبل الكود الجديد...`);
      await new Promise(r => setTimeout(r, wait));
    }
    const code = await sock.requestPairingCode(phone);
    lastCodeTime = Date.now();
    console.log('====================================');
    console.log('🔥 كود الربط بتاعك - انسخه بسرعة');
    console.log('📱 الرقم: ' + phone);
    console.log('🔑 الكود: ' + code);
    console.log('⏰ الكود ده هي
