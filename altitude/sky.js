/* From distant sky to the road. Each strip has its own speed and altitude. */
(function(M){
  'use strict';
  const P=M.palette;
  const {line,ellipse,shape}=M.ink, {smooth,mix}=M;
  // Each route uses the same ink and paper. Only the density of the sky changes.
  const palettes=[
    {sky:1, low:.91, high:.63, mist:.64},
    {sky:.93, low:1, high:.63, mist:.58},
    {sky:.78, low:.96, high:.57, mist:.53}
  ];
  const rgba=P.alpha;
  // The menu and the city meet on the same disc at the top of the flight.
  // Resolve it in viewport units so portrait and widescreen keep one centre.
  function sunAt(g,b) {
    return [(b.left+b.right)*.5,(b.top+b.bottom)*.5,M.sun.radius(b.right-b.left,b.bottom-b.top)];
  }
  function gradient(c,b,from,to,stops) {
    const grad=c.createLinearGradient(0,from,0,to);
    for(const [n,v] of stops)grad.addColorStop(n,v);
    c.fillStyle=grad;c.fillRect(b.left-2,b.top-2,b.right-b.left+4,b.bottom-b.top+4);
  }
  // The camera follows the route smoothly through jumps and drops. Let the
  // far towers emerge first, then the apartments and finally the shopfronts.
  // Both renderers use the same curves in world units, in either direction.
  function cityDetail(v) {
    return [smooth((v+24)/141),smooth(v/148),smooth((v-24)/154)];
  }
  let simpleCity;
  function strip(c,b,name,width,base,dx,alpha,flip=false) {
    if (alpha<.004)return;
    const simple=name==='wisps';
    if(simple&&!simpleCity)simpleCity=artTile(name);
    const img=simple?simpleCity:M.art.textures[name];
    if (!img) return;
    // Project the wisps into the same 3:1 space as the painted city.
    const h=simple?width/3:width*img.naturalHeight/img.naturalWidth;
    if (base-h>b.bottom || base<b.top) return;
    c.save();c.globalAlpha=alpha;
    const start=Math.floor((b.left+dx)/width);
    for(let i=start,x=start*width-dx;x<b.right;i++,x+=width) {
      if(flip && i%2) {
        c.save();c.translate(x+width,0);c.scale(-1,1);
        c.drawImage(img,0,base-h,width+.35,h);c.restore();
      } else c.drawImage(img,x,base-h,width+.35,h);
    }
    c.restore();
  }
  function buildings(c,b,name,width,base,dx,amount,flip=false) {
    strip(c,b,'wisps',width,base,dx,1-amount,flip);
    strip(c,b,name,width,base,dx,amount,flip);
  }
  // One continuous distant district, with rooftop machinery and occasional
  // mast silhouettes. Canvas and the landscape shader share this exact tile.
  let distant;
  function horizonTile(){
    if(distant)return distant;
    const tile=document.createElement('canvas');
    tile.width=1920;tile.height=256;
    const c=tile.getContext('2d'),rnd=M.random(882891);c.scale(2,2);
    for(let block=0;block<2;block++){
      const color=P.tone(block?.612:.76);
      c.fillStyle=color;
      let left=-10;
      while(left<960){
        const w=Math.floor(8+rnd()*(block?39:25));
        const rise=(1+Math.cos((left+block*49)*.0148))*.5;
        const y=Math.round((block?70:60)+rnd()*23-rise*(block?29:40));
        c.fillRect(left,y,w,128-y);
        if(rnd()<.64)c.fillRect(left+w*.26,y-4,w*.53,6);
        if(rnd()<.32){
          c.fillRect(left+w*.46,y-11,1.1,12);c.fillRect(left+w*.67,y-9,.75,10);
        }
        if(block&&w>21&&rnd()<.54){
          c.fillStyle=P.tone(.674);c.fillRect(left+1,y+1,w*.21,127-y);c.fillStyle=color;
        }
        left+=w+1+Math.floor(6*rnd());
      }
      c.fillRect(0,block?93:84,960,42);
    }
    const F=P.tone(.639);
    for(const [x,y,w] of [[162,31,19],[136,40,24],[509,27,27],[538,39,22],[814,35,17]]){
      c.fillStyle=F;c.fillRect(x,y,w,112-y);c.fillRect(x+3,y-3,w-5,4);
      c.fillRect(x+w*.65,y-11,1.1,11);
      c.fillStyle=P.tone(.70);c.fillRect(x+1,y+1,4,90-y);
    }
    const mist=c.createLinearGradient(0,21,0,111);
    mist.addColorStop(0,P.alpha(1,0));mist.addColorStop(1,P.alpha(1,.83));
    c.globalCompositeOperation='source-atop';c.fillStyle=mist;c.fillRect(0,0,960,128);
    distant=tile;return tile;
  }
  function wisps(c,b,dx,y,alpha) {
    c.save();c.globalAlpha=alpha;
    for(let i=Math.floor((b.left+dx)/371)-1;i<=Math.ceil((b.right+dx)/371);i++) {
      const x=i*371-dx, h=y+(i%3)*7;
      c.save();c.translate(x,h);
      shape(c,'M-9 0 Q8 -2 14 -1 Q24 -6 42 -6 Q48 -10 68 -11 C89 -11 87 -6 111 -5 L169 -3 L115 -2 L111 -.4 L66 0Z',P.paper);
      line(c,119,2,148,2,P.paper,1.1);
      line(c,46,4,84,4,P.paper,1.2);
      line(c,8,1.8,38,1.8,P.paper,.74);
      c.restore();
    }
    c.restore();
  }
  function birds(c,b,t,scroll) {
    const x=1190-((scroll*.17+t*9+1065)%1480);
    if(x<b.left-60||x>b.right+20)return;
    c.save(); c.globalAlpha=.62;
    for(let i=0;i<3;i++) {
      const px=x+15*i,py=62+Math.sin(t+i)*2-(i===1?6:1);
      const beat=Math.sin(t*5+i*2)*1.6;
      c.beginPath(); c.moveTo(px-3,py-beat); c.quadraticCurveTo(px-1.2,py-.8,px,py+1.15);
      c.quadraticCurveTo(px+1.25,py-1,px+3.67,py-beat); c.lineWidth=.79; c.strokeStyle=P.ink;c.stroke();
    }
    c.restore();
  }
  function road(c,b,base,dx) {
    if (base>b.bottom+6)return;
    c.fillStyle=P.tone(.78);c.fillRect(b.left-10,base-4,b.right-b.left+20,45);
    c.fillStyle=P.tone(.4);c.fillRect(b.left-10,base+8,b.right-b.left+20,3.2);
    c.fillStyle=P.tone(.4);c.fillRect(b.left-10,base+11,b.right-b.left+20,b.bottom-base+4);
    c.fillStyle=P.paper;c.fillRect(b.left-10,base+19,b.right-b.left+20,1.8);
    for(let x=-(dx%420)-420;x<b.right;x+=420) {
      for(let i=0;i<6;i++) {
        c.fillStyle=P.paper; c.fillRect(x+73*i,base+49,42,2);
        c.fillRect(x+i*6.6,base+26,25,3.2);
      }
      for(let q=0;q<10;q++) {
        line(c,x+q*42,base-.4,x+q*42-3,base+7.3,P.tone(.51),.57);
      }
      c.fillStyle=P.tone(.51);c.fillRect(x+122,base+2,47,3.42);
      line(c,x+126,base-12,x+126,base+4,P.ink,1.5);
      line(c,x+164,base-12,x+164,base+4,P.ink,1.5);
      line(c,x+126,base-12,x+164,base-12,P.ink,1.5);
    }
  }

  function sky(c,g,b,t) {
    const v=g.viewY, x=g.camera, pal=palettes[g.stage.palette];
    const high=smooth((-v-25)/241), low=smooth((v-33)/174);
    const sea=smooth((-v-57)/163);
    const ySky=106-.163*v;
    gradient(c,b,b.top,Math.max(223,b.top+223),[[0,P.tone(pal.sky)],[.56,P.paper],[1,P.tone(pal.low)]]);
    if(high>.002) {
      c.save();c.globalAlpha=high;
      gradient(c,b,b.top,218,[[0,P.tone(pal.high)],[.72,P.tone(.78)],[1,P.tone(.89)]]);c.restore();
    }
    if(b.grain) {
      c.save();c.setTransform(1,0,0,1,0,0);
      c.fillStyle=b.grain;c.globalAlpha=.035;c.fillRect(0,0,c.canvas.width,c.canvas.height);
      c.restore();
    }
    const [sunX,sunY,radius]=sunAt(g,b);
    const hazeTop=sunY-7;
    M.sun.draw(c,sunX,sunY,radius);
    wisps(c,b,x*.044+t*1.15+81,87-.079*v,.72);
    if(high>.2 || g.stage.palette===1)wisps(c,b,x*.06+t*1.9-60,28-.042*v,1);
    c.save();
    const far=X=>X*960-x*.071;
    c.globalAlpha=.77;
    for(let tile=Math.floor((b.left+x*.071)/960);far(tile)<b.right;tile++)
      c.drawImage(horizonTile(),far(tile),ySky-31,960.47,128);
    c.restore();
    birds(c,b,t,x);
    gradient(c,b,Math.max(hazeTop,ySky-24),ySky+95,[[0,rgba(1,0)],[.63,rgba(1,.52)],[1,rgba(1,.93)]]);
    // These filled bands lie BEHIND the tower and apartment cutouts.
    const [towers,flats,shops]=cityDetail(v);
    const towersBase=308-v*.34;
    buildings(c,b,'skyline',658,towersBase,x*.178-57,towers,true);
    gradient(c,b,Math.max(hazeTop,towersBase-178),towersBase-4,[[0,rgba(1,0)],[1,rgba(1,.76)]]);
    strip(c,b,'clouds',751,257-v*.098,x*.238+t*2.03-99,.94*sea,true);
    const townBase=343-v*.557;
    buildings(c,b,'apartments',752,townBase,x*.403+17,flats);
    gradient(c,b,Math.max(hazeTop,113-v*.52),310-v*.56,[[0,rgba(1,0)],[1,rgba(1,.63-.31*low)]]);
    const roadY=379-v*.862, nearX=x*.588-14;
    road(c,b,roadY,nearX);
    buildings(c,b,'shops',735,roadY+4,nearX,shops);
    if(sea>.01)strip(c,b,'clouds',579,292-v*.022,x*.55-t*3.07+108,.76*sea,true);
    // Mist is a vertical color gradient, never a particle layer. At street
    // height it clears completely so the pavement and curbs stay visible.
    const strength=.69*(1-low);
    if(strength>.003)gradient(c,b,121,280,[[0,rgba(.88,0)],[.62,rgba(.92,strength*.48)],[1,rgba(.95,strength)]]);
    const rim=c.createRadialGradient(315,143,112,315,143,402);
    rim.addColorStop(0,P.alpha(0,0));rim.addColorStop(1,P.alpha(0,.101));
    c.fillStyle=rim;c.fillRect(b.left-1,b.top-1,b.right-b.left+2,b.bottom-b.top+2);
  }
  function artTile(name) {
    if(name==='distant')return horizonTile();
    const tile=document.createElement('canvas');
    tile.width=371*3;tile.height=36*3;
    const c=tile.getContext('2d');c.scale(3,3);M.ink.pen(c);
    wisps(c,{left:0,right:371},-13,21,1);
    return tile;
  }
  function nearSky(c,g,b,t){
    if(g.viewY<115)birds(c,b,t,g.camera);
    road(c,b,383-g.viewY*.862,g.camera*.588-14);
  }
  M.sky=sky;
  M.sky.cityDetail=cityDetail;
  M.sky.artTile=artTile;M.sky.palettes=palettes;M.sky.near=nearSky;M.sky.sunAt=sunAt;
  M.skyTone=g=>{
    const p=palettes[g.stage.palette],f=smooth((-g.viewY-25)/241);
    return mix(p.sky+.17*(1-p.sky),p.high+.16*(.78-p.high),f);
  };
})(window.Muchi);
