/* Separate plane between the painted shopfronts and the playable roofs.
 * Both ends of every wire are derived from the very same pair of supports. */
(function(M){
  'use strict';
  const P=M.palette;
  const {line,ellipse}=M.ink;
  const ink=P.tone(.18), shine=P.mid, cable=P.tone(.30);
  const span=325;

  // Sampling by integer index also keeps neighboring spans stable when a pole
  // first scrolls on screen or the viewport is rotated.
  function support(i,seed) {
    const rnd=M.random(Math.imul(i,0x7feb352d)^seed);
    const x=i===0?76:i===1?508:i*span+149+(rnd()-.5)*79;
    const top=i===0?76:i===1?59:Math.round(66+rnd()*91);
    return {x,top,wide:rnd()>.45,can:rnd()>.42,lamp:rnd()>.62,slack:13+8*rnd()};
  }

  function wire(c,a,b,level,offset,slack,width) {
    const x=a.x+offset, y=a.top+level;
    const ex=b.x+offset, ey=b.top+level;
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo((x+ex)*.5,(y+ey)*.5+slack*2,ex,ey);
    c.strokeStyle=cable; c.lineWidth=width;c.stroke();
  }

  function drawPole(c,p,ground) {
    c.save();c.translate(p.x,p.top);
    // The slab and its foot share the pavement's vertical parallax.
    const foot=ground-p.top;
    c.beginPath();c.rect(-31,-4,62,foot+4);c.clip();
    // Tapered concrete with a sunlit edge.
    c.beginPath();c.moveTo(-1.7,0);c.lineTo(1.7,0);c.lineTo(4,foot);c.lineTo(-4,foot);c.closePath();
    c.fillStyle=ink;c.fill();
    line(c,-1.08,2,-3,foot,P.mid,.71);
    for (const y of [5,15,31]) {
      const r=y===5?14:y===15?11:8;
      line(c,-r,y,r,y,ink,1.86);
      if(y===5) {line(c,-11,y+1,0,y+9,ink,.8); line(c,11,y+1,0,y+9,ink,.8);}
      for (const k of [-1,1]) {
        const xx=(r-1.8)*k;
        line(c,xx,y-.7,xx,y-4.2,ink,1.28);
        line(c,xx-1.1,y-3.9,xx+1.1,y-3.9,ink,.9);
        line(c,xx-1.1,y-2.17,xx+1.1,y-2.17,ink,.84);
      }
    }
    for (const h of [21,24,39,44,63,126,135,179,214,245,305]) {
      line(c,-3.26,h,3.26,h,ink,1.95);
      line(c,-2.8,h-.55,1,h-.55,shine,.53);
    }
    if(p.can) {
      c.fillStyle=ink; c.fillRect(2,21.3,11,18);
      c.fillStyle=P.tone(.25);c.fillRect(3,22,7.4,16.6);
      c.fillStyle=shine;c.fillRect(4.33,22.7,1.06,14.66);
      ellipse(c,7.3,21.56,6.62,1.45,ink);
      line(c,11,19,9,14.8,ink,1);line(c,5,20,5,17.2,ink,1);
      line(c,2,40,14.8,40,ink,1.38);
      c.beginPath();c.moveTo(-1,16);c.bezierCurveTo(-18.7,24,-6.25,46,0,40);c.strokeStyle=ink;c.lineWidth=.91;c.stroke();
    }
    if(p.lamp) {
      line(c,-1,84,-13,76,ink,1.52);line(c,-13,76,-21,76,ink,1.4);
      ellipse(c,-20,77,6,1.8,ink);ellipse(c,-20,78,4.5,.87,P.paper);
    }
    if(p.wide) {
      ellipse(c,-5.3,36.81,3.74,5.89,null,ink,.87,.35);
      ellipse(c,-6.12,36.21,3.71,5.56,null,ink,.75,.23);
    }
    c.fillStyle=P.mid;c.fillRect(-3.8,foot-43,7.6,21);
    for(let i=0;i<3;i++)line(c,-3.1,foot-36+i*6,3.1,foot-40+i*6,ink,2.98);
    c.fillStyle=P.tone(.24);c.fillRect(-4.6,foot-12,9.2,12);
    c.fillStyle=ink;c.fillRect(-6.4,foot-2.5,12.8,2.5);
    c.restore();
  }
  function poles(c,g,bounds) {
    const dx=g.camera*.712;
    const start=Math.floor((bounds.left+dx-149)/span)-1;
    const end=Math.ceil((bounds.right+dx-149)/span)+1;
    const seed=g.seed^0x874746, view=g.viewY;
    c.save();c.translate(-dx,-view*.827);
    // The front groups stay below the high clouds, clear of the HUD at low elevations.
    const fade=(1-M.smooth((-view-136)/216))*(g.linear?1:1-.44*M.smooth((-view-15)/151)-.24*M.smooth((view-65)/110));
    const lower=M.smooth((view-58)/67);
    c.globalAlpha=fade;
    for(let i=start;i<end;i++) {
      const p=support(i,seed), next=support(i+1,seed);
      if(next.x-dx<bounds.left-30||p.x-dx>bounds.right+30)continue;
      wire(c,p,next,1,-12.2,p.slack,.69);
      wire(c,p,next,1,12.2,p.slack*.83,.55);
      wire(c,p,next,11,-9.2,p.slack*1.1,.62);
      wire(c,p,next,27,6.2,p.slack*1.19,1.05);
      wire(c,p,next,30,0,p.slack*1.16,.47);
      if(p.wide)wire(c,p,next,42,0,p.slack+.5,.71);
      if(lower>.005) {
        c.globalAlpha=.72*lower*fade;
        wire(c,p,next,135,0,p.slack*1.12,1.11);
        wire(c,p,next,126,0,p.slack*1.21,.72);
        c.globalAlpha=fade;
      }
    }
    c.globalAlpha=fade;
    for(let i=start;i<=end;i++) {
      const p=support(i,seed);
      if(p.x-dx>=bounds.left-30&&p.x-dx<=bounds.right+30)drawPole(c,p,387-.035*view);
    }
    c.restore();
  }
  M.poles=poles;
})(window.Muchi);
