/* The skyline and shopping street sit behind a nearer, high-contrast path. */
(function(M) {
  'use strict';
  const P=M.palette;
  const {line,ellipse,shape}=M.ink;
  const coal=P.tone(.038),iron=P.tone(.16),black=P.ink;
  function rect(c, x, y, w, h, color) {
    c.fillStyle = color; c.fillRect(x,y,w,h);
  }
  function grid(c, x, y, nx, ny, dx, dy, w, h, color) {
    c.fillStyle = color;
    for (let a = 0; a < nx; a++)
      for (let b = 0; b < ny; b++) c.fillRect(x + a * dx, y + b * dy, w, h);
  }
  function tower(c, x, y, scale, shade, light) {
    c.save(); c.translate(x,y); c.scale(scale,scale);
    rect(c,2.7,19,2,26,shade); rect(c,26.5,19,2.2,26,shade);
    rect(c,17.78,21,1.72,24,shade);
    rect(c,4.5,31.04,22,2,shade);
    rect(c,4.5,34,21.7,1,light);
    shape(c,'M1 18 Q1 .2 15.7 .15 Q30.1 .13 30 18Z',shade);
    shape(c,'M3 14 Q5.38 2.39 15.47 2.67 Q7.17 4.1 6.27 14Z',light);
    shape(c,'M20 1 Q27.59 5.24 26.19 17.87 L30 18 Q29.96 4.53 20 1Z',P.alpha(0,.11));
    rect(c,-1,17,33,4,shade); rect(c,-1,16.72,33,1.05,light);
    rect(c,0,20.8,31,.92,light); rect(c,0,19.98,31,.76,P.alpha(0,.11));
    c.restore();
  }
  function aerial(c, x, y, size, color) {
    c.save(); c.translate(x,y); c.scale(size,size);
    line(c,0,0,0,-34,color,1.1); line(c,-12,-28,13,-32,color,.95);
    for (let i = -9; i <= 9; i += 4.5) line(c,i-1,-34-.16*i,i+1,-26-.16*i,color,.69);
    line(c,0,-12,-6,0,color,.73);
    c.restore();
  }
  function sign(c, x, y, text, hue = P.tone(.69), ink = P.ink, size = 1) {
    c.save(); c.translate(x, y); c.scale(size, size);
    const h = text.length * 17 + 9;
    rect(c,1.7,1.8,21.7,h,P.alpha(0,.11));
    rect(c,0,0,21.3,h,ink);
    rect(c,1.32,1.32,18.66,h-2.64,hue);
    rect(c,1.35,1.34,18.47,.97,P.alpha(1,.21));
    c.font = '500 13.7px Zen, "Yu Gothic", sans-serif';
    c.fillStyle = c.strokeStyle = ink;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = .75;
    Array.from(text).forEach((ch, i) => {
      c.fillText(ch, 10.5, 12.75 + 17 * i);
      c.strokeText(ch, 10.5, 12.75 + 17 * i);
    });
    c.restore();
  }

  function rail(c, x, y, length) {
    if (length < 4) return;
    const n = Math.max(1,Math.round(length/15.1));
    rect(c,x,y-10.65,length,1.61,coal);
    for (let i = 0; i <= n; i++) rect(c,x+length*i/n-.44,y-9.7,1.13,10.3,coal);
  }
  function vent(c, x, y, w, h) {
    rect(c,x,y,w,h,iron);
    grid(c,x+.63,y+.78,1,Math.floor(h/6.93),1,6.93,w-1.26,5.94,black);
  }
  function wash(c,x,y,w,h,stops,horizontal=false) {
    if(w<=0||h<=0)return;
    const grad=c.createLinearGradient(x,y,horizontal?x+w:x,horizontal?y:y+h);
    for(const [n,t,a] of stops)grad.addColorStop(n,P.alpha(t,a));
    rect(c,x,y,w,h,grad);
  }
  function cast(c,x,y,w,h,offset,color) {
    c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w+offset,y+h);
    c.lineTo(x+offset,y+h);c.closePath();c.fillStyle=color;c.fill();
  }
  function facade(c,r,w,h) {
    const inset=r.style===1?21:0, start=r.style===1?24:r.i===0?16:11;
    if(h<=start)return;
    const span=w-inset, side=Math.min(30,span*.11);
    c.save();
    c.beginPath();c.rect(inset,start,span,h-start+2);c.clip();
    // Recessed wall directly under the parapet. The edge of the cast
    // shadow stays firm near the overhang and softens further down the wall.
    wash(c,inset,start,span,33,[[0,0,.77],[.22,0,.44],[.57,0,.16],[1,0,0]]);
    cast(c,inset,start,span,9,-6,P.alpha(0,.34));
    const fromLeft=(r.detail&2)!==0;
    if(fromLeft){c.translate(w+inset,0);c.scale(-1,1);}
    wash(c,inset,start,span,Math.max(240,h),[[0,.89,.066],[.51,.75,.025],[1,0,.19]],true);
    const val=r.detail%9;
    const shoulder=w-.12*span;
    c.beginPath();c.moveTo(inset,start);
    c.lineTo(shoulder,start);c.lineTo(shoulder-86-val*7,start+117);
    c.lineTo(inset,start+207);c.closePath();c.fillStyle=P.alpha(0,.25);c.fill();
    // Narrow return wall and a line of light on the corner.
    rect(c,w-side,start,side,h,P.alpha(0,.41));
    rect(c,w-side-.7,start+5,.75,h,P.alpha(.88,.16));
    rect(c,inset,start,.8,h,P.alpha(.94,.35));
    if(r.i>1 && r.style!==1) {
      for(let row=53;row<=h;row+=44)for(let x=inset+12;x<=w-42;x+=42) {
        cast(c,x,row+2,32,8,-4,P.alpha(0,.37));
        rect(c,x,row,32,.95,P.alpha(.85,.31));
      }
    }
    if(r.style===0||r.style===4) {
      cast(c,Math.round(w*.17),31,62,13,-9,P.alpha(0,.39));
    }
    c.restore();
    wash(c,0,0,w,4,[[0,.85,.18],[.3,.97,.02],[.76,.72,.085],[1,.94,.31]],true);
    rect(c,.8,0,w-1.6,.63,P.alpha(.99,.32));
    rect(c,1,3,w-2,1,P.ink);
    wash(c,0,4,w,Math.max(2,start-4),[[0,0,.81],[.45,0,.24],[1,.36,.11]]);
  }

  function roof(c, r, camera, bottom) {
    const x = r.x - camera, w = r.right - r.x;
    const y = r.y;
    c.save(); c.translate(x,y);
    const h = bottom - y + 4;
    if (r.i === 0) {
      rect(c,0,0,w,h,coal);
      if(w>920){
        // One rooftop with a repeating gallery below the long, level runway.
        for(let i=0;i<w-282;i+=138){
          const px=x+i;
          if(px<-750||px>1600)continue;
          const size=Math.min(120,w-i-241);
          rail(c,i+4,0,size+6);
          rect(c,i+8,17,size,3,P.tone(.126));
          rect(c,i+9,24,size,1,P.tone(.28));
          grid(c,i+14,31,4,1,26,12,23,37,P.tone(.16));
          rect(c,i+11,46,size,1,P.ink);
          rect(c,i+4,16,3,h,P.tone(.18));
          if(i%414===0){vent(c,i+22,20,56,42);aerial(c,i+109,0,.71,P.tone(.20));}
        }
      }
      rect(c,w-183,-45,5,46,coal);
      rect(c,w-93,-27,13,28,black);
      rect(c,w-62,-20,25,21,coal);
      rect(c,w-62,-10.4,25,1,P.tone(.24));
      rail(c,w-181,0,165);
      rect(c,0,0,w,16,coal);
      rect(c,w-230,48,39,h,P.mid);
      rect(c,w-228,33,30,3,P.tone(.24));
      rect(c,w-183.8,15.8,129.3,h,P.mid);
      rect(c,w-183.8,32.9,34,125,black);
      rect(c,w-150,34,2.55,126,iron);
      vent(c,w-144,20.7,15.64,118);
      rect(c,w-111,34.2,36.6,h,P.tone(.24));
      grid(c,w-110.45,34.6,3,18,12.29,9.91,11.56,9.38,black);
      rect(c,w-55,16,1.4,h,P.tone(.24));
      rect(c,w-41,17,3,h,P.tone(.065)); rect(c,w-20,17,2.65,h,P.tone(.065));
      grid(c,w-41,29,1,8,1,31,24,2.8,P.tone(.065));
      rect(c,w-229,-45,48,61,coal);
      grid(c,w-228,-27,3,5,10,9,9,8,P.tone(.13));
      grid(c,w-228,-26.4,3,5,10,9,8.34,7.33,P.ink);
    } else if (r.style === 1) {
      rail(c,46,0,Math.min(95,w-66)); rail(c,181,0,w-191);
      rect(c,0,0,w,24,coal);
      rect(c,21,24,w-21,h,black);
      shape(c,'M0 23 L22 23 L22 33Z',coal);
      rect(c,63,18,w-63,2,P.tone(.13));
      rect(c,64,20,w-64,11,P.tone(.065));
      rect(c,63,29,12,h,P.tone(.13));
      grid(c,96,22,Math.max(0,Math.floor((w-96)/43)),1,43,1,1.4,h,P.tone(.065));
      grid(c,77,29,1,Math.ceil(h/38),0,38,w-77,2,P.tone(.065));
      rect(c,w-34,-33,16,33,coal);
      rect(c,w-30,-31,3,31,iron);
    } else {
      const style = r.style;
      const pale = style === 2 || style === 5;
      const fence = style === 3 || style === 5;
      if (fence) rail(c,10,0,w-19);
      if (style === 0) {
        rect(c,w*.63,-19,21,20,iron);
        rect(c,w*.63-2,-20,25,4,coal);
        rail(c,14,0,w*.54);
      }
      rect(c,0,0,w,h,coal);
      rect(c,0,0,w,3.24,black);
      rect(c,5,12,w-10,h,pale?P.mid:P.tone(.065));
      rect(c,5,11,w-10,3,pale?P.tone(.24):black);
      const n = Math.floor((w-26)/42);
      for (let i=0;i<n;i++) {
        const left=14+i*42;
        rect(c,left,22,28,h,pale?P.tone(.24):P.tone(.13));
        if (style === 2) {
          grid(c,left+1,23,2,Math.ceil(h/44),13.6,44,12.4,30,P.ink);
          grid(c,left-2,53,1,Math.ceil(h/44),1,44,32,3,P.ink);
        } else {
          grid(c,left+.87,23,3,Math.ceil(h/11),9.2,11,8,10,black);
          grid(c,left-2,53,1,Math.ceil(h/44),1,44,32,8,coal);
        }
      }
      if (style === 3 || style === 4) {
        for (let i=0;i<2;i++) rect(c,w-19+i*4,0,2,h,P.tone(.13));
        grid(c,w-24,12,1,Math.ceil(h/39),0,39,17,3,black);
      } else vent(c,w-22,23,11,118);
    }
    // A consistent solid lip marks the walkable edge, whatever the facade.
    rect(c,0,0,w,3.35,black);rect(c,.5,3.42,w-1,.67,P.alpha(1,.21));
    if(r.i>1 && !r.finish) {
      // Position of a few warm windows is stable across frames.
      const rnd=M.random(r.detail);
      if (r.style!==1 && r.style!==2) {
        const n=Math.floor((w-26)/42);
        for(let j=0;j<n;j++) if(rnd()<.29) {
          const col=Math.floor(rnd()*3);
          rect(c,14.89+j*42+col*9.2,23+Math.floor(rnd()*2)*11,8,10,P.mid);
        }
      }
      if (r.style===0 || r.style===4) {
        // Folded paper awning.
        const left=Math.round(w*.17);
        rect(c,left,20,62,3,black);
        for(let col=0;col<6;col++) {
          const color=col%2?P.mid:P.tone(.24);
          rect(c,left+col*10.33,22,10.33,8,color);
          ellipse(c,left+5.165+col*10.33,30,5.16,2.5,color);
        }
      }
      if (r.style===5) {
        rect(c,17,9,w-34,2.5,P.tone(.24));
        grid(c,18,12,Math.floor((w-36)/8),1,8,0,2.7,5,P.ink);
      }
      if (r.style===3&&r.detail%3===0) sign(c,21,12,'猫茶屋',P.tone(.24),P.paper,.86);
    }
    facade(c,r,w,h);
    c.restore();
  }


  function canopy(c,r,camera,base) {
    const x=r.x-camera,w=r.right-r.x;
    c.save();c.translate(x,r.y);
    // Set the supports back behind the player. A thin hard edge on top
    // distinguishes the walkable surface from wires and distant buildings.
    const drop=base-r.y;
    const post=r.style===2?P.tone(.18):P.tone(.065);
    for(const q of [16,w-16]) {
      const sign=q<w*.5?1:-1;
      c.save();c.globalAlpha=.84;
      rect(c,q-2,7,4,drop-7,post);
      wash(c,q+.5,8,1.25,drop-8,[[0,.16,1],[.38,.74,1],[.82,.45,1],[1,.1,1]]);
      rect(c,q-3.4,drop-8,6.8,8,P.tone(.16));rect(c,q-4.4,drop-2,8.8,2,P.ink);
      wash(c,q-2,9,4,31,[[0,0,.97],[1,0,0]]);
      line(c,q,31,q+sign*23,8,post,2.8);
      line(c,q,28,q-sign*12,8,post,1.65);
      for(let d=28;d<drop-2;d+=29)rect(c,q-2.7,d,5.4,2,post);
      c.restore();
    }
    rect(c,3,7,w-6,5,coal);
    rect(c,0,0,w,7,black);
    rect(c,1,2.5,w-2,1,P.mid);
    if(r.style===0 || r.style===2) {
      const n=Math.ceil(w/11),step=(w-2)/n;
      for(let i=0;i<n;i++){
        const left=1+i*step;
        const col=r.style===2?(i%2?P.tone(.24):P.mid):(i%2?P.tone(.13):P.tone(.24));
        rect(c,left,5,step+.2,6.25,col);
        ellipse(c,left+step*.5,11.3,step*.5,2.41,col);
      }
      rect(c,.7,4.3,w-1.4,.8,P.alpha(1,.21));
    } else if(r.style===1) {
      rect(c,1,4,w-2,5,P.tone(.13));
      for(let t=4;t<w-3;t+=6) {
        rect(c,t-2,4,1.8,6.6,black);
        ellipse(c,t-1,10.3,1.6,1.6,coal);
      }
    } else {
      rect(c,2,4,w-4,5,P.tone(.24));
      rect(c,2,5,w-4,1,P.tone(.38));
      for(let t=6;t<w-3;t+=16)rect(c,t,4,2.7,6,black);
    }
    wash(c,2,4,w-4,8,[[0,0,.63],[.49,0,.14],[1,.95,.06]]);
    rect(c,1,0,w-2,.78,P.alpha(1,.43));
    if(r.ramp) {
      M.glow(c,16,18,23,P.red,.32);
      // Two pale chevrons on a red shop curtain mark a climb from below.
      c.save();c.translate(16,6);
      shape(c,'M-8 0 H8 V22 L0 19 L-8 22 Z',P.red,P.ink,.66);
      wash(c,-8,0,16,8,[[0,0,.46],[1,0,0]]);
      shape(c,'M-4 9 L0 5 L4 9 M-4 14 L0 10 L4 14',null,P.paper,1.41);
      c.restore();
    }
    c.restore();
  }
  // Linear uses the original street-to-roof facades with supported awnings.
  function drawLinear(c,g,b,start,stop,low){
    for(const r of g.map.roofs){
      if(r.x>stop+6)break;
      if(r.lane==='high'||r.right<start-6||r.y>low+1)continue;
      roof(c,r,g.camera,low);
      c.save();c.translate(r.x-g.camera,r.y);
      polish(c,r.right-r.x,r.x-g.camera,(b.left+b.right)*.5);
      if(r.finish)home(c,r);
      c.restore();
    }
    for(const r of g.map.roofs){
      if(r.x>stop+6)break;
      if(r.lane!=='high'||r.right<start-6||r.y>low+1)continue;
      const ground=g.map.get(r.below);
      canopy(c,r,g.camera,ground?ground.y:r.y+110);
    }
    if(b.bottom>370){
      const startY=g.viewY+278;
      const fade=c.createLinearGradient(0,startY,0,low);
      fade.addColorStop(0,P.alpha(.04,0));fade.addColorStop(.54,P.alpha(.04,.82));fade.addColorStop(1,P.tone(.04));
      rect(c,b.left,startY,b.right-b.left,low-startY+1,fade);
    }
  }

  function obstacle(c,h,camera,t,clock) {
    c.save();c.translate(h.x-camera,h.y);
    const ink=P.ink,paint=h.hit?P.mid:P.red,white=P.paper;
    const wreck=h.hit?M.smooth((clock-h.hitAt)/.18):0;
    if(h.hit){c.translate(13*wreck,-Math.sin(wreck*Math.PI)*14);c.rotate(.72*wreck);c.scale(1-wreck*.41,1-wreck*.69);c.globalAlpha=1-wreck*.75;}
    const bob=Math.sin(t*4+h.x)*1.19;
    if(!h.hit)M.glow(c,0,-h.h*.56,h.w*2.54,P.red,.34);
    switch(h.kind){
      case 'cone':
        shape(c,'M-10 -3L-2.6 -24Q0 -26 2.6 -24L10 -3Z',paint,black,1.42);
        shape(c,'M-8 -8L-6 -13H6L8 -8Z M-4.7 -17L-3.5 -21H3.5L4.7 -17Z',white);
        rect(c,-13,-4,26,4,ink);rect(c,-11,-3.58,22,1.8,paint);break;
      case 'works':
        for(const side of [-1,1]){
          rect(c,side*11-1.7,-19,3.4,19,ink);rect(c,side*11-4,-3,8,3,ink);
        }
        rect(c,-17,-23,34,14,ink);rect(c,-16,-22,32,12,paint);
        shape(c,'M-16 -10L-9 -22H-4L-11 -10Z M-5 -10L2 -22H7L0 -10Z M6 -10L13 -22H16V-18L11 -10Z',white);
        break;
      case 'drum':
        shape(c,'M-10 0L-11 -21Q0 -24 11 -21L10 0Z',paint,black,1.38);
        rect(c,-10.4,-16,20.8,4,white);rect(c,-9.6,-7,19.2,3,white);
        ellipse(c,0,-21,11,2.12,ink);ellipse(c,0,-21,8,.93,P.mid);
        line(c,-11,-1,11,-1,ink,1.9);break;
      case 'crate':
        rect(c,-14,-28,28,28,ink);
        rect(c,-12.5,-26,25,23,paint);
        for(const x of [-9,-3,3,9])line(c,x,-24,x,-5,P.alpha(0,.42),1.54);
        line(c,-12,-26,12,-3,white,2.5);line(c,12,-26,-12,-3,white,2.5);
        rect(c,-15,-29,30,3,ink);break;
      case 'gate':
        for(const x of [-15,15]){
          line(c,x,-30,x,0,ink,3);rect(c,x-5,-3,10,3,ink);
          ellipse(c,x,-30,3.32,3.32,paint,ink,1.12);
        }
        rect(c,-17,-24,34,17,ink);rect(c,-16,-23,32,15,paint);
        shape(c,'M-10 -17L-5 -12L0 -17M1 -17L6 -12L11 -17',null,white,2.45);
        break;
      case 'bollard':
        shape(c,'M-6 -3V-24C-6 -32 6 -32 6 -24V-3Z',paint,ink,1.44);
        rect(c,-6,-23,12,4,white);rect(c,-6,-13,12,3,white);rect(c,-10,-5,20,5,ink);
        line(c,-4,-27,-4,-4,P.alpha(1,.42),1.1);
        break;
      case 'fan':
        rect(c,-17,-22,34,22,ink);rect(c,-15.5,-20.5,31,18,paint);
        for(let y=-17;y<-4;y+=3.6)rect(c,8,y,6,1.7,ink);
        ellipse(c,-5,-11,9,9,ink);
        c.save();c.translate(-5,-11);c.rotate(t*5);
        for(let i=0;i<3;i++){c.rotate(Math.PI*2/3);shape(c,'M0 0Q-8 -3 -1 -7Q5 -8 0 0Z',white);}
        c.restore();ellipse(c,-5,-11,2,2,P.mid);break;
      case 'sign':{
        const y=-49+bob;
        line(c,-23,0,-23,y-4,P.tone(.26),2.1);
        line(c,23,0,23,y-4,P.tone(.26),2.1);
        rect(c,-25,y-2,50,3.7,ink);
        rect(c,-21,y,42,23,ink);rect(c,-19.5,y+1,39,20,paint);
        c.save();c.translate(0,y+10);
        shape(c,'M-7 -1L0 5L7 -1M-7 -7L0 -1L7 -7',null,white,2.6);
        c.restore();
        for(const x of [-15,15]){ellipse(c,x,y+11,1.9,1.9,white);M.glow(c,x,y+11,9,white,.82);}
        line(c,-12,-1,12,-1,paint,2.1);break;
      }
    }
    if(!h.hit){
      const py=-(h.kind==='sign'?57:h.h+4)+bob;
      const a=.68+.22*Math.sin(t*5.7+h.x);
      M.glow(c,0,py,14,paint,a);
      ellipse(c,0,py,2.15,2.15,paint);
      ellipse(c,0,py,1.04,1.04,white);
      line(c,-4.3,py,4.3,py,P.alpha(1,.72),.73);
    }
    c.restore();
  }

  function shopSign(c,g,b) {
    // The original vertical Muchineko sign and water tank are a local landmark.
    const x=382-g.camera*.485;
    if (x<b.left-130 || x>b.right+5)return;
    c.save();
    const top=124.5-g.viewY*.57, height=383-.862*g.viewY-top;
    c.translate(x,top);
    rect(c,7,-8.7,69,height+9,P.tone(.40));
    rect(c,57,-8.7,19,height+9,P.tone(.24));
    rect(c,0,0,39,height,P.tone(.69));
    rect(c,1,0,2,height,P.paper);
    rect(c,39,-1,3,height,P.tone(.24));
    rect(c,65,74,13,71,P.ink);
    rect(c,6,-9,71,3,P.tone(.24));
    grid(c,45,8,4,11,7,12,4.61,8.2,P.tone(.13));
    wash(c,0,0,39,height,[[0,0,.28],[.16,.95,.06],[.55,0,.14],[1,.95,.72]]);
    wash(c,42,-6,34,height+6,[[0,0,.57],[.13,0,.08],[.55,.94,.21],[1,.94,.81]]);
    cast(c,31,-6,23,11,-7,P.alpha(0,.31));
    tower(c,32,-52.5,.99,P.tone(.38),P.tone(.69));
    rect(c,4.6,16.6,23,77,P.alpha(0,.17));
    cast(c,9.7,87.6,21,6,-5,P.alpha(0,.26));
    sign(c,9.7,11,'むちねこ',P.paper,P.ink);
    wash(c,0,79,76,height-79,[[0,1,0],[.56,.91,.33],[1,.88,.68]]);
    c.restore();
  }

  function home(c,r){
    c.save();c.translate(r.home,0);
    rect(c,-26,-58,80,59,P.tone(.133));
    rect(c,-20,-54,66,54,P.tone(.61));rect(c,-16,-47,56,48,black);
    rect(c,-11,-41,46,42,P.paper);
    grid(c,-9,-41,4,1,11,1,9,16,P.tone(.23));
    rect(c,-30,-64,88,9,coal);rect(c,-32,-65,92,2,iron);
    sign(c,-31,-52,'ねこ',P.paper,black,.66);
    M.glow(c,12,-18,54,P.paper,.91);
    c.fillStyle=P.ink;c.font='600 9px Space';c.textAlign='center';c.fillText('HOME',11,-10);
    c.restore();
  }
  function lantern(c,x,y,t,s=1){
    c.save();c.translate(x,y);c.scale(s,s);
    const flicker=.83+Math.sin(t*2.9+x*.001)*.1;
    M.glow(c,0,0,22,P.red,flicker*.67);
    ellipse(c,0,0,3,3,P.red,black,.54);
    ellipse(c,0,0,1.54,1.54,P.paper);
    M.glow(c,0,0,9,P.paper,flicker*.66);
    line(c,-9,0,9,0,P.alpha(1,.6),.73);
    c.restore();
  }
  // Light across a rain-polished roof lip. Its position follows the sun,
  // never the cat. No contact oval or duplicated ground shadow.
  function polish(c,w,x,shine){
    const u=M.clamp(shine-x,-90,w+90);
    if(u < -84||u>w+84)return;
    c.save();c.beginPath();c.rect(0,0,w,10);c.clip();
    const stripe=c.createLinearGradient(u-90,0,u+90,0);
    stripe.addColorStop(0,P.alpha(1,0));stripe.addColorStop(.48,P.alpha(1,.7));stripe.addColorStop(.53,P.alpha(1,.85));stripe.addColorStop(1,P.alpha(1,0));
    rect(c,u-90,.18,180,.88,stripe);
    rect(c,u-29,4.41,24,.55,P.alpha(1,.24));
    rect(c,u-11,5.67,32,.67,P.alpha(1,.17));
    rect(c,u+21,3.42,12,.53,P.alpha(1,.37));
    c.restore();
  }
  function deck(c,r,g,b,t){
    const x=r.x-g.camera,w=r.right-r.x;
    c.save();c.translate(x,r.y);
    M.lines.draw(c,r,g,b,t);
    if(r.step)lantern(c,16,2,t,.61);
    else if(r.tier===0&&(r.detail&3)===0)lantern(c,w-5,-2,t,.67);
    polish(c,w,x,(b.left+b.right)*.5);
    if(r.finish)home(c,r);
    c.restore();
  }
  class City {
    draw(c,g,b,t,gpu) {
      const {left,right,bottom,top}=b;
      if(gpu)M.sky.near(c,g,b,t);
      else M.sky(c,g,b,t);
      shopSign(c,g,b);
      M.poles(c,g,b);
      const start=left+g.camera,stop=right+g.camera,low=bottom+g.viewY,high=top+g.viewY;
      c.save();c.translate(0,-g.viewY);
      const roofs=g.map.roofs;
      // On the way up the camera only sees sky. Off-screen tiers do no work.
      if(g.linear)drawLinear(c,g,b,start,stop,low);
      else {
        M.lines.supports(c,g,b);
        // Draw in elevation order so lower decks always cover the base
        // of a pier. A crossing never clips a lower player's silhouette.
        for(let tier=0;tier<5;tier++){
          if(tier===4)M.lines.channel(c,g,b);
          for(const r of roofs){
            if(r.x>stop+6)break;
            if(r.tier!==tier||r.right<start-6||r.y>low+87)continue;
            if(r.y<high-63&&r.tier<2||r.y<high-90&&r.step)continue;
            deck(c,r,g,b,t);
          }
        }
      }
      for(const h of g.map.hazards) {
        if(h.x>stop+30)break;
        if(h.x>start-30&&h.y>high-14&&h.y<low+81)obstacle(c,h,g.camera,t,g.time);
      }
      for(const f of g.map.food){
        if(f.x>stop+32)break;
        if(f.eaten||f.x<start-35||f.y<high-36||f.y>low+44)continue;
        M.ink.pickup(c,f,f.x-g.camera,t);
      }
      c.restore();
    }
  }
  M.City=City;
})(window.Muchi);
