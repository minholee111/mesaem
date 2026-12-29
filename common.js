// 모든 페이지 공용: 머리(메뉴·검색·테마), 최근 본 캐릭터, 캐릭터 그림, 옵션 창, 공유 링크, 결과 이미지
(function(){
  const KEY='ms-theme';
  let saved=null;try{saved=localStorage.getItem(KEY)}catch(e){}
  const theme=saved==='light'?'light':'dark'; // 어두운 화면이 기본
  document.documentElement.dataset.theme=theme;

  const b64e=o=>{const b=new TextEncoder().encode(JSON.stringify(o));let s='';b.forEach(c=>s+=String.fromCharCode(c));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  const b64d=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');const bin=atob(s);return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0))))};

  // 보스 얼굴: 게임 보스 목록 아이콘. 없는 보스는 첫 글자
  const FACE={"자쿰":1,"피에르":4,"반반":5,"블러디퀸":6,"벨룸":7,"매그너스":10,"스우":13,"데미안":15,"루시드":19,"파풀라투스":22,"윌":23,"진 힐라":24,"검은 마법사":25,"더스크":26,"듄켈":27,"선택받은 세렌":28,"가디언 엔젤 슬라임":29,"감시자 칼로스":30,"카링":31,"림보":33,"발드릭스":34,"최초의 대적자":35,"찬란한 흉성":37,"유피테르":38};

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
  const NAV=[['index.html','홈','<path d="M3 11l9-8 9 8M5.5 9.5V20h13V9.5M10 20v-6h4v6"/>'],['character.html','캐릭터','<circle cx="12" cy="8" r="4.5"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>'],
    ['boss.html','보스','<path d="M4 3c0 4 1.5 5.5 3.5 6.5C5.5 11 5 13 5 14.5 5 18.5 8 21 12 21s7-2.5 7-6.5c0-1.5-.5-3.5-2.5-5C18.5 8.5 20 7 20 3M9 14.5h.01M15 14.5h.01M10 18h4M7.5 9.5a9 9 0 0 1 9 0"/>',[['boss.html#week','주간 보스'],['boss.html#party','파티'],['challengers.html','챌린저스']]],
    ['calc.html','계산기','<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7h7v3h-7zM8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01"/>'],['calendar.html','가계부','<path d="M4 6h16v14H4zM4 10.5h16M8 3v5M16 3v5M8 14.5h3M14 14.5h2"/>'],
    ['vault.html','비밀금고','<rect x="3" y="4" width="18" height="15" rx="2"/><circle cx="12" cy="11.5" r="3.5"/><path d="M12 8v-1M12 16v-1M6 19v2M18 19v2M17.5 9v5"/>']];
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
      H.innerHTML=`<div class="top-in"><a class="logo" href="index.html">메샘</a><nav class="nav" aria-label="메뉴">${NAV.map(x=>x[3]?`<div class="nav-g">${a(x[0],x[1],on(x),x[2])}<div class="nav-sub">${x[3].map(y=>a(y[0],y[1],false)).join('')}</div></div>`:a(x[0],x[1],on(x),x[2])).join('')}</nav>${sub?`<nav class="sub" aria-label="보스 메뉴">${sub.map(y=>a(y[0],y[1],is(y[0])&&(!y[0].includes('#')||y[0].endsWith('#party')===(location.hash==='#party')))).join('')}</nav>`:''}${keep}<form class="find" id="find" role="search"><label class="fi"><input class="inp" type="search" placeholder="닉네임 검색" aria-label="닉네임 검색" autocomplete="off" maxlength="12"></label><div class="fl" id="fl"></div></form><button class="theme fb" id="fb" type="button" aria-label="닉네임 검색" aria-controls="find" aria-expanded="false">${GLASS}</button><button class="theme" id="theme" type="button"><svg class="sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></button></div>`},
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
    face(b){return FACE[b]?`<img class="face" src="img/boss${FACE[b]}.png" alt="" width="26" height="26">`:`<span class="face" aria-hidden="true">${b[0]}</span>`},
    themeButton(btn){
      if(!btn||btn._th)return;btn._th=true; // 페이지와 공용 코드가 둘 다 불러도 한 번만 건다
      const sync=()=>{const d=document.documentElement.dataset.theme==='dark';btn.setAttribute('aria-pressed',d);btn.setAttribute('aria-label',d?'밝은 화면으로':'어두운 화면으로');
        document.querySelector('meta[name=theme-color]')?.setAttribute('content',d?'#0e1013':'#ffffff')};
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
      x.fillStyle='#17191d';x.fillRect(0,0,1080,h);x.textBaseline='alphabetic';return [c,x]},
    // 공유받은 화면 막대
    sharedBar(el,{onKeep,onClose}){el.hidden=false;
      el.querySelector('[data-a=keep]').addEventListener('click',()=>{el.hidden=true;history.replaceState(null,'',location.pathname);onKeep()});
      el.querySelector('[data-a=close]').addEventListener('click',()=>{location.replace(location.pathname)});}
  };

  const MAN='<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="15" r="11"/><path d="M4 44c0-11 7-17 18-17s18 6 18 17z"/></svg>';
  // 받지 못한 캐릭터 그림은 사람 모양으로 바꾼다. 넥슨이 가끔 주는 빈 그림(256x256)은 한 번 더 받아 본다
  const blank=i=>{if(i.src.includes('?v=1'))i.outerHTML=MAN;else i.src+='?v=1'};
  document.addEventListener('error',e=>{if(e.target.matches?.('.look img'))e.target.outerHTML=MAN},true);
  document.addEventListener('load',e=>{const i=e.target;if(i.matches?.('.look img')&&i.naturalWidth===256&&i.naturalHeight===256)blank(i)},true);

  window.UI={
    // 캐릭터 그림(없으면 사람 모양)
    look:u=>`<span class="look" aria-hidden="true">${u?`<img src="${esc(u)}" alt="" referrerpolicy="no-referrer">`:MAN}</span>`,
    // 보스 얼굴 하나. at: 단추 속성(있으면 누르는 단추), t: 마우스를 올리면 나오는 글
    bf:({b,ok,t=b,at=''})=>`<${at?'button type="button" '+at+` aria-pressed="${!!ok}"`:'span'} class="bf${ok?' ok':''}" title="${esc(t)}" aria-label="${esc(b)}">${FACE[b]?`<img src="img/boss${FACE[b]}.png" alt="">`:`<span>${esc(b[0])}</span>`}</${at?'button':'span'}>`,
    // 캐릭터 한 줄: 닉네임, 직업, 월드, 레벨, 단추 속성(HTML), 둘째 줄(HTML, 없으면 월드 · 직업)
    who:(n,c,w,lv,at='',x='')=>`<button class="pickrow who" type="button" ${at}><span class="av">${esc(String(c||n)[0])}</span><b>${esc(n)}</b><span class="amt">${+lv?'Lv.'+ +lv:''}</span><span class="n">${x||[w,c].filter(Boolean).map(esc).join(' · ')}</span></button>`,
    face:b=>MS.face(b),
    // 보스 칸(.bc)에 채우는 그림과 줄인 이름. 없는 보스는 첫 글자
    pic:b=>FACE[b]?`<img src="img/boss${FACE[b]}.png" alt="">`:`<span aria-hidden="true">${esc(b[0])}</span>`,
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

// ── 도트 그림 (직접 그린 16x16). 계산기 단추, 가계부 항목, 비밀금고에 쓴다. UI.dot('meso') → <svg class="dot">. 두 글자씩 [개수(36진수), 색]
(function(){
  const C={k:'#1b1522',w:'#ffffff',y:'#ffd23f',o:'#f0962a',d:'#a85510',g:'#8fe04a',G:'#3f8f2a',b:'#6cc4ff',B:'#2a62b8',p:'#c99bff',P:'#7a3fd0',r:'#ff7a66',R:'#b02a35',s:'#dfe5ee',S:'#8d97a8',n:'#6b4326',N:'#a96f3c',v:'#4b2f78'};
  const D={meso:'5.6k8.2k6y2k5.1k2y3w3y2o1k3.1k1y2w7y2o1k2.1k1y1w3y2o4y1o1k1.1k1y1w3y1o2d1o3y2o2k1y1w2y1o4d1o2y2o2k3y1o2d2y2d1o1y1o1d2k3y1o2d2y2d1o1y1o1d2k4y1o4d1o2y1o1d2k5y1o2d1o3y1o1d1k1.1k5y2o3y2o1k2.1k1o8y2o1d1k3.1k2o4y3o1d1k5.2k2o4d2k8.6k5.',star:'7.2kd.1k2y1kc.1k2y1kb.1k1y1w2y1ka.1k1y1w1y1o1k6.4k2y1w1y2o3k2.1k5y2w2y4o1k2.1k2y3w4y2o1d1k3.1k2y1w4y2o1d1k5.1k6y1o2k6.1k6y2o1k5.1k4y1o2y2o1k5.1k2y2o1k4o1k4.1k1y2o2k1.2k2o1d1k3.1k1o2k5.2k1d1k4.1k9.1k3.',cube:'7.2kc.2k2p2k8.2k2p2w2p2k5.1k2p2w2p2w2p1k3.1k1p2w6p2w1p1k2.1k2P1p2w2p2w2p1v1k2.1k1P1p2P1p2w2p3v1k2.1k1P3p2P2p2v1P1v1k2.1k1P1p1w2p1P1p2v2P1v1k2.1k1P5p1P1v3P1v1k2.1k1P4p1w1P1v1P1w1P1v1k3.1k2P3p1P1v2P1v1k5.2k2P1p1P3v1k8.2k2P1v2kb.3km.',exp:'6.4kb.1k4N1ka.1k1n2N1n1ka.1k4s1ka.1k1s2g1s1k9.1k1s3g1G1s1k7.1k1s1g1w2g2G1s1k5.1k1s1g1w4g2G1s1k3.1k1s1g1w3g1w2g2G1s1k2.1k1s9g1G1s1k2.1k1s2g1w4g1w1g1G1s1k2.1k1s1G7g2G1s1k3.1k1s2G3g3G1s1k5.1k8s1k7.8kk.',bag:'4.2k3.2k8.1k2N3k2N1k6.1k1N2y3N2y1N1k6.1k2N4y2N1k7.1k6o1k7.2k6N2k5.1k2N2y5N1n1k3.1k2N1y7N2n1k2.1k4N4y2N2n1k1.1k4N1y1w3y1o2N2n2k4N5y1o2N2n2k4N5y1o2N2n1k1.1k4N4o2N2n1k2.1k1n8N3n1k3.2k8n2k6.8k4.',sword:'c.2kd.1k2s1kb.1k1s1w1s1ka.1k1s1w1s1S1k9.1k1s1w1s1S1k9.1k1s1w1s1S1k5.1k3.1k1s1w1s1S1k5.1k1o1k1.1k1s1w1s1S1k6.1k1y1o1k1s1w1s1S1k8.1k1y1o1w1s1S1ka.1k1y1o1S1ka.1k2N1y1o1k9.1k2N2k1y1o1k7.1k1n1N1k2.1k1o1k7.1k1n1k4.1k9.1ke.',crystal:'m.4ka.2k4r2k7.1k2r2w2r2R1k5.1k1r2w5r2R1k3.1k9r3R1k2.1k4R1w4R3v1k3.1k1r2R1w1r3R2v1k4.1k2r1R1w2r1R3v1k5.1k1r2R2r1R2v1k6.1k2r1R1w1r1R2v1k7.1k1r1R1w1R2v1k9.1k1r2R1v1kb.1k2R1kd.2kn.',frag:'7.2kd.1k2b1kb.1k1b2w1b1k9.1k1b2w2b1B1k7.1k1b2w3b2B1k5.1k1b2w4b3B1k4.1k1b1w2b1p2b3B1k4.1k3b2p1b4B1k4.1k2b4p3B1P1k5.1k2b2p3B1P1k6.1k2b2p2B2P1k7.1k1b1p2B2P1k9.1k1p1B2P1kb.1k2P1kd.2kn.',box:'j.ak5.1kaN1k3.1k2N1w6N3n1k2.1kaN2n1k2.1k5N2o3N2n1k2.1k4y1o2y1o2y2o1k2.1k4n1o2y1o4n1k2.1k4N4o1n1N2n1k2.1k5N2o3N2n1k2.1kaN2n1k2.1kaN2n1k2.1kcn1k3.cky.',note:'i.ak5.1kas1k4.1k1s7w1s1S1s1k3.1k1s1w4S2w1s2S1s1k2.1k1saw1s1k2.1k1s1w7S2w1s1k2.1k1saw1s1k2.1k1s1w6S3w1s1k2.1k1saw1s1k2.1k1s1w7S2w1s1k2.1k1saw1s1k2.1k1s1w4S5w1s1k2.1kbs1S1k3.cki.',soul:'7.2kd.1k2b1kb.1k2b1k1.1k9.1k3b2k1b1k7.1k1b1w2b1k2b1k7.1k1b2w5b1k5.1k2b3w5b1k4.1k1b5w3b1B1k3.1k2b1w1k2w1k1w2b1B1k3.1k2b1w1k2w1k1w2b1B1k3.1k2b6w1b2B1k4.1k2b4w2b1B1k5.1k1B6b2B1k6.2k5B2k9.5km.'};
  const made={};
  // 색마다 가로줄을 모아 한 도형으로 만든다. w: 한 줄 칸 수
  UI.draw=(t,w=16)=>{const p={};let i=0;for(let k=0;k<t.length;k+=2){let n=parseInt(t[k],36);const c=t[k+1];while(n){const x=i%w,m=Math.min(n,w-x);if(c!=='.')p[c]=(p[c]||'')+`M${x} ${i/w|0}h${m}v1h-${m}z`;i+=m;n-=m}}
    return `<svg class="dot" viewBox="0 0 ${w} ${i/w}" shape-rendering="crispEdges" aria-hidden="true">${Object.entries(p).map(([c,d])=>`<path fill="${C[c]}" d="${d}"/>`).join('')}</svg>`};
  UI.dot=n=>made[n]||=UI.draw(D[n]||D.note);
})();
