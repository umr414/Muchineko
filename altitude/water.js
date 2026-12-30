// Distorted sky and skyline above, refracted lake bed below. Only the far
// pass is uploaded. The train, near poles, cat and controls are never sampled.
(function(M){
  'use strict';
  const P=M.palette;
  const vert=`#version 300 es
  out vec2 uv;
  void main(){
    vec2 corner=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
    uv=vec2(corner.x,1.-corner.y);
    gl_Position=vec4(corner*2.-1.,0.,1.);
  }`;
  const frag=`#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 color;
  uniform sampler2D scene, slopes;
  uniform vec4 frame; // logical width, height, waterline, seconds
  uniform vec3 ink,paper,stone;
  uniform vec2 view;
  uniform float radius;

  float sq(float v){return v*v;}
  vec2 gradientAt(vec2 p){
    return texture(slopes,p).rg*2.-1.;
  }
  void main(){
    float y=frame.z+uv.y*(frame.y-frame.z);
    float aspect=frame.x/frame.y;
    float t=frame.w;
    float d=max(0.,(y-frame.z)/frame.y);
    float l=frame.z/frame.y;
    float x=(uv.x-.5)*aspect;
    float focus=smoothstep(0.,.072,d);
    // Project the normal field onto a plane viewed at a glancing angle.
    // Two opposing capillary wave trains modulate a slower, longer swell.
    float z=1./(.345+1.94*d);
    vec2 p=vec2(x*.517*z,-z*1.36)+view*vec2(.016,.026);
    vec2 a=gradientAt(p*vec2(.81,1.24)+t*vec2(.042,-.044));
    vec2 b=gradientAt(p*vec2(-1.52,2.47)+t*vec2(.037,.093)+a*.034);
    vec2 c=gradientAt(p*vec2(3.04,4.73)+t*vec2(-.056,.164));
    float swell=sin(p.y*18.6+p.x*4.6+t*1.07+b.x*.53);
    vec2 slope=.77*a+.45*b+.255*c+vec2(.06,.108)*swell;
    slope*=mix(.28,1.,focus);
    vec3 N=normalize(vec3(slope.x*.165,1.,slope.y*.275));
    vec3 eye=normalize(vec3(-x,.071+d*.88,1.));
    float facing=clamp(dot(N,eye),.008,1.);
    float fresnel=.027+.973*pow(1.-facing,5.);
    vec2 bend=vec2(slope.x*.051/aspect,slope.y*.105)*(.101+1.74*d)*focus;
    vec2 mirror=vec2(uv.x,l-d*1.18)+bend;
    mirror.y=min(l-.0008,mirror.y);
    float lod=clamp(.3+5.2*d+abs(slope.y)*.69,0.,2.8);
    vec3 reflected=textureLod(scene,mirror,lod).rgb;
    vec2 refracted=vec2(uv.x,l+d)-bend*vec2(.61,.54);
    refracted.y=max(l+.0004,refracted.y);
    vec3 bed=textureLod(scene,refracted,.9).rgb;
    vec3 under=mix(stone,bed,.69)-.036*smoothstep(.08,.36,d);
    float caustic=smoothstep(.58,.91,abs(a.x-b.y*.38+c.x*.21));
    under=mix(under,paper,.155*caustic*focus);
    float wet=.32+.56*fresnel;
    // Treat the red sky disc as a mask for paper-coloured light on slate.
    // The sky, train and cat are shaded independently from the lake.
    float sunMask=smoothstep(.05,.54,reflected.r-reflected.g);
    float luminance=dot(reflected,vec3(.2126,.7152,.0722));
    float sunset=exp2(-sq(x/radius)*2.6);
    vec3 water=under+wet*(luminance-.883)*.76;
    water=mix(water,paper,sunMask*(.54+.21*fresnel));
    // A broken specular path on the facets oriented toward the low sun.
    float along=x/radius+.019*swell+slope.x*.54;
    float sparkle=exp2(-sq(along)*8.3-sq((slope.y-.28)*4.2));
    float streak=exp2(-sq(along)*2.8)*exp2(-sq((slope.y-.2)*2.15));
    float detail=smoothstep(.036,.29,abs(b.y-.4*c.y));
    water=mix(water,paper,(.25*streak+.091*sunset)*focus);
    float rim=smoothstep(.25,.75,slope.y+.34*c.y);
    water=mix(water,paper,focus*(.36*rim+.33*streak+.455*sparkle*detail));
    water=mix(water,paper,.56*focus*smoothstep(.65,.9,sparkle*detail));
    float fog=1.-smoothstep(0.,.067,d);
    water=mix(water,paper,.19*fog);
    color=vec4(clamp(water,ink,paper),1.);
  }`;
  // Generate a periodic pair of height derivatives once. Waves can then be
  // sampled continuously at different scales with proper minification.
  function normals(){
    const n=192,bytes=new Uint8Array(n*n*2),random=M.random(8437);
    const waves=Array.from({length:13},(_,i)=>{
      const k=Math.round((random()-.5)*(8+i)),l=2+Math.round(random()*(4+i));
      const phase=random()*Math.PI*2;
      return [k,l,phase,.225/Math.hypot(k,l)];
    });
    const tau=Math.PI*2/n;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      let x=0,y=0;
      for(const [k,l,phase,v] of waves){
        const a=Math.cos((k*i+l*j)*tau+phase)*v;
        x+=k*a;y+=l*a;
      }
      const off=(j*n+i)*2;
      bytes[off]=M.clamp(128+154*x,0,255);
      bytes[off+1]=M.clamp(128+86*y,0,255);
    }
    return bytes;
  }

  class Lake {
    constructor(){
      const el=this.el=document.createElement('canvas');
      this.active=false;
      const lite=new URLSearchParams(location.search).get('lite');
      if(lite==='1')return;
      try{
        const gl=this.gl=el.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
        if(!gl)return;
        const program=gl.createProgram();
        for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
          const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
          if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
          gl.attachShader(program,shader);gl.deleteShader(shader);
        }
        gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);
        const loc=name=>gl.getUniformLocation(program,name);
        this.frame=loc('frame');this.view=loc('view');this.radius=loc('radius');
        gl.uniform3fv(loc('ink'),P.channels(0).map(n=>n/255));
        gl.uniform3fv(loc('paper'),P.channels(1).map(n=>n/255));
        gl.uniform3fv(loc('stone'),P.channels(.5).map(n=>n/255));
        const target=gl.TEXTURE_2D;
        for(const [i,name] of ['scene','slopes'].entries()){
          gl.uniform1i(loc(name),i);gl.activeTexture(gl.TEXTURE0+i);
          gl.bindTexture(target,gl.createTexture());
          gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
          for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
            gl.texParameteri(target,axis,i===1?gl.REPEAT:gl.CLAMP_TO_EDGE);
          if(i===1){
            gl.texImage2D(target,0,gl.RG8,192,192,0,gl.RG,gl.UNSIGNED_BYTE,normals());
            gl.generateMipmap(target);
          }
        }
        el.addEventListener('webglcontextlost',()=>{this.active=false;});
        this.active=true;
      }catch(e){console.warn('Canvas water fallback',e.message);}
    }
    draw(c,p,shore,dirty){
      const {w,h,t,parX,parY,cache}=p;
      if(shore>=h-1||!this.active)return;
      const gl=this.gl,el=this.el,target=gl.TEXTURE_2D;
      const s=Math.min(1,Math.sqrt(2350000/(c.canvas.width*c.canvas.height)));
      const W=Math.round(c.canvas.width*s),H=Math.round(c.canvas.height*s*.455);
      if(el.width!==W||el.height!==H){
        el.width=W;el.height=H;gl.viewport(0,0,W,H);
      }
      if(dirty||!this.uploaded){
        const bg=cache.layer;
        gl.activeTexture(gl.TEXTURE0);
        if(this.tw!==bg.width||this.th!==bg.height){
          gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bg);
          this.tw=bg.width;this.th=bg.height;
        }else gl.texSubImage2D(target,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,bg);
        gl.generateMipmap(target);this.uploaded=true;
      }
      gl.uniform4f(this.frame,w,h,shore,t);
      gl.uniform2f(this.view,parX,parY);
      gl.uniform1f(this.radius,M.sun.radius(w,h)/h);
      gl.drawArrays(gl.TRIANGLES,0,3);
      c.drawImage(el,0,shore-.28,w,h-shore+.55);
    }
  }
  M.Lake=Lake;
})(window.Muchi);
