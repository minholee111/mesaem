// 모든 페이지 공용: 머리(메뉴·검색·테마), 최근 본 캐릭터, 캐릭터 그림, 옵션 창, 공유 링크, 결과 이미지
(function(){
  const KEY='ms-theme';
  let saved=null;try{saved=localStorage.getItem(KEY)}catch(e){}
  const theme=saved==='light'?'light':'dark'; // 어두운 화면이 기본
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
    face(b){return FACE[b]?`<img class="face" src="img/boss${FACE[b]}.webp" alt="" width="26" height="26">`:`<span class="face" aria-hidden="true">${b[0]}</span>`},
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
    bf:({b,ok,t=b,at=''})=>`<${at?'button type="button" '+at+` aria-pressed="${!!ok}"`:'span'} class="bf${ok?' ok':''}" title="${esc(t)}" aria-label="${esc(b)}">${FACE[b]?`<img src="img/boss${FACE[b]}.webp" alt="">`:`<span>${esc(b[0])}</span>`}</${at?'button':'span'}>`,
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

// ── 작은 그림 (직접 그린 64x64 벡터). 계산기 단추, 가계부 항목, 비밀금고에 쓴다. UI.dot('meso') → <svg class="dot">. '~'는 검은 테두리 선
(function(){
  const L=' stroke="#1b1522" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const D={
    meso:'<circle cx="32" cy="32" r="27" fill="#e58a1f"~/><circle cx="31" cy="30.5" r="23.5" fill="#ffc62e"/><circle cx="31.5" cy="31.5" r="18" fill="#f2a324"/><circle cx="31" cy="30.5" r="17" fill="#ffdc5c"/><polygon points="31.0,19.0 34.1,26.8 42.4,27.3 35.9,32.6 38.1,40.7 31.0,36.2 23.9,40.7 26.1,32.6 19.6,27.3 27.9,26.8" fill="#d87a16" stroke="#d87a16" stroke-width="3" stroke-linejoin="round"/><path d="M12 24a21 21 0 0 1 12-13" fill="none" stroke="#fff6cf" stroke-width="4" stroke-linecap="round"/>',
    star:'<polygon points="32.0,6.0 39.6,23.5 58.6,25.3 44.4,38.0 48.5,56.7 32.0,47.0 15.5,56.7 19.6,38.0 5.4,25.3 24.4,23.5" fill="#ffc62e"~ style="stroke-width:6"/><polygon points="32.0,6.0 39.6,23.5 58.6,25.3 44.4,38.0 48.5,56.7 32.0,47.0 15.5,56.7 19.6,38.0 5.4,25.3 24.4,23.5" fill="#ffd23f" stroke="#ffd23f" stroke-width="1.5" stroke-linejoin="round"/><path d="M32 34L32 6 39.6 23.5 58.6 25.3 44.4 38 48.5 56.7 32 47z" fill="#f5a623"/><path d="M32 34L58.6 25.3 44.4 38z M32 34L48.5 56.7 32 47z" fill="#e08a18"/><path d="M29.5 13L25 25.5 12.5 27.5" fill="none" stroke="#fff3bd" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
    cube:'<path d="M32 4L57 17.5V46L32 60 7 46V17.5z" fill="#8a4fe0"~/><path d="M32 5.5L55.5 18 32 31 8.5 18z" fill="#d9b8ff"/><path d="M8.5 19L31.3 32V58L8.5 45.3z" fill="#a56bf2"/><path d="M55.5 19L32.7 32V58l22.8-12.7z" fill="#6a34bd"/><path d="M32 11L44 17.8 32 24.5 20 17.8z" fill="#f4e8ff"/><path d="M14 29l11.5 6.5v13L14 42z" fill="#c799ff"/><path d="M50 29l-11.5 6.5v13L50 42z" fill="#8d55dc"/><path d="M8.5 18L32 31.5 55.5 18M32 31.5V58" fill="none" stroke="#4b2388" stroke-width="2"/>',
    exp:'<path d="M25 6h14v15c10 3.5 17 11 17 20.5C56 53 46 60 32 60S8 53 8 41.5C8 32 15 24.5 25 21z" fill="#e9f3f7"~/><path d="M12 38c6-4 13 2 20 0s13-4 20 0c1.5 11-7 18.5-20 18.5S10.5 49 12 38z" fill="#7fdb3a"/><path d="M52 38c1.5 11-7 18.5-20 18.5-5 0-9.3-1.1-12.6-3C38 55 46 48 46.5 36.5c2 0 4 .5 5.5 1.5z" fill="#4faf22"/><circle cx="25" cy="46" r="3.5" fill="#d3ff9e"/><circle cx="34" cy="50" r="2.2" fill="#d3ff9e"/><circle cx="33" cy="43" r="1.8" fill="#d3ff9e"/><path d="M15.5 34c1.5-4 5-7 9-8.5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="22.5" y="4" width="19" height="9" rx="3" fill="#a8703d"~/><path d="M26 7.5h7" stroke="#dba871" stroke-width="2.5" stroke-linecap="round"/>',
    bag:'<path d="M22 21C10 29 6 38 6 46c0 9 9 14 26 14s26-5 26-14c0-8-4-17-16-25z" fill="#b9793c"~/><path d="M43 23c10 8 13 16 13 23 0 8-8 12.5-24 12.5-4 0-7.5-.3-10.5-.8C43 56 49 42 40 22z" fill="#8f5626"/><path d="M20 8c4 2.5 6-2 12-2s8 4.5 12 2c1 5-2 9-4 13H24c-2-4-5-8-4-13z" fill="#d29552"~/><path d="M21 21.5h22" stroke="#ffcf4a" stroke-width="5.5" stroke-linecap="round"/><circle cx="31" cy="42" r="10.5" fill="#ffd23f" stroke="#6b3d16" stroke-width="2.5"/><polygon points="31.0,36.0 32.7,40.2 37.2,40.5 33.8,43.4 34.8,47.8 31.0,45.4 27.2,47.8 28.2,43.4 24.8,40.5 29.3,40.2" fill="#d87a16"/><path d="M14 40c1-4 3-7.5 6-10.5" fill="none" stroke="#e7b77b" stroke-width="3.5" stroke-linecap="round"/>',
    sword:'<path d="M56 5L59 8 57 22 28 47 17 36 42 7z" fill="#e8eef6"~/><path d="M57 7L56 21 28 45.5 22.5 40z" fill="#9fb0c6"/><path d="M52 12L24 40" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M12 32l5-4 19 19-4 5z" fill="#ffc62e"~/><path d="M22 41l1 1L11 54l-1-1z" stroke="#1b1522" stroke-width="12" stroke-linecap="round"/><path d="M21.5 42.5L11 53" stroke="#8a4b22" stroke-width="7" stroke-linecap="round"/><circle cx="9.5" cy="54.5" r="5.5" fill="#e23f52"~/>',
    crystal:'<path d="M32 3L50 20 46 47 32 61 18 47 14 20z" fill="#1fa8e8"~/><path d="M32 4.5L48.5 20.5 32 27 15.5 20.5z" fill="#c4f3ff"/><path d="M15.5 21L31.5 27.5V58.5L19.2 46.3z" fill="#58cdf7"/><path d="M48.5 21L32.5 27.5V58.5L44.8 46.3z" fill="#1474bd"/><path d="M32 4.5V27L15.5 20.5z" fill="#fff" opacity=".55"/><path d="M20.5 27l6 2.5v15z" fill="#d6f7ff"/>',
    frag:'<path d="M24 60L10 45 17 20 30 12 37 38z" fill="#8f7bff"~/><path d="M38 60l-8-14 9-25 15 12 1 17z" fill="#4f8dff"~/><path d="M17.5 21.5L29 14 23 38z" fill="#e4dcff"/><path d="M29.5 15L35.5 38 24.5 58 23.5 38z" fill="#6a4fe0"/><path d="M39.5 23.5L46 38 38 57 32 46z" fill="#a5cbff"/><path d="M40.5 23.5L53 33.5 53.5 49 39.5 57.5 47 38z" fill="#2f5fd0"/><polygon points="50.0,3.5 51.8,10.2 58.5,12.0 51.8,13.8 50.0,20.5 48.2,13.8 41.5,12.0 48.2,10.2" fill="#ffffff"/>',
    box:'<path d="M6 28h52v27a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#a8652e"~/><path d="M6 28C6 14 14 7 24 7h16c10 0 18 7 18 21z" fill="#c98343"~/><path d="M42 9c9 1 14.5 8 14.5 17.5H48C48 18 46 12 42 9zM48 30h8.5v24.5H48z" fill="#7d4519"/><path d="M12 24c1-7 5-11.5 11-12.5" fill="none" stroke="#edb87c" stroke-width="3.5" stroke-linecap="round"/><path d="M15 8.5V58M49 8.5V58" stroke="#ffc62e" stroke-width="5"/><path d="M6 29h52" stroke="#1b1522" stroke-width="4"/><path d="M25 23h14v12c0 4-3 7-7 7s-7-3-7-7z" fill="#ffd23f"~/><circle cx="32" cy="31" r="2.6" fill="#1b1522"/><path d="M32 31v5" stroke="#1b1522" stroke-width="2.6" stroke-linecap="round"/>',
    note:'<path d="M13 5h28l12 12v42H13z" fill="#f3f5fa"~/><path d="M41 5v12h12z" fill="#b9c4d6"~/><path d="M21 26h24M21 35h24M21 44h15" stroke="#8d97a8" stroke-width="4" stroke-linecap="round"/><path d="M21 16h11" stroke="#ff9d3b" stroke-width="4" stroke-linecap="round"/>',
    soul:'<path d="M33 3c3 9 19 17 19 35 0 13-9 22-20 22S12 51 12 38c0-8 4-13 8-18 0 5 1 8 4 9 0-11 4-18 9-26z" fill="#3f8fe8"~/><path d="M33 17c2 7 12 12 12 24 0 9-6 15-13 15s-13-5-13-14c0-4 2-7 4-9 1 3 3 5 5 5 0-8 2-15 5-21z" fill="#7fd0ff"/><path d="M33 32c1 4 6 7 6 13 0 5-3 9-7 9s-7-3-7-8c0-6 6-8 8-14z" fill="#eafaff"/>'};
  UI.draw=(t,w=64)=>`<svg class="dot" viewBox="0 0 ${w} ${w}" aria-hidden="true">${t.replace(/~/g,L)}</svg>`;
  UI.dot=n=>UI.draw(D[n]||D.note);
})();
