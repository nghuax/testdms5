/* INSOMNIA • background film + real-time print layers. Travel through the original production models.
   All sculptures are imported from the DMS5 production files. */
window.makeNight=function(makeCanvas,render) {
  'use strict';
  const {PI,sin,cos,sqrt,min,max,abs,exp,pow}=Math,TAU=PI*2;
  let seed=391;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const colors=[[183,158,255],[175,156,244],[205,161,248],[127,204,255],[250,143,201],[155,156,252],[255,197,153],[199,161,242],[163,176,253],[119,208,247],[201,170,255]];
  const models=['','dreamer','sheep','phone','hand','tv','clock','spaceman','','bed',''];
  // These are the crew's original pieces. Each stop has a foreground pass
  // and a second, deeper prop that the camera meets on the next bend.
  const edges=['runner','bedOrbit','facepalm',null,null,null,'chair',null,'cctv','pool','paradox'];
  const bends=['paperMoon','sheep','phone','can','cctv','runner','bedOrbit','cart','chair','clock'];
  const satellites={
    3:['phone','brain'],
    4:['can','hand'],
    5:['cart','signal','cctv'],
    6:['runner','paperMoon']
  };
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
    [[0,'#e8ecff'],[.09,'#f8f7ff'],[.29,'#c9bfe7'],[.47,'#9a90bd'],[.55,'#776d9c'],[.57,'#c3b9eb'],[.69,'#eeebff'],[.93,'#d1cde9'],[1,'#897aaa']].forEach(([p,col])=>s.addColorStop(p,col));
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
  // Adapt the channel cache from invitation background.toe on the new pointing and guide trails.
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
  // The camera moves in one common world. The coordinate of a stop is the
  // camera's resting point. Each sculpture sits ahead of it, off the flight path.
  const stride=11.6,focus=6.7;
  const sat=v=>min(1,max(0,v)),lerp=(a,b,k)=>a+(b-a)*k;
  const smooth=v=>{v=sat(v);return v*v*(3-2*v)};
  const left=k=>k>0&&k%2===0&&k!==8;
  const dust=Array.from({length:1250},()=>[rand(),rand(),rand(),rand(),rand()]);
  const point=(x,y,z)=>({x,y,z});
  function draw(c,state){
    const {w,h,t,bg,pos=0,px=0,py=0,fire=0,wheel=0,intro=1,pointer={active:false},level=0,
      game=false,secret=0,turn=0,lookX=0,lookY=0,speed=0}=state;
    const mobile=w<=1024&&h>=w*.9,dim=min(w,h),i=Math.round(pos);
    const fullCast=!!window.DMS_MESH?.phoneman;
    const subject=j=>j===7?(state.exhibitKey||'spaceman'):fullCast&&j===3?'phoneman':fullCast&&j===4?'heart':models[j];
    const step=Math.floor(pos),frac=pos-step,mix=smooth(frac),motion=sin(frac*PI);
    const xF=.5,yF=mobile?.292:.5;
    const focal=mobile?min(w*1.28,h*.76):min(w*.89,h*1.06);
    const W=w/focal,H=h/focal;
    const art=mobile?min(w*.79,h*.388):min(w*.44,h*.645);
    const width=mobile?w*.844:min(w*.665,h*1.29);
    const col=colors[step].map((v,k)=>Math.round(lerp(v,colors[min(step+1,10)][k],mix)));
    const tone=k=>k===5&&state.channel?colors[state.channel]:colors[k];
    const path=[point(0,0,0)],stations=[];
    // Distant objects occupy the space between the text and the nearest model.
    // This is also the exact position they approach from on the following move.
    for(let j=0;j<14;j++){
      const side=left(j)?-1:1;
      const sx=mobile?0:j===0?.035:side*.211;
      const sy=j===0?(mobile?-.016:-.18):-.006;
      if(j){
        const sign=left(j-1)?-1:1;
        const vx=mobile?sign*.214:j===1?.036:sign*.008;
        const vy=mobile?-.067+sin(j*2.5)*.016:j===1?.106:(j%3===0?.202:-.184);
        const base=path[j-1];
        path.push(point(base.x+W*((focus+stride)*vx-sx*focus),base.y+H*((focus+stride)*vy-sy*focus),j*stride));
      }
      const anchor=path[j];
      stations.push(point(anchor.x+W*sx*focus,anchor.y+H*sy*focus,anchor.z+focus));
    }
    function rail(u){
      const j=max(0,min(12,Math.floor(u))),v=sat(u-j),m=smooth(v),arc=sin(PI*v)**2;
      const a=path[j],b=path[j+1],sign=left(j)?-1:1;
      // Arc around the outside of each object. At the middle of a flight
      // the camera is close enough to see its side, then passes it completely.
      return point(lerp(a.x,b.x,m)-W*sign*(mobile?.29:j===0?.16:.76)*arc,
        lerp(a.y,b.y,m)+H*(j===0?.61:.34*cos(1.72*j))*arc, u*stride);
    }
    const base=rail(pos),bank=(left(step)?1:-1)*motion*motion;
    const orbitX=lookX+.112*px+.041*sin(t*.38),orbitY=lookY+.071*py+.024*cos(t*.49);
    const yaw=orbitX+bank*.077,pitch=orbitY+.04*motion*motion*cos(step*1.78);
    const roll=bank*.126+orbitX*.095+.011*sin(.43*t);
    const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
    const offX=focus*sin(orbitX)*.84,offY=focus*sin(orbitY)*.81;
    const eye=point(base.x-offX,base.y-offY,base.z+focus*.77*(1-cos(orbitX)*cos(orbitY))+.134*sin(t*.53)-(1-intro)*1.85);
    function view(x,y,z){
      const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z;
      const a=cy*dx-sy*dz,b=sy*dx+cy*dz;
      const v=cp*dy-sp*b,d=cp*b+sp*dy;
      const X=cr*a-sr*v,Y=sr*a+cr*v;
      const f=focal/max(.12,d);
      return {x:X,y:Y+(yF-.5)*H*d,z:d,sx:w*xF+f*X,sy:h*yF+f*Y,f};
    }
    const project=p=>view(p.x,p.y,p.z);
    const offset=(p,x,y,z)=>point(p.x+x,p.y+y,p.z+z);
    const visible=(p,r=0)=>p.z>.2&&p.sx>=-r&&p.sx<=w+r&&p.sy>=-r&&p.sy<=h+r;
    const anchors=stations.map((p,k)=>offset(p,.085*sin(t*.58+k),.093*cos(t*.85-k),.13*sin(t*.38+k)));
    const active=project(anchors[i]);
    const items=[];
    // Per-vertex perspective on the original DMS5 meshes. Keep lights, trails,
    // hit areas and the browser's postcard in the same view as the meshes.
    function sculpture(key,P,radius,rx,ry,rz,color,alpha,id,screen=null){
      if(!key||alpha<.009||P.z<.35||!visible(P,radius*P.f*1.9))return;
      items.push({key,id,x:P.x,y:P.y,z:P.z,radius,
        yaw:rx+yaw,pitch:ry-pitch,roll:rz-roll,color,alpha:sat(alpha),screen});
    }
    c.save();
    c.fillStyle='#03020a';c.fillRect(0,0,w,h);
    if(bg&&(bg.videoWidth||bg.naturalWidth||bg.width)){
      const bw=bg.videoWidth||bg.naturalWidth||bg.width,bh=bg.videoHeight||bg.naturalHeight||bg.height;
      const rotate=.045*sin(pos*.81+t*.06)+roll*.45;
      c.save();c.translate(w*(.5-.076*yaw-.028*sin(pos*.94)),h*(.5-.095*pitch-.033*cos(pos*1.26)));
      c.rotate((w>h?-PI/2:0)+rotate);
      const s=(w>h?max(w/bh,h/bw):max(w/bw,h/bh))*(1.23+abs(rotate)*1.32+.039*sin(.19*t));
      c.globalAlpha=game?.28:.46;c.drawImage(bg,-bw*s*.5,-bh*s*.5,bw*s,bh*s);c.restore();
    }
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#030211dd');shade.addColorStop(.24,'#08051840');shade.addColorStop(.53,'#09051b54');
    shade.addColorStop(.84,'#04031592');shade.addColorStop(1,'#03020af0');c.fillStyle=shade;c.fillRect(0,0,w,h);
    const horizon=project(rail(pos+1.1));
    fade(c,horizon.sx,horizon.sy,dim*.66,[4,3,14],.87);
    fade(c,horizon.sx,horizon.sy,dim*.29,col,.125);
    // Silvery hoops stationed along the flight path. Every arc is projected
    // from 3D, with near-plane clipping and depth-dependent haze.
    function arc(center,rx,ry,start,len,twist,depth,rot,stroke,lw,steps=64,wobble=0){
      const u=cos(rot),v=sin(rot),z=cos(twist),q=sin(twist);
      let open=false,last=null;
      c.beginPath();
      for(let j=0;j<=steps;j++){
        const a=start+j*len/steps;
        const r=1+wobble*sin(a*3+t*.24);
        const X=rx*r*cos(a),Y=ry*r*sin(a);
        const p=view(center.x+u*X-v*z*Y,center.y+v*X+u*z*Y,center.z+q*Y+depth*sin(a*2+t*.18));
        if(p.z<.46){open=false;continue}
        if(!open)c.moveTo(p.sx,p.sy);else c.lineTo(p.sx,p.sy);
        last=p;open=true;
      }
      c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();return last;
    }
    c.save();c.globalCompositeOperation='lighter';
    const trailP=mobile?.74:1;
    if(!game){
      for(let j=Math.floor(pos*3)+9;j>=Math.floor(pos*3)-1;j--){
        const u=(j+.42)/3,range=u-pos,C=rail(u),a=t*.155+j*1.85;
        const f=smooth((range+.11)/.29)*smooth((3.12-range)/1.6);
        if(f<.005)continue;
        const R=(mobile?2.3:3.36)*(1+.055*sin(t*.45+j));
        const rx=R*(mobile?1:1.33),ry=R*(mobile?1.14:.94);
        const spin=.23*cos(j*1.27+t*.16)+.13*j;
        const tilt=.39*sin(j*1.5+.9)+.07*cos(.37*t);
        const ink=(j%3===0)?ice:col;
        arc(C,rx,ry,0,TAU,tilt,.31,spin,rgba(ink,.21*f),.88,90,.041);
        arc(C,rx*1.028,ry*1.028,0,TAU,tilt+.021,.31,spin,rgba(ink,.117*f),.55,90,.041);
        const head=arc(C,rx,ry,a,.92,tilt,.31,spin,rgba(pearl,.67*f),1.04,28,.041);
        if(head&&visible(head))twinkle(c,head.sx,head.sy,min(10,head.f*.041),f*.91);
        if(range<1.42){
          arc(C,rx*.966,ry*.966,a+PI,1.73,tilt,.31,spin,rgba(ink,.55*f),.81,36,.041);
          c.setLineDash([1.1,5.7]);arc(C,rx*.951,ry*.951,a+PI,2.02,tilt,.31,spin,rgba(pearl,.64*f),1.24,42,.041);c.setLineDash([]);
        }
      }
      // Two tapered streams of luminous motes thread the rings at different radii.
      for(let j=0;j<2;j++){
        let prev=null;
        const count=mobile?114:160;
        for(let k=0;k<count;k++){
          const u=(Math.floor(pos*52)+k)/52;
          const C=rail(u),a=u*3.25+.16*t+j*PI+.24*cos(1.15*u);
          const R=(mobile?1.82:2.79)+.17*cos(u*4.2+t*.24);
          const tail=view(C.x+R*1.34*cos(a),C.y+R*sin(a),C.z);
          const alpha=smooth((u-pos)*3.1)*smooth((2.7-u+pos)*.72);
          if(prev&&prev.z>.66&&tail.z>.66&&(visible(tail,46)||visible(prev,46))){
            c.strokeStyle=rgba(j?ice:col,alpha*.56);c.lineWidth=.94;
            c.beginPath();c.moveTo(prev.sx,prev.sy);c.lineTo(tail.sx,tail.sy);c.stroke();
            if((k+Math.floor(pos*52))%4===0){
              c.fillStyle=rgba(pearl,.84*alpha);const r=min(2.6,max(.76,tail.f*.012));c.beginPath();c.arc(tail.sx,tail.sy,r,0,TAU);c.fill();
            }
          }
          prev=tail;
        }
      }
    }
    // A stable star volume, with close flecks overtaking distant pinpoints.
    const nearStart=Math.floor(pos+.02*t);
    for(let n=0;n<(mobile?785:dust.length);n++){
      const [u,v,a,z,r]=dust[n];
      const band=nearStart+((n%4-nearStart%4+4)%4);
      const depth=band+z-.02*t;
      const d=depth-pos;
      if(d<.014||d>3.19)continue;
      const origin=rail(depth),R=.73+u*6.2,theta=v*TAU+t*.015;
      const p=view(origin.x+cos(theta)*R*trailP*1.33,origin.y+sin(theta)*R,origin.z);
      if(!visible(p,12))continue;
      const Z=sat(p.f*.006),lum=smooth(d*9)*smooth(3.13-d)*(.15+.56*a+.13*cos(t*(.83+r)+v*26));
      const size=min(3.9,max(.28,(.003+.018*r*r)*p.f));
      const stretch=min(.126,.034*abs(speed)+.027*motion);
      const ink=n%5?pearl:col;
      if(stretch>.005){
        const amt=stretch*Z;
        const tip=view(origin.x+cos(theta)*R*trailP*1.33,origin.y+sin(theta)*R,origin.z-amt*p.z);
        c.lineWidth=max(.52,size*.77);c.strokeStyle=rgba(ink,lum);
        c.beginPath();c.moveTo(p.sx,p.sy);c.lineTo(tip.sx,tip.sy);c.stroke()
      }else if(n%16===0)twinkle(c,p.sx,p.sy,min(12,2.35+size*2.8),lum,ink);
      else{c.fillStyle=rgba(ink,lum);c.beginPath();c.arc(p.sx,p.sy,size,0,TAU);c.fill()}
    }
    c.restore();
    const foreground=[];
    const depthOpacity=z=>sat((z-.48)/2.3)*(1-smooth((z-9)/28)*.97)*smooth((41-z)/10);
    let tag=null;
    // Project each stop, including the next two distant pieces. Distance and
    // occlusion control visibility. There is no scene swap at the halfway mark.
    if(!game){
      for(let j=min(10,step+4);j>=max(0,step-1);j--){
        const C=anchors[j],P=project(C);
        if(P.z<.36||P.z>41)continue;
        const hot=1-smooth(abs(pos-j)*1.19),ink=tone(j);
        const a=depthOpacity(P.z)*(j===8?1-.86*smooth(1-abs(pos-7)*1.3):1);
        const distance=P.z,rel=P.f*focus/focal;
        const act=state.index===undefined?i===j:state.index===j;
        const pulse=act?fire:0,rotate=act?turn:0;
        const frameR=art*focus/focal,xc=P.sx,yc=P.sy;
        const unit=frameR*P.f;
        if(!visible(P,1.25*unit))continue;
        if(a>.12)fade(c,xc,yc,min(1.05*dim,unit*.84),ink,a*(.096+level*.06));
        if(j===0){
          if(!visible(P,width*rel*.68))continue;
          c.save();c.globalAlpha=a;
          const tilt=-.115+.013*sin(t*.7)+roll*.77+pitch*.074;
          rings(c,xc,yc,width*rel*1.18,t,ink,true,level*.33,0);
          c.translate(xc,yc);c.transform(1,0,-yaw*.33,1,0,0);
          brand(c,0,0,width*rel,t,tilt,intro);c.restore();
          continue;
        }
        // A set of slanted orbits wraps each object. Near arcs are composited
        // over the subject, far arcs behind, just like the surrounding particles.
        const phase=(j===6?-.22:.56*sin(.34*j+.22*t))-.24+roll;
        const spin=1.04+.24*sin(t*.36+j*.98);
        const r=frameR*(.655+.047*sin(t*.6+j)+level*.09);
        c.save();c.globalCompositeOperation='lighter';
        const layers=distance<12?9:4;
        for(let k=0;k<layers;k++){
          const v=k/(layers-1),angle=phase+v*.46-.23;
          const radius=r*(1+.06*sin(v*PI+1.3*t));
          const shade=k%3===0?pearl:ink;
          arc(C,radius,radius,0,TAU,spin+.15*cos(v*PI),.036,angle,rgba(shade,a*(.09+.14*(1-v))),.75,60);
        }
        c.restore();
        if(P.z<14){
          foreground.push(()=>{
            c.save();c.globalCompositeOperation='lighter';
            const arcStart=PI+.5+.43*sin(t*.54+j);
            const lead=arc(C,r,r,arcStart,1.36,spin,0,phase,rgba(ink,.51*a),1.06,42);
            if(lead&&visible(lead))twinkle(c,lead.sx,lead.sy,min(10,unit*.016),a*.91);
            c.restore();
          });
        }
        if(j===10){
          // The final eclipse sits at the end of the same route.
          c.save();c.globalAlpha=a;c.translate(xc,yc);c.rotate(-.24+roll);
          c.scale(1,.78);
          for(let k=0;k<3;k++)rings(c,0,0,unit*(1.24-k*.21),t+k*.9,ink,false,level*.3,k);
          c.restore();
          c.save();c.globalAlpha=a;
          fade(c,xc,yc,unit*.42,[3,2,9],.95);
          c.fillStyle='#04020e';c.beginPath();c.arc(xc,yc,unit*.237,0,TAU);c.fill();
          brand(c,xc,yc,unit*.9,t,-.12+roll);c.restore();
        }else if(j===8){
          if(state.still&&(state.still.naturalWidth||state.still.width)){
            c.save();c.globalAlpha=a;c.translate(xc,yc);c.rotate(-.078+roll+.038*px);
            c.transform(1,-.036*yaw,-pitch*.19,1,0,0);
            c.shadowBlur=24;c.shadowColor='#160834';c.drawImage(state.still,-unit*.525,-unit*.295,unit*1.05,unit*.59);c.shadowBlur=0;
            c.strokeStyle='#f8f4ffab';c.lineWidth=1;c.strokeRect(-unit*.525,-unit*.295,unit*1.05,unit*.59);c.restore();
          }
        }else{
          const key=subject(j);
          const enter=j===7?(state.entrance||0):0;
          const slip=enter*abs(enter);
          const ang=j===6?-.136-.065*t-TAU*pulse:.126*sin(t*.6+j)+(j===4?-.17:0);
          const rot=.31*sin(t*.64+j*.31)+px*.15+rotate+slip*1.18+(j===6||j===4?0:pulse*TAU);
          const beat=j===4?.041*pow(.5+.5*cos(t*(5.5+(state.beats||0)*1.85)),6):0;
          const fit=j===7?(mobile?.76:h<600?.79:.926)*(key==='cctv'?1.17:1):j===3?1.06:j===4?.91:1;
          const radius=frameR*(.38+.032*level+.037*pulse+beat)*fit;
          const screen=j===5?channelFrame(state.screen):null;
          const tilt=.14*cos(t*.75)+py*.092;
          const center=enter?project(offset(C,slip*.4*frameR,0,abs(slip)*3.4)):P;
          sculpture(key,center,radius,rot,tilt,ang,ink,a*(1-abs(slip)),'main'+j+key,screen);
          // Keep the props clear of the centre while moving from behind the
          // subject to the near side of its orbit. Sheep still follow the count.
          if(j>=2&&j<=6&&distance<19){
            const flock=j===2,others=satellites[j];
            const copies=flock?min(12,4+wheel):others.length;
            const reach=r*(flock?1:j>=5?.89:.8);
            const slant=flock?spin:.44+.095*sin(t*.45+j);
            for(let n=0;n<copies;n++){
              const prop=flock||!fullCast?models[j]:others[n];
              const angle=TAU*n/copies+t*(j===6?-.26:flock?.298:.213)+j+(j===6?-pulse*TAU:0);
              const xx=reach*cos(angle),yy=reach*sin(angle)*cos(slant);
              const q=project(offset(C,xx*cos(phase)-yy*sin(phase),xx*sin(phase)+yy*cos(phase),reach*sin(angle)*sin(slant)));
              const aa=sat((q.z-.65)/1.25)*a*(.46+.46*hot)*smooth((19-distance)/7);
              const size=flock?.215:prop==='runner'||prop==='paperMoon'||prop==='cctv'?.35:prop==='cart'||prop==='can'?.32:.259;
              const orbitYaw=flock?angle+rot:.45*cos(angle+t*.32)+rotate*.28;
              sculpture(prop,q,radius*size,orbitYaw,-.12*cos(angle),sin(angle)*.35,ink,aa,'orbit'+j+'-'+n);
            }
          }
          if(j===3&&state.call&&distance<17)tag={x:xc+(fullCast?.083:.185)*unit,y:yc-(fullCast?.337:.265)*unit,r:.046*unit,a};
          if(j===5&&pulse>.1){
            const d=radius*pulse*.14;
            for(let side of [-1,1])sculpture('tv',project(offset(C,side*d,0,.19)),radius,rot,tilt,ang,side===1?ice:lilac,.21*pulse*a,'echo'+side,screen);
          }
          if(j===9&&distance<21){
            c.save();c.globalAlpha=a;c.translate(xc,yc);c.rotate(roll);
            for(let k=0;k<64;k++){
              const m=TAU*k/64,f=state.bins?state.bins[k]/255:0;c.rotate(TAU/64);c.fillStyle=rgba(ink,.66);
              c.fillRect(-1,unit*.426,1.6,unit*(.025+.035*(1+sin(t*2+m*8))+f*.18))
            }c.restore();
          }
          if(pulse>.01){c.save();c.strokeStyle=rgba(ink,pulse);c.lineWidth=1.5;c.beginPath();c.arc(xc,yc,unit*(.77-.48*pulse),0,TAU);c.stroke();c.restore()}
        }
      }
      // Pass small, full-depth landmarks at the edge of the frame. Their size
      // grows continuously on approach, before they leave the field of view.
      for(let j=max(0,step);j<=min(10,step+2);j++){
        const root=path[j],dir=left(j)?-1:1,ink=tone(j);
        const obj=fullCast?edges[j]:models[j]||'sheep';
        const near=mobile?3.33:3.7;
        const x=dir*(j===0?-.398:mobile?.413:.416);
        const y=mobile?-.078:j===0?-.164:.307;
        const p=project(offset(root,near*W*x+.104*sin(t*.47+j),near*H*y+.115*cos(t*.58+j),near+.15*cos(t*.51)));
        const alpha=smooth((p.z-.54)/1.48)*.82*smooth((13-p.z)/8.5);
        const scale=mobile?.079:j===0?.092:j===10?.122:.097;
        if(obj&&j!==7)sculpture(obj,p,dim*near/focal*scale,.39*sin(t*.6+j)-.1,-.12,.31*cos(t*.5+j),ink,alpha,'edge'+j);
        if(j===10)continue;
        // A second passing group gives the middle of each flight real scale.
        const Q=rail(j+.53),q=project(offset(Q,dir*(mobile?-.98:-2.22),.77*sin(1.8*j+t*.32),1.81+.14*cos(t*.83)));
        const a=smooth((q.z-.78)/1.52)*smooth((11-q.z)/6.5)*smooth((pos-j+.025)/.32);
        sculpture(fullCast?bends[j]:j%2?'phone':'sheep',q,.48,.63*sin(t*.4+j),.36*cos(j+t),sin(j+t*.7)*.61,ink,a*.83,'bend'+j);
      }
    }
    // The guide flies ahead through each bend and slows as you arrive.
    function guidePose(j){
      if(j===0)return [.746+.04*cos(.72*t),mobile?.423+.018*sin(t):.626+.049*sin(t*.74),1];
      const side=left(j)?-1:1;
      return [mobile?.791+.052*sin(t*.5+j):.5+side*(.311+.058*sin(.54*t+j)),
        mobile?.409+.018*cos(t*.67+j):.736+.079*cos(t*.66+j),j>=3&&j<=6?.375:.55];
    }
    const A=guidePose(step),B=guidePose(min(10,step+1));
    const gx=lerp(lerp(A[0],B[0],mix),.51+bank*.055,motion*.73);
    const gy=lerp(lerp(A[1],B[1],mix),mobile?.305:.49,motion*.77);
    const guide=game?{x:w*.5+px*dim*.125,y:h*.64+py*dim*.11}:
      {x:w*gx-dim*.11*orbitX,y:h*gy-dim*.103*orbitY};
    const gs=game?min(126,dim*.21):min(w*(mobile?.219:.142),h*.226)*lerp(A[2],B[2],mix)*(1-.39*motion)*smooth(abs(pos-7)*1.5);
    const gz=game?3.88:3.62+3.98*motion;
    const g=point((guide.x-w*.5)*gz/focal,(guide.y-h*.5)*gz/focal,gz);g.sx=guide.x;g.sy=guide.y;g.f=focal/gz;
    sculpture('sheep',g,gs*.415/g.f,.286+.21*sin(t*.91)+px*.19+(i===0?turn:0)+motion*.97,
      -.055+.139*cos(t*.96),-.16+.138*sin(t*.91)+(i===0?fire*TAU:0)+bank*.44,col,1,'guide');
    if(secret>0&&!game){
      for(let k=0;k<17;k++){
        const a=t*.52+TAU*k/17,r=dim*(.22+.41*secret);
        const z=4.3+1.6*sin(a);
        const p=point(r*cos(a)*z/focal,r*sin(a)*z*.73/focal,z);
        p.sx=w*.5+r*cos(a);p.sy=h*.5+r*sin(a)*.73;p.f=focal/z;
        sculpture('sheep',p,dim*.139/focal,a,-.16,a*.34,col,min(1,4*secret),'flock'+k);
      }
    }
    trails(c,w,h,t,guide,pointer,motion);
    if(gs>1)fade(c,guide.x,guide.y,gs*.82,col,.21+.14*fire);
    render.scene(c,w,h,focal,items,state.hover);
    for(const paint of foreground)paint();
    if(tag){
      c.save();c.translate(tag.x,tag.y);c.globalAlpha=tag.a;
      c.fillStyle='#fff9ff';c.beginPath();c.arc(0,0,tag.r,0,TAU);c.fill();
      c.fillStyle='#351346';c.font='bold '+tag.r*.94+'px Arial';c.textAlign='center';c.textBaseline='middle';
      c.fillText(state.call>99?'99+':String(state.call),0,1);c.restore();
    }
    if(gs>1)twinkle(c,guide.x-gs*.16,guide.y-gs*.31,gs*.064,.9);
    // Keep the controls and type crisp above the darker printed image.
    c.fillStyle='rgba(3,2,12,.068)';c.fillRect(0,0,w,h);
    // Keep editorial copy legible when props fly close to the screen.
    if(!game){
      const shade=1-smooth(abs(pos-i)*2.66);
      c.save();c.translate(mobile?w*.5:left(i)?w*.805:w*.175,mobile?h*.755:i===0?h*.733:h*.524);
      c.scale(mobile?w/350:w/760,h/808);fade(c,0,0,mobile?362:330,[5,4,17],.97*shade);c.restore();
    }
    c.restore();
    return {guide,x:i===0?guide.x:active.sx,y:i===0?guide.y:active.sy,diam:i===0?gs:min(art*1.16,art*.89*focus*active.f/focal),art,width};
  }
  return {draw,brand,twinkle,rings};
};
