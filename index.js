const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const app = express();
const PORT = process.env.PORT || 10000;
app.get('/', (req, res) => { res.send('Bot is Running'); });
app.listen(PORT, () => console.log('Server running on port ' + PORT));

const phone = "966542904776";
let codeRequested = false;

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./auth');
  const sock = makeWASocket({
    logger: pino({ level: 'silent' }),
    auth: state,
    printQRInTerminal: false,
    browser: ["Ubuntu", "Chrome", "20.0.04"],
    syncFullHistory: false
  });

  sock.ev.on('creds.update', saveCreds);
sock.ev.on('messages.upsert', async ({ messages }) => {
  try {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
    if (text.includes("المروج")) {
      await sock.sendMessage(msg.key.remoteJid, { text: "تم قبل الاشعار" });
    }
  } catch (e) { console.log(e.message); }
});
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'open') {
      console.log('CONNECTED SUCCESSFULLY ✅');
      codeRequested = false;
    }

    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      console.log('Connection Closed, code:', code);
      // لو الجلسة انحذفت، امسح وابدأ من جديد
      if (code === 401) {
        console.log('Session logged out, need new code');
        codeRequested = false;
      }
      // أعد التشغيل بعد 5 ثواني
      setTimeout(() => startBot(), 5000);
    }

    if (connection === 'connecting') {
      if (!sock.authState.creds.registered && !codeRequested) {
        codeRequested = true;
        try {
          await new Promise(r => setTimeout(r, 8000)); // انتظر 8 ثواني لين يثبت الاتصال
          const code = await sock.requestPairingCode(phone);
          console.log('====================');
          console.log('PHONE: ' + phone);
          console.log('PAIRING CODE: ' + code);
          console.log('CODE VALID FOR 60 SECONDS - ENTER IT NOW');
          console.log('====================');
          // لو ما دخلت الكود خلال 60 ثانية، اسمح بمحاولة جديدة
          setTimeout(() => { codeRequested = false; }, 60000);
        } catch (err) {
          console.log('Error requesting code: ' + err.message);
          codeRequested = false; // اسمح بالمحاولة مرة ثانية
        }
      }
    }
  });
}
startBot();
