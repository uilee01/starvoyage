'use strict';
(function () {
  const art = {};
  for (const name of ['zodiac-figures.png', 'constellation-figures.png']) {
    const image = new Image(); image.src = './assets/' + name; art[name] = image;
  }
  function positions(c, w, h, accurate, zoom, rotation) {
    let points;
    if (!accurate && c.artPoints) {
      const side = Math.min(w,h)-36;
      points = c.artPoints.map(([x,y])=>[(x-.5)*side,(y-.5)*side]);
    } else {
      const first = c.stars[0][1];
      const ras = c.stars.map(s=>first+((s[1]-first+36)%24)-12);
      const ra = ras.reduce((a,b)=>a+b,0)/ras.length;
      const dec = c.stars.reduce((a,s)=>a+s[2],0)/c.stars.length;
      const coords = c.stars.map((s,i)=>[-(ras[i]-ra)*15*Math.cos(dec*Math.PI/180),-(s[2]-dec)]);
      const scale = Math.min(w*.33/Math.max(1,...coords.map(p=>Math.abs(p[0]))),h*.31/Math.max(1,...coords.map(p=>Math.abs(p[1]))));
      points = coords.map(([x,y])=>[x*scale,y*scale]);
    }
    return points.map(([x,y],i)=>({x:w*.5+(x*Math.cos(rotation)-y*Math.sin(rotation))*zoom,y:h*.47+(x*Math.sin(rotation)+y*Math.cos(rotation))*zoom,star:c.stars[i]}));
  }
  function drawArt(ctx,c,w,h,zoom,rotation) {
    const isZodiac = c.zodiac, im = art[isZodiac?'zodiac-figures.png':'constellation-figures.png'];
    if (!im.complete || !im.naturalWidth) return;
    const columns = isZodiac?4:2, rows = isZodiac?3:2, i = c.artIndex || 0;
    const sw=im.naturalWidth/columns, sh=im.naturalHeight/rows, side=Math.min(w,h)-36;
    ctx.save(); ctx.translate(w*.5,h*.47); ctx.rotate(rotation); ctx.scale(zoom,zoom); ctx.globalAlpha=.62;
    ctx.drawImage(im,(i%columns)*sw,Math.floor(i/columns)*sh,sw,sh,-side/2,-side/2,side,side); ctx.restore();
  }
  window.CosmosStarChart={positions,drawArt};
})();
