/* Screentone adaptation
   https://github.com/johnisking/godot-manga-screentone
MIT License

Copyright (c) 2026 GameShipKit (gameshipkit.com)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
/* The menu mascot is a posed 3D mesh. The body is lofted through a stack
   of smooth elliptical rings. Eyes, paws, whiskers, ears and the articulated
   tail are separate surfaces with real depth. One stream drives GL and CPU. */
(function(M){
  'use strict';
  const {smooth,mix,clamp}=M;
  const PI=Math.PI, TAU=2*PI;
  const {sin,cos,sqrt,abs,exp,max,min}=Math;
  // y, half-width, half-depth, centre forward
  const shape=[
    [-.01,.04,.04,-.11],[.025,.42,.4,-.11],[.105,.62,.53,-.12],
    [.265,.75,.64,-.14],[.51,.819,.716,-.14],[.7,.828,.72,-.12],
    [.925,.761,.675,-.075],[1.102,.713,.608,.021],[1.185,.73,.636,.074],
    [1.36,.799,.691,.124],[1.49,.801,.695,.13],[1.68,.744,.67,.113],
    [1.836,.651,.591,.09],[1.979,.49,.46,.069],[2.072,.301,.303,.06],
    [2.107,.179,.176,.055],[2.127,.009,.009,.053]
  ];
  function pathPoint(nodes,t,j){
    const x=clamp(t,0,1)*(nodes.length-1),i=Math.min(Math.floor(x),nodes.length-2),a=x-i;
    const p=nodes[Math.max(0,i-1)][j],q=nodes[i][j],r=nodes[i+1][j],s=nodes[Math.min(i+2,nodes.length-1)][j];
    return q+.5*a*(r-p+a*((2*p-5*q+4*r-s)+a*(3*(q-r)+s-p)));
  }
  // Both portraits use the same idle. Wind it out with the menu blend so
  // route selection, takeoff and reduced motion always win over grooming.
  function groom(p,strength=1) {
    if(!strength||p.force)return;
    const t=p.time%11.8;
    if(t<2.82||t>=7.65)return;
    const ramp=(a,b)=>smooth((t-a)/(b-a));
    const beat=(a,b,c,d)=>ramp(a,b)*(1-ramp(c,d));
    const lift=beat(2.91,3.56,6.87,7.52);
    const wash=beat(4.66,5.33,6.49,7.01);
    const stroke=beat(5.29,5.74,5.78,6.09)+beat(6.13,6.51,6.57,6.95);
    const lick=beat(3.57,3.77,3.81,4.01)+beat(4.10,4.29,4.34,4.55);
    const relax=beat(3.32,3.59,4.58,4.9)+beat(4.98,5.23,6.74,7.13);
    const attend=beat(2.82,3.44,6.98,7.65)*strength;
    const strokeBend=stroke*wash;
    p.groom=lift*strength;p.wash=wash;p.stroke=stroke;p.lick=lick*strength;
    p.blink=max(p.blink,relax*strength);
    p.nod=mix(p.nod,.151+.068*lick+.042*strokeBend-.18*wash,attend);
    p.look=mix(p.look,.136-.25*wash,attend);
    p.yaw=mix(p.yaw,-.427-.15*wash,attend);
    p.tilt=mix(p.tilt,-.044-.175*wash-.063*strokeBend,attend);
    p.squat+=(.095*lick+.135*strokeBend)*strength;
    p.lean-=(.047+.058*wash)*attend;
    p.tail+=sin(t*5.3)*.081*attend;
  }

  // A curled foreleg follows five points from toes to shoulder. Carry a
  // circular cross-section along its tangent, once per ring, so the wrist
  // keeps its volume as the paw turns from the mouth towards the ear.
  const pawRings=22;
  function liftPaw(p,frames){
    const {groom:g,wash:w,stroke:s,lick}=p;
    const rise=smooth((g-.14)/.86),pass=sin(w*PI);
    const key=(a,b,c)=>mix(a,mix(b,c,w),rise);
    const nodes=[
      [key(.22,.069,.602+.11*s)+.11*pass,key(.38,1.089-.033*lick,2.079-.469*s),key(.953,.97,.127+.38*s)+.24*pass,.02],
      [key(.254,.191,.748+.086*s)+.112*pass,key(.456,.951,1.887-.42*s),key(.824,.977,.271+.311*s)+.25*pass,.191],
      [key(.31,.359,.831)+.065*pass,key(.514,.764,1.587-.331*s),key(.685,.852,.428+.213*s)+.121*pass,.184],
      [key(.34,.475,.768),key(.614,.661,1.276-.24*s),key(.567,.592,.382+.125*s),.198],
      [key(.343,.439,.48),key(.808,.784,1.015-.076*s),key(.371,.407,.311),.128]
    ];
    for(let j=0;j<=pawRings;j++){
      const a=frames[j],v=j/pawRings;
      for(let i=0;i<3;i++)a[i]=pathPoint(nodes,v,i);
      const dx=pathPoint(nodes,v+.002,0)-pathPoint(nodes,v-.002,0);
      const dy=pathPoint(nodes,v+.002,1)-pathPoint(nodes,v-.002,1);
      const dz=pathPoint(nodes,v+.002,2)-pathPoint(nodes,v-.002,2);
      const r=v<.25?.191*sqrt(1-(1-v*4)**2):pathPoint(nodes,v,3);
      const len=sqrt(dy*dy+dz*dz)||1,unit=r/(sqrt(dx*dx+len*len)||1);
      a[3]=len*unit;a[4]=-dx*dy*unit/len;a[5]=-dx*dz*unit/len;
      a[6]=-dz*r/len;a[7]=dy*r/len;
    }
  }

  // Triangle surfaces have a shared centre line and winding around the vertical axis.
  class Rig {
    constructor(coarse=false){
      const verts=[],indices=[],patches=[];
      this.paw=Array.from({length:pawRings+1},()=>new Float32Array(8));
      const loft=(m,n,kind,fn)=>{
        const first=verts.length;
        for(let j=0;j<=n;j++)for(let i=0;i<m;i++){
          const a=i*TAU/m,v=j/n;
          const p=fn(sin(a),cos(a),v,a);
          // Material sign is a signed distance to a patch, then evaluated per pixel.
          const [x,y,z,paint=1,extra=0]=p;
          verts.push({x,y,z,paint,extra,kind,v,head:kind==='tongue'?1:smooth((y-.975)/.50),lean:smooth((y-.08)/1.18)});
          if(kind==='paw'&&extra===1){
            const point=verts[verts.length-1];
            point.ring=this.paw[j];point.sn=sin(a);point.cs=cos(a);
          }
          if(j<n){
            const k=first+j*m+i,l=first+j*m+(i+1)%m;
            indices.push(k,l,k+m,l,l+m,k+m);
          }
        }
        patches.push({m,n,first});
      };
      const oval=(kind,x,y,z,w,h,d,paint=1,extra=0,m=16,n=9)=>{
        loft(m,n,kind,(sn,cs,v)=>{
          const a=(v-.5)*PI,r=cos(a);
          return [x+w*r*sn,y+h*sin(a),z+d*r*cs,paint,extra];
        });
      };
      // Rounded tube around a 3D curve. The frame follows the tangent to keep
      // the muzzle and whiskers attached when the face looks around.
      const tube=(kind,n,fn,paint=-1,m=7)=>{
        loft(m,n,kind,(sn,cs,t)=>{
          const [x,y,z,r]=fn(t);
          const a=fn(max(0,t-.001)),b=fn(min(1,t+.001));
          let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
          const k=1/(sqrt(dx*dx+dy*dy+dz*dz)||1);
          dx*=k;dy*=k;dz*=k;
          const s=1/(sqrt(dx*dx+dy*dy)||1);
          return [x+r*(sn*dy*s-cs*dx*dz*s),y-r*(sn*dx*s+cs*dy*dz*s),z+r*cs*(dx*dx+dy*dy)*s,paint,t];
        });
      };
      loft(coarse?38:72,coarse?32:60,'body',(s,c,t)=>{
        const y=pathPoint(shape,t,0);
        const x=pathPoint(shape,t,1)*s;
        const z=pathPoint(shape,t,2)*c+pathPoint(shape,t,3);
        const cap=1.834+.97*(x-.456)**2+.10*(z-.51)-y;
        const patch=(x-.67)**2+.85*(y-.84)**2+.90*(z+.39)**2-.168;
        const hip=(x+.44)**2+.91*(y-.42)**2+1.24*(z+.69)**2-.104;
        return [x,y,z,min(cap,patch,hip)];
      });
      for(const side of [-1,1]){
        const ear=side>0?'nearEar':'farEar';
        loft(coarse?16:26,14,ear,(s,c,t)=>{
          const r=(1-t)**.8;
          const x=side*(.39+.165*t)+s*.28*r,y=1.763+.594*t,z=.041+c*.231*r+.034*t;
          const tone=side>0?-1:((Math.abs(x)-.496)**2/.014+.29*(y-2.039)**2/.006+(1-t)*.075<.63&&c>.04?.016:1);
          return [x,y,z,tone];
        });
        // Front paws broaden at the ground and disappear into the chest.
        loft(coarse?16:28,pawRings,'paw',(s,c,t)=>{
          const a=(t-.5)*PI,r=Math.pow(Math.max(0,cos(a)),.72);
          const w=.186+.036*Math.exp(-((t-.27)**2)/.032);
          return [side*(.256+.032*t)+s*r*w,.39+.383*sin(a),.548+.085*cos(1.15*PI*t)-t*.062+c*.184*r,1+1.4*smooth((.74-t)/.47),side];
        });
        oval('haunch',side*.581,.186,.067,.239,.181,.36,1.92,side,coarse?16:24,12);
        // Eye and smile arcs are volumes on the curved face.
        oval('eye',side*.237,1.538,.800,.058,.066,.032,-1,side,18,10);
        oval('spark',side*.237-.012,1.56,.829,.014,.014,.012,1,side,10,6);
        tube('smile',13,t=>{
          const x=side*t*.111,y=1.423-.051*sin(t*PI)+.009*t;
          return [x,y,.828-.78*x*x,.021];
        });
        oval('lip',side*.111,1.432,.819,.0205,.0205,.0195,-1,side,8,5);
        for(const j of [-1,0,1])tube('whisker',8,t=>{
          return [side*(.578+t*(.304-.036*abs(j))),1.436+j*.057+t*j*.043-.025*t*t,
            .641-.119*t,.0113*(1-.65*t)];
        },-1,6);
      }
      oval('tongue',0,1.355,.85,.058,.087,.031,-2,0,16,9);
      oval('nose',0,1.453,.833,.042,.029,.027,-1,0,14,7);
      const tail=[[.38,.365,-.47,.104],[.67,.186,-.407,.116],[.964,.164,-.333,.113],
        [1.247,.284,-.306,.109],[1.372,.539,-.29,.108],[1.322,.761,-.263,.109],
        [1.228,.838,-.235,.109]];
      tube('tail',coarse?29:46,t=>[0,1,2,3].map(j=>pathPoint(tail,t,j)),-1,coarse?10:15);
      oval('tail',1.228,.838,-.235,.109,.109,.109,-1,1,12,9);
      this.verts=verts;this.parts=patches;this.indices=new Uint16Array(indices);
      this.data=new Float32Array(verts.length*5);
    }
    pose(p){
      const {time:t,yaw,tilt,look,nod,blink,squat,lift,weight,reach,tail}=p;
      const co=cos(yaw),si=sin(yaw),cx=cos(.073+lift*.08),sx=sin(.073+lift*.08);
      const ca=cos(tilt),sa=sin(tilt),cb=cos(look),sb=sin(look),cc=cos(nod),sc=sin(nod);
      const breath=.012*sin(t*2.12);
      const flick=sin(t*14.6)*max(0,sin(t*1.35)-.84)*.47;
      const data=this.data,verts=this.verts;
      const raised=p.groom||0,reachUp=smooth(raised/.57);
      if(raised)liftPaw(p,this.paw);
      const kx=.186*sin(2.11*t)+tail,ky=.12*sin(1.8*t+.62),kz=.274*cos(t*1.84);
      for(let i=0;i<verts.length;i++){
        const v=verts[i],j=i*5;
        let {x,y,z,kind,head,extra}=v;
        if(kind==='farEar'||kind==='nearEar'){
          const a=v.v*(kind==='farEar'?-1:1);
          if(raised&&kind==='nearEar'){
            const fold=raised*p.wash*(1-p.stroke)*v.v;
            x-=.047*fold;y-=.09*fold;z-=.085*fold;
          }
          x+=a*(flick+.032*reach+.048*squat);y-=abs(a*flick)*.75;z+=a*.63*flick;
        }else if(kind==='tongue'){
          const lick=p.lick||0;
          y=1.401+(y-1.44)*lick;
          z-=.164*(1-smooth(lick*4));
        }else if(kind==='eye'||kind==='spark'){
          const closure=blink*(kind==='spark'?1:.79);
          y=1.538+(y-1.538)*(1-closure)+blink*(.011-(x-extra*.237)**2*6.38);
          if(kind==='eye')x+=(x-extra*.237)*.17*blink;
          if(kind==='spark'){x=mix(x,extra*.237,blink);z-=blink*.068;}
          z-=.44*(x-extra*.237)*extra;
        }else if(kind==='tail'){
          const w=extra*extra;
          x+=w*kx+weight*.1;
          y+=(w*ky+sin(extra*7-t*1.73)*.055*extra)+squat*w*.43;
          z+=w*kz;
        }else if(kind==='paw'){
          if(extra===-1&&reach>0){
            const a=1.78*reach,Y=y-.48,Z=z-.43;
            y=.48+Y*cos(a)+Z*sin(a)+.14*reach;
            z=.43-Y*sin(a)+Z*cos(a);
            x-=.21*reach*(1-v.v);
          }
          y+=lift*.073;
          x*=1+.14*weight;
          if(raised&&extra>0){
            const {ring:a,sn,cs}=v;
            x=mix(x,a[0]+sn*a[3],reachUp);
            y=mix(y,a[1]+sn*a[4]+cs*a[6],reachUp);
            z=mix(z,a[2]+sn*a[5]+cs*a[7],reachUp);
          }
        }
        if(kind==='body'){
          x*=1+(weight*.239+squat*.083+breath)*(1-head);
          z*=1+(weight*.18+breath)*(1-head);
        }
        if(kind==='haunch')x*=1+.22*weight;
        if(head){
          const u=x*cb+(z-.072)*sb,b=-x*sb+(z-.072)*cb;
          const a=(y-1.44)*cc-b*sc,d=(y-1.44)*sc+b*cc;
          x+=head*(u*ca-a*sa-x);
          y+=head*(1.44+u*sa+a*ca-y);
          z+=head*(.072+d-z);
        }
        x+=p.lean*v.lean;
        y*=1-squat*.155+breath*.43;
        const X=x*co+z*si,Z=z*co-x*si;
        data[j]=X;data[j+1]=y*cx-Z*sx;data[j+2]=y*sx+Z*cx;
        data[j+3]=v.paint;
      }
      // Derive actual posed normals from the two adjacent surface tangents.
      for(const {first,m,n} of this.parts) {
        const stride=m*5;
        for(let row=0;row<=n;row++){
          for(let i=0;i<m;i++){
            const j=(first+row*m+i)*5,j1=j+(i===m-1?5-stride:5),j0=j+(i===0?stride-5:-5);
            const a=j+(row===n?0:stride),b=j-(row===0?0:stride);
            const ax=data[j1]-data[j0],ay=data[j1+1]-data[j0+1],az=data[j1+2]-data[j0+2];
            const bx=data[a]-data[b],by=data[a+1]-data[b+1],bz=data[a+2]-data[b+2];
            let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
            const scale=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);
            nx*=scale;ny*=scale;nz*=scale;
            const y=data[j+1],x=data[j];
            const lit=-.43*nx+.718*ny+.47*nz;
            const occ=max(0,.34-y)*1.03+max(0,1-abs(y-1.079)*4.2)*max(0,-ny+.26)*.075;
            const silhouette=max(0,-.21+nx)*max(0,1-nz)*.51;
            const bounce=max(0,1-abs(y-1.17)*3.7)*.153;
            data[j+4]=clamp(.69+lit*.48-occ+silhouette+bounce,0,1);
          }
        }
      }
      return data;
    }
  }
  const edgeVertex=`
    attribute vec2 corner;
    varying vec2 uv;
    void main(){
      uv=corner*.5+.5;
      gl_Position=vec4(corner,0.,1.);
    }
  `;
  const solidVertex=`
    attribute vec3 point;
    attribute vec2 surface;
    varying vec3 v;
    void main(){
      v=vec3(surface,point.z*.25+.50);
      gl_Position=vec4(point.x*.554,(point.y-1.125)*.554,-point.z*.5,1.);
    }
  `;
  const solidFragment=`
    precision highp float;
    varying vec3 v;
    void main(){
      float coat=smoothstep(-.009,.009,v.x);
      float depth=v.x< -1.5 ? 1. : min(.965,v.z+.063*max(0.,v.x-1.));
      gl_FragColor=vec4(v.y,depth,coat,1.);
    }
  `;

  // Screentone method adapted from GameShipKit's Manga Screentone shader.
  // Three fixed phases redraw the contours without making the dots crawl.
  const comic=`
    precision highp float;
    varying vec2 uv;
    uniform sampler2D relief;
    uniform float stepSize,phase,small;
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.23,31.17)))*8756.127);}
    float stipple(vec2 p,float shade) {
      vec2 q=mat2(.782,.623,-.623,.782)*p;
      vec2 cell=fract(q)-.5;
      float r=.62*sqrt(max(.0,shade));
      float aa=min(.21,stepSize*42.);
      return (1.-smoothstep(r-aa,r+aa,length(cell)))*smoothstep(0.,.051,shade);
    }
    vec2 crossed(vec2 centre,vec2 v,float z){
      vec4 n=texture2D(relief,centre+v);
      return vec2(n.a,max(0.,z-n.g)*n.a);
    }
    void main() {
      vec2 w=uv*109.;
      float a=phase*2.0943951;
      vec2 groove=vec2(sin(w.y*.67+w.x*.51+a)+.44*sin(w.y*2.3-a),
                       sin(w.x*.78-w.y*.43-a)+.46*cos(w.x*2.68+a));
      vec2 p=uv+.00172*groove;
      vec4 s=texture2D(relief,p);
      float line=.00432+.00228*small+.00072*cos(w.y*.496+w.x*.849+a);
      vec2 u=vec2(line,0.),v=u.yx;
      vec2 n=crossed(p,v,s.g),e=crossed(p,u,s.g);
      vec2 south=crossed(p,-v,s.g),west=crossed(p,-u,s.g);
      float inner=min(min(n.x,e.x),min(south.x,west.x));
      float outer=max(max(n.x,e.x),max(south.x,west.x));
      float z=max(max(n.y,e.y),max(south.y,west.y));
      float alpha=max(s.a,smoothstep(.17,.95,outer));
      if(alpha<.004){gl_FragColor=vec4(0.);return;}
      // Depth discontinuities draw short contact creases where the paws overlap.
      float border=(1.-smoothstep(.04,.94,inner))*s.a;
      border=max(border,(1.-s.a)*alpha);
      float crease=smoothstep(.032+small*.009,.063+small*.014,z)*s.a;
      float tone=1.-s.r;
      float grain=hash(floor(uv/stepSize));
      float d=clamp((tone-.24)*(.56-.36*small),0.,.35);
      float dotInk=stipple(w+.065*groove,d);
      float hatch=1.-smoothstep(.08,.22,abs(fract((w.x+w.y)*.89+.053*groove.y)-.5));
      float fur=1.-.10*tone-.059*smoothstep(.47,.76,tone)-.61*dotInk;
      fur-=.16*hatch*smoothstep(.78,.92,tone);
      float black=.074+.055*s.r+.065*stipple(w*.92,max(.0,s.r-.7)*.61);
      float k=mix(black,fur,s.b);
      k=mix(k,.065,max(border,crease*.91));
      k=mix(k,.065,(1.-s.a)*.96);
      vec3 col=vec3(clamp(k+(grain-.5)*.022,.067,1.));
      if(k>.98)col=vec3(1.);
      if(s.g>.985)col=vec3(.88,.226,.174);
      gl_FragColor=vec4(col*alpha,alpha);
    }`;
  class Print {
    constructor(canvas,model,n){
      // WebGL 1 keeps this pass available on WebViews without ES 3.
      const gl=this.gl=canvas.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false,depth:false,stencil:false});
      if(!gl)throw Error('No WebGL 1 context');
      const program=(vs,fs)=>{
        const pr=gl.createProgram();
        for(const [stage,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
          const s=gl.createShader(stage);gl.shaderSource(s,source);gl.compileShader(s);
          if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
          gl.attachShader(pr,s);gl.deleteShader(s);
        }
        gl.linkProgram(pr);
        if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
        return pr;
      };
      this.base=program(solidVertex,solidFragment);
      this.screen=program(edgeVertex,comic);
      this.pass=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.pass);
      const tex=gl.createTexture(),target=gl.TEXTURE_2D;
      gl.bindTexture(target,tex);
      gl.texImage2D(target,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,target,tex,0);
      const z=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,z);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,n,n);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete print buffer');
      this.mesh=gl.createBuffer();this.screenMesh=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,this.mesh);
      gl.bufferData(gl.ARRAY_BUFFER,model.data.byteLength,gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.indices,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.screenMesh);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      this.vertex=gl.getAttribLocation(this.base,'point');
      this.tone=gl.getAttribLocation(this.base,'surface');
      this.corner=gl.getAttribLocation(this.screen,'corner');
      gl.useProgram(this.screen);
      gl.uniform1f(gl.getUniformLocation(this.screen,'stepSize'),1/n);
      gl.uniform1i(gl.getUniformLocation(this.screen,'relief'),0);
      this.phase=gl.getUniformLocation(this.screen,'phase');
      this.small=gl.getUniformLocation(this.screen,'small');
      gl.viewport(0,0,n,n);
      gl.clearColor(0,0,0,0);
    }
    draw(model,frame,small){
      const gl=this.gl;
      gl.useProgram(this.base);
      gl.enable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.pass);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.mesh);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,model.data);
      gl.enableVertexAttribArray(this.vertex);gl.vertexAttribPointer(this.vertex,3,gl.FLOAT,false,20,0);
      gl.enableVertexAttribArray(this.tone);gl.vertexAttribPointer(this.tone,2,gl.FLOAT,false,20,12);
      gl.drawElements(gl.TRIANGLES,model.indices.length,gl.UNSIGNED_SHORT,0);
      gl.disableVertexAttribArray(this.vertex);gl.disableVertexAttribArray(this.tone);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.disable(gl.DEPTH_TEST);gl.useProgram(this.screen);
      gl.uniform1f(this.phase,frame);gl.uniform1f(this.small,small?1:0);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.screenMesh);
      gl.enableVertexAttribArray(this.corner);gl.vertexAttribPointer(this.corner,2,gl.FLOAT,false,0,0);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.disableVertexAttribArray(this.corner);
    }
  }

  // Software rasterizer for older Android drivers. It uses the same pose, mesh,
  // depth buffer and three print registrations with a smaller shading target.
  class Software {
    constructor(canvas,n){
      this.c=canvas.getContext('2d');
      this.n=n;
      this.image=this.c.createImageData(n,n);this.depth=new Float32Array(n*n);this.raw=new Float32Array(n*n);
      this.value=new Uint8Array(n*n);
      this.dots=new Float32Array(n*n);
      for(let j=0;j<n*n;j++){
        const x=(j%n)*85/n,y=(j/n|0)*85/n;
        const u=((x+y)*.7071)%1-.5,v=((x-y+120)*.7071)%1-.5;
        this.dots[j]=(u*u+v*v)*2.8;
      }
    }
    draw(rig,frame,small){
      const {n,depth,value,dots}=this,out=this.image.data;
      const {data:p,indices:idx}=rig;
      this.raw.fill(-3);depth.fill(-3);out.fill(0);
      for(let j=0;j<p.length;j+=5){
        const x=p[j],y=p[j+1];
        p[j]=(.5+.277*x)*n+.49*sin(y*21+frame*2.094);
        p[j+1]=(.5-(y-1.125)*.277)*n+.44*cos(x*32-frame*2.094);
      }
      for(let i=0;i<idx.length;i+=3) {
        const a=idx[i]*5,b=idx[i+1]*5,c=idx[i+2]*5;
        const x0=p[a],y0=p[a+1],bx=p[b]-x0,by=p[b+1]-y0,cx=p[c]-x0,cy=p[c+1]-y0;
        const det=bx*cy-cx*by;
        if(abs(det)<.002)continue;
        const x1=max(0,Math.ceil(min(x0,p[b],p[c]))),x2=min(n-1,Math.floor(max(x0,p[b],p[c])));
        const y1=max(0,Math.ceil(min(y0,p[b+1],p[c+1]))),y2=min(n-1,Math.floor(max(y0,p[b+1],p[c+1])));
        for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
          const u=((x-x0)*cy-(y-y0)*cx)/det;
          const v=((y-y0)*bx-(x-x0)*by)/det;
          if(u<0||v<0||u+v>1)continue;
          const w=1-u-v,j=y*n+x,z=w*p[a+2]+u*p[b+2]+v*p[c+2];
          if(z<this.raw[j])continue;
          this.raw[j]=depth[j]=z;
          const paint=w*p[a+3]+u*p[b+3]+v*p[c+3];
          depth[j]+=max(0,paint-1)*.252;
          const shade=w*p[a+4]+u*p[b+4]+v*p[c+4];
          value[j]=paint< -1.5?201:paint<=0?18+shade*12:shade>.86?255:224+31*shade-(dots[j]<(1-shade)*.27?130:0);
        }
      }
      const r=Math.max(1,Math.round(n*(small?.007:.0048))),k=r*n;
      for(let j=k+r;j<n*n-k-r;j++){
        const z=depth[j];
        const d=min(depth[j-r],depth[j+r],depth[j-k],depth[j+k]);
        if(z===-3&&max(depth[j-r],depth[j+r],depth[j-k],depth[j+k])===-3)continue;
        if(z!==-3&&value[j]===201){
          out[4*j]=224;out[4*j+1]=58;out[4*j+2]=44;out[4*j+3]=255;
          continue;
        }
        const s=z===-3||z-d>.195?17:value[j];
        out[4*j]=out[4*j+1]=out[4*j+2]=s;out[4*j+3]=255;
      }
      this.c.putImageData(this.image,0,0);
    }
  }
  class Mascot {
    constructor(){
      const make=n=>{const el=document.createElement('canvas');el.width=el.height=n;return el;};
      const fallback=()=>{
        this.model=new Rig(true);
        this.canvas=make(264);this.artist=new Software(this.canvas,264);
        this.gpu=false;this.last=null;
      };
      if(new URLSearchParams(location.search).get('softcat')==='1'){fallback();return;}
      try{
        this.model=new Rig();
        const n=window.innerWidth*window.devicePixelRatio>1350?640:512;
        this.canvas=make(n);this.artist=new Print(this.canvas,this.model,n);
        this.gpu=true;
        this.canvas.addEventListener('webglcontextlost',fallback,{once:true});
      }catch(e){console.warn('Using the software cat renderer.',e.message);fallback();}
    }
    draw(c,x,y,height,pose){
      const frame=Math.floor(pose.time*6)%3;
      if(this.gpu||this.last==null||Math.abs(pose.time-this.last)>1/16||pose.force){
        this.model.pose(pose);this.artist.draw(this.model,frame,pose.small);this.last=pose.time;
      }
      const units=height/2.355,side=units*2/.554;
      c.drawImage(this.canvas,x-side*.5,y-side*.5-1.162*units,side,side);
    }
  }
  M.groom=groom;
  M.Mascot=Mascot;
})(window.Muchi);
