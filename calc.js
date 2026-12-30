// 계산기의 수치와 식만 둔다(화면은 calc.html). 금액은 메소, 날짜는 'YYYY-MM-DD'(한국 시간)를 UTC 자정으로 계산한다
(function(){
  const DAY=864e5,iso=t=>new Date(t).toISOString().slice(0,10),ms=k=>Date.parse(k+'T00:00:00Z');
  const range=(a,b)=>Array.from({length:Math.max(0,b-a+1)},(_,i)=>a+i),sum=(a,f=x=>x)=>a.reduce((t,x)=>t+f(x),0);

  // ── 해방 ──────────────────────────────────────────────────────────────
  // 제네시스 단계·보스별 흔적 [2차출처], 패스 3배(~2027-03-17) 공식 업데이트 819. 흔적 보유 상한 [미확인]이라 두지 않는다
  // 데스티니 단계·보스별 결의와 보유 상한: 2차는 공식 업데이트 797, 1차는 공식 테스트월드 88(본섭 합계 7,500은 [2차출처]와 일치). 벨로나 [2차출처]
  const WILL={'선택받은 세렌':{하드:6,익스트림:80},'감시자 칼로스':{노멀:10,카오스:70,익스트림:400},'최초의 대적자':{노멀:15,하드:120,익스트림:500},'카링':{노멀:20,하드:160,익스트림:1200},'찬란한 흉성':{노멀:20,하드:380},'림보':{노멀:120,하드:360},'발드릭스':{노멀:150,하드:450},'유피테르':{노멀:160,하드:500},'벨로나':{이지:8,노멀:100,하드:420}};
  const LIB={
    gen:{t:'제네시스',u:'흔적',cap:Infinity,st:[['반 레온',500],['아카이럼',500],['매그너스',500],['스우',1000],['데미안',1000],['윌',1000],['루시드',1000],['진 힐라',1000]],
      b:{'스우':{노멀:10,하드:50,익스트림:50},'데미안':{노멀:10,하드:50},'루시드':{이지:15,노멀:20,하드:65},'윌':{이지:15,노멀:25,하드:75},'더스크':{노멀:20,카오스:65},'진 힐라':{노멀:45,하드:90},'듄켈':{노멀:25,하드:75},'검은 마법사':{하드:600,익스트림:600}}},
    d1:{t:'데스티니 1차',u:'결의',cap:3000,st:[['선택받은 세렌',2000],['감시자 칼로스',2500],['카링',3000]],b:WILL},
    d2:{t:'데스티니 2차',u:'결의',cap:15000,st:[['최초의 대적자',10000],['림보',12500],['발드릭스',15000]],b:WILL}};
  const MAX3=['최초의 대적자','찬란한 흉성','벨로나','림보','발드릭스','유피테르'],party=b=>MAX3.includes(b)?3:6,monthly=b=>b==='검은 마법사';
  // 한 번 잡을 때 얻는 양. 3배 뒤 인원으로 나누고 버린다(버림 순서 [미확인])
  const gain=(k,b,p,x3)=>p?Math.floor((LIB[k].b[b]?.[p.d]||0)*(x3?3:1)/p.n):0;
  // o: {k,at:끝낸 단계 수,have,start,pass,end,p:{보스:{d,n,ok}}}. 시작일에는 아직 안 잡은 보스만, 그 뒤로는 목요일마다(검은 마법사는 1일마다) 더한다
  function lib(o){
    const X=LIB[o.k],bs=Object.keys(X.b).filter(b=>o.p[b]),need=X.st.slice(o.at).map(x=>x[1]),goal=sum(need),S0=ms(o.start);
    const x3=t=>o.k==='gen'&&o.pass&&t<=ms(o.end),one=(b,t)=>gain(o.k,b,o.p[b],x3(t)),dt=[],wk=[];
    let h=Math.max(0,o.have||0),paid=0,t=S0;
    const tick=()=>{while(dt.length<need.length&&h>=need[dt.length]){h-=need[dt.length];paid+=need[dt.length];dt.push(iso(t))}};
    const add=f=>{for(const b of bs)if(f(b)){const g=one(b,t);h=Math.min(X.cap,h+g);wk.at(-1).g+=g;tick()}wk.at(-1).h=Math.min(goal,paid+h)};
    wk.push({t:iso(t),g:0,h:0});tick();add(b=>!o.p[b].ok);
    for(let i=0;i<3650&&dt.length<need.length;i++){t+=DAY;const d=new Date(t),th=d.getUTCDay()===4,first=d.getUTCDate()===1;
      if(th)wk.push({t:iso(t),g:0,h:0});
      if(th||first)add(b=>monthly(b)?first:th)}
    return {dt,wk,goal,end:dt.length===need.length?dt.at(-1)||o.start:'',left:Math.max(0,goal-(o.have||0)),week:sum(bs.filter(b=>!monthly(b)),b=>one(b,S0)),month:sum(bs.filter(monthly),b=>one(b,S0)),one:b=>o.p[b]?one(b,S0):0}}

  // ── 스타포스 ───────────────────────────────────────────────────────────
  // 비용 식은 nexon.js의 sfBase·sfCost와 같은 값이어야 한다(tests/calc.mjs가 맞춰 본다) [2차출처]
  const DIV={10:571,11:314,12:214,13:157,14:107,17:150,18:70,19:45,21:125};
  const sfBase=(lv,s)=>Math.round((1000+(s<10?lv**3*(s+1)/36:lv**3*(s+1)**2.7/(DIV[s]||200)))/100)*100;
  // 성공·파괴 확률(%) [2차출처]. 성공은 스타캐치 상시 적용(공식 업데이트 799)으로 1.05배, 파괴는 실패 가운데 몫
  const UP=[95,90,85,85,80,75,70,65,60,55,50,45,40,35,30,30,30,15,15,15,30,15,15,10,10,10,7,5,3,1],BOOM=[3,3,8,8,10,15,15,20,20,20,20,20,20,20,20];
  // 한 번 강화: p 성공, q 파괴, c 비용. 파괴방지는 15~17성, 할인(MVP·PC방)은 17성 도전까지, 이벤트 파괴 감소는 21성까지
  function step(o,s){
    const p=o.ev100&&[5,10,15].includes(s)?1:Math.min(1,UP[s]*1.05/100),risk=s>=15&&p<1,safe=risk&&o.safe&&s<=17,base=sfBase(o.lv,s);
    const q=risk&&!safe?(1-p)*BOOM[s-15]/100*(o.evd&&s<=21?.7:1):0,low=s<=16;
    return {s,p,q,c:Math.ceil(base*(1-(o.ev30?30:0)/100)*(1-(low?+o.mvp||0:0)/100)*(1-(low&&o.pc?5:0)/100))+(safe?base*2:0)}}
  // 파괴 뒤: 온전 복구는 파괴 직전 성(최고 22), 장비 1~4개(공식 가이드 412). 12성 복구는 장비 1개
  // 온전 복구 메소(억)는 공식 금액이 없다. 메애기 추정값, 15~22성 순서 [2차출처][미확인]. 그래서 o.rep에 적은 값이 있으면 그것을 쓴다
  const REP={250:[8.46,20.4,34.5,78.3,130,229,288,473],200:[4.33,10.5,17.7,40.1,66.5,118,148,242],160:[2.22,5.35,9.04,20.6,34.1,60,75.4,124],150:[1.83,4.41,7.45,16.97,28.07,49.44,62.12,102.08]};
  const repair=(o,s)=>o.rep??(REP[o.lv]?.[Math.min(s,22)-15]||0)*1e8;
  const spare=s=>s<=18?1:s<=20?2:s===21?3:4,back=(o,s)=>o.back==='12'?12:Math.min(s,22);
  // o: {lv,a,b,price,rep(없으면 추정값),back,mvp,pc,safe,ev30,evd,ev100}. 한 칸 올리는 기댓값 E = (비용 + 파괴×(복구 + 되올라오는 칸들))/성공
  function star(o){
    const lo=Math.min(12,o.a),T=[];
    for(let s=lo;s<o.b;s++){
      const x=step(o,s),re=k=>sum(T.slice(Math.max(0,back(o,s)-lo)),y=>y[k]),items=o.back==='12'?1:spare(s),fix=items*(o.price||0)+(o.back==='12'||s<15?0:repair(o,s));
      T.push({...x,all:(x.c+x.q*(fix+re('all')))/x.p,meso:(x.c+x.q*re('meso'))/x.p,boom:x.q*(1+re('boom'))/x.p,tries:(1+x.q*re('tries'))/x.p,keep:x.p/(x.p+x.q)})}
    const U=T.slice(o.a-lo),S=k=>sum(U,x=>x[k]);
    return {rows:U,all:S('all'),meso:S('meso'),boom:S('boom'),tries:S('tries'),keep:U.reduce((t,x)=>t*x.keep,1)}}

  // 운에 따른 메소 분포: 별마다 특성함수 φ = p·z/(1 − r·z − q·z·e^{iω복구}·되올라오는 φ들)을 구해 거꾸로 푼다. z=e^{iω비용}. 기댓값과 같은 확률·비용을 쓴다
  // at(q): 전체의 q만큼이 이 메소 안에 끝난다. pts: 그래프용 [메소, 높이 0~1]
  function luck(o){
    const E=star(o),lo=Math.min(12,o.a),T=[];
    for(let s=lo;s<o.b;s++){const x=step(o,s),b=Math.max(0,back(o,s)-lo),items=o.back==='12'?1:spare(s),fix=items*(o.price||0)+(o.back==='12'||s<15?0:repair(o,s)),re=T.slice(b),R=sum(re,y=>y.m),V=sum(re,y=>y.v),r=1-x.p-x.q,m=(x.c+x.q*(fix+R))/x.p;
      const m2=(x.p*x.c**2+r*(x.c**2+2*x.c*m)+x.q*((x.c+fix+R+m)**2+V-m*m))/x.p;T.push({...x,b,fix,r,m,v:Math.max(0,m2-m*m)})}
    const U=T.slice(o.a-lo),sd=Math.sqrt(sum(U,x=>x.v)),mean=E.all;
    if(!(sd>mean*1e-6))return {at:()=>mean,pts:[],mean,sd:0};
    const L=mean+10*sd,h=sd/250,K=Math.min(8000,Math.ceil(4*L/(2*Math.PI*h))),A=[],B=[];
    for(let k=1;k<=K;k++){const w=2*Math.PI*k/L,f=[];
      for(const x of T){let a=1,b=0;for(let j=x.b;j<f.length;j++){const [c,d]=f[j];[a,b]=[a*c-b*d,a*d+b*c]}
        const zc=Math.cos(w*x.c),zs=Math.sin(w*x.c),gc=Math.cos(w*(x.c+x.fix)),gs=Math.sin(w*(x.c+x.fix)),dr=1-x.r*zc-x.q*(gc*a-gs*b),di=-x.r*zs-x.q*(gc*b+gs*a),n=dr*dr+di*di;
        f.push([x.p*(zc*dr+zs*di)/n,x.p*(zs*dr-zc*di)/n])}
      let a=Math.exp(-w*w*h*h/2),b=0;for(let j=o.a-lo;j<f.length;j++){const [c,d]=f[j];[a,b]=[a*c-b*d,a*d+b*c]}
      A.push(a);B.push(b)}
    const cdf=x=>{let t=x/L;for(let k=1;k<=K;k++){const w=2*Math.PI*k/L;t+=2/L*(A[k-1]*Math.sin(w*x)+B[k-1]*(1-Math.cos(w*x)))/w}return t};
    const at=q=>{let a=0,b=L;for(let i=0;i<32;i++){const m=(a+b)/2;cdf(m)<q?a=m:b=m}return (a+b)/2};
    // 그래프는 잔물결이 안 보이게 조금 더 부드럽게 그린다
    const end=at(.97),g=end/45,pts=range(0,90).map(i=>{const x=end*i/90;let t=1;for(let k=1;k<=K;k++){const w=2*Math.PI*k/L,s=Math.exp(-w*w*g*g/2);if(s<1e-4)break;t+=2*s*(A[k-1]*Math.cos(w*x)+B[k-1]*Math.sin(w*x))}return [x,Math.max(0,t)]}),top=Math.max(...pts.map(p=>p[1]));
    return {at,mean,sd,pts:pts.map(([x,y])=>[x,y/top])}}

  // ── 큐브 ──────────────────────────────────────────────────────────────
  // 등급업 확률·보장 횟수: 공식 확률 안내(black·addi). 카르마 블랙 큐브와 카르마 화이트 에디셔널 큐브는 이름에 카르마가 없는 것과 확률이 같다. 보장 횟수째에 반드시 오른다고 본다(한 번 더인지 [미확인])
  const GRADE=['레어','에픽','유니크','레전드리'];
  const WAY={meso:['메소 재설정',[.150000001275,.035,.014],[10,42,107]],black:['카르마 블랙 큐브',[.150000001275,.035,.014],[10,42,107]],
    ameso:['메소 재설정',[.02381,.009804,.007],[62,152,214]],addi:['카르마 화이트 에디셔널 큐브',[.047619,.019608,.007],[31,76,214]]};
  // 재설정 1회 비용: 공식 업데이트 737(잠재)·746(에디셔널). 줄은 장비 레벨 ~159, 160~199, 200~249, 250~
  const RESET={meso:[[4e6,16e6,34e6,40e6],[425e4,17e6,36125e3,425e5],[45e5,18e6,3825e4,45e6],[5e6,20e6,425e5,50e6]],ameso:[[975e4,273e5,663e5,78e6],[10375e3,2905e4,7055e4,83e6],[11e6,308e5,748e5,88e6],[1225e4,343e5,833e5,98e6]]};
  const band=lv=>[160,200,250].filter(b=>lv>=b).length,reset=(way,lv,g)=>RESET[way][band(lv)][g];
  const tries=(p,N)=>(1-(1-p)**N)/p;
  // o: {way,a,b,used,lv,price}. price는 큐브 1개 값, 메소 재설정이면 lv로 비용을 찾는다
  function cube(o){
    const [,p,N]=WAY[o.way],one=g=>RESET[o.way]?reset(o.way,o.lv,g):o.price||0;
    const rows=[0,1,2].map(g=>{const m=N[g]-(g===o.a?Math.min(N[g]-1,Math.max(0,o.used|0)):0),e=tries(p[g],m);return {g,p:p[g],N:N[g],m,e,c:one(g),all:e*one(g),on:g>=o.a&&g<o.b}});
    const use=rows.filter(x=>x.on);let d=[1];
    for(const x of use){const nx=[];d.forEach((w,i)=>{for(let k=1,live=w;k<=x.m;k++){const h=k===x.m?live:live*x.p;nx[i+k]=(nx[i+k]||0)+h;live-=h}});d=Array.from(nx,v=>v||0)}
    let t=0;const cum=d.map(v=>t+=v),max=sum(use,x=>x.m);
    return {rows,use,tries:sum(use,x=>x.e),all:sum(use,x=>x.all),max,maxAll:sum(use,x=>x.m*x.c),cum,at:q=>q>=1?max:cum.findIndex(v=>v>=q-1e-12)}}

  // ── 경험치 ────────────────────────────────────────────────────────────
  // 200→300 필요 경험치 [2차출처], 상급 EXP 교환권 1,000장이 채우는 %(260부터) [2차출처]
  const REQ=[2207026470,2471869646,2768494003,3100713283,3472798876,3889534741,4356278909,4879032378,5464516263,6120258214,7344309856,8152183940,9048924173,10044305832,11149179473,13379015367,14583126750,15895608157,17326212891,18885572051,22662686461,24249074513,25946509728,27762765408,29706158986,35647390783,38142708137,40812697706,43669586545,46726457603,56071749123,57753901596,59486518643,61271114202,63109247628,75731097153,78003030067,80343120969,82753414598,85236017035,102283220442,105351717055,108512268566,111767636622,115120665720,138144798864,142289142829,146557817113,150954551626,155483188174,186579825808,192177220582,197942537199,203880813314,209997237713,216297154844,222786069489,229469651573,236353741120,243444353353,1731919984062,1749239183902,1766731575741,1784398891498,1802242880412,2342915744535,2366344901980,2390008350999,2413908434508,2438047518853,5412465491853,5466590146771,5521256048238,5576468608720,5632233294807,11377111255510,12514822381061,13766304619167,15142935081083,16657228589191,33647601750165,37012361925181,40713598117699,44784957929468,49263453722414,99512176519276,109463394171203,120409733588323,132450706947155,145695777641870,294305470836577,323736017920234,356109619712257,391720581683482,430892639851830,870403132500696,957443445750765,1053187790325841,1158506569358425,1274357226294267];
  const CP=[22.416,22.514,22.607,22.699,22.827,19.754,19.827,19.898,19.999,20.066,10.165,10.213,10.243,10.273,10.318,5.741,5.285,4.872,4.484,4.133,2.298,2.117,1.948,1.795,1.651,0.919,0.845,0.778,0.716,0.659,0.366,0.337,0.31,0.285,0.262,0.146,0.134,0.124,0.113,0.104];
  const req=l=>REQ[l-200]||0,coupon=l=>l>=260&&l<300?CP[l-260]/1e5*req(l):0;
  // o: {lv,pc,day:하루에 현재 레벨의 몇 %,cp:교환권 장수,e269,e284:성장의 비약 개수}. 비약은 그 레벨 이하면 1레벨 몫, 넘으면 마지막 레벨 몫 [2차출처]
  function exp(o){
    let l=o.lv,e=Math.min(100,Math.max(0,o.pc||0))/100*req(l),got=0;const e0=e,day=(o.day||0)/100*req(l);
    const put=v=>{got+=v;e+=v;while(l<300&&e>=req(l)){e-=req(l);l++}if(l>=300)e=0};
    let c=o.cp||0;const cps=()=>{while(c>0&&coupon(l)){const m=coupon(l),k=Math.min(c,Math.max(1,Math.ceil((req(l)-e)/m)));put(k*m);c-=k}},elx=(k,m)=>{for(let i=0;i<k&&l<300;i++)put(req(Math.min(l,m)))};
    cps();elx(o.e269||0,269);elx(o.e284||0,284);cps();
    let all=0,cp=0;const rows=range(o.lv,299).map(x=>{const need=req(x)-(x===o.lv?e0:0);all+=need;cp+=coupon(x)?need/coupon(x):NaN;const left=Math.max(0,all-got);return {lv:x+1,need,all,cp,days:left?day?Math.ceil(left/day-1e-9):Infinity:0}});
    return {rows,day,got,lv:l,pc:l<300?e/req(l)*100:0}}

  // ── 분배금 ────────────────────────────────────────────────────────────
  // 옥션 5%(MVP·PC방 3%), 직접 교환 5%: 공식 가이드 393·394·425. 100메소 미만은 버리고 파티장이 갖는다 [2차출처]
  const SHARE={a3:3,a5:5,d5:5,no:0},cut=v=>Math.floor(v/100+1e-6)*100;
  // o: {sell:판매가 합,f1:판매 수수료 %(받은 금액이면 0),f2:나눠 줄 때 %,n,r:비율 또는 null}. 줄 금액은 수수료를 뗀 뒤 모두 같은 몫이 되게 정한다
  function split(o){
    const f=o.f2/100,N=Math.round(o.sell*(1-o.f1/100)),r=range(0,o.n-1).map(i=>o.r?Math.max(0,+o.r[i]||0):1),W=r[0]*(1-f)+sum(r.slice(1));
    const give=r.slice(1).map(v=>W?cut(N*v/W):0),get=give.map(v=>Math.round(v*(1-f))),mine=N-sum(give),fair=W?N*r[0]*(1-f)/W:N;
    return {net:N,give,get,mine,err:Math.round(mine-fair)}}

  window.CALC={DAY,iso,ms,LIB,party,monthly,lib,UP,BOOM,sfBase,step,spare,repair,star,luck,GRADE,WAY,reset,tries,cube,REQ,CP,req,coupon,exp,SHARE,split};
})();
