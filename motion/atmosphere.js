/* The GPU draws only the landscape. Gameplay and UI remain a sharp,
   native-resolution layer that also works with the Canvas sky fallback. */
(function(M) {
  'use strict';
  const P=M.palette;
  const vertex=`#version 300 es
  out vec2 uv;
  void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(p*2.-1.,0.,1.);
    uv=vec2(p.x,1.-p.y);
  }`;
  const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform vec4 bounds, ramp;       // world rect, sky and mist values
uniform vec4 eye;                // camera x, y, time, world units per pixel
uniform vec3 sun, ink, stone, paper;
uniform vec3 detail;             // painted skyline, apartments, shops
uniform sampler2D skyline, apartments, shops, clouds, distant, wisps, pattern, solar;

vec3 paint(float f) {
  return f<.5?mix(ink,stone,2.*f):mix(stone,paper,2.*f-1.);
}
vec3 over(vec3 bg, vec4 src, float strength) {
  // The texture atlas is premultiplied, including the mip levels at the horizon.
  return bg*(1.-src.a*strength)+src.rgb*strength;
}
vec2 stripUV(vec2 p,float width,float base,float offset) {
  return vec2((p.x+offset)/width,1.+(p.y-base)*3./width);
}
vec4 layer(sampler2D tex, vec2 st, float level) {
  if(st.y<0.||st.y>1.)return vec4(0.);
  return textureLod(tex,st,level);
}
// Blend premultiplied samples before lighting, including the occluders that
// cast shadows and sun shafts. Keep a single bounds check per sample pair.
vec4 cityLayer(sampler2D tex, vec2 st, float lod, float amount) {
  if(st.y<0.||st.y>1.)return vec4(0.);
  return mix(textureLod(wisps,st,lod),textureLod(tex,st,lod),amount);
}
vec4 skylineAt(vec2 st,float lod) {
  if(st.y<0.||st.y>1.)return vec4(0.);
  // Only the skyline sampler mirrors every other tile. Fold the wisps to suit.
  vec2 w=vec2(1.-abs(mod(st.x,2.)-1.),st.y);
  return mix(textureLod(wisps,w,lod),textureLod(skyline,st,lod),detail.x);
}
float haze(float value,float start,float finish,float opticalDepth) {
  float x=smoothstep(start,finish,value);
  return 1.-exp2(-opticalDepth*x*x);
}
vec3 architecture(vec3 bg, sampler2D tex, vec2 st, float lod, float side, float edge, float amount) {
  if(st.y<=0.||st.y>1.)return bg;
  vec4 albedo=cityLayer(tex,st,lod,amount);
  // A narrow light-facing rim and a broader shadow along the opposite edge.
  vec2 delta=vec2(side*1.45,-2.0)/vec2(2172.,724.);
  float open=cityLayer(tex,st+delta,lod+.35,amount).a;
  float mask=cityLayer(tex,st+delta*4.2,lod+2.1,amount).a;
  float light=clamp(albedo.a-open,0.,1.)*edge;
  albedo.rgb=mix(albedo.rgb,paper*albedo.a,light);
  return over(mix(bg,ink,.17*mask*(1.-albedo.a)),albedo,1.);
}
void main() {
  vec2 p=bounds.xy+uv*bounds.zw;
  float x=eye.x,v=eye.y,t=eye.z;
  // The road and pavement are opaque in the foreground. Skip shading the
  // atmosphere hidden behind them, leaving a guard band at the horizon.
  float streetY=383.-v*.862;
  if(p.y>streetY+3.){color=vec4(paint(.4),1.);return;}
  float high=smoothstep(25.,266.,-v),low=smoothstep(33.,207.,v);
  float cloud=smoothstep(57.,220.,-v);
  float horizon=106.-.163*v;
  vec2 light=p-sun.xy;
  float side=clamp(-light.x/66.,-1.,1.);
  // Independent, low-frequency fields move the boundary of the haze, while
  // a stationary grain channel dithers the final image at display density.
  vec2 hazeP=vec2(p.x+x*.17+t*2.2,p.y+v*.41);
  float veil=texture(pattern,hazeP/vec2(541.,154.)).r-.5;
  veil+=.34*(texture(pattern,(hazeP+vec2(t*4.1,-t*.45))/vec2(247.,88.)).r-.5);
  float airY=p.y+18.*veil;
  float grain=textureLod(pattern,gl_FragCoord.xy/256.,0.).g-.5;

  float h=smoothstep(-42.,152.,p.y);
  float base=mix(ramp.x-.071,1.,h);
  base=mix(base,ramp.y,smoothstep(149.,279.,p.y));
  base=mix(base,mix(ramp.z,.916,smoothstep(-40.,247.,p.y)),high);
  vec3 c=paint(base);
  // The scene and menu use the same filtered texture in viewport space.
  vec2 s=.5+light/(sun.z*4.);
  c=over(c,texture(solar,s),1.);
  vec2 w=vec2((p.x+x*.044+t*1.15+94.)/371.,(p.y-(87.-.079*v)+21.)/36.);
  c=over(c,layer(wisps,w,.4),.76);
  w=vec2((p.x+x*.06+t*1.9-47.)/371.,(p.y-(29.-.042*v)+21.)/36.);
  c=over(c,layer(wisps,w,.55),.15+.62*high);

  vec2 farDistrict=vec2((p.x+x*.071)/960.,(p.y-horizon+31.)/128.);
  vec4 towers=layer(distant,farDistrict,.85);
  c=over(c,towers,1.35-ramp.w);
  c=mix(c,paint(.952),haze(airY,horizon-4.,horizon+96.,4.82));

  // Light passing through openings in the distant skyline spreads into
  // the space in front. Mip levels keep the penumbra soft as the city scrolls.
  float farY=308.-v*.34;
  vec2 farUV=stripUV(p,658.,farY,x*.178-57.);
  vec2 lightUV=stripUV(sun.xy,658.,farY,x*.178-57.);
  float shade=0.;
  if(farUV.y>0. && p.y>sun.y) {
    shade+=skylineAt(mix(farUV,lightUV,.12),3.25).a*.34;
    shade+=skylineAt(mix(farUV,lightUV,.28),3.80).a*.31;
    shade+=skylineAt(mix(farUV,lightUV,.44),4.28).a*.22;
    shade+=skylineAt(mix(farUV,lightUV,.60),4.74).a*.13;
  }
  float shaft=exp2(-light.x*light.x/32640.)*smoothstep(18.,102.,light.y);
  float scattered=(1.-shade)*shaft;
  c=over(c,skylineAt(farUV,1.38),1.);
  c=mix(c,paint(.948),haze(airY,farY-165.,farY-6.,2.58));
  c=mix(c,paper,scattered*.33);
  if(cloud>0.) {
    vec2 a=stripUV(p,751.,257.-v*.098,x*.238+t*2.03-99.);
    c=over(c,layer(clouds,a,1.33),cloud);
  }

  float townY=343.-v*.557;
  vec2 townUV=stripUV(p,752.,townY,x*.403+17.);
  c=architecture(c,apartments,townUV,.71,side,.78,detail.y);
  float bank=haze(airY,147.-v*.52,337.-v*.56,1.93-low*1.23);
  c=mix(c,paint(.9),bank);
  c=mix(c,paper,scattered*.24);
  vec2 street=stripUV(p,735.,streetY,x*.588-14.);
  c=architecture(c,shops,street,.45,side,.69,detail.z);
  c=mix(c,paint(.925),.125*(1.-low)*smoothstep(.18,.83,street.y));
  // Neighboring facades cast broad, soft shadows into the street.
  float alley=cityLayer(apartments,townUV+vec2(side*.08,-.18),4.8,detail.y).a;
  c=mix(c,ink,.19*alley*low*smoothstep(.46,.88,street.y));
  if(cloud>0.) {
    vec2 a=stripUV(p,579.,292.-v*.022,x*.55-t*3.07+108.);
    c=over(c,layer(clouds,a,.71),.87*cloud);
  }

  // A soft foreground curtain ends at the pavement and never reaches
  // the interactive layer. Street level retains deep shadows and clear edges.
  float density=haze(airY+12.*veil,106.,327.,1.93)*(1.-low)*(1.-.44*high);
  vec3 mist=mix(paint(.83),paper,.35+scattered*.62);
  c=mix(c,mist,density);
  c=mix(c,paper,.064*scattered*(1.-.55*low));
  vec2 lens=(uv-.5)*vec2(1.57,1.32);
  float shadeEdge=smoothstep(.16,1.15,dot(lens,lens));
  c=mix(c,ink,shadeEdge*(.108+.045*high));
  color=vec4(clamp(c+grain*.018,ink,paper),1.);
}`;

  // Red holds smoothly tiled density variation. Green holds fine paper grain.
  function noiseTile(){
    const rnd=M.random(503900);
    const bytes=new Uint8Array(256*256*4);
    for(let k=0;k<bytes.length;k+=4) {
      bytes[k+1]=rnd()*256;bytes[k+3]=255;
    }
    for(const [n,scale] of [[6,.63],[16,.25],[37,.12]]) {
      const cell=Float32Array.from({length:n*n},rnd);
      const at=(x,y)=>cell[(y%n)*n+x%n];
      for(let j=0;j<256;j++)for(let i=0;i<256;i++){
        const x=i*n/256,y=j*n/256,a=Math.floor(x),b=Math.floor(y);
        const h=M.smooth(x-a),v=M.smooth(y-b);
        const u=M.mix(at(a,b),at(a+1,b),h),w=M.mix(at(a,b+1),at(a+1,b+1),h);
        bytes[(j*256+i)*4]+=Math.floor(M.mix(u,w,v)*scale*255);
      }
    }
    return bytes;
  }

  class Atmosphere {
    constructor(canvas) {
      this.canvas=canvas;this.active=false;
      const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
      if(!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE)<2172)return;
      this.gl=gl;
      canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault();this.active=false;canvas.hidden=true;
        window.dispatchEvent(new Event('resize'));
      });
      canvas.addEventListener('webglcontextrestored',()=>{
        this.init();window.dispatchEvent(new Event('resize'));
      });
      this.init();
    }
    init(){
      const gl=this.gl;
      const compile=(kind,source)=>{
        const id=gl.createShader(kind);
        gl.shaderSource(id,source);gl.compileShader(id);
        if(!gl.getShaderParameter(id,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(id));
        return id;
      };
      try {
        const program=gl.createProgram();
        for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
          const shader=compile(kind,source);gl.attachShader(program,shader);gl.deleteShader(shader);
        }
        gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);
        const loc=name=>gl.getUniformLocation(program,name);
        this.uniforms={};
        for(const n of ['bounds','eye','sun','ramp','detail'])this.uniforms[n]=loc(n);
        for(const [n,hex] of [['ink',P.ink],['stone',P.mid],['paper',P.paper]]) {
          gl.uniform3fv(loc(n),hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255));
        }
        const target=gl.TEXTURE_2D;
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
        const sources=['skyline','apartments','shops','clouds','distant','wisps','pattern','solar'];
        this.textures=sources.map((key,i)=>{
          const id=gl.createTexture();
          gl.activeTexture(gl.TEXTURE0+i);
          gl.bindTexture(target,id);
          const flip=key==='skyline'||key==='clouds';
          gl.texParameteri(target,gl.TEXTURE_WRAP_S,flip?gl.MIRRORED_REPEAT:key==='solar'?gl.CLAMP_TO_EDGE:gl.REPEAT);
          gl.texParameteri(target,gl.TEXTURE_WRAP_T,key==='pattern'?gl.REPEAT:gl.CLAMP_TO_EDGE);
          gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
          if(key==='pattern')gl.texImage2D(target,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,noiseTile());
          else {
            const image=key==='solar'?M.sun.lamp:
              key==='distant'||key==='wisps'?M.sky.artTile(key):M.art.textures[key];
            if(!image)throw Error('Missing scenery texture: '+key);
            gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
          }
          gl.generateMipmap(target);
          gl.uniform1i(loc(key),i);
          return id;
        });
        if(gl.getError()!==gl.NO_ERROR)throw Error('Scenery textures could not be loaded.');
        this.active=true;this.canvas.hidden=false;
      }catch(error){
        this.active=false;this.canvas.hidden=true;
        console.warn('Using the Canvas landscape.',error);
      }
    }
    resize(w,h){
      if(!this.active)return;
      // Limit fill cost on high-DPI Android displays. The cat and controls
      // always use the independent full-resolution foreground canvas.
      const scale=Math.min(1,Math.sqrt(940000/(w*h)));
      this.canvas.width=Math.round(w*scale);this.canvas.height=Math.round(h*scale);
      this.gl.viewport(0,0,this.canvas.width,this.canvas.height);
    }
    draw(g,b,t,shift) {
      if(!this.active)return false;
      const gl=this.gl, u=this.uniforms, p=M.sky.palettes[g.stage.palette];
      const width=b.right-b.left;
      gl.uniform4f(u.bounds,b.left,b.top-shift,width,b.bottom-b.top);
      gl.uniform4f(u.eye,g.camera,g.viewY,t,width/this.canvas.width);
      gl.uniform4f(u.ramp,p.sky,p.low,p.high,p.mist);
      gl.uniform3fv(u.detail,M.sky.cityDetail(g.viewY));
      const [sx,sy,radius]=M.sky.sunAt(g,b);
      gl.uniform3f(u.sun,sx,sy-shift,radius);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return true;
    }
  }
  let gpu;
  M.backdrop=()=>{
    if(!gpu){
      const canvas=document.getElementById('sky');
      const rawFile=location.protocol==='file:'&&!window.muchiFiles;
      if(!rawFile&&new URLSearchParams(location.search).get('lite')!=='1')gpu=new Atmosphere(canvas);
      if(!gpu||!gpu.active)canvas.hidden=true;
      if(!gpu)gpu={active:false,draw:()=>false,resize:()=>{}};
    }
    return gpu;
  };
})(window.Muchi);
