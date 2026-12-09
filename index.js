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
if(u.connection==='open') console.log('LINKED OK');
if(u.connection==='close') setTimeout(start, 5000);
});
if(!state.creds.registered){
const loop = async()=>{
try{
const code = await sock.requestPairingCode('966510078101');
console.log('PAIRING_CODE_START');
console.log(code);
console.log('PAIRING_CODE_END');
}catch(e){ console.log('retry'); }
setTimeout(loop, 25000);
};
setTimeout(loop, 5000);
}
sock.ev.on('messages.upsert', async ({messages})=>{
const m = messages[0]; if(!m?.message || m.key.fromMe) return;
const t = m.message.conversation || m.message.extendedTextMessage?.text || '';
if(t.includes('المروج')) await sock.sendMessage(m.key.remoteJid, {text:'تم'}, {quoted:m});
});
}
start();
