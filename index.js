
const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers } = require('@whiskeysockets/baileys');
const pino = require('pino');

const app = express();
const PORT = process.env.PORT || 10000;

app.get('/', (req, res) => { res.send('Bot is Running'); });
app.listen(PORT, () => console.log('Server running on port ' + PORT));

let sock = null;
let isConnected = false;
let lastCodeTime = 0;
const phone = "966542904776";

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
      console.log('CONNECTED SUCCESS');
    }
    if (connection === 'close') {
      isConnected = false;
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('Connection Closed Reconnecting ' + shouldReconnect);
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
      console.log('Wait ' + Math.ceil(wait / 1000) + ' sec before new code');
      await new Promise(r => setTimeout(r, wait));
    }
    const code = await sock.requestPairingCode(phone);
    lastCodeTime = Date.now();
    console.log('====================');
    console.log('PHONE: ' + phone);
    console.log('PAIRING CODE: ' + code);
    console.log('CODE VALID FOR 60 SECONDS');
    console.log('====================');
    setTimeout(() => {
      if (!isConnected) {
        console.log('Old code expired, requesting new code');
        requestCodeWithDelay();
      }
    }, 60000);
  } catch (err) {
    console.log('Error requesting code: ' + err.message);
    setTimeout(requestCodeWithDelay, 60000);
  }
}
startBot();
