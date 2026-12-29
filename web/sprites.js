/* Every pose is a complete drawing. The same foot plane anchors all three sizes. */
(function (M) {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const sheets=['light','round','heavy','rest'];
  const textures={};
  async function loadOne(name) {
    const img=new Image();
    await new Promise((resolve,reject)=>{
      img.onload=resolve;img.onerror=()=>reject(Error('Cannot load '+name));
      img.src=(window.muchiFiles&&window.muchiFiles[name])||('art/'+name+'.webp');
    });
    textures[name]=img;
  }
  async function load(onProgress) {
    const files=['neko-round','neko-light','neko-heavy','neko-rest','skyline','apartments','shops','clouds'];
    // Two decoders at a time keeps peak memory down on lower-end devices.
    const count=files.length;
    let complete=0;
    async function next() {
      while(files.length){
        await loadOne(files.shift());
        onProgress?.(++complete,count);
      }
    }
    await Promise.all([next(),next()]);
  }
  const widths=[.272,.291,.293];
  const lift=[6.2,0,0,3.2,0,0,0,3.6,0,0,0,0];
  const offsets=[0,1,1,1,0,1,1,0,0,0,0,0];
  function cel(c,name,i,x,y,k) {
    const r=M.frames[name][i], w=r[2]*k, h=r[3]*k;
    c.drawImage(textures['neko-'+name],r[0],r[1],r[2],r[3],x-w*.5,y-h+k*3,w,h);
  }
  function sit(c,x,y,weight,t,happy=false) {
    const n=weight<33?0:weight<67?1:2;
    cel(c,'rest',n+(happy?3:0),x-2,y,.162);
  }
  function frameFor(g) {
    if (g.state==='ready') return 9;
    if (g.roof) {
      if(g.stumble>.215)return 11;
      if(g.stumble>.167)return 8;
      if(g.skid>.056||g.landing>.175)return 11;
      if(g.landing>.129)return 8;
      return Math.floor(g.stride*8)%8;
    }
    if (!g.lastRoof&&!g.runway) return g.time<.19?9:g.time<.43?0:10;
    if (!g.launched) return g.vy>420?3:10;
    if(g.flight<.075) return 6;
    if(g.vy<-80) return 9;
    if(g.vy<60) return 7;
    if(g.vy<170) return 0;
    return g.vy>477?3:10;
  }
  function cat(c,g,t,x,y) {
    const ready=g.state==='ready';
    const form=ready?1:g.form;
    const i=frameFor(g);
    const liftY=g.roof?lift[i]*(1-form*.13):0;
    // Keep the paws on the contact plane. The illustrations carry the run
    // cycle and the spring adds only brief deformations on top of the cels.
    const lively=!ready&&!reduced.matches;
    const land=1-g.landing/.258;
    const rebound=lively&&g.landing>0?Math.sin(land*6.58)*Math.pow(1-land,1.42)*(.15+.16*g.impact):0;
    const extend=lively&&g.launched?Math.sin(Math.min(1,g.flight/.225)*Math.PI):0;
    const bite=lively&&g.chew?Math.sin(g.chew*Math.PI/.16):0;
    const stride=lively&&g.roof?Math.sin(g.stride*12.566)*.021:0;
    const skid=g.slideBlend*(g.diving?.08:1);
    const squash=rebound+stride-.16*extend;
    const tip=lively?(g.diving?.28:g.stumble>0?-.173*Math.sin(g.stumble*10):0):0;
    const wide=1+.73*squash+.048*bite+.2*skid;
    const tall=(1-squash+.071*bite)*(1-skid*.435);
    c.save();
    c.translate(x+offsets[i],y);
    if(tip)c.rotate(tip);
    c.scale(wide,tall);
    cel(c,sheets[form],i,0,-liftY*(1-skid),widths[form]);
    c.restore();
    if (ready) {
      c.save();c.translate(x,y);
      M.ink.shape(c,'M-50 2 l3 -2.3 M-59 17 l3.5 -5.3 M-54 11 l1.5 -2.2 M-66 12 l3.3 -4.08 M-55 1 l1.6 -1.15',null,M.palette.ink,.94);
      c.restore();
    }
  }
  function icon(c,s) {
    c.fillStyle=M.palette.paper;c.fillRect(0,0,s,s);
    M.ink.ellipse(c,s*.51,s*.47,s*.365,s*.365,M.palette.red);
    cel(c,'rest',1,s*.48,s*.886,s*.00235);
  }
  M.ink.cat=cat; M.ink.sit=sit; M.ink.icon=icon;
  M.art={load,textures,cel,frameFor};
})(window.Muchi);
