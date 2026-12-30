// 모든 페이지 공용: 메뉴·검색·테마, 최근 본 캐릭터, 캐릭터와 보스 그림, 옵션 창, 공유 링크, 결과 이미지
(function(){
  const KEY='ms-theme';
  let saved=null;try{saved=localStorage.getItem(KEY)}catch(e){}
  const theme=saved==='dark'?'dark':'light'; // 낮 화면이 기본
  document.documentElement.dataset.theme=theme;

  const b64e=o=>{const b=new TextEncoder().encode(JSON.stringify(o));let s='';b.forEach(c=>s+=String.fromCharCode(c));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  const b64d=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');const bin=atob(s);return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0))))};

  // 보스 얼굴: 게임 보스 창 일러스트에서 얼굴만 자른 240x240. 없는 보스는 첫 글자
  const FACE={"자쿰":1,"피에르":4,"반반":5,"블러디퀸":6,"벨룸":7,"반 레온":8,"아카이럼":9,"매그너스":10,"스우":13,"데미안":15,"루시드":19,"파풀라투스":22,"윌":23,"진 힐라":24,"검은 마법사":25,"더스크":26,"듄켈":27,"선택받은 세렌":28,"가디언 엔젤 슬라임":29,"감시자 칼로스":30,"카링":31,"림보":33,"발드릭스":34,"최초의 대적자":35,"찬란한 흉성":37,"유피테르":38,"힐데":101,"메이린":102,"벨로나":103};

  const NICK={"가디언 엔젤 슬라임":"가엔슬","선택받은 세렌":"세렌","감시자 칼로스":"칼로스","최초의 대적자":"대적자","찬란한 흉성":"흉성","검은 마법사":"검마","파풀라투스":"파풀","블러디퀸":"블퀸"};

  // 홈 화면 앱: https 또는 localhost에서만 동작 (파일로 열거나 http 내부 주소면 조용히 건너뜀)
  if('serviceWorker' in navigator&&window.isSecureContext&&location.protocol!=='file:')
    addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 숫자가 이전 값에서 새 값으로 굴러간다. 이전 값은 key별로 기억한다 (다시 그려도 이어짐)
  const last={};
  let toastEl=null,toastT=0;

  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  // 최근 본 캐릭터 8명: [{n:닉네임,c:직업,w:월드,lv:레벨,t:본 시각}]
  const SEEN='seen-v1';

  // 메뉴: [주소, 이름, 그림, 아래 메뉴]. 보스 아래에 세 화면이 있다 (주간 보스와 파티는 boss.html 하나)
  const NAV=[['index.html','홈','<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],['character.html','캐릭터','<circle cx="12" cy="8" r="4.6"/><path d="M3.5 21c.4-4.4 3.8-7 8.5-7s8.1 2.6 8.5 7z"/>'],
    ['boss.html','보스','<path d="M4 2.5c-.6 3.3.5 5.7 2.6 6.9A7.4 7.4 0 0 0 4.5 14.600C4.5 18.9 7.9 22 12 22s7.5-3.1 7.5-7.400c0-2-.8-3.8-2.1-5.2 2.1-1.2 3.2-3.6 2.6-6.9-1.3 2-3 3.2-5.1 3.700a8.3 8.3 0 0 0-5.8 0C7 5.7 5.3 4.5 4 2.500zM8.7 12.200l2.3 1.500a1.6 1.6 0 1 1-2.3-1.500zm6.6 0a1.6 1.6 0 1 1-2.3 1.500z" fill-rule="evenodd"/>',[['boss.html#week','주간 보스'],['boss.html#party','파티'],['challengers.html','챌린저스']]],
    ['calc.html','계산기','<path d="M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1.5 3v4h9V5zm0 7v2.300h2.300V12zm3.4 0v2.300h2.300V12zm3.3 0v2.300h2.300V12zm-6.7 4.400v2.300h2.300v-2.300zm3.4 0v2.300h2.300v-2.300zm3.3 0v2.300h2.300v-2.300z" fill-rule="evenodd"/>'],['calendar.html','가계부','<path d="M5 2h13a2 2 0 0 1 2 2v14H6.500a1 1 0 0 0 0 2H20v2H6.500A3.5 3.5 0 0 1 3 18.500V4a2 2 0 0 1 2-2zm3 4v2h8V6zm0 4v2h6v-2z" fill-rule="evenodd"/>'],
    ['vault.html','비밀금고','<path d="M4 3h16a1.5 1.5 0 0 1 1.5 1.500v13A1.5 1.5 0 0 1 20 19v2h-3v-2H7v2H4v-2a1.5 1.5 0 0 1-1.5-1.500v-13A1.5 1.5 0 0 1 4 3zm8 3.500a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 2.300a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.400z" fill-rule="evenodd"/>']];
  const NX='Data based on NEXON Open API';
  const GLASS='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';

  // 이 브라우저에 받아 둔 캐릭터 정보. 부르면 이름 → {img,lv,cls,world}를 주는 함수가 나온다
  const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},pics=u=>typeof u==='string'&&u.startsWith('https://open.api.nexon.com/')?u:'';
  function looker(){const C=read('char-cache-v1')||{},N=read('nexon-cache-v1')||{},S=MS.seen();
    return n=>{const a=Object.hasOwn(C,n)&&C[n]?.basic?.[1]||{},b=(Array.isArray(N.chars)?N.chars:[]).find(x=>x?.name===n)||{},c=N.pub&&Object.hasOwn(N.pub,n)&&N.pub[n]||{},s=S.find(x=>x.n===n)||{};
      return {img:pics(a.img)||pics(b.img)||pics(c.img),lv:+a.lv||+b.lv||+c.lv||+s.lv||0,cls:a.cls||b.cls||c.cls||s.c||'',world:a.world||b.world||c.world||s.w||''}}}

  // ── 옵션 창 ──
  let tipEl=null,tipOn=null;const phone=matchMedia('(max-width:1000px)');
  function tip(html,at){
    if(!html){if(tipEl)tipEl.hidden=true;tipOn?.removeAttribute('aria-expanded');tipOn=null;return}
    if(!tipEl){tipEl=document.createElement('div');tipEl.className='tip';tipEl.id='ms-tip';document.body.append(tipEl);tipEl.addEventListener('click',e=>{if(e.target.closest('.tip-x')){const b=tipOn;tip();b?.focus({preventScroll:true})}})}
    if(tipOn!==at){tipOn?.removeAttribute('aria-expanded');tipOn=at;at.setAttribute('aria-expanded','true')}
    tipEl.setAttribute('role',phone.matches?'dialog':'tooltip');tipEl.hidden=false;
    tipEl.innerHTML=html+'<button class="tip-x" type="button" aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>';tipEl.scrollTop=0;
    if(phone.matches){tipEl.style.cssText='';return}
    // 오른쪽에 자리가 없으면 왼쪽. 위아래는 화면 안으로 민다
    const r=(at.querySelector('.box')||at).getBoundingClientRect(),w=tipEl.offsetWidth,h=tipEl.offsetHeight,g=8;
    tipEl.style.left=Math.max(g,r.right+g+w<=innerWidth?r.right+g:r.left-g-w)+'px';tipEl.style.top=Math.max(g,Math.min(r.top-40,innerHeight-h-g))+'px'}
  addEventListener('click',e=>{if(tipOn&&!tipEl.contains(e.target)&&!tipOn.contains(e.target))tip()});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&tipOn)tip()});let tw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==tw||innerWidth>1000)tip();tw=innerWidth});

  window.MS={
    esc,looker,tip,get tipOn(){return tipOn},
    // 머리를 그린다. <header class="top"> 바로 뒤에서 부른다. 안에 적어 둔 .when(남은 시간)은 검색칸 왼쪽에 남긴다
    top(){const H=document.querySelector('header.top'),keep=H.innerHTML,file=location.pathname.split('/').pop()||'index.html',is=u=>u.split('#')[0]===file,on=([u,,,s])=>u===file||!!s?.some(x=>is(x[0]));
      const a=(u,t,c,i='')=>`<a href="${u}"${c?' aria-current="page"':''}>${i&&`<svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>`}${t}</a>`,sub=NAV.find(x=>x[3]&&on(x))?.[3];
      document.documentElement.toggleAttribute('data-sub',!!sub);
      const here=y=>is(y[0])&&(!y[0].includes('#')||y[0].endsWith('#party')===(location.hash==='#party'));
      H.innerHTML=`<a class="logo" href="index.html">메샘</a><nav class="nav" aria-label="메뉴">${NAV.map(x=>x[3]?`<div class="nav-g">${a(x[0],x[1],on(x),x[2])}<div class="nav-sub">${x[3].map(y=>a(y[0],y[1],here(y))).join('')}</div></div>`:a(x[0],x[1],on(x),x[2])).join('')}</nav><p class="nx">${NX}</p>
      <div class="tools"><a class="logo m" href="index.html">메샘</a>${keep}<form class="find" id="find" role="search"><div class="fi"><input class="inp" type="search" placeholder="닉네임 검색" aria-label="닉네임 검색" autocomplete="off" maxlength="12"><button aria-label="검색">${GLASS}</button></div><div class="fl" id="fl"></div></form><button class="theme fb" id="fb" type="button" aria-label="닉네임 검색" aria-controls="find" aria-expanded="false">${GLASS}</button><button class="theme" id="theme" type="button"><svg class="sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1.500v3M12 19.500v3M1.5 12h3M19.5 12h3M4.6 4.600l2.1 2.100M17.3 17.300l2.1 2.100M19.4 4.600l-2.1 2.100M6.7 17.300l-2.1 2.1"/></svg><svg class="moon" viewBox="0 0 24 24"><path d="M20.5 14.300A9 9 0 0 1 9.7 3.500a9 9 0 1 0 10.8 10.800z"/></svg></button></div>${sub?`<nav class="sub" aria-label="보스 메뉴">${sub.map(y=>a(y[0],y[1],here(y))).join('')}</nav>`:''}`},
    // 검색칸 아래 '내 캐릭터' 이름들. 결산을 읽는 화면(홈, 캐릭터)이 넣는다
    mine:null,drawSeen:()=>drawSeen(),
    // 검색으로 고른 캐릭터를 그 자리에서 여는 화면(캐릭터)이 넣는다. 없으면 character.html로 간다
    go:null,
    seen(){try{const a=JSON.parse(localStorage.getItem(SEEN)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.n==='string'&&x.n).slice(0,8):[]}catch(e){return []}},
    see({n,c,w,lv}){if(!n)return;const a=[{n,c:c||'',w:w||'',lv:lv||0,t:Date.now()},...MS.seen().filter(x=>x.n!==n)].slice(0,8);
      try{localStorage.setItem(SEEN,JSON.stringify(a))}catch(e){}drawSeen()},
    count(el,to,fmt,key){
      if(!el)return;const k=key||el.id;const from=k in last?last[k]:to;last[k]=to;
      const set=v=>{el.textContent=fmt(v)};
      if(el._raf)cancelAnimationFrame(el._raf);
      if(still()||from===to){set(to);return}
      const t0=performance.now();set(from);
      const step=t=>{const p=Math.min(1,(t-t0)/550);set(from+(to-from)*(1-Math.pow(1-p,3)));if(p<1)el._raf=requestAnimationFrame(step);else set(to)};
      el._raf=requestAnimationFrame(step);
      // 탭이 뒤에 있어 화면 갱신이 멈춰도 마지막 값은 맞게 둔다
      clearTimeout(el._end);el._end=setTimeout(()=>{cancelAnimationFrame(el._raf);set(to)},700);
    },
    // 화면 아래에서 잠깐 올라왔다 사라지는 알림
    toast(text,warn){
      if(!toastEl){toastEl=document.createElement('div');toastEl.className='toast';toastEl.setAttribute('role','status')}
      // 팝업이 열려 있으면 그 안에 넣어야 가려지지 않는다
      const box=document.querySelector('dialog[open]')||document.body;if(toastEl.parentNode!==box)box.appendChild(toastEl);
      toastEl.textContent=text;toastEl.classList.toggle('warn',!!warn);
      toastEl.classList.remove('show');void toastEl.offsetWidth;toastEl.classList.add('show');
      clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('show'),2200);
    },
    // 공유 주소를 QR로: 휴대폰 카메라로 찍어 같은 화면을 연다
    qr(url){
      if(location.protocol==='file:'){MS.toast('파일로 열면 QR 불가',true);return}
      let d=document.getElementById('ms-qr');
      if(!d){d=document.createElement('dialog');d.id='ms-qr';d.className='qrbox';d.setAttribute('aria-label','QR 코드');
        d.innerHTML='<div class="qrimg"></div><p>휴대폰 카메라</p><button type="button">닫기</button>';document.body.appendChild(d);
        d.querySelector('button').addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d)d.close()})}
      try{d.querySelector('.qrimg').innerHTML=QR.svg(url,280)}catch(e){MS.toast('링크가 너무 김',true);return}
      d.showModal();
    },
    // 새로 찍힌 도장만 크게 떨어지며 찍힌다
    stampIn(els){els.forEach(e=>{e.classList.remove('stamp-in');void e.offsetWidth;e.classList.add('stamp-in')})},
    face(b){return FACE[b]?`<img class="face" src="img/boss${FACE[b]}.webp" alt="" width="26" height="26">`:`<span class="face" aria-hidden="true">${b[0]}</span>`},
    themeButton(btn){
      if(!btn||btn._th)return;btn._th=true; // 페이지와 공용 코드가 둘 다 불러도 한 번만 건다
      const sync=()=>{const d=document.documentElement.dataset.theme==='dark';btn.setAttribute('aria-pressed',d);btn.setAttribute('aria-label',d?'밝은 화면으로':'어두운 화면으로');
        document.querySelector('meta[name=theme-color]')?.setAttribute('content',d?'#120d33':'#0b5fc2')};
      sync();
      btn.addEventListener('click',()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem(KEY,t)}catch(e){}sync()});
    },
    // 주소 뒤 #s= 에 담긴 공유 데이터
    shared(){const m=location.hash.match(/^#s=([A-Za-z0-9_-]+)$/);if(!m)return null;try{return b64d(m[1])}catch(e){return null}},
    link(o){return location.href.split('#')[0]+'#s='+b64e(o)},
    async copy(text){try{await navigator.clipboard.writeText(text);return true}catch(e){return false}},
    async saveImage(canvas,name){
      const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
      const file=new File([blob],name,{type:'image/png'});
      if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});return 'shared'}catch(e){}}
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),3000);return 'saved';
    },
    // 결과 이미지용 캔버스 (1080 폭, 2배 해상도 아님: 메신저 미리보기에 맞춤)
    canvas(h){const c=document.createElement('canvas');c.width=1080;c.height=h;const x=c.getContext('2d');
      x.fillStyle='#1c1547';x.fillRect(0,0,1080,h);x.textBaseline='alphabetic';return [c,x]},
    // 공유받은 화면 막대
    sharedBar(el,{onKeep,onClose}){el.hidden=false;
      el.querySelector('[data-a=keep]').addEventListener('click',()=>{el.hidden=true;history.replaceState(null,'',location.pathname);onKeep()});
      el.querySelector('[data-a=close]').addEventListener('click',()=>{location.replace(location.pathname)});}
  };

  const MAN='<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="15" r="11"/><path d="M4 44c0-11 7-17 18-17s18 6 18 17z"/></svg>';
  // 받지 못한 캐릭터 그림은 사람 모양으로 바꾼다. 넥슨이 가끔 주는 빈 그림(256x256)은 한 번 더 받아 본다
  const LOOK='.look img,.spr img',blank=i=>{if(i.src.includes('?v=1'))i.outerHTML=MAN;else i.src+='?v=1'};
  document.addEventListener('error',e=>{if(e.target.matches?.(LOOK))e.target.outerHTML=MAN},true);
  document.addEventListener('load',e=>{const i=e.target;if(i.tagName!=='IMG'||!i.src.startsWith('https://open.api.nexon.com/'))return;
    if(i.matches(LOOK)&&i.naturalWidth===256&&i.naturalHeight===256)blank(i);else smooth(i)},true);
  // 넥슨 도트 그림을 xBR로 4배 키워 계단을 없앤다 (캐릭터, 장비와 스킬 아이콘). 한 번 만든 것은 주소별로 기억한다. 못 만들면 원본 그대로 둔다
  const FINE=new Map();
  async function fine(u){
    const i=new Image();i.crossOrigin='anonymous';i.referrerPolicy='no-referrer';i.src=u;await i.decode();const {xbr4x}=await import('./xbr.js');
    const W=i.naturalWidth,H=i.naturalHeight;if(!W||W>400||H>400||W===256&&H===256)throw 0;
    const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});c.width=W;c.height=H;x.drawImage(i,0,0);
    // 빈 가장자리는 빼고 그림이 있는 곳만 키운다
    const p=new Uint32Array(x.getImageData(0,0,W,H).data.buffer);let l=W,t=H,r=-1,b=-1;for(let y=0;y<H;y++)for(let k=0;k<W;k++)if(p[y*W+k]>>>24){l=Math.min(l,k);r=Math.max(r,k);t=Math.min(t,y);b=Math.max(b,y)}
    if(r<0)throw 0;l=Math.max(0,l-2);t=Math.max(0,t-2);const w=Math.min(W,r+3)-l,h=Math.min(H,b+3)-t;
    // 반투명한 빛무리는 부드럽게 늘려 아래에 깔고, 또렷한 몸통만 xBR로 키워 위에 얹는다
    const s=x.getImageData(l,t,w,h),q=new Uint32Array(s.data.buffer),core=q.map(v=>v>>>24>200?v:0),glow=new Uint8ClampedArray(s.data);let soft=0;
    for(let k=0;k<q.length;k++){if(!core[k]){soft+=q[k]>>>24>0;continue}let n=0,a=[0,0,0,0];for(let dy=-2;dy<3;dy++)for(let dx=-2;dx<3;dx++){const X=k%w+dx,Y=(k/w|0)+dy;if(X<0||Y<0||X>=w||Y>=h||core[Y*w+X])continue;const m=(Y*w+X)*4;n++;for(let z=0;z<4;z++)a[z]+=s.data[m+z]*(z<3?s.data[m+3]:1)}
      for(let z=0;z<3;z++)glow[k*4+z]=a[3]?a[z]/a[3]:0;glow[k*4+3]=n?a[3]/n:0}
    const o=xbr4x(core,w,h),top=document.createElement('canvas');top.width=w*4;top.height=h*4;top.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(o.buffer),w*4,h*4),0,0);
    const g=document.createElement('canvas');g.width=w;g.height=h;g.getContext('2d').putImageData(new ImageData(glow,w,h),0,0);
    c.width=W*4;c.height=H*4;const d=c.getContext('2d');if(soft){d.imageSmoothingQuality='high';d.drawImage(g,l*4,t*4,w*4,h*4)}d.drawImage(top,l*4,t*4);
    return {u:URL.createObjectURL(await new Promise(k=>c.toBlob(k,'image/png'))),w:W}}
  function smooth(i){const u=i.src;if(!FINE.has(u))FINE.set(u,{p:fine(u).then(o=>FINE.set(u,o)&&o).catch(()=>{FINE.set(u,{no:1})})});
    const g=o=>{if(!o?.u||i.src!==u)return;if(!i.matches(LOOK)&&!i.style.width&&!i.getAttribute('width'))i.width=o.w;i.dataset.px=u;i.src=o.u},f=FINE.get(u);f.p?f.p.then(g):g(f)}
  const lk=u=>{const f=FINE.get(u);return `<img src="${esc(f?.u||u)}"${f?.u?` data-px="${esc(u)}"`:''} alt="" referrerpolicy="no-referrer" draggable="false">`};
  // 큰 보스 그림에서 얼굴이 보이는 자리
  const AT={31:'46% 34%',35:'40% 30%',30:'50% 50%',25:'50% 24%',28:'50% 40%',24:'50% 24%',27:'50% 48%',23:'78% 52%',29:'50% 52%',26:'42% 50%',19:'50% 38%',13:'55% 34%',15:'50% 40%',34:'50% 46%',33:'46% 54%',38:'46% 26%',103:'50% 30%',37:'48% 32%',22:'52% 50%',7:'34% 48%',10:'56% 34%',4:'50% 50%',5:'42% 34%',6:'52% 34%',1:'76% 40%'};
  const CK='<span class="ck"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.6 4.600L19 7.5"/></svg></span>';

  window.UI={
    // 캐릭터 그림(없으면 사람 모양)
    look:u=>`<span class="look" aria-hidden="true">${u?lk(u):MAN}</span>`,
    // 서 있는 캐릭터: 발끝이 칸 바닥에 닿는다
    spr:u=>`<span class="spr" aria-hidden="true">${u?lk(u):MAN}</span>`,
    CK,
    // 큰 보스 그림. 없는 보스는 첫 글자
    art:b=>FACE[b]?`<img src="img/card/${FACE[b]}.webp" alt="" draggable="false" style="object-position:${AT[FACE[b]]||'50% 35%'}">`:`<span aria-hidden="true">${esc(b[0])}</span>`,
    // 보스 카드(.k) 안: b 보스, d 난이도, v 금액 글자, m 월간
    kin:({b,d,v,m})=>`<span><span class="art">${UI.art(b)}<span class="dfl">${esc(d)}</span>${m?'<span class="mo">월간</span>':''}${CK}</span><span class="tx"><b>${esc(UI.nick(b))}</b><i>${v}</i></span></span>`,
    // 보스 얼굴 하나. at: 단추 속성(있으면 누르는 단추), t: 마우스를 올리면 나오는 글
    bf:({b,ok,t=b,at='',d=''})=>`<${at?'button type="button" '+at+` aria-pressed="${!!ok}"`:'span'} class="bf${ok?' ok':''}"${d?` data-on="${esc(d)}"`:''} title="${esc(t)}" aria-label="${esc(b)}">${FACE[b]?`<img src="img/boss${FACE[b]}.webp" alt="">`:`<span>${esc(b[0])}</span>`}</${at?'button':'span'}>`,
    // 캐릭터 한 줄: 닉네임, 직업, 월드, 레벨, 단추 속성(HTML), 둘째 줄(HTML, 없으면 월드 · 직업)
    who:(n,c,w,lv,at='',x='')=>`<button class="pickrow who" type="button" ${at}><span class="av">${esc(String(c||n)[0])}</span><b>${esc(n)}</b><span class="amt">${+lv?'Lv.'+ +lv:''}</span><span class="n">${x||[w,c].filter(Boolean).map(esc).join(' · ')}</span></button>`,
    face:b=>MS.face(b),
    // 보스 칸(.bc)에 채우는 그림과 줄인 이름. 없는 보스는 첫 글자
    pic:b=>FACE[b]?`<img src="img/boss${FACE[b]}.webp" alt="">`:`<span aria-hidden="true">${esc(b[0])}</span>`,
    nick:b=>NICK[b]||b,
    gems:a=>a.map(c=>`<i class="cr ${c}"></i>`).join(''),
    n:v=>v.toLocaleString('ko-KR'),
    press(btn){btn.parentNode.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',b===btn))}
  };

  // 상단 막대. 아직 새 틀이 아닌 페이지에는 검색칸이 없으니 있는 것만 건다
  const $=id=>document.getElementById(id);
  function drawSeen(){const L=$('fl');if(!L)return;const a=MS.seen();if(!a.length&&!MS.mine){L.hidden=true;L.innerHTML='';return}
    const at=looker(),M=MS.mine?MS.mine():[],row=n=>{const x=at(n);return UI.who(n,x.cls,x.world,x.lv,`data-n="${esc(n)}"`).replace(/<span class="av">.*?<\/span>/,()=>`<span class="av" style="--k:1;--y:148px">${UI.look(x.img)}</span>`)},S=a.map(x=>x.n).filter(n=>!M.includes(n));
    L.hidden=!M.length&&!S.length;L.innerHTML=(M.length?'<h2>내 캐릭터</h2>'+M.map(row).join(''):'')+(S.length?(M.length?'<h2>최근 본 캐릭터</h2>':'')+S.map(row).join(''):'')}
  function init(){
    MS.themeButton($('theme'));
    if(document.querySelector('header.top')){const p=document.createElement('p');p.className='nx m';p.textContent=NX;document.body.append(p)}
    const F=$('find'),B=$('fb');if(!F)return;
    const go=n=>{if(MS.go){open(false);inp.blur();document.activeElement?.blur?.();MS.go(n)}else location.href='character.html?n='+encodeURIComponent(n)},inp=F.querySelector('input');
    const open=o=>{F.classList.toggle('open',o);B?.setAttribute('aria-expanded',o)};
    drawSeen();
    F.addEventListener('submit',e=>{e.preventDefault();const n=inp.value.trim();n?go(n):inp.focus()});
    F.addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(b)go(b.dataset.n)});
    B?.addEventListener('click',()=>{const o=!F.classList.contains('open');open(o);if(o)inp.focus()});
    addEventListener('keydown',e=>{if(e.key==='Escape'&&F.contains(document.activeElement)){document.activeElement.blur();if(F.classList.contains('open')){open(false);B?.focus()}}});
    addEventListener('click',e=>{if(!F.contains(e.target)&&!B?.contains(e.target))open(false)});
    // 다른 탭에서 본 캐릭터도 보이게
    addEventListener('storage',e=>{if(e.key===SEEN)drawSeen()});
  }
  document.readyState==='loading'?addEventListener('DOMContentLoaded',init):init();
})();

// ── 아이템 그림 (img/item/, 게임 아이콘을 매끈하게 키운 것. 출처는 HANDOFF.md). UI.dot('meso') → <img class="dot">, UI.item('블랙 큐브') → 이름에 맞는 그림 번호
(function(){
  // 이름 → 그림. 위에서부터 처음 맞는 것. 앞은 항목과 큐브, 뒤는 보스 드랍
  const NAME=[
    [/주간 ?보스|결정석|보스 ?돌이/,'crystal'],[/1단계 ?소울/,'s-ether1'],[/2단계 ?소울/,'s-ether2'],[/3단계 ?소울/,'s-ether3'],[/4단계 ?소울/,'s-ether4'],[/소울 ?에테르/,'s-ether1'],[/소울/,'soul'],[/에디.*재설정/,'r-add'],[/잠재.*재설정/,'r-pot'],[/에르다.*조각|솔 ?조각|^조각/,'frag'],[/에르다/,'erda'],
    [/메멘토 ?브론즈/,'c-mbro'],[/메멘토 ?실버/,'c-msil'],[/메멘토 ?골드/,'c-mgold'],[/브론즈 ?(에디|큐브)/,'c-kbro'],[/실버 ?큐브/,'c-ksil'],[/골드 ?큐브/,'c-gold'],[/카르마 ?블|^블큐|^큐브$/,'v-black'],[/카르마 ?화|^화에큐/,'v-addi'],[/수상한 ?에디/,'c-sadd'],[/수상한/,'c-sus'],[/장인/,'c-jang'],[/명장/,'c-myung'],[/(화이트|화) ?에디|화에큐/,'c-wadd'],[/에디/,'c-add'],[/레드 ?큐브|레큐/,'c-red'],[/블랙 ?큐브|블큐|큐브/,'c-black'],[/잠재/,'r-pot'],
    [/익셉.*얼|얼.*익셉/,'h-face'],[/익셉.*눈|눈.*익셉/,'h-eye'],[/익셉.*훈|훈.*익셉/,'h-medal'],[/익셉.*귀|귀.*익셉/,'h-ear'],[/익셉.*포켓|포켓.*익셉/,'h-pocket'],[/익셉.*펜|펜.*익셉/,'h-pend'],[/익셉/,'h-belt'],
    [/고대의 ?에테/,'e-first'],[/흉수의 ?에테/,'e-kaling'],[/광기의 ?에테/,'e-bellona'],[/환상의 ?에테/,'e-star'],[/욕망의 ?에테/,'e-limbo'],[/맹세의 ?에테/,'e-baldrix'],[/갈망의 ?에테/,'e-jupiter'],[/에테르?넬.*상자/,'e-kalos'],
    [/앱솔.*무기.*상자/,'x-absw'],[/앱솔.*상자/,'x-absa'],[/아케인.*무기.*상자/,'x-arcw'],[/아케인.*상자/,'x-arca'],[/칠흑.*상자/,'d-chaos'],
    [/원죄/,'d-pride'],[/황홀한 ?악몽|황악/,'d-dream'],[/핏빛/,'d-blood'],[/생명.*연마/,'d-life'],[/연마석/,'d-faith'],[/생명.*(반지|상자)|생반/,'d-rbox5'],
    [/녹옥/,'d-rbox1'],[/홍옥/,'d-rbox2'],[/흑옥/,'d-rbox3'],[/백옥/,'d-rbox4'],
    [/루즈|루컨마/,'d-lose'],[/안대|마깃안/,'d-eye'],[/블랙 ?하트|블하/,'d-heart'],[/몽환|몽벨/,'d-belt'],[/고통|고근/,'d-pain'],[/창세|창뱃/,'d-badge'],[/커맨더|커포링|커포이/,'d-comm'],
    [/적의 ?마도서|적마도/,'d-red'],[/청의 ?마도서|청마도/,'d-blue'],[/녹의 ?마도서|녹마도/,'d-green'],[/황의 ?마도서|황마도/,'d-yellow'],[/마도서/,'d-bbox'],[/거대한 ?공포|거공/,'d-fear'],[/미트라/,'d-mitra'],[/트와일|트마/,'d-twil'],[/에스텔라/,'d-est'],[/데이브레이크|데브펜|데브/,'d-day'],
    [/가디언 ?엔젤|가엔링|여명/,'d-angel'],[/속삭임/,'d-whis'],[/맹세/,'d-oath'],[/불멸의 ?유산/,'d-leg'],[/언더 ?컨트롤|컴언컨/,'d-total'],[/리스트레인트|리레|웨폰퍼프|웨펖|컨티뉴어스|컨티/,'d-ring'],
    [/스타|강화/,'star'],[/불꽃|환불|추옵/,'flame'],[/주문서|주문의 ?흔적|주흔|^흔적/,'trace'],[/사냥|재획/,'hunt'],[/경험치|레벨|비약|EXP/i,'exp'],[/분배|파티|정산/,'bag'],[/드랍|상자/,'box'],[/템|장비|무기|경매|옥션/,'gear']];
  UI.item=(t,or='box')=>NAME.find(([k])=>k.test(t||''))?.[1]||or;
  UI.dot=n=>`<img class="dot" src="img/item/${n}.webp" alt="" decoding="async">`;
})();
