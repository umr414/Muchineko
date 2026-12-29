/* Glass sits between the world and the HTML typography. The texture is
   captured at the same instant as the scene, before WebGL discards the sky. */
(function (M) {
  'use strict';
  const $=id=>document.getElementById(id), P=M.palette;
  const kinds={gauge:0,score:0,button:1,start:2,panel:3,primary:4,subtle:5,secondary:5};
  const vertex=`#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(p*2.-1.,0.,1.);
}`;
  const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D frame;
uniform vec2 viewport,extent;
uniform vec4 box; // centre, half-size, all in CSS pixels
uniform vec4 material; // corner radius, lens class, press, display pixels per CSS pixel
uniform vec4 light; // position, intensity, materialization
uniform vec3 ink,paper;
uniform float visibility;

float square(float n){return n*n;}
float sdf(vec2 p,vec2 halfExtent,float r){
  vec2 q=abs(p)-halfExtent+r;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}
vec2 fieldNormal(vec2 p,vec2 size,float radius) {
  vec2 q=abs(p)-size+radius;
  if(max(q.x,q.y)>0.)return sign(p)*normalize(max(q,0.));
  return q.x>q.y?vec2(sign(p.x),0.):vec2(0.,sign(p.y));
}
vec3 readScene(vec2 position,float blur) {
  vec2 st=position/extent;
  float lod=max(0.,log2(max(.6,blur)));
  vec2 stepUV=blur*.64/extent;
  vec3 c=.32*textureLod(frame,st,lod).rgb;
  c+=.17*textureLod(frame,st+stepUV*vec2(-.88,-.43),lod).rgb;
  c+=.17*textureLod(frame,st+stepUV*vec2(.43,-.88),lod).rgb;
  c+=.17*textureLod(frame,st+stepUV*vec2(.88,.43),lod).rgb;
  c+=.17*textureLod(frame,st+stepUV*vec2(-.43,.88),lod).rgb;
  return c;
}
void main(){
  vec2 pos=uv*viewport;
  vec2 p=pos-box.xy;
  vec2 halfSize=box.zw;
  float radius=material.x,kind=material.y,touch=material.z;
  bool panel=kind==3.,dark=kind==2.||kind==4.,small=kind>=5.;
  float aa=clamp(.84/material.w,.28,.86);
  float dist=sdf(p,halfSize,radius);
  float drop=panel?10.:3.15;
  float spread=panel?17.:5.9;
  float ds=sdf(p-vec2(.48,drop),halfSize,radius);
  float shadow=(panel?.20:(small?.099:.135))*exp2(-1.26*max(0.,ds)/spread);
  shadow+=(small?.07:.104)*exp2(-max(dist+.18,0.)/(panel?2.8:1.44));
  float coverage=1.-smoothstep(-aa,aa,dist);
  if(coverage<.001){
    color=vec4(ink*shadow,shadow)*visibility;
    return;
  }
  float d=max(0.,-dist);
  // The surface rolls into a flat centre. Its slope controls both the
  // refracted sample and the grazing reflection, expressed at CSS scale.
  float bevel=clamp(radius*(panel?.50:.48),5.4,19.);
  float u=clamp(d/bevel,0.,1.);
  float roll=pow(1.-u,2.32);
  float sideSlope=roll*5.9;
  vec2 side=fieldNormal(p,halfSize,radius);
  vec2 local=p/halfSize;
  vec2 incident=normalize(vec2(-.58,-.81)+.27*(light.xy/viewport-.5));
  vec2 touchRay=light.xy-pos;
  float flare=exp2(-dot(touchRay,touchRay)/4900.)*light.z;
  vec3 normal=normalize(vec3(side*sideSlope+.044*local,1.));
  vec3 ray=refract(vec3(0.,0.,-1.),normal,1./1.49);
  float depth=bevel*(1.72+.27*touch)*light.w;
  vec2 bend=ray.xy/max(.25,-ray.z)*depth;
  vec2 samplePos=pos+bend-p*(panel?.016:.039)*light.w+.75*flare*side;
  float core=smoothstep(.05,.91,u);
  float softness=panel?17.6:(small?7.5:(dark?5.2:2.66));
  vec3 transmitted=readScene(samplePos,mix(.65,softness,core));
  // Menu controls sit on the frosted sheet, so the landscape cannot
  // bleed straight through both layers at full contrast.
  if(small||kind==4.){
    vec3 under=readScene(samplePos,18.);
    float lum=dot(under,vec3(.2126,.7152,.0722));
    vec3 backing=mix(under,paper,.29+.43*(1.-lum));
    transmitted=mix(transmitted,backing,.35+.50*core);
  }
  float brightness=dot(transmitted,vec3(.2126,.7152,.0722));
  float bias=panel?(.29+.44*(1.-brightness)):(small?.23+.34*(1.-brightness):.056+.66*(1.-brightness));
  vec3 glass=mix(transmitted,paper,clamp(bias*(.38+.62*core),.04,.79));
  if(dark)glass=mix(transmitted,ink,(kind==4.?.885:.61)*(.63+.37*core));
  // A softer reflection of the opposite side is most visible on the shoulder.
  float fresnel=.035+.965*pow(1.-normal.z,3.);
  vec3 reflected=readScene(pos-side*(bevel*1.66+5.),1.5+2.*u);
  glass=mix(glass,reflected,fresnel*.44);
  float tilt=dot(side,incident);
  float grazing=abs(tilt);
  float line=exp2(-square((d-.63)*1.53));
  float bright=pow(max(0.,tilt),2.2)+.82*pow(max(0.,-tilt),3.);
  float caustic=exp2(-square((u-.34)*4.5));
  float rimShade=exp2(-square((u-.185)*7.));
  float height=clamp((local.y+1.)*.5,0.,1.);
  float density=dark?.03:(panel?.034:(small?.013:.038+.026*height));
  glass=mix(glass,ink,density*(1.-touch*.43)+rimShade*(.048+.069*max(0.,-tilt)));
  float polish=.054*(1.-height)+.064*pow(abs(local.y),3.);
  glass=mix(glass,paper,polish+.075*caustic*bright+.12*flare+.082*touch);
  // A moving point reflection and two sharp opposing arcs define the edges.
  float catchlight=pow(max(0.,dot(side,normalize(light.xy-box.xy+vec2(.02)))),10.);
  float spec=bright+.14*grazing+light.z*.64*catchlight;
  float edgeLight=clamp((line*(.21+.98*spec)+.19*roll*spec+flare*.26)*light.w,0.,1.);
  glass=mix(glass,paper,edgeLight);
  float edge=exp2(-d*3.84)*(.21-.16*abs(tilt));
  glass=mix(glass,ink,edge);
  glass=clamp(glass,ink,paper);
  color=vec4(glass*coverage+ink*shadow*(1.-coverage),coverage+shadow*(1.-coverage))*visibility;
}`;

  class Optics {
    constructor(canvas) {
      const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
      if(!gl)throw Error('No WebGL 2 context');
      this.gl=gl;
      const program=gl.createProgram();
      for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      this.loc={};
      for(const name of ['viewport','extent','box','material','light','ink','paper','frame','visibility'])
        this.loc[name]=gl.getUniformLocation(program,name);
      for(const [name,tone] of [['ink',0],['paper',1]])
        gl.uniform3fv(this.loc[name],P.channels(tone).map(n=>n/255));
      gl.uniform1i(this.loc.frame,0);
      const target=gl.TEXTURE_2D;
      gl.bindTexture(target,gl.createTexture());
      gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0,0,0,0);
    }
    begin(layer,upload) {
      const gl=this.gl,u=this.loc,canvas=gl.canvas;
      gl.disable(gl.SCISSOR_TEST);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if(upload){
        const target=gl.TEXTURE_2D;
        const source=layer.source;
        if(this.tw!==source.width||this.th!==source.height) {
          this.tw=source.width;this.th=source.height;
          gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
        } else gl.texSubImage2D(target,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
        gl.generateMipmap(target);
      }
      gl.uniform2f(u.viewport,layer.w,layer.h);
      gl.uniform2f(u.extent,layer.w,layer.h);
      gl.uniform4f(u.light,layer.x,layer.y,layer.glow,layer.reveal);
      gl.enable(gl.SCISSOR_TEST);
    }
    lens(layer,lens,touch){
      const gl=this.gl,u=this.loc;
      const {x,y,w,h,r,kind}=lens;
      const dx=gl.canvas.width/layer.w,dy=gl.canvas.height/layer.h;
      const pad=kind===3?98:37;
      const clip=lens.clip;
      const x1=Math.floor(Math.max(clip.left,x-pad)*dx),x2=Math.ceil(Math.min(clip.right,x+w+pad)*dx);
      const y1=Math.floor(Math.max(clip.top,y-pad)*dy),y2=Math.ceil(Math.min(clip.bottom,y+h+pad)*dy);
      if(x1>=x2||y1>=y2)return;
      gl.scissor(x1,gl.canvas.height-y2,x2-x1,y2-y1);
      const size=1-touch*(lens.node.classList.contains('navBtn')?.017:.076);
      gl.uniform4f(u.box,x+w/2,y+h/2,w*size/2,h*size/2);
      gl.uniform4f(u.material,r*size,kind,touch,dx);
      gl.uniform1f(u.visibility,lens.opacity);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  }

  function rounded(c,x,y,w,h,r) {
    r=Math.max(0,Math.min(r,w*.5,h*.5));
    c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r);
    c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);
    c.closePath();
  }
  // Older WebViews. Sample successively smaller, inward-shifted patches of
  // the actual scene through nested contours. No pixel reads are required.
  class Contours {
    constructor(canvas) {
      this.c=canvas.getContext('2d',{alpha:true});
      this.soft=document.createElement('canvas');
      this.mip=this.soft.getContext('2d',{alpha:false});
    }
    begin(layer,upload) {
      const c=this.c;
      c.setTransform(c.canvas.width/layer.w,0,0,c.canvas.height/layer.h,0,0);
      c.clearRect(0,0,layer.w,layer.h);
      if(upload) {
        const grain=layer.menu?19:4;
        const w=Math.ceil(layer.w/grain),h=Math.ceil(layer.h/grain);
        if(this.soft.width!==w||this.soft.height!==h) {this.soft.width=w;this.soft.height=h;}
        this.mip.drawImage(layer.source,0,0,w,h);
      }
    }
    lens(layer,lens,touch) {
      const c=this.c,{x,y,w,h,r,kind,clip}=lens;
      const panel=kind===3,dark=kind===2||kind===4;
      c.save();c.globalAlpha=lens.opacity;
      c.beginPath();c.rect(clip.left,clip.top,clip.right-clip.left,clip.bottom-clip.top);c.clip();
      c.translate(x+w*.5,y+h*.5);const size=1-touch*(lens.node.classList.contains('navBtn')?.017:.076);c.scale(size,size);c.translate(-w*.5,-h*.5);
      const boundary=d=>rounded(c,d,d,w-d*2,h-d*2,r-d);
      boundary(0);
      c.shadowColor=P.alpha(0,.24);
      c.shadowOffsetY=(panel?8:3)*layer.dpr;c.shadowBlur=(panel?25:10)*layer.dpr;
      c.fillStyle=P.ink;c.fill();c.shadowColor='transparent';
      const steps=panel?15:7,depth=Math.min(16,r*.45);
      for(let i=0;i<=steps;i++) {
        const t=i/steps,d=depth*t;
        const bend=depth*(1.5*(1-t)*(1-t)+.1)*layer.reveal;
        const bx=Math.min(w*.25,bend),by=Math.min(h*.28,bend);
        const src=i===steps?this.soft:layer.source;
        const sx=src.width/layer.w,sy=src.height/layer.h;
        c.save();boundary(d);c.clip();
        c.drawImage(src,(x+d+bx)*sx,(y+d+by)*sy,(w-2*(d+bx))*sx,(h-2*(d+by))*sy,d,d,w-2*d,h-2*d);
        c.restore();
      }
      const tint=c.createLinearGradient(0,0,0,h);
      const shade=dark?0:1,opacity=panel?.65:dark?.79:kind===5?.72:.57;
      tint.addColorStop(0,P.alpha(shade,opacity+.12));tint.addColorStop(.52,P.alpha(shade,opacity));
      tint.addColorStop(1,P.alpha(shade,opacity-.11));
      boundary(0);c.fillStyle=tint;c.fill();
      if(!dark){c.fillStyle=P.alpha(0,.064);c.fill();}
      c.lineWidth=1;c.strokeStyle=P.alpha(0,.25);c.stroke();
      const spec=c.createLinearGradient(0,0,w,h);
      spec.addColorStop(0,P.paper);spec.addColorStop(.34,P.alpha(1,.57));
      spec.addColorStop(.57,P.alpha(1,.09));spec.addColorStop(.77,P.alpha(1,.46));spec.addColorStop(1,P.paper);
      c.strokeStyle=spec;c.lineWidth=1.45;boundary(1.08);c.stroke();
      if(layer.glow>0){
        const gx=layer.x-x,gy=layer.y-y;
        const glint=c.createRadialGradient(gx,gy,1,gx,gy,69);
        glint.addColorStop(0,P.alpha(1,.22*layer.glow));glint.addColorStop(1,P.alpha(1,0));
        c.fillStyle=glint;c.fill();
      }
      c.restore();
    }
  }

  class Glass {
    constructor(){
      this.canvas=$('glass');
      this.source=document.createElement('canvas');
      this.c=this.source.getContext('2d',{alpha:false});
      this.nodes=Array.from(document.querySelectorAll('[data-glass]'));
      this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
      this.dirty=true;
      this.active=false;
      this.time=-Infinity;
      this.appeared=-Infinity;
      this.rebounds=new Map();
      this.glow=0;
      this.reveal=1;
      const local=location.protocol==='file:'&&!window.muchiFiles;
      if(!local&&new URLSearchParams(location.search).get('lite')!=='1'){
        try {
          this.renderer=new Optics(this.canvas);
          this.active=true;
          this.canvas.addEventListener('webglcontextlost',e=>{
            e.preventDefault();
            this.fallback();
            this.refresh();
          },{once:true});
        }catch(e){console.warn('Using Canvas glass.',e.message);}
      }
      if(!this.active)this.fallback();
      if(window.ResizeObserver) {
        const watch=new ResizeObserver(()=>this.invalidate());
        this.nodes.forEach(node=>watch.observe(node));
      }
      $('panel').addEventListener('scroll',()=>this.invalidate(),{passive:true});
      const pointer=e=>{
        if(e.isPrimary===false||this.reduced.matches)return;
        const hit=e.target.closest&&e.target.closest('[data-glass]');
        const down=e.type==='pointerdown';
        if(e.type==='pointermove'&&!hit&&!this.held)return;
        if(!down&&e.type!=='pointermove')this.held=null;
        if(down){
          this.held=hit&&hit.dataset.glass!=='panel'?hit:null;
          if(this.held?.tagName==='BUTTON'&&!this.held.classList.contains('navBtn')){
            this.rebounds.set(this.held,performance.now());
          }
          const label=e.target.closest?.('.icon, .primary, .secondary, .route, .mapStyle button, #guidePicker button, #coursePicker button');
          const content=label?.querySelector('svg')||label;
          if(content?.animate){
            content.getAnimations().filter(a=>a.id==='touch').forEach(a=>a.cancel());
            content.animate([{scale:1},{scale:.90,offset:.11},{scale:1.026,offset:.54},{scale:1}],
              {duration:407,easing:'cubic-bezier(.18,.71,.24,1)',id:'touch'});
          }
        }
        this.x=e.clientX;this.y=e.clientY;this.time=performance.now();
        this.peak=this.held?1:hit?.63:.21;
        this.motion=true;
      };
      for(const name of ['pointermove','pointerdown','pointerup','pointercancel'])
        window.addEventListener(name,pointer,{passive:true});
      window.addEventListener('blur',()=>{this.held=null;this.motion=true;});
    }
    fallback(){
      const canvas=this.canvas.cloneNode(false);
      this.canvas.replaceWith(canvas);
      this.canvas=canvas;
      this.renderer=new Contours(canvas);
      this.active=false;
      this.dirty=true;
      this.upload=true;
    }
    invalidate(){this.dirty=true;}
    measure(){
      this.dirty=false;
      const screen={left:0,top:0,right:this.w,bottom:this.full};
      const panel=$('panel');
      // Ignore entry motion when measuring child buttons.
      if(this.menu)$('overlay').style.transform='';
      const panelBox=this.menu?panel.getBoundingClientRect():null;
      this.lenses=[];
      let limit=0;
      for(const node of this.nodes){
        const b=node.getBoundingClientRect();
        if(!b.width||!b.height)continue;
        const css=getComputedStyle(node);
        const radius=css.borderTopLeftRadius;
        const maxRadius=Math.min(b.width,b.height)*.5;
        const r=radius.endsWith('%')?maxRadius:Math.min(maxRadius,parseFloat(radius));
        let opacity=Number(css.opacity);
        // The dialog and the glass canvas already share the entry opacity.
        // Only local crossfades (such as the rows inside the panel) are baked in.
        for(let p=node.parentElement;p&&p!==panel&&p!==$('overlay')&&p!==$('game');p=p.parentElement){
          if(p.style.opacity!=='')opacity*=Number(p.style.opacity);
        }
        if(this.menu&&node!==panel&&panel.contains(node)&&panel.style.opacity!=='')opacity*=Number(panel.style.opacity);
        if(opacity<.002)continue;
        this.lenses.push({node,kind:kinds[node.dataset.glass],x:b.left,y:b.top,w:b.width,h:b.height,r,opacity,
          clip:this.menu&&node!==panel&&panel.contains(node)?panelBox:screen});
        limit=Math.max(limit,b.bottom);
      }
      // Only the HUD strip needs to be uploaded while running.
      this.h=this.menu||this.start?this.full:Math.min(this.full,Math.ceil(limit)+42);
      const title=this.start&&!this.menu;
      this.dpr=Math.min(title?1.75:2.5,devicePixelRatio||1,Math.sqrt(1920000/(this.w*this.h)));
      const sampling=Math.min(title?1:1.2,devicePixelRatio||1,Math.sqrt((title?720000:1080000)/(this.w*this.h)));
      const fit=(el,scale)=>{
        const width=Math.round(this.w*scale),height=Math.round(this.h*scale);
        if(el.width!==width||el.height!==height){el.width=width;el.height=height;}
      };
      fit(this.source,sampling);fit(this.canvas,this.dpr);
      this.canvas.style.height=this.h+'px';
    }
    draw(gpu,menu,start){
      const w=this.width,h=this.height;
      if(this.w!==w||this.full!==h||menu!==this.menu||start!==this.start){
        this.w=w;this.full=h;this.start=start;
        if(menu&&!this.menu){this.appeared=performance.now();this.motion=true;}
        if(!menu&&this.menu)this.pose('');
        this.menu=menu;
        this.invalidate();
      }
      if(this.dirty)this.measure();
      const composite=canvas=>this.c.drawImage(canvas,0,0,canvas.width,canvas.height*this.h/this.full,
        0,0,this.source.width,this.source.height);
      if(gpu)composite($('sky'));
      composite($('scene'));
      this.upload=true;
      this.refresh();
    }
    resize(w,h){
      this.width=w;this.height=h;
      if(this.x==null){this.x=w*.25;this.y=h*.14;}
      this.invalidate();
    }
    pose(transform){
      this.canvas.style.transform=transform;
      $('overlay').style.transform=transform;
    }
    refresh(){
      if(!this.w||(!this.dirty&&!this.upload&&!this.motion))return;
      if(this.dirty)this.measure();
      const now=performance.now();
      const age=now-this.time;
      const settle=now-this.appeared;
      this.glow=this.held?1:(this.peak||0)*Math.exp(-age/200);
      this.reveal=(!this.menu||this.reduced.matches)?1:.58+.42*M.smooth(settle/245);
      this.motion=(!this.held&&this.glow>.012)||this.reveal<1;
      if(this.menu){
        const portion=Math.max(0,Math.min(1,settle/245));
        const rebound=.055*(1-portion)**2*Math.cos(4.46*portion);
        this.pose(this.reveal===1?'':'scale('+(1-rebound)+')');
        const amount=this.reveal===1?'':String(.36+.64*M.smooth(portion/.43));
        this.canvas.style.opacity=$('overlay').style.opacity=amount;
      }else if(this.canvas.style.opacity)this.canvas.style.opacity=$('overlay').style.opacity='';
      this.renderer.begin(this,this.upload);
      this.upload=false;
      // A short tap can arrive between two paints. Give each lens time to settle.
      for(const [node,start] of this.rebounds)if(now-start>482&&this.held!==node)this.rebounds.delete(node);
      if(this.rebounds.size)this.motion=true;
      for(const lens of this.lenses){
        const age=now-this.rebounds.get(lens.node);
        let stress=this.held===lens.node?1:0;
        if(!stress&&age>=0)stress=Math.exp(-Math.max(0,age-47)/97)*Math.cos(Math.max(0,age-47)/79);
        this.renderer.lens(this,lens,stress);
      }
    }
  }
  let layer;
  M.glass=()=>layer||(layer=new Glass());
})(window.Muchi);
