/* Native DMS5 sculpture viewer. Orthographic, right-handed, Y up, camera on +Z.
   Draw the returned transparent canvas before using the same size again. */
(function(global){
  'use strict';
  const metal=0, enamel=1, pearl=2, bright=3, glass=4, pupil=5, felt=6;
  const channel=v=>v<0?0:v>255?255:v|0;
  const pack=(r,g,b,k)=>(channel(r)|(channel(g)<<8)|(channel(b)<<16)|(channel(k)<<24))>>>0;
  const exp=Math.exp;
  const sq=x=>x*x;
  let atlas;
  // Orthographic environment captured on a hemisphere in octahedral coordinates.
  // RGB stores studio light and the fourth channel stores the accent reflection.
  function studio(){
    const a=new Uint32Array(7*65536);
    for(let j=0;j<256;j++)for(let i=0;i<256;i++){
      const u=i/127.5-1,v=j/127.5-1,w=Math.max(0,1-Math.abs(u)-Math.abs(v));
      const f=1/Math.sqrt(u*u+v*v+w*w);
      const x=u*f,y=v*f,z=w*f;
      const X=2*x*z,Y=2*y*z,Z=2*z*z-1;
      const key=Math.max(0,.6*z-.54*x+.59*y);
      const soft=exp(-sq((X+.53)/.52)-sq((Y-.58)/.39)-sq((Z-.55)/.89));
      const lobes=exp(-sq((X+.43)/.36)-sq((Y-.65)/.15)-sq((Z-.69)/.74));
      const sun=exp(-sq((x+.33)/.07)-sq((y-.28)/.11));
      const band=(Y-.26+.18*X+.16*Z);
      const strip=exp(-sq(band/.09))*Math.max(0,.36+.68*Z);
      const edge=exp(-sq(z/.30)),bleed=exp(-sq((z-.24)/.08));
      const pink=exp(-sq((x-.69+.21*y)/.12))*Math.max(0,.67+.7*y);
      const cyan=exp(-sq((x+.74+.19*y)/.065))*Math.max(0,.7-.7*y);
      const side=exp(-sq((X-.74-.23*Y)/.075))*Math.max(0,-Z+.12);
      const line=exp(-sq((Y+.68+.19*X)/.065))*Math.max(0,.48-.59*X);
      const floor=exp(-sq((Y+.77)/.27))*(.66-.32*X), rim=edge*.83+bleed*.43;
      const shadow=exp(-sq((Y+.23+.28*X)/.25))*Math.max(0,Z);
      const silver=key*61+soft*98+lobes*133+sun*220+strip*85+side*192+rim*113+line*95;
      const purple=.24+.36*Math.max(0,x)+.55*floor+.65*rim+.4*pink-.15*shadow;
      const t=(j<<8)|i;
      a[t]=pack(6+silver+39*pink+42*cyan+32*floor,
        3+silver*.96+12*pink+148*cyan+17*floor,17+silver+64*pink+180*cyan+67*floor,178*purple);
      const lacquer=key*19+soft*41+lobes*90+sun*225+strip*42+side*170+edge*128+bleed*42+line*56;
      a[t+65536*enamel]=pack(4+lacquer+16*pink+10*cyan,2+lacquer*.93+8*pink+83*cyan,
        12+lacquer+48*pink+123*cyan+24*floor,68*purple);
      const satin=55+key*98+soft*57+lobes*38+sun*80+strip*28+side*60+rim*52+line*42;
      a[t+65536*pearl]=pack(satin+55*pink,satin*.94+52*cyan-9,satin+35+49*cyan+47*pink,141*purple);
      const k=180+key*59+rim*60;
      a[t+65536*bright]=pack(k-21,k-11,k+6,62);
      const beam=exp(-sq((y-.15*x+.012)/.056));
      const glow=4+35*y+strip*67+soft*63+lobes*61+rim*100+beam*39;
      a[t+65536*glass]=pack(12+glow+10*pink+27*beam,glow+12+42*cyan,glow+52+44*cyan+29*beam,85+83*y+45*x+42*beam);
      a[t+65536*pupil]=pack(6+105*sun,4+116*sun,21+139*sun,0);
      const light=21+key*101+soft*37+sun*34+rim*91+line*22;
      a[t+65536*felt]=pack(light+13*pink,light*.88+22*cyan,light+25+35*cyan,104*purple);
    }
    return a;
  }
  function decode(encoded,Type){
    const raw=atob(encoded),bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    return new Type(bytes.buffer);
  }
  function prepare(key,obj){
    const p=decode(obj.p,Float32Array),n=decode(obj.n,Float32Array),idx=decode(obj.i,Uint16Array);
    const xyz=new Float32Array(p.length),norm=new Float32Array(p.length);
    const mat=new Uint8Array(idx.length/3);
    // The keeper's glowing eye meshes and outer body share one OBJ material.
    // Follow triangle connectivity so the split does not cut through eye caps.
    let eyes;
    if(obj.groups.some(g=>g[0]==='emission') && p.length/3>=4802){
      eyes=new Uint8Array(p.length/3);eyes[2255]=eyes[2256]=1;
      for(let pass=0;pass<24;pass++){
        let changed=false;
        for(let i=0;i<idx.length;i+=3){
          const a=idx[i],b=idx[i+1],c=idx[i+2];
          const sum=eyes[a]+eyes[b]+eyes[c];
          if(sum>0&&sum<3){eyes[a]=eyes[b]=eyes[c]=1;changed=true}
        }
        if(!changed)break;
      }
    }
    for(const [group,start,count] of obj.groups){
      const name=group.toLowerCase();
      let kind=metal;
      if(/dark|black|housing|^phone$|mantle/.test(name))kind=enamel;
      if(/tick|hour hand|minute hand|notification|lights|eyes/.test(name))kind=bright;
      if(/wool/.test(name))kind=pearl;
      if(/hat_band|bell_shade/.test(name))kind=enamel;
      if(/necklace/.test(name))kind=bright;
      if(/screen/.test(name))kind=glass;
      for(let i=start;i<start+count;i+=3){
        const v=idx[i];
        let m=kind;
        // The source mesh has compound groups, in fixed OBJ vertex order.
        if(name==='wool' && v>=3362 && v<3590)m=bright;
        if(name==='dark' && ((v>=3988&&v<4102)||(v>=4216&&v<4330)))m=pupil;
        if(name==='clock'){
          if(v>=840)m=(v>=1624&&v<1704)?enamel:bright;
          else if(v>=728)m=enamel;
        }
        if(name==='bed')m=v>=304?pearl:v>=152?enamel:felt;
        if(name==='emission'){
          // Bright eye caps and the softly translucent silver outer shell.
          m=eyes&&eyes[v]?bright:metal;
        }
        mat[i/3]=m;
      }
    }
    // A wide gradation across the curved CRT glass and watch crystal.
    // These small normal offsets follow the model, including during rotations.
    for(let j=0;j<p.length;j+=3){
      const v=j/3;
      let bend=0;
      if(key==='clock' && v>=728 && v<840)bend=.225;
      if(key==='tv' && v>=6818 && v<8017)bend=.47;
      if(key==='phone' && v>=96 && v<192)bend=.37;
      if(key==='bed' && v<152)bend=.19;
      if(bend){
        n[j]+=p[j]*bend;
        n[j+1]+=p[j+1]*bend;
        const inv=1/Math.hypot(n[j],n[j+1],n[j+2]);
        n[j]*=inv;n[j+1]*=inv;n[j+2]*=inv;
      }
    }
    return {p,n,idx,xyz,norm,mat,clock:key==='clock'};
  }
  function project(model,size,yaw,pitch,roll){
    const {p,n,xyz,norm}=model;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cz=Math.cos(roll),sz=Math.sin(roll);
    const a=cz*cy-sz*sx*sy,b=-sz*cx,c=cz*sy+sz*sx*cy;
    const d=sz*cy+cz*sx*sy,e=cz*cx,f=sz*sy-cz*sx*cy;
    const g=-cx*sy,h=sx,k=cx*cy;
    let r=1;
    for(let j=0;j<p.length;j+=3){
      let x=p[j],y=p[j+1],z=p[j+2];
      const X=a*x+b*y+c*z,Y=d*x+e*y+f*z;
      r=Math.max(r,Math.abs(X),Math.abs(Y));
      xyz[j]=X;xyz[j+1]=Y;xyz[j+2]=g*x+h*y+k*z;
      x=n[j];y=n[j+1];z=n[j+2];
      norm[j]=a*x+b*y+c*z;
      norm[j+1]=d*x+e*y+f*z;
      norm[j+2]=g*x+h*y+k*z;
    }
    // Only reduce framing if the oblique silhouette would graze the canvas.
    const radius=size*Math.min(.418,.468/r),mid=(size-1)*.5;
    for(let j=0;j<xyz.length;j+=3){xyz[j]=mid+radius*xyz[j];xyz[j+1]=mid-radius*xyz[j+1]}
  }
  // Filter broad reflective surfaces with packed, two-lane linear interpolation.
  function mix(a,b,weight){
    const m=0x00ff00ff;
    const lo=(((a&m)*(256-weight)+(b&m)*weight)>>>8)&m;
    const hi=((((a>>>8)&m)*(256-weight)+((b>>>8)&m)*weight)&0xff00ff00);
    return lo|hi;
  }
  function draw(model,target,color,screen){
    const {xyz:p,norm:n,idx,mat}=model;
    const {size,zbuf,pixels}=target;
    const red=color[0]/255,green=color[1]/255,blue=color[2]/255;
    const tex=atlas;
    pixels.fill(0);zbuf.fill(-100);
    for(let t=0;t<idx.length;t+=3){
      const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;
      const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],cx=p[c],cy=p[c+1];
      const ux=by-cy,uy=cx-bx,vx=cy-ay,vy=ax-cx;
      const det=ux*vy-uy*vx;
      if(det>=-1e-6)continue;
      const lo=Math.ceil(Math.min(ax,bx,cx)),hi=Math.floor(Math.max(ax,bx,cx));
      const top=Math.ceil(Math.min(ay,by,cy)),bottom=Math.floor(Math.max(ay,by,cy));
      if(lo>hi||top>bottom)continue;
      const iz=1/det,zc=p[c+2],za=(p[a+2]-zc)*iz,zb=(p[b+2]-zc)*iz;
      const nx=n[c],ny=n[c+1],nz=n[c+2];
      const x1=(n[a]-nx)*iz,y1=(n[a+1]-ny)*iz,z1=(n[a+2]-nz)*iz;
      const x2=(n[b]-nx)*iz,y2=(n[b+1]-ny)*iz,z2=(n[b+2]-nz)*iz;
      const surface=mat[t/3]<<16;
      const filter=surface===(glass<<16)||(model.clock&&surface===(enamel<<16));
      for(let y=top;y<=bottom;y++){
        let u=ux*(lo-cx)+uy*(y-cy),v=vx*(lo-cx)+vy*(y-cy),off=y*size+lo;
        for(let x=lo;x<=hi;x++,u+=ux,v+=vx,off++){
          if(u>1e-6||v>1e-6||u+v<det-1e-6)continue;
          const depth=zc+za*u+zb*v;
          if(depth<zbuf[off])continue;
          zbuf[off]=depth;
          const X=nx+x1*u+x2*v,Y=ny+y1*u+y2*v,Z=nz+z1*u+z2*v;
          const s=127.499/(Math.abs(X)+Math.abs(Y)+Math.abs(Z)+1e-10);
          let light;
          if(filter){
            const U=Math.max(0,Math.min(254.999,127.5+X*s)),V=Math.max(0,Math.min(254.999,127.5+Y*s));
            const base=surface|(V<<8)|(U|0),du=(U*256)&255,dv=(V*256)&255;
            light=mix(mix(tex[base],tex[base+1],du),mix(tex[base+256],tex[base+257],du),dv);
          }else light=tex[surface|((128+Y*s)<<8)|((128+X*s)|0)];
          const accent=light>>>24;
          let R=Math.min(255,(light&255)+accent*red);
          let G=Math.min(255,((light>>>8)&255)+accent*green);
          let B=Math.min(255,((light>>>16)&255)+accent*blue);
          // Bind the selected Lull frame to the original glass using local vertex coordinates.
          if(screen&&surface===(glass<<16)){
            const base=model.p;
            const X=base[c]+((base[a]-base[c])*u+(base[b]-base[c])*v)*iz;
            const Y=base[c+1]+((base[a+1]-base[c+1])*u+(base[b+1]-base[c+1])*v)*iz;
            const sx=channel((X+.9492)*181),sy=channel((.3993-Y)*227);
            const j=(sy*256+sx)*4;
            const signal=sy%4===0?.55:.84;
            R=channel(R*.36+screen[j]*signal);
            G=channel(G*.36+screen[j+1]*signal);
            B=channel(B*.44+screen[j+2]*signal);
          }
          pixels[off]=0xff000000|(B<<16)|(G<<8)|R;
        }
      }
    }
  }
  global.makeSculptures=function(makeCanvas,models){
    if(!atlas)atlas=studio();
    const cache=new Map(),targets=new Map();
    return function render(key,size,yaw=0,pitch=0,roll=0,accent=[197,168,255],screen=null){
      let model=cache.get(key);
      if(!model){model=prepare(key,models[key]);cache.set(key,model)}
      let target=targets.get(size);
      if(!target){
        const canvas=makeCanvas(size,size),ctx=canvas.getContext('2d'),img=ctx.createImageData(size,size);
        const pixels=new Uint32Array(img.data.buffer,img.data.byteOffset,size*size);
        target={size,canvas,ctx,img,pixels,zbuf:new Float32Array(size*size)};
        if(targets.size>=4)targets.delete(targets.keys().next().value);
        targets.set(size,target);
      }
      project(model,size,yaw,pitch,roll);
      draw(model,target,accent,screen);
      target.ctx.putImageData(target.img,0,0);
      return target.canvas;
    };
  };
})(window);
