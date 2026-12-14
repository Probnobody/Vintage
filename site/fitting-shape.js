// The values below are image widths in pixels, never inches or clothing sizes.
const limit = (v,lo,hi) => Math.max(lo,Math.min(v,hi));
const median = values => values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
const good = p => p && p.score>.27 && Number.isFinite(p.x+p.y);
const N = 256;

// Measure the visible garment across several rows. Exclude bare arms. When a
// sleeve joins the torso, stop near the inside of the arm, using elbow location.
function widthAt(body,mask,level) {
  const {neck,waist,points,span,torso,w,h}=body;
  const rows=[];
  for(let offset=-4;offset<=4;offset++) {
    const t=level+offset*.017;
    const cx=neck.x+(waist.x-neck.x)*t, cy=neck.y+torso*t;
    const y=Math.floor(cy*N/h), x=Math.floor(cx*N/w);
    if(y<0 || y>=N || mask[y*N+x]!==4) continue;
    const sides=[];
    for(const sign of [-1,1]) {
      let end=x;
      while(end+sign>=0 && end+sign<N && mask[y*N+end+sign]===4) end+=sign;
      if(end===0 || end===N-1) break;
      let radius=Math.abs(end-x)*w/N+w/N/2;
      const index=(points[5].x<points[6].x)===(sign===-1)?5:6;
      const shoulder=points[index], elbow=points[index+2], wrist=points[index+4];
      if(good(elbow) && elbow.y>shoulder.y+.2*torso) {
        const lower=cy>elbow.y && good(wrist) && wrist.y>elbow.y+.15*torso;
        const [a,b]=lower?[elbow,wrist]:[shoulder,elbow];
        const arm=sign*(a.x+(b.x-a.x)*limit((cy-a.y)/(b.y-a.y),0,1)-cx);
        if(arm>.42*span && cy<=b.y+.05*torso && radius>arm) radius=arm-.095*span;
      }
      sides.push(radius);
    }
    if(sides.length===2 && Math.min(...sides)>.27*span &&
        Math.max(...sides)<1.02*span && Math.max(...sides)<Math.min(...sides)*1.65) {
      rows.push(sides[0]+sides[1]);
    }
  }
  return rows.length>=4 ? median(rows) : null;
}

export function proportions(body,mask) {
  const {points,span,waist,torso,shoulders,hips}=body;
  if(!shoulders || !hips || waist.y-body.neck.y<span*.65) return {};
  const knee=[points[13],points[14]], ankle=[points[15],points[16]];
  const bent=knee.some((p,i)=>good(p) && (p.y<waist.y+torso*.28 || Math.abs(points[11+i].x-p.x)>span*.75));
  let leg;
  if(!bent && ankle.every(good) && knee.every(good) &&
      ankle.every((p,i)=>p.y>knee[i].y+torso*.22 && p.y<=body.h)) {
    leg=(ankle[0].y+ankle[1].y)/2-waist.y;
    leg=limit(leg,torso*.95,torso*2.45);
  }
  if(mask?.length!==N*N) return {leg,bent};
  const chest=widthAt(body,mask,.32), middle=widthAt(body,mask,.61), hip=widthAt(body,mask,1.01);
  if([chest,middle,hip].filter(Boolean).length<2) return {leg,bent};
  // Keep the fullness and ease of each cut. Never treat the outside of a
  // loose garment as an exact measurement of the person underneath it.
  const profile={
    chest:limit(chest || span,.72*span,1.56*span),
    middle:limit(middle || (chest || span)*.93,.62*span,1.58*span),
    hip:limit(hip || body.breadth*1.18,.8*span,1.8*span)
  };
  return {profile,leg,bent};
}

// Restore the original face, hair, hands and raised forearms over fabric.
// Limit skin pixels to the limb corridors so a bare torso stays behind a top.
export function foreground(photo,body,mask) {
  if(mask?.length!==N*N || !body.shoulders) return null;
  const {points,neck,waist,span,torso,w,h}=body;
  const arms=[];
  for(const index of [7,8]) {
    const a=points[index], b=points[index+2];
    if(good(a) && good(b)) arms.push({a,b,raised:b.y<a.y+torso*.14});
  }
  const small=document.createElement("canvas");
  small.width=small.height=N;
  const ctx=small.getContext("2d"), pixels=ctx.createImageData(N,N);
  const forearms=ctx.createImageData(N,N);
  for(let i=0;i<mask.length;i++) {
    const label=mask[i];
    if(!label || label===4) continue;
    const x=(i%N+.5)*w/N, y=(Math.floor(i/N)+.5)*h/N;
    let keep=(label===1 || label===3) && y<waist.y;
    if(label===2 || label===5) for(const {a,b,raised} of arms) {
      const dx=b.x-a.x, dy=b.y-a.y;
      const t=limit(((x-a.x)*dx+(y-a.y)*dy)/Math.max(1,dx*dx+dy*dy),0,1.48);
      const radius=span*(t>=1?.15:.13);
      if(Math.hypot(x-a.x-dx*t,y-a.y-dy*t)<radius &&
         (raised || Math.abs(x-waist.x)>.32*span) && y>neck.y-.56*span) {
        if(raised || y>=b.y) keep=true;
        else forearms.data[4*i+3]=255;
      }
    }
    if(keep) pixels.data[4*i+3]=255;
  }
  function overlay(data) {
    ctx.putImageData(data,0,0);
    const layer=document.createElement("canvas");
    layer.width=w; layer.height=h;
    const g=layer.getContext("2d");
    g.drawImage(small,0,0,w,h);
    g.globalCompositeOperation="source-in";
    g.drawImage(photo,0,0);
    return layer;
  }
  return {hands:overlay(pixels), forearms:overlay(forearms)};
}
