{
  "name": "awbot",
  "version": "1.0.0",
  "main": "index.js",
  "scripts": {
    "start": "node index.js"
  },
  "dependencies": {
    "@whiskeysockets/baileys": "latest",
    "pino": "latest"
  }
}const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys')
const pino = require('pino')
const http = require('http')
http.createServer((req, res) => res.end('Bot is running')).listen(process.env.PORT || 3000)

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info')
  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    logger: pino({ level: 'silent' }),
    browser: ['Chrome', 'Chrome', '1.0']
  })
  sock.ev.on('creds.update', saveCreds)

  let asked = false
  sock.ev.on('connection.update', async (u) => {
    console.log('CONNECTION:', u.connection)
    if (u.connection === 'open') console.log('CONNECTED - تم الربط')

    if (!sock.authState.creds.registered && !asked && u.connection === 'connecting') {
      asked = true
      await new Promise(r => setTimeout(r, 3000))
      try {
        const code = await sock.requestPairingCode('966510078101')
        console.log('PAIRING_CODE_START')
        console.log(code)
        console.log('PAIRING_CODE_END')
      } catch (e) {
        console.log('PAIRING_FAILED', e.message)
        asked = false
      }
    }
    if (u.connection === 'close') {
      console.log('CLOSED - هعيد التشغيل')
      setTimeout(start, 5000)
    }
  })

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0]
    if (!m.message || m.key.fromMe) return
    const text = m.message.conversation || m.message.extendedTextMessage?.text || ''
    if (text.includes('المروج')) {
      await sock.sendMessage(m.key.remoteJid, { text: 'تم' })
    }
  })
}
start()
