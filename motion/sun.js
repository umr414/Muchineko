// A single premultiplied sun and its optical bloom. Canvas and WebGL sample
// the very same light field at the same position and scale throughout a run.
(function(M){
  'use strict';
  const P=M.palette, R=P.red;
  const canvas=(w,h)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el;};
  const side=1024,r=side/4;
  const lamp=canvas(side,side),mask=canvas(side,side);
  const m=mask.getContext('2d'),light=lamp.getContext('2d');
  const fade=m.createLinearGradient(0,r,0,r*3);
  for(const [p,a] of [[0,'ff'],[.29,'ff'],[.47,'ee'],[.68,'95'],[.86,'32'],[1,'00']])fade.addColorStop(p,R+a);
  m.fillStyle=fade;m.beginPath();m.arc(r*2,r*2,r,0,Math.PI*2);m.fill();
  // Static bright pass at several blur radii. No per-frame readback.
  const small=canvas(256,256),s=small.getContext('2d');
  s.drawImage(mask,0,0,256,256);
  if('filter' in s){
    const blur=canvas(256,256),b=blur.getContext('2d');
    for(const [radius,strength] of [[26,.52],[10,.37],[3,.19]]){
      b.clearRect(0,0,256,256);b.filter='blur('+radius+'px)';b.drawImage(small,0,0);
      light.globalAlpha=strength;light.drawImage(blur,0,0,side,side);
    }
  }else{
    const halo=light.createRadialGradient(2*r,1.76*r,.38*r,2*r,1.76*r,1.71*r);
    halo.addColorStop(0,R+'86');halo.addColorStop(.5,R+'4d');halo.addColorStop(1,R+'00');
    light.fillStyle=halo;light.fillRect(0,0,side,side);
  }
  light.globalAlpha=1;light.drawImage(mask,0,0);
  const radius=(w,h)=>Math.min(w*.248,h*.244);
  function draw(c,x,y,size){
    c.drawImage(lamp,x-size*2,y-size*2,size*4,size*4);
  }
  const high=canvas(1,1),hc=high.getContext('2d',{alpha:false});
  function zenith(c,w,h,t,amount){
    if(amount<=0)return;
    const factor=Math.min(2,Math.sqrt(1360000/(w*h)));
    const W=Math.round(w*factor),H=Math.round(h*factor);
    // One opaque drawing is blended as a group. No double exposure of the disc.
    if(high.width!==W||high.height!==H){
      high.width=W;high.height=H;
      const g=hc.createLinearGradient(0,0,0,H);
      g.addColorStop(0,P.tone(.737));g.addColorStop(.53,P.tone(.962));g.addColorStop(1,P.paper);
      hc.fillStyle=g;hc.fillRect(0,0,W,H);
      draw(hc,W*.5,H*.5,radius(W,H));
    }
    c.save();c.globalAlpha*=amount;c.drawImage(high,0,0,w,h);
    for(let j=0;j<3;j++){
      const x=([.09,.583,.38][j]+Math.sin(t*.16+j)*.024)*w;
      const y=h*[.323,.590,.73][j],d=w*[.133,.179,.094][j];
      c.fillStyle=P.alpha(1,.71);
      c.fillRect(x,y,d,h*.0024);c.fillRect(x+d*.37,y-h*.006,d*.57,h*.0038);
    }
    c.restore();
  }
  M.zenith=zenith;
  M.sun={lamp,draw,radius};
})(window.Muchi);
