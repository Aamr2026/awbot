const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys')
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('auth')
    const { version } = await fetchLatestBaileysVersion()
    const sock = makeWASocket({ version, auth: state, printQRInTerminal: true, browser: ['Chrome (Linux)', '', ''] })
    sock.ev.on('creds.update', saveCreds)
    sock.ev.on('connection.update', (u) => {
        if(u.qr) console.log('QR:', u.qr)
        if(u.connection === 'open') console.log('Connected - البوت شغال ✅')
        if(u.connection === 'close' && u.lastDisconnect?.error?.output?.statusCode!== DisconnectReason.loggedOut) start()
    })
    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0]
        if (!msg.message || msg.key.fromMe) return
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text
        if (text) {
            await delay(2)
            await sock.sendMessage(msg.key.remoteJid, { text: 'المروج' })
        }
