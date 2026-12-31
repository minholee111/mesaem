// 인터넷 없이도 열리게: 페이지와 그림을 저장해 두고, 연결되면 새 파일로 바꿔 둔다
// 파일을 고치면 VER를 올린다
const VER='mesaem-facb63d';
// MUST가 하나라도 빠지면 설치하지 않고 예전 저장본을 그대로 쓴다. CORE의 나머지는 있는 것만 담는다
const MUST=['index.html','boss.html','challengers.html','vault.html','calendar.html','ui.css','common.js','boss.js','ledger.js','season.js','drops.js','book.js','nexon.js','qr.js'];
const CORE=[...MUST,'character.html','ranking.html','calc.html','calc.js','nexon-char.mjs','nexon-rank.mjs','rankscan.js','xbr.js','font/MapleLight.woff','font/MapleBold.woff','font/Pretendard-SemiBold.subset.woff2','font/Pretendard-ExtraBold.subset.woff2','img/bg/village.webp','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>Promise.all(CORE.map(f=>c.add(new Request(f,{cache:'reload'})).catch(err=>{if(MUST.includes(f))throw err})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VER).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return; // 넥슨 그림 등 외부 주소는 브라우저에 맡긴다
  if(u.pathname.startsWith('/api/'))return; // 닉네임 조회 답은 저장하지 않는다
  // 먼저 저장본을 보여주고, 뒤에서 새로 받아 저장본을 바꾼다. ?n=닉네임은 떼고 한 장만 저장한다
  const key=u.origin+u.pathname;
  e.respondWith(caches.open(VER).then(async c=>{
    const hit=await c.match(key);
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(key,r.clone());return r}).catch(err=>{if(hit)return hit;throw err});
    return hit||net;
  }));
});
