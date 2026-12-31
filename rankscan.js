// 월드 랭킹을 끝까지 훑어 앞글자가 같은 닉네임을 모두 찾는 엔진. 화면은 ranking.html, 여기에는 화면 코드가 없다
//   const e=RANKSCAN.create({get,day,back,on}); e.start('챌린저스3','메샘'); e.stop(); e.word('메'); e.list()
//   get({world,day,page,again}) → [[순위,이름,직업,레벨,길드],…]. 끝을 넘은 쪽은 []. 실패는 {kind:'limit'|'rest'|'net'|'key'|'nokey'}를 던진다
// 순서(S.phase): end 마지막 쪽 찾기 → run 나머지 받기 → check 사람이 모자란 중간 쪽 한 번 더 받기 → done
// 멈춘 까닭: pause 사람이 멈춤, fail 다섯 번 기다려도 못 받은 쪽(S.failed)이 있음, none 그날 자료가 없음. wait는 기다렸다 다시 묻는 중, other는 다른 탭이 받는 중
// 받은 쪽은 바로 IndexedDB에 넣는다. 다시 시작하면 빠진 쪽만 묻는다
(function(G){
  const GAP=300,MANY=3,BACK=[3e3,6e3,12e3,24e3,48e3],MAX=5000,SIZE=200,STOP={};
  const norm=s=>String(s??'').normalize('NFC').toLowerCase();
  const clean=s=>String(s??'').normalize('NFC').trim(),okWord=s=>/^[가-힣a-zA-Z0-9]{1,12}$/.test(clean(s));
  const hit=(rows,w)=>w?rows.filter(r=>norm(r[1]).startsWith(w)):[];

  // ── 저장소: 쪽 [월드,날짜,쪽]→줄들, 훑은 기록 [월드,날짜]→{world,day,last,done,re,miss,at} ──
  function memory(){const P=new Map(),M=new Map(),id=(w,d)=>w+'|'+d;
    return {async metas(w){return [...M.values()].filter(m=>!w||m.world===w).map(m=>({...m}))},async meta(m){M.set(id(m.world,m.day),{...m})},
      async put(w,d,p,rows){const k=id(w,d);(P.get(k)||P.set(k,new Map()).get(k)).set(p,rows)},
      async each(w,d,f){for(const [p,r] of [...(P.get(id(w,d))||[])])if(f(p,r)===false)return},
      async drop(w,d){P.delete(id(w,d));M.delete(id(w,d))}}}
  // 저장이 막힌 브라우저나 자리가 없을 때는 메모리로 돌아간다
  async function open(name='mesaem-rank'){
    const spare=memory();let db;
    try{db=await new Promise((ok,no)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{r.result.createObjectStore('p');r.result.createObjectStore('m')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(0);setTimeout(()=>no(0),4000)})}catch(e){return spare}
    db.onversionchange=()=>db.close();
    const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),st=n=>db.transaction(n).objectStore(n);
    const save=(n,f)=>new Promise((ok,no)=>{const t=db.transaction(n,'readwrite');t.oncomplete=()=>ok();t.onabort=t.onerror=()=>no(t.error);f(t.objectStore(n))});
    const range=(w,d)=>IDBKeyRange.bound([w,d],[w,d,[]]);
    return {
      async metas(w){let A=[];try{A=await req(st('m').getAll())}catch(e){}
        const a=new Map(A.map(m=>[m.world+m.day,m]));for(const m of await spare.metas())a.set(m.world+m.day,m);return [...a.values()].filter(m=>!w||m.world===w)},
      async meta(m){await save('m',s=>s.put({...m},[m.world,m.day])).catch(()=>spare.meta(m))},
      async put(w,d,p,rows){await save('p',s=>s.put(rows,[w,d,p])).catch(()=>spare.put(w,d,p,rows))},
      // 한꺼번에 다 올리지 않고 40쪽씩 읽는다
      async each(w,d,f){let R=range(w,d);
        try{for(;;){const s=st('p'),[k,v]=await Promise.all([req(s.getAllKeys(R,40)),req(s.getAll(R,40))]);
          for(let i=0;i<k.length;i++)if(f(k[i][2],v[i])===false)return;
          if(k.length<40)break;R=IDBKeyRange.bound(k.at(-1),[w,d,[]],true)}}catch(e){}
        await spare.each(w,d,f)},
      async drop(w,d){await spare.drop(w,d);await save('p',s=>s.delete(range(w,d))).catch(()=>{});await save('m',s=>s.delete([w,d])).catch(()=>{})}}}

  function create({get,day,back,on=()=>{},store=open(),now=()=>Date.now(),wait=ms=>new Promise(r=>setTimeout(r,ms)),locks=G.navigator?.locks}){
    const blank=()=>({world:'',day:'',word:'',phase:'idle',got:0,last:0,people:0,found:0,failed:[],why:'',until:0,miss:0,capped:false,sift:false,t0:0,g0:0});
    let S=blank(),have=new Map(),hits=new Map(),c={stop:true},job=null,seq=0,sieve=0,slot=0,flat=null; // have: 쪽 → [사람 수, 첫 순위, 끝 순위]
    const tell=()=>{S.got=0;S.people=0;for(const [p,h] of have)if(!S.last||p<=S.last){S.got++;S.people+=h[0]}S.found=0;for(const h of hits.values())S.found+=h.length;flat=null;on(S)};
    const note=(p,rows)=>{have.set(p,rows.length?[rows.length,rows[0][0],rows.at(-1)[0]]:[0,0,0]);const h=hit(rows,norm(S.word));if(h.length)hits.set(p,h);else hits.delete(p)};
    const size=()=>{let m=0;for(const h of have.values())m=Math.max(m,h[0]);return m||SIZE}; // 한 쪽에 몇 명인지는 받은 것에서 배운다

    // 새 요청은 0.3초 넘게 띄운다. 어느 쪽이 실패해 기다리는 동안과, 그 쪽이 다시 될 때까지 다른 작업자는 묻지 않는다
    async function gate(c,p){for(;;){if(c.stop||c.dead)return;
      if(c.lead&&c.lead!==p){await wait(250);continue}
      const t=now(),at=Math.max(slot,c.hold);if(t>=at){slot=t+GAP;return}await wait(Math.min(at-t,500))}}
    async function fetchPage(c,p,again){
      for(let n=0;;n++){
        await gate(c,p);if(c.stop||c.dead){if(n&&c.dead)S.failed.push(p);throw STOP}
        try{const r=await get({world:S.world,day:S.day,page:p,again:!!again});
          if(c.lead===p){c.lead=0;S.until=0;S.why='';if(S.phase==='wait')S.phase=c.step}
          return Array.isArray(r)?r:[]}
        catch(e){const k=e?.kind||'net';if(c.stop)throw STOP;
          if(k==='key'||k==='nokey'||n>=BACK.length){if(!c.dead){c.dead=true;S.why=k}S.failed.push(p);throw STOP}
          c.lead||=p;c.hold=Math.max(c.hold,now()+BACK[n]);if(!c.dead){S.until=c.hold;S.why=k;S.phase='wait';tell()}}}}
    const take=async(m,p,rows)=>{await store.put(m.world,m.day,p,rows);note(p,rows);tell()};
    const step=(c,s)=>{c.step=s;if(S.phase!=='wait')S.phase=s;tell()};

    // 마지막 쪽: 1, 64, 128, 256…으로 늘려 빈 쪽을 만나면 사이를 반씩 좁힌다. 빈 쪽은 그다음 쪽도 비어야 끝으로 본다. 받은 쪽은 저장한다
    async function findEnd(c,m){
      const none=new Set(),n=async p=>{if(p>MAX||none.has(p))return 0;if(have.get(p)?.[0])return have.get(p)[0];const r=await fetchPage(c,p);if(r.length)await take(m,p,r);else none.add(p);return r.length};
      const up=p=>p<64?64:Math.min(MAX,64*2**(Math.floor(Math.log2(p/64))+1)),thin=p=>have.get(p)[0]<(p===1?SIZE:size());
      let lo=Math.max(0,...[...have].filter(([,h])=>h[0]).map(([p])=>p));
      for(;;){
        let hi=0,p=lo?thin(lo)?lo+1:up(lo):1;
        while(!hi){if(lo>=MAX)return MAX;if(await n(p)){lo=Math.max(lo,p);p=thin(p)?p+1:up(p)}else hi=p}
        while(hi-lo>1){const mid=lo&&thin(lo)?lo+1:(lo+hi)>>1;if(await n(mid))lo=mid;else hi=mid}
        if(!await n(hi+1))return lo;
        lo=hi+1}} // 빈 쪽은 잘못 온 것이었다. 그 뒤에서 다시 찾는다

    // 줄 세운 쪽을 셋이 나눠 받는다. 한 작업자가 짧거나 빈 쪽을 받아도 다른 작업자는 계속한다
    async function sweep(c,m,q,again){let i=0;
      await Promise.all(Array.from({length:MANY},async()=>{while(i<q.length&&!c.stop&&!c.dead){const p=q[i++];
        try{const r=await fetchPage(c,p,again);if(!again)await take(m,p,r);else{if(r.length>=(have.get(p)?.[0]||0))await take(m,p,r);m.re.push(p);await store.meta(m)}}catch(e){if(e!==STOP){c.dead=true;throw e}}}}));
      if(c.stop||c.dead)throw STOP}
    // 의심스러운 쪽: 마지막이 아닌데 사람이 모자라거나, 앞쪽보다 순위가 앞선 쪽
    const odd=m=>{const z=size(),a=[];let end=0;for(let p=1;p<=m.last;p++){const h=have.get(p)||[0,0,0];if(p<m.last&&h[0]<z||h[0]&&h[1]<end)a.push(p);else end=Math.max(end,h[2])}return a};
    // 확인 못 한 순위: 마지막 순위와 받은 사람 수의 차이. 같은 쪽이 두 번 온 것은 받은 것으로 치지 않는다
    function missing(m){let end=0,n=0;for(let p=1;p<=m.last;p++){const h=have.get(p)||[0,0,0];if(h[0]&&h[1]<end)continue;n+=h[0];end=Math.max(end,h[2])}return Math.max(0,end-n)}

    async function load(c,m){have=new Map();hits=new Map();S.day=m.day;S.last=m.last||0;await store.each(m.world,m.day,(p,r)=>c.stop?false:note(p,r))}
    const finish=m=>{S.last=m.last;S.miss=m.miss||0;S.capped=m.last>=MAX&&(have.get(MAX)?.[0]||0)>=size();S.phase='done';tell()};

    // 이어 받을 기록을 고른다: 훑다 만 것(가장 새것) → 다 받은 것 → 오늘 것 새로
    async function choose(world,fresh){
      const M=(await store.metas(world)).sort((a,b)=>a.day<b.day?1:-1),today=day(),full=M.find(m=>m.done),part=M.find(m=>!m.done&&(!full||m.day>full.day)),make={world,day:today,last:0,done:false,re:[],miss:0};
      if(!fresh)return part||full||make;
      return part?.day===today?part:full?.day===today?{...full,done:false,re:[],miss:0}:make}

    async function work(c,world,fresh){
      let m=await choose(world,fresh);await load(c,m);if(c.stop)throw STOP;
      if(m.done)return finish(m);
      await store.meta(m);
      if(!m.last){
        step(c,'end');let last=await findEnd(c,m);
        if(!last&&back&&m.day===day()){ // 오늘 순위가 아직 없으면 어제 것
          await store.drop(world,m.day);m=(await store.metas(world)).find(x=>x.day===back(m.day))||{...m,day:back(m.day)};
          await load(c,m);if(m.done)return finish(m);await store.meta(m);last=m.last||await findEnd(c,m)}
        if(!last){await store.drop(world,m.day);S.phase='none';return tell()}
        m.last=S.last=last;await store.meta(m)}
      S.t0=now();step(c,'run');S.g0=S.got;
      await sweep(c,m,Array.from({length:m.last},(_,i)=>i+1).filter(p=>!have.has(p)));
      const re=odd(m).filter(p=>!m.re.includes(p));if(re.length){step(c,'check');await sweep(c,m,re,true)}
      m.done=true;m.miss=missing(m);m.at=now();await store.meta(m);
      for(const x of await store.metas(world))if(x.day!==m.day)await store.drop(world,x.day);
      finish(m)}
    // 같은 월드는 한 탭만 받는다. 다른 탭이 받는 동안은 저장되는 것을 따라 읽다가, 끝나면 이어받는다
    async function alone(c,world,f){
      if(!locks?.request)return f();
      const name='mesaem-rank-'+world;let mine=false;
      await locks.request(name,{ifAvailable:true},async l=>{if(l){mine=true;await f()}});
      if(mine||c.stop)return;
      const ac=c.ac=new AbortController();let turn=false;
      const lock=locks.request(name,{signal:ac.signal},async()=>{turn=true;if(!c.stop)await f(true)}).catch(e=>{if(e?.name!=='AbortError')throw e});lock.catch(()=>{});
      while(!turn&&!c.stop){const m=await choose(world);if(turn||c.stop)break;await load(c,m);if(turn||c.stop)break;S.phase='other';tell();await Promise.race([wait(2000),lock])}
      await lock}

    async function start(world,word,{fresh}={}){
      const me=++seq;sieve++;halt();await job;if(me!==seq)return;
      const k=c={stop:false,dead:false,lead:0,hold:0,step:''};S={...blank(),world,word:clean(word),phase:'load'};have=new Map();hits=new Map();tell();
      return job=(async()=>{store=await store;await alone(k,world,after=>work(k,world,fresh&&!after))})().catch(e=>{
        if(e!==STOP){S.why='net';k.dead=true;S.error=e}
        S.until=0;S.failed=[...new Set(S.failed)].sort((a,b)=>a-b);S.phase=k.dead?'fail':'pause';tell()})}
    function halt(){c.stop=true;c.ac?.abort()}
    // 멈춤: 이미 보낸 요청의 답은 받아 저장하고, 새로 묻지 않는다
    function stop(){if(c.stop||/^(done|none|fail|idle)$/.test(S.phase))return;halt();S.until=0;S.phase='pause';tell()}
    // 글자를 바꾸면 저장된 쪽에서 다시 거른다. 새로 받지 않는다
    async function word(w){const me=++sieve;S.word=clean(w);hits=new Map();if(!S.world)return;S.sift=true;tell();
      const [a,b]=[S.world,S.day],s=await store,k=norm(S.word);await s.each(a,b,(p,r)=>{if(me!==sieve)return false;const h=hit(r,k);if(h.length)hits.set(p,h)});
      if(me===sieve){S.sift=false;tell()}}
    return {start,stop,word,get S(){return S},
      list:()=>flat||=[...hits].sort((a,b)=>a[0]-b[0]).flatMap(x=>x[1]), // 찾은 줄, 순위순
      // 남은 시간(ms). 아직 모르면 0
      left(){const n=S.got-S.g0,t=now()-S.t0;return S.phase==='run'&&n>5?(S.last-S.got)*t/n:0},
      async kept(){return (await (store=await store).metas()).filter(m=>m.last).sort((a,b)=>(b.at||0)-(a.at||0)||(a.day<b.day?1:-1))}}}
  G.RANKSCAN={create,open,memory,norm,okWord,clean,GAP,BACK,MANY,MAX};
})(globalThis);
