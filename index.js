
const http = require('http');
http.createServer((req,res)=>{res.end('Bot is running')}).listen(process.env.PORT || 10000);
const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const P = require('pino');
async function start(){
const { state, saveCreds } = await useMultiFileAuthState('auth777');
const sock = makeWASocket({ auth: state, logger: P({level:'silent'}), browser: ['Chrome','Windows','10'] });
sock.ev.on('creds.update', saveCreds);
sock.ev.on('connection.update', (u)=>{
if(u.connection==='open') console.log('✅ تم الربط!');
});
if(!state.creds.registered){
setTimeout(async()=>{
try{
const code = await sock.requestPairingCode('966542904776');
console.log('=== PAIRING CODE: '+code+' ===');
}catch(e){ console.log('خطأ:', e.message); }
}, 5000);
}
sock.ev.on('messages.upsert', async ({messages})=>{
const m = messages[0]; if(!m?.message || m.key.fromMe) return;
const t = m.message.conversation || m.message.extendedTextMessage?.text || '';
if(t.includes('المروج')) await sock.sendMessage(m.key.remoteJid, {text:'تم'}, {quoted:m});
});
}
start();
