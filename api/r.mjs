// 중계 서버(Vercel 함수): 랭킹 한 쪽. GitHub Pages에서는 그냥 파일이고 실행되지 않는다
// 넥슨 키는 서버 환경 변수 OPENAPI_KEY에만 둔다. 물음의 이름·값·순서는 nexon-rank.mjs의 ask가 정한 것만 받는다
//   ?k=종류&d=날짜&w=월드&t=구분&c=직업&p=쪽(&r=1 한 번 더 확인)  →  {k,d,p,rows}
// 날짜가 정해진 순위는 바뀌지 않는다. 같은 쪽은 하루 동안 다시 넥슨에 묻지 않게 저장해 둔다
import {ask,pick} from '../nexon-rank.mjs';
const API='https://open.api.nexon.com/maplestory/v1',SITE='https://minholee111.github.io',FULL=200;
const reply=(status,body,keep=0)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json;charset=utf-8','access-control-allow-origin':SITE,'cache-control':keep?`public, max-age=${Math.min(keep,300)}, s-maxage=${keep}`:'no-store'}});
async function get(path,q){
  const key=(globalThis.process?.env?.OPENAPI_KEY||'').trim();if(!key)throw 'key';
  const r=await fetch(`${API}${path}?${new URLSearchParams(q)}`,{headers:{'x-nxopen-api-key':key}}),j=await r.json().catch(()=>null);
  if(r.ok){if(!j)throw 'rest';return j}
  const code=j?.error?.name||'';
  if(r.status===429)throw 'limit';
  if(code==='OPENAPI00005'||r.status===401||r.status===403)throw 'key';
  if(r.status>=500||/OPENAPI000(01|10|11)$/.test(code))throw 'rest';
  return null} // 끝을 넘은 쪽이나 아직 준비되지 않은 날
// 초당 5건을 넘지 않게 띄우고, 몰려서 거절되면 한 번만 더 묻는다
const wait=ms=>new Promise(r=>setTimeout(r,ms));let slot=0;
async function paced(path,q){for(let n=0;;n++){const now=performance.now(),at=Math.max(now,slot);slot=at+210;if(at>now)await wait(at-now);
  try{return await get(path,q)}catch(e){if(e!=='limit'||n)throw e;slot=Math.max(slot,performance.now()+1100)}}}
export async function GET(req){
  const s=new URL(req.url,'http://x').searchParams,o=Object.fromEntries(s),a=ask(o);
  if(!a||a.q!==s.toString())return reply(400,{error:'bad'},300); // 순서가 다르거나 모르는 이름이 섞이면 받지 않는다
  try{const rows=pick(o.k,o.p,await paced(a.path,a.params));
    return reply(200,{k:o.k,d:o.d,p:+o.p,rows},o.r||!rows.length?60:rows.length<FULL?1800:86400)}
  catch(e){return reply(503,{error:typeof e==='string'?e:'net'})}}
