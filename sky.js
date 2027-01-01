/* INSOMNIA • background film + real-time print layers. No geometry is generated here.
   All sculptures are imported from the DMS5 production files. */
window.makeNight=function(makeCanvas,render) {
  'use strict';
  const {PI,sin,cos,sqrt,min,max,abs,exp,pow}=Math,TAU=PI*2;
  let seed=391;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const dots=Array.from({length:570},()=>[rand(),rand(),rand(),rand(),rand()]);
  const colors=[[183,158,255],[175,156,244],[205,161,248],[127,204,255],[250,143,201],[155,156,252],[255,197,153],[199,161,242],[163,176,253],[119,208,247],[201,170,255]];
  const models=['','dreamer','sheep','phone','hand','tv','clock','spaceman','','bed',''];
  const words=DMS_LETTERS.map(path=>new Path2D(path));
  const rgba=(a,b)=>'rgba('+a.join(',')+','+min(1,max(0,b))+')';
  const pearl=[254,250,255],ice=[144,181,255],lilac=[191,148,255];
  function fade(ctx,x,y,r,col,amt) {
    const f=ctx.createRadialGradient(x,y,0,x,y,r);
    f.addColorStop(0,rgba(col,amt));f.addColorStop(.2,rgba(col,.56*amt));f.addColorStop(1,rgba(col,0));
    ctx.fillStyle=f;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function twinkle(c,x,y,s,a,col=pearl) {
    c.save();c.translate(x,y);c.rotate(.105);c.globalCompositeOperation='lighter';
    fade(c,0,0,s*1.8,col,.24*a);
    c.beginPath();c.moveTo(-s,0);c.quadraticCurveTo(-.06*s,-.04*s,0,-1.38*s);c.quadraticCurveTo(.06*s,-.04*s,s,0);
    c.quadraticCurveTo(.065*s,.06*s,0,1.38*s);c.quadraticCurveTo(-.055*s,.06*s,-s,0);c.fillStyle=rgba(col,a);c.fill();c.restore();
  }
  function brand(c,x,y,width,t,tilt,amount=1){
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(width/792,width/792);c.transform(1,0,-.19,1,0,0);c.translate(-396,-58);
    const s=c.createLinearGradient(0,-3,0,120);
    [[0,'#eff8ff'],[.09,'#ffffff'],[.29,'#e2daf9'],[.47,'#c4b8ea'],[.55,'#a69dce'],[.57,'#e6dcff'],[.69,'#fdfdff'],[.93,'#e6e4ff'],[1,'#9e90be']].forEach(([p,col])=>s.addColorStop(p,col));
    const sweep=(t*.18%1)*1450-300;
    const g=c.createLinearGradient(sweep,0,sweep+210,107);
    g.addColorStop(0,'#ffffff00');g.addColorStop(.51,'#ffffffa0');g.addColorStop(.52,'#ffffffde');g.addColorStop(1,'#ffffff00');
    const base=c.globalAlpha;
    for(let i=0;i<words.length;i++){
      c.save();const f=min(1,max(0,(amount-.082*i)*1.5));c.globalAlpha=f*base;
      c.translate(i===4?40:0,44*(1-f));const path=words[i];
      c.lineJoin='round';c.lineWidth=1.6;
      for(let j=7;j>=1;j--){
        c.save();c.translate(-j*.72,j*1.17);
        c.strokeStyle=j===7?'#7664a3':'#39314d';c.stroke(path);
        c.fillStyle=['','#8c80b1','#352457','#42306e','#16122a','#645693','#412c6c','#19172d'][j];c.fill(path,'evenodd');c.restore()
      }
      c.fillStyle=s;c.fill(path,'evenodd');c.strokeStyle='#fffcff';c.lineWidth=1.15;c.stroke(path);c.fillStyle=g;c.fill(path,'evenodd');
      c.restore();
    }
    c.globalAlpha*=amount;
    twinkle(c,24,4,14+6*sin(t*2),.91);
    twinkle(c,449,92,9+5*cos(t*2),.8,ice);twinkle(c,743,31,13+7*sin(2.1*t),.85);
    c.restore();
  }
  function rings(c,x,y,size,t,col,hero,pulse,idx) {
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    c.rotate(hero?-.248+.055*sin(t*.27):t*.095+idx*.6);
    const n=hero?15:21;const radius=size*.5;
    for(let i=0;i<n;i++){
      const a=i*TAU/n;
      const angle=hero?.22*sin(a+t*.16):.67*sin(a+.21*t);
      const rx=radius*(1+.072*sin(a*2+t*.44)+pulse*.1);
      const ry=radius*((hero?.216:.54)+.071*cos(a+t*.29)+.068*sin(a*2+.67*t));
      const st=a*.55+t*.19;
      const grad=c.createLinearGradient(-rx,-ry,rx,ry);
      grad.addColorStop(0,rgba(col,.51));grad.addColorStop(.21,rgba(ice,.045));grad.addColorStop(.44,rgba(col,.22));grad.addColorStop(.8,rgba(pearl,.036));grad.addColorStop(1,rgba(i%2?lilac:ice,.52));
      c.strokeStyle=grad;c.lineWidth=i%3?.65:1;c.beginPath();c.ellipse(0,0,rx,ry,angle,st,st+TAU);c.stroke();
      c.lineWidth=1;c.strokeStyle=rgba(i%2?pearl:col,.64);c.beginPath();c.ellipse(0,0,rx,ry,angle,st,st+.12);c.stroke();
      if(i%3===0) {
        const u=cos(st+.12)*rx,v=sin(st+.12)*ry;
        twinkle(c,u*cos(angle)-v*sin(angle),u*sin(angle)+v*cos(angle),min(9,size*.012),.78,i%2?pearl:col);
      }
    }
    c.restore();
  }
  // Preview the channel cache from invitation background.toe on the new pointing and guide trails.
  let history=[],mem=makeCanvas(2,2),fresh=makeCanvas(2,2),prevT=-1;
  function trails(c,w,h,t,guide,pointer,warp) {
    const scale=min(.5,690/w,470/h),ww=Math.round(w*scale),hh=Math.round(h*scale);
    if(mem.width!==ww||mem.height!==hh){
      for(const cv of [mem,fresh]){cv.width=ww;cv.height=hh}history=[];prevT=-1;
    }
    if(t-prevT>1/55){
      const mix=fresh.getContext('2d');mix.clearRect(0,0,ww,hh);
      mix.save();mix.translate(ww/2,hh/2);mix.scale(-.7,-.7);mix.globalAlpha=.914;
      mix.drawImage(mem,-ww/2,-hh/2);mix.restore();
      mix.save();mix.globalCompositeOperation='lighter';mix.globalAlpha=.684;
      mix.drawImage(mem,ww*.005,hh*.005,ww*.99,hh*.99);mix.restore();
      mix.save();mix.globalCompositeOperation='destination-in';mix.fillStyle='rgba(0,0,0,.68)';mix.fillRect(0,0,ww,hh);mix.restore();
      history.unshift([t,guide.x,guide.y,pointer.x,pointer.y]);history=history.filter(p=>p[0]>t-.78);
      mix.save();mix.scale(scale,scale);mix.lineCap='round';mix.globalCompositeOperation='lighter';
      const delays=[20/60,15/60,10/60];
      for(let j=0;j<3;j++){
        for(let b=1;b<=(pointer.active?3:1);b+=2){
          const start=history.findIndex(p=>p[0]<=t-delays[j]);if(start<0)continue;
          const color=[[249,60,143],[112,232,164],[120,125,255]][j];
          mix.beginPath();mix.moveTo(history[0][b],history[0][b+1]);
          for(let z=1;z<=start;z++){
            const p=history[z],v=(t-p[0])/delays[j];
            mix.lineTo(p[b]+v*3*cos(24*v+t*2),p[b+1]+v*6*sin(4*v+t*3+j*.9));
          }
          mix.strokeStyle=rgba(color,b===1?.4:.18);mix.lineWidth=b===1?3.6:2;mix.stroke();
        }
      }
      mix.restore();[mem,fresh]=[fresh,mem];prevT=t;
    }
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=.65+warp*.21;c.drawImage(mem,0,0,w,h);c.restore()
  }
  const channels=new WeakMap();
  function channelFrame(image){
    if(!image||!image.naturalWidth)return null;
    if(!channels.has(image)){
      const copy=makeCanvas(256,256).getContext('2d');
      try{
        const sourceW=image.naturalHeight*1.28;
        copy.drawImage(image,(image.naturalWidth-sourceW)/2,0,sourceW,image.naturalHeight,0,0,256,256);
        channels.set(image,copy.getImageData(0,0,256,256).data);
      }catch{channels.set(image,null)}
    }
    return channels.get(image);
  }
  function draw(c,state){
    const {w,h,t,bg,pos=0,px=0,py=0,fire=0,wheel=0,intro=1,pointer={active:false},level=0,game=false,secret=0,turn=0}=state;
    const i=Math.round(pos),d=pos-i,jump=sin(abs(d)*PI);
    const mobile=w<=1024&&h>=w*.9,hero=i===0,side=i>0&&i%2===0&&i!==8;
    const col=i===5&&state.channel?colors[state.channel]:colors[i];const dim=min(w,h),art=mobile?min(w*.8,h*.39):min(w*.445,h*.63);
    const width=mobile?w*.852:min(w*.667,h*1.31);
    const p=mobile?.5:hero?.537:side?.287:.71;
    const x=w*p+px*dim*.023,y=h*(mobile?(hero?.306:.289):hero?.324:.493)+py*dim*.018+dim*.009*sin(t*1.21);
    c.save();c.fillStyle='#070610';c.fillRect(0,0,w,h);
    if(bg&&(bg.videoWidth||bg.naturalWidth||bg.width)){
      const bw=bg.videoWidth||bg.naturalWidth||bg.width,bh=bg.videoHeight||bg.naturalHeight||bg.height;
      c.save();c.translate(w*.5-px*dim*.015,h*.5-py*dim*.015);
      const s=(w>h?max(w/bh,h/bw):max(w/bw,h/bh))*(1.09+.18*jump+.033*sin(.19*t));
      c.rotate((w>h?-PI/2:0)+pos*.043+.02*sin(.28*t));const z=s*(1+pos*.045);
      c.globalAlpha=game?.36:.73;c.drawImage(bg,-bw*z*.5,-bh*z*.5,bw*z,bh*z);
      c.restore();
    }
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#070615db');shade.addColorStop(.24,'#0d08232e');shade.addColorStop(.5,'#0d082348');
    shade.addColorStop(.82,'#09051b87');shade.addColorStop(1,'#060513ec');c.fillStyle=shade;c.fillRect(0,0,w,h);
    const vignette=c.createLinearGradient(0,0,w,0);
    vignette.addColorStop(0,'#070514b8');vignette.addColorStop(.4,'#0a041205');vignette.addColorStop(.76,'#0a04120a');vignette.addColorStop(1,'#060517a8');c.fillStyle=vignette;c.fillRect(0,0,w,h);
    if(!game) {
      c.save();c.translate(mobile?w*.5:side?w*.82:w*.18,mobile?h*.75:hero?h*.716:h*.529);c.scale(mobile?w/360:w/790,h/790);
      fade(c,0,0,mobile?398:405,[6,5,19],.97);c.restore();
      fade(c,x,y,min(w*.59,h*.66),col,.11+level*.14);
    }
    c.save();c.globalCompositeOperation='lighter';
    for(let n=0;n<(mobile?245:dots.length);n++){
      const [u,v,a,z,r]=dots[n];
      let depth=.14+((z-t*.019-pos*.58)%1+1)%1;
      const dx=(u-.5)*1.37*w/depth,dy=(v-.5)*1.37*h/depth;
      const xx=w/2+dx-px*18/depth+cos(t*.26+z*22)*5,yy=h/2+dy-py*18/depth;
      if(xx<0||xx>w||yy<0||yy>h)continue;
      const lum=min(.95,.15+a*.57+.17*cos(t*(.8+r)+v*24));
      const len=jump*.12;
      c.fillStyle=c.strokeStyle=rgba(n%4?pearl:col,lum);
      if(jump>.05){c.lineWidth=.55+r;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+dx*len,yy+dy*len);c.stroke()}
      else if(n%15===0)twinkle(c,xx,yy,3+6*r,lum);
      else{const b=.43+r*r*1.9;c.beginPath();c.arc(xx,yy,b*.62,0,TAU);c.fill()}
    }
    for(let k=0;k<3;k++){
      const u=(t*.13+k*.347)%1,xx=w*(1.25-1.52*u),yy=h*(.09+k*.185+.31*u);
      const f=c.createLinearGradient(xx,yy,xx+w*.12,yy-h*.024);
      f.addColorStop(0,rgba(pearl,.78));f.addColorStop(.2,rgba(col,.43));f.addColorStop(1,rgba(col,0));
      c.lineWidth=1;c.strokeStyle=f;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+w*.12,yy-h*.024);c.stroke();twinkle(c,xx,yy,3,.86)
    }c.restore();
    const scale=pow(2,d*1.12)*(.95+.05*intro);
    const orbit=mobile?min(w*.34,h*.16):dim*.17;
    const guide=game?{x:.5*w+px*dim*.125,y:h*.64+py*dim*.11}:
      {x:hero?w*(mobile?.71:.74)+cos(t*.52)*orbit*.48:x+cos(t*.45)*(mobile?orbit:art*.59),
       y:hero?h*(mobile?.445:.62)+sin(t*.68)*orbit*.37:y+sin(t*.45)*art*.48};
    trails(c,w,h,t,guide,pointer,jump);
    const alpha=1-pow(jump,3);
    if(!game&&alpha>.003) {
      c.save();c.translate(x,y);c.scale(scale,scale);c.globalAlpha=alpha;
      if(hero){
        rings(c,0,0,width*1.24,t,col,true,level*.34,i);
        brand(c,0,0,width,t,-.106+.01*sin(t*.9)+py*.023,intro);
      }else if(i===10){
        c.save();c.rotate(-.29);c.scale(1,.77);
        for(let k=0;k<3;k++)rings(c,0,0,art*(1.21-k*.23),t+k*.9,col,false,level*.3,k);
        c.restore();fade(c,0,0,art*.43,[3,2,9],1);
        c.fillStyle='#04020e';c.beginPath();c.arc(0,0,art*.22,0,TAU);c.fill();
        brand(c,0,0,art*.91,t,-.117);
      }else{
        rings(c,0,0,art*1.22,t,col,false,fire*.46+level*.35,i);
        if(i===8&&state.still&&(state.still.naturalWidth||state.still.width)){
          c.rotate(-.074+.035*px);c.shadowBlur=32;c.shadowColor='#11062c';c.drawImage(state.still,-art*.533,-art*.3,art*1.066,art*.6);c.shadowBlur=0;
          c.strokeStyle='#f8f6ffac';c.lineWidth=1;c.strokeRect(-art*.533,-art*.3,art*1.066,art*.6);
        }else if(models[i]){
          const ang=i===6?-.136-.065*t-TAU*fire:.122*sin(t*.6)+(i===4?-.25:0);
          const yaw=.37*sin(t*.64)+px*.38+turn+(i===6?0:fire*TAU);
          const beat=i===4&&state.beats?.06*pow(.5+.5*cos(t*(6+state.beats*1.7)),5):0;
          const size=art*(.94+level*.075+.065*fire+beat);
          const img=render(models[i],min(600,Math.round(art*1.2)),yaw,.165*cos(t*.75)+py*.23,ang,col,i===5?channelFrame(state.screen):null);
          if(i===3||i===4||i===5||i===6) {
            c.save();c.globalCompositeOperation='lighter';
            for(let q=1;q<=3;q++){
              c.globalAlpha=alpha*(.103+fire*.18)*(1.25-q*.20);const tx=art*.047*q*(i===5?.68+fire:1);
              c.drawImage(img,-size/2+tx,-size/2-tx*.31,size,size);
            }c.restore();
          }
          if(i===5&&fire>.1){
            for(let k=0;k<20;k++){const sw=img.height/20;c.drawImage(img,0,k*sw,img.width,sw,-size*.5+fire*size*.08*sin(k+t*25),size*(k/20-.5),size,size/20+.5)}
          }else c.drawImage(img,-size/2,-size/2,size,size);
          if(i===3&&state.call){
            c.save();c.translate(art*.193,-art*.263);
            c.fillStyle='#fff9ff';c.beginPath();c.arc(0,0,art*.052,0,TAU);c.fill();
            c.fillStyle='#351346';c.font='bold '+art*.045+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(state.call>99?'99+':String(state.call),0,1);
            c.restore();
          }
          if(i===9){
            c.save();c.globalCompositeOperation='lighter';
            for(let k=0;k<64;k++){
              const a=TAU*k/64,f=state.bins?state.bins[k]/255:0;c.rotate(TAU/64);c.fillStyle=rgba(col,.66);c.fillRect(-1,art*.42,1.6,art*(.025+.035*(1+sin(t*2+a*8))+f*.19))
            }c.restore();
          }
          if(fire>.01){c.save();c.strokeStyle=rgba(col,fire);c.lineWidth=1.5;c.beginPath();c.arc(0,0,art*(.77-.48*fire),0,TAU);c.stroke();c.restore()}
        }
      }
      c.restore();
    }
    const gs=game?min(124,dim*.20):hero?min(w*(mobile?.228:.142),h*.228):min(83,dim*.123);
    const sheep=render('sheep',max(80,Math.round(gs*1.42)),.36+.22*sin(t*.98)+px*.16+turn*(hero?1:0),-.05+cos(t*.95)*.17,-.19+.139*sin(t*.91)+fire*(hero?TAU:0),col);
    const flock=secret>0?17:i===2&&!game?min(12,4+wheel):0;
    for(let k=0;k<flock;k++){
      const a=t*.48+TAU*k/flock, dist=secret?dim*(.24+.38*secret):art*.56;
      const s=gs*(.7+.18*sin(a*2));
      c.save();c.translate((secret?w/2:x)+cos(a)*dist,(secret?h/2:y)+sin(a)*dist*.75);c.rotate(a);c.globalAlpha=secret?min(1,4*secret):alpha*.87;c.drawImage(sheep,-s*.5,-s*.5,s,s);c.restore()
    }
    fade(c,guide.x,guide.y,gs*.86,col,.27+.22*fire);
    c.drawImage(sheep,guide.x-gs/2,guide.y-gs/2,gs,gs);
    twinkle(c,guide.x-gs*.16,guide.y-gs*.31,gs*.074,.89);
    c.restore();
    return {guide,x:hero?guide.x:x,y:hero?guide.y:y,diam:hero?gs:art*.89,art,width};
  }
  return {draw,brand,twinkle,rings};
};
