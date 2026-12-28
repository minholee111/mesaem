// 인터넷 없이도 열리게: 페이지와 그림을 저장해 두고, 연결되면 새 파일로 바꿔 둔다
// 파일을 고치면 VER를 올린다
const VER='mesaem-6256a2a';
const CORE=['index.html','challengers.html','vault.html','calendar.html','common.css','mobile.css','common.js','boss.js','nexon.js','qr.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VER).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return; // 글꼴 등 외부 주소는 브라우저에 맡긴다
  // 먼저 저장본을 보여주고, 뒤에서 새로 받아 저장본을 바꾼다
  e.respondWith(caches.open(VER).then(async c=>{
    const hit=await c.match(e.request,{ignoreSearch:true});
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>hit);
    return hit||net;
  }));
});
