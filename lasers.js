/* Light play • the host owns the clock, shortcut routing, sound and stage. */
window.createLightPlay = function createLightPlay({root, announce, ping, exit}) {
  const tools = [
    ['Twin rays', 'Two parallel streaks', 'M4 15 15 4m-6 16L20 9M3 18h3v3m11-18v3h3'],
    ['Prism', 'A fan of short rays', 'm4 20 4-15M4 20 18 6M4 20l15-4M11 4h2M20 10v2'],
    ['Moonbeam', 'Pierce a whole line', 'M3 21 20 4M8 20 20 8M4 16 16 4'],
    ['Ripple', 'A ring of light', 'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M2 12a10 10 0 0 1 10-10M22 12a10 10 0 0 1-10 10'],
    ['Fireflies', 'Seek nearby wisps', 'M3 19Q3 6 15 5M6 21Q7 12 19 11M16 5a2 2 0 1 1 4 0 2 2 0 1 1-4 0M12 20q2-4 8-3'],
    ['Dewdrops', 'Floating light traps', 'M13 15a5 5 0 1 1-10 0 5 5 0 1 1 10 0M21 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 19a1.5 1.5 0 1 1 3 0 1.5 1.5 0 1 1-3 0'],
    ['Echo', 'Three timed pulses', 'M2 12h3l2-9 4 18 3-16 3 13 2-6h3'],
    ['Aurora', 'Chain wisps together', 'M4 8 12 3l8 5v9l-8 4-8-4ZM4 8l16 9M20 8 4 17M12 3v18']
  ];
  const svg = path => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
  const unlockAt = i => Math.max(0, (i - 2) * 10);
  const find = selector => root.querySelector(selector);
  const keyName = 'dms5.light-play.v1';
  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const rand = (a, b) => a + Math.random() * (b - a);
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const violet = '#cfb9ff', ice = '#c6eaff', pearl = '#fffaff';
  const colors = [violet, ice, '#e2cbff', '#fff8dc', '#e4c9ff', '#a7d7ff', '#c6c4ff', '#f3b4df'];
  const pos = (x,y) => ({x,y});
  const read = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
  let memory;
  try { memory = JSON.parse(localStorage.getItem(keyName)); } catch {}
  let total = read(memory?.total), best = read(memory?.best), tool = Math.min(7,read(memory?.tool));
  if (unlockAt(tool) > total) tool = 0;
  function persist(){
    try { localStorage.setItem(keyName, JSON.stringify({total,best,tool})); } catch {}
  }
  let active=false, frozen=false, picker=false, score=0, width=0, height=0, dpr=0;
  let time=0, lastClock=null, chargeFrom=null, pointer=null, heldKey=null, shotAt=-2;
  let pad=110, hand=false, cursor=pos(0,0), guide=pos(0,0), field, aimStep=0;
  let wisps=[], effects=[], sparks=[], armed=false, lastNote=-1;
  root.hidden=true;
  root.setAttribute('role','region');
  root.setAttribute('aria-label','Light play. Catch floating wisps with the sheep’s light.');
  root.innerHTML = '<canvas class="lp-field" aria-label="Catch the glowing wisps. Aim with arrow keys and hold Space to charge."></canvas>'+
    '<div class="lp-bar"><div class="lp-count"><span class="lp-count-icon">'+svg('M12 1q0 11 11 11-11 0-11 11 0-11-11-11 11 0 11-11Z')+'</span><b class="lp-score">0</b><span>saved</span><span class="lp-record">Best <b class="lp-best">0</b></span></div>'+
    '<button class="lp-exit" type="button" aria-label="Exit light play">'+svg('M6 6l12 12M6 18 18 6')+'<span>Exit</span></button></div>'+
    '<div class="lp-deck"><div class="lp-notes"></div><button type="button" class="lp-switch" aria-expanded="false" aria-controls="lp-wheel"><span class="lp-selected"></span><span class="lp-name"></span><kbd>Q</kbd></button></div>'+
    '<div class="lp-picker" hidden><div class="lp-wheel" id="lp-wheel" role="group" aria-label="Light tools">'+
    tools.map((entry,i)=>'<button type="button" class="lp-tool" data-tool="'+i+'" style="--a:'+i*45+'deg;--undo:'+(-i*45)+'deg;--tone:'+colors[i]+'">'+svg(entry[2])+'<span>'+(i+1)+'</span></button>').join('')+
    '<div class="lp-info"><b></b><span></span><small></small></div></div></div>';
  const canvas=find('.lp-field'), c=canvas.getContext('2d');
  canvas.tabIndex=-1;
  const scoreLabel=find('.lp-score'), bestLabel=find('.lp-best'), note=find('.lp-notes');
  const wheel=find('.lp-picker'), pickerBtn=find('.lp-switch'), toolBtns=[...root.querySelectorAll('.lp-tool')];
  const canPick = i => total>=unlockAt(i);
  function inspect(i){
    find('.lp-info b').textContent=tools[i][0];
    find('.lp-info span').textContent=tools[i][1];
    find('.lp-info small').textContent=canPick(i) ? (i===tool?'Selected':'Select tool') : (unlockAt(i)-total)+' more to unlock';
  }
  function refresh(){
    scoreLabel.textContent=score;
    bestLabel.textContent=best;
    find('.lp-selected').innerHTML=svg(tools[tool][2]);
    find('.lp-name').textContent=tools[tool][0];
    pickerBtn.setAttribute('aria-label','Choose a light tool. Current tool: '+tools[tool][0]);
    toolBtns.forEach((el,i)=>{
      const name=tools[i][0]+', '+(i+1)+(canPick(i)?'':', unlock at '+unlockAt(i)+' wisps');
      el.title=name;
      el.setAttribute('aria-label',name);
      el.setAttribute('aria-pressed',String(i===tool));
      el.setAttribute('aria-disabled',String(!canPick(i)));
    });
    inspect(tool);
  }
  function hint(){
    note.textContent=frozen?'Motion paused':picker?(hand?'Tap a light to select':'Choose a light  ·  1–8'):(hand?'Tap a wisp  ·  Hold to charge':'Click a wisp  ·  Hold Shift to charge');
  }
  function resetCharge(){
    const id=pointer;
    pointer=null;heldKey=null;chargeFrom=null;
    if(id!==null && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  }
  function setPicker(open, focus=false){
    resetCharge();picker=!!open;
    wheel.hidden=!picker;
    root.classList.toggle('lp-open',picker);
    pickerBtn.setAttribute('aria-expanded',String(picker));
    if(picker){inspect(tool); if(focus)toolBtns[tool].focus({preventScroll:true});}
    else if(focus)pickerBtn.focus({preventScroll:true});
    hint();
  }
  function choose(i,focus=false){
    if(!canPick(i)){inspect(i);announce(tools[i][0]+' unlocks after '+unlockAt(i)+' wisps. '+(unlockAt(i)-total)+' to go.');return;}
    tool=i;persist();refresh();setPicker(false,focus);
    ping();announce(tools[i][0]+' · '+tools[i][1]);
  }
  pickerBtn.onclick=e=>setPicker(!picker,!e.detail);
  find('.lp-exit').onclick=()=>exit();
  toolBtns.forEach((el,i)=>{
    el.onpointerenter=el.onfocus=()=>inspect(i);
    el.onclick=e=>choose(i,!e.detail);
  });
  wheel.onclick=e=>{if(!e.target.closest('.lp-tool'))setPicker(false)};
  function fit(){
    const w=window.innerWidth,h=window.innerHeight,ratio=Math.min(window.devicePixelRatio||1,1.7);
    if(w===width&&h===height&&dpr===ratio)return;
    const beforeW=width||w,beforeH=height||h;
    width=w;height=h;dpr=ratio;
    canvas.width=Math.ceil(w*ratio); canvas.height=Math.ceil(h*ratio);
    c.setTransform(ratio,0,0,ratio,0,0); c.lineCap='round'; c.lineJoin='round';
    hand=matchMedia('(pointer:coarse)').matches || w<680;
    pad=h<510?55:w<730?82:110;
    const side=hand?35:Math.max(64,w*.058);
    const top=Math.min(h*.35,pad+70),bottom=h-Math.min(h*.36,pad+102);
    field={left:side,right:w-side,top,bottom};
    for(const p of wisps){
      p.x=clamp(p.x*w/beforeW,side,w-side);
      p.y=clamp(p.y*h/beforeH,top,bottom);
    }
    effects=[];sparks=[];cursor=pos(w*.51,h*.48);resetCharge();hint();
  }
  function spawn(){
    let p;
    for(let i=0;i<14;i++){
      p=pos(rand(field.left,field.right),rand(field.top,field.bottom));
      if(wisps.every(q=>distance(p,q)>(hand?66:90)) && distance(cursor,p)>60 && effects.every(f=>f.kind!=='bubble'||distance(f.a,p)>f.r+72))break;
    }
    const a=rand(0,TAU),speed=rand(9,24);
    wisps.push({...p,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,phase:a,age:time===0?.5:rand(-.2,0),r:rand(8,12),color:colors[Math.floor(rand(0,8))]});
  }
  function glow(p,r,color,opacity){
    const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
    g.addColorStop(0,color);g.addColorStop(1,color+'00');c.fillStyle=g;
    c.globalAlpha=opacity;c.fillRect(p.x-r,p.y-r,r*2,r*2);
  }
  function circle(p,r,color,alpha,width=1,angle=TAU,start=-Math.PI/2){
    c.beginPath();c.arc(p.x,p.y,Math.max(.01,r),start,start+angle);
    c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function beam(a,b,color,power){
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
    for(const [alpha,thickness,tint] of [[.12,14,color],[.32,5,color],[.94,1.45,pearl]]){
      c.globalAlpha=alpha*power;c.strokeStyle=tint;c.lineWidth=thickness;c.stroke();
    }
  }
  function shimmer(p,count,color){
    for(let k=0;k<count;k++){
      const a=rand(0,TAU),s=rand(50,165);
      sparks.push({...p,x:p.x,y:p.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rand(.21,.64),age:0,color});
    }
    if(sparks.length>280)sparks.splice(0,sparks.length-280);
  }
  function rescue(p){
    if(p.gone)return;
    p.gone=true;score++;total++;best=Math.max(best,score);
    shimmer(p,14,p.color);arm('ring',p,p,.42,38,p.color);
    if(total<=50&&total%10===0)announce('New light · '+tools[total/10+2][0]+' unlocked');
    if(time-lastNote>.12){ping();lastNote=time;}
    refresh();persist();
  }
  function catchIn(a,r){
    for(const p of wisps)if(!p.gone&&distance(p,a)<=r+p.r)rescue(p);
  }
  function along(a,b,r){
    const dx=b.x-a.x,dy=b.y-a.y;
    for(const p of wisps){
      const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
      if(!p.gone&&Math.hypot(a.x+t*dx-p.x,a.y+t*dy-p.y)<=r+p.r)rescue(p);
    }
  }
  function arm(kind,a,b,life,r=0,color=colors[tool],delay=0,target=null){
    effects.push({kind,a:pos(a.x,a.y),b:pos(b.x,b.y),life,r,color,t:-delay,target});
    if(effects.length>104)effects.shift();
  }
  function nearest(a,omit=[]){
    return wisps.filter(p=>!p.gone&&!omit.includes(p)).sort((p,q)=>distance(p,a)-distance(q,a))[0];
  }
  const charge=()=>chargeFrom===null?0:clamp((time-chargeFrom)/.95,0,1);
  function shoot(){
    if(!active||frozen||picker||shotAt+.105>time)return;
    const a=guide,b=cursor,t=charge(),r=(hand?24:15)+22*t;
    const theta=Math.atan2(b.y-a.y,b.x-a.x),d=distance(a,b);
    const polar=(th,len,p=a)=>pos(p.x+Math.cos(th)*len,p.y+Math.sin(th)*len);
    const ray=(from,to,w,color)=>{arm('ray',from,to,.25,0,color);along(from,to,w)};
    shotAt=time;
    switch(tool){
      case 0: // twin rays
        for(const side of [-1,1]) {
          const shift=theta+side*Math.PI/2;
          ray(polar(shift,5),polar(shift,8+t*12,b),r*.66,side>0?ice:violet);
        }
        break;
      case 1: // prism
        for(let i=-2;i<=2;i++)ray(a,polar(theta+i*(.12+t*.08),d+20+t*100),r*.43,colors[i+2]);
        break;
      case 2: // moonbeam
        ray(a,polar(theta,Math.hypot(width,height)*1.2),r,ice);
        break;
      case 3: // ripple
        arm('ray',a,b,.19);arm('wave',b,b,.62,Math.min(152,width*.19)+t*115);
        break;
      case 4: { // fireflies
        const chosen=[];
        for(let k=0;k<2+Math.round(3*t);k++){
          const target=nearest(b,chosen); if(!target)break;
          chosen.push(target);
          arm('homing',a,b,.48,r,colors[k],k*.055,target);
        }
        break;
      }
      case 5: // dewdrops
        arm('ray',a,b,.23);
        for(let i=-1;i<=1;i++){
          const p=polar(theta+i*Math.PI/2,i===0?0:58+27*t,b);
          arm('bubble',p,p,2.8,r+17,ice);
        }
        break;
      case 6: // echo
        for(let i=0;i<3;i++)arm('echo',a,b,.4,r+26+i*12,colors[i+4],i*.28);
        break;
      case 7: { // aurora
        let p=a;
        for(let i=0;i<4+Math.round(4*t);i++){
          const q=nearest(i?p:b); if(!q||distance(q,i?p:b)>(i?Math.max(235,width*.28):104)+t*145)break;
          arm('ray',p,q,.54,0,colors[(i+5)%8],i*.032);rescue(q);p=q;
        }
        if(p===a)arm('ray',a,b,.25);
        break;
      }
    }
    if(tool<3)catchIn(b,r);
    shimmer(b,7,colors[tool]);arm('ring',b,b,.29,21+t*23);
  }
  function aim(e){
    const box=canvas.getBoundingClientRect();
    cursor=pos((e.clientX-box.left)*width/box.width,(e.clientY-box.top)*height/box.height);
    armed=true;aimStep=0;
  }
  canvas.onpointerdown=e=>{
    if(!active||frozen||picker||pointer!==null||e.button!==0)return;
    e.preventDefault();aim(e);pointer=e.pointerId;
    canvas.setPointerCapture?.(pointer);
    if(chargeFrom===null)chargeFrom=time;
  };
  canvas.onpointermove=e=>{if(active&&!picker&&(pointer===null||e.pointerId===pointer))aim(e)};
  canvas.onpointerleave=()=>{if(pointer===null)armed=false;};
  canvas.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    aim(e);shoot();resetCharge();if(e.pointerType==='touch')armed=false;
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointer===e.pointerId)resetCharge()};
  function release(e){
    if(!active||!heldKey||e.key!==heldKey)return false;
    if(pointer===null){shoot();resetCharge()}else heldKey=null;
    return true;
  }
  window.addEventListener('keyup',release);
  window.addEventListener('blur',resetCharge);
  function key(e){
    if(!active || e.altKey || e.metaKey || e.ctrlKey)return false;
    if(e.type==='keyup')return release(e);
    const k=e.key.toLowerCase();
    if(k==='escape'){if(!picker)return false;setPicker(false,true);return true}
    if(k==='q'){if(!e.repeat)setPicker(!picker,true);return true}
    if(/^[1-8]$/.test(k)){if(!e.repeat)choose(Number(k)-1,false);return true}
    if(k.startsWith('arrow')){
      const delta=(k==='arrowright'||k==='arrowdown')?1:-1;
      if(picker){
        const current=toolBtns.indexOf(document.activeElement);
        toolBtns[((current<0?tool:current)+8+delta)%8].focus({preventScroll:true});
      }else{
        if(document.activeElement!==canvas)canvas.focus({preventScroll:true});
        armed=true;aimStep=e.repeat?Math.min(32,aimStep+3):12;
        const axis=k==='arrowleft'||k==='arrowright'?'x':'y';
        cursor[axis]=clamp(cursor[axis]+aimStep*delta,0,axis==='x'?width:height);
      }
      return true;
    }
    if(picker||frozen)return false;
    if(k==='shift'||k===' '||k==='enter'){
      if(k!=='shift' && e.target?.closest?.('a,button,input,select,textarea,[contenteditable]'))return false;
      if(!e.repeat && chargeFrom===null){armed=true;chargeFrom=time;heldKey=e.key}
      return true;
    }
    return false;
  }
  function particle(p,dt){
    p.age+=dt;
    if(p.age<0)return;
    const alpha=clamp(p.age*3,0,1),s=p.phase+time*1.4;
    p.x+=dt*(p.vx+Math.cos(s)*6);p.y+=dt*(p.vy+Math.sin(s)*6);
    if(p.x<field.left||p.x>field.right)p.vx*=-1;
    if(p.y<field.top||p.y>field.bottom)p.vy*=-1;
    p.x=clamp(p.x,field.left,field.right);p.y=clamp(p.y,field.top,field.bottom);
    const near=armed&&distance(p,cursor)<36;
    const r=p.r*(1.02+.12*Math.sin(s))+(near?3:0);
    glow(p,r*3.3,'#140e29',alpha*.96);glow(p,r*2.3,p.color,alpha*.73);
    circle(p,r+6,p.color,alpha*(near?.92:.59),1,near?TAU:3.65,s);
    circle(p,r+9,pearl,alpha*.72,1.15,1.33,-s);
    c.save();c.globalAlpha=alpha;c.fillStyle=pearl;
    c.translate(p.x,p.y);c.rotate(Math.sin(s)*.32);
    c.beginPath();c.moveTo(0,-r*1.23);
    for(const [x,y] of [[r,0],[0,r*1.23],[-r,0],[0,-r*1.23]])c.quadraticCurveTo(0,0,x,y);
    c.fill();c.restore();
  }
  function effect(f,dt){
    f.t+=dt;if(f.t<0||f.t>f.life)return;
    const q=f.t/f.life,z=1-q,r=f.r*(1-z*z),a=f.a,b=f.b,tint=f.color;
    if(f.kind==='ray')beam(a,b,tint,z);
    if(f.kind==='echo'){
      if(dt&&!f.fired){f.fired=true;f.b=pos(cursor.x,cursor.y);catchIn(f.b,f.r);along(a,f.b,9)}
      beam(a,f.b,tint,z);circle(f.b,r,tint,z,2);
    }
    if(f.kind==='ring'||f.kind==='wave'){
      circle(a,r,tint,z,1.5);
      if(f.kind==='wave'){circle(a,r*.82,pearl,z*.6);if(dt)catchIn(a,r)}
    }
    if(f.kind==='bubble'){
      const p=pos(a.x+Math.sin(q*TAU)*8,a.y-80*q);
      glow(p,f.r*1.2,tint,z*.21);circle(p,f.r,tint,z*.9);circle(p,f.r*.89,pearl,z,1.7,.85,3.9);if(dt)catchIn(p,f.r);
    }
    if(f.kind==='homing'){
      const target=f.target;
      const p=pos(a.x+(target.x-a.x)*q,a.y+(target.y-a.y)*q-55*Math.sin(q*Math.PI));
      if(f.prev)beam(f.prev,p,tint,1);f.prev=p;glow(p,17,tint,.96);circle(p,3,pearl,1,3);
      if(dt&&q>.81)rescue(target);
    }
  }
  function tick(nowMs,originX,originY,paused){
    if(!active)return;
    fit();
    if(frozen!==!!paused){frozen=!!paused;resetCharge();hint()}
    const dt=frozen||picker||lastClock===null?0:clamp((nowMs-lastClock)*.001,0,.05);
    lastClock=nowMs;time+=dt;
    guide=pos(Number.isFinite(originX)?originX:width*.5,Number.isFinite(originY)?originY:height*.48);
    c.clearRect(0,0,width,height);
    wisps=wisps.filter(p=>!p.gone);
    const count=clamp(Math.round(width*height/65000),7,17);
    while(wisps.length<count)spawn();
    for(const p of wisps)particle(p,dt);
    for(const f of effects.slice())effect(f,dt);
    effects=effects.filter(f=>f.t<f.life);
    sparks=sparks.filter(p=>(p.age+=dt)<p.life);
    for(const p of sparks){
      const f=1-p.age/p.life;
      p.x+=p.vx*dt*f;p.y+=p.vy*dt*f;
      c.globalAlpha=f;c.fillStyle=p.color;c.fillRect(p.x,p.y,2*f+1,2*f+1);
    }
    if(!picker&&!frozen){
      const f=charge();
      if(armed||!hand){
        circle(cursor,11+f*9,pearl,.76);circle(cursor,19+f*9,colors[tool],.93,2.6,TAU*f);
        circle(cursor,1.6,pearl,1,1.6);
      }
      if(f>.02){glow(guide,30+18*f,colors[tool],f*.72);circle(guide,29,pearl,.8,1.8,f*TAU)}
    }
    c.globalAlpha=1;
  }
  function setActive(value){
    if(!!value===active)return;
    active=!!value;root.hidden=!active;time=0;lastClock=null;lastNote=-1;shotAt=-2;
    score=0;armed=false;frozen=false;wisps=[];sparks=[];effects=[];setPicker(false);
    if(active){
      fit();refresh();cursor=pos(width*.5,height*.48);
      guide=pos(width*.5,height*.48);hint();
    }else c.clearRect(0,0,width,height);
  }
  function snapshot(ctx){if(active&&canvas.width)ctx.drawImage(canvas,0,0,width,height)}
  return {setActive,isActive:()=>active,key,tick,snapshot};
};
