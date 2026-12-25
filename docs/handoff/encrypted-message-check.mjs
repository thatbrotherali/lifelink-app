import * as sdk from 'matrix-js-sdk';
import {logger} from 'matrix-js-sdk/lib/logger.js'; logger.setLevel?.('error');
const base='http://127.0.0.1:8008';
async function mk(u){const t=sdk.createClient({baseUrl:base});const r=await t.loginRequest({type:'m.login.password',identifier:{type:'m.id.user',user:u},password:`test-${u}-only`});
 const c=sdk.createClient({baseUrl:base,accessToken:r.access_token,userId:r.user_id,deviceId:r.device_id});await c.initRustCrypto({useIndexedDB:false});await c.startClient({initialSyncLimit:10});
 await new Promise(k=>c.on('sync',s=>s==='PREPARED'&&k()));return c}
const a=await mk('amina'),b=await mk('ben');
const {room_id}=await a.createRoom({invite:[b.getUserId()],is_direct:true,preset:'trusted_private_chat',initial_state:[{type:'m.room.encryption',state_key:'',content:{algorithm:'m.megolm.v1.aes-sha2'}}]});
await new Promise(r=>setTimeout(r,1500));await b.joinRoom(room_id);await new Promise(r=>setTimeout(r,2500));
const got=new Promise((res,rej)=>{b.on('Event.decrypted',(e,err)=>{if(e.getType()==='m.room.message')res(e.getContent().body)});setTimeout(()=>rej('timeout'),15000)});
const {event_id}=await a.sendTextMessage(room_id,'Hello from Amina');
console.log('Ben reads:',await got);
const raw=await (await fetch(`${base}/_matrix/client/v3/rooms/${room_id}/event/${event_id}`,{headers:{Authorization:'Bearer '+a.getAccessToken()}})).json();
console.log('Server holds:',raw.type,JSON.stringify(raw.content).slice(0,140),'| plaintext present:',JSON.stringify(raw).includes('Hello'));
process.exit(0)
