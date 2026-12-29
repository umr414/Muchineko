/* Three print values and a single vermilion accent. Both the asset compiler
   and the Canvas renderer use this ramp. Only the player can reach #ffffff. */
(function(root) {
  'use strict';
  const ink='#111111',mid='#85898b',paper='#f0eadd',red='#dc3024',fur='#ffffff';
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const [black,stone,light]=[ink,mid,paper].map(rgb);
  const blend=(a,b,n)=>a.map((v,i)=>Math.round(v+(b[i]-v)*n));
  const ramp=Array.from({length:257},(_,i)=>i<128?blend(black,stone,i/128):blend(stone,light,(i-128)/128));
  const hex=ramp.map(row=>'#'+row.map(n=>n.toString(16).padStart(2,'0')).join(''));
  const index=t=>Math.max(0,Math.min(256,Math.round(t*256)));
  const tone=t=>hex[index(t)];
  const channels=t=>ramp[index(t)];
  const alpha=(t,a)=>'rgba('+channels(t).join(',')+','+a+')';
  const palette={ink,mid,paper,red,fur,tone,channels,alpha};
  if(typeof module!=='undefined')module.exports=palette;
  else root.Muchi.palette=palette;
})(typeof window!=='undefined'?window:globalThis);
