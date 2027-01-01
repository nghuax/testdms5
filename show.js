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
'Tap the sheep to start counting.',
'Drag the sleeper to turn the dream.',
'How many sheep before you drift off?',
'Tap the phone. One more notification.',
'Tap the hand to feel the pulse.',
'Tap the TV to break the signal.',
'Turn back the clock.',
'Give the Dream Keeper a spin.',
'Choose a frame to watch from there.',
'Play the audio to wake the rings.',
'Tap the dark centre to start again.'
];
const labels=['Count a sheep','Spin the sleeper','Add a sheep','Check the phone','Raise the pulse','Change channel','Rewind the clock','Spin the Dream Keeper','Watch the selected clip','Play or pause Lull','Restart the night'];
const tint=['#decbff','#cdb6ff','#fec6ff','#a6deff','#ffb4db','#bbbdff','#ffcfac','#ebd0ff','#c4caff','#b2edff','#e0c6ff'];
let w=0,h=0,index=-1,pos=0,t=0,previous=0,started=performance.now(),flight=null,paused=reduce.matches;
let sheep=0,pulse=0,secret=0,turn=0,px=0,py=0,drag=null,cut=0,notifyTimer,lastNav=0,dirty=true;
let energy=0,bins=null,audioCtx=null,analyser=null,kw='',channel=0,call=0,beats=0;
const pointer={x:0,y:0,active:false};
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
  if(paused)flight=null;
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
function go(n,write=true,focus=false) {
  if(map.open)map.close();if(laser.isActive())light(false);
  n=clamp(n,0,pages.length-1);
  if(n===index)return;
  const old=index,now=performance.now();
  flight=old<0||paused?null:{from:old,to:n,start:now,span:Math.abs(n-old)>1?1020:830};
  index=n;lastNav=now;turn=0;pulse=0;dirty=true;drag=null;
  const page=pages[n];
  $('#toast').classList.remove('on');
  pages.forEach((p,k)=>{p.hidden=k!==n;p.classList.toggle('visible',k===n)});
  page.scrollTop=0;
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
  $('.progress i').style.width=(n+1)/pages.length*100+'%';
  $('#guide').textContent=hint[n];$('#readout').textContent=pad(n)+' of 10. '+names[n];
  $('#next').setAttribute('aria-label',n===10?'Back to launch':'Next stop, '+names[n+1]);
  $('#next').style.transform=n===10?'rotate(180deg)':'';
  target.title=labels[n];target.setAttribute('aria-label',labels[n]);
  document.title='INSOMNIA — '+names[n]+' · DMS5';
  if(focus)page.focus({preventScroll:true});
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
    case 7:announce('Dream Keeper · Lull');break;
    case 8:clip(cut);break;
    case 9:sound();break;
    case 10:go(0);break;
  }
}
all('.interact').forEach(b=>b.onclick=interact);
target.onpointerdown=e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,initial:turn,moved:false};target.setPointerCapture(e.pointerId)};
target.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const delta=e.clientX-drag.x;
  if(Math.abs(delta)>5)drag.moved=true;
  if(drag.moved){turn=drag.initial+delta*.012;dirty=true}
};
target.onpointerup=e=>{
  if(!drag)return;
  const dy=e.clientY-drag.y;
  if(!drag.moved&&Math.abs(dy)>45)go(index-Math.sign(dy));
  else if(!drag.moved)interact();
  drag=null;
};
target.onpointercancel=()=>{drag=null};
target.onclick=e=>{if(!e.detail)interact()};
addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||paused)return;
  pointer.active=true;pointer.x=e.clientX;pointer.y=e.clientY;
});
document.addEventListener('pointerleave',()=>pointer.active=false);
let touch=null,acc=0,lastWheel=0;
const locked=()=>laser.isActive()||map.open||film.open;
function insideScroll(source,delta){
  const page=source.closest?.('section');if(!page)return false;
  return delta<0?page.scrollTop>1:page.scrollHeight-page.scrollTop-page.clientHeight>1;
}
addEventListener('wheel',e=>{
  if(locked()||e.ctrlKey||insideScroll(e.target,e.deltaY))return;
  const now=performance.now();
  if(now-lastWheel>170||Math.sign(acc)!==Math.sign(e.deltaY))acc=0;
  const tail=now-lastWheel<92&&now-lastNav<940;lastWheel=now;
  if(tail||now-lastNav<(paused?200:620))return;
  acc+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?h:1);
  if(Math.abs(acc)>29){go(index+Math.sign(acc));acc=0}
},{passive:true});
addEventListener('touchstart',e=>{
  touch=null;
  if(locked()||e.touches.length!==1||e.target.closest('input,button#object'))return;
  const p=e.touches[0];
  touch={x:p.clientX,y:p.clientY,container:e.target,up:insideScroll(e.target,-1),down:insideScroll(e.target,1)};
},{passive:true});
addEventListener('touchend',e=>{
  if(!touch||locked())return;
  const p=e.changedTouches[0],dy=touch.y-p.clientY,dx=touch.x-p.clientX;
  if(Math.abs(dy)>Math.max(40,Math.abs(dx))&&!(dy>0?touch.down:touch.up))go(index+Math.sign(dy));
  touch=null;
},{passive:true});
addEventListener('touchcancel',()=>touch=null);
function postcard(){
  const card=makeCanvas(space.width,space.height),ctx=card.getContext('2d');
  ctx.drawImage(space,0,0);ctx.scale(space.width/w,space.height/h);laser.snapshot(ctx);
  const m=Math.min(w,h)*.06;
  const f=ctx.createLinearGradient(0,h*.65,0,h);f.addColorStop(0,'#05031600');f.addColorStop(1,'#040318ef');
  ctx.fillStyle=f;ctx.fillRect(0,h*.65,w,h*.35);ctx.fillStyle='#faf6ff';
  ctx.font='italic '+Math.max(22,Math.min(w*.071,h*.066))+'px Georgia, serif';
  ctx.fillText(laser.isActive()?'Lasers':index===0?'Inside the dream of a sleepless mind.':index===10?'You’re invited.':names[index],m,h-m*1.9,w-m*2);
  ctx.fillStyle='#dbd2fa';ctx.font=Math.max(12,m*.33)+'px Arial, sans-serif';
  ctx.fillText('INSOMNIA   /   DMS5     ·     Ba Miền Bros     /     '+pad(index),m,h-m,w-m*2);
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
    pulse=Math.max(0,pulse-delta*.86);secret=Math.max(0,secret-delta*.21);
    const a=1-Math.exp(-delta*4.6);
    px+=((pointer.active?2*pointer.x/w-1:0)-px)*a;
    py+=((pointer.active?2*pointer.y/h-1:0)-py)*a;
    if(!score.paused&&analyser){
      analyser.getByteFrequencyData(bins);
      let v=0;for(let k=0;k<24;k++)v+=bins[k];energy+=((v/(24*255))-energy)*.31;
    }else energy=0;
  }
  pos=index;
  if(flight){
    const q=clamp((now-flight.start)/flight.span),eased=q*q*(3-2*q);
    const {from,to}=flight;
    if(q===1)flight=null;
    else if(Math.abs(to-from)===1)pos=from+(to-from)*eased;
    else pos=eased<.5?from+Math.sign(to-from)*eased:to-Math.sign(to-from)*(1-eased);
  }
  const bg=atmosphere.readyState>=2&&atmosphere.videoWidth?atmosphere:poster;
  const obj=stage.draw(c,{w,h,t,bg,pos,px,py,fire:pulse,wheel:sheep,pointer,game:play,turn,level:energy,
    intro:paused?1:clamp((now-started)/940),secret,still:frameImages[cut],bins,channel,beats,call,screen:frameImages[channel-1]});
  if(play)laser.tick(now,obj.guide.x,obj.guide.y,paused);
  if(!play&&!drag){
    target.style.left=Math.round(obj.x)+'px';target.style.top=Math.round(obj.y)+'px';
    const sz=Math.round(obj.diam)+'px';if(target.style.width!==sz)target.style.width=target.style.height=sz;
  }
  dirty=false;
}
resize();addEventListener('resize',resize);
jump();lastNav=-999;pauseToggle(paused);requestAnimationFrame(frame);
})();