/* The five playable heights share one structural plane. Braces, cables,
   canopies and elevated walks stay attached to their supports on camera moves.
   All coordinates here are world units, including the droop between poles. */
(function(M){
  'use strict';
  const P=M.palette,{line,ellipse,shape}=M.ink;
  const K=P.ink,F=P.paper,G=P.mid,R=P.red,S=P.tone(.235),I=P.tone(.116),L=P.tone(.68);
  const {abs,min,max,ceil,round,sin}=Math;
  const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function sag(c,x1,y1,x2,y2,d,color,width){
    c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)*.5,(y1+y2)*.5+d*2,x2,y2);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function rivet(c,x,y){
    ellipse(c,x,y,1.03,1.03,K);ellipse(c,x-.1,y-.27,.62,.55,G);
  }
  function beam(c,x,y,w,h=8){
    rect(c,x,y,w,h,K);
    rect(c,x+.62,y+.78,w-1.24,.74,L);
    rect(c,x+1.56,y+2.63,w-3.12,h-4,I);
    rect(c,x+1.6,y+h-1.82,w-3.2,.585,S);
    for(const u of [x+3.84,x+w-3.84])rivet(c,u,y+h*.52);
  }
  function guard(c,x,w,h=12){
    if(w<10)return;
    const n=ceil(w/23);
    line(c,x,-h,x+w,-h,I,1.38);line(c,x,-h*.41,x+w,-h*.41,S,.83);
    for(let i=0;i<=n;i++)line(c,x+i*w/n,-h,x+i*w/n,0,I,1.04);
  }
  function stencil(c,x,y,word,size,fill=K){
    c.font='600 '+size+'px Space,sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=fill;c.fillText(word,x,y);
  }
  function luminous(c,x,y,w){
    rect(c,x-1,y-1,w+2,4,K);rect(c,x,y,w,1.7,F);
    const fade=c.createLinearGradient(0,y,0,y+18);
    fade.addColorStop(0,P.alpha(1,.61));fade.addColorStop(1,P.alpha(1,0));
    c.beginPath();c.moveTo(x,y+1.72);c.lineTo(x+w,y+1.72);c.lineTo(x+w+7,y+18);c.lineTo(x-7,y+18);
    c.fillStyle=fade;c.fill();
  }
  const mast=r=>round(r.x+(r.right-r.x)*(.35+(r.detail%31)*.01));
  // Look up the actual roadway at a column, once per generated bay. A
  // footing over open water continues down into the channel shadow.
  const roadBeds=new WeakMap();
  function streetFloor(g,r,x,margin=7){
    let bases=roadBeds.get(r);
    if(!bases)roadBeds.set(r,bases=new Map());
    if(bases.has(x))return bases.get(x);
    let y=M.DEATH+24;
    for(const road of g.map.roofs){
      if(road.x>x)break;
      if(road.tier===4&&!road.step&&road.x+margin<=x&&x<=road.right-margin){y=road.y;break;}
    }
    bases.set(x,y);
    return y;
  }
  function pole(c,r,x,low,g){
    c.save();c.translate(x,r.y);
    const base=streetFloor(g,r,x),h=min(low+13,base)-r.y,top=-16;
    if(h<=top){c.restore();return;}
    // The concrete post tapers above a galvanized collar. Its value falls
    // toward the ground so the street obstacles always read in front of it.
    const steel=c.createLinearGradient(0,0,0,393);
    steel.addColorStop(0,I);steel.addColorStop(.41,S);steel.addColorStop(.86,P.tone(.39));steel.addColorStop(1,P.tone(.5));
    c.beginPath();c.moveTo(-2.7,top);c.lineTo(2.7,top);c.lineTo(2.7+h*.007,h);c.lineTo(-2.7-h*.007,h);c.fillStyle=steel;c.fill();
    line(c,-1.82,top+1,-1.82-h*.007,h,P.tone(.63),.82);
    rect(c,-3.15,top-1,6.3,2,K);
    for(let d=15;d<h;d+=46){
      const radius=3.5+d*.007;
      rect(c,-radius,d,radius*2,2,P.tone(.226));
      rect(c,-radius+.12,d,radius*2-.24,.59,G);
      if(d<247)line(c,-radius-2,d+8,radius+2,d+8,P.tone(.236),1.32);
    }
    for(const [y,span] of [[-9,21],[18,15]]){
      line(c,-span,y,span,y,I,2.23);
      for(const s of [-1,1]){
        line(c,s*(span-2.9),y-5.31,s*(span-2.9),y,K,1.78);
        for(const k of [2,4,5.2])line(c,s*(span-2.9)-1.46,y-k,s*(span-2.9)+1.46,y-k,L,.82);
      }
    }
    // Single cylindrical transformer, an insulated jumper and a service loop.
    if((r.detail&3)!==2){
      rect(c,4,26,14,21,S);rect(c,5,26,2.6,19,L);
      for(const y of [25.8,46.54])ellipse(c,11,y,7.62,1.79,I);
      line(c,8,17,8,25,K,1.07);line(c,13.9,16,13.9,25,K,1.07);
      line(c,-3,49,19,49,I,2.26);
      sag(c,8,47,-9,34,21,I,1.04);
      ellipse(c,-7.9,39,3.34,8.6,null,I,1.03,.23);
    }
    if(h>89){
      rect(c,-3.3,66,6.6,15,S);
      for(let y=66;y<81;y+=4.5)line(c,-2.4,y+3,2.1,y,L,1.44);
    }
    if(low>=base-10){
      rect(c,-7.25,h-9,14.5,9,S);rect(c,-8,h-3,16,3,I);
      rect(c,-7.25,h-9,14.5,.93,L);
    }
    c.restore();
  }
  const fixtures=new WeakMap();
  function fastening(r,g){
    let item=fixtures.get(r);
    if(item)return item;
    // Match the little staging decks to the nearest load-bearing structure
    // underneath, instead of terminating a decorative leg in empty air.
    const width=r.right-r.x;
    let x=r.x+width*.5,foundation=M.DEATH+24;
    const target=r.x+width*(r.detail%2?.74:.28);
    let best=Infinity;
    for(const lower of g.map.roofs){
      if(lower.x>r.right)break;
      if(lower===r||lower.step||lower.y<r.y+21||lower.right<r.x+29)continue;
      const a=max(lower.x+8,r.x+21),b=min(lower.right-8,r.right-21);
      if(b<a)continue;
      const pickup=M.clamp(target,a,b),score=(lower.y-r.y)*1.27+abs(pickup-target);
      if(score<best){best=score;x=pickup;foundation=lower.y;}
    }
    item={x:x-r.x,h:foundation-r.y};
    fixtures.set(r,item);return item;
  }
  function supports(c,g,b){
    const {roofs}=g.map,start=g.camera+b.left,stop=g.camera+b.right,low=b.bottom+g.viewY;
    if(low<-94)return;
    const density=max(2,ceil(c.getTransform?.().a||3));
    if(density!==resolution){
      resolution=density;
      clearBands();
    }
    c.save();c.translate(-g.camera,0);
    for(const r of roofs){
      if(r.x>stop+62)break;
      if(r.tier!==0||r.step||r.right<start-491)continue;
      const x=mast(r),next=g.map.get(r.next);
      if(next){
        const x2=mast(next),slack=min(32,(x2-x)*.089);
        if(x2>=start-23&&x<=stop+23){
          for(const [dx,dy,d,thick] of [[-18,-14,1,.98],[18,-14,.89,.76],[-12,13,1.2,1.06],[12,13,1.08,.77]])
            sag(c,x+dx,r.y+dy,x2+dx,next.y+dy,slack*d,S,thick);
        }
      }
      if(x>=start-23&&x<=stop+24)pole(c,r,x,low,g);
    }
    c.restore();
  }
  function channel(c,g,b){
    const low=b.bottom+g.viewY;
    // The undersides of bridges open into a shadowed gap below the road.
    if(low>437){
      const top=437,shadow=c.createLinearGradient(0,top,0,top+129);
      shadow.addColorStop(0,P.alpha(.14,0));shadow.addColorStop(.39,P.alpha(.14,.79));
      shadow.addColorStop(.93,K);rect(c,b.left-8,top,b.right-b.left+16,low-top+8,shadow);
      for(let j=0;j<3;j++){
        const y=493+j*17;
        if(y>low+4)break;
        rect(c,b.left-6,y,b.right-b.left+12,1.25,P.alpha(.36,.32));
        for(let x=b.left-82-(g.camera*.64%96);x<b.right+15;x+=96)
          rect(c,x+13*j,y+2,25-j*4,.88,P.alpha(.75,.41-.09*j));
      }
    }
  }
  function arms(c,w,m){
    // A short maintenance platform on the two outriggers of a utility pole.
    for(const side of [-1,1]){
      const end=side<0?5.5:w-5.5;
      line(c,m,29,end,5,K,3.17);line(c,m,28,end,4.5,S,1.23);
      line(c,m,16,m+(end-m)*.58,6,I,1.74);
      rect(c,end-2,2,4,7,I);
    }
    rect(c,m-5,27,10,4,I);rivet(c,m,29);
    beam(c,0,0,w,7.6);
    for(let j=9;j<w-8;j+=12)rect(c,j,3.2,6.61,1.34,S);
    for(const x of [0,w-8])rect(c,x,1.2,8,2.89,G);
  }
  function gantry(c,r,w,g){
    // A shallow triangular lattice with end plates and diagonal tension rods.
    const fixture=fastening(r,g);
    const x0=fixture.x;
    const parent=g.map.roofs.find(m=>m.tier===0&&!m.step&&mast(m)>r.x+18&&mast(m)<r.right-18);
    if(!parent){
      const h=fixture.h-14;
      rect(c,x0-2.5,14,5,h,S);rect(c,x0-1.9,14,.91,h,G);
      for(const s of [-1,1])line(c,x0,36,x0+s*19,16,I,2.26);
      for(let y=38;y<fixture.h-4;y+=33)rect(c,x0-3.65,y,7.3,2,I);
      rect(c,x0-5,fixture.h-5,10,5,I);
    }else{
      const join=mast(parent)-r.x;
      line(c,join,-9,join-22,1,I,1.84);line(c,join,-9,join+22,1,I,1.84);
    }
    const wide=r.style%2===0;
    if(wide)guard(c,8,w-16,12.74);
    beam(c,0,0,w,5.94);
    const cells=ceil(w/19),cell=(w-8)/cells;
    for(let i=0;i<cells;i++){
      const x=4+i*cell;
      line(c,x,5,x+cell*.5,15,I,2.22);line(c,x+cell*.5,15,x+cell,5,I,2.22);
    }
    rect(c,2,14,w-4,3.63,K);rect(c,3,14,w-6,.98,S);
    const x1=13+w*.076,x2=w-x1;
    for(const x of [x1,x2]){
      rect(c,x-2,4,4,15,K);rivet(c,x,15.7);
      line(c,x,17,x,22,I,2);ellipse(c,x,22,1.82,1.08,S);
    }
    // Drain loops are intentionally short. The following platform remains a visible gap.
    sag(c,x1,20,x2,20,6+(r.detail%9),S,1.27);
    if(!wide)sag(c,x1+3,17,x2-3,17,9,S,.81);
    const centre=(x1+x2)*.5;
    if(r.style%3===1)luminous(c,centre-12,17,24);
    for(let i=0;i<3;i++){
      line(c,3+i*4,4,5+i*4,1,F,1.09);line(c,w-6-i*4,4,w-4-i*4,1,F,1.09);
    }
  }
  function riser(c,r,w,t,g){
    const {x:post,h}=fastening(r,g);
    rect(c,post-1.74,4,3.5,h-4,S);
    rect(c,post-4,h-3.33,8,3.33,I);
    for(const dx of [-1,1])line(c,post,32,post+dx*min(43,w*.24),6,I,2.12);
    for(let i=34;i<h-2;i+=7)line(c,post-4,i,post+4,i,I,1.54);
    beam(c,0,0,w,6.97);
    for(let i=w-27;i<w-4;i+=5)line(c,i,5,i+2.4,2,F,1.13);
    c.save();c.translate(16,5);c.rotate(sin(t*2.31+r.detail)*.08);
    shape(c,'M-8.4 0H8.4V21L0 18L-8.4 21Z',R,K,.75);
    shape(c,'M-4 9L0 5L4 9M-4 14L0 10L4 14',null,F,1.51);
    c.restore();M.glow(c,16,12,24,R,.38);
  }
  function pier(c,x,base,h,weight=1){
    c.save();c.translate(x,base);c.scale(weight,1);
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,I);shade.addColorStop(.38,S);shade.addColorStop(1,P.tone(.398));
    rect(c,-5,0,10,h,shade);
    rect(c,-3.71,1,1.43,h-1,P.tone(.613));
    rect(c,3,0,1,h,P.tone(.185));
    for(const s of [-1,1]){
      line(c,4*s,28,27*s,0,I,4.67);
      line(c,4*s,27,26*s,0,S,1.43);
    }
    rect(c,-8,0,16,5,K);rect(c,-8,23,16,5,I);
    for(const u of [-5.3,5.3])rivet(c,u,25.4);
    if(h>56){
      rect(c,-7,h-16,14,16,S);rect(c,-11,h-4,22,4,P.tone(.22));
      line(c,-7,h-16,6,h-16,L,1);
    }
    c.restore();
  }
  // Repeated architectural details are rasterised once at or above the
  // foreground's display density. Moving lights, wires and flags stay live.
  const bands=new Map();
  let resolution=1,pixels=0;
  const clearBands=()=>{bands.clear();pixels=0;};
  document.fonts?.addEventListener('loadingdone',clearBands);
  function band(c,id,x,y,w,h,paint,a=0,b=0){
    const key=id+'/'+w+'/'+a+'/'+b;
    let tile=bands.get(key);
    if(!tile){
      tile=document.createElement('canvas');
      tile.width=ceil(w*resolution);tile.height=h*resolution;
      const ctx=tile.getContext('2d');
      ctx.setTransform(resolution,0,0,resolution,0,-y*resolution);
      M.ink.pen(ctx);
      paint(ctx,w,a,b);
      // Keep the cache bounded when new districts load in Endless.
      pixels+=tile.width*tile.height;
      while(pixels>3450000&&bands.size){
        const [old,first]=bands.entries().next().value;
        pixels-=first.width*first.height;bands.delete(old);
      }
      bands.set(key,tile);
    }
    c.drawImage(tile,x,y,tile.width/resolution,h);
  }
  function stationBay(c,w,k,style){
    const x=0,span=w-1,mid=span*.5;
    const base=82;
    rect(c,x,17,span+.5,base-17,I);
    rect(c,x+1,22,span-2,56,S);
    const panes=6,s=(span-8)/panes;
    const glass=c.createLinearGradient(0,25,0,75);
    glass.addColorStop(0,P.tone(.128));glass.addColorStop(.62,P.tone(.365));glass.addColorStop(1,P.tone(.19));
    for(let i=0;i<panes;i++){
      const u=x+4+i*s;
      rect(c,u,26,s-2,45,glass);
      rect(c,u,34,s-2,1.59,I);
      rect(c,u+1,26,.73,44,P.tone(.51));
      if((k+i)%4===0){
        const beam=c.createLinearGradient(0,28,0,68);
        beam.addColorStop(0,P.tone(.57));beam.addColorStop(1,P.tone(.227));
        rect(c,u+1,36,s-4,34,beam);
        line(c,u+2,54,u+s-4,39,L,1.01);
      }
      rect(c,u,69,s-2,3,I);
    }
    rect(c,x,47,span+1,1.62,K);
    rect(c,x+3,73,span-6,1,G);
    rect(c,x,79,span+.18,4,K);
    if(style===1||style===2){
      // The hiragana station plaque is a piece of the architecture.
      const x0=x+span*.23;
      rect(c,x0,34,span*.54,26,K);rect(c,x0+2,36,span*.54-4,22,F);
      c.font='500 12px Zen,sans-serif';c.fillStyle=K;c.textAlign='center';c.textBaseline='middle';
      c.fillText('む ち ね こ',mid,46.77);
      rect(c,x0+2,56.43,span*.54-4,1.75,R);
    }
    rect(c,x,19,5.5,62,K);rect(c,x+1,20,1,59,S);
    const cast=c.createLinearGradient(0,17,0,40);
    cast.addColorStop(0,P.alpha(0,.91));cast.addColorStop(1,P.alpha(0,0));
    rect(c,x,17,span,25,cast);
  }
  function eaves(c,w,theme){
    const x=1,span=w-2;
    const sections=ceil(span/12),tile=span/sections;
    if(theme===0){
      // Ceramic eaves with circular ridge ends.
      for(let q=0;q<sections;q++){
        const u=x+q*tile;
        rect(c,u,4,tile+.2,7,I);ellipse(c,u+tile*.5,12,tile*.5,3.31,K);
        line(c,u+.99,5,u+.26,11,G,.88);
        ellipse(c,u+tile*.5,11,1.91,1.19,S);
      }
    }else if(theme===1){
      for(let q=0;q<sections;q++){
        const color=q%2?S:L,u=x+q*tile;
        rect(c,u,4,tile+.17,8,color);
        ellipse(c,u+tile*.5,11,tile*.5,3.46,color,K,.61);
      }
    }else{
      rect(c,x,4,span,7,I);rect(c,x,9,span,1,G);
      for(let q=0;q<sections;q++)rect(c,x+q*tile+2,5,tile-3,1.12,S);
      luminous(c,x+span*.53,11,span*.34);
    }
  }
  function bridgeArch(c){
    c.translate(43,0);
    shape(c,'M-31 75V36Q-31 7 0 7Q31 7 31 36V75Z',K,S,1.52);
    for(let u=-23;u<=23;u+=5)rect(c,u,13+u*u*.017,1.24,49,P.tone(.108));
    rect(c,-29,39,58,1.84,I);rect(c,-40,6,4,11,S);
  }
  function station(c,r,w,start,stop,g){
    const long=r.i===0,covered=r.style%3===1||long;
    const sections=ceil(w/(long?174:156)),span=w/sections;
    const left=max(0,Math.floor((start-40)/span)),right=min(sections,ceil((stop+40)/span));
    const spacing=long?21:16;
    for(let k=left;k<right;k++){
      const x=k*span,mid=x+span*.5,style=(k+r.detail)%4;
      if(covered||k%2===0)guard(c,x+4,span-8,spacing*.71);
      // Independent elevated station, including the broad starting concourse.
      // Columns run down to street level behind the lower shopping galleries.
      const col=x+span*(style%2?.68:.33);
      if(long||k%2===0){
        const base=streetFloor(g,r,r.x+col,long?16:12);
        pier(c,col,17,base-r.y-17,long?1.46:1.1);
      }
      if(long){
        band(c,'station',x,17,span+1,67,stationBay,k%4,style);
      }else{
        const len=span*.39;
        const pos=col>mid?x+span*.09:x+span*.51;
        if(style===0||style===2&&k===0){
          rect(c,pos+3,12,1.25,11,S);rect(c,pos+len-4.25,12,1.25,11,S);
          rect(c,pos,22,len,14,K);
          rect(c,pos+1,23,len-2,12,F);
          rect(c,pos+2,24,11,10,K);stencil(c,pos+7.5,29,String((r.detail+k)%9+1),8,F);
          const cx=pos+len*.595;
          stencil(c,cx,29,style?'EAST':'WEST',min(7.3,len*.116));
          line(c,pos+len-10,29,pos+len-4,29,K,1);
          line(c,pos+len-6.5,26.5,pos+len-4,29,K,1);line(c,pos+len-6.5,31.5,pos+len-4,29,K,1);
        }else luminous(c,pos+4,17,len-8);
      }
      if(r.style===3||r.style===5){
        for(let j=0;j<3;j++)sag(c,x+4,15,x+span-4,15,5+j*2,S,.77);
      }
    }
    rect(c,0,0,w,16,K);rect(c,1,3,w-2,9,I);rect(c,.7,.7,w-1.4,1.22,F);
    rect(c,.5,11.63,w-1,1.51,r.style===4?R:S);
    rect(c,.5,16,w-1,1.31,G);
    for(let k=left;k<right;k++){
      const x=k*span;
      rect(c,x+1,1.6,4,13,K);rivet(c,x+3,8);
      if(long)luminous(c,x+span*.19,17,span*.39);
      const accent=x+span*.76;
      for(let i=0;i<3;i++)rect(c,accent+i*6,5,4,2.04,G);
    }
    for(const x of [1,w-8]){
      rect(c,x,2,7,12,S);rect(c,x,12,7,3,K);rivet(c,x+3.5,8);
    }
  }
  function paperLamp(c,x,y,t){
    c.save();c.translate(x,y);c.rotate(.09*sin(t*1.77+x));
    M.glow(c,0,13,26,R,.51);
    line(c,0,0,0,6,K,1.09);
    ellipse(c,0,13,6.27,8.47,R,K,1.08);
    for(let i=-1;i<2;i++)line(c,-5.46,13+i*3.3,5.46,13+i*3.3,P.alpha(0,.48),.78);
    rect(c,-3,3,6,3,I);rect(c,-3,20,6,3,I);
    ellipse(c,0,13,3.12,5.59,F);
    shape(c,'M-2.14 11L-.72 11.9H.65L2.02 11Q3.06 16 0 15.74Q-2.93 15.93 -2.14 11Z',K);
    c.restore();
  }
  function market(c,r,w,start,stop,g,t){
    const n=ceil(w/149),span=w/n;
    const startBay=max(0,Math.floor((start-27)/span)),endBay=min(n,ceil((stop+27)/span));
    for(let i=startBay;i<endBay;i++){
      const x=i*span,theme=(r.style+i)%3,post=x+span*.21;
      if(i%2===0)pier(c,post,10,streetFloor(g,r,r.x+post)-r.y-10,.57);
      band(c,'tiles',x-1,3,span+2,theme===2?27:14,eaves,theme);
      if((r.detail+i)%4===1)paperLamp(c,x+span*.77,12,t);
      else if(theme===0){
        for(let j=0;j<4;j++){
          const u=x+span*.54+j*10;
          rect(c,u,11,9,13,I);
          rect(c,u,22,9,1.1,G);
          ellipse(c,u+4.5,17.5,1.69,1.69,F);
        }
      }
    }
    beam(c,0,0,w,5);
  }
  function quay(c,w,start,stop,depth){
    // Raised edge of the road and a masonry retaining wall over a culvert.
    const h=max(48,depth+12);
    rect(c,0,0,w,h,I);
    rect(c,0,0,w,10,K);rect(c,1,2,w-2,1.37,L);
    rect(c,0,10,w,5,S);rect(c,0,15,w,3,K);rect(c,0,18,w,1,G);
    const n=ceil(w/96),span=w/n;
    for(let i=0;i<n;i++){
      const x=span*i;
      if(x+span<start||x>stop)continue;
      rect(c,x+11,6,31,1.65,L);rect(c,x+60,6,12,1.65,L);
      rect(c,x+3,11,1,3,I);
      rect(c,x,20,span-1.3,h-20,P.tone(.155));
      c.save();c.translate(x+span*.5,19);c.scale(span/89,1);
      band(c,'arch',-43,4,86,74,bridgeArch);
      c.restore();
    }
    const grad=c.createLinearGradient(0,19,0,86);
    grad.addColorStop(0,P.alpha(0,0));grad.addColorStop(1,K);rect(c,0,19,w,h-19,grad);
    for(const x of [2,w-13])for(let i=0;i<3;i++)line(c,x+i*3,13,x+i*3+2.5,10,L,1.08);
  }
  function draw(c,r,g,b,t){
    const w=r.right-r.x,start=b.left+g.camera-r.x,stop=b.right+g.camera-r.x;
    const depth=max(42,b.bottom+g.viewY-r.y);
    if(r.step)riser(c,r,w,t,g);
    else if(r.tier===0)arms(c,w,mast(r)-r.x);
    else if(r.tier===1)gantry(c,r,w,g);
    else if(r.tier===2)station(c,r,w,start,stop,g);
    else if(r.tier===3)market(c,r,w,start,stop,g,t);
    else quay(c,w,start,stop,depth);
  }
  M.lines={supports,draw,channel};
})(window.Muchi);
