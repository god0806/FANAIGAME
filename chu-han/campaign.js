window.chuYueCampaign = (() => {
  const math=window.chuYueAlgebra;
  const model=(prompt,expected,hint,explain,wrong)=>({tag:'列式破陣',prompt,expected,hint,explain,wrong,kind:'model',type:'number',labels:['方程式']});
  const simplify=(prompt,expected,hint,explain,wrong)=>({tag:'化簡破甲',prompt,expected,hint,explain,wrong,kind:'simplify',type:'number',labels:['化簡後的式子']});
  const transform=(prompt,expected,hint,explain,wrong)=>({tag:'求解制勝',prompt,expected,hint,explain,wrong,kind:'transform',type:'number',labels:['變形後的等式']});
  const expand=(...args)=>({...transform(...args),tag:'化簡破甲'});
  const solve=(prompt,x,unit,hint,explain,count=true)=>({tag:'求解制勝',prompt,values:[x],unit,count,hint,explain,kind:'solve',type:'number',labels:unit?['未知數的值','單位']:['未知數的值']});
  const verify=(prompt,left,right,hint,explain)=>({tag:'求解制勝',prompt,values:[left,right],hint,explain,kind:'verify',type:'number',labels:['代入後的左式值','代入後的右式值']});
  const choose=(tag,prompt,options,answer,hint,explain,mistakes)=>({tag,prompt,options,answer,hint,explain,mistakes,type:'multi'});
  const minus='−', times='×';
  const topics=[
    ['邊城點兵','設未知數與列式','新任軍師抵達雲柵邊城。越軍已在外哨布陣，楚營卻有兩版兵簿。先查清箭矢與人數，才能知道哪支隊伍有餘力守村。','雲柵邊城','越軍哨長蘭辛','雲柵軍異動平息。方才追回的糧車上有一份林道調度簿，楚營交由你沿路查驗。','屈禾','邊哨斥候','guard','抵擋一次反擊。','別靠傳聞點兵。先弄清 x 代表誰的、哪一種量，再把同單位的數量寫進等式。'],
    ['糧道疑雲','分配律與合併同類項','楚軍糧車到了青樟驛，三處倉房卻照著不同的記帳法。得算清每車原有、增添和退回的糧袋，才能查出哪一批還在路上。','青樟糧驛','越軍巡糧官沅瓦','青樟驛把實收抄在同一張帳上，車隊得以分批到江津。渡口回報，浮橋有一段仍未接上。','景蘅','糧道文書','strategy','謀略 +20。','括號外的係數要乘到每一項。括號前若有減號，展開後的各項也要跟著變號。'],
    ['江渡破陣','等量公理與逐步解題','長蘆江水上漲。楚軍要把乾糧送過江，也得讓避難船能先靠岸。先算清每艘船的載量，再安排浮橋接船。','長蘆江津','越軍舟師長棠鰲','橋工接好浮橋，兩岸村民陸續渡江。你從送來的兵簿看見，盤嶂山城的補給只剩兩條路。','申浦','渡口船匠','heal','兵力 +20。','等式像天平，兩邊必須做同一件事。先消去常數，再處理 x 的係數，最後用原式驗算。'],
    ['山城攻防','兩邊含未知數與分數係數','盤嶂城內外都在缺糧。楚、越各送來一份行軍與補給方案。找出兩方案在哪個條件下相同，才有機會讓山城開門談判。','盤嶂山城','越軍山寨守將石菱','兩軍按核實的數字各自撤出山門，停戰使者循山道抵達白蘋平原。','昭絮','山徑嚮導','supply','兵力與謀略各 +10。','先去括號，把兩邊的 x 併到一側。遇到分數係數，可同乘公分母，再整理兩邊。'],
    ['楚越議和','列式、化簡、求解與驗算','楚越軍隊在白蘋原隔營相望。越使願意撤開糧道，但要求先核對要分送的糧食和撤離時間。你必須讓每一筆數字都能被雙方重算。','白蘋議和大營','越使文荃','雙方核對方程式和實收數字後，簽下停戰約定。難民經公用渡口返鄉，兩國文書各保留一份核簿。',null,null,null,null,'先寫清 x 是什麼量，再列出等式；驗算後，確認數值、單位及是否符合情境。']
  ];
  const signs=n=>n<0?' − '+Math.abs(n):' ＋ '+n;
  function first(k) {
    const delta=18+k*2, x=32+k, total=x+delta;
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
  function second(k) {
    const a=3+k%3,b=4+k,c=a-1,sample=5;
    const negative=k%2===1;
    const expression=negative?'2x − '+a+'(x − '+b+')':a+'(x ＋ '+b+') − '+c+'x';
    const coef=negative?2-a:1;
    const expected=(coef===1?'x':coef===-1?'−x':coef+'x')+' ＋ '+a*b;
    const check=coef*sample+a*b;
    const context=negative?'糧站把每組扣掉 '+b+' 袋後的 '+a+' 組一起退回。軍糧淨變化記為 ':'每組 x 袋、再補 '+b+' 袋，合計 '+a+' 組，途中另調走 '+c+'x 袋。現存記為 ';
    return [
      simplify(context+expression+'。請去括號並合併同類項。',expected,
        negative?'前面的 −'+a+' 也要乘括號內的 −'+b+'。':a+' 要同時乘 x 和 '+b+'。',
        (negative?'展開為 2x − '+a+'x ＋ '+a*b:'展開為 '+a+'x ＋ '+a*b+' − '+c+'x')+'，合併得 '+expected+'。取 x＝'+sample+'，原式和化簡式皆為 '+check+'。',
        negative?'括號前的負係數必須乘入兩項。':'請勿漏乘括號裡的常數，最後將 x 項合併。')
    ];
  }
  function third(k) {
    const x=7+k, a=4+k%3, b=8+k, total=a*x+b;
    const eq=a+'x ＋ '+b+' ＝ '+total;
    const context='給沿岸的 '+a+' 艘渡船各裝 x 袋乾糧，另外先留 '+b+' 袋給橋工。共出庫 '+total+' 袋。';
    const steps='兩邊同減 '+b+' 得 '+a+'x＝'+a*x+'，兩邊再同除以 '+a+' 得 x＝'+x+'。';
    return [
      transform(context+' 等式為 '+eq+'。兩邊同減 '+b+' 後，寫出化簡的等式。',a+'x='+a*x,'常數消去後，左邊保留 '+a+'x。',steps,'減去 '+b+' 要同時用在等號兩邊。'),
      solve(context+' 已得 '+a+'x＝'+a*x+'。求每艘船的糧袋數。',x,'袋','將兩邊同除以 x 的係數。',steps+'代回原式：'+a+times+x+'＋'+b+'＝'+total+'。')
    ];
  }
  function fourth(k) {
    const x=9+k, a=3+k%2,c=2,b=2+k;
    if(k%2===1){
      const total=x/2+b;
      const eq='x/2 ＋ '+b+' ＝ '+total;
      const context='山寨達成交接方案：原先取 x 份口糧的一半，再添 '+b+' 份，共 '+total+' 份。';
      return [
        transform(context+' '+eq+'。兩邊乘 2 並化簡。','x+'+2*b+'='+2*total,'乘 2 時也要乘到常數項。','得到 x＋'+2*b+'＝'+2*total+'；兩邊同減 '+2*b+'，得 '+x+'。'),
        solve(context+' 求原先有幾份口糧。',x,'份','等號兩邊做一樣的運算。','x＝'+x+'，代回：'+x+'/2＋'+b+'＝'+total+'。')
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
  function fifth(k) {
    const x= k===2?'7/2':String(8+k), numeric=k===2?3.5:Number(x);
    const a=k===2?4:3+k%3, b=2+k, c=1+k%2, total=a*(numeric+b)+c;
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
  const phase=[first,second,third,fourth,fifth];
  const patrol=(_stage,seed)=>{
    const a=2+seed%5, b=3+seed%7, x=seed%12+4,t=a*x+b;
    return ['越軍口簿寫著 '+a+'x＋'+b+'＝'+t+'。求 x，核對後才能通過。',x,
      '兩邊同減 '+b+'，再同除以 '+a+'，得 x＝'+x+'。代回 '+a+times+x+'＋'+b+'＝'+t+'。'];
  };
  const scoutTask=(stage,k)=>phase[stage](k+3);
  const chapters=topics.map(([name,topic,story,area,enemy,ending,allyName,title,skill,effect,advice],stage)=>{
    const rounds=(stage===0?[0,1,2]:stage===1?[0,1,2,3]:stage===2?[0,1]:stage===3?[0,1]:[0,2])
      .map((k,round)=>phase[stage](k).map((task,i,list)=>({...task,round:round+1,step:i+1,steps:list.length,
        instruction:stage<2?'讀取軍報，再完成這一步。':stage===4?'按目前階段提交答案。':'保持等號兩邊等量。'})));
    return {name,topic,story,level:'第 '+(stage+1)+' 關 · '+topic,scene:story,enemy,ending,advice,rounds:rounds.length,
      ally:allyName?{name:allyName,title,skill,effect,line:'這份交接帳可信。我願意隨軍師同行。'}:null,
      dialogue:[enemy,['雲柵的兵簿有兩本。你用哪一本證明你的人真的在這裡？','楚、越的糧簿對不上。告訴我，哪一筆記成了兩次？','你們要渡江，我們也有人要回家。先算清每一船能載多少。','兩案的行程到底差在哪裡？算得出來，我們再商量開門。','我會逐項驗算。數字合得上，我就把停戰文書交給你。'][stage],
        '年輕軍師','請看軍報。我會把未知數、等式和結果逐步寫清楚。'],
      arena:[area,['竹柵哨線','林道倉場','蘆江浮橋','山寨城垣','盟書校驗場'][stage],
        ['#536e6b','#66704e','#8396a1','#706079','#879881'][stage],['#30474c','#394437','#506b75','#474351','#546352'][stage],
        ['邊境村莊與哨站','林道、糧倉與驛站','船艦與浮橋','山道與城寨','平原與議和營帳'][stage]],
      questions:rounds.flat()};
  });
  return {chapters,scoutTask,patrol};
})();

