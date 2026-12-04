(() => {
  const troops = [
    {name:'越軍斥候',kind:'scout',speed:56,attack:4},
    {name:'越軍刀盾兵',kind:'guard',speed:38,attack:6},
    {name:'越軍弓手',kind:'archer',speed:46,attack:5},
    {name:'越營水軍',kind:'sailor',speed:51,attack:6},
    {name:'越軍驍將',kind:'veteran',speed:39,attack:8},
    {name:'越軍長槍兵',kind:'spearman',speed:42,attack:6},
    {name:'越營游擊兵',kind:'raider',speed:60,attack:5},
    {name:'越軍山寨衛',kind:'fireguard',speed:36,attack:8},
  ];
  const rosters = [[0,2,5],[6,1,2,0],[3,5,2,1],[7,4,5,2],[4,6,1,5]];
  const stageTitles=['雲柵','青樟','長蘆','盤嶂','白蘋'];
  const random=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
  function question(stage) {
    return window.chuYueCampaign.patrol(stage,Math.floor(Math.random()*150));
  }

  window.createPatrols = ({map, routes, canStand, clearSegment, anchor, freeze, retreat, resume, roadAllowed=()=>true, safeZone=()=>false}) => {
    const markers=document.createElement('div');
    markers.className='patrol-markers';
    markers.setAttribute('aria-hidden','true');
    map.append(markers);
    const dialog=document.createElement('dialog');
    dialog.className='patrol-dialog';
    dialog.setAttribute('aria-labelledby','patrol-title');
    dialog.innerHTML=`<div class="eyebrow">楚越軍情 · 巡邏突襲</div><h2 id="patrol-title"></h2>
      <div class="patrol-arena"><div class="patrol-hero"></div><span>對陣</span><div class="patrol-foe"></div></div>
      <div class="patrol-health">兵力 <strong></strong></div>
      <p class="patrol-feedback" role="status"></p>
      <form class="patrol-form"><label for="patrol-answer">算出軍令，反擊敵兵</label><p class="patrol-expression"></p>
        <div class="patrol-actions"><input id="patrol-answer" autocomplete="off" maxlength="28" placeholder="整數、分數或 x＝數值"><button class="primary" type="submit">確認反擊</button></div></form>
      <button class="patrol-exit" type="button">撤回營地</button>`;
    document.body.append(dialog);
    const find=selector=>dialog.querySelector(selector);
    const form=find('form'), input=find('input'), exit=find('.patrol-exit');
    const message=find('.patrol-feedback');
    const byStage=new Map();
    let stage=-1, enemies=[], active=null, delay=0;
    function roadSegment(from,x,y){
      if(safeZone(x,y)||!clearSegment(from,x,y))return false;
      const steps=Math.max(1,Math.ceil(Math.hypot(x-from.x,y-from.y)/8));
      for(let i=1;i<=steps;i++)if(!roadAllowed(from.x+(x-from.x)*i/steps,from.y+(y-from.y)*i/steps))return false;
      return true;
    }

    function enter(nextStage, position) {
      if(stage===nextStage)return;
      stage=nextStage;
      if(!byStage.has(stage)) {
        const paths=[...routes()];
        const count=stage<3?6:8;
        const spawned=[];
        while(paths.length && spawned.length<count) {
          const [path]=paths.splice(random(0,paths.length-1),1);
          const [from,to]=path;
          const spawn=[Math.random(),.5,.25,.75].map(phase=>({
            x:from[0]+(to[0]-from[0])*phase,y:from[1]+(to[1]-from[1])*phase,
          })).find(point=>canStand(point.x,point.y)&&roadAllowed(point.x,point.y)&&!safeZone(point.x,point.y));
          if(!spawn)continue;
          const {x,y}=spawn;
          const available=rosters[stage];
          const troop=troops[available[spawned.length%available.length]];
          spawned.push({...troop,name:stageTitles[stage]+' · '+troop.name,id:'patrol-'+spawned.length,x,y,path,target:random(0,1),walking:true});
        }
        byStage.set(stage,spawned);
      }
      enemies=byStage.get(stage);
      // Give the player time to orient if a saved position is close to a new patrol.
      delay=enemies.some(enemy=>Math.hypot(enemy.x-position.x,enemy.y-position.y)<55)?2:0.5;
      markers.replaceChildren();
      for(const enemy of enemies) {
        const marker=document.createElement('div');
        marker.className='patrol-marker';
        const label=document.createElement('span');
        label.textContent=enemy.name;
        marker.append(label);
        markers.append(marker);
        enemy.marker=marker;
      }
    }

    function attack(opening) {
      const result=window.villageGame.patrolHit(active.enemy.attack);
      find('.patrol-health strong').textContent=result.hp+' / 100';
      message.textContent=opening?`${active.enemy.name}先發突襲！`:'反擊落空，敵兵再次進攻！';
      message.textContent+=result.blocked?'掩護擋下這一擊。':`兵力 −${result.loss}。`;
      if(!opening)message.textContent+=active.drill[2];
      dialog.classList.remove('patrol-strike');
      void dialog.offsetWidth;
      dialog.classList.add('patrol-strike');
      active.foeModel?.strike();
      if(result.hp===0) {
        message.textContent+='部隊需要撤回營地整補。';
        form.hidden=true;
        exit.focus();
      }
    }

    function engage(enemy,objective) {
      freeze();
      active={enemy,objective,round:1,drill:question(stage),won:false};
      find('h2').textContent=enemy.name+'來襲';
      const leader=window.currentBattleLeader();
      const visible=()=>dialog.open;
      active.heroModel=window.mountPatrolFighter(find('.patrol-hero'),leader,window.characterDesign.profile(leader).name,1,visible);
      active.foeModel=window.mountPatrolFighter(find('.patrol-foe'),window.characterDesign.key(enemy),enemy.name,-1,visible);
      find('.patrol-expression').textContent=active.drill[0];
      dialog.classList.remove('patrol-won');
      form.hidden=false;
      input.value='';
      exit.textContent='撤回營地';
      dialog.showModal();
      if(objective?.rounds>1){
        find('.patrol-health strong').textContent=window.villageGame.state().hp+' / 100';
        message.textContent='護衛 1 / '+objective.rounds+' · 答錯須重新挑戰護送任務。';
      }else attack(true);
      if(!form.hidden)input.focus();
    }

    function finish() {
      if(!active)return;
      const won=active.won;
      active.heroModel?.stop();
      active.foeModel?.stop();
      active=null;
      delay=4;
      dialog.close();
      if(won)resume();else {
        window.villageGame.patrolRegroup();
        retreat();
      }
    }

    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!active||active.won||form.hidden)return;
      if(!input.value.trim()){message.textContent='請填寫未知數的值。';return;}
      const verdict=window.chuYueAlgebra.grade({kind:'solve',values:[active.drill[1]],hint:active.drill[2]},[input.value]);
      if(!verdict.ok){
        attack(false);
        message.textContent+=' '+verdict.message;
        if(active.objective?.rounds>1){
          message.textContent+=' 運糧隊已停下，請重新挑戰護送任務。';
          form.hidden=true;
          exit.textContent='重新整隊';
          exit.focus();
        }else input.select();
        return;
      }
      if(active.round<(active.objective?.rounds??1)){
        active.round++;
        active.drill=question(stage);
        find('.patrol-expression').textContent=active.drill[0];
        message.textContent='護衛 '+active.round+' / '+active.objective.rounds;
        input.value='';
        active.heroModel?.strike();
        return;
      }
      active.won=true;
      if(active.objective)active.objective.complete();
      else {
        active.enemy.marker.remove();
        enemies.splice(enemies.indexOf(active.enemy),1);
      }
      const gain=window.villageGame.patrolReward();
      dialog.classList.add('patrol-won');
      active.heroModel?.strike();
      message.textContent=`已擊退${active.enemy.name}。銅錢 +12。`+(gain?`謀略 +${gain}。`:'謀略已滿。')+(' '+active.drill[2]);
      form.hidden=true;
      exit.textContent='繼續探索';
      exit.focus();
    });
    exit.addEventListener('click',finish);
    dialog.addEventListener('cancel',event=>{event.preventDefault();finish();});

    function step(dt,position,hp) {
      if(active)return;
      delay=Math.max(0,delay-dt);
      for(const enemy of enemies){
        const range=Math.hypot(enemy.x-position.x,enemy.y-position.y);
        const alertRange=enemy.pursuing?190:145;
        enemy.pursuing=hp>0&&delay===0&&range<=alertRange&&roadSegment(enemy,position.x,position.y);
        enemy.marker.classList.toggle('pursuing',enemy.pursuing);
        if(enemy.pursuing&&range<=34){engage(enemy);break;}

        const [targetX,targetY]=enemy.pursuing?[position.x,position.y]:enemy.path[enemy.target];
        const dx=targetX-enemy.x,dy=targetY-enemy.y,distance=Math.hypot(dx,dy);
        if(distance<2){
          if(!enemy.pursuing)enemy.target=1-enemy.target;
          continue;
        }
        const speed=enemy.pursuing?enemy.speed+65:enemy.speed;
        const travel=Math.min(speed*dt,distance);
        const x=enemy.x+dx/distance*travel,y=enemy.y+dy/distance*travel;
        if(roadSegment(enemy,x,y)){
          enemy.x=x;
          enemy.y=y;
          enemy.heading=Math.atan2(dx,dy);
          if(enemy.pursuing&&Math.hypot(x-position.x,y-position.y)<=34){engage(enemy);break;}
        }else if(!enemy.pursuing)enemy.target=1-enemy.target;
      }
    }
    return {enter,step,challenge:(name,rounds,complete)=>engage({name,kind:'guard',attack:6},{rounds,complete}),actors:()=>enemies,draw:()=>enemies.forEach(enemy=>anchor(enemy.marker,enemy)),isOpen:()=>dialog.open};
  };
})();


