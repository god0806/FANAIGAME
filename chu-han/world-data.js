window.chuYueWorld = (() => {
  const width=3000, depth=2500;
  const mechanismSeeds=Array.from({length:5},()=>window.chuYueCampaign.makeSeed());
  function mechanismDrill(stage) {
    const draw=window.chuYueCampaign.draws(mechanismSeeds[stage]);
    const a=draw(3,8), b=draw(2,12), x=draw(4,18);
    let prompt, options, answer, result;
    if(stage===0){
      answer='x−'+a*b;
      prompt='化簡 '+a+'(x−'+b+')−'+(a-1)+'x。';
      options=[answer,'x−'+b,'x＋'+a*b];
      result='展開成 '+a+'x−'+a*b+'−'+(a-1)+'x，合併得到 '+answer+'。';
    }else if(stage===1){
      const total=x+b;
      answer='x＋'+b+'＝'+total;
      prompt='原有 x 面旗，補 '+b+' 面後共有 '+total+' 面。請選出符合情境的方程式。';
      options=[answer,b+'x＝'+total,'x−'+b+'＝'+total];
      result='原有量加新增量等於總量。代入 '+x+'＋'+b+'＝'+total+'。';
    }else{
      const total=a*x+b;
      answer=x;options=[x,x+1,x+2];
      if(stage===2){
        prompt='若 '+a+'x＋'+b+'＝'+total+'，x 是多少？';
        result='兩邊同減 '+b+' 再同除以 '+a+'，得 x＝'+x+'。代入 '+a+'×'+x+'＋'+b+'＝'+total+'。';
      }else if(stage===3){
        prompt=a+' 隊各分 x 袋糧，另留 '+b+' 袋，共 '+total+' 袋。每隊幾袋？';
        result='列式 '+a+'x＋'+b+'＝'+total+'，得每隊 '+x+' 袋。代入後總量為 '+total+' 袋。';
      }else{
        const extra=(a-1)*x+a*b;
        prompt='若 '+a+'(x＋'+b+')＝x＋'+extra+'，x 是多少？';
        result='去括號後兩邊同減 x 與 '+a*b+'，求得 x＝'+x+'。代入兩式均為 '+(x+extra)+'。';
      }
    }
    for(let i=options.length-1;i>0;i--){
      const j=draw(0,i);
      [options[i],options[j]]=[options[j],options[i]];
    }
    return {prompt,options,answer,result};
  }
  const areas=[
    {name:'漢中糧營',terrain:'漢中村落、竹柵軍營、河邊哨站',shore:520,camp:[1120,815],port:1030,trees:[[170,760,620,680,46],[1690,720,520,780,35]],roofs:'#826147',grass:'#395745',water:'#37646b',sky:'#91a78d',boats:1},
    {name:'陳倉糧驛',terrain:'樟樹林道、糧倉和車馬驛站',shore:360,camp:[1380,790],port:1530,trees:[[130,660,560,750,28],[1880,650,365,710,29]],roofs:'#786047',grass:'#556143',water:'#405b60',sky:'#9ca686',boats:0},
    {name:'鞏洛渡口',terrain:'江岸、渡船、木棧橋與浮橋',shore:660,camp:[1130,955],port:1130,trees:[[160,830,550,655,42],[1680,790,515,690,30]],roofs:'#536e78',grass:'#526668',water:'#416b83',sky:'#9fb2bd',boats:5},
    {name:'滎陽城寨',terrain:'盤山石道、山寨補給處及城門',shore:295,camp:[1020,770],port:940,trees:[[150,710,480,750,32],[1600,640,655,770,32]],roofs:'#775e5f',grass:'#66544c',water:'#515d64',sky:'#a99a8d',boats:0},
    {name:'垓下平原',terrain:'垓下平原、百姓救援處與兩軍營帳',shore:570,camp:[1310,870],port:1390,trees:[[120,830,625,665,31],[1910,795,365,720,34]],roofs:'#8a7450',grass:'#63734e',water:'#546c6b',sky:'#a5b4a1',boats:0}
  ];
  const shops={
    weapons:{name:'武器店',keeper:'銅匠季鉉',items:[
      {id:'sword',name:'精鐵軍刀',price:35,bonus:3,text:'主線答對一題，多獲得 3 點謀略。'},
      {id:'blade',name:'青鋼長刀',price:75,bonus:6,text:'主線答對一題，多獲得 6 點謀略。'},
    ]},
    supplies:{name:'招募所',keeper:'招募官孟岑',intro:'我是招募官孟岑。來看看招募名冊，找到能與你同行的夥伴。',items:[
      {id:'rice',name:'軍糧飯糰',price:12,heal:20,text:'立即回復 20 點兵力。'},
      {id:'provisions',name:'行軍糧袋',price:23,heal:45,text:'立即回復 45 點兵力。'},
    ]},
    inn:{name:'草藥鋪',keeper:'藥師田艾',intro:'我是蘅艾。可以用草藥或在此休整，出營前看看兵力是否充足。',items:[
      {id:'meal',name:'初級補血藥',price:16,heal:30,text:'立即回復 30 點兵力。'},
      {id:'rest',name:'強效補血藥',price:30,heal:100,text:'兵力回復至 100。'},
    ]},
  };
  const operations=[
    [['整理漢中糧簿','化簡軍糧帳式','糧簿已合併，蕭何重填出庫數。'],['核對北出口糧','通過漢中糧哨','守卒核過簡式，讓糧車出營。','漢中糧哨']],
    [['核對陳倉軍報','將出營人數列成等式','出營和留守的人數已對清。'],['護送陳倉糧車','護送驛隊三回合','糧車通過陳倉前哨，信使已去通知渡口。','楚軍糧道巡兵',3]],
    [['渡口清船','核對守橋口令','船位打通，可以驗算橋材。','楚軍舟師盾兵'],['放出浮橋渡板','等式兩邊同做運算','渡板接好，補給船能過河。']],
    [['滎陽清點民糧','依糧單列式','城中分糧已有名冊。'],['通過滎陽外哨','核對剩餘口糧','守軍讓出一條路，居民開始撤往外營。','楚軍滎陽盾兵']],
    [['核對垓下兩路行程','化簡兩邊含未知數的等式','兩方核清各自的路程與補給。'],['查驗最後一批撤離數','整理分數係數或代回驗算','百姓沿清點過的路線撤出，兩軍在垓下對峙。']]
  ];
  // 每關的村落位置與道路連線都不同；trunk 為主營通往哪個村落，links 為村落之間的道路 [甲,乙,走法]。
  const stagePlans=[
    {settlements:[[540,1250],[1250,1390],[2090,1290],[600,1860],[1370,2010],[2250,1880]],trunk:1,
     links:[[0,1,'hvh'],[1,2,'hvh'],[0,3,'vh'],[3,4,'hvh'],[4,5,'hvh'],[2,5,'vh'],[1,4,'vh']],enc:[0,3]},
    {settlements:[[420,1500],[1000,1250],[1800,1350],[2400,1560],[900,1980],[1850,1950]],trunk:2,
     links:[[1,2,'hvh'],[0,1,'vh'],[2,3,'hvh'],[0,4,'vh'],[4,5,'hvh'],[2,5,'vh'],[3,5,'vh']],enc:[1,4]},
    {settlements:[[700,1330],[1560,1300],[2350,1450],[420,1980],[1280,1880],[2150,2020]],trunk:1,
     links:[[0,1,'hvh'],[1,2,'hv'],[0,3,'vh'],[3,4,'hvh'],[4,5,'hvh'],[1,4,'vh'],[2,5,'vh']],enc:[0,5]},
    {settlements:[[500,1400],[1100,1280],[1900,1300],[2420,1700],[760,2010],[1700,1930]],trunk:1,
     links:[[0,1,'hv'],[1,2,'hvh'],[2,3,'hv'],[0,4,'vh'],[4,5,'hvh'],[2,5,'vh'],[3,5,'hvh']],enc:[1,3]},
    {settlements:[[600,1300],[1450,1450],[2300,1280],[420,1850],[1100,2060],[2000,1960]],trunk:1,
     links:[[0,1,'hvh'],[1,2,'hvh'],[0,3,'vh'],[3,4,'hvh'],[1,5,'vh'],[4,5,'hvh'],[2,5,'vh']],enc:[0,4]},
  ];
  // 每關出場的路人都不同：第 0 關為原班人馬，其餘各關換成新的人物（名字與外觀）。
  const defaultCast={districts:['巡路斥候','江岸船夫','漢軍文書','林間嚮導','補給隊員','遠哨守軍'],
    locals:['村中信使','河岸漁民','木匠','採藥人','牧童','旅人'],encounters:['驛路行商','歇腳旅人','遠行說書人'],guard:'前線守衛'};
  const castStems=['斥候','船夫','文書','嚮導','隊員','守軍','信使','漁民','木匠','採藥人','牧童','旅人','行商','旅客','說書人'];
  const castGivens=[null,
    '沅豹 竇葭 屈菱 槐生 石多 蒲柏 薄霜 芷池 櫟子 祝葉 蜂兒 松曠 蘅曲 杜禾 濯辛',
    '楚漣 浦申 芒原 北洲 漚石 連蘆 芷燕 河萍 簷舟 白荇 葦牙 菱青 濁池 早鶯 老槳',
    '石泉 鐘戎 盤舒 陳平 力廉 隘鵲 崖雀 桂梧 竹砧 山瘦 溪芽 竹婆 荒櫨 蒸栗 盤狐',
    '白莘 蘋溪 楚稚 禾川 孟弋 越渠 夕芒 汀蓮 淮沙 霜露 柳霖 澤尾 鳧沙 薄粟 欒棠'];
  const castGuards=['前線守衛','糧驛守衛','船塢守衛','山城守衛','關隘守衛'];
  function castFor(stage){
    if(!stage)return defaultCast;
    const g=castGivens[stage].split(' '),n=castStems.map((s,i)=>s+g[i]);
    return {districts:n.slice(0,6),locals:n.slice(6,12),encounters:n.slice(12),guard:castGuards[stage]};
  }
  function layout(stage){
    const cast=castFor(stage),variant=id=>stage?id+'@'+stage:id;
    const area=areas[stage], [x,z]=area.camp;
    const merchants=[
      {id:'weapons',x:x-196,y:z-42,color:'#a35743'},
      {id:'supplies',x:x+6,y:z-118,color:'#997041'},
      {id:'inn',x:x+210,y:z-26,color:'#446c64'},
    ].map(item=>({...item,name:shops[item.id].keeper||shops[item.id].name}));
    const people=[
      {id:'teacher',x:x-292,y:z+136}, {id:'officer',x:x+131,y:z+108},
      {id:'villager',x:x+313,y:z+152}, {id:'guard',name:cast.guard,x:area.port+87,y:area.shore+79},
    ];
    const buildings=merchants.map(shop=>({x:shop.x,z:shop.y-71,w:146,d:89,h:80,roof:shop.color,shop:shop.id}));
    buildings.push(
      {x:x-364,z:z+55,w:119,d:84,h:71,roof:area.roofs},
      {x:x+327,z:z+47,w:142,d:101,h:72,roof:area.roofs},
      {x:x-353,z:z+346,w:175,d:103,h:75,roof:area.roofs},
      {x:x+137,z:z+346,w:146,d:102,h:77,roof:area.roofs},
      {x:area.port+192,z:area.shore+65,w:161,d:105,h:94,roof:area.roofs},
      {x:x-620,z:z-110,w:115,d:89,h:61,roof:area.roofs},
    );
    const harbor=[{x:area.port-38,z:area.shore-225,w:76,d:247}];
    const boats=[];
    for(let i=0;i<area.boats;i++) {
      const side=i%2?1:-1, offset=Math.floor(i/2);
      const boat={x:area.port+side*(121+offset*180),z:area.shore-151-offset*88,w:i===0?102:109,d:182+i*9,fire:false};
      boats.push(boat);
      if(i<2) {
        harbor.push({x:Math.min(boat.x,area.port),z:boat.z-19,w:Math.abs(boat.x-area.port),d:38});
        harbor.push({x:boat.x-boat.w*.36,z:boat.z-boat.d*.3,w:boat.w*.72,d:boat.d*.6});
      }
    }
    const routes=[
      [[x-410,z+233],[x-95,z+238]], [[x+230,z+252],[x+554,z+251]],
      [[x+435,z+108],[x+454,z+224]], [[x-126,z+365],[x-103,z+584]],
      [[x+245,z+389],[x+473,z+484]], [[area.port-405,area.shore+104],[area.port-168,area.shore+108]],
    ];
    const landmark={kind:['outpost','hall','shipyard','fort','hall'][stage],
      x:area.port-259,z:area.shore+88,w:[128,154,95,142,172][stage],d:stage===4?87:68};
    let seed=stage+451;
    const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    const treeModels=[];
    for(const [left,top,w,d,count] of area.trees){
      for(let i=0;i<count;i++){
        const tx=left+random()*w,tz=top+random()*d;
        if(Math.abs(tz-z-24)<70||Math.abs(tx-x)<100||buildings.some(b=>Math.abs(b.x-tx)<b.w/2+42&&Math.abs(b.z-tz)<b.d/2+42))continue;
        treeModels.push({x:tx,z:tz,size:60+random()*69,type:i%2});
      }
    }
    const districts=[
      ['風口前哨','柳灣取水處','竹簡驛','青鴉谷','靠山屯','松壘站'],
      ['樟谷哨所','林橋客棧','北岔簿房','陳倉車道','樟木糧倉','老根站'],
      ['鞏洛岸哨','苧麻渡','榫木工坊','江心瞭望臺','東埠補給處','蘆港船塢'],
      ['滎陽山隘','桂石井','山城文書處','盤山歧路','高岩糧站','山寨關門'],
      ['垓下尋親棚','兩岸公渡','漢營書案','撤離大帳','垓下糧倉','楚使議帳']
    ][stage];
    const sideStories=[
      ['竹柵遺冊','村口兵簿','信使拾到一份記錄，請你核對缺頁的等式。'],
      ['樟倉的散袋','糧簿核算臺','糧站想把有括號的帳寫成一行。'],
      ['濕透的渡冊','江岸記數牌','渡冊有半頁濕了，先算回每船的裝載量。'],
      ['滎陽路牌','城門量路尺','兩條路在同一張圖上，請算出共同的段長。'],
      ['公渡的臨時糧簿','垓下救援桌','先清點總量，讓居民按領糧名冊渡江。'],
    ];
    const [title,mechanism,greeting]=sideStories[[1,0,2,4,3][stage]];
    const sideQuest={title,mechanism,greeting,...mechanismDrill(stage),reward:30};
    const animals=[];
    const campPreview=stage===0?[
      {id:'xiao-he',kind:'ally-0',name:'蕭何',role:'漢軍糧官',x:x-67,y:z-100,heading:.58,
        lines:['軍師，出山前得先清點糧袋。每一筆添糧和退糧，都該照原數寫進糧簿。','到帳案核對時，記得把括號外的數乘進每一項。同類項整理完，我們就知道糧車可帶走多少。']},
      {id:'camp-goat',animal:'goat',natural:true,x:x+48,y:z-82},
      {id:'camp-chicken',animal:'chicken',natural:true,x:x+82,y:z-50}
    ]:[];
    if(campPreview.length){people.push(campPreview[0]);animals.push(...campPreview.slice(1));}
    const plan=stagePlans[stage],settlements=plan.settlements;
    const residents=[
      ['巡路斥候','scout','我沿這條路巡查。遇見楚軍，先拉開距離，或利用地形避開追擊。'],
      ['江岸船夫','sailor','江水深，只有棧橋和甲板能通行。要回主營，沿小地圖的道路走。'],
      ['漢軍文書','officer','各處的軍報都會送回主營。準備好後，按「前往戰場」可走向目前任務。'],
      ['林間嚮導','villager','林道旁的屋舍可以當地標。趕路時按住 Shift 跑步。'],
      ['補給隊員','supplies','此處存放軍糧。買糧或招募夥伴，可找漢營的招募官孟岑。'],
      ['遠哨守軍','shieldman','這是本區外圍哨站。想知道本章戰況，我可以把軍情說給你聽。'],
    ];
    settlements.forEach(([px,pz],i)=>{
      const [name,kind,message]=residents[i];
      people.push({id:'district-'+i,name:cast.districts[i],kind:variant('district-'+i),x:px,y:pz,role:districts[i],lines:[message]});
      people.push({id:'local-'+i,name:cast.locals[i],kind:variant('local-'+i),x:px+58,y:pz+91,role:districts[i],lines:['我住在'+districts[i]+'。沿路可找到其他居民和漢軍哨站。'],quest:i===0});
      animals.push({id:'animal-'+i+'-goat',animal:'goat',x:px-100,y:pz+130},{id:'animal-'+i+'-chicken',animal:'chicken',x:px+112,y:pz+151});
      routes.push([[px-185,pz+245],[px+135,pz+245]]);
      buildings.push({x:px-82,z:pz-58,w:100,d:78,h:66,roof:area.roofs},{x:px+89,z:pz-66,w:119,d:85,h:77,roof:area.roofs});
      for(let tree=0;tree<11;tree++){
        const angle=tree*Math.PI*2/11;
        treeModels.push({x:px+Math.cos(angle)*205,z:pz+Math.sin(angle)*172,size:65+random()*47,type:tree%2});
      }
    });
    Object.assign(sideQuest,{id:'side-device',x:settlements[0][0]+160,y:settlements[0][1]+200,name:mechanism,role:'支線機關',device:true});
    const hubOf=k=>[settlements[k][0],settlements[k][1]+62];
    const route=(a,b,mode)=>{
      const [ax,ay]=hubOf(a),[bx,by]=hubOf(b),mx=(ax+bx)/2,my=(ay+by)/2;
      return {hv:[[ax,ay],[bx,ay],[bx,by]],vh:[[ax,ay],[ax,by],[bx,by]],hvh:[[ax,ay],[mx,ay],[mx,by],[bx,by]],vhv:[[ax,ay],[ax,my],[bx,my],[bx,by]]}[mode];
    };
    const [trunkX,trunkY]=hubOf(plan.trunk),turn=z+305;
    const linkRoads=plan.links.map(([a,b,mode])=>route(a,b,mode));
    const roads=[
      [[x,z],[x,z+60],[x,turn],[trunkX,turn],[trunkX,trunkY]],
      ...linkRoads,
      [hubOf(0),[settlements[0][0]+160,hubOf(0)[1]],[settlements[0][0]+160,settlements[0][1]+200]],
    ];
    const spurOn=poly=>{
      let best=[0,1];
      for(let k=1;k<poly.length;k++){const len=Math.hypot(poly[k][0]-poly[k-1][0],poly[k][1]-poly[k-1][1]);if(len>best[0])best=[len,k];}
      const a=poly[best[1]-1],b=poly[best[1]],mx=Math.round((a[0]+b[0])/2),mz=Math.round((a[1]+b[1])/2);
      return Math.abs(b[0]-a[0])>=Math.abs(b[1]-a[1])?[[mx,mz],[mx,mz+95]]:[[mx,mz],[mx+95,mz]];
    };
    const spurs=plan.enc.map(k=>spurOn(linkRoads[k]));
    const missionPaths=[
      [[[x,z-28],[x+105,z-100],[x+128,z-170],[x+65,z-220],[x-45,z-235],[x-110,z-295]]],
      [Array.from({length:9},(_,i)=>[x+Math.sin(i*Math.PI/4)*158,z+Math.cos(i*Math.PI/4)*158-245])],
      [[[area.port,area.shore+42],[area.port,area.shore-365]],[[area.port-240,area.shore-186],[area.port+240,area.shore-186]]],
      [Array.from({length:13},(_,i)=>[x+Math.sin(i*Math.PI/6)*128,z-250+Math.cos(i*Math.PI/6)*128])],
      [[[x,z+6],[x,z-170],[x-147,z-264]],[[x,z-170],[x+160,z-275]]],
    ][stage];
    if(stage===1)for(const [px,pz] of missionPaths[0])if(pz<area.shore+28)harbor.push({x:px-67,z:pz-67,w:134,d:134});
    if(stage===2)harbor.push({x:area.port-43,z:area.shore-365,w:86,d:400},{x:area.port-240,z:area.shore-219,w:480,d:66});

    const points=[[missionPaths[0][2],missionPaths[0].at(-1)],[missionPaths[0][6],missionPaths[0][2]],[[area.port-154,area.shore-186],[area.port,area.shore-186]],[missionPaths[0][3],missionPaths[0][7]],[missionPaths[0][1],missionPaths[1]?.[1]]][stage];
    const objectives=operations[stage].map(([title,action,result,enemy,rounds],i)=>({title,action,result,enemy,rounds,x:points[i][0],y:points[i][1]}));
    const cliffs=(stage===0||stage===3)?missionPaths[0].slice(1,-1).flatMap(([px,pz],i)=>[-1,1].map(side=>({x:px+side*(94+i%2*10),z:pz,w:47,d:42,h:90+i*13}))):[];
    const roadWidth=64,hub=[x,z+60];
    // Short side streets connect services to the district loop. All are visible terrain.
    for(const n of [...people.slice(0,4),...merchants,...campPreview])roads.push([hub,[n.x,n.y]]);
    for(const path of missionPaths){
      const first=path[0];
      if(first[1]>=area.shore)roads.push([hub,first]);
      else roads.push([hub,[area.port,area.shore+40],[area.port,first[1]],first]);
    }
    settlements.forEach(([px,pz],i)=>{
      const h=[px,pz+62];
      for(const n of people.filter(n=>n.id==='district-'+i||n.id==='local-'+i))roads.push([h,[n.x,n.y]]);
      for(const a of animals.filter(a=>a.id.startsWith('animal-'+i+'-')))roads.push([h,[a.x,h[1]],[a.x,a.y]]);
    });
    const encounters=[
      {id:'encounter-0',x:x-110,y:z+170,name:cast.encounters[0],kind:variant('encounter-0'),encounter:0,role:'驛路奇遇'},
      {id:'encounter-1',x:spurs[0][1][0],y:spurs[0][1][1],name:cast.encounters[1],kind:variant('encounter-1'),encounter:1,role:'驛路奇遇'},
      {id:'encounter-2',x:spurs[1][1][0],y:spurs[1][1][1],name:cast.encounters[2],kind:variant('encounter-2'),encounter:2,role:'驛路奇遇'}
    ];
    roads.push([hub,[encounters[0].x,encounters[0].y]],...spurs);
    const allPaths=[...roads,...missionPaths];
    const pointDistance=(px,pz,a,b)=>{
      const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz||1)));
      return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t);
    };
    const touchesRoad=(px,pz,margin=roadWidth/2)=>allPaths.some(path=>path.some((b,i)=>i&&pointDistance(px,pz,path[i-1],b)<margin));
    function crossesBuilding(b,pad=40){
      return allPaths.some(path=>path.some((end,i)=>{
        if(!i)return false;
        const start=path[i-1];let low=0,high=1;
        for(const [origin,delta,center,radius] of [[start[0],end[0]-start[0],b.x,b.w/2+pad],[start[1],end[1]-start[1],b.z,b.d/2+pad]]){
          if(!delta){if(Math.abs(origin-center)>=radius)return false;continue;}
          const a=(center-radius-origin)/delta,c=(center+radius-origin)/delta;
          low=Math.max(low,Math.min(a,c));high=Math.min(high,Math.max(a,c));
        }
        return low<high;
      }));
    }
    for(let i=cliffs.length-1;i>=0;i--){
      if(!crossesBuilding(cliffs[i]))continue;
      const original=cliffs[i],shifted=[-160,160,-240,240].map(dx=>({...original,x:original.x+dx})).find(c=>!crossesBuilding(c));
      if(shifted)cliffs[i]=shifted;else cliffs.splice(i,1);
    }
    const protectedPoints=[...people,...merchants,...animals,...encounters,sideQuest,...objectives];
    const occupied=(px,pz,r=30)=>buildings.some(b=>Math.abs(b.x-px)<b.w/2+r&&Math.abs(b.z-pz)<b.d/2+r)||protectedPoints.some(n=>Math.hypot(n.x-px,n.y-pz)<r+28)||Math.hypot(landmark.x-px,landmark.z-pz)<130;
    // Move roadside houses back from the carriageway instead of hiding the road under them.
    const placed=[];
    for(const b of buildings){
      const original={...b};let chosen=null;
      for(const [dx,dz] of [[0,0],[0,-80],[-110,0],[110,0],[0,120],[-140,-100],[140,-100],[-160,130],[160,130],[0,-200]]){
        const candidate={...original,x:original.x+dx,z:original.z+dz};
        if(candidate.x<90||candidate.x>width-90||candidate.z<area.shore+70||candidate.z>depth-90||crossesBuilding(candidate))continue;
        if(placed.some(p=>Math.abs(p.x-candidate.x)<(p.w+candidate.w)/2+18&&Math.abs(p.z-candidate.z)<(p.d+candidate.d)/2+18))continue;
        if(protectedPoints.some(n=>Math.abs(n.x-candidate.x)<candidate.w/2+30&&Math.abs(n.y-candidate.z)<candidate.d/2+30))continue;
        chosen=candidate;break;
      }
      if(chosen)placed.push(chosen);
    }
    buildings.splice(0,buildings.length,...placed);
    if(crossesBuilding(landmark)){
      const original={...landmark};
      for(const [dx,dz] of [[-180,0],[-200,150],[-300,160],[200,180]]){
        const candidate={...original,x:original.x+dx,z:original.z+dz};
        if(candidate.x>100&&candidate.z>area.shore+80&&!crossesBuilding(candidate)){Object.assign(landmark,candidate);break;}
      }
    }
    for(let i=treeModels.length-1;i>=0;i--){
      const t=treeModels[i];if(t.x>width-30||t.z>depth-30||touchesRoad(t.x,t.z,52)||occupied(t.x,t.z,18))treeModels.splice(i,1);
    }
    for(let i=0;i<140;i++){
      const px=140+random()*(width-280),pz=area.shore+160+random()*(depth-area.shore-300);
      if(!touchesRoad(px,pz,83)&&!occupied(px,pz,65))treeModels.push({x:px,z:pz,size:54+random()*48,type:i%2});
    }
    const decorations=[];
    for(const [px,pz] of settlements){
      for(const side of [-1,1]){
        const b={x:px+side*168,z:pz+265,w:100,d:76,h:62,roof:area.roofs};
        if(b.z<depth-80&&!crossesBuilding(b)&&!occupied(b.x,b.z,85))buildings.push(b);
      }
      for(const [dx,dz,kind] of [[-158,80,'stall'],[152,88,'lantern'],[-58,196,'garden'],[165,-145,'crates']]){
        const px2=px+dx,pz2=pz+dz;
        if(!touchesRoad(px2,pz2,44)&&!occupied(px2,pz2,16))decorations.push({x:px2,z:pz2,kind});
      }
    }
    const seenDecorations=new Set();
    for(const path of roads)for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(let t=70;t<length;t+=160){
        const side=i%2?1:-1,px=a[0]+(b[0]-a[0])*t/length+(b[1]-a[1])/length*55*side,pz=a[1]+(b[1]-a[1])*t/length-(b[0]-a[0])/length*55*side;
        const key=Math.round(px/70)+','+Math.round(pz/70);
        if(pz>area.shore+20&&!seenDecorations.has(key)&&!touchesRoad(px,pz,42)&&!occupied(px,pz,16)){
          decorations.push({x:px,z:pz,kind:decorations.length%3?'lantern':'crates'});seenDecorations.add(key);
        }
      }
    }
    // Plank connectors keep the visible route continuous over water.
    for(const path of allPaths)for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(let t=0;t<=length;t+=24){
        const px=a[0]+(b[0]-a[0])*t/(length||1),pz=a[1]+(b[1]-a[1])*t/(length||1);
        if(pz<area.shore+12&&!harbor.some(d=>px>d.x+24&&px<d.x+d.w-24&&pz>d.z+24&&pz<d.z+d.d-24))harbor.push({x:px-38,z:pz-38,w:76,d:76});
      }
    }
    routes.length=0;
    for(const path of roads)for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(length<120)continue;
      const from=[a[0]+(b[0]-a[0])*.25,a[1]+(b[1]-a[1])*.25],to=[a[0]+(b[0]-a[0])*.75,a[1]+(b[1]-a[1])*.75];
      if(Math.hypot(from[0]-x,from[1]-z)<230||Math.hypot(to[0]-x,to[1]-z)<230)continue;
      if(protectedPoints.some(n=>pointDistance(n.x,n.y,from,to)<58))continue;
      routes.push([from,to]);
    }
    return {...area,sideQuest,animals,roads,roadWidth,layoutVersion:4,encounters,decorations,missionPaths,objectives,cliffs,width,depth,spawn:{x,y:z},people,merchants,buildings,boats,harbor,routes,landmark,treeModels};
  }
  return {layout,shops,castFor,defaultCast};
})();

