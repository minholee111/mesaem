// 랭킹 화면에 쓰는 넥슨 자료: 종류마다 부를 주소와 입력 검사, 추릴 항목을 정한다
// 브라우저(본인 키)와 중계 서버(api/r.mjs)가 같이 쓴다. 규격: https://openapi.nexon.com/ko/game/maplestory/?id=18 (2026-12-31 확인)
import {WORLDS,jobOf} from './nexon-char.mjs';
const list=a=>Array.isArray(a)?a:[],text=v=>typeof v==='string'?v.trim():typeof v==='number'?String(v):'',num=v=>+v||0;
const DAY=864e5,iso=t=>new Date(t).toISOString().slice(0,10),KST=9*36e5;
// 오늘 순위는 오전 9시 30분쯤부터 나온다. 캐릭터 화면과 똑같이 낮 12시부터 오늘 것을 쓴다
export const rankDay=(now=Date.now())=>iso(now-3*36e5);
export const dayBefore=d=>iso(Date.parse(d+'T00:00:00Z')-DAY);
export {WORLDS};
export const MAXP=5000;
// 직업을 계열로 묶은 것 (고르는 목록과 이름표 색)
export const JOBS={전사:'히어로 팔라딘 다크나이트 소울마스터 미하일 블래스터 데몬슬레이어 데몬어벤져 아란 카이저 제로 아델 렌'.split(' '),마법사:'아크메이지(불,독) 아크메이지(썬,콜) 비숍 플레임위자드 배틀메이지 에반 루미너스 일리움 라라 키네시스'.split(' '),궁수:'보우마스터 신궁 패스파인더 윈드브레이커 와일드헌터 메르세데스 카인'.split(' '),도적:'나이트로드 섀도어 듀얼블레이더 나이트워커 팬텀 카데나 호영 칼리'.split(' '),해적:'바이퍼 캡틴 캐논마스터 스트라이커 메카닉 제논 은월 엔젤릭버스터 아크'.split(' '),'그 외':['레테']};
const ALLJ=Object.values(JOBS).flat();

// 전직 이름. 비었거나 '전체 전직'이면 직업 이름
const job=x=>{const s=text(x?.sub_class_name);return s&&!/^전체/.test(s)?s:text(x?.class_name)};
const who=x=>[num(x?.ranking),text(x?.character_name),text(x?.world_name),job(x)];
// 길드 마크는 넥슨 주소나 base64 그림일 때만. 시상대에 서는 셋만 담는다
const mark=v=>{const s=text(v);return s.startsWith('https://open.api.nexon.com/')?s:/^(data:image\/(png|gif|webp);base64,)?[A-Za-z0-9+/]{40,40000}={0,2}$/.test(s)?(s.startsWith('data:')?s:'data:image/png;base64,'+s):''};
// w: 받는 월드(1 전부, 2 챌린저스 빼고), c: 직업을 받는지, t: 꼭 넣는 구분 [주소의 이름, 개수], row: 추릴 항목
export const KINDS={
  overall:{path:'overall',w:1,c:1,row:x=>[...who(x),num(x?.character_level),num(x?.character_exp),num(x?.character_popularity),text(x?.character_guildname)]}, // 순위 이름 월드 직업 레벨 경험치 인기도 길드
  union:{path:'union',w:2,row:x=>[...who(x),num(x?.union_level),num(x?.union_power)]}, // … 유니온 레벨, 공격대 전투력
  guild:{path:'guild',w:1,t:['ranking_type',3],row:(x,i,p)=>[num(x?.ranking),text(x?.guild_name),text(x?.world_name),num(x?.guild_level),text(x?.guild_master_name),num(x?.guild_point),p===1&&i<3?mark(x?.guild_mark):'']}, // 순위 길드 월드 레벨 마스터 점수 마크
  dojang:{path:'dojang',w:1,c:1,t:['difficulty',2],row:x=>[...who(x),num(x?.character_level),num(x?.dojang_floor),num(x?.dojang_time_record)]}, // … 레벨 층 초
  seed:{path:'theseed',w:1,row:x=>[...who(x),num(x?.character_level),num(x?.theseed_floor),num(x?.theseed_time_record)]},
  achieve:{path:'achievement',row:x=>[...who(x),text(x?.trophy_grade),num(x?.trophy_score)]} // … 등급 점수
};
export const worldsOf=k=>KINDS[k].w===1?WORLDS:KINDS[k].w===2?WORLDS.filter(w=>!w.startsWith('챌린저스')):[];
const okDay=(d,now)=>/^\d{4}-\d\d-\d\d$/.test(d)&&!isNaN(Date.parse(d+'T00:00:00Z'))&&iso(Date.parse(d+'T00:00:00Z'))===d&&d<=iso(now+KST)&&d>=iso(now+KST-731*DAY);

// 물음 하나: k 종류, d 날짜, w 월드, t 구분(종합은 1이면 에오스·핼리오스만), c 직업, p 쪽, r=1 한 번 더 확인
// 정해 둔 모양이 아니면 null. 맞으면 {q: 이름과 순서를 하나로 맞춘 물음, path, params: 넥슨에 보낼 것}
export function ask(o,now=Date.now()){
  const s=x=>x==null?'':String(x),k=s(o.k),d=s(o.d),w=s(o.w),t=s(o.t),c=s(o.c),p=s(o.p)||'1',r=s(o.r);
  const K=Object.hasOwn(KINDS,k)&&KINDS[k];
  if(!K||!okDay(d,now)||!/^[1-9]\d{0,3}$/.test(p)||+p>MAXP||w&&!worldsOf(k).includes(w)||c&&!(K.c&&ALLJ.includes(c)&&jobOf(c))||r&&r!=='1')return null;
  if(K.t?!/^\d$/.test(t)||+t>=K.t[1]:t&&(k!=='overall'||t!=='1'||w))return null;
  const q={k,d,...(w?{w}:{}),...(t?{t}:{}),...(c?{c}:{}),p,...(r?{r}:{})};
  return {q:new URLSearchParams(q).toString(),path:'/ranking/'+K.path,params:{date:d,...(w?{world_name:w}:{}),...(K.t?{[K.t[0]]:t}:t?{world_type:t}:{}),...(c?{class:jobOf(c)}:{}),page:p}}}
// 넥슨 응답 → 짧은 배열. 이름이 없는 줄은 버린다
export const pick=(k,p,j)=>list(j?.ranking).map((x,i)=>KINDS[k].row(x,i,+p)).filter(x=>x[1]);
