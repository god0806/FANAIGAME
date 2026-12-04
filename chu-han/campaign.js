window.chuYueCampaign = (() => {
  const math=window.chuYueAlgebra;
  const model=(prompt,expected,hint,explain,wrong)=>({tag:'列式破陣',prompt,expected,hint,explain,wrong,kind:'model',type:'number',labels:['方程式']});
  const simplify=(prompt,expected,hint,explain,wrong)=>({tag:'化簡破甲',prompt,expected,hint,explain,wrong,kind:'simplify',type:'number',labels:['化簡後的式子']});
  const transform=(prompt,expected,hint,explain,wrong)=>({tag:'求解制勝',prompt,expected,hint,explain,wrong,kind:'transform',type:'number',labels:['變形後的等式']});
  const expand=(...args)=>({...transform(...args),tag:'化簡破甲'});
  const solve=(prompt,x,unit,hint,explain,count=true)=>({tag:'求解制勝',prompt,values:[x],unit,count,hint,explain,kind:'solve',type:'number',labels:unit?['未知數的值','單位']:['未知數的值']});
  const verify=(prompt,left,right,hint,explain)=>({tag:'求解制勝',prompt,values:[left,right],hint,explain,kind:'verify',type:'number',labels:['代入後的左式值','代入後的右式值']});
  const choose=(tag,prompt,options,answer,hint,explain,mistakes)=>({tag,prompt,options,answer,hint,explain,mistakes,type:'multi'});
  const times='×';
  const makeSeed=()=>Math.floor(Math.random()*0x100000000);
  function draws(seed){
    if(seed===undefined)return (_min,_max,fallback)=>fallback;
    let state=seed>>>0;
    return (min,max)=>{
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return min+Math.floor((state/0x100000000)*(max-min+1));
    };
  }
  const topics=[
    ['漢中整軍','化簡','鴻門宴後，劉邦退入漢中。蕭何盤點新舊糧簿，請你把各隊的加糧、扣糧與退回量化成一行，確認軍隊有多少補給能帶出山道。','漢中糧營','漢中守將','蕭何核准出庫，在清冊上另留一欄記錄民糧。韓信拿著糧冊，開始準備北出的路線。','蕭何','漢軍糧官','strategy','謀略 +20。','分配律要乘到括號內每一項，負號也要乘進去。最後把 x 項與常數項分開合併。'],
    ['暗度陳倉','列式','韓信備妥北出路線。糧車和前哨回報了原有、增補與剩下的人數，你要先說清楚 x 代表什麼，才能寫出對得上的等式。','陳倉糧驛','楚軍糧道都尉','你把不同格式的軍報改成同一套數量關係，陳倉糧道開通。張良派信使送出過河的命令。','張良','漢軍謀士','guard','抵擋一次反擊。','先找題目要問的量和單位，再決定哪些量相加或相減，哪些量相等。'],
    ['鞏洛渡河','等量公理','漢軍與楚軍隔河對峙，載糧船必須先過浮橋。韓信請你逐步核對等式，證明兩邊每一次增減乘除都保持等量。','鞏洛渡口','楚軍渡口校尉','橋頭讓開了船道，糧袋悉數過河。你沿著送糧隊的回報，趕往日漸缺糧的滎陽。','韓信','漢軍大將','heal','兵力 +20。','將等式兩邊同減一樣的量，再同除以非零係數。答案代回原式檢查。'],
    ['滎陽解圍','應用問題','楚軍圍住滎陽，城內的屯糧要同時供應守軍與等待撤離的居民。陳平把各隊需求交給你，請你從文字軍報列式、求解並驗算。','滎陽城寨','楚軍滎陽守將','居民分批撤出，守軍也留下足夠口糧。各營得到同一份清冊後，漢軍得以向垓下會師。','陳平','漢營謀士','supply','兵力與謀略各 +10。','依序寫出未知數和單位、等式、整理過程與答案，最後確認數值符合原情境。'],
    ['垓下決戰','進階題型','兩軍集於垓下，四面楚歌漸起。你要比較兩邊都有未知數的行程與補給方案，處理括號和分數係數，算出安全撤離的時間與路程。','垓下平原','西楚霸王項羽','垓下戰事結束後，漢營按共同核對過的軍報分發糧袋，讓百姓與走散的隊伍沿同一條路返鄉。',null,null,null,null,'有分母時可將等式兩邊同乘公分母。去括號後移項，最後將分數解代回原式。']
  ];
  const signs=n=>n<0?' − '+Math.abs(n):' ＋ '+n;
  function first(k,draw) {
    const delta=draw(6,30,18+k*2), x=delta+draw(9,34,14-k), total=x+delta;
    if(k%2===0){
      const situation='原有一些箭矢，補給 '+delta+' 支後共有 '+total+' 支。';
      return [
        choose('列式破陣',situation+' 要找補給前有幾支箭，x 代表什麼？',['補給前的箭矢數（支）','新送來的箭矢數（支）','補給後的箭矢數（支）'],0,'找題目要求、而且尚未給數字的量。','設 x 為補給前的箭矢數，單位是支。',['','補給量已知，是 '+delta+' 支。','補給後的量已知，是 '+total+' 支。']),
        model(situation+' 設 x 為原有箭矢數，請列方程式。','x+'+delta+'='+total,'原有量加上補給量，等於補給後的總量。','x＋'+delta+'＝'+total+'，兩邊同減 '+delta+' 得 '+x+' 支；'+x+'＋'+delta+'＝'+total+'。')
      ];
    }
    const remaining=x-delta, situation='原有 x 名哨兵，派出 '+delta+' 名後，營地還有 '+remaining+' 名。';
    return [
      choose('列式破陣',situation+' x 的單位是什麼？',['隊','名','支'],1,'看 x 所描述的是整隊、人數，還是物品。','x 是原有哨兵的人數，單位是名。'),
      model(situation+' 請列式以求原有哨兵數。','x-'+delta+'='+remaining,'原有量扣掉派出量，才是留下的人數。','x−'+delta+'＝'+remaining+'，兩邊同加 '+delta+' 得 '+x+' 名；'+x+'−'+delta+'＝'+remaining+'。')
    ];
  }
  function second(k,draw) {
    const a=draw(3,8,3+k%3), b=draw(2,14,4+k), c=draw(1,a-1,a-1), sample=b+draw(1,7,5-b);
    const upstream=draw(1,a-1,2);
    const negative=k%2===1;
    const expression=negative?upstream+'x − '+a+'(x − '+b+')':a+'(x ＋ '+b+') − '+c+'x';
    const coef=negative?upstream-a:a-c;
    const expected=(coef===1?'x':coef===-1?'−x':coef+'x')+' ＋ '+a*b;
    const check=coef*sample+a*b;
    const context=negative?'糧站把每組扣掉 '+b+' 袋後的 '+a+' 組一起退回。軍糧淨變化記為 ':'每組 x 袋、再補 '+b+' 袋，合計 '+a+' 組，途中另調走 '+c+'x 袋。現存記為 ';
    return [
      simplify(context+expression+'。請去括號並合併同類項。',expected,
        negative?'前面的 −'+a+' 也要乘括號內的 −'+b+'。':a+' 要同時乘 x 和 '+b+'。',
        (negative?'展開為 '+upstream+'x − '+a+'x ＋ '+a*b:'展開為 '+a+'x ＋ '+a*b+' − '+c+'x')+'，合併得 '+expected+'。取 x＝'+sample+'，原式和化簡式皆為 '+check+'。',
        negative?'括號前的負係數必須乘入兩項。':'請勿漏乘括號裡的常數，最後將 x 項合併。')
    ];
  }
  function third(k,draw) {
    const x=draw(4,21,7+k), a=draw(2,8,4+k%3), b=draw(4,28,8+k), total=a*x+b;
    const eq=a+'x ＋ '+b+' ＝ '+total;
    const context='給沿岸的 '+a+' 艘渡船各裝 x 袋乾糧，另外先留 '+b+' 袋給橋工。共出庫 '+total+' 袋。';
    const steps='兩邊同減 '+b+' 得 '+a+'x＝'+a*x+'，兩邊再同除以 '+a+' 得 x＝'+x+'。';
    return [
      transform(context+' 等式為 '+eq+'。兩邊同減 '+b+' 後，寫出化簡的等式。',a+'x='+a*x,'常數消去後，左邊保留 '+a+'x。',steps,'減去 '+b+' 要同時用在等號兩邊。'),
      solve(context+' 已得 '+a+'x＝'+a*x+'。求每艘船的糧袋數。',x,'袋','將兩邊同除以 x 的係數。',steps+'代回原式：'+a+times+x+'＋'+b+'＝'+total+'。')
    ];
  }
  function fourth(k,draw) {
    if(k===2){
      const divisor=draw(2,5,4), extra=draw(2,6,3), solution=extra*divisor, total=solution+extra;
      const eq='x/'+divisor+'＋x＝x＋'+extra;
      const reduced=(divisor+1)+'x＝'+divisor+'x＋'+solution;
      const story='垓下兩條路等長。甲路全程為 x/'+divisor+'＋x 公里，乙路全程為 x＋'+extra+' 公里。';
      return [
        expand(story+' 將 '+eq+' 兩邊同乘 '+divisor+'，並化簡。',reduced,'等式兩邊的每一項都要同乘 '+divisor+'。','整理後得到 '+reduced+'。'),
        solve('由 '+reduced+' 求 x 的值，請填路程單位。',solution,'公里','等式兩邊先同減 '+divisor+'x。','兩邊同減 '+divisor+'x，得 x＝'+solution+' 公里。',false),
        verify('把 x＝'+solution+' 代回 '+eq+'，等式兩邊各是幾公里？',total,total,'先算 x/'+divisor+'，再跟 x 相加。','左式＝'+extra+'＋'+solution+'，右式＝'+solution+'＋'+extra+'，兩邊都是 '+total+' 公里。')
      ];
    }
    const x=k%2===1 ? 2*draw(3,9,(9+k)/2) : draw(4,16,9+k);
    const a=draw(3,7,3+k%2), c=draw(1,a-1,2), b=draw(2,9,2+k);
    if(k%2===1){
      const offset=2*draw(1,5,1), distance=(x+offset)/2, extra=2*distance;
      const eq='(x＋'+offset+')/2 ＋ x ＝ x ＋ '+distance;
      const context='兩隊撤離路程相同。甲隊走一段 x 公里，再走 (x＋'+offset+')/2 公里。乙隊走一段 x 公里，再走 '+distance+' 公里。';
      return [
        expand(context+' 將 '+eq+' 兩邊同乘 2 並化簡。','3x+'+offset+'=2x+'+extra,'整個等式兩邊都要乘 2，含括號外的 x 與常數。','左式變成 x＋'+offset+'＋2x，右式變成 2x＋'+extra+'。'),
        transform('從 3x＋'+offset+'＝2x＋'+extra+'，兩邊先同減 2x，再同減 '+offset+'。請寫出結果。','x='+x,'左邊只剩一個 x，右邊留下常數差。','兩邊同減 2x、同減 '+offset+'，得到 x＝'+x+'。'),
        verify('把 x＝'+x+' 代回原式 '+eq+'。兩邊各是幾公里？',x+distance,x+distance,'先算 x＋'+offset+'，再除以 2，最後加上 x。','左式＝('+x+'＋'+offset+')/2＋'+x+'＝'+(x+distance)+'，右式也等於 '+(x+distance)+' 公里。')
      ];
    }
    const d=(a-c)*x+a*b, eq=a+'(x ＋ '+b+') ＝ '+c+'x ＋ '+d;
    const context='甲隊走 '+a+' 段，每段 x 公里另繞 '+b+' 公里。乙隊走 '+c+' 段各 x 公里，另外走 '+d+' 公里。兩隊路程相同。';
    return [
      expand(context+' 將 '+eq+' 的兩邊去括號並整理。',a+'x+'+a*b+'='+c+'x+'+d,
        '用分配律整理左式，右式保留。','展開成 '+a+'x＋'+a*b+'＝'+c+'x＋'+d+'。'),
      transform('從 '+a+'x＋'+a*b+'＝'+c+'x＋'+d+'，兩邊同減 '+c+'x，再同減 '+a*b+'。請寫結果。',(a-c)+'x='+((a-c)*x),
        '先把右邊的 x 項消去，再消去左邊的常數。','兩邊同減 '+c+'x 與 '+a*b+'，得 '+(a-c)+'x＝'+(a-c)*x+'。'),
      solve(context+' 求 x 的值。',x,'公里','兩邊同除以最後剩下的 x 係數。','x＝'+x+'。代回：'+a+'('+x+'＋'+b+')＝'+(a*(x+b))+'，'+c+times+x+'＋'+d+'＝'+(c*x+d)+'。',false)
    ];
  }
  function fifth(k,draw) {
    const x=draw(4,19,8+k), numeric=x;
    const a=draw(2,7,3+k%3), b=draw(2,9,2+k), c=draw(1,12,1+k%2), total=a*(numeric+b)+c;
    const unit=k===2?'公里':k%2?'刻':'袋', count=k!==2;
    const item=k===2?'每段原計的路程':k%2?'每趟原定所需時間':'每戶原配的糧袋數';
    const situation=k===2?
      '撤離隊有 '+a+' 段路，每段按原計長度還得多走 '+b+' 公里，最後另走 '+c+' 公里到營，全程 '+total+' 公里。':
      k%2?'送糧往返 '+a+' 趟，每趟在原定時間之外多花 '+b+' 刻核帳，最後另花 '+c+' 刻點交，共 '+total+' 刻。':
      '要給 '+a+' 戶受困人家配糧，各戶在原配額上加 '+b+' 袋，另外留 '+c+' 袋給救援隊，總共 '+total+' 袋。';
    const eq=a+'(x＋'+b+')＋'+c+'＝'+total, compact=a+'x＋'+(a*b+c)+'＝'+total;
    const v=math.verification(eq);
    return [
      choose('列式破陣',situation+' x 應代表什麼？',[item+'（'+unit+'）','臨時新增的每份數量（'+unit+'）','最後總數（'+unit+'）'],0,
        '先找題目中的未知量與單位。','設 x 為'+item+'，單位為'+unit+'。'),
      model(situation+' 請列式求'+item+'。',eq,'每一組的新增量須放在括號裡，另加的總量放在括號外。',
        '原始方程式可寫成 '+eq+'。'),
      expand('將 '+eq+' 去括號並合併同類項。',compact,'用分配律把每組的新增量乘進組數。',
        '展開為 '+a+'x＋'+a*b+'＋'+c+'＝'+total+'，合併為 '+compact+'。'),
      solve(situation+' 依 '+compact+' 求'+item+'，並寫出單位。',x,unit,'等號兩邊同減 '+(a*b+c)+'，再同除以 '+a+'。',
        '兩邊同減 '+(a*b+c)+' 得 '+a+'x＝'+(numeric*a)+'，兩邊同除以 '+a+' 得 '+x+' '+unit+'。',count),
      verify('把 x＝'+x+' 代回原式 '+eq+'，分別寫出左邊和右邊的值。',v.left,v.right,'先算括號，再乘組數，最後加其他數量。',
        '左式＝'+v.left+'，右式＝'+v.right+'，兩者相等。'+(count?'答案為符合情境的整數。':'路程可用分數公里表示。'))
    ];
  }
  const phase=[second,first,third,fifth,fourth];
  function scenario(stage,k,seed){
    const draw=draws(seed);
    return phase[stage](k,draw).map(task=>{
      if(task.type!=='multi'||seed===undefined)return task;
      const indexes=task.options.map((_,i)=>i);
      for(let i=indexes.length-1;i>0;i--){
        const j=draw(0,i,i);
        [indexes[i],indexes[j]]=[indexes[j],indexes[i]];
      }
      return {...task,options:indexes.map(i=>task.options[i]),answer:indexes.indexOf(task.answer),
        mistakes:task.mistakes&&indexes.map(i=>task.mistakes[i])};
    });
  }
  const patrol=(stage,seed=makeSeed())=>{
    const tasks=scenario(stage,seed%5+5,seed);
    return tasks.find(task=>task.kind===({
      0:'simplify',1:'model',2:'transform',3:'model',4:'transform'
    }[stage]))||tasks.find(task=>task.type==='number');
  };
  const scoutTask=(stage,k,seed)=>scenario(stage,k+3,seed);
  const variants=[[0,1,2,3],[0,1,2],[0,1],[0,1],[0,1,2]];
  function battle(stage,seed=makeSeed()){
    const draw=draws(seed);
    const used=new Set();
    return variants[stage].flatMap((k,round)=>{
      let tasks;
      for(let attempt=0;attempt<12;attempt++){
        tasks=scenario(stage,k,draw(0,0xffffffff,0));
        if(!used.has(tasks[0].prompt))break;
      }
      used.add(tasks[0].prompt);
      return tasks.map((task,i)=>({...task,round:round+1,step:i+1,steps:tasks.length,
        instruction:stage<2?'讀取軍報，再完成這一步。':stage===4?'按目前階段提交答案。':'保持等號兩邊等量。'}));
    });
  }
  const chapters=topics.map(([name,topic,story,area,enemy,ending,allyName,title,skill,effect,advice],stage)=>{

    return {name,topic,story,level:'第 '+(stage+1)+' 關 · '+topic,scene:story,enemy,ending,advice,rounds:variants[stage].length,
      ally:allyName?{name:allyName,title,skill,effect,line:'這份交接帳可信。我願意隨軍師同行。'}:null,
      dialogue:[enemy,['三批糧袋都用不同方式記帳。把算式整理清楚，我才能讓糧車出營。','這兩本兵簿記的是同一支隊伍，你能列式核對嗎？','把你的等式逐步寫出來，左右兩邊都要對得上。','城裡還有人等著出城。請算清守軍與居民各需要多少補給。','暮色已深。若兩套方案能用同一個數字驗算，百姓就能沿那條路撤離。'][stage],
        '年輕軍師','請看軍報。我會把未知數、等式和結果逐步寫清楚。'],
      arena:[area,['竹柵哨線','林道倉場','蘆江浮橋','山寨城垣','垓下軍報校驗場'][stage],
        ['#536e6b','#66704e','#8396a1','#706079','#879881'][stage],['#30474c','#394437','#506b75','#474351','#546352'][stage],
        ['邊境村莊與哨站','林道、糧倉與驛站','船艦與浮橋','山道與城寨','平原與兩軍營帳'][stage]],
      questions:battle(stage)};
  });
  return {chapters,scoutTask,patrol,battle,makeSeed,draws};
})();

