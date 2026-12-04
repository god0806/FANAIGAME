(() => {
  const arena=document.querySelector('.landscape');

  const repeat=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('');
  const forest=repeat(14,i=>{
    const x=i*79-20, y=180+i%4*12;
    return '<g transform="translate('+x+' '+y+')"><path d="M-10 36 0-125 13-128 14 36Z" fill="#182724"/><path d="M-66-58 3-172 64-54 31-64 82-17-74-19-31-64Z" fill="'+(i%2?'#263b33':'#20312f')+'"/></g>';
  });
  const ship=(x,y,size)=>'<g transform="translate('+x+' '+y+') scale('+size+')"><path d="M0 0h208l-32 27H28Z" fill="#28292e"/><path d="M38 0v-34h124V0M52-34v-34h95v34M93-68v-35h4v35" fill="#30373d"/><path d="m96-100 53 16-53 9Z" fill="#783d38"/><path d="M38-20h124m-111-31h95" stroke="#c18d67" stroke-opacity=".55"/></g>';
  const deck='<path d="M0 223 245 195h510l245 28v107H0Z" fill="#403932"/><g fill="none" stroke="#947452" opacity=".48">'+repeat(13,i=>'<path d="M'+(i*90-40)+' 330 '+(i*39+250)+' 195"/>')+'<path d="M0 236h1000M0 263h1000M0 302h1000"/></g>';
  const river='<path d="M0 170h1000v160H0Z" fill="#283f50"/><g class="arena-waves" fill="none" stroke="#a2c4ce" opacity=".37">'+repeat(16,i=>'<path d="M'+(i*73-80)+' '+(175+i%4*13)+'q36-11 91 0t108 0"/>')+'</g>';
  const wall='<path d="M0 229 210 172 795 172l205 55v103H0Z" fill="#54473d"/><path d="M140 190v-68h50v-19h36v19h88v-17h34v17h290v-17h36v17h85v-17h35v17h60v70Z" fill="#665d56"/><path d="M448 194v-59h104v59" fill="#312d2d"/><path d="M468 194v-43h64v43" fill="#645048"/>';
  const road='<path d="M0 241 299 196l405 2 296 47v85H0Z" fill="#4e5844"/><path d="m206 330 258-134h70l259 134Z" fill="#9c8661"/>';
  const tent=(x,c)=>'<g transform="translate('+x+' 164)"><path d="M0 57 53 0l100 4 62 53Z" fill="'+c+'"/><path d="M0 57 53 0l61 57Z" fill="#a59470"/><path d="M32 57l22-35 21 35Z" fill="#363b38"/></g>';
  const flag=(x,c,label)=>'<g transform="translate('+x+' 140)"><path d="M0 83V0" stroke="#332a23" stroke-width="5"/><path d="M3 4h58l-9 20 9 18H3Z" fill="'+c+'"/><text x="27" y="31" fill="#fff0c0" font-size="25" text-anchor="middle" font-family="serif">'+label+'</text></g>';
  const scenes=[
    forest+road+'<path d="M0 208h380v-34l21-18 21 18v37h151v-37l23-18 21 18v34h383" fill="none" stroke="#4e3c32" stroke-width="15"/>',
    forest+road+tent(52,'#7d6c48')+tent(720,'#725b47'),
    river+ship(45,182,1)+ship(288,176,.85)+ship(713,186,1.05)+deck,
    wall,
    road+tent(8,'#855248')+tent(744,'#527e7e')+'<path d="M413 202h170v16H413Z" fill="#cdc199"/>'
  ].map(scene=>scene+flag(140,'#9d483e','楚')+flag(846,'#366e79','越'));
  const backdrop=document.createElementNS('http://www.w3.org/2000/svg','svg');
  backdrop.setAttribute('class','arena-detail');
  backdrop.setAttribute('viewBox','0 0 1000 330');
  backdrop.setAttribute('preserveAspectRatio','xMidYMid slice');
  backdrop.setAttribute('aria-hidden','true');
  arena.append(backdrop);
  arena.insertAdjacentHTML('beforeend','<div class="arena-vignette" aria-hidden="true"></div><div class="arena-location"><span id="arena-area"></span><small id="arena-terrain"></small></div><div id="arena-impact" class="arena-impact" aria-hidden="true"><i></i>'+repeat(12,i=>'<b style="--angle:'+(i*30)+'deg;--travel:'+(28+i%4*12)+'px"></b>')+'</div><div class="chapter-particles" aria-hidden="true">'+repeat(22,i=>'<i style="--x:'+(i*37%101)+'%;--delay:-'+(i*.31)+'s;--duration:'+(3+i%5)+'s"></i>')+'</div>');
  let displayedStage=-1;
  const render=window.battleRender;
  const animate=window.battleAnimate;
  const impact=document.getElementById('arena-impact');
  window.battleRender=(stage,index,hp,name)=>{
    arena.classList.remove("chapter-intro");
    if(index===0){void arena.offsetWidth;arena.classList.add("chapter-intro");}
    render(stage,index,hp,name);
    document.getElementById('enemy-nameplate').textContent=window.campaignChapter(stage).enemy;
    const [area,encounter,sky,ridge,terrain]=window.campaignChapter(stage).arena;
    if(stage!==displayedStage){
      displayedStage=stage;
      arena.dataset.chapter=stage;
      backdrop.innerHTML='<rect width="1000" height="330" fill="'+sky+'"/><circle cx="735" cy="66" r="26" fill="#f4d8a8" opacity=".65"/><path d="M0 159 90 91l89 56 117-74 122 80 137-82 112 81 105-72 109 65 119-56v141H0Z" fill="'+ridge+'"/>'+scenes[stage];
    }
    arena.style.setProperty('--arena-sky',sky);
    arena.style.setProperty('--arena-ridge',ridge);
    document.getElementById('arena-area').textContent=area+' · '+encounter;
    document.getElementById('arena-terrain').textContent=terrain;
    impact.removeAttribute('data-impact');
  };
  window.battleAnimate=(action,final)=>{
    arena.classList.remove("chapter-intro");
    impact.classList.toggle("final-strike",final&&action==="hit");
    animate(action,final);
    impact.removeAttribute('data-impact');
    void impact.offsetWidth;
    impact.dataset.impact=action;
  };
})();
