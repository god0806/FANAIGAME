/* Small, articulated animal meshes for the Han camp preview. */
window.hanNaturalAnimals = (() => {
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cycle=12;
  const length=v=>Math.hypot(...v);
  const subtract=(a,b)=>a.map((n,i)=>n-b[i]);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const normalize=v=>{const size=length(v)||1;return v.map(n=>n/size);};
  const light=normalize([-.5,1,.65]);
  function surface(draw,point,color){
    const rings=5,sides=10;
    const ringsOf=Array.from({length:rings+1},(_,i)=>Array.from({length:sides},(_,j)=>{
      const t=Math.PI*i/rings, p=2*Math.PI*j/sides;
      return point(Math.sin(t)*Math.cos(p),Math.cos(t),Math.sin(t)*Math.sin(p));
    }));
    for(let i=1;i<=rings;i++)for(let j=0;j<sides;j++){
      const k=(j+1)%sides;
      const face=[ringsOf[i-1][j],ringsOf[i][j],ringsOf[i][k],ringsOf[i-1][k]];
      const normal=normalize(cross(subtract(face[2],face[0]),subtract(face[3],face[1])));
      const shade=.75+.25*Math.max(0,normal.reduce((sum,value,index)=>sum+value*light[index],0));
      draw(face,color,shade);
    }
  }
  const ball=(draw,center,radii,color)=>surface(draw,(a,b,c)=>[center[0]+a*radii[0],center[1]+b*radii[1],center[2]+c*radii[2]],color);
  function limb(draw,a,b,width,depth,color){
    const axis=normalize(subtract(b,a)), across=normalize(cross(axis,Math.abs(axis[2])>.9?[1,0,0]:[0,0,1]));
    const other=cross(across,axis), center=a.map((n,i)=>(n+b[i])*.5), half=length(subtract(a,b))*.57;
    surface(draw,(x,y,z)=>center.map((n,i)=>n+across[i]*width*x+axis[i]*half*y+other[i]*depth*z),color);
  }
  function wedge(draw,base,tip,color){
    for(let i=0;i<base.length;i++)draw([base[i],base[(i+1)%base.length],tip],color,i%2?.86:1);
  }
  function goat(draw,phase,food,gait){
    const spine=21+gait*.5;
    ball(draw,[-2,spine,0],[13,7,5.7],'#bca889');
    ball(draw,[7,spine+.8,0],[6.6,7.1,5.15],'#cab796');
    ball(draw,[-11,spine-.4,0],[5.4,6,4.6],'#ac9475');
    for(const end of [-1,1])for(const side of [-1,1]){
      const swing=gait*Math.sin(phase+((end===side)?0:Math.PI));
      const hip=[end*8,18,side*3.7], knee=[end*8+swing*2,9,side*4], hoof=[end*8+swing*4,1,side*4.1];
      limb(draw,hip,knee,1.65,1.5,'#b79e7c');
      limb(draw,knee,hoof,1,1.05,'#a48662');
      ball(draw,hoof,[1.7,1,1.2],'#493b37');
    }
    limb(draw,[-13,spine+2,0],[-17,spine+6,gait*2],1.8,1.6,'#987b60');
    const hx=15+food*5,hy=27-food*21;
    limb(draw,[8,spine+2,0],[hx,hy,0],3.3,3.2,'#c7af8b');
    ball(draw,[hx+1,hy,0],[4.15,3.65,2.65],'#d3bd98');
    ball(draw,[hx+3.35,hy-1.45,0],[2.5,1.65,2.1],'#ab8d73');
    for(const side of [-1,1]){
      limb(draw,[hx-.3,hy+1,side*1.7],[hx-2.6,hy+.5,side*4.7],.8,.5,'#a68866');
      limb(draw,[hx-.9,hy+2.7,side*1.4],[hx-2,hy+5.4,side*1.7],.76,.68,'#766354');
      limb(draw,[hx-2,hy+5.4,side*1.7],[hx-3.8,hy+6.3,side*1.8],.45,.4,'#897666');
      ball(draw,[hx+1.7,hy+.35,side*2.35],[.58,.46,.28],'#312925');
    }
    wedge(draw,[[hx+2,hy-2,1],[hx+3,hy-2,0],[hx+2,hy-2,-1]],[hx+1,hy-4.1,0],'#a9886b');
  }
  function chicken(draw,phase,food,gait){
    const bob=gait*.5*Math.sin(phase*2);
    ball(draw,[-.9,9.7+bob,0],[6.3,4.7,4],'#a86e41');
    for(const side of [-1,1]){
      ball(draw,[-2.1,9.5+bob,side*2.7],[4.5,2.5,1.65],side===1?'#b77e4d':'#95603c');
      for(let feather=0;feather<3;feather++)wedge(draw,
        [[-3,11+bob,side*3],[-.5,9+bob,side*4],[-3,8+bob,side*3.7]],
        [-6.7-feather*.55,9.8+feather*.75+bob,side*(2.8+feather*.26)],'#744a35');
      const stride=gait*Math.sin(phase+(side===1?0:Math.PI));
      const foot=[stride*2,.6+Math.max(0,stride)*.9,side*1.7];
      limb(draw,[0,7,side*1.55],foot,.46,.54,'#b7844d');
      for(const spread of [-.8,0,.8])limb(draw,foot,[foot[0]+1.45,foot[1]-.35,foot[2]+spread],.22,.24,'#bb8a57');
    }
    const hx=4.6+food*2.2,hy=14-food*9+bob;
    limb(draw,[2,10+bob,0],[hx,hy,0],2.05,2.2,'#bb8656');
    ball(draw,[hx,hy,0],[2.1,2.15,1.85],'#bb8656');
    for(const side of [-1,1])ball(draw,[hx+.65,hy+.4,side*1.51],[.38,.42,.25],'#2c251c');
    for(let i=0;i<3;i++)ball(draw,[hx-1+i*.7,hy+1.8+i*.18,0],[.6,1.05,.46],'#984f3e');
    wedge(draw,[[hx+1.3,hy-.8,0],[hx+1.3,hy-.3,1],[hx+1.3,hy+.35,0],[hx+1.3,hy-.3,-1]],[hx+3.3,hy-.65,0],'#c69451');
  }
  function pose(actor,time){
    if(calm)return {dx:0,dz:0,angle:actor.animal==='goat'?-.32:2.55,phase:0,food:0,gait:0};
    const seconds=(time*.001+(actor.animal==='goat'?0:3))%cycle;
    const progress=Math.min(1,seconds/5);
    const turn=progress*Math.PI*2;
    const radius=actor.animal==='goat'?9:7;
    const feed=seconds>6&&seconds<10.7;
    return {dx:Math.sin(turn)*radius,dz:(1-Math.cos(turn))*radius,
      angle:turn,phase:seconds*(actor.animal==='goat'?7:14),
      food:feed?(actor.animal==='goat'?Math.min(1,(seconds-6)*2,(10.7-seconds)*2)*(.93+Math.sin(time*.006)*.07):Math.pow(Math.sin((seconds-6)*7),4)):0,
      gait:seconds<5?Math.min(1,seconds*3,(5-seconds)*3):0};
  }
  return {pose,draw(actor,pose,paint){
    const run=actor.animal==='goat'?goat:chicken;
    run(paint,pose.phase,pose.food,pose.gait);
  }};
})();
