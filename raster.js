/* DMS5 sculptures. Full-frame perspective rendering and individual studio views.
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
    // The team exports use signed, normalized coordinates. Decode each only
    // when it first comes into view, then share it across the whole route.
    const p=obj.q?Float32Array.from(decode(obj.p,Int16Array),v=>v/32767):decode(obj.p,Float32Array);
    const n=obj.q?Float32Array.from(decode(obj.n,Int8Array),v=>v/127):decode(obj.n,Float32Array);
    const idx=decode(obj.i,Uint16Array);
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
    let extent=0;
    for(let i=0;i<p.length;i+=3)extent=Math.max(extent,p[i]*p[i]+p[i+1]*p[i+1]+p[i+2]*p[i+2]);
    return {p,n,idx,xyz,norm,mat,bound:Math.sqrt(extent),clock:key==='clock'};
  }
  const violet=[197,168,255],matrix=new Float64Array(9);
  function rotate(m,yaw=0,pitch=0,roll=0){
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cz=Math.cos(roll),sz=Math.sin(roll);
    m[0]=cz*cy-sz*sx*sy;m[1]=sz*cy+cz*sx*sy;m[2]=-cx*sy;
    m[3]=-sz*cx;m[4]=cz*cx;m[5]=sx;
    m[6]=cz*sy+sz*sx*cy;m[7]=sz*sy-cz*sx*cy;m[8]=cx*cy;
  }
  // Cast a ray through the original pose. Jitter must never move the hit
  // target out from under the cursor or activate a second copy of a mesh.
  function pick(visible,rx,ry,near){
    const rayLength2=1+rx*rx+ry*ry;
    let closest=Infinity,hit=null;
    for(const entry of visible){
      const {item,model}=entry;
      const {x,y,z,radius,yaw,pitch,roll,alpha=1}=item;
      if(alpha<.12)continue;
      const along=(rx*x-ry*y+z)/rayLength2;
      if(along<=0||sq(rx*along-x)+sq(ry*along+y)+sq(along-z)>sq(radius*model.bound))continue;

      // Inverse rotation puts the ray in local mesh coordinates. Test only
      // front faces, matching the culling used in both renderers.
      rotate(matrix,yaw,pitch,roll);
      const m=matrix,{p,idx}=model;
      const ox=(-x*m[0]+y*m[1]+z*m[2])/radius,dx=rx*m[0]+ry*m[1]-m[2];
      const oy=(-x*m[3]+y*m[4]+z*m[5])/radius,dy=rx*m[3]+ry*m[4]-m[5];
      const oz=(-x*m[6]+y*m[7]+z*m[8])/radius,dz=rx*m[6]+ry*m[7]-m[8];
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
        const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2];
        const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
        const px=dy*vz-dz*vy,py=dz*vx-dx*vz,pz=dx*vy-dy*vx;
        const det=ux*px+uy*py+uz*pz;
        if(det<=1e-10)continue;
        const tx=ox-p[a],ty=oy-p[a+1],tz=oz-p[a+2];
        const u=tx*px+ty*py+tz*pz;
        if(u<0||u>det)continue;
        const qx=ty*uz-tz*uy,qy=tz*ux-tx*uz,qz=tx*uy-ty*ux;
        const v=dx*qx+dy*qy+dz*qz;
        if(v<0||u+v>det)continue;
        const depth=radius*(vx*qx+vy*qy+vz*qz)/det;
        if(depth>near&&depth<closest){closest=depth;hit=entry}
      }
    }
    return hit;
  }
  function project(model,size,yaw,pitch,roll){
    const {p,n,xyz,norm}=model;
    rotate(matrix,yaw,pitch,roll);
    const [a,d,g,b,e,h,c,f,k]=matrix;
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
  function draw(model,target,color,screen,perspective=false){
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
      const lo=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),hi=Math.min(size-1,Math.floor(Math.max(ax,bx,cx)));
      const top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(size-1,Math.floor(Math.max(ay,by,cy)));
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
            const base=perspective?model.uv:model.p,scale=perspective?1/depth:1;
            const X=base[c]+((base[a]-base[c])*u+(base[b]-base[c])*v)*iz;
            const Y=base[c+1]+((base[a+1]-base[c+1])*u+(base[b+1]-base[c+1])*v)*iz;
            const sx=channel((X*scale+.9492)*181),sy=channel((.3993-Y*scale)*227);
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
  // Positions are relative to a camera looking down -Z. Scene offsets arrive
  // with Y down and positive forward distance; mesh coordinates remain Y up.
  const vertexSource=`
    attribute vec3 position;
    attribute vec3 normal;
    attribute float material;
    uniform mat3 rotation;
    uniform vec3 centre;
    uniform vec2 lens, pixelShift;
    uniform float radius, nearClip;
    varying vec3 viewNormal;
    varying vec3 toCamera;
    varying vec2 glassUV;
    varying float layer;
    void main(){
      vec3 eye=centre+rotation*position*radius;
      float depth=-eye.z;
      gl_Position=vec4(eye.xy*lens+pixelShift*depth,depth-2.0*nearClip,depth);
      viewNormal=rotation*normal;
      toCamera=-eye;
      glassUV=vec2((position.x+.9492)*181.0,(.3993-position.y)*227.0);
      layer=material;
    }`;
  const fragmentSource=`
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec3 viewNormal;
    varying vec3 toCamera;
    varying vec2 glassUV;
    varying float layer;
    uniform sampler2D studioMap, signalMap;
    uniform vec3 tint;
    uniform float opacity;
    uniform bool broadcast;
    void main(){
      // Rotate into the local viewing frame. A moving camera slides the
      // reflected strips across the surface even when its pose is fixed.
      vec3 v=normalize(toCamera);
      vec3 n=viewNormal;
      float facing=dot(n,v);
      n=vec3(n.xy-v.xy*((n.z+facing)/(1.0+v.z)),facing);
      vec2 uv=128.0+n.xy*(127.5/max(.0001,dot(abs(n),vec3(1.0))));
      uv.y+=256.0*floor(layer+.5);
      vec4 light=texture2D(studioMap,uv/vec2(256.0,1792.0));
      vec3 rgb=min(vec3(1.0),light.rgb+tint*light.a);
      if(broadcast && abs(layer-4.0)<.5){
        vec2 pixel=clamp(glassUV,0.0,255.0);
        vec3 signal=texture2D(signalMap,(pixel+.5)/256.0).rgb;
        float stripe=mod(floor(pixel.y),4.0)<.5?.55:.84;
        rgb=rgb*vec3(.36,.36,.44)+stripe*signal;
      }
      gl_FragColor=vec4(min(rgb,vec3(1.0))*opacity,opacity);
    }`;

  function makeStage(gl){
    const program=gl.createProgram();
    function attach(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vertexSource);
    attach(gl.FRAGMENT_SHADER,fragmentSource);
    gl.bindAttribLocation(program,0,'position');
    gl.bindAttribLocation(program,1,'normal');
    gl.bindAttribLocation(program,2,'material');
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const u={};
    for(const key of ['lens','pixelShift','nearClip','rotation','centre','radius','opacity','tint','broadcast','studioMap','signalMap']){
      u[key]=gl.getUniformLocation(program,key);
    }
    function texture(unit,height,bytes){
      gl.activeTexture(gl.TEXTURE0+unit);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,height,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    }
    texture(0,7*256,new Uint8Array(atlas.buffer));
    texture(1,256,null);
    gl.uniform1i(u.studioMap,0);
    gl.uniform1i(u.signalMap,1);
    gl.enable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0,0,0,0);
    for(let a=0;a<3;a++)gl.enableVertexAttribArray(a);
    const buffers=new Map();
    function upload(model){
      // Preserve per-face materials at shared edges without expanding every
      // triangle. Only vertices used by more than one material are split.
      const {p,n,idx,mat}=model;
      const slots=new Int32Array(p.length/3*7).fill(-1);
      const indices=new Uint16Array(idx.length);
      const vertices=new Float32Array(idx.length*7);
      let count=0;
      for(let t=0;t<idx.length;t++){
        const v=idx[t],m=mat[(t/3)|0],slot=7*v+m;
        if(slots[slot]<0){
          const i=count*7,a=3*v;
          vertices[i]=p[a];vertices[i+1]=p[a+1];vertices[i+2]=p[a+2];
          vertices[i+3]=n[a];vertices[i+4]=n[a+1];vertices[i+5]=n[a+2];vertices[i+6]=m;
          slots[slot]=count++;
        }
        indices[t]=slots[slot];
      }
      const vertex=gl.createBuffer(),index=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,vertex);
      gl.bufferData(gl.ARRAY_BUFFER,vertices.subarray(0,count*7),gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      const batch={vertex,index,count:indices.length};
      buffers.set(model,batch);
      return batch;
    }
    const matrix=new Float32Array(9);
    return function paint(w,h,focal,near,visible,width=gl.drawingBufferWidth,height=gl.drawingBufferHeight){
      gl.viewport(0,gl.drawingBufferHeight-height,width,height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(u.lens,2*focal/w,2*focal/h);
      gl.uniform1f(u.nearClip,near);
      for(const {item,model,shake} of visible){
        const {x,y,z,radius,yaw,pitch,roll,color=violet,alpha=1,screen}=item;
        const batch=buffers.get(model)||upload(model);
        gl.bindBuffer(gl.ARRAY_BUFFER,batch.vertex);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,batch.index);
        gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);
        gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,12);
        gl.vertexAttribPointer(2,1,gl.FLOAT,false,28,24);
        rotate(matrix,yaw,pitch,roll);
        gl.uniformMatrix3fv(u.rotation,false,matrix);
        gl.uniform3f(u.centre,x,-y,-z);
        gl.uniform1f(u.radius,radius);
        gl.uniform3f(u.tint,color[0]/255,color[1]/255,color[2]/255);
        gl.uniform1f(u.opacity,alpha);
        gl.uniform1i(u.broadcast,screen?1:0);
        if(screen){
          const signal=new Uint8Array(screen.buffer,screen.byteOffset,screen.byteLength);
          gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,signal);
        }
        // Split only the picked instance. Each channel gets its own depth
        // pass, with green last to leave the central silhouette for occlusion.
        for(let pass=0;pass<(shake?3:1);pass++){
          if(shake){
            const shift=pass===0?1:pass===1?-1:-.38;
            if(pass)gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.uniform2f(u.pixelShift,2*(shake.x+shift*shake.dx)/w,-2*(shake.y+shift*shake.dy)/h);
          }
          if(alpha<1){
            // Resolve the nearest surface before blending a fading mesh.
            gl.colorMask(false,false,false,false);
            gl.drawElements(gl.TRIANGLES,batch.count,gl.UNSIGNED_SHORT,0);
            gl.enable(gl.BLEND);
          }
          if(shake)gl.colorMask(pass===0,pass===2,pass===1,true);
          else if(alpha<1)gl.colorMask(true,true,true,true);
          gl.drawElements(gl.TRIANGLES,batch.count,gl.UNSIGNED_SHORT,0);
          if(alpha<1)gl.disable(gl.BLEND);
        }
        if(shake){
          gl.colorMask(true,true,true,true);
          gl.uniform2f(u.pixelShift,0,0);
        }
      }
    };
  }
  // CPU fallback for artwork exports and devices without WebGL. It uses the
  // same projection, material atlas and depth test as the full canvas pass.
  function projectScene(model,item,w,h,focal,near,margin=0){
    const {x,y,z,radius,yaw,pitch,roll,screen}=item;
    const {p,n,xyz,norm}=model;
    rotate(matrix,yaw,pitch,roll);
    const [a,d,g,b,e,hx,c,f,k]=matrix;
    let left=w,right=0,top=h,bottom=0;
    const uv=screen?(model.uv||(model.uv=new Float32Array(p.length))):null;
    for(let j=0;j<p.length;j+=3){
      const px=p[j],py=p[j+1],pz=p[j+2];
      const X=x+radius*(a*px+b*py+c*pz);
      const Y=-y+radius*(d*px+e*py+f*pz);
      const Z=Math.max(near,z-radius*(g*px+hx*py+k*pz));
      const inv=1/Z,dx=w*.5+focal*X*inv,dy=h*.5-focal*Y*inv;
      left=Math.min(dx,left);right=Math.max(dx,right);
      top=Math.min(dy,top);bottom=Math.max(dy,bottom);
      xyz[j]=dx;xyz[j+1]=dy;xyz[j+2]=inv;
      // Perspective-correct interpolation. The octahedral map cancels the
      // common reciprocal depth scale during normal lookup.
      const nx=n[j],ny=n[j+1],nz=n[j+2];
      const rx=a*nx+b*ny+c*nz,ry=d*nx+e*ny+f*nz,rz=g*nx+hx*ny+k*nz;
      const len=1/Math.sqrt(X*X+Y*Y+Z*Z);
      const facing=(-rx*X-ry*Y+rz*Z)*len,shift=(rz+facing)*len/(1+Z*len);
      norm[j]=(rx+X*shift)*inv;norm[j+1]=(ry+Y*shift)*inv;norm[j+2]=facing*inv;
      if(uv){uv[j]=px*inv;uv[j+1]=py*inv}
    }
    left=Math.max(left,0);top=Math.max(top,0);
    right=Math.min(right,w);bottom=Math.min(bottom,h);
    if(left>=right||top>=bottom)return;
    const span=Math.max(right-left,bottom-top)+2*margin;
    const size=span<48?64:span<100?128:span<205?256:span<320?384:span<444?512:576;
    const scale=(size-4)/span;
    const ox=(left+right)*.5-size*.5/scale,oy=(top+bottom)*.5-size*.5/scale;
    for(let j=0;j<p.length;j+=3){
      xyz[j]=(xyz[j]-ox)*scale-.5;
      xyz[j+1]=(xyz[j+1]-oy)*scale-.5;
    }
    return {size,ox,oy,side:size/scale};
  }

  function splitChannels(target,side,shake){
    const {pixels,size}=target,scale=size/side;
    const src=target.scratch||(target.scratch=new Uint32Array(pixels.length));
    src.set(pixels);
    const dx=Math.round(shake.dx*scale),dy=Math.round(shake.dy*scale);
    const gx=Math.round(dx*.38),gy=Math.round(dy*.38);
    for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++,i++){
      const r=x<dx?0:src[i-dx-dy*size];
      const g=x+gx>=size?0:src[i+gx+gy*size];
      const b=x+dx>=size?0:src[i+dx+dy*size];
      pixels[i]=(r&255)|(g&0xff00)|(b&0xff0000)|((r|g|b)&0xff000000);
    }
  }

  global.makeSculptures=function(makeCanvas,models){
    if(!atlas)atlas=studio();
    const cache=new Map(),targets=new Map();
    function geometry(key){
      let model=cache.get(key);
      if(!model){model=prepare(key,models[key]);cache.set(key,model)}
      return model;
    }
    function targetFor(size){
      let target=targets.get(size);
      if(!target){
        const canvas=makeCanvas(size,size),ctx=canvas.getContext('2d'),img=ctx.createImageData(size,size);
        const pixels=new Uint32Array(img.data.buffer,img.data.byteOffset,size*size);
        target={size,canvas,ctx,img,pixels,zbuf:new Float32Array(size*size)};
        if(targets.size>=6)targets.delete(targets.keys().next().value);
        targets.set(size,target);
      }
      return target;
    }
    function render(key,size,yaw=0,pitch=0,roll=0,accent=violet,screen=null){
      const model=geometry(key),target=targetFor(size);
      project(model,size,yaw,pitch,roll);
      draw(model,target,accent,screen);
      target.ctx.putImageData(target.img,0,0);
      return target.canvas;
    }

    let surface,gl,paint,attempted=false,lost=false;
    function init(){
      attempted=true;
      surface=makeCanvas(1,1);
      gl=surface.getContext('webgl',{antialias:true,alpha:true,depth:true,premultipliedAlpha:true});
      if(!gl||typeof gl.isContextLost!=='function'){gl=null;return}
      surface.addEventListener('webglcontextlost',event=>{
        event.preventDefault();lost=true;paint=null;
      });
      surface.addEventListener('webglcontextrestored',()=>{lost=false});
    }
    // Two small reusable canvases keep the blur off the full-size stage.
    // Extract the bright RGB edges, then spread them into a core and a halo.
    let highlights,glow;
    function bloom(ctx,source,sw,sh,x,y,w,h,shake){
      const scale=Math.min(.25,512/Math.max(w,h)),pad=28;
      const width=Math.ceil(w*scale),height=Math.ceil(h*scale);
      const W=width+2*pad,H=height+2*pad;
      if(!highlights||highlights.canvas.width<W||highlights.canvas.height<H){
        const a=Math.ceil(W/64)*64,b=Math.ceil(H/64)*64;
        highlights=makeCanvas(a,b).getContext('2d');
        glow=makeCanvas(a,b).getContext('2d');
      }
      highlights.clearRect(0,0,highlights.canvas.width,highlights.canvas.height);
      highlights.filter='contrast(165%) saturate(140%)';
      highlights.drawImage(source,0,0,sw,sh,pad,pad,width,height);
      glow.clearRect(0,0,glow.canvas.width,glow.canvas.height);
      glow.globalCompositeOperation='lighter';
      const blur=Math.min(8,Math.max(1.8,shake.size*scale*.15));
      if('filter' in glow){
        glow.filter='blur('+blur+'px)';
        glow.globalAlpha=.86;
        glow.drawImage(highlights.canvas,0,0,W,H,0,0,W,H);
        glow.filter='blur('+Math.max(.72,blur*.24)+'px)';
        glow.globalAlpha=.42;
        glow.drawImage(highlights.canvas,0,0,W,H,0,0,W,H);
      }else{
        // Browsers without canvas filters diffuse the light with bilinear upscaling.
        const a=Math.ceil(W/(2*blur)),b=Math.ceil(H/(2*blur));
        glow.drawImage(highlights.canvas,0,0,W,H,0,0,a,b);
        highlights.clearRect(0,0,W,H);
        highlights.drawImage(glow.canvas,0,0,a,b,0,0,W,H);
        glow.clearRect(0,0,W,H);
        glow.drawImage(highlights.canvas,0,0,W,H,0,0,W,H);
      }
      ctx.save();
      ctx.globalCompositeOperation='screen';
      ctx.globalAlpha*=shake.bloom;
      ctx.drawImage(glow.canvas,0,0,W,H,x-pad*w/width,y-pad*h/height,W*w/width,H*h/height);
      ctx.restore();
    }
    let focus=null,entered=0,lastHit=0;
    function hoverModel(visible,w,h,focal,near,hover){
      if(!hover){focus=null;return}
      const {x,y,t}=hover;
      let entry=pick(visible,(x-w*.5)/focal,(h*.5-y)/focal,near);
      if(entry){
        if(focus!==entry.id){focus=entry.id;entered=t}
        lastHit=t;
      }else{
        if(focus===null||t-lastHit>=.12){focus=null;return}
        entry=visible.find(other=>other.id===focus);
        if(!entry){focus=null;return}
      }
      // A sharp first beat settles into a smaller, irregular 24 Hz tremor.
      const age=t-entered,tick=Math.floor(age*24),{radius,z}=entry.item;
      const size=radius*focal/z,release=sq(1-(t-lastHit)/.12);
      const strength=Math.min(1,.23+size/210)*(1+.65*exp(-age*12))*release;
      // Brief peaks ride on a dim afterglow and follow the same exit as the shake.
      const pulse=Math.pow(.5+.5*Math.cos(age*2*Math.PI*2.9),4);
      entry.shake={
        size,bloom:release*(.16+.64*pulse+.09*exp(-age*10)),
        x:strength*(2.7*Math.sin(2.41*tick+1)+1.2*Math.sin(5.12*tick)),
        y:strength*1.95*Math.cos(3.57*tick),
        dx:strength*(7.3+2.3*Math.cos(1.72*tick)),
        dy:strength*2.65*Math.sin(2.14*tick+.45)
      };
      return entry;
    }
    render.scene=function(ctx,w,h,focal,items,hover=null){
      if(!(w>0&&h>0&&focal>0)||!items.length)return;
      const visible=[];
      let near=Infinity;
      const fx=w/(2*focal),fy=h/(2*focal),sx=Math.sqrt(1+fx*fx),sy=Math.sqrt(1+fy*fy);
      for(const item of items){
        const {key,x,y,z,radius,alpha=1}=item;
        if(!(radius>0&&z>0&&alpha>.001)||!models[key])continue;
        // Conservative sphere/frustum culling includes the extra silhouette
        // visible when the camera passes near the edge of a sculpture.
        const model=geometry(key),r=radius*model.bound;
        if(Math.abs(x)>z*fx+r*sx||Math.abs(y)>z*fy+r*sy||radius*focal/z<.6)continue;
        visible.push({item,model,id:item.id??visible.length});
        near=Math.min(near,.45*Math.max(z-r,.05*radius));
      }
      if(!visible.length)return;
      visible.sort((a,b)=>b.item.z-a.item.z);
      const hovered=hoverModel(visible,w,h,focal,near,hover);
      try{
        if(!attempted)init();
        if(gl&&!lost&&!gl.isContextLost()){
          const ratio=Math.min(ctx.canvas.width/w,ctx.canvas.height/h,Math.sqrt(2400000/(w*h)));
          const W=Math.max(1,Math.round(w*ratio)),H=Math.max(1,Math.round(h*ratio));
          if(surface.width!==W)surface.width=W;
          if(surface.height!==H)surface.height=H;
          if(!paint)paint=makeStage(gl);
          paint(w,h,focal,near,visible);
          if(!gl.isContextLost()){
            ctx.drawImage(surface,0,0,w,h);
            if(hovered){
              if(visible.length===1){
                bloom(ctx,surface,W,H,0,0,w,h,hovered.shake);
              }else{
                // Isolate just this instance at low resolution so nearby
                // objects and other copies of the mesh never emit light.
                const scale=Math.min(.25,512/Math.max(w,h),ratio);
                const sw=Math.ceil(w*scale),sh=Math.ceil(h*scale);
                paint(w,h,focal,near,[hovered],sw,sh);
                bloom(ctx,surface,sw,sh,0,0,w,h,hovered.shake);
              }
            }
            return;
          }
        }
      }catch{
        // Canvas implementations such as napi-rs reject the webgl context
        // name. A lost device, in contrast, can recreate its resources.
        if(!lost&&!(gl&&gl.isContextLost())){gl=null;paint=null}
      }
      ctx.save();
      const opacity=ctx.globalAlpha;
      for(const {item,model,shake} of visible){
        const rect=projectScene(model,item,w,h,focal,near,shake?shake.dx+2:0);
        if(!rect)continue;
        const {size,ox,oy,side}=rect,target=targetFor(size);
        draw(model,target,item.color||violet,item.screen,true);
        if(shake)splitChannels(target,side,shake);
        target.ctx.putImageData(target.img,0,0);
        ctx.globalAlpha=opacity*(item.alpha??1);
        const x=ox+(shake?.x||0),y=oy+(shake?.y||0);
        ctx.drawImage(target.canvas,x,y,side,side);
        if(shake)bloom(ctx,target.canvas,size,size,x,y,side,side,shake);
      }
      ctx.restore();
    };
    return render;
  };
})(window);
