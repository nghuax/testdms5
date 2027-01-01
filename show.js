/* INSOMNIA • Independent browser playback. Uses only packaged media and project geometry. */
(() => {
'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const pages=all('main section'), names=pages.map(p=>p.dataset.name);
const space=$('#space'), c=space.getContext('2d',{alpha:false});
const film=$('#film'), teaser=$('#film video'), map=$('#map'), score=$('#score'), motion=$('#motion');
const poster=$('#poster'), atmosphere=$('#atmosphere'), target=$('#object');
const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const stage=makeNight(makeCanvas,makeSculptures(makeCanvas,DMS_MESH));
const laser=createLightPlay({root:$('#lightPlay'),announce,ping,exit:()=>light(false)});
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const pad=n=>String(n).padStart(2,'0'),clamp=(v,low=0,high=1)=>Math.max(low,Math.min(v,high));
const hint=[
'Scroll to fly · Drag the sky to look around.',
'Drag the sleeper to turn the dream.',
'How many sheep before you drift off?',
'Tap Phone Man for a notification.',
'Tap the heart to feel the pulse.',
'Tap the TV to break the signal.',
'Turn back the clock.',
'Drag to rotate · Tap for the next model.',
'Choose a frame to watch from there.',
'Play the audio to wake the rings.',
'Tap the dark centre to start again.'
];
const labels=['Count a sheep','Spin the sleeper','Add a sheep','Check the phone','Raise the pulse','Change channel','Rewind the clock','Spin the Dream Keeper','Watch the selected clip','Play or pause Lull','Restart the night'];
const tint=['#decbff','#cdb6ff','#fec6ff','#a6deff','#ffb4db','#bbbdff','#ffcfac','#ebd0ff','#c4caff','#b2edff','#e0c6ff'];
let w=0,h=0,index=-1,pos=0,t=0,previous=0,started=performance.now(),flight=null,paused=reduce.matches;
let sheep=0,pulse=0,secret=0,turn=0,px=0,py=0,drag=null,cut=0,notifyTimer,dirty=true;
let energy=0,bins=null,audioCtx=null,analyser=null,kw='',channel=0,call=0,beats=0;
const pointer={x:0,y:0,active:false,overArt:false};
// Browse the production meshes by chapter. The initial eight are available
// immediately while the compact exports for chapters 2–5 load separately.
const exhibits=[
  ['phoneman','Phone Man',3],['brain','Brain Glow',3],['facepalm','Facepalm',3],['phone','Phone',3],
  ['heart','Heart',4],['can','Energy Drink',4],['hand','Hand',4],
  ['cart','Bánh Mì Cart',5],['signal','Traffic Light',5],['cctv','Security Camera',5],['tv','Television',5],
  ['runner','Runner',6],['paradox','Stair Paradox',6],['paperMoon','Paper Moon',6],['pool','Levitating Pool',6],
  ['chair','Plastic Chair',6],['bedOrbit','Bed Orbit',6],['clock','Alarm Clock',6],
  ['spaceman','Dream Keeper',2],['sheep','Sheep',2],['dreamer','Dreamer',2],['bed','Bed',2]
];
const exhibit=$('#exhibit');
let collection=[],piece=0,entrance=0;
function refreshCollection(){
  collection=exhibits.filter(([key])=>DMS_MESH[key]);
  if(!collection.length)collection=[['spaceman','Dream Keeper',2]];
  piece=0;dirty=true;
  caption();
}
function caption(){
  const [,title,chapter]=collection[piece];
  $('#modelName').textContent=title;
  $('#modelChapter').textContent=names[chapter]+' · '+pad(piece+1)+' / '+pad(collection.length);
  if(index===7){
    target.title=title+' · Drag to rotate';
    target.setAttribute('aria-label',title+'. Show next model');
  }
}
function changeModel(direction){
  piece=(piece+direction+collection.length)%collection.length;
  entrance=paused?0:direction;turn=pulse=0;dirty=true;caption();
}
$('#modelPrev').onclick=()=>changeModel(-1);
$('#modelNext').onclick=()=>changeModel(1);
refreshCollection();
document.addEventListener('DOMContentLoaded',refreshCollection,{once:true});
const frameImages=all('.cuts img');
function announce(text,duration=2200){
  const box=$('#toast');box.textContent=text;box.classList.add('on');
  clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>box.classList.remove('on'),duration);
}
function quickIcon(name){return '<svg aria-hidden="true"><use href="#'+name+'"/></svg>'}
function resize(){
  w=innerWidth;h=innerHeight;
  const ratio=Math.min(2,devicePixelRatio||1,Math.sqrt(2400000/(w*h)));
  space.width=Math.max(1,Math.round(w*ratio));space.height=Math.max(1,Math.round(h*ratio));
  c.setTransform(space.width/w,0,0,space.height/h,0,0);dirty=true;
}
function ping(){
  if(score.paused||audioCtx?.state!=='running')return;
  const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),s=audioCtx.currentTime;
  osc.type='sine';osc.frequency.setValueAtTime(675,s);osc.frequency.exponentialRampToValueAtTime(150,s+.085);
  gain.gain.setValueAtTime(.025,s);gain.gain.exponentialRampToValueAtTime(.00001,s+.095);
  osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(s+.1);
}
function audioSetup(){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{
    audioCtx??=new AC();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
    if(!analyser&&(location.protocol!=='file:'||score.getAttribute('src').startsWith('data:'))){
      const src=audioCtx.createMediaElementSource(score);analyser=audioCtx.createAnalyser();
      analyser.fftSize=256;analyser.smoothingTimeConstant=.76;bins=new Uint8Array(analyser.frequencyBinCount);
      src.connect(analyser);analyser.connect(audioCtx.destination);
    }
  }catch{analyser=null;}
}
function sound(){
  if(!score.paused){score.pause();return}
  audioSetup();score.play().catch(()=>announce('Audio could not play. Try the teaser controls.'));
}
function audioUI(){
  const on=!score.paused;$('#sound').setAttribute('aria-pressed',String(on));
  $('#listen').innerHTML=quickIcon(on?'pause':'play')+'<span>'+(on?'Pause audio':'Play audio')+'</span>';
  if(!on){bins?.fill(0);energy=0}dirty=true;
}
score.volume=.66;$('#sound').onclick=sound;$('#listen').onclick=sound;
score.addEventListener('playing',audioUI);score.addEventListener('pause',audioUI);
score.ontimeupdate=()=>{
  $('#seek').value=score.currentTime;$('#elapsed').textContent='00:'+pad(Math.floor(score.currentTime));
};
$('#seek').addEventListener('input',e=>{score.currentTime=Number(e.target.value);dirty=true});
function background(){
  if(paused||document.hidden||film.open||map.open)atmosphere.pause();
  else atmosphere.play().catch(()=>{dirty=true});
}
function pauseToggle(value){
  paused=value;dirty=true;document.body.classList.toggle('still',paused);
  document.body.classList.toggle('resumed',!paused);
  motion.innerHTML=quickIcon(paused?'play':'pause');
  motion.setAttribute('aria-label',paused?'Resume motion':'Pause motion');
  motion.title=(paused?'Resume':'Pause')+' motion (P)';
  if(paused){flight=null;pos=index;speed=0;free=null;scrub=null;lookX=lookY=entrance=0;updateCopy()}
  background();
}
motion.onclick=()=>pauseToggle(!paused);
reduce.addEventListener?.('change',e=>pauseToggle(e.matches));
document.addEventListener('visibilitychange',()=>{previous=0;background()});
poster.onload=()=>{dirty=true};atmosphere.onloadeddata=()=>{dirty=true};
function light(value){
  if(laser.isActive()===value)return;
  if(value&&paused)announce('Motion is paused. Press play to begin.');
  laser.setActive(value);document.body.classList.toggle('playing',value);
  $('#lasers').setAttribute('aria-pressed',String(value));dirty=true;
  if(value)$('#lightPlay canvas').focus({preventScroll:true});
  else $('#lasers').focus({preventScroll:true});
}
$('#lasers').onclick=()=>light(!laser.isActive());
function choose(n){
  cut=n;dirty=true;$('#cut').textContent=pad(n+1);
  all('[data-cut]').forEach((el,k)=>k===n?el.setAttribute('aria-current','true'):el.removeAttribute('aria-current'));
}
all('[data-cut]').forEach((el,k)=>{
  el.addEventListener('pointerenter',()=>choose(k));el.addEventListener('focus',()=>choose(k));
  frameImages[k].onload=()=>{dirty=true};
});choose(0);
let resume=false;
function clip(n){
  choose(n);const offset=8*n;
  $('#clipTitle').textContent='Lull   /   '+all('.cuts span')[n].textContent+'   /   00:'+pad(offset);
  resume=!score.paused;score.pause();teaser.pause();
  teaser.onloadedmetadata=()=>{teaser.currentTime=offset};
  if(teaser.readyState)teaser.currentTime=offset;else teaser.load();
  film.showModal();background();
}
all('[data-teaser]').forEach(b=>b.onclick=()=>clip(Number(b.dataset.cut||0)));
film.onclose=()=>{teaser.pause();if(resume&&score.paused)sound();background();dirty=true};
map.onclose=()=>{$('#route').setAttribute('aria-expanded','false');background();dirty=true};
for(const modal of [film,map]){
  modal.querySelector('[data-close]').onclick=()=>modal.close();
  modal.addEventListener('click',e=>{
    const b=modal.getBoundingClientRect();
    if(e.target===modal&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))modal.close();
  });
}
$('#route').onclick=()=>{
  $('#route').setAttribute('aria-expanded','true');map.showModal();
  $('#map a[aria-current]')?.focus();background();
};
pages.forEach((page,i)=>{
  const anchor=document.createElement('a');anchor.href='#'+page.id;
  anchor.innerHTML='<span>'+pad(i)+' · '+names[i]+'</span>';
  $('#waypoints').append(anchor);
  const link=anchor.cloneNode();link.innerHTML='<b>'+pad(i)+'</b>'+names[i];
  $('#map nav').append(link);
  const head=page.querySelector('h2,.lead');let n=0;
  head.innerHTML=head.innerHTML.split(/(<br>|\s+)/).map(k=>!k.trim()||k==='<br>'?k:'<span class="token" style="--step:'+n+++'">'+k+'</span>').join('');
  page.setAttribute('aria-label',names[i]);page.tabIndex=-1;
});
const main=$('main'),bar=$('.progress i');
let shown=-1,focusOnArrival=false,lookX=0,lookY=0,free=null,scrub=null,speed=0;
let wheelDirection=0,lastNotch=0;
function present(k){
  if(shown===k)return;
  shown=k;
  pages.forEach((p,n)=>{p.hidden=k!==n;p.classList.toggle('visible',k===n)});
  pages[k].scrollTop=0;
}
function updateCopy(){
  const dist=pos-index;
  if(Math.abs(dist)<.5||paused||!flight&&scrub===null)present(index);
  const d=pos-shown;
  const a=1-clamp((Math.abs(d)-.035)/.33);
  const alpha=a*a*(3-2*a);
  const shift=(shown===2||shown===4||shown===6||shown===10)?1:-1;
  const dx=clamp(d,-.44,.44);
  main.style.opacity=String(alpha);
  main.style.transform=Math.abs(dx)<.0001?'none':'perspective(1150px) translate3d('+(dx*shift*9)+'vw,'+(dx*5)+'vh,'+(dx*526)+'px) rotateY('+(-dx*shift*21)+'deg)';
  main.inert=shown!==index||alpha<.48;
  exhibit.hidden=shown!==7||index!==7||alpha<.05;
  if(!exhibit.hidden){exhibit.style.opacity=String(alpha);exhibit.inert=main.inert}
  target.disabled=!drag&&(!!flight&&Math.abs(dist)>.12||scrub!==null);
  bar.style.width=(pos+1)*100/pages.length+'%';
  if(focusOnArrival&&shown===index&&alpha>.65){pages[index].focus({preventScroll:true});focusOnArrival=false}
}
// Cubic camera travel starts at the current pose, including on a mid-flight reversal.
function travel(to,now,fast=false){
  const span=Math.abs(to-pos);
  if(paused||index<0||span<.0001){
    pos=to;speed=0;flight=null;return;
  }
  const duration=fast?Math.max(.44,Math.min(1.08,.42+.58*span)):
    Math.min(3.35,(span<1?.43+.99*span:1.42+.205*(span-1)));
  const slope=clamp(speed*duration/(to-pos),0,1.95);
  flight={from:pos,to,start:now,span:duration*1000,slope};
}
function go(n,write=true,focus=false,fast=false) {
  if(map.open)map.close();if(laser.isActive())light(false);
  n=clamp(n,0,pages.length-1);
  const now=performance.now();
  if(n===index&&scrub===null&&(flight||pos===n))return;
  const old=index;
  travel(n,now,fast);scrub=null;free=null;
  index=n;turn=0;pulse=0;dirty=true;drag=null;
  const page=pages[n];
  $('#toast').classList.remove('on');
  focusOnArrival=focus;
  if(old<0||paused)present(n);
  updateCopy();
  document.documentElement.style.setProperty('--accent',tint[index]);
  if(write&&location.hash!=='#'+page.id){
    try {history.pushState({stop:n},'','#'+page.id)}catch{location.hash=page.id}
  }
  for(const nav of ['#waypoints','#map nav','header nav']){
    const id=nav==='header nav'?(n===7?'crew':n>=2&&n<=6?'lull':n===9?'gallery':page.id):page.id;
    for(const a of all(nav+' a')){
      if(a.hash==='#'+id)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  $('#route b').textContent=pad(n);$('#location').textContent=names[n];

  $('#guide').textContent=hint[n];$('#readout').textContent=pad(n)+' of 10. '+names[n];
  $('#next').setAttribute('aria-label',n===10?'Back to launch':'Next stop, '+names[n+1]);
  $('#next').style.transform=n===10?'rotate(180deg)':'';
  target.title=labels[n];target.setAttribute('aria-label',labels[n]);
  if(n===7)caption();
  document.title='INSOMNIA — '+names[n]+' · DMS5';

}
function jump(){go(Math.max(0,pages.findIndex(p=>location.hash==='#'+p.id)),false)}
window.addEventListener('hashchange',jump);
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');if(!link||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const page=pages.findIndex(p=>'#'+p.id===link.hash);if(page<0)return;
  e.preventDefault();go(page,true,e.detail===0);
});
$('#next').onclick=()=>go((index+1)%pages.length);
function interact(){
  pulse=paused?0:1;dirty=true;ping();
  if(paused)turn+=.54;
  switch(index) {
    case 0:case 2:
      sheep++;$('#guide').textContent=sheep+' sheep counted'+(sheep>=5?' · Still awake?':'');
      if(sheep%5===0){secret=paused?0:1;announce('The flock is here.')}break;
    case 1:announce('The room turns with you.');break;
    case 3:call++;announce(call+' unread notification'+(call>1?'s':''));break;
    case 4:beats=(beats+1)%5;announce(['Back to a whisper','A little faster','The room starts to shake','The walls are pulsing','Too loud to sleep'][beats]);break;
    case 5:channel=channel%6+1;announce('Channel '+pad(channel)+' · '+all('.cuts span')[channel-1].textContent);break;
    case 6:announce('One more minute.');break;
    case 7:changeModel(1);break;
    case 8:clip(cut);break;
    case 9:sound();break;
    case 10:go(0);break;
  }
}
all('.interact').forEach(b=>b.onclick=interact);
target.onpointerdown=e=>{if(e.button!==0||target.disabled)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,initial:turn,moved:false};target.setPointerCapture(e.pointerId)};
target.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const delta=e.clientX-drag.x,vertical=drag.y-e.clientY;
  if(drag.scrubbing||(!drag.moved&&Math.abs(vertical)>Math.max(9,Math.abs(delta)*1.6))){
    drag.scrubbing=true;pull(clamp(vertical/(h*.56),-1,1));return
  }
  if(Math.abs(delta)>5)drag.moved=true;
  if(drag.moved){turn=drag.initial+delta*.012;dirty=true}
};
target.onpointerup=e=>{
  if(!drag)return;
  const dy=e.clientY-drag.y;
  if(!drag.moved&&Math.abs(dy)>45)go(index-Math.sign(dy));
  else if(drag.scrubbing)settle(0);else if(!drag.moved)interact();
  drag=null;
};
target.onlostpointercapture=target.onpointercancel=()=>{if(drag){drag=null;settle(0)}};
target.onclick=e=>{if(!e.detail)interact()};
function trackPointer(e){
  if(e.pointerType==='touch'||paused){pointer.active=false;return}
  pointer.active=true;pointer.x=e.clientX;pointer.y=e.clientY;
  pointer.overArt=e.target===space||e.target===target;
}
addEventListener('pointermove',trackPointer);
addEventListener('pointerover',trackPointer);
addEventListener('pointercancel',()=>pointer.active=false);
addEventListener('blur',()=>pointer.active=false);
document.addEventListener('pointerleave',()=>pointer.active=false);
let touch=null,acc=0,lastWheel=0;
const locked=()=>laser.isActive()||map.open||film.open;
function insideScroll(source,delta){
  const page=source.closest?.('section');if(!page)return false;
  return delta<0?page.scrollTop>1:page.scrollHeight-page.scrollTop-page.clientHeight>1;
}
function pull(val){
  if(paused||locked())return;
  if(scrub===null){scrub=pos;flight=null;speed=0}
  pos=clamp(scrub+val,0,pages.length-1);dirty=true;
}
function settle(val){
  if(scrub===null)return;
  const base=Math.abs(index-scrub)<1.1?index:Math.round(scrub);
  const dest=Math.abs(val)>.14?base+Math.sign(val):Math.round(pos);
  go(clamp(dest,0,pages.length-1),true,false,true);
}
addEventListener('wheel',e=>{
  if(locked()||free||drag||e.ctrlKey||insideScroll(e.target,e.deltaY))return;
  const now=performance.now();
  const dy=e.deltaY*(e.deltaMode===1?19:e.deltaMode===2?h:1);
  if(!dy||Math.abs(dy)<1.35||Math.abs(dy)<Math.abs(e.deltaX||0)*.65)return;
  const direction=Math.sign(dy),reverse=direction!==wheelDirection;
  const gap=now-lastWheel;
  if(gap>180||reverse)acc=0;
  lastWheel=now;wheelDirection=direction;
  if(!reverse&&(now-lastNotch<360||gap<90&&now-lastNotch<840&&Math.abs(dy)<65))return;
  if(!reverse&&Math.abs(index-pos)>1.25)return;
  acc+=dy;
  if(Math.abs(acc)<28)return;
  lastNotch=now;acc=0;
  const next=index+direction;
  if(next>=0&&next<pages.length)go(next,true,false,!!flight&&reverse);
},{passive:true});
// Vertical motion on open space scrubs the actual camera rail. Horizontal motion
// orbits the scene about the focal plane. The sculptures retain their own controls.
space.onpointerdown=e=>{
  if(locked()||paused||e.button!==0||e.isPrimary===false)return;
  free={id:e.pointerId,x:e.clientX,y:e.clientY,ax:lookX,ay:lookY,mode:'',amount:0};
  space.setPointerCapture(e.pointerId);
};
space.onpointermove=e=>{
  if(!free||e.pointerId!==free.id||locked()||paused)return;
  const dx=e.clientX-free.x,dy=e.clientY-free.y;
  if(!free.mode&&Math.hypot(dx,dy)>6)free.mode=Math.abs(dy)>Math.abs(dx)*1.35?'travel':'orbit';
  if(free.mode==='orbit'){
    lookX=clamp(free.ax+dx/Math.min(w,h)*1.32,-.64,.64);
    lookY=clamp(free.ay+dy/Math.min(w,h)*1.05,-.37,.37);
  }else if(free.mode==='travel'){
    free.amount=clamp(-dy/(h*.56),-1,1);
    pull(free.amount);
  }
  dirty=true;
};
space.onpointerup=e=>{
  if(!free||e.pointerId!==free.id)return;
  const gesture=free;free=null;
  if(gesture.mode==='travel')settle(gesture.amount);
};
space.onlostpointercapture=space.onpointercancel=()=>{if(free){free=null;settle(0)}};
addEventListener('touchstart',e=>{
  if(touch&&e.touches.length!==1)settle(0);
  touch=null;
  if(locked()||e.touches.length!==1||e.target.closest('input,button#object')||e.target===space&&!paused&&free)return;
  const p=e.touches[0];
  touch={x:p.clientX,y:p.clientY,up:insideScroll(e.target,-1),down:insideScroll(e.target,1)};
},{passive:true});
addEventListener('touchmove',e=>{
  if(!touch||locked()||e.touches.length!==1||flight)return;
  const p=e.touches[0],dy=touch.y-p.clientY,dx=touch.x-p.clientX;
  if(Math.abs(dy)>Math.max(12,Math.abs(dx))&&!(dy>0?touch.down:touch.up))pull(clamp(dy/(h*.56),-1,1));
},{passive:true});
addEventListener('touchend',e=>{
  if(!touch||locked())return;
  const p=e.changedTouches[0],dy=touch.y-p.clientY,dx=touch.x-p.clientX;
  if(Math.abs(dy)>Math.max(40,Math.abs(dx))&&!(dy>0?touch.down:touch.up))go(index+Math.sign(dy));
  else if(scrub!==null)settle(0);
  touch=null;
},{passive:true});
addEventListener('touchcancel',()=>{touch=null;settle(0)});
function postcard(){
  const card=makeCanvas(space.width,space.height),ctx=card.getContext('2d');
  ctx.drawImage(space,0,0);ctx.scale(space.width/w,space.height/h);laser.snapshot(ctx);
  const m=Math.min(w,h)*.06;
  const signature=$('#signature'),signed=signature.naturalWidth>0;
  const logoH=clamp(m*1.72,40,110),logoW=logoH*940/654;
  const beside=signed&&w>h&&w>=640;
  const textWidth=w-m*2-(beside?logoW+m*.5:0);
  const f=ctx.createLinearGradient(0,h*.65,0,h);f.addColorStop(0,'#05031600');f.addColorStop(1,'#040318ef');
  ctx.fillStyle=f;ctx.fillRect(0,h*.65,w,h*.35);ctx.fillStyle='#faf6ff';
  ctx.font='italic '+Math.max(22,Math.min(w*.071,h*.066))+'px Georgia, serif';
  if(signed)ctx.drawImage(signature,beside?w-m-logoW:m,beside?h-m-logoH:m,logoW,logoH);
  ctx.fillText(laser.isActive()?'Lasers':index===0?'Inside the dream of a sleepless mind.':index===10?'You’re invited.':names[index],m,h-m*1.9,textWidth);
  ctx.fillStyle='#dbd2fa';ctx.font=Math.max(12,m*.33)+'px Arial, sans-serif';
  ctx.fillText('INSOMNIA   /   DMS5     ·     Ba Miền Bros     /     '+pad(index),m,h-m,textWidth);
  try{
    card.toBlob(blob=>{
      if(!blob){announce('Could not save this view. Try the invitation instead.');return}
      const link=document.createElement('a');link.href=URL.createObjectURL(blob);
      link.download='DMS5-'+(laser.isActive()?'lasers':pages[index].id)+'-postcard.png';
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      announce('Postcard ready.');
    },'image/png');
  }catch{announce('Use the single-file edition or host the site to save postcards.')}
}
$('#cameraBtn').onclick=postcard;
function keys(e){
  if(film.open||map.open||e.altKey||e.metaKey||e.ctrlKey)return;
  if(laser.key(e)){e.preventDefault();return}
  if(e.type==='keyup'||e.repeat||e.target.closest?.('input,textarea,select'))return;
  const k=e.key.toLowerCase();
  if(k==='escape'&&laser.isActive()){light(false);return}
  if(!laser.isActive()&&/^[a-z]$/.test(k)){
    kw=(kw+k).slice(-8);
    if(kw==='insomnia'){
      secret=paused?0:1;sheep+=8;dirty=true;kw='';announce('Eight more sheep. Still awake?');return
    }
  }
  if(k==='l'){light(!laser.isActive());return}
  if(k==='c'){postcard();return}
  if(k==='p'){pauseToggle(!paused);return}
  if(k==='m'&&!kw.endsWith('insom')){sound();return}
  if(laser.isActive())return;
  if(k===' '&&e.target.closest?.('button,a'))return;
  let n=index;
  if(['arrowdown','arrowright','pagedown',' '].includes(k))n++;
  else if(['arrowup','arrowleft','pageup'].includes(k))n--;
  else if(k==='home')n=0;else if(k==='end')n=10;else return;
  if((k==='arrowup'||k==='arrowdown')&&insideScroll(e.target,n-index))return;
  e.preventDefault();go(n,true,true);
}
addEventListener('keydown',keys);addEventListener('keyup',keys);
function frame(now){
  requestAnimationFrame(frame);
  const delta=Math.min(.075,Math.max(0,(now-(previous||now))*.001));previous=now;
  if(document.hidden||film.open||map.open)return;
  const play=laser.isActive();
  if(paused&&!dirty&&!play)return;
  if(!paused){
    t+=delta;
    entrance=Math.sign(entrance)*Math.max(0,Math.abs(entrance)-delta*2.35);
    pulse=Math.max(0,pulse-delta*.86);secret=Math.max(0,secret-delta*.21);
    const a=1-Math.exp(-delta*4.6);
    px+=((pointer.active?2*pointer.x/w-1:0)-px)*a;
    py+=((pointer.active?2*pointer.y/h-1:0)-py)*a;
    if(!score.paused&&analyser){
      analyser.getByteFrequencyData(bins);
      let v=0;for(let k=0;k<24;k++)v+=bins[k];energy+=((v/(24*255))-energy)*.31;
    }else energy=0;
  }
  if(!paused){
    if(!free){const drift=Math.exp(-delta*2.55);lookX*=drift;lookY*=drift}
    if(flight){
      const q=clamp((now-flight.start)/flight.span);
      const {from,to,slope,span}=flight;
      const a=q*q*(3-2*q)+slope*q*(1-q)*(1-q);
      pos=from+(to-from)*a;
      speed=(to-from)*(6*q*(1-q)+slope*(1-q)*(1-3*q))*1000/span;
      if(q>=1){flight=null;pos=index;speed=0}
    }
  }
  updateCopy();
  const bg=atmosphere.readyState>=2&&atmosphere.videoWidth?atmosphere:poster;
  const hover=pointer.active&&pointer.overArt&&!paused&&!reduce.matches&&!play&&!drag&&!free&&!flight&&scrub===null
    ?{x:pointer.x,y:pointer.y,t}:null;
  const obj=stage.draw(c,{w,h,t,bg,pos,px,py,lookX,lookY,speed,index,paused,fire:pulse,wheel:sheep,pointer,hover,game:play,turn,level:energy,
    exhibitKey:collection[piece][0],entrance,intro:paused?1:clamp((now-started)/940),secret,still:frameImages[cut],bins,channel,beats,call,screen:frameImages[channel-1]});
  if(play)laser.tick(now,obj.guide.x,obj.guide.y,paused);
  if(!play&&!drag){
    target.style.left=Math.round(obj.x)+'px';target.style.top=Math.round(obj.y)+'px';
    const sz=Math.round(obj.diam)+'px';if(target.style.width!==sz)target.style.width=target.style.height=sz;
  }
  dirty=false;
}
resize();addEventListener('resize',resize);
jump();pauseToggle(paused);requestAnimationFrame(frame);
})();
