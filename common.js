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

  // 메뉴 기호. 위 줄은 게임 전체 메뉴(UITotalMenu)의 아이콘을 곡선으로 옮긴 것, 아래 줄은 게임에 없는 것(성장, 통계, 목록, 추가, 진행, 찾기, 순위)
  const SYM={info:'M6.9 21.4C6.4 21.1 6.4 20.7 6.9 19.4C7.1 19.0 7.2 18.5 7.3 18.3C7.6 17.7 8.7 16.1 9.1 15.9C9.7 15.5 13.3 15.4 14.4 15.7C15.6 16.0 17.8 20.4 17.1 21.1C16.6 21.5 7.8 21.7 6.9 21.4zM11.1 14.3C8.4 13.9 5.4 11.5 4.9 9.4C4.7 8.5 4.8 6.1 5.1 5.6C5.8 4.2 7.1 2.8 8.0 2.3C8.2 2.2 8.7 1.9 8.9 1.7C10.2 0.9 13.8 1.0 15.1 1.8C15.5 2.0 16.0 2.3 16.2 2.4C18.3 3.6 19.7 7.2 19.0 9.4C17.9 12.5 14.2 14.8 11.1 14.3z',
    sword:'M3.8 22.6C3.7 22.6 3.5 22.6 3.4 22.5C3.3 22.5 3.0 22.3 2.7 22.0C2.4 21.8 2.0 21.4 1.8 21.3C1.4 21.0 1.2 20.4 1.2 19.6C1.2 18.6 1.4 18.2 3.5 16.1C5.1 14.5 5.1 14.2 3.4 12.6C1.6 10.9 1.4 9.6 2.7 8.2C3.6 7.1 4.9 7.0 5.8 7.9C6.2 8.3 7.4 9.0 7.7 9.0C8.0 9.0 8.9 8.1 9.7 6.8C9.9 6.5 10.2 6.2 10.3 6.1C10.4 5.9 10.6 5.7 10.7 5.6C10.8 5.4 11.0 5.1 11.2 4.8C11.5 4.6 11.8 4.2 11.9 3.9C12.7 2.7 13.3 2.4 15.3 2.3C16.2 2.2 17.1 2.1 17.5 2.0C17.9 1.9 18.5 1.7 18.9 1.6C22.7 0.5 23.1 1.0 22.3 5.2C22.0 6.5 21.8 8.0 21.7 8.7C21.5 10.5 21.3 11.0 20.0 11.9C19.7 12.1 19.0 12.6 18.5 13.1C18.0 13.5 17.3 14.0 16.9 14.2C14.8 15.7 14.5 16.1 15.0 17.1C15.5 18.1 15.3 18.3 14.5 17.5C14.2 17.3 13.9 17.0 13.7 16.9C13.2 16.5 10.0 13.3 9.7 12.8C9.4 12.3 9.0 12.0 8.0 11.2C7.8 11.1 7.2 10.5 6.6 9.9C4.9 8.2 3.2 8.2 4.4 9.9C4.9 10.6 13.5 19.2 14.1 19.7C15.0 20.3 15.6 20.2 15.6 19.4C15.6 18.7 15.8 18.5 16.2 19.0C16.9 19.9 15.9 21.5 14.5 21.8C13.3 22.0 12.6 21.6 11.3 20.4C9.8 18.8 9.5 18.8 7.8 20.4C5.8 22.4 4.9 22.9 3.8 22.6zM3.6 20.4C4.1 20.1 6.7 17.4 6.9 16.9C7.3 15.8 5.7 15.1 5.0 16.0C4.8 16.1 4.5 16.5 4.2 16.7C2.6 18.3 2.5 18.5 2.5 19.3C2.5 20.4 2.8 20.7 3.6 20.4zM11.1 11.8C11.8 11.5 18.8 4.4 19.0 3.8C19.4 2.7 18.9 2.5 17.2 3.0C16.6 3.2 15.7 3.5 15.1 3.5C13.8 3.7 13.5 3.9 13.2 4.3C13.1 4.5 12.9 4.8 12.7 4.9C12.6 5.0 12.3 5.4 12.1 5.7C11.9 6.0 11.7 6.4 11.5 6.6C11.4 6.7 11.0 7.1 10.8 7.4C10.6 7.8 10.3 8.1 10.2 8.2C8.2 10.1 8.9 12.8 11.1 11.8z',
    book:'M4.3 22.5C3.5 22.3 2.7 21.4 2.5 20.7C2.3 19.9 2.4 3.2 2.6 2.8C2.8 2.2 3.7 1.4 4.2 1.3C4.8 1.1 20.5 1.2 20.8 1.4C21.6 1.8 21.6 3.0 20.9 3.4C20.6 3.5 20.0 3.6 13.4 3.6C5.4 3.7 5.8 3.6 5.2 4.4C4.3 5.5 5.1 6.3 7.2 6.4C8.5 6.5 8.8 6.6 9.1 6.9C9.5 7.3 9.5 7.4 9.5 10.6C9.5 12.8 9.5 13.8 9.6 13.9C10.0 14.7 10.9 14.5 12.1 13.3C13.5 11.8 13.7 11.8 15.3 13.6C15.9 14.3 16.2 14.4 16.8 14.2C17.6 13.9 17.6 13.9 17.7 10.7C17.7 7.5 17.7 7.2 18.4 6.7C19.2 6.1 21.2 7.0 21.4 8.0C21.5 8.8 21.4 20.6 21.2 21.0C21.0 21.4 20.3 22.1 19.9 22.4C19.5 22.6 5.0 22.7 4.3 22.5z',
    union:'M6.6 21.4C5.3 21.1 4.2 19.7 3.6 17.4C3.4 16.7 3.2 15.9 3.0 15.6C2.8 15.3 2.6 14.5 2.4 13.9C2.2 13.2 2.0 12.5 1.8 12.1C0.4 9.2 0.9 8.3 6.0 4.8C7.8 3.5 8.2 3.2 8.6 2.9C8.8 2.7 9.1 2.4 9.3 2.3C9.5 2.2 9.9 2.0 10.2 1.8C11.8 0.7 12.9 1.0 15.6 3.1C16.7 3.9 17.8 4.7 18.0 4.8C18.5 5.1 21.3 7.2 21.8 7.8C22.8 8.8 22.9 9.9 22.2 11.7C22.0 12.2 21.7 13.1 21.6 13.5C21.5 14.0 21.2 14.7 21.0 15.2C20.9 15.6 20.6 16.4 20.4 17.0C19.9 19.1 19.0 20.7 17.9 21.2C17.5 21.5 7.7 21.6 6.6 21.4zM16.8 19.4C17.5 19.2 17.8 18.8 18.0 17.9C18.1 17.5 18.4 16.8 18.6 16.3C18.8 15.8 19.1 15.0 19.2 14.5C19.3 13.9 19.6 13.1 19.8 12.6C21.0 10.0 20.8 9.2 18.9 7.9C18.2 7.4 17.4 6.8 17.1 6.6C16.8 6.4 16.0 5.8 15.4 5.4C14.8 5.0 14.0 4.5 13.8 4.3C12.2 3.1 11.1 3.3 8.5 5.5C8.0 5.9 7.4 6.3 6.3 7.1C3.1 9.1 2.8 9.8 4.1 12.9C4.3 13.3 4.5 14.1 4.7 14.7C4.9 15.3 5.1 16.1 5.2 16.4C5.4 16.7 5.6 17.4 5.8 17.9C6.1 19.1 6.4 19.4 7.2 19.5C7.7 19.6 16.5 19.5 16.8 19.4zM8.7 16.8C8.2 16.6 8.1 16.1 8.2 15.0C8.4 13.6 8.1 12.8 6.9 11.9C5.7 10.9 5.9 9.7 7.4 9.6C8.9 9.4 10.0 8.6 10.7 7.2C11.4 5.7 12.7 5.7 13.2 7.2C13.7 8.4 14.7 9.2 16.2 9.5C17.6 9.7 17.8 9.8 17.8 10.5C17.8 10.8 17.6 11.1 16.6 12.1C15.7 13.1 15.6 13.5 15.7 15.4C15.8 16.9 15.1 17.1 13.3 16.4C12.2 15.9 11.8 15.9 10.6 16.4C9.5 17.0 9.1 17.0 8.7 16.8z',
    guild:'M11.3 23.7C11.1 23.6 10.6 23.4 10.3 23.2C10.0 23.1 9.4 22.8 9.0 22.6C8.5 22.4 8.0 22.2 7.7 22.0C7.5 21.9 7.0 21.6 6.6 21.5C4.3 20.5 1.7 17.2 1.3 14.8C1.1 13.5 1.2 4.7 1.4 4.3C1.8 3.7 3.0 2.7 3.7 2.4C4.0 2.4 4.6 2.1 4.9 1.9C5.3 1.7 5.9 1.4 6.3 1.2C6.6 1.1 7.2 0.8 7.5 0.6C7.8 0.4 8.4 0.2 8.8 0.0C9.2 -0.1 9.7 -0.4 9.9 -0.5C11.1 -1.4 12.5 -1.4 13.8 -0.7C14.1 -0.4 14.7 -0.2 15.1 -0.0C15.5 0.1 16.0 0.4 16.4 0.6C16.8 0.8 17.3 1.1 17.6 1.2C18.0 1.3 18.5 1.6 18.9 1.8C19.3 2.0 19.9 2.3 20.2 2.4C21.0 2.7 22.4 4.0 22.6 4.7C22.7 5.2 22.7 13.4 22.6 14.5C22.2 17.7 20.1 20.2 16.6 21.9C12.9 23.8 12.3 23.9 11.3 23.7zM12.9 21.5C13.1 21.4 13.5 21.2 13.7 21.0C14.0 20.8 14.5 20.6 14.9 20.4C15.3 20.3 15.9 20.0 16.2 19.8C16.6 19.6 17.1 19.3 17.3 19.2C18.6 18.4 20.1 16.2 20.4 14.7C20.5 13.9 20.4 5.5 20.3 5.2C20.2 5.1 20.0 4.9 19.7 4.7C19.5 4.6 19.0 4.3 18.6 4.1C18.2 3.9 17.7 3.7 17.4 3.6C17.2 3.5 16.6 3.2 16.3 3.0C15.9 2.8 15.3 2.5 14.9 2.4C14.5 2.2 14.0 1.9 13.7 1.8C12.6 1.0 11.5 1.1 10.3 1.8C9.9 2.0 9.3 2.3 9.0 2.4C8.7 2.5 8.2 2.8 7.8 3.0C7.4 3.2 6.9 3.5 6.6 3.6C6.2 3.7 5.6 4.0 5.2 4.2C3.3 5.3 3.4 4.8 3.4 10.2C3.4 16.3 4.1 18.0 6.7 19.4C7.0 19.5 7.5 19.8 7.8 20.0C8.1 20.1 8.7 20.4 9.1 20.5C9.5 20.7 10.0 20.9 10.2 21.1C11.0 21.6 12.0 21.8 12.9 21.5zM11.9 17.4C9.3 16.9 7.8 15.7 7.0 13.7C4.6 8.1 11.4 2.5 15.9 6.2C16.8 7.1 15.6 8.2 14.3 7.7C10.7 6.3 7.5 10.5 9.7 13.8C10.2 14.5 11.7 15.2 12.7 15.3C14.9 15.4 16.7 12.5 14.6 12.2C13.7 12.0 13.6 12.0 13.4 11.8C12.1 10.4 15.5 9.2 17.0 10.5C18.2 11.6 17.4 15.6 15.7 16.6C14.6 17.2 12.9 17.6 11.9 17.4z',
    trophy:'M8.3 22.6C7.1 22.4 6.8 20.7 7.8 19.9C8.1 19.6 8.5 19.4 9.4 19.3C10.4 19.2 10.9 18.6 10.8 17.6C10.7 17.0 10.6 16.9 9.0 16.0C8.3 15.6 7.5 15.1 7.2 14.9C7.0 14.7 6.4 14.4 6.1 14.3C5.7 14.2 5.1 13.9 4.8 13.8C4.5 13.6 4.0 13.3 3.6 13.1C2.7 12.7 1.6 11.8 1.0 10.9C0.1 9.6 0.1 9.6 0.1 8.3C0.1 7.1 0.1 7.0 0.9 5.8C1.6 4.9 1.7 4.9 3.7 4.4C4.0 4.3 4.3 4.1 4.9 3.6C6.1 2.3 5.5 2.4 12.1 2.4C18.6 2.4 18.1 2.4 19.0 3.5C19.5 4.2 19.7 4.3 20.7 4.5C23.6 5.1 24.8 7.9 23.2 10.5C22.4 11.8 21.6 12.6 20.3 13.2C19.9 13.4 19.4 13.6 19.2 13.8C18.9 13.9 18.5 14.1 18.1 14.3C17.3 14.5 17.1 14.6 16.6 15.0C16.4 15.2 16.0 15.4 15.6 15.6C13.4 16.9 13.2 17.1 13.2 18.0C13.2 19.1 13.5 19.3 14.8 19.4C16.8 19.6 17.6 21.7 15.9 22.5C15.5 22.7 9.1 22.8 8.3 22.6zM4.8 10.4C5.0 10.0 5.0 7.7 4.8 7.2C4.3 6.2 2.6 6.8 2.4 8.1C2.1 9.8 4.1 11.7 4.8 10.4zM20.6 10.4C22.0 9.0 22.0 7.4 20.6 6.8C19.5 6.3 19.1 6.8 19.0 8.7C18.8 10.9 19.4 11.5 20.6 10.4z',
    boss:'M7.8 21.4C6.7 21.3 5.5 20.6 4.5 19.6C3.5 18.6 3.4 18.2 3.3 14.1C3.2 10.9 3.2 10.9 2.8 9.9C2.6 9.5 2.4 8.9 2.3 8.7C2.3 8.3 2.0 7.8 1.7 7.4C0.7 6.2 1.6 4.7 5.1 2.0C6.7 0.9 7.5 1.5 6.5 3.1C5.4 5.0 5.6 5.5 7.8 6.2C9.6 6.8 14.2 6.9 15.4 6.5C15.7 6.3 16.3 6.1 16.7 6.0C18.2 5.6 18.4 4.7 17.4 3.2C16.4 1.6 17.3 0.8 18.7 2.0C22.4 4.8 23.2 6.1 22.0 7.6C21.9 7.7 21.7 8.2 21.6 8.6C21.5 8.9 21.2 9.5 21.0 9.9C20.6 10.8 20.5 11.5 20.5 14.2C20.5 18.8 19.7 20.4 16.8 21.3C16.4 21.4 8.8 21.5 7.8 21.4zM12.5 18.1C12.8 17.9 12.9 17.5 13.1 17.1C13.4 16.1 13.7 15.8 14.6 15.5C16.4 15.0 16.3 13.8 14.6 13.3C13.6 13.0 13.4 12.8 13.1 11.9C12.6 10.3 11.4 10.1 10.9 11.5C10.5 12.7 10.4 12.8 9.8 13.1C8.5 13.6 8.4 13.7 8.2 14.0C7.7 14.9 8.0 15.2 9.7 15.7C10.3 15.9 10.5 16.2 10.8 17.1C11.2 18.5 11.8 18.9 12.5 18.1z',
    party:'M1.6 21.4C-0.1 20.1 2.7 14.6 4.6 15.4C6.3 16.1 6.6 20.8 5.1 21.4C4.6 21.5 1.8 21.5 1.6 21.4zM8.4 21.3C7.8 20.9 7.8 20.8 8.1 18.8C8.3 17.8 8.5 16.8 8.5 16.4C9.0 13.0 13.2 11.9 14.7 14.9C15.5 16.4 16.1 20.6 15.6 21.1C15.1 21.6 9.1 21.7 8.4 21.3zM18.5 21.4C18.2 21.2 18.1 20.9 18.0 19.9C18.0 19.4 17.9 18.6 17.8 18.1C17.6 15.6 20.1 14.3 21.4 16.3C22.4 17.9 23.0 20.6 22.4 21.2C22.1 21.5 18.9 21.7 18.5 21.4zM18.8 14.5C16.7 14.0 16.2 13.1 17.3 11.9C18.4 10.8 19.0 9.7 19.2 8.6C19.8 5.7 23.8 7.8 23.8 11.0C23.8 12.8 22.8 14.0 20.8 14.6C19.8 14.8 20.0 14.8 18.8 14.5zM2.7 14.5C-0.7 13.5 -0.9 9.1 2.2 7.5C3.7 6.7 4.5 7.2 4.8 9.0C4.9 9.8 5.5 10.9 6.5 11.9C8.0 13.6 5.5 15.3 2.7 14.5zM10.2 11.9C7.8 11.3 5.7 8.1 6.2 5.9C7.6 0.4 14.9 -0.5 17.1 4.5C17.9 6.4 17.9 7.2 17.0 9.1C15.8 11.5 13.3 12.5 10.2 11.9z',
    day:'M4.1 21.3C3.4 21.1 3.2 21.0 2.4 20.3C1.2 19.2 1.3 19.9 1.2 12.1C1.2 4.2 1.1 4.8 2.3 3.5C3.8 2.1 4.7 2.2 5.0 3.7C5.1 4.3 5.8 5.4 6.2 5.8C7.4 6.8 10.0 5.5 10.6 3.6C11.0 2.0 13.3 2.0 13.6 3.7C13.7 4.2 14.2 5.1 14.6 5.7C15.0 6.0 16.7 6.2 17.5 5.9C18.1 5.6 18.8 4.7 19.1 3.7C19.5 2.2 20.3 2.2 21.6 3.6C22.7 4.8 22.9 6.8 22.6 16.1C22.5 19.5 22.1 20.5 20.3 21.2C19.7 21.4 5.1 21.5 4.1 21.3zM19.6 19.1C20.4 18.8 20.3 19.0 20.4 13.6C20.4 7.2 21.5 7.9 11.9 7.9C2.5 7.9 3.6 7.3 3.5 13.2C3.4 18.5 3.4 18.8 4.1 19.1C4.5 19.3 19.1 19.2 19.6 19.1zM10.9 16.4C10.8 16.3 10.3 15.8 9.7 15.2C9.0 14.6 8.3 14.0 8.1 13.8C7.3 13.1 7.1 12.3 7.5 11.8C8.0 11.4 9.0 11.7 9.7 12.6C10.9 14.1 11.7 14.0 13.9 11.9C15.8 10.0 16.3 9.7 16.8 10.4C17.3 11.0 17.1 11.6 15.5 13.2C12.6 16.2 11.7 16.8 10.9 16.4zM7.3 4.7C6.4 4.4 6.3 4.4 6.1 4.1C5.7 3.3 6.0 1.4 6.6 0.7C7.9 -0.9 9.9 1.0 9.4 3.4C9.2 4.3 8.1 5.0 7.3 4.7zM15.3 4.5C14.4 4.1 14.2 3.5 14.5 2.2C15.2 -0.9 17.9 -0.6 17.9 2.6C17.9 4.6 17.0 5.3 15.3 4.5z',
    plan:'M5.0 22.5C4.2 22.3 2.9 21.3 2.6 20.6C2.4 20.1 2.3 4.4 2.5 3.5C2.6 2.9 3.6 1.8 4.2 1.4C4.7 1.2 19.3 1.2 19.8 1.4C20.1 1.6 21.0 2.6 21.3 3.1C21.7 3.7 21.5 20.0 21.1 20.8C20.9 21.3 19.8 22.3 19.3 22.4C18.9 22.6 5.8 22.6 5.0 22.5zM7.9 19.2C9.3 18.4 8.9 16.5 7.3 16.2C5.6 16.0 4.7 18.5 6.2 19.3C6.6 19.6 7.5 19.5 7.9 19.2zM18.1 18.7C19.1 18.2 19.2 17.2 18.2 16.9C17.6 16.7 11.7 16.7 11.2 16.9C10.6 17.3 10.5 18.2 11.1 18.7C11.5 19.1 17.3 19.1 18.1 18.7zM7.9 13.6C8.9 12.7 8.9 11.2 8.0 10.8C6.8 10.4 5.6 11.0 5.5 12.1C5.4 13.6 6.9 14.6 7.9 13.6zM17.9 13.0C19.1 12.9 19.2 11.7 18.0 11.2C17.6 11.0 11.9 11.0 11.5 11.2C10.7 11.5 10.5 12.7 11.2 13.1C11.4 13.2 17.0 13.1 17.9 13.0zM8.4 8.4C9.7 7.8 11.8 5.6 11.8 4.9C11.8 3.5 10.7 3.5 9.0 5.0C8.0 5.8 7.8 5.8 7.2 5.4C5.2 4.2 4.2 5.8 5.7 7.6C6.7 8.7 7.4 8.9 8.4 8.4zM18.5 7.0C20.1 6.1 16.9 4.9 14.4 5.5C13.5 5.7 13.0 6.4 13.5 7.0C13.8 7.3 17.9 7.3 18.5 7.0z',
    gear:'M11.5 22.2C11.1 21.9 10.9 21.6 10.7 20.6C10.5 19.1 9.4 18.6 8.3 19.4C7.1 20.4 6.5 20.4 5.4 19.3C4.6 18.5 4.6 17.8 5.4 16.8C6.4 15.7 6.1 14.6 4.7 14.4C3.1 14.3 2.6 13.8 2.6 12.5C2.6 11.4 3.0 11.0 4.4 10.7C6.0 10.4 6.4 9.4 5.4 8.3C3.6 6.4 6.3 3.7 8.4 5.5C9.5 6.4 10.3 6.0 10.7 4.5C11.2 1.8 14.2 1.8 14.5 4.5C14.6 5.5 14.9 5.9 15.7 5.9C16.2 5.9 16.3 5.8 17.2 5.1C18.8 3.8 21.1 6.5 19.8 8.1C18.6 9.3 19.1 10.6 20.7 10.7C23.3 11.0 23.1 14.0 20.5 14.4C19.0 14.7 18.6 15.8 19.7 17.1C20.3 17.9 20.3 18.5 19.6 19.3C18.6 20.3 18.0 20.4 16.9 19.5C15.8 18.6 14.6 19.1 14.3 20.6C14.1 22.0 12.7 22.8 11.5 22.2zM13.5 16.4C15.8 15.7 17.2 13.0 16.2 11.1C14.6 7.9 11.1 7.7 9.2 10.6C7.3 13.5 10.1 17.5 13.5 16.4zM11.6 14.1C10.5 13.5 10.5 11.5 11.7 11.0C13.3 10.2 14.8 11.5 14.2 13.2C13.9 14.1 12.5 14.6 11.6 14.1z',
    grow:'M3 19h18v2.500H3zM3.200 14.300l5.300-5.300 4 4 5-5H14V5h8.500v8.500h-3V10l-7 7-4-4-3.200 3.300z',
    chart:'M3 13h4.500v8H3zM9.750 8h4.500v13h-4.500zM16.500 3H21v18h-4.500z',
    list:'M3 4.500h3.500V8H3zM9 4.500h12V8H9zM3 10.250h3.500v3.500H3zM9 10.250h12v3.500H9zM3 16h3.500v3.500H3zM9 16h12v3.500H9z',
    plus:'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',
    check:'M20.900 6.300L9.700 18.500 3 11.800l2.700-2.700 3.900 3.900 8.500-9.300z',
    find:'M10.300 2.500a7.800 7.800 0 1 0 4.700 14l4.500 4.500 2.300-2.300-4.500-4.500a7.800 7.800 0 0 0-7-11.700zm0 3.200a4.600 4.600 0 1 1 0 9.200 4.600 4.600 0 0 1 0-9.200z',
    podium:'M8.700 3h6.600v18H8.700zM2 10h5.500v11H2zM16.500 13H22v8h-5.500z'};
  const sym=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${SYM[k]}"/></svg>`;
  // 메뉴: u 주소, t 이름, i 그림, g 마우스를 올리면 펼쳐지는 목록 [묶음 이름, [[#주소, 이름, 그림]…]]. 그림은 뜻이 맞는 것만: '#기호', 아이템 그림 이름, 'Lv' 같은 글자,
  //   up 휴대폰 아래 메뉴에서 이 화면을 품는 곳, sub 휴대폰에서 위에 뜨는 줄
  const NAV=[{u:'index.html',t:'홈',i:'<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'},
    {u:'character.html',t:'캐릭터',i:sym('info'),g:[['정보',[['gear','장비','#sword'],['stat','스탯','#info'],['skill','스킬','#book'],['union','유니온','#union'],['grow','성장','#grow']]]],mine:1,sub:[['character.html','캐릭터'],['ranking.html','랭킹']]},
    {u:'ranking.html',t:'랭킹',i:sym('podium'),up:'character.html',g:[['',[['overall','종합','Lv'],['union','유니온','#union'],['guild','길드','#guild'],['dojang','무릉도장','mugong'],['seed','더시드','seed'],['achieve','업적','#trophy'],['find','닉네임 찾기','#find']]]]},
    {u:'boss.html',t:'보스',i:sym('boss'),g:[['주간 보스',[['plan','계획','#plan'],['prog','진행','#check'],['sum','결산','crystal']]],['파티',[['party','일정','#day'],['add','파티 추가','#plus'],['mates','파티원','#party']]]],sub:[['boss.html#week','주간 보스'],['boss.html#party','파티'],['challengers.html','챌린저스']]},
    {u:'challengers.html',t:'챌린저스',i:'<path d="M12 1.800l3.300 4.700 5.900-2.200-2.300 9.200L12 22.200l-6.900-8.700-2.300-9.200 5.900 2.200zm0 6.700l-3 3.900 3 4.300 3-4.300z" fill-rule="evenodd"/>',up:'boss.html',g:[['',[['boss','보스','#boss'],['day','일정','#day'],['reward','보상','g-coin2']]]]},
    {u:'calc.html',t:'계산기',i:'<path d="M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1.5 3v4h9V5zm0 7v2.300h2.300V12zm3.4 0v2.300h2.300V12zm3.3 0v2.300h2.300V12zm-6.7 4.400v2.300h2.300v-2.300zm3.4 0v2.300h2.300v-2.300zm3.3 0v2.300h2.300v-2.300z" fill-rule="evenodd"/>',g:[['강화',[['스타포스','스타포스','star'],['큐브','큐브','v-black']]],['해방',[['제네시스','제네시스','w-gen'],['데스티니','데스티니','w-dest']]],['그 밖에',[['경험치','경험치','exp'],['분배금','분배금','bag']]]]},
    {u:'calendar.html',t:'가계부',i:'<path d="M5 2h13a2 2 0 0 1 2 2v14H6.500a1 1 0 0 0 0 2H20v2H6.500A3.5 3.5 0 0 1 3 18.500V4a2 2 0 0 1 2-2zm3 4v2h8V6zm0 4v2h6v-2z" fill-rule="evenodd"/>',g:[['',[['cal','달력','#day'],['list','목록','#list'],['drop','드랍','d-rbox1'],['all','통계','#chart'],['set','설정','#gear']]]]},
    {u:'vault.html',t:'비밀금고',i:'<path d="M4 3h16a1.5 1.5 0 0 1 1.5 1.500v13A1.5 1.5 0 0 1 20 19v2h-3v-2H7v2H4v-2a1.5 1.5 0 0 1-1.5-1.500v-13A1.5 1.5 0 0 1 4 3zm8 3.500a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 2.300a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.400z" fill-rule="evenodd"/>',g:[['',[['gold','황금 금고','vault-gold'],['dia','다이아 금고','vault-dia']]]]}];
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

  // ── 펼침 메뉴 ──
  const FILE=location.pathname.split('/').pop()||'index.html';let open1=null,atNow='';
  const want=()=>{let h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(e){}return NAV.find(x=>x.u===FILE)?.g?.some(g=>g[1].some(y=>y[0]===h))?h:''};
  const mark=a=>a.dataset.p===FILE&&a.dataset.h===atNow?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  const pic1=k=>k[0]==='#'?`<span class="sy">${sym(k.slice(1))}</span>`:k==='Lv'?'<span class="sy" aria-hidden="true">Lv</span>':`<span><img src="img/${k.startsWith('vault')?'':'item/'}${k}.webp" alt=""></span>`;
  // 내 캐릭터: 결산에 적은 이름 다음에 최근 본 이름. 그림을 받아 둔 것만
  const folks=()=>{const at=looker(),L=read('boss-ledger-v1')?.chars;return [...new Set([...(Array.isArray(L)?L:[]).map(c=>String(c?.name||'')),...MS.seen().map(x=>x.n)])].map(n=>({n,...at(n)})).filter(x=>x.n&&x.img).slice(0,6)};
  function fly(x){const F=x.mine?folks():[],n=x.mine&&(new URLSearchParams(FILE===x.u?location.search:'').get('n')||F[0]?.n),q=n?'?n='+encodeURIComponent(n):'';
    return x.g.map(([t,L])=>`<section>${t?`<h2>${t}</h2>`:''}${L.map(([h,name,k])=>`<a href="${x.u}${q}#${h}" data-p="${x.u}" data-h="${h}">${pic1(k)}${name}</a>`).join('')}</section>`).join('')+(F.length?`<section><h2>내 캐릭터</h2>${F.map(c=>`<a href="${x.u}?n=${encodeURIComponent(c.n)}" data-n="${esc(c.n)}"${FILE===x.u&&c.n===n?' aria-current="page"':''}><span>${UI.look(c.img)}</span>${esc(c.n)}</a>`).join('')}</section>`:'')}
  function menu(N){let on=null,t=0;
    const shut=()=>{clearTimeout(t);if(!on)return;on.classList.remove('open');on.firstElementChild.setAttribute('aria-expanded','false');on=null};
    const show=g=>{clearTimeout(t);const f=g?.querySelector('.fly');if(!f||phone.matches){shut();return}if(on===g)return;shut();on=g;
      const x=NAV[[...N.children].indexOf(g)];if(x.mine)f.innerHTML=fly(x);f.querySelectorAll('a[data-h]').forEach(mark);
      g.classList.add('open');g.firstElementChild.setAttribute('aria-expanded','true');f.style.setProperty('--dy','0px');
      f.style.setProperty('--dy',Math.min(0,innerHeight-10-f.getBoundingClientRect().bottom)+'px')}; // 아래가 넘치면 위로 민다
    N.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const g=e.target.closest('.nav-g');if(!g)return;clearTimeout(t);
      if(on&&g!==on)t=setTimeout(show,110,g);else show(g)}); // 목록으로 비스듬히 갈 때 옆 칸을 스쳐도 바뀌지 않게
    N.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')t=setTimeout(shut,180)});
    N.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))show(e.target.closest('.nav-g'))});
    N.addEventListener('focusout',e=>{if(!N.contains(e.relatedTarget)&&!N.matches(':hover'))shut()});
    addEventListener('keydown',e=>{if(e.key==='Escape'&&on){const a=on.firstElementChild;if(on.contains(document.activeElement))a.focus();shut()}});
    addEventListener('pointerdown',e=>{if(on&&!N.contains(e.target))shut()});
    N.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;const g=a.closest('.nav-g');
      // 손가락으로 누르는 큰 화면: 처음은 목록을 펴고 한 번 더 누르면 간다
      if(e.pointerType==='touch'&&a===g.firstElementChild&&g!==on&&!phone.matches&&g.querySelector('.fly')){e.preventDefault();show(g);return}
      const same=a.pathname===location.pathname;shut();a.blur();
      if(same&&/^#s=/.test(location.hash)){e.preventDefault();location.href=a.href;if(a.hash)location.reload();return} // 공유받은 화면에서는 내 화면으로 새로 연다
      if(same&&a.dataset.n&&MS.go){e.preventDefault();MS.go(a.dataset.n)}
      else if(same&&a.dataset.h&&open1&&a.search===location.search){e.preventDefault();MS.at(a.dataset.h,1);open1(a.dataset.h)}})}

  window.MS={
    esc,looker,tip,get tipOn(){return tipOn},
    // 머리를 그린다. <header class="top"> 바로 뒤에서 부른다. 안에 적어 둔 .when(남은 시간)은 검색칸 왼쪽에 남긴다
    top(){const H=document.querySelector('header.top'),keep=H.innerHTML,me=NAV.find(x=>x.u===FILE),up=me?.up||FILE,sub=NAV.find(x=>x.u===up)?.sub;
      document.documentElement.toggleAttribute('data-sub',!!sub);
      const here=([u])=>u.split('#')[0]===FILE&&(!u.includes('#')||u.endsWith('#party')===(location.hash==='#party')),cur=c=>c?' aria-current="page"':'';
      H.innerHTML=`<a class="logo" href="index.html">메샘</a><nav class="nav" aria-label="메뉴">${NAV.map(x=>`<div class="nav-g${x.up?' nav-w':''}"><a href="${x.u}"${cur(x.u===FILE)}${x.u===up&&me?.up?' class="up"':''}${x.g?' aria-haspopup="true" aria-expanded="false"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${x.i}</svg>${x.t}</a>${x.g?`<div class="fly">${fly(x)}</div>`:''}</div>`).join('')}</nav><p class="nx">${NX}</p>
      <div class="tools"><a class="logo m" href="index.html">메샘</a>${keep}<form class="find" id="find" role="search"><div class="fi"><input class="inp" type="search" placeholder="닉네임 검색" aria-label="닉네임 검색" autocomplete="off" maxlength="12"><button aria-label="검색">${GLASS}</button></div><div class="fl" id="fl"></div></form><button class="theme fb" id="fb" type="button" aria-label="닉네임 검색" aria-controls="find" aria-expanded="false">${GLASS}</button><button class="theme" id="theme" type="button"><svg class="sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1.500v3M12 19.500v3M1.5 12h3M19.5 12h3M4.6 4.600l2.1 2.100M17.3 17.300l2.1 2.100M19.4 4.600l-2.1 2.100M6.7 17.300l-2.1 2.1"/></svg><svg class="moon" viewBox="0 0 24 24"><path d="M20.5 14.300A9 9 0 0 1 9.7 3.500a9 9 0 1 0 10.8 10.800z"/></svg></button></div>${sub?`<nav class="sub" aria-label="아래 메뉴">${sub.map(y=>`<a href="${y[0]}"${cur(here(y))}>${y[1]}</a>`).join('')}</nav>`:''}`;menu(H.querySelector('.nav'))},
    // 탭 주소. 페이지가 route(여는 함수)를 한 번 걸면 메뉴에서 고를 때 새로 고치지 않고 그 탭을 연다. 처음 열 탭 이름이 나온다(없으면 '')
    want,
    route(f){open1=f;addEventListener('hashchange',()=>{const h=want();if(h)f(h)});return want()},
    // 지금 보고 있는 탭을 메뉴에 표시한다. 보던 탭에서 바뀌었으면 주소도 바꾼다
    at(h,push=!!atNow&&atNow!==h){atNow=h;document.querySelectorAll('.fly a[data-h]').forEach(mark);if(push&&!/^#s=/.test(location.hash)&&want()!==h)history.replaceState(history.state,'',location.pathname+location.search+'#'+h)},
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
