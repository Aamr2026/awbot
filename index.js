const http = require('http');
http.createServer((req,res)=>{res.end('Bot running')}).listen(process.env.PORT || 10000);
const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const P = require('pino');
async function start(){
const { version } = await fetchLatestBaileysVersion();
const { state, saveCreds } = await useMultiFileAuthState('auth777');
const sock = makeWASocket({ version, auth: state, logger: P({level:'silent'}), browser: ['Chrome','Windows','10'] });
sock.ev.on('creds.update', saveCreds);
sock.ev.on('connection.update', (u)=>{
console.log('حالة الاتصال:', u.connection);
if(u.connection==='open') console.log('✅ تم الربط!');
if(u.connection==='close') setTimeout(start, 5000);
});
if(!state.creds.registered){
const tryCode = async()=>{
try{
const code = await sock.requestPairingCode('966542904776');
console.log('=== الكود الجديد: '+code+' ادخله الحين بسرعة ===');
}catch(e){ console.log('بحاول مرة ثانية...'); setTimeout(tryCode, 15000); }
};
setTimeout(tryCode, 5000);
}
sock.ev.on('messages.upsert', async ({messages})=>{
const m = messages[0]; if(!m?.message || m.key.fromMe) return;
const t = m.message.conversation || m.message.extendedTextMessage?.text || '';
if(t.includes('المروج')) await sock.sendMessage(m.key.remoteJid, {text:'تم'}, {quoted:m});
});
}
start();
