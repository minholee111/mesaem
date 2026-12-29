// 드랍 기록. 가계부(드랍 탭)와 계산기("가계부에 기록")가 같이 쓴다. 화면은 만들지 않는다
// 'drop-v1' = {list:[{id,date,item,b,diff,party,seller:'나'|이름,n:인원(나 포함),price:만|null(보유),sellFee:%,shareFee:%,mine:내 몫(만),with:[나를 뺀 파티원],paid:[정산이 끝난 이름],sold?:판매일,char?:캐릭터}]}
// paid: 내가 팔았으면 돈을 보낸 파티원 이름, 남이 팔았으면 내가 받았을 때 '나'
// 판매일(sold)이 없으면 date를 판매일로 본다. 가계부와 합계는 day(판매일, 보유면 드랍일)로 센다
(function(){
  const KEY='drop-v1',ME='나',MAXV=99999*1e4,MAXN=6,MAXL=3000;
  const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{},arr=a=>Array.isArray(a)?a:[],str=(v,n=20)=>typeof v==='string'?v.trim().slice(0,n):'';
  const okDay=k=>typeof k==='string'&&/^\d{4}-\d\d-\d\d$/.test(k)&&!isNaN(Date.parse(k))&&new Date(Date.parse(k)).toISOString().slice(0,10)===k;
  const today=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10),uid=()=>'d'+Math.random().toString(36).slice(2,10);
  const names=a=>[...new Set(arr(a).map(x=>str(x)).filter(x=>x&&x!==ME))],fee=(v,d)=>typeof v==='number'&&v>=0&&v<=50?v:d;
  // 균등 분배. 100메소 미만은 버리고 판매자가 갖는다 [2차출처]. 식은 calc.js의 CALC.split과 같다. 금액은 만 단위
  function split({price,sellFee=5,shareFee=5,n=1,seller=ME}){
    const f=shareFee/100,N=Math.round(price*1e4*(1-sellFee/100)),give=n>1?Math.floor(N/(n-f)/100+1e-6)*100:0,man=v=>Math.round(v/1e4);
    return {net:man(N),give:man(give),mine:man(seller===ME?N-(n-1)*give:give*(1-f))}}
  function one(x){x=obj(x);
    const seller=str(x.seller)||ME;let w=names(x.with).slice(0,MAXN-1);if(seller!==ME&&!w.includes(seller))w=[seller,...w].slice(0,MAXN-1);
    const n=Math.min(MAXN,Math.max(w.length+1,Number.isInteger(x.n)?x.n:1));
    const r={id:str(x.id)||uid(),date:okDay(x.date)?x.date:today(),item:str(x.item,40)||'드랍',b:str(x.b),diff:str(x.diff,10),party:str(x.party,40),seller,n,
      price:Number.isFinite(x.price)&&x.price>0&&x.price<=MAXV?Math.round(x.price):null,sellFee:fee(x.sellFee,5),shareFee:fee(x.shareFee,5),mine:0,with:w,paid:[]};
    if(r.price!==null){const s=split(r);r.mine=Number.isFinite(x.mine)&&x.mine>=0&&x.mine<=r.price?Math.round(x.mine):s.mine}
    const can=targets(r);r.paid=[...new Set(arr(x.paid).map(p=>str(p)))].filter(p=>can.includes(p));
    if(okDay(x.sold)&&r.price!==null)r.sold=x.sold;if(str(x.char))r.char=str(x.char);
    return r}
  // 나를 뺀 파티원. 이름을 안 적은 자리는 '파티원 2'처럼 채운다
  function people(o){const a=[...o.with];for(let i=1;a.length<o.n-1;i++){const t='파티원 '+i;if(!a.includes(t))a.push(t)}return a}
  // 정산할 상대: 내가 팔았으면 파티원 모두, 남이 팔았으면 나
  function targets(o){return o.seller===ME?people(o):[ME]}
  const clean=o=>{const s=new Set();return arr(obj(o).list).filter(x=>x&&typeof x==='object').map(one).filter(x=>!s.has(x.id)&&s.add(x.id)).slice(0,MAXL)};
  let raw,memo=[];
  function read(){let t=null;try{t=localStorage.getItem(KEY)}catch(e){}if(t!==raw||raw===undefined){raw=t;let o=null;try{o=JSON.parse(t||'null')}catch(e){}memo=clean(o)}return memo}
  function write(list){try{localStorage.setItem(KEY,JSON.stringify({list}));return true}catch(e){window.MS?.toast('저장 실패',true);return false}}
  const day=o=>o.price===null?o.date:o.sold||o.date;
  // 남은 정산(만). 줄 돈은 (수수료 뗀 판매금 − 내 몫)을 파티원 수로 나눠 아직 안 보낸 사람만큼
  function state(o){if(o.price===null)return {recv:0,pay:0,left:0,done:false};
    const left=targets(o).filter(p=>!o.paid.includes(p)).length;
    if(o.seller!==ME)return {recv:left?o.mine:0,pay:0,left,done:!left};
    return {recv:0,pay:left?Math.max(0,Math.round((o.price*(1-o.sellFee/100)-o.mine)/(o.n-1)*left)):0,left,done:!left}}

  window.DROPS={KEY,ME,split,people,targets,state,day,
    list:()=>read().map(o=>({...o,with:[...o.with],paid:[...o.paid]})),
    // 새 기록의 id를 돌려준다. 저장 못 하면 null
    add(o){const x=one({...o,id:uid()}),l=read();if(l.length>=MAXL)return null;return write([...l,x])?x.id:null},
    // 준 값만 바꾼다. 금액·수수료·인원·판매자를 바꾸면서 mine을 안 주면 균등으로 다시 센다
    update(id,o){const l=read(),i=l.findIndex(x=>x.id===id);if(i<0)return false;const n={...l[i],...o,id};
      if(!('mine' in o)&&['price','sellFee','shareFee','n','seller','with'].some(k=>k in o))delete n.mine;return write(l.with(i,one(n)))},
    remove(id){const l=read(),n=l.filter(x=>x.id!==id);return n.length<l.length&&write(n)},
    // 백업에서 되살리기. o는 저장 모양 그대로
    replace:o=>write(clean(o)),
    // day가 from~to인 기록(둘 다 포함, 생략하면 끝까지): 내 수익, 받을 돈, 줄 돈, 기록 수, 정산이 끝난 수
    sum(from='',to='9999'){return read().reduce((t,o)=>{const d=day(o);if(d<from||d>to)return t;const s=state(o);t.mine+=o.mine;t.recv+=s.recv;t.pay+=s.pay;t.n++;if(s.done)t.done++;return t},{mine:0,recv:0,pay:0,n:0,done:0})}};
})();
