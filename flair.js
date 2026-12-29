/* World-space ink, paper and glints. Contact marks start at simulation
   coordinates. Only air streaks and the sliding spray follow the player. */
(function(M) {
  'use strict';
  const P=M.palette,{line,ellipse,shape,pebble}=M.ink;
  const {clamp,smooth}=M,{cos,sin,PI,max,min}=Math;
  const ink=P.ink,slate=P.mid,ivory=P.paper,red=P.red;
  const starPath='M0 -1.3 Q.13 -.14 1.02 0 Q.12 .13 0 1.3 Q-.16 .13 -1.02 0 Q-.13 -.15 0 -1.3Z';
  const puffPath='M-1.47 .22Q-1.86 -.36 -1.09 -.54C-.99 -1.16 -.32 -1.24 .08 -.87C.42 -1.13 .89 -.85 .9 -.51Q1.55 -.48 1.36 .22Q.96 .58 -.03 .52Q-1.17 .68 -1.47 .22Z';
  function star(c,x,y,r,color,turn=0){
    if(r<.25)return;
    c.save();c.translate(x,y);c.rotate(turn);c.scale(r,r);
    shape(c,starPath,color,color===ivory?ink:ivory,.117);
    c.restore();
  }
  function cloud(c,x,y,r,tilt){
    if(r<.35)return;
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(r,r);
    shape(c,puffPath,ivory,ink,.086);
    shape(c,'M-1.23 .11Q-.91 .35 -.55 .2Q-.18 .48 .78 .24Q.15 .56 -.91 .41Z',P.tone(.64));
    c.restore();
  }
  function burst(c,n,dist,t,turn,color){
    if(t>=1)return;
    const r=1-t,a=dist*(1-r*r),b=a+(dist*.54+2)*r;
    c.save();c.rotate(turn);
    for(let i=0;i<n;i++){
      c.rotate(PI*2/n);
      const s=i%3===1?.73:1;
      line(c,a*s,0,b*s,0,ivory,3.66*r+.55);
      line(c,a*s,0,b*s,0,color,2.11*r+.2);
    }
    c.restore();
  }
  function floating(c,x,y,text,color,t){
    c.save();c.translate(x,y);
    const size=1+.28*sin(min(1,t*3)*PI);
    c.scale(size,size);c.lineWidth=3.18;
    c.strokeStyle=ivory;c.fillStyle=color;
    c.textAlign='center';c.font='630 15.5px Space,sans-serif';
    c.strokeText(text,0,0);c.fillText(text,0,0);c.restore();
  }
  function streaks(c,g){
    const amount=clamp((Math.abs(g.vy)-118)/245,0,1)*smooth(g.flight/.092);
    if(amount<=.01)return;
    c.save();c.translate(g.playerX-9,g.y-19-4*g.form);
    c.rotate(Math.atan2(g.vy*.81,g.speed));c.globalAlpha=.97*amount;
    for(let i=0;i<6;i++){
      const u=(g.time*4.16+i*.343)%1,side=(i%2?-1:1);
      const x=-21-u*38,y=side*(12+(i%3)*6.82);
      const length=(g.diving?48:28)*(i%3?.86:1.12)*sin(PI*u);
      line(c,x,y,x-length,y*1.08,ivory,2.94);line(c,x,y,x-length,y*1.08,ink,1.21);
    }
    c.restore();
  }
  function skid(c,g){
    c.save();c.translate(g.playerX-31,g.y);
    for(let i=0;i<6;i++){
      const u=(g.time*3.9+i*.1667)%1,r=1-u;
      const x=-u*72,dy=-3.4-(i%3)*u*11;
      c.globalAlpha=g.slideBlend*min(1,r*2.07);
      if(i%2===0)cloud(c,x,dy,2+6*r,.37);
      else line(c,x,dy,x-r*23,dy-4,i===3?red:ink,2.24*r+.4);
    }
    line(c,-75,-1,-3,-1,ivory,1.38);
    c.restore();
  }
  function dust(c,e){
    const leap=e.name==='jump',k=e.power,t=e.age,u=1-(1-t)**3;
    // A narrow, fast pressure ring appears only at the impact point.
    if(!leap&&t<.62&&k>.69){
      const w=t/.62;
      const rx=11+(1-(1-w)**2)*(29+39*k);
      c.save();c.globalAlpha*=1-w;
      ellipse(c,0,0,rx,rx*.103,null,ink,3.65*(1-w));
      ellipse(c,0,0,rx,rx*.103,null,ivory,2.74*(1-w));
      c.restore();
    }
    for(const p of e.bits){
      const side=p.side;
      const arc=sin(t*PI*.83);
      const x=side*(12+p.dist*u*k)-t*(leap?25:7);
      const y=-p.height*arc*k;
      const size=p.size*(.69+.33*k)*min(1,.58+4*t)*(1-t*t);
      if(p.plume)cloud(c,x,y-size*.46,size,-side*(.08+p.turn*arc));
      else{
        const len=(1-t)*size*2.78;
        line(c,x,y,x+len*side,y-len*p.turn,ivory,size*.61+.8);
        line(c,x,y,x+len*side,y-len*p.turn,p.color,size*.38+.18);
      }
    }
  }
  function spray(c,e){
    const t=e.age,r=1-t,u=1-r*r,can=e.name==='can',breakable=e.name==='smash'||e.name==='bump';
    if(t<.56){
      M.glow(c,0,0,can?63:39,ivory,.89*(1-t/.56));
      burst(c,can?10:7,can?51:31,t/.56,e.spin,breakable?ink:red);
    }
    for(const p of e.bits){
      const x=p.vx*u,y=p.vy*u+t*t*(breakable?31:14)-7*t;
      const k=p.size*min(1,t*7+.45)*(1-t*t);
      if(p.spark)star(c,x,y,k,p.color,p.turn*t);
      else{
        c.save();c.translate(x,y);c.rotate(p.turn*t);c.scale(k,k);
        shape(c,'M-.82 -.29L.62 -.61L.78 .27L-.49 .72Z',p.color,p.color===ivory?ink:ivory,.19);
        c.restore();
      }
    }
    if(e.name==='bump'){
      for(let i=0;i<e.value;i++){
        const a=t*(.85+.08*i);
        pebble(c,-a*(20+i*20),a*(-183+24*i+198*a),1,a*6);
      }
    }

  }
  class Flair{
    constructor(reduced){this.reduced=reduced;this.reset();}
    reset(){
      this.events=[];this.pulse=this.impact=this.shift=this.shiftX=this.red=this.glint=0;
      this.shakeAge=1;this.lastBite=null;
    }
    shake(strength){
      this.impact=max(strength,this.impact*max(0,1-this.shakeAge*5.2));
      this.shakeAge=0;
    }
    event(name,g,f){
      if(this.reduced.matches)return;
      const rng=M.random((Math.round(g.x*99)^((g.time*817)|0))>>>0);
      const roll=(a,b)=>a+(b-a)*rng();
      const e={name,x:g.x,y:g.y,duration:.38,age:0,power:1,bits:[],spin:rng()*PI,front:false};
      switch(name){
        case 'eat':case 'can':case 'smash':case 'bump':{
          const can=name==='can',crash=name==='bump'||name==='smash';
          e.x=f.x;e.y=f.y-(crash?14:0);e.spray=true;e.label=true;
          e.duration=crash?.54:can?.59:.376;
          if(crash){
            this.shake(name==='bump'?1.09:.64);this.red=name==='bump'?1:0;e.value=f.loss||0;
          }else{
            e.value=f.points??(can?5:1);this.pulse=1;this.glint=can?1:.38+.11*e.value;
            if(!can&&this.lastBite&&this.lastBite.age<.67){
              this.lastBite.label=false;
              e.value+=this.lastBite.value;
            }
            this.lastBite=can?null:e;
          }
          const count=can?17:crash?15:9;
          for(let i=0;i<count;i++){
            const a=e.spin+i*PI*2/count,dist=roll(.48,1.06)*(can?67:crash?81:44);
            e.bits.push({vx:cos(a)*dist,vy:sin(a)*dist*.87-(crash?34:14),
              size:roll(3.2,can?10.1:6.94),spark:!crash&&i%2===0,
              color:i%4===0?red:i%3===0?ivory:ink,turn:roll(-3.84,3.84)});
          }
          break;
        }
        case 'land':case 'jump':{
          const leap=name==='jump';
          e.power=leap?.99+.24*g.weight/100:.68+.43*g.impact;
          if(!leap)this.shake(g.impact);
          e.x-=leap?11:0;e.duration=leap?.36:.36+.075*g.impact;
          const n=leap?12:12+Math.round(g.impact*4);
          for(let i=0;i<n;i++){
            const plume=i%3!==2;
            e.bits.push({plume,side:leap?(i%4===0?1:-1):i%2?1:-1,dist:roll(10,plume?53:74),
              height:roll(3,plume?24:38),turn:roll(.12,.71),size:roll(plume?4.2:3.4,plume?10.57:7.3),
              color:i%5?ink:red});
          }
          break;
        }
        case 'paw':if(f%2)return;e.x-=19;e.duration=.167;break;
        case 'slide':e.x-=16;e.duration=.254;break;
        case 'change':case 'won':this.glint=1;e.duration=name==='change'?.452:.69;break;
        default:return;
      }
      if(this.events.length>=24)this.events.shift();
      this.events.push(e);
    }
    tick(dt){
      this.pulse=max(0,this.pulse-dt*4);this.red=max(0,this.red-2.21*dt);
      this.glint=max(0,this.glint-dt*2.8);
      this.shakeAge+=dt;
      const time=this.shakeAge;
      const amp=this.reduced.matches?0:max(0,1-time/(.168+.063*this.impact))**2;
      const strength=amp*(.41*this.impact+1.76*this.impact*this.impact);
      this.shift=strength*cos(time*74.8);
      this.shiftX=strength*.41*sin(time*97.5);
      for(let i=this.events.length-1;i>=0;i--){
        const e=this.events[i];e.age+=dt/e.duration;
        if(e.age>=1)this.events.splice(i,1);
      }
    }
    paint(c,g,front){
      if(this.reduced.matches)return;
      if(!front&&g.state==='running'){
        if(!g.roof&&(g.lastRoof||g.runway))streaks(c,g);
        if(g.roof&&g.slideBlend>.16)skid(c,g);
      }
      for(const e of this.events){
        if(front){
          if(e.label&&e.value){
            const bump=e.name==='bump';
            const t=e.age,u=1-(1-t)**2;
            const x=e.x-g.camera+16+e.duration*g.speed*t*.77;
            const y=Math.min(e.y-24-27*u,g.y-52-g.form*4);
            c.save();c.globalAlpha=min(1,(1-t)*2.8);
            floating(c,x,y,(bump?'−':'+')+e.value,bump||e.value>=5?red:ink,t);
            c.restore();
          }
          continue;
        }
        const t=e.age,r=1-t;
        c.save();c.translate(e.x-g.camera,e.y);c.globalAlpha=min(1,r*2.6);
        if(e.spray)spray(c,e);
        else if(e.name==='jump'||e.name==='land')dust(c,e);
        else if(e.name==='paw'||e.name==='slide'){
          const size=e.name==='paw'?3.45:7.9;
          cloud(c,-12*t,-size*(.36+t*1.21),size*r,.26);
          ellipse(c,-7-23*t,-2-13*t,2*r,1.5*r,ivory,ink,.69);
        }else{
          c.translate(g.x-e.x,g.y-e.y);
          for(let i=0;i<9;i++){
            const a=.18+i*.345,size=(e.name==='won'?8.8:6.43)*sin(t*PI);
            star(c,cos(a)*(43+23*t),-12-sin(a)*(42+g.form*7+28*t),size,i%3?red:ink,t);
          }
        }
        c.restore();
      }
    }
  }
  M.Flair=Flair;
})(window.Muchi);
