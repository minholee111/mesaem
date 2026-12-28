// 중계 서버(Vercel 함수): 닉네임 → 공개 캐릭터 정보. GitHub Pages에서는 그냥 파일이고 실행되지 않는다
// 넥슨 키는 서버 환경 변수 OPENAPI_KEY에만 둔다. 이 조회 하나만 열어 두어 남이 이 키로 다른 것을 볼 수 없다
const API='https://open.api.nexon.com/maplestory/v1',SITE='https://minholee111.github.io';
const reply=(status,body,keep=0)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json;charset=utf-8','access-control-allow-origin':SITE,'cache-control':keep?`public, max-age=300, s-maxage=${keep}`:'no-store'}});
async function get(path,q){
  const key=(globalThis.process?.env?.OPENAPI_KEY||'').trim();if(!key)throw 'key'; // 키 없이 물으면 넥슨은 없는 닉네임처럼 답한다
  const r=await fetch(`${API}${path}?${new URLSearchParams(q)}`,{headers:{'x-nxopen-api-key':key}}),j=await r.json().catch(()=>null);
  if(r.ok)return j;
  const code=j?.error?.name||'';
  if(r.status===429)throw 'limit';
  if(code==='OPENAPI00005'||r.status===401||r.status===403)throw 'key';
  if(r.status>=500||/OPENAPI000(01|09|10|11)$/.test(code))throw 'rest';
  return null} // 없는 닉네임
export async function GET(req){
  const n=(new URL(req.url,'http://x').searchParams.get('n')||'').trim();
  if(!/^[\p{L}\p{N}]{1,12}$/u.test(n))return reply(404,{error:'none'},86400);
  try{
    const ocid=(await get('/id',{character_name:n}))?.ocid,c=ocid&&await get('/character/basic',{ocid});
    if(!c?.character_name)return reply(404,{error:'none'},600);
    return reply(200,{name:c.character_name,world:c.world_name||'',cls:c.character_class||'',lv:+c.character_level||0,img:c.character_image||''},3600)}
  catch(e){return reply(503,{error:typeof e==='string'?e:'net'})}}
