// 캐릭터 화면에 쓰는 넥슨 자료: 묶음마다 부를 주소와 추릴 항목을 정한다
// 브라우저(본인 키)와 중계 서버(api/c.mjs)가 같이 쓴다. 규격: https://openapi.nexon.com/ko/game/maplestory/ (2026-12-29 확인)
const list=a=>Array.isArray(a)?a:[],text=v=>typeof v==='string'?v.trim():typeof v==='number'?String(v):'',num=v=>+v||0;
const icon=u=>text(u).startsWith('https://open.api.nexon.com/')?text(u):''; // 넥슨 그림만 쓴다
const DAY=864e5,kst=t=>new Date(t+9*36e5).toISOString().slice(0,10);
// 끝난 날의 자료는 다음 날 오전 2시부터 나온다. 가장 최근에 끝난 날부터 거꾸로 k일
export const pastDays=(k=7,now=Date.now())=>Array.from({length:k},(_,i)=>kst(now-2*36e5-(i+1)*DAY));
// 다음 날 자료가 나올 때까지 남은 초
export const untilNext=(now=Date.now())=>{const t=now+7*36e5;return Math.ceil((DAY-t%DAY)/1000)+300};

export const WORLDS=['스카니아','베라','루나','제니스','크로아','유니온','엘리시움','이노시스','레드','오로라','아케인','노바','에오스','핼리오스','챌린저스','챌린저스2','챌린저스3','챌린저스4'];
const JOBS={전사:'히어로 팔라딘 다크나이트',마법사:'아크메이지(불,독) 아크메이지(썬,콜) 비숍',궁수:'보우마스터 신궁 패스파인더',도적:'나이트로드 섀도어 듀얼블레이더',해적:'바이퍼 캡틴 캐논마스터',기사단:'소울마스터 플레임위자드 윈드브레이커 나이트워커 스트라이커 미하일',레지스탕스:'배틀메이지 와일드헌터 메카닉 데몬슬레이어 데몬어벤져 제논 블래스터',초월자:'제로','프렌즈 월드':'키네시스'};
const SOLO='아란 에반 메르세데스 팬텀 루미너스 카이저 엔젤릭버스터 은월 카데나 일리움 아크 호영 아델 카인 라라 칼리 렌 레테'.split(' ');
// 직업 이름 → 랭킹에서 쓰는 '계열-전직'. 모르는 직업은 ''
export const jobOf=c=>{const n=text(c).replace(/\s/g,''),g=Object.keys(JOBS).find(k=>JOBS[k].split(' ').includes(n));return g?`${g}-${n}`:SOLO.includes(n)?n+'-전체 전직':''};

// 장비 능력치 한 줄: [이름, 합계, 기본, 추가옵션, 주문서, 별, 익셉셔널]. 0뿐인 줄은 뺀다
const STATS={str:'STR',dex:'DEX',int:'INT',luk:'LUK',max_hp:'최대 HP',attack_power:'공격력',magic_power:'마력',all_stat:'올스탯',boss_damage:'보스 데미지',ignore_monster_armor:'방어율 무시',damage:'데미지'};
const PCT=/^(all_stat|boss_damage|ignore_monster_armor|damage)$/;
const opts=(x,k)=>[1,2,3].map(i=>text(x[`${k}_${i}`])).filter(Boolean);
function item(x){
  const o=['total','base','add','etc','starforce','exceptional'].map(k=>x[`item_${k}_option`]||{});
  return {s:text(x.item_equipment_slot||x.equipment_slot),p:text(x.item_equipment_part),n:text(x.item_name),i:icon(x.item_icon),l:num(o[1].base_equipment_level),sf:num(x.starforce),r:num(x.special_ring_level),
    v:Object.keys(STATS).map(k=>[STATS[k]+(PCT.test(k)?'%':''),...o.map(q=>num(q[k]))]).filter(r=>r.slice(1).some(Boolean)),
    g:text(x.potential_option_grade),o:opts(x,'potential_option'),ag:text(x.additional_potential_option_grade),a:opts(x,'additional_potential_option'),
    so:text(x.soul_name),sv:text(x.soul_option),sg:text(x.soul_potential_grade),sp:opts(x,'soul_potential_option')}}

// 코어 이름 → 스킬 그림. 'A VI/B VI'나 'A/B 강화'처럼 여럿이면 앞에서부터 처음 찾은 그림. 없으면 ''
function pictures(skills){const m=new Map(),id=v=>text(v).replace(/\s/g,'');for(const s of skills){const k=id(s?.skill_name),u=icon(s?.skill_icon);if(k&&u&&!m.has(k))m.set(k,u)}
  return name=>{const k=id(name),part=k.replace(/강화$/,'').split('/').map(x=>x.replace(/VI$/,'')).filter(Boolean);
    return [k,k+'강화',...part.flatMap(x=>[x+'VI',x])].map(x=>m.get(x)).find(Boolean)||''}}

const PARTS={
  // 첫 화면: 요약, 핵심 숫자, 전투력, 종합 순위 (넥슨 5건)
  async basic(get,ocid){
    const b=await get('/character/basic',{ocid});if(!text(b?.character_name))return null;
    const world=text(b.world_name),s=await soft(get('/character/stat',{ocid})),u=await soft(get('/user/union',{ocid})),d=await soft(get('/character/dojang',{ocid})),
      r=list((await soft(get('/ranking/overall',{date:rankDay(),ocid,...type(world)})))?.ranking)[0];
    return {name:text(b.character_name),world,cls:text(b.character_class),lv:num(b.character_level),rate:num(b.character_exp_rate),guild:text(b.character_guild_name),img:icon(b.character_image),
      stat:list(s?.final_stat).map(x=>[text(x?.stat_name),text(x?.stat_value)]).filter(x=>x[0]),
      union:u?[num(u.union_level),text(u.union_grade),num(u.union_artifact_level)]:null,dojang:d?num(d.dojang_best_floor):null,pop:r?num(r.character_popularity):null,rank:r?num(r.ranking):null}},
  // 장비창, 프리셋 셋, 세트 효과 (2건). 프리셋끼리 겹치는 장비는 한 번만 담는다
  async gear(get,ocid){
    const e=await get('/character/item-equipment',{ocid}),s=await soft(get('/character/set-effect',{ocid})),items=[],at=new Map();
    const put=a=>list(a).filter(x=>text(x?.item_name)).map(x=>{const v=item(x),k=JSON.stringify(v);if(!at.has(k)){at.set(k,items.length);items.push(v)}return at.get(k)});
    return {no:num(e?.preset_no),on:put(e?.item_equipment),pre:[1,2,3].map(i=>put(e?.['item_equipment_preset_'+i])),items,set:list(s?.set_effect).map(x=>[text(x?.set_name),num(x?.total_set_count)]).filter(x=>x[0]&&x[1])}},
  // 안드로이드 (1건)
  async android(get,ocid){const a=await get('/character/android-equipment',{ocid});return {n:text(a?.android_name),i:icon(a?.android_icon),g:text(a?.android_grade)}},
  // 월드·직업 순위 (2건)
  async rank(get,ocid,{w,c}){const f=async q=>list((await soft(get('/ranking/overall',{date:rankDay(),ocid,...q})))?.ranking)[0],job=jobOf(c);
    const a=WORLDS.includes(w)?await f({world_name:w}):null,b=job?await f({class:job,...type(w)}):null;
    return {world:a?num(a.ranking):null,job:b?num(b.ranking):null}},
  // 하이퍼 스탯, 어빌리티 (2건)
  async stat(get,ocid){const h=await soft(get('/character/hyper-stat',{ocid})),a=await soft(get('/character/ability',{ocid}));
    return {hyper:list(h?.['hyper_stat_preset_'+num(h?.use_preset_no)]).map(x=>[text(x?.stat_type),num(x?.stat_level),text(x?.stat_increase)]).filter(x=>x[0]&&x[1]),ab:list(a?.ability_info).map(x=>[text(x?.ability_grade),text(x?.ability_value)]).filter(x=>x[1])}},
  // HEXA, 5차, 링크 스킬, 심볼, 6차·5차 스킬 그림 (7건). 코어 자료에는 그림이 없어 스킬 목록에서 이름으로 찾는다
  async skill(get,ocid){const q=p=>soft(get('/character/'+p,{ocid})),h=await q('hexamatrix'),s=await q('hexamatrix-stat'),v=await q('vmatrix'),l=await q('link-skill'),y=await q('symbol-equipment'),
      k6=await soft(get('/character/skill',{ocid,character_skill_grade:'6'})),k5=await soft(get('/character/skill',{ocid,character_skill_grade:'5'})),pic=pictures([...list(k6?.character_skill),...list(k5?.character_skill)]);
    return {hexa:list(h?.character_hexa_core_equipment).map(x=>[text(x?.hexa_core_name),num(x?.hexa_core_level),pic(x?.hexa_core_name)]).filter(x=>x[0]),
      hs:['','_2','_3','_4'].map(k=>list(s?.['character_hexa_stat_core'+k])[0]).filter(x=>text(x?.main_stat_name)).map(x=>[[text(x.main_stat_name),num(x.main_stat_level)],[text(x.sub_stat_name_1),num(x.sub_stat_level_1)],[text(x.sub_stat_name_2),num(x.sub_stat_level_2)]]),
      v:list(v?.character_v_core_equipment).map(x=>[text(x?.v_core_name),num(x?.v_core_level),pic(x?.v_core_name)]).filter(x=>x[0]),
      link:[l?.character_owned_link_skill,...list(l?.character_link_skill)].map(x=>[text(x?.skill_name),num(x?.skill_level),icon(x?.skill_icon)]).filter(x=>x[0]),
      sym:list(y?.symbol).map(x=>[text(x?.symbol_name),num(x?.symbol_level),num(x?.symbol_force),icon(x?.symbol_icon)]).filter(x=>x[0])}},
  // 공격대, 아티팩트, 챔피언 (3건). 챔피언의 닉네임은 담지 않는다
  async union(get,ocid){const r=await soft(get('/user/union-raider',{ocid})),a=await soft(get('/user/union-artifact',{ocid})),c=await soft(get('/user/union-champion',{ocid})),say=v=>list(v).map(x=>text(x?.stat??x)).filter(Boolean);
    const pre=r?.['union_raider_preset_'+num(r?.use_preset_no)],at=k=>list(r?.[k]).length?r[k]:list(pre?.[k]); // 바깥이 비어 오면 쓰는 중인 프리셋에서 읽는다
    return {raid:say(at('union_raider_stat')),occ:say(at('union_occupied_stat')),n:at('union_block').length,art:list(a?.union_artifact_effect).map(x=>[text(x?.name),num(x?.level)]).filter(x=>x[0]),champ:list(c?.union_champion).map(x=>[text(x?.champion_grade),text(x?.champion_class)]),badge:say(c?.champion_badge_total_info)}},
  // 끝난 날 k개의 레벨과 경험치 % (k건). 오늘 것은 basic에 있다
  async growth(get,ocid,{k}){const days=[];for(const date of pastDays(k)){const b=await soft(get('/character/basic',{ocid,date}));days.push([date,num(b?.character_level),num(b?.character_exp_rate)])}return {days}}
};
const rankDay=()=>kst(Date.now()-12*36e5); // 오늘 순위는 오전 9시 30분쯤 나오므로 낮 12시부터 쓴다
const type=w=>/^(에오스|핼리오스)$/.test(w)?{world_type:1}:{};
// 없어도 되는 자료가 빠지면 빈칸으로 둔다. 한도 초과와 키 문제는 그대로 알린다
const soft=p=>p.catch(e=>{if(/^(limit|key|AbortError)$/.test(e?.kind||e?.name||e))throw e;return null});
export const has=p=>Object.hasOwn(PARTS,p);
// get(주소, 입력) → 응답 또는 null. 결과가 null이면 없는 캐릭터다
export const load=(p,get,ocid,q={})=>PARTS[p](get,ocid,q);
