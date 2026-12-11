const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys')
const pino = require('pino')

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info')
  const sock = makeWASocket({ auth: state, logger: pino({level:'silent'}), printQRInTerminal: false })
  sock.ev.on('creds.update', saveCreds)

  if (!sock.authState.creds.registered) {
    const code = await sock.requestPairingCode('966510078101')
    console.log('PAIRING_CODE_START')
    console.log(code)
    console.log('PAIRING_CODE_END')
  }

  sock.ev.on('connection.update', (u) => {
    if (u.connection === 'open') console.log('CONNECTED - تم الربط')
    if (u.connection === 'close') console.log('CLOSED')
  })

  sock.ev.on('messages.upsert', async ({messages}) => {
    const m = messages[0]
    if (!m.message || m.key.fromMe) return
    const text = m.message.conversation || m.message.extendedTextMessage?.text || ''
    if (text.includes('المروج')) {
      await sock.sendMessage(m.key.remoteJid, { text: 'تم' })
    }
  })
}
start()
