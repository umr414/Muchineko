/* Tiny pieces of Japanese café food. One detailed drawing per silhouette,
   rasterized once at high density. Sparkles and bobbing are drawn live. */
(function(M){
  'use strict';
  const {ellipse,line,shape}=M.ink, P=M.palette;
  const K=P.ink,F=P.paper,R=P.red,S=P.mid,G=P.tone(.74),D=P.tone(.22);
  const tiles=new Map();
  function plate(c,kind){
    switch(kind){
      case 'fish':
        shape(c,'M-5 -.7L-11 -5 -10 0 -11 5 -5 1Q0 8 9 2L11 0Q4 -7 -5 -.7Z',S,F,3.1);
        shape(c,'M-5 -.7L-11 -5 -10 0 -11 5 -5 1Q0 8 9 2L11 0Q4 -7 -5 -.7Z',S,K,1.36);
        shape(c,'M-4 1Q0 1 9 .4Q4 6 -4 1',F);
        shape(c,'M-2 -3L-1 -6L3 -4L4 -3Z M-1 -1L1 2 2 -1Z',K);
        line(c,3,-2,2,1.69,K,.8);ellipse(c,6.3,-.85,1.63,1.63,F);ellipse(c,6.6,-1,1.14,1.14,K);break;
      case 'paw':
        ellipse(c,0,0,8.95,8.95,K,F,1.85);
        ellipse(c,0,0,7.51,7.51,D,G,.73);
        shape(c,'M-4.4 3C-4.3 1 -1.3 -1.71 0 -1.6Q2 -1.53 4.4 2Q5 5 2 5L0 4.5L-2 5Q-4.3 5 -4.4 3Z',F);
        for(let i=0;i<4;i++)ellipse(c,i*3.1-4.65,i===1||i===2?-4.08:-1.88,1.15,1.64,F,null,0,(i-1.5)*.34);
        break;
      case 'onigiri':
        shape(c,'M-10 2Q-4 -10 -1 -10Q2 -12 5 -7Q14 4 10 8Q8 10 -8 9Q-14 8 -10 2Z',F,K,1.71);
        shape(c,'M-10 4Q-8 7 9 5L8 7Q3 9 -8 7Z',G);
        shape(c,'M-5 0H5V9H-5Z',K);
        line(c,-3,1.2,2,1.2,S,1);line(c,-7,2,-6,.4,K,.99);line(c,6,-1,7,.44,K,.99);
        ellipse(c,-.5,-5,2.39,2.09,R);break;
      case 'dango':
        line(c,-7.15,12.9,7.35,-10,F,3.14);line(c,-7.15,12.9,7.35,-10,K,1.7);
        for(let i=0;i<3;i++){
          const x=-3.41+i*3.86,y=5.28-i*6.31;
          ellipse(c,x,y,5.27,4.88,[K,F,S][i],K,1.37);
          ellipse(c,x-1.38,y-1.58,1.66,.88,i===1?G:F,null,0,-.5);
        }
        ellipse(c,5.58,-6.94,1.79,1.79,R);
        break;
      case 'nigiri':
        shape(c,'M-12 -1Q-12 -5 -5 -6L7 -6Q14 -4 11 4Q10 8 -8 7Q-12 7 -12 -1Z',F,K,1.67);
        shape(c,'M-14 0Q-12 -9 -4 -8Q4 -10 10 -5L14 0Q5 -1 -12 2Z',R,K,1.47);
        for(let i=-9;i<11;i+=5)line(c,i,i===-9?-3:-5,i+3,-1,F,1.09);
        shape(c,'M-3 -8H2L4 7H-2Z',K);
        line(c,-9,4,-7,5,S,1);line(c,6,4,8,3,S,1);break;
      case 'milk':
        shape(c,'M-7 -12H4L9 -6V11L4 14H-9V-6L-6 -9Z',F,K,1.64);
        shape(c,'M4 -11L9 -6V11L4 14V-5Z',S,K,1.14);
        shape(c,'M-8 -6H4V-2H-8Z M-8 10H4V13H-8Z',R);
        shape(c,'M-5 7V1L-2 4L1 1V7',null,K,1.7);
        line(c,3,-12,6,-17,K,1.62);line(c,6,-17,10,-17,K,1.62);
        line(c,-6,-9,4,-9,K,1.19);line(c,-8,-6,4,-6,K,1);
        break;
      case 'bento':
        shape(c,'M-15 -5L-9 -11H12L16 -4V8Q15 12 12 12H-12Q-15 11 -15 8Z',K,F,2.18);
        shape(c,'M-14 -5L-9 -10H11L14 -5Z',R);
        shape(c,'M-14 -3H15V3H-14Z',F);
        line(c,-13,7,14,7,R,2.7);
        shape(c,'M-3 -11H3V12H-3Z',R);
        shape(c,'M0 -7Q-10 -18 -10 -9Q-8 -6 0 -7Q12 -4 9 -12Q6 -15 0 -7Z',null,K,2.23);
        shape(c,'M0 -7Q-10 -18 -10 -9Q-8 -6 0 -7Q12 -4 9 -12Q6 -15 0 -7Z',null,R,1.36);
        ellipse(c,0,0,5.86,5.49,F,K,1.24);
        shape(c,'M-3 0L-4 -2L-3 3Q8 3 3 -2L0 -1Z',K);break;
    }
  }
  function treat(c,kind,x,y,time,size=1){
    if(kind==='kibble'){M.ink.pebble(c,x,y,size*1.11,.12*Math.sin(time));return;}
    if(kind==='tin'){M.ink.tin(c,x,y,time,size);return;}
    let tile=tiles.get(kind);
    if(!tile){
      tile=document.createElement('canvas');tile.width=tile.height=176;
      const ctx=tile.getContext('2d');ctx.setTransform(4,0,0,4,88,88);M.ink.pen(ctx);
      plate(ctx,kind);tiles.set(kind,tile);
    }
    c.save();c.translate(x,y);
    const spin=kind==='fish'?.24:kind==='milk'?.08:.114;
    c.rotate(Math.sin(time)*spin);
    c.drawImage(tile,-22*size,-22*size,44*size,44*size);
    c.restore();
  }
  function pickup(c,f,x,t){
    const clock=t*3.23+f.x*.031;
    const y=f.y+Math.sin(clock)*(f.kind==='fish'?3.41:f.points>2?2.56:1.47);
    if(f.points>2){
      const phase=.5+.5*Math.sin(3.21*t+f.x);
      M.glow(c,x,y-4,44,R,.23+.16*phase);
      M.glow(c,x,y-4,38,F,.95);
      treat(c,f.kind,x,y,clock);
      const glintX=x-7+15*phase;
      M.glow(c,glintX,y-13,19,F,.97);
      M.glow(c,glintX,y-13,10,F,.83);
      line(c,glintX-6,y-13,glintX+6,y-13,F,1.21);
      line(c,glintX,y-16-phase*2,glintX,y-9,F,1.19);
    }else{
      M.glow(c,x,y,19,F,.74);
      treat(c,f.kind,x,y,clock);
      if(f.points===2){
        const k=2.4*Math.max(0,Math.sin(clock));
        if(k>.21){
          line(c,x+8-k,y-9,x+8+k,y-9,F,1.51);line(c,x+8,y-9-k,x+8,y-9+k,F,1.51);
        }
      }
    }
  }
  M.ink.treat=treat;M.ink.pickup=pickup;
})(window.Muchi);
