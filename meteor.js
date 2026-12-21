'use strict';
(function(){
  function create(mode,time,w,h,rng){
    const angle=mode==='watch'?Math.PI*.77:rng()*Math.PI*2;
    return {mode,angle,start:time,duration:.85+rng()*.85,offset:mode==='watch'?0:25+rng()*65,
      length:mode==='watch'?w*(.32+rng()*.48):55+rng()*140,
      x:mode==='watch'?w*(.3+rng()*.95):w*.38,y:mode==='watch'?h*(.02+rng()*.45):h*.22,
      bright:.55+rng()*.45};
  }
  function position(m,time){
    const p=Math.max(0,Math.min(1,(time-m.start)/m.duration));const length=m.offset+p*m.length;
    const tail=Math.max(m.offset,length-(m.mode==='watch'?58:35));
    return {x:m.x+Math.cos(m.angle)*length,y:m.y+Math.sin(m.angle)*length,
      tx:m.x+Math.cos(m.angle)*tail,ty:m.y+Math.sin(m.angle)*tail,alpha:Math.sin(p*Math.PI)*m.bright};
  }
  window.CosmosMeteor={create,position};
})();
