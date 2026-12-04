'use strict';
const $=id=>document.getElementById(id);
const chapters = window.chuYueCampaign.chapters;
const algebra = window.chuYueAlgebra;
window.campaignChapter = stage => chapters[stage];
const readSave = key => {
  try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; }
};
const saved = readSave('chu-yue-campaign-v1');
let adventureSave=saved.adventures||{};
const sideProgress=Array.from({length:chapters.length},(_,i)=>[1,2].includes(saved.sideProgress?.[i])?saved.sideProgress[i]:0);
let resupplyAvailable=saved.resupplyAvailable!==false;
let coins=Number.isSafeInteger(saved.coins)?Math.max(0,saved.coins):60;
let weaponBonus=[3,6].includes(saved.weaponBonus)?saved.weaponBonus:0;
let unlocked = Math.min(4, Math.max(0, Number(saved.unlocked) || 0));
let records = Array.isArray(saved.records) ? saved.records : [];
const recruited = new Set(Array.isArray(saved.recruited) ? saved.recruited.filter(i => records[i] && chapters[i]?.ally) : []);
const allyMissions = ['border-roster','forest-cart','river-load','mountain-plan'];
function canRecruit(i) {
  return Boolean(records[i] && adventureSave.quests?.[i+':'+allyMissions[i]]?.complete && !recruited.has(i));
}
function missionLabel(i) {
  const quest=window.chuYueAdventures?.chapters[i].find(item=>item.id===allyMissions[i]);
  return '完成「'+(quest?.title||'章節委託')+'」及本章主線。';
}
const assisted = new Set();
let stage=0,index=0,hp=100,mp=0,selected=[],solved=false,shield=false,borrowed=false,usedHint=false,failed=false,streak=0,cooldown=0,seconds=45,timer=null,sound=false,stats={correct:0,attempts:0,hints:0},attempted=false;
const q=()=>chapters[stage].questions[index];
function save() {
  try {
    localStorage.setItem('chu-yue-campaign-v1', JSON.stringify({
      unlocked, records, recruited:[...recruited], sideProgress, adventures:adventureSave, coins, weaponBonus, resupplyAvailable, name:$('name').value, mode:$('mode').value,
    }));
  } catch {}
}
$('name').value = saved.name ?? '';
if (saved.mode === 'challenge') $('mode').value='challenge';
function beep(ok){if(!sound)return;try{const a=new(window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=ok?600:180;g.gain.value=.04;o.start();g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.2);o.stop(a.currentTime+.2);o.onended=()=>a.close()}catch{}}
function map(){ $('chapters').innerHTML=chapters.map((c,i)=>`<button class="chapter ${i===stage?'active':''}" data-stage="${i}" ${i>unlocked?'disabled':''}><span class="num">${['壹','貳','參','肆','伍'][i]}</span><span><strong>${c.name}</strong><small>${i>unlocked?'尚未解鎖':c.level+' · '+c.topic}</small></span><span class="tick">${records[i]?'✓':''}</span></button>`).join('');document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{if(+b.dataset.stage!==stage)start(+b.dataset.stage)})}
function update(){
  $('party').textContent='同行夥伴 '+recruited.size+' / 4';
  if(typeof window.villageSync==='function')window.villageSync();
  $('hptext').textContent=hp+' / 100'; $('mptext').textContent=mp+' / 100';
  $('hpbar').style.width=hp+'%'; $('mpbar').style.width=mp+'%';
  $('enemybar').style.width=(100*(1-(index+Number(solved))/chapters[stage].questions.length))+'%';
  $('crossbow').disabled=mp<30||cooldown>0||solved||failed;
  $('shield').disabled=mp<40||shield||solved||failed;
  $('arrows').disabled=borrowed||solved||failed;
  $('progress').textContent='楚越征途 · 已完成 '+records.filter(Boolean).length+' / 5 關';
  $('selection').textContent=q().type==='multi'?(selected.length?'已選答案':'請選一項'):'可用半形或全形數字';
}
function start(s){clearInterval(timer);assisted.clear();stage=s;index=0;hp=100;mp=0;streak=0;cooldown=0;shield=false;borrowed=false;failed=false;stats={correct:0,attempts:0,hints:0};render();map()}
function render(){
  clearInterval(timer); selected=[]; solved=false; usedHint=false; attempted=false; seconds=45;
  const c=chapters[stage], t=q();
  $('chapterlabel').textContent='第 '+(stage+1)+' 關 / '+c.topic;
  $('title').textContent=c.name; $('subtitle').textContent=c.story;
  $('campaign-level').textContent=c.level; $('campaign-scene').textContent=c.scene;
  $('enemy').textContent=t.round===c.rounds?'關底軍令':'正在交鋒';
  $('enemytitle').textContent=c.enemy;
  $('round').textContent='第 '+t.round+' / '+c.rounds+' 陣 · 步驟 '+t.step+' / '+t.steps;
  $('tag').textContent=t.tag; $('instruction').textContent=t.instruction;
  $('prompt').textContent=t.prompt;
  $('context').textContent=t.type==='multi'?'辨認未知數所代表的量。':t.kind==='verify'?'分開計算等號左右兩邊。':
   t.kind==='solve'?'填入數值或 x＝數值'+(t.unit?'，並填寫單位。':'。'):t.kind==='simplify'?'把同類項合成一項。':'輸入完整等式，保留等號。';
  feedback(''); $('submit').textContent=t.tag; $('submit').disabled=false;
  if(t.type==='multi'){
    $('answers').innerHTML='<div class="options">'+t.options.map((v,i)=>'<button class="option" data-option="'+i+'" aria-pressed="false">'+v+'</button>').join('')+'</div>';
    document.querySelectorAll('[data-option]').forEach(b=>b.onclick=()=>{
      if(solved||failed)return;
      selected=[Number(b.dataset.option)];
      document.querySelectorAll('[data-option]').forEach(option=>{
        const active=selected.includes(Number(option.dataset.option));option.classList.toggle('selected',active);option.setAttribute('aria-pressed',String(active));
      });
      update();
    });
  }else{
    $('answers').innerHTML='<div class="input-answer">'+t.labels.map((label,i)=>'<label>'+label+'<input type="text" autocomplete="off" maxlength="100" id="answer'+i+'" aria-label="'+label+'"></label>').join('')+'</div>';
    document.querySelectorAll('.input-answer input').forEach(el=>el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit();}});
  }
  if(typeof battleRender==='function')battleRender(stage,index,hp,$('name').value);
  update(); tick();
  if($('mode').value==='challenge')timer=setInterval(()=>{
    if(solved||failed||window.overworldActive||$('modal').open)return;
    seconds--;tick();
    if(seconds<=0){clearInterval(timer);usedHint=true;damage('時間到。仍可完成目前步驟。 '+t.hint);$('timer').textContent='計時結束 · 完成解題';}
  },1000);
}
function tick(){$('timer').textContent=$('mode').value==='challenge'?`剩餘 ${seconds} 秒`:'研習中 · 從容思考'}
function feedback(msg,error=false){$('feedback').textContent=msg;$('feedback').className=error?'error':''}
function damage(msg){const wasGuarded=shield;if(shield){shield=false;feedback(msg+' 掩護生效，本次未損失兵力。',true)}else{hp=Math.max(0,hp-(index===chapters[stage].questions.length-1?15:10));feedback(msg,true);$('hpbar').parentElement.classList.add('shake');setTimeout(()=>$('hpbar').parentElement.classList.remove('shake'),350)}if(typeof battleAnimate==='function')battleAnimate(wasGuarded?'guard':'damage',hp===0);streak=0;beep(false);update();if(hp===0){resupplyAvailable=true;save();failed=true;clearInterval(timer);$('submit').textContent='重新整軍 →';feedback('兵力耗盡。'+q().explain+' 重新整軍後從本關第一陣再試一次。',true);update()}}
function submit(){
  if(failed){start(stage);return;}
  if(solved){if(index===chapters[stage].questions.length-1){complete();return;}index++;render();return;}
  const t=q();
  const fields=t.type==='multi'?selected:t.labels.map((_,i)=>$('answer'+i).value);
  if(!fields.length||fields.some(field=>String(field).trim()==='')){feedback('請先填完這一步的答案。',true);return;}
  const result=algebra.grade(t,fields);
  if(!attempted){stats.attempts++;if(result.ok&&!usedHint)stats.correct++;attempted=true;}
  if(!result.ok){usedHint=true;damage(result.message+' 請修正後再下令。');return;}
  solved=true;
  const final=index===chapters[stage].questions.length-1;
  if(typeof battleAnimate==='function')battleAnimate('hit',final);
  clearInterval(timer);
  streak++; mp=Math.min(100,mp+10+weaponBonus+(streak%3===0?10:0));
  cooldown=Math.max(0,cooldown-1);
  feedback((t.tag==='化簡破甲'?'敵陣失去掩護。':t.tag==='列式破陣'?'數量關係已確認。':'這一步軍令已驗明。')+' '+t.explain);
  $('submit').textContent=final?'查看本關結局':'下一步軍令';
  document.querySelectorAll('#answers button,#answers input').forEach(el=>el.disabled=true);
  beep(true);save();update();
}
function modal(html){$('modalbody').innerHTML=html;if(!$('modal').open)$('modal').showModal()}
function recruit(chapterIndex) {
  if (!canRecruit(chapterIndex)) return false;
  recruited.add(chapterIndex);
  save();
  update();
  return true;
}

function complete() {
  clearInterval(timer);
  const chapter = chapters[stage];
  const rating = Math.round(stats.correct / chapter.questions.length * 100);
  const firstClear=!records[stage];
  if(firstClear)coins+=45;
  records[stage] = {accuracy:rating, hints:stats.hints, hp};
  unlocked = Math.max(unlocked, Math.min(chapters.length-1, stage+1));
  save();
  map();
  update();
  const final = stage === chapters.length-1;
  const ally = chapter.ally;
  const offer = ally && !recruited.has(stage);
  modal(`<div class="eyebrow">${final?'楚越戰記 · 完':'楚越戰記 · 本章落幕'}</div>
    <h2>${final?'楚越停戰':chapter.name+' · 完成'}</h2><p>${chapter.ending}</p>${firstClear?'<p>首次通關獎勵：45 銅錢。</p>':''}
    <div class="report"><div><b>${rating}%</b>獨立首答正確率</div><div><b>${hp}</b>剩餘兵力</div><div><b>${stats.hints}</b>提示次數</div></div>
    ${offer?`<div class="recruit-offer"><strong>${ally.name} · ${ally.title}</strong><p>${missionLabel(stage)}</p>${canRecruit(stage)?`<p>「${ally.line}」</p><button class="primary" id="recruit-ally">邀請${ally.name}加入</button>`:'<p>完成指定任務後，可從同行名冊邀請加入。</p>'}</div>`:''}
    <button class="primary" id="continue">${final?'重遊第一章':'返回營地，展開下一章'} →</button>`);
  if (offer && canRecruit(stage)) $('recruit-ally').onclick=()=>{
    if (!recruit(stage)) return;
    $('recruit-ally').textContent=ally.name+' 已加入隊伍';
    $('recruit-ally').disabled=true;
  };
  if(final)$('continue').textContent='回到邊城營地';
  $('continue').onclick=()=>{
    $('modal').close();
    start(final?0:stage+1);
    window.villageShow?.(true);
  };
}

function useAlly(chapterIndex) {
  const ally = chapters[chapterIndex].ally;
  if (!recruited.has(chapterIndex) || assisted.has(chapterIndex) || failed || solved || window.overworldActive) return;
  if (ally.skill==='guard' && shield) return;
  if (ally.skill==='heal' && hp===100 || ally.skill==='strategy' && mp===100 || ally.skill==='supply' && hp===100 && mp===100) return;
  const beforeHP=hp, beforeMP=mp;
  if (ally.skill==='heal') hp=Math.min(100,hp+20);
  if (ally.skill==='strategy') mp=Math.min(100,mp+20);
  if (ally.skill==='supply') { hp=Math.min(100,hp+10); mp=Math.min(100,mp+10); }
  if (ally.skill==='guard') shield=true;
  assisted.add(chapterIndex);
  $('modal').close();
  const changes=[hp>beforeHP?'兵力 +'+(hp-beforeHP):'',mp>beforeMP?'謀略 +'+(mp-beforeMP):''].filter(Boolean);
  feedback(ally.name+'來援！'+(changes.join('、') || '抵擋下一次敵軍反擊。'));
  update();
}

$('party').onclick = function showParty() {
  const roster = chapters.filter(chapter=>chapter.ally).map((chapter,i)=>{
    const ally=chapter.ally;
    let action='任務待完成';
    if (canRecruit(i)) action=`<button class="primary" data-recruit="${i}">邀請加入</button>`;
    if (recruited.has(i)) {
      const unavailable=assisted.has(i)||failed||solved||window.overworldActive||
        (ally.skill==='guard' && shield)||(ally.skill==='heal' && hp===100)||
        (ally.skill==='strategy' && mp===100)||(ally.skill==='supply' && hp===100 && mp===100);
      action=`<button class="dialog-choice" data-deploy="${i}">選擇出戰</button><button class="primary" data-assist="${i}" ${unavailable?'disabled':''}>${assisted.has(i)?'本章已援助':'呼叫援助'}</button>`;
    }
    const design=window.characterDesign?.profile('ally-'+i);
    const portrait=window.characterArt?.portrait('ally-'+i)??'';
    return `<div class="party-entry"><div class="party-portrait">${portrait}</div><div class="party-identity"><b>${ally.name}</b> · ${ally.title}<small>${ally.effect}</small>${design?`<small>${design.detail}</small>`:''}${recruited.has(i)?'<small>已加入 · 可選擇出戰</small>':`<small>${missionLabel(i)}</small>`}</div><div>${action}</div></div>`;
  }).join('');
  modal('<div class="eyebrow">楚越戰記 · 同行名冊</div><h2>同行夥伴</h2><p>通關並完成指定任務後可邀請夥伴。加入後可選擇出戰，並可在每章主線戰鬥中援助一次。</p><button class="dialog-choice" id="character-gallery">查看人物圖鑑</button>'+roster);
  $('character-gallery').onclick=()=>showCharacterGallery(0);
  document.querySelectorAll('[data-recruit]').forEach(button=>button.onclick=()=>{
    if(recruit(Number(button.dataset.recruit))) showParty();
  });
  document.querySelectorAll('[data-deploy]').forEach(button=>button.onclick=()=>{
    if(window.chooseBattleLeader?.('ally-'+button.dataset.deploy)){
      $('modal').close();
      window.villageShow?.(false);
    }
  });
  document.querySelectorAll('[data-assist]').forEach(button=>button.onclick=()=>useAlly(Number(button.dataset.assist)));
};
function showCharacterGallery(selected) {
  const groups=[
    ['軍師與名將',['player','ally-0','ally-1','ally-2','ally-3']],
    ['營地與商街',['teacher','officer','villager','guard','weapons','supplies','inn']],
    ['巡兵與對手',['scout','shieldman','archer','sailor','veteran','enemy-0','enemy-1','enemy-2','enemy-3','enemy-4']],
  ];
  const cards=groups[selected][1].map(id=>{
    const profile=window.characterDesign.profile(id);
    return `<figure class="design-card">${window.characterArt.portrait(id)}<figcaption><strong>${profile.name}</strong>${profile.detail?`<small>${profile.detail}</small>`:''}</figcaption></figure>`;
  }).join('');
  const tabs=groups.map(([title],i)=>`<button class="dialog-choice" data-design-group="${i}" aria-pressed="${i===selected}">${title}</button>`).join('');
  modal(`<div class="eyebrow">楚越戰記 · 人物圖鑑</div><h2>楚越人物圖鑑</h2><div class="design-tabs">${tabs}</div><div class="design-grid">${cards}</div><button class="dialog-choice" id="back-to-party">返回同行名冊</button>`);
  document.querySelectorAll('[data-design-group]').forEach(button=>button.onclick=()=>showCharacterGallery(Number(button.dataset.designGroup)));
  $('back-to-party').onclick=()=> $('party').click();
  document.querySelector('[data-design-group][aria-pressed="true"]')?.focus();
}
$('submit').onclick=submit;$('hint').onclick=()=>{if(solved||failed)return;if(!usedHint){stats.hints++;usedHint=true}feedback('子簡提示：'+q().hint)};
$('crossbow').onclick=()=>{
  if($('crossbow').disabled)return;
  mp-=30;cooldown=3;
  if(!usedHint){stats.hints++;usedHint=true;}
  feedback('算籌助陣：'+q().explain);update();
};
$('shield').onclick=()=>{if($('shield').disabled)return;mp-=40;shield=true;seconds+=15;feedback('堅盾護陣已布下：抵擋下一次反擊；挑戰模式延長 15 秒。');tick();update()};
$('arrows').onclick=()=>{
  if(borrowed||solved||failed)return;
  const [prompt,answer,explain]=window.chuYueCampaign.patrol(stage,stage+3);
  modal('<h2>軍報校驗</h2><p>'+prompt+'</p><form id="reserve-form"><label>未知數的值 <input id="reserve-answer" maxlength="100" required></label> <button class="primary">核對</button><p id="reserve-result" role="status"></p></form>');
  $('reserve-form').onsubmit=e=>{
    e.preventDefault();
    if(borrowed)return;
    const verdict=algebra.grade({kind:'solve',values:[answer],hint:explain},[$('reserve-answer').value]);
    if(!verdict.ok){$('reserve-result').textContent=verdict.message;return;}
    borrowed=true;mp=Math.min(100,mp+15);$('modal').close();
    feedback('軍報已核對，獲得 15 點謀略。 '+explain);update();
  };
};
$('guide').onclick=()=>modal('<h2>楚越戰地手冊</h2><ol><li>到村莊探索。WASD 移動、拖曳或啟用滑鼠轉向，按 E 與附近人物對話。M 開啟全景圖，可點道路或人物自動前往。</li><li>列式破陣、化簡破甲、求解制勝。每陣有一個或多個步驟，答對後推進，答錯有提示並扣兵力。</li><li>求解可填整數、負數、分數或 x＝數值。文字題需填單位，驗算題要分別計算兩邊。</li><li>通關與指定支線都完成後，可以招募並選擇夥伴出戰。支線進度與存檔保存在此瀏覽器。</li></ol><label>模式 <select id="mobile-mode"><option value="learn">研習 · 不限時</option><option value="challenge">挑戰 · 每題 45 秒</option></select></label><p>切換模式會重新開始當前主線戰鬥。</p>');
$('journal').onclick=()=>modal('<h2>軍師手札</h2><p>設未知數及單位，再列等式。用分配律去括號並合併同類項。等式兩邊同時運算，最後代回原式驗算。</p>'+chapters.map((c,i)=>'<p><b>第 '+(i+1)+' 關 · '+c.name+'</b><br>'+(records[i]?'已完成 · 獨立首答 '+records[i].accuracy+'% · 提示 '+records[i].hints+' 次':i<=unlocked?'待挑戰':'尚未解鎖')+'</p>').join(''));
$('modal').addEventListener('change',e=>{if(e.target.id==='mobile-mode'){$('mode').value=e.target.value;save();$('modal').close();start(stage)}});$('modal').querySelector('.close').onclick=()=>$('modal').close();$('sound').onclick=()=>{sound=!sound;$('sound').textContent='音效：'+(sound?'開':'關');$('sound').setAttribute('aria-pressed',String(sound));beep(true)};$('mode').onchange=()=>{save();start(stage)};$('name').onchange=save;
window.villageGame={
 readAdventures:()=>adventureSave,
 writeAdventures(next,reward){
   adventureSave=next;
   if(reward){
     coins+=Math.max(0,Math.min(100,Number(reward.coins)||0));
     mp=Math.min(100,mp+Math.max(0,Math.min(100,Number(reward.mp)||0)));
     const gain=Math.max(0,Math.min(100,Number(reward.heal)||0));
     if(gain&&failed){const earnedMP=mp;start(stage);hp=gain;mp=earnedMP;}
     else hp=Math.min(100,hp+gain);
   }
   save();
   update();
 },
 state:()=>({hp,mp,coins,sideProgress:sideProgress[stage],weaponBonus,resupplyAvailable,chapter:chapters[stage].name,stage,cleared:records.filter(Boolean).length,
   allies:[...recruited].sort((a,b)=>a-b).map(i=>({id:'ally-'+i,name:chapters[i].ally.name})),
   
 }),
 acceptSideQuest(){
   if(sideProgress[stage]!==0)return false;
   sideProgress[stage]=1;
   save();
   update();
   return true;
 },
 solveSideQuest(answer){
   const {sideQuest}=window.chuYueWorld.layout(stage);
   if(sideProgress[stage]!==1||answer!==sideQuest.answer)return false;
   sideProgress[stage]=2;
   coins+=sideQuest.reward;
   save();
   update();
   return true;
 },
 advice:()=>chapters[stage].advice,
 grade:algebra.grade,
 patrolHit(amount) {
   const blocked=shield, before=hp;
   if (blocked) shield=false;
   else hp=Math.max(0,hp-amount);
   if(before>0&&hp===0){resupplyAvailable=true;save();}
   streak=0;
   beep(false);
   update();
   return {hp,blocked,loss:before-hp};
 },
 patrolReward() {
   const gain=Math.min(10,100-mp);
   mp+=gain;
   coins+=12;
   save();
   beep(true);
   update();
   return gain;
 },
 patrolRegroup() {
   if (hp===0 && !failed) hp=35;
   update();
 },
 buyItem(shopId,itemId) {
   const item=window.chuYueWorld.shops[shopId]?.items.find(entry=>entry.id===itemId);
   if(!item||coins<item.price||item.bonus&&weaponBonus>=item.bonus||item.heal&&hp===100)return false;
   const originalHP=hp;
   coins-=item.price;
   if(item.bonus)weaponBonus=item.bonus;
   if(item.heal){
     if(failed)start(stage);
     hp=Math.min(100,originalHP+item.heal);
   }
   save();
   update();
   return true;
 },
 heal() {
   if(!resupplyAvailable)return '首次補給已用過。兵力歸零後，才能再次向我補充兵力。';
   if(hp===100)return '目前兵力已滿。這次沒有消耗補給機會。';
   resupplyAvailable=false;
   save();
   if(failed){
     start(stage);
     return '部隊已重新整編，兵力回復 100。本關從第一陣重新開始。';
   }
   hp=100;
   update();
   return '兵力已恢復至 100！';
 }
};

start(unlocked);
