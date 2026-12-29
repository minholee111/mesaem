// 중계 서버(Vercel 함수): 닉네임 → 공개 캐릭터 정보. GitHub Pages에서는 그냥 파일이고 실행되지 않는다
// 넥슨 키는 서버 환경 변수 OPENAPI_KEY에만 둔다. 정해 둔 묶음만 열어 두어 남이 이 키로 다른 것을 볼 수 없다
//   ?n=닉네임                    가계부가 쓰는 짧은 답
//   ?n=닉네임&p=묶음             캐릭터 화면 (묶음은 nexon-char.mjs). rank는 &w=월드&c=직업, growth는 &k=1~7
import {has,load,untilNext,WORLDS,jobOf} from '../nexon-char.mjs';
const API='https://open.api.nexon.com/maplestory/v1',SITE='https://minholee111.github.io';
const send=(status,body,cache)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json;charset=utf-8','access-control-allow-origin':SITE,'cache-control':cache}});
const reply=(status,body,keep=0)=>send(status,body,keep?`public, max-age=300, s-maxage=${keep}`:'no-store');
async function get(path,q){
  const key=(globalThis.process?.env?.OPENAPI_KEY||'').trim();if(!key)throw 'key'; // 키 없이 물으면 넥슨은 없는 닉네임처럼 답한다
  const r=await fetch(`${API}${path}?${new URLSearchParams(q)}`,{headers:{'x-nxopen-api-key':key}}),j=await r.json().catch(()=>null);
  if(r.ok)return j;
  const code=j?.error?.name||'';
  if(r.status===429)throw 'limit';
  if(code==='OPENAPI00005'||r.status===401||r.status===403)throw 'key';
  if(r.status>=500||/OPENAPI000(01|09|10|11)$/.test(code))throw 'rest';
  return null} // 없는 닉네임
// 여러 건을 부르는 묶음은 초당 5건을 넘지 않게 띄우고, 몰려서 거절되면 한 번만 더 묻는다
const wait=ms=>new Promise(r=>setTimeout(r,ms));let slot=0;
async function paced(path,q){for(let n=0;;n++){const now=performance.now(),at=Math.max(now,slot);slot=at+210;if(at>now)await wait(at-now);
  try{return await get(path,q)}catch(e){if(e!=='limit'||n)throw e;slot=Math.max(slot,performance.now()+1100)}}}
const ids=new Map(); // 닉네임 → 식별자. 이 서버가 떠 있는 동안만 기억해 호출을 줄인다
async function idOf(n){const hit=ids.get(n);if(hit&&Date.now()-hit[1]<36e5)return hit[0];
  const id=(await paced('/id',{character_name:n}))?.ocid;if(id){if(ids.size>=500)ids.delete(ids.keys().next().value);ids.set(n,[id,Date.now()])}return id}
async function part(n,p,q){
  const o={},keys=[...q.keys()].filter(k=>k!=='n'&&k!=='p').join();
  if(p==='growth'){o.k=+q.get('k')||0;if(keys!=='k'||!/^[1-7]$/.test(q.get('k')))return reply(400,{error:'bad'},86400)}
  else if(p==='rank'){o.w=q.get('w');o.c=q.get('c');if(keys!=='w,c'||!WORLDS.includes(o.w)||!jobOf(o.c))return reply(400,{error:'bad'},86400)}
  else if(!has(p)||keys)return reply(400,{error:'bad'},86400);
  let bad=false;
  const ocid=await idOf(n),d=ocid&&await load(p,(a,b)=>paced(a,b).catch(e=>{bad=true;throw e}),ocid,o);
  if(!d){ids.delete(n);return reply(404,{error:'none'},600)}
  if(bad)return reply(200,{p,...d},60); // 일부를 못 받았으면 잠깐만 둔다
  // 끝난 날의 기록은 다음 날 자료가 나올 때까지 그대로다
  if(p==='growth'&&d.days.every(x=>x[1]))return send(200,{p,...d},`public, max-age=300, s-maxage=${untilNext()}`);
  return send(200,{p,...d},'public, max-age=60, s-maxage=600, stale-while-revalidate=3600')}
export async function GET(req){
  const q=new URL(req.url,'http://x').searchParams,n=(q.get('n')||'').trim();
  if(!/^[\p{L}\p{N}]{1,12}$/u.test(n))return reply(404,{error:'none'},86400);
  try{
    if(q.has('p'))return await part(n,q.get('p'),q);
    const ocid=(await get('/id',{character_name:n}))?.ocid,c=ocid&&await get('/character/basic',{ocid});
    if(!c?.character_name)return reply(404,{error:'none'},600);
    return reply(200,{name:c.character_name,world:c.world_name||'',cls:c.character_class||'',lv:+c.character_level||0,img:c.character_image||''},3600)}
  catch(e){return reply(503,{error:typeof e==='string'?e:'net'})}}
