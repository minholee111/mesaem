// 모든 페이지 공용: 테마, 닉네임 검색, 최근 본 캐릭터, 공유 링크, 결과 이미지
(function(){
  const KEY='ms-theme';
  let saved=null;try{saved=localStorage.getItem(KEY)}catch(e){}
  const theme=saved||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
  document.documentElement.dataset.theme=theme;

  const b64e=o=>{const b=new TextEncoder().encode(JSON.stringify(o));let s='';b.forEach(c=>s+=String.fromCharCode(c));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  const b64d=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');const bin=atob(s);return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0))))};

  // 보스 얼굴: 게임 보스 목록 아이콘. 없는 보스는 첫 글자
  const FACE={"자쿰":1,"피에르":4,"반반":5,"블러디퀸":6,"벨룸":7,"매그너스":10,"스우":13,"데미안":15,"루시드":19,"파풀라투스":22,"윌":23,"진 힐라":24,"검은 마법사":25,"더스크":26,"듄켈":27,"선택받은 세렌":28,"가디언 엔젤 슬라임":29,"감시자 칼로스":30,"카링":31,"림보":33,"발드릭스":34,"최초의 대적자":35,"찬란한 흉성":37,"유피테르":38};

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

  window.MS={
    esc,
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
        document.querySelector('meta[name=theme-color]')?.setAttribute('content',d?'#0A1013':'#E4E9EB')};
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
      x.fillStyle='#15202B';x.fillRect(0,0,1080,h);x.textBaseline='alphabetic';return [c,x]},
    // 공유받은 화면 막대
    sharedBar(el,{onKeep,onClose}){el.hidden=false;
      el.querySelector('[data-a=keep]').addEventListener('click',()=>{el.hidden=true;history.replaceState(null,'',location.pathname);onKeep()});
      el.querySelector('[data-a=close]').addEventListener('click',()=>{location.replace(location.pathname)});}
  };

  window.UI={
    // 캐릭터 한 줄: 닉네임, 직업, 월드, 레벨, 단추 속성(HTML), 둘째 줄(HTML, 없으면 월드 · 직업)
    who:(n,c,w,lv,at='',x='')=>`<button class="pickrow who" type="button" ${at}><span class="av">${esc(String(c||n)[0])}</span><b>${esc(n)}</b><span class="amt">${+lv?'Lv.'+ +lv:''}</span><span class="n">${x||[w,c].filter(Boolean).map(esc).join(' · ')}</span></button>`,
    face:b=>MS.face(b),
    gems:a=>a.map(c=>`<i class="cr ${c}"></i>`).join(''),
    n:v=>v.toLocaleString('ko-KR'),
    press(btn){btn.parentNode.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',b===btn))}
  };

  // 상단 막대. 아직 새 틀이 아닌 페이지에는 검색칸이 없으니 있는 것만 건다
  const $=id=>document.getElementById(id);
  function drawSeen(){const L=$('fl');if(!L)return;const a=MS.seen();L.hidden=!a.length;L.innerHTML=a.map(x=>UI.who(x.n,x.c,x.w,x.lv,`data-n="${esc(x.n)}"`)).join('')}
  function init(){
    MS.themeButton($('theme'));
    const F=$('find'),B=$('fb');if(!F)return;
    const go=n=>{location.href='character.html?n='+encodeURIComponent(n)},inp=F.querySelector('input');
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
