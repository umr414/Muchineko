/* Dust, light and tiny pieces of grit, anchored in world space. */
(function(M) {
  'use strict';
  const P=M.palette,{line,ellipse,shape,pebble}=M.ink;
  const {clamp,smooth}=M,{cos,sin,PI,max,min}=Math;
  const ink=P.ink,ivory=P.paper,red=P.red;
  // Match the three drawn forms even when two landings have the same force.
  // Keep a burst's scale fixed after emission when the cat changes form.
  const formScale=[.65,.82,1];
  const dustSize=.5,dustScale=formScale.map(scale=>scale*dustSize);
  const grit=P.tone(.76);
  // Center the backward-spreading plume under the paws as it opens.
  const motionOffset=10;
  const starPath='M0 -1.3 Q.13 -.14 1.02 0 Q.12 .13 0 1.3 Q-.16 .13 -1.02 0 Q-.13 -.15 0 -1.3Z';
  function star(c,x,y,r,color,turn=0){
    if(r<.25)return;
    c.save();c.translate(x,y);c.rotate(turn);c.scale(r,r);
    shape(c,starPath,color,color===ivory?ink:ivory,.117);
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
  // Bake irregular fields once. Keep even the denser edges in the
  // light part of the print palette, below the cat’s pure white.
  function tile(n,paint){
    const el=document.createElement('canvas');
    el.width=el.height=n;
    const ctx=el.getContext('2d'),img=ctx.createImageData(n,n),data=img.data;
    for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
      const [tone,opacity]=paint((2*x+1)/n-1,(2*y+1)/n-1);
      const rgb=P.channels(tone);
      data[i]=rgb[0];data[i+1]=rgb[1];data[i+2]=rgb[2];
      data[i+3]=255*opacity;
    }
    ctx.putImageData(img,0,0);return el;
  }
  function smoke(seed,tint){
    const rng=M.random(seed),field=Float32Array.from({length:1024},()=>rng()-.5);
    const at=(x,y)=>field[(x&31)+((y&31)<<5)];
    function noise(x,y){
      const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
      return M.mix(M.mix(at(i,j),at(i+1,j),a),M.mix(at(i,j+1),at(i+1,j+1),a),b);
    }
    return tile(96,(x,y)=>{
      const r=x*x+y*y;
      const n=noise(x*3,y*3)+.52*noise(x*7,y*7)+.29*noise(x*14,y*14)+.13*noise(x*31,y*31);
      const density=smooth(1-r)*smooth(1.09-.98*r+.84*n);
      return [clamp(tint-.11*y+.06*n,.76,1),density*(.8+.2*rng())];
    });
  }
  let stamps;
  function prepare(){
    if(stamps)return;
    const bloom=tile(64,(x,y)=>{
      const r=Math.sqrt(x*x+y*y);
      return [1-.21*smooth((r-.32)/.55),smooth(1-r)**3];
    });
    stamps={ash:[smoke(379,.81),smoke(2714,.92),smoke(4250,1)],bloom};
  }
  function veil(c,kind,x,y,rx,ry,angle,alpha){
    if(alpha<.008||rx<=0||ry<=0)return;
    c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
    c.drawImage(stamps.ash[kind],-rx,-ry,2*rx,2*ry);
    c.restore();
  }
  function mote(c,x,y,r,alpha){
    if(r<.14||alpha<.01)return;
    const old=c.globalAlpha,w=r*6.3;
    c.globalAlpha*=alpha;
    c.drawImage(stamps.bloom,x-w,y-w,w*2,w*2);
    ellipse(c,x,y,r,r,ivory);
    c.globalAlpha=old;
  }
  function stroke(c,x,y,dx,dy,bend,width,color){
    const len=Math.hypot(dx,dy);
    if(len<.7||width<.07)return;
    const nx=-dy/len,ny=dx/len;
    const a=bend+width,b=bend-width;
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+dx*.33+nx*a,y+dy*.33+ny*a,x+dx,y+dy);
    c.quadraticCurveTo(x+dx*.46+nx*b,y+dy*.46+ny*b,x,y);
    c.fillStyle=color;c.fill();
  }
  // Brief, wind-swept highlights on fast falls. Each travels outwards
  // through its own band of haze, then releases into the loose motes.
  function descent(c,g){
    if(g.roof||g.vy<=195)return;
    const intensity=smooth((g.vy-195)/322);
    const scale=dustScale[g.form];
    c.save();c.translate(g.playerX+motionOffset+6,g.y-25.5-5*g.form);
    c.rotate(Math.atan2(g.vy,g.speed));
    for(const side of [-1,1]){
      const t=(g.flight*4.7+(side<0?.52:0))%1;
      const amp=intensity*sin(PI*t);
      const x=12-38*t,y=side*(28+4*g.form+t*14);
      const len=25+50*amp;
      c.save();c.translate(x,y);c.scale(scale,scale);
      c.globalAlpha=amp;
      veil(c,0,-len*.42,side*6,len*.88,12+8*amp,-side*.22,.6);
      stroke(c,0,0,-len,side*14,-side*11,3.1+amp,ivory);
      stroke(c,-7,side*2,-len*.73,side*9,-side*7,1.61,grit);
      mote(c,-8,side*10,2.15*amp,.89);
      c.restore();
    }
    c.restore();
  }
  // Sample motion on the simulation clock. Free particles inherit the
  // launch direction and stay behind when the player turns into a dive.
  class Wake {
    constructor(){
      this.marks=Array.from({length:36},()=>({life:0,age:0}));
      this.next=0;this.distance=0;this.spacing=0;
    }
    step(g){
      for(const p of this.marks)if(p.age<p.life)p.age+=M.STEP;
      const down=g.vy>0;
      if(g.roof||g.state!=='running'||(!g.lastRoof&&!g.runway)||Math.abs(g.vy)<95){
        this.distance=this.spacing=0;return;
      }
      const speed=Math.hypot(g.speed,g.vy);
      const force=g.diving?1:smooth((Math.abs(g.vy)-95)/(down?420:350));
      this.distance+=speed*M.STEP;
      if(this.distance<this.spacing)return;
      this.distance-=this.spacing;
      const i=this.next,side=i%2===0?-1:1;
      this.next=(i+1)%this.marks.length;
      const rng=M.random((Math.round(g.x*119)^Math.imul(i+1,647963))>>>0);
      this.spacing=(12.4-6.3*force)*(.73+.48*rng());
      const p=this.marks[i],dx=g.speed/speed,dy=g.vy/speed;
      const wing=side*(10+21*rng()+g.form*4+(g.diving?6:0));
      const back=13+11*rng();
      p.x=g.x+motionOffset+6-dx*back-dy*wing;
      p.y=g.y-23-g.form*5-dy*back+dx*wing;
      p.dx=dx;p.dy=dy;p.side=side;
      p.power=force;p.age=0;
      p.life=.175+.105*force+rng()*.095;
      p.scale=dustScale[g.form];
      p.radius=(1.52+force*1.85)*(.56+.68*rng())*p.scale;
      p.drift=9+13*rng();p.spin=side*(1.3+4*rng());
      p.light=i%7<4;p.mist=i%4<2;
      p.streak=force>.31&&i%4===1;
      p.floor=down?Infinity:g.platform.y-1;
    }
    paint(c,g){
      descent(c,g);
      for(const p of this.marks){
        if(p.age>=p.life)continue;
        const t=p.age/p.life,fade=1-smooth((t-.26)/.74);
        const drift=p.drift*t,away=p.side*sin(t*2.32)*p.drift;
        const x=p.x-g.camera-p.dx*drift-p.dy*away;
        const y=p.y-p.dy*drift+p.dx*away-t*t*9;
        const size=p.radius*(1-.59*t);
        if(y>=p.floor-size)continue;
        c.globalAlpha=(.58+.42*p.power)*fade*min(1,10*t);
        if(p.mist){
          const angle=Math.atan2(p.dy,p.dx);
          veil(c,p.side===1?1:0,x,y,(17+17*t)*p.scale,(8+9*t)*p.scale,angle+p.spin*.062*t,.34+.21*p.power);
        }
        if(p.streak){
          const len=(16+32*p.power)*p.scale*sin(PI*min(1,t/.67));
          const span=p.dy<0?min(len,(p.floor-y)/-p.dy):len;
          stroke(c,x,y,-p.dx*span,-p.dy*span,p.side*span*.058,size*1.15,p.light?ivory:grit);
        }else if(p.light){
          mote(c,x,y,size,1);
        }else{
          ellipse(c,x,y,size*1.13,size*(.34+.4*Math.abs(cos(t*p.spin))),grit,null,0,p.spin*t);
        }
      }
      c.globalAlpha=1;
    }
  }
  function skid(c,g){
    const scale=dustScale[g.form];
    c.save();c.translate(g.playerX+motionOffset-18,g.y);c.scale(scale,scale);
    for(let i=0;i<7;i++){
      const u=(g.time*3.8+i/7)%1,r=1-u;
      const x=-u*69,y=-2.6-(i%3)*u*8;
      c.globalAlpha=g.slideBlend*min(1,r*2.2);
      veil(c,i%3,x,y,13+u*19,5+u*10,.22,.71);
      if(i%2===0)mote(c,x,y-3,2.2*r,.9);
      else stroke(c,x,y,-r*18,-2,.1,1.9*r,grit);
    }
    c.restore();
  }
  function contact(e,g,velocity,roll){
    const jump=e.name==='jump',surface=g.platform;
    const power=jump?.53+.29*g.weight/100:
      clamp((g.impact-.16)*.68+max(0,velocity-405)*.0005+(g.diving?.09:0),0,1);
    e.power=power;
    // The dust opens over the first 70 ms. Lead it by that much travel,
    // but keep late takeoffs pinned to the last solid point on the roof.
    const lead=min(18,g.speed*.07);
    e.x=clamp(g.x+motionOffset+lead,surface.x+2,surface.right-2);
    e.y=surface.y;
    e.duration=jump?.564:.51+.26*power;
    e.birth=g.time;
    // Separate timing for the expanding pressure front and the slower
    // rotating fragments. Heavy contact lifts more grit and carries it farther.
    const n=(jump?16:20)+Math.round(16*power);
    for(let i=0;i<n;i++){
      const side=jump?(i%5===0?1:-1):i%2?1:-1;
      const light=i%7<4;
      e.bits.push({side,light,start:roll(5,26),delay:roll(0,.052),
        vx:roll(56,302)*(1+.45*power)*(jump&&side>0?.51:1),
        vy:roll(65,217)*(1+.5*power),angle:roll(-PI,PI),spin:roll(-6,6),
        life:roll(.54,1),radius:roll(.76,light?3.38:3.27)*(.77+power*.45)});
    }
    e.dust=[];
    for(let i=0;i<(jump?9:14);i++){
      const side=jump?(i%4===3?1:-1):i%2?1:-1;
      e.dust.push({side,kind:i%3,span:roll(26,88)*(jump&&side>0?.31:1),
        height:roll(13,48),size:roll(19,37),roll:roll(-.54,.54),life:roll(.59,1)});
    }
  }
  function dust(c,e){
    const jump=e.name==='jump',k=e.power,t=e.age,sec=t*e.duration;
    const strength=.64+.7*k;
    // Push the landing dust toward the two paws, 28 units either side
    // of the center, so smaller puffs stay visible past the belly.
    const paw=jump?0:28*smooth(sec/.08)/e.scale;
    const wash=1-smooth(sec/.29);
    if(wash>0){
      const reach=(24+72*smooth(sec/.16))*strength;
      veil(c,0,jump?-reach*.41:0,-3,reach,11*strength,0,.56*wash);
      veil(c,2,0,-4,reach*.77,16*strength,0,.85*wash);
    }
    // Dust initially hugs the contact plane. Drag catches the base of the
    // cloud while the warmer top shears off and drifts upwards.
    for(const p of e.dust){
      const f=t/p.life;
      if(f>=1)continue;
      const billow=1-(1-f)**3,spread=1-(1-f)**5;
      const x=p.side*(paw+12+p.span*spread*strength)+f*(jump?-8:9);
      const rx=p.size*(.53+.64*billow)*strength;
      const ry=p.size*(.17+.71*billow)*strength;
      const y=-ry*.71-p.height*f*strength;
      veil(c,p.kind,x,y,rx,ry,p.roll*billow-p.side*.15,(.79+.13*k)*(1-smooth(f)));
    }
    if(sec<.25){
      const u=sec/.25;
      const puff=1-u*u;
      const width=(38+78*(1-(1-u)**3))*strength;
      veil(c,2,jump?-23:0,-4-7*u,width,9+20*u,0,.86*puff);
      if(!jump&&k>.5)M.glow(c,0,-5,72*strength,ivory,.67*puff);
    }
    if(sec<.14){
      const s=sec/.14,a=(1-s)**2;
      const width=(31+83*(1-a))*strength;
      for(const dir of [-1,1]){
        const reach=width*dir*(jump&&dir>0?.38:1);
        stroke(c,0,-1,reach,-2*strength,dir*2,7*a*strength,ivory);
        if(!jump&&k>.49){
          stroke(c,dir*14,-2,reach*.61,-23*k,dir*6,5*a*k,ivory);
          stroke(c,dir*21,-3,reach*.82,-7*k,dir*3,3.2*a*k,grit);
        }
      }
    }
    const opacity=c.globalAlpha;
    for(const p of e.bits){
      const a=sec-p.delay;
      if(a<0)continue;
      const f=a/(e.duration*p.life);
      if(f>=1)continue;
      const x=p.side*(paw+p.start+p.vx*a*(1-.48*f))+sin(p.spin*f)*f*7;
      const r=p.radius*(1-.72*f*f);
      c.globalAlpha=opacity*(1-smooth((f-.51)/.49));
      if(p.light){
        // Luminous dust hangs in the air longer than the grains that bounce.
        const y=-p.vy*a/(1+1.74*a)-4+sin(p.angle+f*6)*5*f;
        mote(c,x,y,r,.98);
      }else{
        const bounce=p.vy/518,first=a<bounce;
        const dt=first?a:a-bounce,vy=p.vy*(first?1:.29);
        const y=dt*(518*dt-vy);
        if(y>0)continue;
        const angle=p.angle+p.spin*f;
        const stretch=1+1.16*(1-smooth(a/.107));
        ellipse(c,x,y-r,r*stretch,r*(.38+.44*Math.abs(cos(angle))),grit,null,0,
          M.mix(Math.atan2(-p.vy,p.vx*p.side),angle,smooth(a/.161)));
      }
    }
    c.globalAlpha=opacity;
  }
  function ledge(c,e){
    const t=e.age;
    veil(c,1,-2,-3-t*13,10+17*t,5+13*t,-.46,.82*(1-t));
    for(const p of e.bits){
      const x=p.speed*t,y=80*t*t-p.lift*t;
      const r=p.radius*(1-t*t);
      if(p.light)mote(c,x,y-r-29*t,r,.87);
      else ellipse(c,x,y-r,r*1.24,r*.77,grit,null,0,t*p.turn);
    }
  }
  function hit(e,g,f,roll){
    const smash=e.name==='smash';
    e.scale=formScale[g.form];
    e.x=f.x;e.y=f.y-min(20,f.h*.61);e.base=f.y-e.y;
    e.duration=smash?.44:.52;e.birth=g.time;e.hit=true;
    e.value=f.loss||0;e.label=true;
    // Shards are thrown ahead when breaking through an obstacle. A
    // stumble throws chips back toward the runner and spills real snacks.
    for(let i=0;i<(smash?13:9);i++){
      const direction=i%4===0?-1:1;
      const vx=direction*roll(65,smash?360:240);
      e.bits.push({vx,lift:roll(72,smash?284:226),size:roll(2.2,5.2),
        turn:roll(-6,6),color:i%3===0?red:i%3===1?grit:ivory,chip:i%2===0});
    }
  }
  function shards(c,e){
    const t=e.age,u=t*e.duration;
    c.save();c.scale(dustSize,dustSize);
    veil(c,0,17*t,-36*t,45+50*t,28+36*t,-.46,.79*(1-t));
    veil(c,2,32*t,-12*t,35+35*t,29+18*t,.25,.72*(1-t));
    c.restore();
    for(const p of e.bits){
      const y=u*(678*u-p.lift);
      if(y*e.scale>=e.base)continue;
      const size=p.size*(1-t*t);
      c.save();c.translate(p.vx*u*(1-.28*t),y);c.rotate(p.turn*t);c.scale(size,size);
      shape(c,p.chip?'M-1.63 -.43L.25 -.64L1.38 .6L-.62 .29Z':'M-1 -.31L.83 -.76L-.22 1Z',
        p.color,p.color===ivory?grit:ivory,.25);
      c.restore();
    }
    for(let i=0;i<e.value;i++){
      const a=t*(.85+.08*i);
      pebble(c,-a*(20+i*20),a*(-183+24*i+198*a),1,a*6);
    }
  }
  // The fracture flares out from the broken obstacle behind the cat.
  function strike(c,e){
    const t=e.age*e.duration/.149;
    if(t>=1)return;
    const smash=e.name==='smash',s=1-t;
    c.save();c.translate(12,4);
    c.globalAlpha=min(1,3*s);
    const len=(smash?88:75)*(.48+.52*(1-s*s));
    for(let i=0;i<6;i++){
      const a=-1.07+i*.26;
      const reach=([.67,1,.38,.84,.51,.29][i])*len;
      const d=2+t*31,w=(i%2?8:4)*s;
      const x=d*cos(a),y=d*sin(a),dx=reach*cos(a),dy=reach*sin(a);
      stroke(c,x,y,dx,dy,-2,w*2,ivory);
      stroke(c,x,y,dx*.92,dy*.92,-2,w,i%2||smash?grit:red);
    }
    mote(c,0,0,7*s,.9);
    c.restore();
  }
  function spray(c,e){
    const t=e.age,r=1-t,u=1-r*r,can=e.name==='can';
    if(t<.56){
      M.glow(c,0,0,can?63:39,ivory,.89*(1-t/.56));
      burst(c,can?10:7,can?51:31,t/.56,e.spin,red);
    }
    for(const p of e.bits){
      const x=p.vx*u,y=p.vy*u+t*t*14-7*t;
      const k=p.size*min(1,t*7+.45)*(1-t*t);
      if(p.spark)star(c,x,y,k,p.color,p.turn*t);
      else{
        c.save();c.translate(x,y);c.rotate(p.turn*t);c.scale(k,k);
        shape(c,'M-.82 -.29L.62 -.61L.78 .27L-.49 .72Z',p.color,p.color===ivory?ink:ivory,.19);
        c.restore();
      }
    }
  }
  class Flair{
    constructor(reduced){this.reduced=reduced;this.reset();}
    reset(){
      this.air=new Wake();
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
      const e={name,x:g.x,y:g.y,duration:.38,age:0,power:1,bits:[],spin:rng()*PI,
        scale:dustScale[g.form]};
      switch(name){
        case 'bump':case 'smash':
          this.shake(name==='bump'?1.09:.64);
          this.red=name==='bump'?1:0;
          hit(e,g,f,roll);
          break;
        case 'eat':case 'can':{
          const can=name==='can';
          e.x=f.x;e.y=f.y;e.spray=true;e.label=true;
          e.duration=can?.59:.376;
          e.value=f.points??(can?5:1);this.pulse=1;this.glint=can?1:.38+.11*e.value;
          if(!can&&this.lastBite&&this.lastBite.age<.67){
            this.lastBite.label=false;
            e.value+=this.lastBite.value;
          }
          this.lastBite=can?null:e;
          const count=can?17:9;
          for(let i=0;i<count;i++){
            const a=e.spin+i*PI*2/count,dist=roll(.48,1.06)*(can?67:44);
            e.bits.push({vx:cos(a)*dist,vy:sin(a)*dist*.87-14,
              size:roll(3.2,can?10.1:6.94),spark:i%2===0,
              color:i%4===0?red:i%3===0?ivory:ink,turn:roll(-3.84,3.84)});
          }
          break;
        }
        case 'edge':
          e.x=g.platform.right;e.y=g.platform.y;e.birth=g.time;e.duration=.36;
          for(let i=0;i<9;i++)e.bits.push({speed:roll(6,42),lift:roll(6,55),
            radius:roll(1,2.5),turn:roll(-4,5),light:i%3===0});
          break;
        case 'land':case 'jump':
          contact(e,g,f,roll);
          if(name==='land')this.shake(g.impact);
          break;
        case 'paw':if(f%2)return;e.x+=motionOffset-5;e.duration=.167;break;
        case 'slide':if(g.landing>.235)return;e.x+=motionOffset-2;e.duration=.254;break;
        case 'change':case 'won':
          // The game resolves a form change after the landing on the same tick.
          if(name==='change')for(const contact of this.events){
            if(contact.name==='land'&&contact.birth===g.time)contact.scale=e.scale;
          }
          this.glint=1;e.duration=name==='change'?.452:.69;break;
        default:return;
      }
      if(this.events.length>=24)this.events.shift();
      this.events.push(e);
    }
    trace(g){
      if(this.reduced.matches)return;
      this.air.step(g);
      // The rear paws pass the lip just after the body. A jump from the
      // same spot already has a kick, so only shed grit on a walk-off.
      if(!g.roof&&!g.launched&&g.flight>=.08&&g.flight-M.STEP<.08&&
         (g.lastRoof||g.runway)&&g.state==='running')this.event('edge',g);
    }
    tick(dt,g){
      this.pulse=max(0,this.pulse-dt*4);this.red=max(0,this.red-2.21*dt);
      this.glint=max(0,this.glint-dt*2.8);
      this.shakeAge+=dt;
      const time=this.shakeAge;
      const amp=this.reduced.matches?0:max(0,1-time/(.168+.063*this.impact))**2;
      const strength=amp*(.41*this.impact+1.76*this.impact*this.impact);
      this.shift=strength*cos(time*74.8);
      this.shiftX=strength*.41*sin(time*97.5);
      for(let i=this.events.length-1;i>=0;i--){
        const e=this.events[i];
        // A contact may occur partway through a rendered frame.
        if(e.birth!==undefined&&g.state==='running')e.age=(g.time-e.birth)/e.duration;
        else e.age+=dt/e.duration;
        if(e.age>=1)this.events.splice(i,1);
      }
    }
    paint(c,g,front){
      if(this.reduced.matches)return;
      if(!front&&g.state==='running'){
        prepare();this.air.paint(c,g);
        if(g.roof&&g.slideBlend>.16&&g.landing<.132)skid(c,g);
      }
      for(const e of this.events){
        if(front){
          if(e.label&&e.value){
            const bump=e.name==='bump';
            const t=e.age,u=1-(1-t)**2;
            const x=e.x-g.camera+16+e.duration*g.speed*t*.77;
            const y=Math.min(e.y-24-27*u,g.y-53-g.form*(bump?13:4));
            c.save();c.globalAlpha=min(1,(1-t)*2.8);
            floating(c,x,y,(bump?'−':'+')+e.value,bump||e.value>=5?red:ink,t);
            c.restore();
          }
          continue;
        }
        const t=e.age,r=1-t;
        c.save();c.translate(e.x-g.camera,e.y);c.globalAlpha=min(1,r*2.6);
        if(!e.spray&&e.name!=='change'&&e.name!=='won')c.scale(e.scale,e.scale);
        if(e.spray)spray(c,e);
        else if(e.hit){shards(c,e);strike(c,e);}
        else if(e.name==='edge')ledge(c,e);
        else if(e.name==='jump'||e.name==='land')dust(c,e);
        else if(e.name==='paw'||e.name==='slide'){
          const size=e.name==='paw'?3.45:7.9;
          veil(c,1,-12*t,-size*(.4+t*1.45),size*(2.3+1.95*t),size*(1+1.55*t),.19,.87*r);
          mote(c,-7-23*t,-2-13*t,2*r,.82);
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
