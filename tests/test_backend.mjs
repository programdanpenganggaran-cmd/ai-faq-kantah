import assert from 'node:assert/strict';
import backend from '../netlify/functions/chat.mjs';
process.env.GEMINI_API_KEY='TEST_KEY_NOT_REAL';
process.env.DEMO_ACCESS_CODE='ONLY-FOR-TEST-12345';
process.env.ALLOWED_ORIGINS='https://programdanpenganggaran-cmd.github.io';
process.env.GEMINI_MODEL='gemini-2.5-flash-lite';
const url='https://rujukan.example.netlify.app/.netlify/functions/chat';
const base={'origin':'https://programdanpenganggaran-cmd.github.io','x-demo-access-code':process.env.DEMO_ACCESS_CODE};
const get = async(method='GET',data={},h=base)=>await backend(new Request(url,{method,headers:{...h,...(method==='POST'?{'content-type':'application/json'}:{})},...(method==='POST'?{body:JSON.stringify(data)}:{})}));
let x=await get();assert.equal(x.status,200);assert.equal((await x.json()).status,'ready');
x=await get('GET',{}, {'origin':'https://evil.example','x-demo-access-code':process.env.DEMO_ACCESS_CODE});assert.equal(x.status,403);
x=await get('GET',{}, {'origin':base.origin});assert.equal(x.status,401);
x=await get('POST',{question:'a'.repeat(1600)});assert.equal(x.status,400);
x=await get('POST',{question:'NIK 1234567890123456'});assert.equal(x.status,400);
const originalFetch=globalThis.fetch;
globalThis.fetch=async(url,opts)=>{assert.equal(opts.headers['x-goog-api-key'],process.env.GEMINI_API_KEY);const b=JSON.parse(opts.body);assert.equal(b.contents.at(-1).parts[0].text,'Apa itu RKA?');return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'RKA adalah dokumen rencana kerja dan anggaran. Periksa regulasi terkini.'}]}}]}),{status:200,headers:{'content-type':'application/json'}})};
x=await get('POST',{question:'Apa itu RKA?',history:[{role:'user',text:'Halo'}]});assert.equal(x.status,200);const j=await x.json();assert.equal(j.grounded,false);assert.deepEqual(j.sources,[]);assert.ok(j.reply.includes('RKA'));
globalThis.fetch=async()=>new Response(JSON.stringify({error:{message:'quota'}}),{status:429,headers:{'content-type':'application/json'}});
x=await get('POST',{question:'Halo'});assert.equal(x.status,429);
globalThis.fetch=originalFetch;
for(const status of [401,403]){
 globalThis.fetch=async()=>new Response(JSON.stringify({error:{message:'Authentication failed'}}),{status,headers:{'content-type':'application/json'}});
 x=await get('POST',{question:'Halo'});assert.equal(x.status,503);assert.equal((await x.json()).code,'GEMINI_AUTH_FAILED');
}
globalThis.fetch=originalFetch;
console.log('PASS: GET, origin, kode, validasi panjang/NIK, Gemini mock, status tanpa RAG, kuota.');
