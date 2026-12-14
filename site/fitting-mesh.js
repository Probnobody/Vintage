import { proportions } from "./fitting-shape.js";
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mid = (a,b) => ({x:(a.x+b.x)/2, y:(a.y+b.y)/2});
const distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
const tilt = (a,b) => Math.atan2(b.y-a.y,b.x-a.x);
const visible = p => !!p && p.score > .27 && Number.isFinite(p.x+p.y);
const pair = (a,b) => visible(a) && visible(b) && distance(a,b) > 1;
const leftFirst = (a,b) => a.x < b.x ? [a,b] : [b,a];

// MoveNet web returns y,x,score in the letterboxed square, in COCO order.
export function landmarks(tensor, w, h) {
  const side = Math.max(w,h);
  if (!tensor || tensor.length !== 51) return [];
  return Array.from({length:17}, (_,i) => ({
    x: tensor[3*i+1]*side - (side-w)/2,
    y: tensor[3*i]*side - (side-h)/2,
    score: tensor[3*i+2]
  }));
}

export function frame(points,w,h,mask) {
  const shoulders = pair(points[5],points[6]);
  const eyes = pair(points[1],points[2]);
  const [a,b] = shoulders ? leftFirst(points[5],points[6]) : [];
  const [e,f] = eyes ? leftFirst(points[1],points[2]) : [];
  const span = shoulders ? distance(a,b) : Math.min(w*.51, h*.18);
  const neck = shoulders ? mid(a,b) : {x:w*.5,y:h*.22};
  const hips = pair(points[11],points[12]);
  const [c,d] = hips ? leftFirst(points[11],points[12]) : [];
  const waist = hips ? mid(c,d) : {x:neck.x,y:neck.y+span*1.48};
  const torso = clamp(distance(neck,waist), span*.84, span*2.35);
  const breadth = hips ? clamp(distance(c,d)*1.49,span*.73,span*1.65) : span;
  const face = eyes ? mid(e,f) : {x:neck.x,y:neck.y-.65*span};
  const faceWidth = eyes ? clamp(distance(e,f)*2.95,w*.035,w*.96) : span*.58;
  const body={points, shoulders, eyes, hips, neck, waist, span, torso, breadth, face, faceWidth,
    shoulderAngle: shoulders ? clamp(tilt(a,b),-.45,.45) : 0,
    hipAngle: hips ? clamp(tilt(c,d),-.35,.35) : 0,
    eyeAngle: eyes ? tilt(e,f) : 0, w, h};
  return Object.assign(body,proportions(body,mask));
}

export function placement(item,body,aspect) {
  const {slot, width, length, offset} = item;
  const {face,faceWidth,waist,neck,torso,span,breadth,points,eyeAngle,shoulderAngle,hipAngle} = body;
  const flat = (point,w,dy,angle=0) => ({x:point.x,y:point.y+dy,w,h:w/aspect,angle});
  if (slot === "eyes") return flat(face, faceWidth, item.id === "SEB9EC9E5" ? -faceWidth*.12 : 0, eyeAngle);
  if (slot === "hat") return flat(face,faceWidth*1.96,-faceWidth*.65,eyeAngle);
  if (slot === "earrings") return flat(face,faceWidth*.88,faceWidth*.23,eyeAngle);
  if (slot === "necklace") return flat(neck,span*width,span*.17,shoulderAngle);
  if (slot === "bag") return flat(visible(points[9]) ? points[9] : {x:waist.x+.7*span,y:waist.y},span*width,.36*span);
  if (slot === "shoe" || slot === "pair") {
    const ankles = pair(points[15],points[16]);
    const point = ankles ? (slot === "pair" ? mid(points[15],points[16]) : points[16]) : {x:waist.x, y:waist.y+1.54*torso};
    return flat(point,span*width,.17*span);
  }
  const bottom = slot === "bottom";
  const origin = bottom ? waist : neck;
  const angle = bottom ? hipAngle : shoulderAngle;
  const dy = (offset+length/2)*torso;
  return {x:origin.x-Math.sin(angle)*dy, y:origin.y+Math.cos(angle)*dy,
    w:width*(bottom ? breadth : span),h:length*torso,angle};
}

// Each row describes a horizontal section of the source flat-lay. Fractions
// locate the left and right edges in the photo. Width is in shoulder spans.
// The last column gives the fraction of the span occupied by sleeve on each
// side. Extra rows compensate for asymmetry in the photographs.
const sections = {
  "paul-harris": [
    [0,.34,.56,.39], [.075,.24,.71,.96], [.15,.12,.82,1.4,.2],
    [.35,.07,.88,1.52,.27], [.6,.05,.93,1.55,.29], [.84,.02,.98,1.64,.27], [1,0,1,1.72,.25]
  ],
  bailey: [
    [0,.4,.53,.35], [.08,.33,.62,.75], [.17,.2,.75,1.36,.2],
    [.35,.15,.82,1.54,.26], [.58,.08,.92,1.6,.27,.24,.78,.22,.79], [.83,0,1,1.73,.28,.25,.75,.13,.87], [1,0,1,1.72,.26,.25,.75,.13,.87]
  ],
  jantzen: [
    [0,.47,.6,.35], [.09,.39,.67,.8], [.18,.3,.76,1.4,.19],
    [.4,.16,.86,1.52,.27,.29,.72], [.6,.05,.94,1.65,.28,.29,.71,.22,.74], [.84,0,1,1.75,.29,.28,.72,.12,.87], [1,0,1,1.78,.25,.28,.72,.12,.87]
  ],
  "karin-stevens": [
    [0,.45,.6,.35], [.13,.33,.72,1.12,.14], [.22,.28,.78,1.4,.25],
    [.5,.14,.88,1.55,.27,.33,.73], [.8,0,.98,1.7,.26,.33,.75,.16,.83], [1,0,1,1.78,.25,.33,.75,.16,.83]
  ],
  "pierre-cardin": [
    [0,.39,.59,.35], [.12,.25,.75,1.2,.11], [.22,.03,.9,1.55,.27],
    [.44,.04,.94,1.68,.25], [.55,.21,.73,1.18], [.91,.2,.72,1.34], [1,.2,.72,1.34]
  ],
  "zara-midi": [
    [0,.36,.73,.46], [.075,.28,.79,1.31,.2], [.19,.19,.86,1.53,.26,.34,.72],
    [.31,.07,.97,1.55,.27,.35,.72,.23,.79], [.43,0,1,1.8,.26,.34,.75,.13,.88], [.49,0,1,1.82,.25,.33,.76,.13,.88],
    [.73,0,1,1.84,.25,.33,.78,.13,.88], [1,0,1,1.9,.25,.35,.86,.13,.92]
  ],
  "zara-floral": [
    [0,.4,.64,.53], [.13,.08,.92,1.28], [.3,.16,.81,1.07],
    [.43,.24,.75,1], [.64,.15,.87,1.41], [1,0,1,1.73]
  ],
  "zara-knit": [
    [0,.25,.67,.41], [.12,.16,.94,.85], [.18,0,1,1.06],
    [.45,.06,.98,1], [.75,.11,.98,.98], [1,.17,.95,1.14]
  ],
  "wide-leg": [[0,.08,.91,1.055], [.21,.06,.93,1.29], [.34,.04,.945,1.39], [.46,.03,.96,1.43], [.64,.018,.972,1.49], [.80,.01,.98,1.53], [1,0,1,1.59]],
  polka: [[0,.3,.74,.98], [.24,.19,.83,1.22], [.5,.08,.92,1.41], [1,0,1,1.57]],
  denim: [[0,.2,.83,1.02], [.33,.12,.9,1.29], [.67,.03,.97,1.43], [1,0,1,1.46]],
  "zara-stripe": [[0,.24,.85,1.05], [.27,.15,.89,1.26], [.54,.07,.93,1.38], [1,0,1,1.45]],
  "rachel-roy": [[0,.15,.83,1], [.44,.05,.93,1.3], [1,0,1,1.42]],
  ugg: [[0,.19,.9,1.04], [.27,.06,.97,1.36], [.6,.02,.99,1.34], [1,.09,.93,1.2]],
  pendleton: [[0,.13,.83,1], [.27,.03,.94,1.3], [.6,0,1,1.34], [1,0,1,1.37]],
  wilsons: [[0,.15,.91,1], [.28,.05,.99,1.29], [.6,.03,.99,1.32], [1,0,1,1.28]]
};

// Interpolate independent widths through the actual garment section heights.
// Section factors preserve the original cut, including flared hems.
export function rowWidth(body,item,level) {
  const {span,breadth,profile}=body;
  const curve=(chest,waist,hips)=>{
    if(level<=.30) return span+(chest-span)*clamp(level/.30,0,1);
    if(level<=.61) return chest+(waist-chest)*(level-.30)/.31;
    return waist+(hips-waist)*clamp((level-.61)/.39,0,1);
  };
  const fallback=t=>span+(breadth-span)*t;
  const chest=profile ? profile.chest*1.04 : fallback(.30);
  const waist=profile ? profile.middle*1.075 : fallback(.61);
  const hips=profile ? profile.hip*.855 : breadth;
  return curve(chest*(item.chest??100)/100,waist*(item.waist??100)/100,hips*(item.hips??100)/100);
}

export function rowHeight(body,item,v) {
  const bottom=item.slot==="bottom";
  const top=(bottom?body.waist.y:body.neck.y)+body.torso*item.offset;
  let y=top+body.torso*v*item.length;
  if(body.leg && (bottom || item.slot==="dress") && y>body.waist.y) {
    const factor=item.id==="wide-leg" ? .96/(item.offset+item.length) : .62;
    y=body.waist.y+(y-body.waist.y)*body.leg*factor/body.torso;
  }
  return top+(y-top)*(item.drop??100)/100;
}

function anchors(item,body,section) {
  const [v,left,right,width,sleeve=0,lBody,rBody,lArm=lBody,rArm=rBody]=section;
  const {points,neck,waist,span,torso}=body;
  const bottom=item.slot==="bottom";
  const drop=item.offset+v*item.length;
  const level=bottom ? 1+drop : drop;
  const t=clamp(level,0,1);
  const y=rowHeight(body,item,v);
  const center=neck.x+(waist.x-neck.x)*t;
  const angle=body.shoulderAngle*(1-t)+body.hipAngle*t;
  const unit=rowWidth(body,item,level);
  const half=unit*width/2;
  // Split the two denim panels along the photographed inseam, only below
  // the rise. The gap opens gradually with the distance between the ankles.
  const split=item.id==="wide-leg" && !!body.leg;
  const seamX = split ? ({.34:.455,.46:.46,.64:.495,.80:.523,1:.526})[v] : null;
  const middle=seamX ?? (lBody ? (lBody+rBody)/2 : (left+right)/2);
  const gap=split ? clamp((Math.abs(points[15].x-points[16].x)-span*.33)*.16,0,.105*span) *
    clamp((v-.36)/.55,0,1) : 0;
  const sourceHalf=(right-left)/2;
  const row=[];
  // Use the actual arm positions when the wrists and elbows are visible.
  // Fade the bend near the shoulder seam to preserve the collar and print.
  for(const sign of [-1,1]) {
    const side=(sign===-1)===(points[5]?.x<points[6]?.x) ? 0 : 1;
    const shoulder=points[5+side], elbow=points[7+side], wrist=points[9+side];
    let shift=0;
    if (sleeve && drop<1.15 && body.shoulders && pair(elbow,wrist)) {
      const [a,b]=y<elbow.y || wrist.y<=elbow.y+.14*torso ? [shoulder,elbow] : [elbow,wrist];
      const f=clamp((y-a.y)/Math.max(1,b.y-a.y),0,1);
      shift=clamp(a.x+(b.x-a.x)*f-center-sign*(half-unit*sleeve/2),-.46*span,.46*span)*clamp(drop*2.6,0,1);
    }
    const fade=item.id==="wide-leg" ? clamp((v-.4)*2,0,1) : 0;
    const ankle=points[15+side];
    const leg=fade && visible(ankle) && body.leg ? clamp(ankle.x-center-sign*.36*span,-.21*span,.21*span)*fade : 0;
    const seam=sleeve ? clamp(1-2*sleeve/width,.46,.87) : .62;
    const inner=sign<0 ? lBody : rBody;
    const arm=sign<0 ? lArm : rArm;
    const edge=sign<0 ? left : right;
    const seamU=inner ?? middle+sign*seam*sourceHalf;
    // Bring the open space between a sleeve and bodice down to a fine seam.
    const sleeveU=arm ?? seamU;
    const out=sign<0 ? -.02 : 1.02;
    const knots=[
      [0,0,middle],[seam,0,seamU],[seam+.012,.12,sleeveU+sign*.001],
      [(1+seam)/2,.84,(sleeveU+edge)/2],[1,1,edge],
      [1+Math.abs(out-edge)/sourceHalf,1,out]
    ];
    for(const [ratio,weight,u] of knots) {
      if(sign===1 && !ratio && !split) continue;
      const dx=sign*(ratio*half+gap*Math.max(0,1-ratio));
      row.push({u,v,x:center+dx+shift*weight+leg*Math.min(1,2*ratio), y:y+angle*dx});
    }
  }
  return row.slice(0,6).reverse().concat(row.slice(6));
}

// Draw a continuous piecewise-affine fabric surface from the actual photo.
// A subpixel overlap prevents bright seams where two triangles share an edge.
function triangle(ctx, img, a,b,c) {
  const x1=b.x-a.x, y1=b.y-a.y, x2=c.x-a.x, y2=c.y-a.y;
  const u1=b.u-a.u, v1=b.v-a.v, u2=c.u-a.u, v2=c.v-a.v;
  const det=u1*v2-v1*u2;
  if (Math.abs(det)<.0001) return;
  const A=(x1*v2-x2*v1)/det, B=(y1*v2-y2*v1)/det;
  const C=(x2*u1-x1*u2)/det, D=(y2*u1-y1*u2)/det;
  const cx=(a.x+b.x+c.x)/3, cy=(a.y+b.y+c.y)/3;
  ctx.save();
  ctx.beginPath();
  for (const pt of [a,b,c]) {
    const k=1+1.25/Math.max(1,Math.hypot(pt.x-cx,pt.y-cy));
    ctx.lineTo(cx+(pt.x-cx)*k,cy+(pt.y-cy)*k);
  }
  ctx.closePath();
  ctx.clip();
  ctx.transform(A,B,C,D,a.x-A*a.u-C*a.v,a.y-B*a.u-D*a.v);
  ctx.drawImage(img,0,0);
  ctx.restore();
}

export function fabric(item,body,img) {
  const box=placement(item,body,img.width/img.height);
  const {x,y,w,h,angle}=box;
  const maxWidth=sections[item.id] ? Math.max(w,body.profile?.hip||0,body.span) : w;
  const layer=document.createElement("canvas");
  // Limit memory even with a tightly cropped portrait.
  layer.width=Math.min(2200,Math.ceil(2.18*maxWidth+.55*h));
  layer.height=Math.min(2400,Math.ceil(1.3*Math.max(h,sections[item.id]?rowHeight(body,item,1)-rowHeight(body,item,0):0)+.55*w));
  const ctx=layer.getContext("2d");
  // Center the offscreen buffer on the actual hem so length corrections stay visible.
  const pivotY=sections[item.id]?(rowHeight(body,item,0)+rowHeight(body,item,1))/2:y;
  ctx.translate(layer.width/2,layer.height/2);
  if (sections[item.id]) {
    ctx.translate(-x,-pivotY);
    let prev;
    for(const section of sections[item.id]) {
      const row=anchors(item,body,section).map(pt => ({...pt,u:pt.u*img.width,v:pt.v*img.height}));
      if(prev) for(let i=1;i<row.length;i++) {
        triangle(ctx,img,prev[i-1],prev[i],row[i]);
        triangle(ctx,img,prev[i-1],row[i],row[i-1]);
      }
      prev=row;
    }
  } else if (item.slot==="earrings") {
    ctx.rotate(angle);
    for(const side of [0,1]) {
      const size=w*.25;
      ctx.drawImage(img,side*img.width/2,0,img.width/2,img.height,(side-.5)*w-size/2,-size*.65,size,size*2/img.width*img.height);
    }
  } else {
    ctx.rotate(angle);
    ctx.drawImage(img,-w/2,-h/2,w,h);
  }
  return {layer,x,y:pivotY};
}
