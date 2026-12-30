// 주간 보스 결산의 계산. 결산·파티(boss.html), 홈(index.html), 캐릭터(character.html)가 같이 쓴다. 화면은 만들지 않는다
// common.js, boss.js 다음에 부른다. 저장 키와 자료 모양은 그대로다
//   LG.open()          이 브라우저의 결산·진행·파티 {st,D,party,auto}
//   LG.bind(get)       get()이 주는 {st,D,party,prog}로 셈하는 함수 묶음 (calc, charSum, mark, sorted, nextOf …)
//   LG.flip(이름, 보스) 잡음 표시를 뒤집어 저장,  LG.faces(s, 캐릭터) 보스 얼굴 줄에 쓸 목록
//   LG.week()          홈·캐릭터용: 이번 주 진행. 처치 기록을 합친 {st,D,party} 와 bind한 함수들
(function(){
const ALLP={...MONTHLY,...P};
const WPM=365.25/12/7; // 한 달 평균 주 수
const COLORN=8; // 예전 링크에 담긴 캐릭터 색 번호. 화면에는 쓰지 않지만 링크 형식을 위해 남긴다
const CAP=12; // 주간 보스 처치: 캐릭터당 주 12개 (게임 내 안내)
const KEY='boss-ledger-v1',DONE='boss-done-v1',PARTY='party-v1',VIEW='ledger-view-v1',CAL='calendar-v1';
let MAX=12; // 결산에 넣는 캐릭터 수
const TYPES=['고정','조율','용병','구인'],WEEK='목금토일월화수',DAYS='일월화수목금토',DAY=864e5,KST=9*36e5;
const eok=v=>(v/1e8).toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2});
// 카드에 쓰는 금액: 1억부터 3.20억, 그 아래는 8,960만
const won=v=>v>=1e8?eok(v)+'억':v>0?Math.floor(v/1e4).toLocaleString('ko-KR')+'만':'0';
const uid=()=>Math.random().toString(36).slice(2,9);
const arr=a=>Array.isArray(a)?a:[],obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{},str=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},write=(k,v)=>{try{const s=JSON.stringify(v);if(localStorage.getItem(k)!==s)localStorage.setItem(k,s)}catch(e){MS.toast('저장 실패',true)}};

// 날짜는 한국 시간 기준 'YYYY-MM-DD'. 한 주는 목요일에 시작한다
const iso=t=>new Date(t).toISOString().slice(0,10),ms=k=>Date.parse(k+'T00:00:00Z'),plus=(k,n)=>iso(ms(k)+n*DAY),today=()=>iso(Date.now()+KST);
const weekOf=k=>plus(k,-((new Date(ms(k)).getUTCDay()+3)%7)),wIdx=d=>(d+3)%7; // wIdx: 일=0 → 목=0
const md=k=>+k.slice(5,7)+'/'+ +k.slice(8);

// ── 결산: 저장값·공유값 정리. 아는 보스와 난이도만 남긴다 ─────────────────────────
// 짧은 공유 링크(v2): 보스와 난이도를 번호로. 보스 번호는 ALLP 순서라서 새 보스는 P 맨 뒤에만 추가한다
const BK=Object.keys(ALLP);
// 보스 하나 = 두 글자: [보스 번호][난이도×6 + 인원-1]
const A64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const packPick=pick=>Object.entries(pick).map(([b,p])=>A64[BK.indexOf(b)]+A64[Object.keys(ALLP[b]).indexOf(p.d)*6+(p.n||1)-1]).join('');
const unpackPick=s=>{const o={};if(typeof s!=='string')return o;
  for(let i=0;i+1<s.length;i+=2){const b=BK[A64.indexOf(s[i])],v=A64.indexOf(s[i+1]);if(!b||v<0)continue;const d=Object.keys(ALLP[b])[Math.floor(v/6)];if(d)o[b]={d,n:v%6+1}}return o};
const known=(b,d)=>Object.hasOwn(ALLP,b)&&(d===undefined||Object.hasOwn(ALLP[b],d));
function clean(o){
  if(o&&o.v===2&&Array.isArray(o.c))o={chars:o.c.map(x=>Array.isArray(x)?{name:x[0],color:x[1],pick:unpackPick(x[2])}:null),rate:o.r};
  if(!o||!Array.isArray(o.chars)||!o.chars.length)return null;
  const chars=o.chars.slice(0,MAX).map(c=>{const pick={};
    Object.entries(c&&c.pick||{}).forEach(([b,p])=>{if(p&&known(b,p.d))pick[b]={d:p.d,n:Math.min(6,Math.max(1,p.n|0||1))}});
    return {id:uid(),name:String(c&&c.name||'').slice(0,12),color:Math.abs(c&&c.color|0)%COLORN,pick}});
  return {chars,active:Math.min(Math.max(0,o.active|0),chars.length-1),rate:String(o.rate||'').replace(/[^0-9.]/g,'').slice(0,8),lowOpen:o.lowOpen!==false};
}
const load=()=>clean(read(KEY))||{chars:[{id:uid(),name:'캐릭터 1',color:0,pick:{}}],active:0,rate:''};

// ── 진행: d=잡은 보스, x=직접 끈 보스(자동 기록이 다시 켜지 않는다), old=이번 달 지난 주에 잡은 월간 보스 ──
const names=o=>{const r=Object.create(null);for(const [n,a] of Object.entries(obj(o))){const l=[...new Set(arr(a).filter(b=>known(b)))];if(l.length)r[n.slice(0,12)]=l}return r};
const cleanDone=o=>(o=obj(o),{w:str(o.w,10),m:str(o.m,7),d:names(o.d),x:names(o.x),old:names(o.old)});
const has=(o,n,b)=>!!o[n]?.includes(b);
const put=(o,n,b,on)=>{const l=(o[n]||[]).filter(x=>x!==b);if(on)l.push(b);if(l.length)o[n]=l;else delete o[n]};
// 주가 바뀌면 주간 보스를, 달이 바뀌면 월간 보스를 비운다
function roll(o,k=today()){const w=weekOf(k),m=k.slice(0,7),newW=o.w!==w,newM=o.m!==m;
  if(newW||newM)for(const f of ['d','x','old'])for(const n of Object.keys(o[f]))for(const b of [...o[f][n]])if(MONTHLY[b]?newM:newW)put(o[f],n,b,false);
  if(newW)for(const n of Object.keys(o.d))for(const b of o.d[n])put(o.old,n,b,true);
  o.w=w;o.m=m;return newW||newM}
// 가계부가 넥슨에서 가져온 처치 기록(a[날짜]의 'bs')과 파티의 이번 주 완료를 합친다
function merge(o,party){
  const cal=obj(read(CAL)),hide=obj(cal.x),end=plus(o.w,7);let n=0;
  for(const [k,a] of Object.entries(obj(cal.a)))for(const r of arr(a)){if(!Array.isArray(r)||r[0]!=='bs'||typeof r[1]!=='string'||arr(hide[k]).includes('bs\n'+r[1]))continue;
    for(const x of arr(r[5])){const b=arr(x)[0],c=r[1];if(!known(b)||has(o.x,c,b)||!(MONTHLY[b]?k.startsWith(o.m):k>=o.w&&k<end))continue;
      n++;if(!has(o.d,c,b)){put(o.d,c,b,true);if(k<o.w)put(o.old,c,b,true)}}}
  for(const p of party.list)for(const b of p.done[o.w]||[])for(const x of p.boss)if(x.b===b&&!has(o.x,x.char,b))put(o.d,x.char,b,true);
  return n}

// ── 파티 ────────────────────────────────────────────────────────────────
function cleanParty(o){o=obj(o);const uniq=a=>[...new Set(arr(a).map(x=>str(x,12)).filter(Boolean))],ids=new Set();
  const list=arr(o.list).filter(p=>p&&typeof p==='object').slice(0,40).map(p=>{let id=str(p.id,12);if(!id||ids.has(id))id=uid();ids.add(id);const done={};
    for(const [k,a] of Object.entries(obj(p.done)))if(/^\d{4}-\d\d-\d\d$/.test(k)){const l=[...new Set(arr(a).filter(b=>known(b)))];if(l.length)done[k]=l}
    return {id,name:str(p.name,16)||'파티',type:TYPES.includes(p.type)?p.type:TYPES[0],day:Number.isInteger(p.day)&&p.day>=0&&p.day<7?p.day:4,time:/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time)?p.time:'21:00',
      boss:arr(p.boss).filter(x=>x&&known(x.b,x.diff)).slice(0,12).map(x=>({b:x.b,diff:x.diff,char:String(x.char??'').slice(0,12)})),with:uniq(p.with).slice(0,5),done}});
  return {members:uniq([...arr(o.members),...list.flatMap(p=>p.with.filter(n=>!SEAT.test(n)))]).slice(0,60),list}}
const SEAT=/^구인 \d$/; // 아직 못 구한 자리. 인원에는 센다
const head=p=>p.with.length+1;


// ── 금액 ──────────────────────────────────────────────────────────────
const val=(b,p)=>Math.floor((ALLP[b]?.[p.d]||0)/Math.max(1,p.n||1));
const weekly=c=>Object.keys(c.pick).filter(b=>!MONTHLY[b]);
// 처치 가능한 12개: 값이 큰 순으로 12개만 센다 (예전에 저장된 13개 이상 대비)
const planItems=c=>weekly(c).map(b=>({c,b,v:val(b,c.pick[b])})).sort((a,b)=>b.v-a.v).slice(0,CAP);
const add=a=>a.reduce((t,x)=>t+x.v,0);
const planSum=c=>add(planItems(c));
// 판매 한도 칸은 검은 마법사를 잡는 주 기준, 큰 숫자는 평소 주 기준
const sell=items=>{const sold=[...items].sort((a,b)=>b.v-a.v).slice(0,90);return {sold,total:add(sold)}};
// 레벨은 넥슨에서 받아 둔 같은 이름이 있을 때만
function levels(){const c=obj(read('nexon-cache-v1')),o=new Map();for(const x of MS.seen())if(+x.lv)o.set(x.n,+x.lv);for(const [n,x] of Object.entries(obj(c.pub)))if(+x?.lv)o.set(n,+x.lv);for(const x of arr(c.chars))if(+x?.lv)o.set(x.name,+x.lv);return o}

// ── 상태에 딸린 셈 ─────────────────────────────────────────────────────────
function bind(get){
  const st=()=>get().st,D=()=>get().D,party=()=>get().party,prog=()=>!!get().prog,byName=n=>st().chars.find(c=>c.name===n);
  const done=(c,b)=>!!c.pick[b]&&has(D().d,c.name,b),hit=(c,b)=>prog()?done(c,b):!!c.pick[b];
  const charItems=c=>prog()?planItems(c).filter(x=>done(c,x.b)):planItems(c);
  const charSum=c=>add(charItems(c));
  function calc(){
    const items=st().chars.flatMap(charItems),mon=st().chars.flatMap(c=>Object.keys(c.pick).filter(b=>MONTHLY[b]&&hit(c,b)).map(b=>({c,b,v:val(b,c.pick[b]),m:1})));
    const past=prog()?mon.filter(x=>has(D().old,x.c.name,x.b)):[],all=items.concat(mon.filter(x=>!past.includes(x))); // 지난 주에 판 월간 보스는 이번 주 한도에서 뺀다
    const wk=sell(items),withM=sell(all);
    const order=st().chars.flatMap(c=>all.filter(x=>x.c===c).sort((a,b)=>b.v-a.v));
    return {used:all.length,soldSet:new Set(withM.sold),total:wk.total,month:withM.total-wk.total+add(past),order,plan:sell(st().chars.flatMap(planItems)).total};
  }
  // ── 잡음 표시. 진행과 파티가 같이 쓴다 ────────────────────────────────────────────
  function mark(n,b,on){
    put(D().d,n,b,on);put(D().x,n,b,!on);put(D().old,n,b,false);
    for(const p of party().list)if(p.boss.some(x=>x.b===b&&x.char===n))
      for(const k of on?[D().w]:MONTHLY[b]?Object.keys(p.done).filter(k=>plus(k,6)>=D().m+'-01'):[D().w])put(p.done,k,b,on);
  }
  // 파티 보스 하나의 난이도·금액·완료. 결산에 있으면 결산 값을 쓴다
  const pinfo=(p,x)=>{const k=byName(x.char)?.pick[x.b]||{d:x.diff,n:head(p)};return {...x,d:k.d,v:val(x.b,k),ok:has(D().d,x.char,x.b)}};
  const sorted=()=>party().list.map(p=>({...p,B:p.boss.map(x=>pinfo(p,x))})).map(p=>({...p,ok:p.B.length>0&&p.B.every(x=>x.ok),sum:add(p.B)})).sort((a,b)=>wIdx(a.day)-wIdx(b.day)||(a.time<b.time?-1:a.time>b.time?1:0));
  // 다음 일정: 이번 주에 지났거나 끝낸 파티는 다음 주, 월간 보스만 있는 파티를 끝냈으면 다음 달
  function nextOf(p,now=Date.now()){let t=ms(D().w)+wIdx(p.day)*DAY-KST+(+p.time.slice(0,2)*60+ +p.time.slice(3))*6e4;
    const mon=p.ok&&p.boss.every(x=>MONTHLY[x.b]);while(t<=now||p.ok&&t<ms(D().w)+7*DAY-KST||mon&&iso(t+KST).slice(0,7)===D().m)t+=7*DAY;return t}
  // 저장. 결산에서 난이도를 바꾸면 파티도 따라간다
  function save(){
    for(const p of party().list)for(const x of p.boss){const k=byName(x.char)?.pick[x.b];if(k)x.diff=k.d}
    write(KEY,st());write(DONE,D());if(party().list.length||party().members.length||localStorage.getItem(PARTY))write(PARTY,party())}
  return {byName,done,hit,charItems,charSum,calc,mark,pinfo,sorted,nextOf,save}}
// 이번 주 진행으로 열기
function week(){const s={...open(),prog:true};return Object.assign(s,bind(()=>s))}
// 보스 얼굴을 눌러 잡음 표시를 뒤집는다. 다른 탭에서 바뀌었을 수 있으니 새로 읽고 바꾼다. 결산에 없는 보스면 false
function flip(n,b){const s=week(),c=s.byName(n);if(!c?.pick[b])return false;
  s.mark(n,b,!s.done(c,b));write(DONE,s.D);if(s.party.list.length)write(PARTY,s.party);return true}
// 한 캐릭터가 고른 보스: 비싼 순 주간 보스 12개까지, 검은 마법사는 맨 뒤. ok는 이번 주에 잡음
const faces=(s,c)=>[...planItems(c),...Object.keys(c.pick).filter(b=>MONTHLY[b]).map(b=>({c,b,v:val(b,c.pick[b]),m:1}))].map(x=>({...x,d:c.pick[x.b].d,n:c.pick[x.b].n,ok:s.done(c,x.b)}));
// 다음 주간 초기화(목요일 0시)까지 남은 분
const left=(w=weekOf(today()))=>Math.floor((ms(w)+7*DAY-KST-Date.now())/6e4);

function open(){const party=cleanParty(read(PARTY)),D=cleanDone(read(DONE));roll(D);const auto=merge(D,party);return {st:load(),D,party,auto}}

window.LG={ALLP,WPM,CAP,get MAX(){return MAX},set MAX(v){MAX=v},KEY,DONE,PARTY,VIEW,CAL,TYPES,WEEK,DAYS,DAY,KST,COLORN,SEAT,eok,won,uid,arr,obj,str,read,write,iso,ms,plus,today,weekOf,wIdx,md,packPick,known,clean,load,cleanDone,has,put,roll,merge,cleanParty,head,val,weekly,planItems,add,planSum,sell,levels,bind,open,week,flip,faces,left};
})();
