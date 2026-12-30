// 가계부 기록 읽기와 합계. 가계부(calendar.html)와 홈(index.html)이 같이 쓴다. 저장 모양은 calendar.html 맨 위 주석에 있다. drops.js 다음에 부른다
(function(){
  const KEY='calendar-v1',PARTY='party-v1',DROP='드랍',ME=DROPS.ME,LEDGER='boss-ledger-v1',DAY=864e5,KST=9*36e5,EOK=10000,MAXV=99999*EOK,MAXI=20,MAXN=20,MAXE=50;
  const SOL='솔 에르다 조각',AUTO={bs:'주간 보스',sf:'스타포스',pt:'잠재 재설정',ad:'에디잠재 재설정',so:'소울 재설정'};
  const EV={'2026-12-17':'챌린저스 시즌5','2026-12-23':'다이아 1회 마감','2026-12-30':'다이아 2회 마감','2027-01-06':'다이아 3회 마감','2027-01-13':'다이아 4회 마감','2027-01-20':'비밀금고 종료','2027-01-21':'직업 변경권','2027-02-18':'하보크','2027-03-18':'챌린저스 종료'};
  const uid=()=>Math.random().toString(36).slice(2,9),str=(v,n=MAXN)=>typeof v==='string'?v.trim().slice(0,n):'',obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{},arr=a=>Array.isArray(a)?a:[];
  const iso=t=>new Date(t).toISOString().slice(0,10),ms=k=>Date.parse(k+'T00:00:00Z'),today=()=>iso(Date.now()+KST),plus=(k,n)=>iso(ms(k)+n*DAY);
  const okDay=k=>/^\d{4}-\d\d-\d\d$/.test(k)&&!isNaN(ms(k))&&iso(ms(k))===k;
  const mk=t=>({id:uid(),t});
  const items=(a,def)=>{const s=new Set();return Array.isArray(a)?a.map(x=>({id:str(obj(x).id,12),t:str(obj(x).t),...(obj(x).nx?{nx:1}:{})})).filter(x=>x.id&&x.t&&!s.has(x.id)&&s.add(x.id)).slice(0,MAXI):def.map(mk)};
  const ledger=()=>{try{return JSON.parse(localStorage.getItem(LEDGER)).chars}catch(e){return []}};
  const price=v=>typeof v==='number'&&v>0&&v<=MAXV?v:0;
  function clean(o){o=obj(o);
    const r={chars:items(o.chars,[...new Set(arr(ledger()).map(x=>str(x?.name,14)).filter(t=>t&&!/^캐릭터 \d+$/.test(t)))].slice(0,MAXI)),inc:items(o.inc,['사냥','주간 보스','템 판매']),exp:items(o.exp,['템 구매','스타포스','큐브']),
      sol:price(o.sol),mvp:[3,5,10].includes(o.mvp)?o.mvp:0,cube:{},d:{},a:{},x:{},s:{},v:{}};
    for(const [k,v] of Object.entries(obj(o.cube)))if(price(v)&&str(k,30))r.cube[str(k,30)]=v;
    const days=(from,f)=>{for(const [k,v] of Object.entries(obj(from)))if(okDay(k))f(k,v)},int=n=>Number.isSafeInteger(n)&&Math.abs(n)<=MAXV;
    days(o.d,(k,v)=>{const e=arr(obj(v).e).filter(x=>Array.isArray(x)&&str(x[0])&&int(x[1])&&x[1]).slice(0,MAXE).map(x=>[str(x[0]),x[1],str(x[2]),...(int(x[3])&&x[3]>0?[x[3]]:[])]);if(e.length)r.d[k]={e}});
    days(o.a,(k,v)=>{const a=arr(v).filter(x=>Array.isArray(x)&&(AUTO[x[0]]||/^cb:./.test(x[0]))&&int(x[2])&&int(x[3])&&x[3]>0).map(x=>[str(x[0],33),str(x[1]),x[2],x[3],int(x[4])?x[4]:0,
      arr(x[5]).filter(d=>Array.isArray(d)&&int(d[2])&&int(d[3])).map(d=>[str(d[0],40),Array.isArray(d[1])?[0,1,2].map(i=>d[1][i]|0):str(d[1]),d[2],d[3],int(d[4])?d[4]:0])]);if(a.length)r.a[k]=a});
    days(o.x,(k,v)=>{const a=arr(v).filter(x=>typeof x==='string').map(x=>x.slice(0,60));if(a.length)r.x[k]=a});
    days(o.s,(k,v)=>{r.s[k]=v===2?2:1});
    days(o.v,(k,v)=>{if(typeof v==='string'&&(str(v)||EV[k]))r.v[k]=str(v)});
    return r}
  function load(){let o=null;try{o=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}return clean(o)}
  // 팔린 드랍을 날짜별로. 저장값이 바뀔 때만 다시 만든다
  let dRaw,dMap={};
  function sold(){let t=null;try{t=localStorage.getItem(DROPS.KEY)}catch(e){}if(t!==dRaw){dRaw=t;dMap={};
    for(const o of DROPS.list())if(o.mine)(dMap[DROPS.day(o)]??=[]).push({t:DROP,v:o.mine,c:o.char||'',n:1,q:'개',drop:o.id,D:[{t:o.item,g:[o.b,o.diff].filter(Boolean).join(' '),v:o.mine,n:1,q:'개',c:o.char||''}]})}return dMap}
  // 하루의 기록: 직접 적은 것 + 판매된 드랍 + 넥슨에서 가져온 것(숨긴 것 빼고)
  function rows(st,k,all){const hide=st.x[k]||[];
    return [...(st.d[k]?.e||[]).map((e,i)=>({t:e[0],v:e[1],c:e[2]||'',n:e[3]||0,q:'개',i})),...(sold()[k]||[]),
      ...(st.a[k]||[]).map(([kind,c,v,n,u,D])=>{const cube=kind.startsWith('cb:')&&kind.slice(3),pay=(v,n)=>cube?-Math.round((st.cube[cube]||0)*n):v,q=cube||kind==='bs'?'개':'회';
        return {t:cube||AUTO[kind],v:pay(v,n),c,n,u,q,auto:kind+'\n'+c,D:arr(D).map(([t,g,v,n,u])=>({t,g,v:pay(v,n),n,u,c,q}))}}).filter(r=>all||!hide.includes(r.auto))]}
  const sum=(a,s)=>a.reduce((t,r)=>r.v*s>0?t+r.v:t,0);
  const days=st=>[...new Set([...Object.keys(st.d),...Object.keys(st.a),...Object.keys(sold())])].sort();
  // 한 달('YYYY-MM')의 [수입, 지출(음수), 기록 수]
  const month=(st,m)=>{const r=days(st).filter(k=>k.startsWith(m)).flatMap(k=>rows(st,k));return [sum(r,1),sum(r,-1),r.length]};
  // 한 달에서 가장 큰 항목: 수입 둘, 지출 둘. [이름, 합계(만)]
  const tops=(st,m)=>{const o=new Map();for(const r of days(st).filter(k=>k.startsWith(m)).flatMap(k=>rows(st,k)))if(r.v)o.set(r.t,(o.get(r.t)||0)+r.v);const a=[...o].sort((a,b)=>b[1]-a[1]);return [...a.filter(x=>x[1]>0).slice(0,2),...a.filter(x=>x[1]<0).reverse().slice(0,2)]};
  window.BOOK={KEY,PARTY,DROP,ME,LEDGER,DAY,KST,EOK,MAXV,MAXI,MAXN,MAXE,SOL,AUTO,EV,uid,str,obj,arr,iso,ms,today,plus,okDay,items,mk,ledger,price,clean,load,rows,sum,days,month,tops};
})();
