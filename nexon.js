// 넥슨 Open API 연동
// 닉네임 조회(레벨·직업·외형)는 이 브라우저에 키가 있으면 그 키로, 없으면 중계 서버(api/c.mjs)가 대신 물어본다
// 강화 기록과 보스 처치는 넥슨이 키 주인 것만 준다. 그 키는 이 브라우저에만 두고 open.api.nexon.com 말고는 보내지 않는다
// 키로 가져오는 것: 내 캐릭터, 스타포스·잠재능력·소울 재설정·큐브 기록, 보스 처치 현황, 진행 중 이벤트
(function(){
  const HOST='https://open.api.nexon.com/maplestory/v1',KEY='nexon-key-v1',CACHE='nexon-cache-v1';
  const GAP=210,DAY=864e5; // 개발 단계 키는 초당 5건까지
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
  const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const list=a=>Array.isArray(a)?a:[],text=v=>typeof v==='string'?v.trim():'';

  const key=()=>text(read(KEY));
  function setKey(v){try{v?localStorage.setItem(KEY,JSON.stringify(v)):localStorage.removeItem(KEY)}catch(e){}}

  class ApiError extends Error{constructor(kind){super({key:'API 키 확인',limit:'오늘 조회 한도 초과',rest:'넥슨 API 점검 중',nokey:'조회 서버 키 없음',net:'넥슨 연결 실패'}[kind]||'넥슨 연결 실패');this.kind=kind}}
  let slot=0;
  async function get(path,params={},signal,once){ // once: 실패해도 다시 묻지 않는다 (월드 훑기가 직접 기다렸다 묻는다)
    for(let n=0;;n++){
      const now=performance.now(),at=Math.max(now,slot);slot=at+GAP;if(at>now)await wait(at-now);
      if(signal?.aborted)throw new DOMException('','AbortError');
      let r;
      try{r=await fetch(`${HOST}${path}?${new URLSearchParams(params)}`,{headers:{'x-nxopen-api-key':key()},signal,referrerPolicy:'no-referrer'})}
      catch(e){if(e.name==='AbortError')throw e;if(n<2&&!once){await wait(800*(n+1));continue}throw new ApiError('net')}
      if(r.ok)return r.json();
      const code=(await r.json().catch(()=>null))?.error?.name||'';
      if(code==='OPENAPI00005'||r.status===401||r.status===403)throw new ApiError('key');
      if(code==='OPENAPI00010'||code==='OPENAPI00011')throw new ApiError('rest');
      if(r.status===429||r.status>=500){if(n<3&&!once){await wait(1200*(n+1));continue}throw new ApiError(r.status===429?'limit':'net')}
      return null; // 그날 접속하지 않은 캐릭터처럼 자료가 없는 요청
    }
  }

  // ── 비용 ──────────────────────────────────────────────────────────────
  // 스타포스: 넥슨이 식을 공개하지 않아 널리 쓰는 산식 [2차출처]. 1~15성 30% 인하(업데이트 737), 17~19·21성 인상(2025-03) 공지와 방향이 맞는다
  const SF={10:571,11:314,12:214,13:157,14:107,17:150,18:70,19:45,21:125},SUPERIOR={150:55832200,110:18507900,80:5956600};
  const sfBase=(lv,s)=>Math.round((1000+(s<10?lv**3*(s+1)/36:lv**3*(s+1)**2.7/(SF[s]||200)))/100)*100;
  // 잠재: 업데이트 737, 에디셔널: 업데이트 746, 소울: 업데이트 813 (공식 표)
  const BAND=[160,200,250],GRADE=['레어','에픽','유니크','레전드리'];
  const MAIN=[[4e6,16e6,34e6,40e6],[425e4,17e6,36125e3,425e5],[45e5,18e6,3825e4,45e6],[5e6,20e6,425e5,50e6]];
  const ADDI=[[975e4,273e5,663e5,78e6],[10375e3,2905e4,7055e4,83e6],[11e6,308e5,748e5,88e6],[1225e4,343e5,833e5,98e6]];
  const SOUL=[20e6,40e6,65e6,88e6];

  const no=/미적용|미사용|해당\s*없음|없음|아님|않|^(0|x|n|no|none|null|false|-+)$/i;
  const flag=v=>v===true||!!text(v)&&!no.test(text(v)); // '적용'·'사용'·'true'는 참, '미적용'·'없음'·''은 거짓
  const pct=v=>{const n=parseFloat(String(v??'').replace('%',''));return n>0?(n<1?n*100:n):0};
  // 이벤트가 적용되는 별 범위: '15성 이하', '5,10,15', '0~21' 꼴. 못 읽으면 null
  function inRange(t,s){
    const v=text(t).normalize('NFKC').replace(/[∼–—]/g,'~').replace(/성|\s/g,'');
    if(!v||/^(전체|모든|전구간)/.test(v))return true;
    let m;
    if(m=v.match(/^(\d+)[~-](\d+)(미만)?$/))return s>=+m[1]&&(m[3]?s<+m[2]:s<=+m[2]);
    if(m=v.match(/^(\d+)(이하|미만|이상|초과)$/))return {이하:s<=+m[1],미만:s<+m[1],이상:s>=+m[1],초과:s>+m[1]}[m[2]];
    if(/^\d+([,/]\d+)*$/.test(v))return v.split(/[,/]/).map(Number).includes(s);
    return null}
  // 한 번 강화에 든 메소. 장비 레벨이나 이벤트 범위를 모르면 null
  function sfCost(h,lv,mvp=0){
    if(!lv)return null;
    const s=+h.before_starforce_count;
    if(flag(h.superior_item_flag))return SUPERIOR[lv]??null;
    let off=0;
    for(const e of list(h.starforce_event_list)){const p=pct(e?.cost_discount_rate);if(!p)continue;const on=inRange(e.starforce_event_range,s);if(on===null)return null;if(on)off=Math.max(off,p)}
    const base=sfBase(lv,s),guard=flag(h.destroy_defence)&&s>=15&&s<=17?base*2:0; // 파괴 방지 추가 비용은 할인되지 않는다
    return Math.ceil(base*(1-off/100)*(1-(s<=16?mvp:0)/100))+guard}
  const band=lv=>BAND.filter(b=>lv>=b).length;
  function resetCost(h,add){const o=list(add?h.before_additional_potential_option:h.before_potential_option),g=GRADE.indexOf(text(o.find(x=>text(x?.grade))?.grade)||text(add?h.additional_potential_option_grade:h.potential_option_grade));
    return g<0||!h.item_level?null:(add?ADDI:MAIN)[band(+h.item_level)][g]}
  function soulCost(h){const g=GRADE.indexOf(text(list(h.before_soul_potential_option).find(x=>text(x?.grade))?.grade)||text(h.soul_potential_grade));return g<0?null:SOUL[g]}

  // 스타포스 기록에는 장비 레벨이 없다. 착용 장비·잠재능력 기록에서 배운 레벨을 먼저 쓰고, 없으면 세트 이름으로 찾는다
  const SETS=[[/^(에테르넬|데스티니)/,250],[/^(아케인셰이드|제네시스|아스트라)/,200],[/^앱솔랩스/,160],[/^(파프니르|하이네스|이글아이|트릭스터|타일런트)/,150]];
  const levelOf=(name,known)=>known[name]||SETS.find(([r])=>r.test(name))?.[1]||0;

  // ── 하루치 강화 기록 → [종류, 캐릭터, 금액(만), 횟수, 금액을 모르는 횟수, 내역] ───
  // 내역은 [[장비, 등급, 금액(만), 횟수, 모르는 횟수]]. 스타포스는 등급 자리에 [시작 성, 끝 성, 파괴 수]
  async function pages(kind,day,signal){const out=[];let cursor='';
    do{const r=await get('/history/'+kind,cursor?{count:1000,cursor}:{count:1000,date:day},signal);out.push(...list(r?.[kind.replace('-','_')+'_history']));cursor=text(r?.next_cursor)}while(cursor&&out.length<20000);
    return out}
  function fold(raw,known,opt={}){
    const m=new Map(),add=(k,c,v,name,g)=>{const id=k+'\n'+c,x=m.get(id)||m.set(id,[k,c,0,0,0,new Map()]).get(id),star=Array.isArray(g),i=name+(star?'':'\n'+g),d=x[5].get(i)||x[5].set(i,[name,star?[g[0],g[1],0]:g,0,0,0]).get(i);
      if(star){d[1][1]=g[1];d[1][2]+=g[2]}
      for(const y of [x,d]){y[3]++;if(v===null)y[4]++;else y[2]+=v}};
    const item=h=>text(h.target_item).slice(0,40),grade=(h,add)=>text(list(h[`before_${add}potential_option`]).find(x=>text(x?.grade))?.grade)||text(h[`${add}potential_option_grade`]);
    for(const h of [...raw.potential,...raw.cube])if(h.item_level&&text(h.target_item))known[text(h.target_item)]=+h.item_level;
    for(const h of [...raw.starforce].sort((a,b)=>text(a.date_create)<text(b.date_create)?-1:1))if(!flag(h.upgrade_item))add( // 주문서·강화권은 메소가 들지 않는다
      'sf',text(h.character_name),sfCost(h,levelOf(text(h.target_item),known),opt.mvp),item(h),[+h.before_starforce_count||0,+h.after_starforce_count||0,/파괴/.test(text(h.item_upgrade_result))?1:0]);
    for(const h of raw.potential){const a=/에디/.test(text(h.potential_type));add(a?'ad':'pt',text(h.character_name),resetCost(h,a),item(h),grade(h,a?'additional_':''))}
    for(const h of raw['soul-potential'])add('so',text(h.character_name),soulCost(h),item(h),text(list(h.before_soul_potential_option).find(x=>text(x?.grade))?.grade)||text(h.soul_potential_grade));
    for(const h of raw.cube)add('cb:'+text(h.cube_type),text(h.character_name),0,item(h),grade(h,/에디/.test(text(h.cube_type))?'additional_':''));
    const man=v=>-Math.round(v/1e4)||0;
    return [...m.values()].map(x=>[x[0],x[1],man(x[2]),x[3],x[4],[...x[5].values()].map(d=>[d[0],d[1],man(d[2]),d[3],d[4]])])}
  async function history(day,known,opt,signal){const kinds=['starforce','potential','cube','soul-potential'],r=await Promise.all(kinds.map(k=>pages(k,day,signal)));
    const raw=Object.fromEntries(kinds.map((k,i)=>[k,r[i]]));
    return {raw,auto:fold(raw,known,opt)}}

  // ── 보스 처치 → 결정석 수입 ─────────────────────────────────────────────
  const squash=t=>text(t).replace(/\s/g,'');
  const bossOf=n=>Object.keys({...P,...MONTHLY}).find(b=>squash(b)===squash(n))||Object.keys({...P,...MONTHLY}).find(b=>squash(n).includes(squash(b)))||'';
  const week=k=>{const t=Date.parse(k+'T00:00:00Z');return new Date(t-((new Date(t).getUTCDay()+3)%7)*DAY).toISOString().slice(0,10)};
  // states: [{day,name,acc,world,boss:[…]}]를 날짜순으로. 완료가 처음 보인 날을 처치한 날로 본다
  function clears(states,partyOf){
    const seen=new Set(),out=[],first={};
    for(const s of states){first[s.name]??=s.day;
      for(const b of list(s.boss)){if(!flag(b.complete_flag))continue;
        const name=bossOf(b.content_name),month=!!MONTHLY[name],id=[s.name,squash(b.content_name),month?s.day.slice(0,7):week(s.day)].join('\n');
        if(seen.has(id))continue;seen.add(id);
        if(/일간|일일|daily/i.test(text(b.cycle)))continue; // 일간 보스는 가격표에 없다
        if(month&&first[s.name]===s.day&&!s.day.endsWith('-01'))continue; // 언제 잡았는지 알 수 없는 월간 보스
        const price=(MONTHLY[name]||P[name]||{})[text(b.difficulty)];
        out.push({day:s.day,name:s.name,b:name||text(b.content_name).slice(0,40),d:text(b.difficulty),pool:s.acc+(/^챌린저스/.test(text(s.world))?'c':''),v:price?Math.floor(price/partyOf(s.name,name)):null})}}
    // 판매 한도: 메이플ID당 주 90개, 챌린저스 월드는 따로. 비싼 것부터 센다
    const pools=new Map();for(const c of out){const id=c.pool+week(c.day);(pools.get(id)||pools.set(id,[]).get(id)).push(c)}
    for(const a of pools.values())a.sort((x,y)=>(y.v??0)-(x.v??0)).slice(90).forEach(c=>{c.v=0});
    const m=new Map();for(const c of out){const id=c.day+'\n'+c.name,x=m.get(id)||m.set(id,[c.day,['bs',c.name,0,0,0,[]]]).get(id);x[1][3]++;x[1][5].push([c.b,c.d,Math.round((c.v||0)/1e4),1,c.v===null?1:0]);if(c.v===null)x[1][4]++;else x[1][2]+=c.v}
    return [...m.values()].map(([d,x])=>[d,[x[0],x[1],Math.round(x[2]/1e4),x[3],x[4],x[5]]])}

  // ── 내 캐릭터, 이벤트 (다시 받을 수 있는 것이라 백업에 넣지 않는다) ─────────────
  const look=u=>text(u).startsWith('https://open.api.nexon.com/')?text(u):''; // 넥슨 그림만 쓴다
  const cache=()=>({chars:[],pub:{},lv:{},ev:[],...(read(CACHE)||{})}),setCache=c=>write(CACHE,c);
  async function roster(signal){const r=await get('/character/list',{},signal),c=cache(),old=Object.fromEntries(c.chars.map(x=>[x.name,x]));
    c.chars=list(r?.account_list).flatMap(a=>list(a.character_list).map(x=>({...old[text(x.character_name)],name:text(x.character_name),ocid:text(x.ocid),acc:text(a.account_id),world:text(x.world_name),cls:text(x.character_class),lv:+x.character_level||0}))).filter(x=>x.name&&x.ocid).sort((a,b)=>b.lv-a.lv);
    setCache(c);return c.chars}
  async function looks(names,today,signal){const c=cache();
    for(const x of c.chars){if(!names.includes(x.name)||x.at===today)continue;
      const [b,e]=await Promise.all([get('/character/basic',{ocid:x.ocid},signal),get('/character/item-equipment',{ocid:x.ocid},signal)]);
      x.md=bonus(list(e?.item_equipment).flatMap(i=>[1,2,3].flatMap(n=>[i?.['potential_option_'+n],i?.['additional_potential_option_'+n]])));
      x.img=look(b?.character_image);x.lv=+b?.character_level||x.lv;x.at=today;
      for(const i of list(e?.item_equipment)){const l=+i?.item_base_option?.base_equipment_level;if(l)c.lv[text(i.item_name)]=l}
      setCache(c)}
    return c}
  async function events(signal){const r=await get('/notice-event',{},signal),c=cache(),day=v=>/^\d{4}-\d\d-\d\d/.exec(text(v))?.[0]||'';
    c.ev=list(r?.event_notice).map(x=>({t:text(x.title).replace(/^\[[^\]]*\]\s*-?\s*/,'').slice(0,60),u:/^https:\/\/maplestory\.nexon\.com\//.test(text(x.url))?text(x.url):'',s:day(x.date_event_start),e:day(x.date_event_end)})).filter(x=>x.t&&x.s&&x.e);
    setCache(c)}
  // 장비 잠재·에디셔널 줄에서 [메소 획득량 %, 아이템 드롭률 %]를 더한다. 상한은 두지 않는다
  const bonus=lines=>[/^메소 획득량\D*(\d+)%/,/^아이템 (?:드롭률|획득 확률)\D*(\d+)%/].map(re=>list(lines).reduce((t,l)=>t+(+re.exec(text(l))?.[1]||0),0));
  // 가계부가 받아 둔 처치 현황에서 이번 주에 잡은 주간 보스: [[보스, 난이도]]
  function killed(name,today){const m=new Map();
    for(const [d,b] of Object.entries(cache().bs?.[name]||{}))if(d>=week(today)&&d<=today)for(const x of list(b)){const n=bossOf(x.content_name);if(P[n]&&flag(x.complete_flag))m.set(n,text(x.difficulty))}
    return [...m]}
  // 닉네임 → {name,world,cls,lv,img}. 없는 닉네임이면 null
  const canLook=()=>!!(key()||NX.relay);
  async function lookup(name){let r;
    if(!/^[\p{L}\p{N}]{1,12}$/u.test(name))return null;
    if(key()){const ocid=text((await get('/id',{character_name:name}))?.ocid),b=ocid&&await get('/character/basic',{ocid});
      return text(b?.character_name)?{name:text(b.character_name),world:text(b.world_name),cls:text(b.character_class),lv:+b.character_level||0,img:look(b.character_image)}:null}
    try{r=await fetch(`${NX.relay}/api/c?n=${encodeURIComponent(name)}`,{referrerPolicy:'no-referrer'})}catch(e){throw new ApiError('net')}
    if(r.status===404)return null;
    const j=await r.json().catch(()=>null);if(!r.ok||!j?.name)throw new ApiError(j?.error==='limit'||j?.error==='rest'?j.error:'net');
    return {name:text(j.name),world:text(j.world),cls:text(j.cls),lv:+j.lv||0,img:look(j.img)}}
  // ── 캐릭터 화면: 묶음(basic, gear, stat, skill, union, growth, rank, android)마다 따로 부르고 이 브라우저에 잠깐 저장한다 ─────
  // 저장: {닉네임:{t:마지막에 쓴 시각, 묶음:[받은 시각, 자료], days:{날짜:[레벨, 경험치 %]|0}}}. 최근 12명, 7일
  const CC='char-cache-v1',FRESH=6e5,ids={},going={};
  const chars=()=>read(CC)||{},charOf=n=>chars()[n]||null,kept=(n,p)=>charOf(n)?.[p]?.[1]||null;
  function keep(n,f){const c=chars(),x=c[n]||{};f(x);x.t=Date.now();c[n]=x;
    write(CC,Object.fromEntries(Object.entries(c).filter(([,v])=>Date.now()-v.t<7*DAY).sort((a,b)=>b[1].t-a[1].t).slice(0,12)))}
  const charMod=()=>import('./nexon-char.mjs');
  async function direct(n,p,q){const m=await charMod(),ocid=ids[n]||=cache().chars.find(x=>x.name===n)?.ocid||text((await get('/id',{character_name:n}))?.ocid),d=ocid&&await m.load(p,get,ocid,q);
    if(!d)delete ids[n];return d||null}
  async function relayed(n,p,q,force){let r;
    try{r=await fetch(`${NX.relay}/api/c?${new URLSearchParams({n,p,...q})}`,{referrerPolicy:'no-referrer',...(force?{cache:'reload'}:{})})}catch(e){throw new ApiError('net')}
    const j=await r.json().catch(()=>null);
    if(r.status===404&&j?.error==='none')return null;
    if(!r.ok||j?.p!==p)throw new ApiError({limit:'limit',rest:'rest',key:'nokey'}[j?.error]||'net');
    return j}
  // 없는 닉네임이면 null. force: 저장본이 새것이어도 다시 받는다
  function char(n,p,{force,...q}={}){
    if(!/^[\p{L}\p{N}]{1,12}$/u.test(n))return Promise.resolve(null);
    const c=charOf(n)?.[p];if(c&&!force&&Date.now()-c[0]<FRESH)return Promise.resolve(c[1]);
    if(!canLook())return Promise.reject(new ApiError('nokey'));
    return going[n+'\n'+p]||=(async()=>{const d=await(key()?direct(n,p,q):relayed(n,p,q,force));if(d){delete d.p;keep(n,x=>{x[p]=[Date.now(),d]})}return d})().finally(()=>{delete going[n+'\n'+p]})}
  // 최근에 끝난 7일의 [날짜, 레벨, 경험치 %]. 받은 날은 다시 묻지 않는다
  async function growth(n){const m=await charMod(),want=m.pastDays(),x=charOf(n),old=x?.days||{},late=Date.now()-(x?.growth?.[0]||0)<FRESH;
    const need=want.reduce((k,d,i)=>old[d]||(old[d]===0&&(i||late))?k:i+1,0);
    if(need){const r=await char(n,'growth',{force:1,k:need});if(!r)return null;
      keep(n,x=>{x.days=Object.fromEntries(want.map(d=>[d,r.days.find(y=>y[0]===d)||[d,...(old[d]||[0,0])]]).map(([d,y])=>[d,y[1]?y.slice(1):0]));x.growth=[Date.now(),{}]})}
    return known(n,want)}
  const known=(n,want)=>{const o=charOf(n)?.days||{};return want.map(d=>[d,...(o[d]||[0,0])]).reverse()};
  // 저장된 성장 기록만 (넥슨에 묻지 않는다)
  const grown=async n=>{const w=(await charMod()).pastDays(),o=charOf(n)?.days;return o&&w.every(d=>d in o)?known(n,w):null};
  // ── 랭킹 한 쪽 (nexon-rank.mjs) → 짧은 배열들. 끝을 넘은 쪽은 [] ─────
  // {day,world,type,cls,page}. 받은 쪽은 이 창이 떠 있는 동안만 기억한다. again: 저장된 답 말고 한 번 더 확인, once: 월드 훑기용(기억도 다시 묻기도 하지 않는다)
  const rankMod=()=>import('./nexon-rank.mjs'),pagesOf=new Map();
  async function rank(kind,{day,world,type,cls,page=1,again,once,signal}={}){
    const m=await rankMod(),a=m.ask({k:kind,d:day,w:world,t:type,c:cls,p:page,...(again?{r:1}:{})});if(!a)throw new ApiError('net');
    if(!canLook())throw new ApiError('nokey');
    if(once)return ranked(m,kind,page,a,signal,1);
    if(!pagesOf.has(a.q)){if(pagesOf.size>=80)pagesOf.delete(pagesOf.keys().next().value);
      const p=ranked(m,kind,page,a,signal);pagesOf.set(a.q,p);p.then(x=>x.length||pagesOf.delete(a.q),()=>pagesOf.delete(a.q))}
    return pagesOf.get(a.q)}
  async function ranked(m,kind,page,a,signal,once){let r;
    if(key())return m.pick(kind,page,await get(a.path,a.params,signal,once));
    try{r=await fetch(`${NX.relay}/api/r?${a.q}`,{referrerPolicy:'no-referrer',signal})}catch(e){if(e.name==='AbortError')throw e;throw new ApiError('net')}
    const j=await r.json().catch(()=>null);
    if(!r.ok||j?.k!==kind||!Array.isArray(j.rows))throw new ApiError({limit:'limit',rest:'rest',key:'nokey'}[j?.error]||'net');
    return j.rows.filter(Array.isArray)}
  // 오늘 날짜를 넣으면 400이 온다. 오늘 것은 날짜 없이 묻는다
  const boss=(ocid,day,signal)=>get('/scheduler/character-state',day===new Date(Date.now()+9*36e5).toISOString().slice(0,10)?{ocid}:{ocid,date:day},signal);

  // relay: 중계 서버 주소. 바꾸면 calendar.html과 character.html의 connect-src도 바꾼다. 비어 있으면 키가 없는 사람의 닉네임은 이름으로만 쓴다
  window.NX={relay:'https://mesaem.vercel.app',canLook,lookup,char,kept,growth,grown,rank,bonus,killed,key,setKey,get,cache,setCache,roster,looks,events,boss,history,clears,fold,sfBase,sfCost,resetCost,inRange,flag,week,ApiError};
})();
