const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys')
const http = require('http')

http.createServer((req, res) => res.end('Bot is running')).listen(process.env.PORT || 3000)

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info')
  const sock = makeWASocket({ auth: state, printQRInTerminal: false })
  sock.ev.on('creds.update', saveCreds)

  if (!sock.authState.creds.registered) {
    const code = await sock.requestPairingCode('966510078101')
    console.log('PAIRING_CODE_START')
    console.log(code)
    console.log('PAIRING_CODE_END')
  }

  sock.ev.on('connection.update', (u) => {
    if (u.connection === 'open') console.log('CONNECTED - تم الربط')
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
