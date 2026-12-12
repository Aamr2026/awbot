
const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers } = require('@whiskeysockets/baileys');
const pino = require('pino');

const app = express();
const PORT = process.env.PORT || 10000;
app.get('/', (req, res) => { res.send('Bot is Running'); });
app.listen(PORT, () => console.log('Server running on port ' + PORT));

let sock = null;
let isConnected = false;
let isRequesting = false;
const phone = "966542904776";

async function startBot() {
  if (sock && isConnected) return;
  const { state, saveCreds } = await useMultiFileAuthState('./auth4');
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
      isRequesting = false;
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('Connection Closed Reconnecting ' + shouldReconnect);
      if (shouldReconnect) setTimeout(startBot, 10000);
    }
    if (connection === 'connecting') {
      if (!sock.authState.creds.registered && !isRequesting && !isConnected) {
        await requestCodeWithDelay();
      }
    }
  });
}

async function requestCodeWithDelay() {
  if (isConnected || isRequesting) return;
  isRequesting = true;
  try {
    await new Promise(r => setTimeout(r, 3000));
    const code = await sock.requestPairingCode(phone);
    console.log('====================');
    console.log('PHONE: ' + phone);
    console.log('PAIRING CODE: ' + code);
    console.log('CODE VALID FOR 60 SECONDS');
    console.log('====================');
    isRequesting = false;
    setTimeout(() => {
      if (!isConnected) requestCodeWithDelay();
    }, 90000);
  } catch (err) {
    console.log('Error requesting code: ' + err.message);
    isRequesting = false;
  }
}

startBot();
