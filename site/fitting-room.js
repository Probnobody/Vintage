import { foreground } from "./fitting-shape.js";
import { samplePose } from "./fitting-model.js";
import { pieces, looks, photos, sampleRack, combine, styleWith, sizeGuide, dimensions, compareDimension } from "./fitting-rack.js";
import { frame, landmarks, fabric, clamp } from "./fitting-mesh.js";

const $ = id => document.getElementById(id);
const canvas = $("preview"), ctx = canvas.getContext("2d");
const catalog = [...pieces, ...sampleRack(HNV_ITEMS)];
const byId = id => catalog.find(p => p.id === id);
const order = ["bottom","top","dress","jacket","necklace","hat","eyes","earrings","shoe","pair","bag"];
const storageKey = "hnv-fitting-looks-v1";
const url = p => p.ebay ? "https://www.ebay.com/itm/" + p.ebay : "storefront.html#item-" + p.id;
let manual=false, front=null, layering=false, styled=null, displayed=pieces[0];
let look = looks[0], category = "All", outfit = [], active = null, saved = [];
let base = null, body = null, own = false, before = false, job = 0, cancelPose, drag, messageTimer, opening = 0;

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(text, click, label) {
  const b = el("button", text);
  b.type = "button";
  b.onclick = click;
  if (label) b.setAttribute("aria-label", label);
  return b;
}
function image(src) {
  const img = new Image();
  img.alt = "";
  img.src = src;
  return img;
}
function pressed(btn, state) {
  btn.setAttribute("aria-pressed",String(state));
}
function announce(text, timeout = 0) {
  clearTimeout(messageTimer);
  $("status").textContent = text;
  $("status").hidden = !text;
  if (timeout) messageTimer = setTimeout(() => announce(""), timeout);
}

function feature(entry) {
  look = entry;
  const item = byId(entry.id);
  $("story").src = photos + look.photo + ".webp";
  $("story").alt = look.name + ". " + look.tip;
  $("look").textContent = look.name;
  $("feature").href = url(item);
  $("feature").textContent = item.name + " · " + item.size;
  [...$("edits").children].forEach((b,i) => pressed(b,looks[i] === entry));
}
for (const entry of looks) {
  const b = button("", () => feature(entry), entry.name);
  b.append(image(photos + entry.photo + ".webp"));
  $("edits").append(b);
}
feature(look);

function filter(value) {
  category = value;
  [...$("categories").children].forEach(b => pressed(b,b.textContent === value));
  const items = catalog.filter(p => value === "All" ? !!p.ebay : p.category === value);
  $("total").textContent = items.length + (value === "Samples" ? " samples" : " pieces");
  $("rack").replaceChildren(...items.map(item => {
    const b = button("", () => {
      $("wardrobe").close();
      choose(item,layering);
    });
    b.dataset.id = item.id;
    b.className = "piece";
    const holder = el("span", "", "image");
    const thumbnail = image(item.img);
    thumbnail.loading = "lazy";
    holder.append(thumbnail);
    b.append(holder, el("strong",item.name), el("small",item.size));
    pressed(b, outfit.some(p => p.id === item.id));
    return b;
  }));
}
for (const name of ["All","Tops","Bottoms","Dresses","Extras","Samples"]) {
  $("categories").append(button(name,() => filter(name)));
}
filter("All");
function rackDialog(add) {
  layering=add;
  $("rack-heading").textContent=add ? "Add a layer" : "Choose a piece";
  $("wardrobe").showModal();
  $("wardrobe").scrollTop=0;
}
$("browse").onclick=$("pick-item").onclick=()=>rackDialog(false);
$("layer-add").onclick=()=>rackDialog(true);
$("try-feature").onclick=()=>{ $("wardrobe").close(); choose(byId(look.id),layering); };
for(const item of pieces) {
  const tile=button("",()=>choose(item),item.name+" · "+item.size);
  tile.title=item.name+" · "+item.size;
  tile.dataset.id=item.id;
  tile.append(image(item.img));
  $("quick").append(tile);
}
function cycle(step) {
  const list=displayed.ebay ? pieces : catalog.filter(p=>!p.ebay);
  choose(list[(list.findIndex(p=>p.id===displayed.id)+step+list.length)%list.length]);
}
$("prev").onclick=()=>cycle(-1);
$("next").onclick=()=>cycle(1);
function compareSizes() {
  $("difference").textContent=compareDimension($("dimension").value,
    $("stock").valueAsNumber,$("favorite").valueAsNumber,$("units").value);
}
function resetMeasurements() {
  const listed=displayed.id==="denim" && $("dimension").value==="Inseam";
  $("stock").value=listed ? ($("units").value==="in" ? "10" : "25.4") : "";
  $("favorite").value="";
  compareSizes();
}
$("stock").oninput=$("favorite").oninput=compareSizes;
$("dimension").onchange=$("units").onchange=resetMeasurements;
$("sizing").onclose=()=>{
  $("stock").value=$("favorite").value="";
  $("difference").textContent="";
};
$("size-help").onclick=()=>{
  $("dimension").replaceChildren(...dimensions(displayed).map(name=>el("option",name)));
  resetMeasurements();
  $("size-name").textContent=displayed.name+" · "+displayed.size;
  $("measure-guide").textContent=sizeGuide(displayed);
  $("size-link").href=url(displayed);
  $("sizing").showModal();
};

// Remove only edge-connected studio white when rendering a flat-lay. Preserve
// interior highlights, light prints and unmodified images on each rack card.
function matte(img) {
  const c = document.createElement("canvas");
  const w = c.width = img.width, h = c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img,0,0);
  const pixels = g.getImageData(0,0,w,h), d = pixels.data;
  const queue = new Uint32Array(w*h);
  let n=0;
  function test(i) {
    const j=i*4;
    if (!d[j+3] || Math.min(d[j],d[j+1],d[j+2]) < 240) return;
    d[j+3]=0;
    queue[n++]=i;
  }
  for(let i=0;i<w;i++) { test(i); test((h-1)*w+i); }
  for(let i=0;i<h;i++) { test(i*w); test((i+1)*w-1); }
  for(let i=0;i<n;i++) {
    const p=queue[i];
    if(p%w) test(p-1);
    if(p%w!==w-1) test(p+1);
    if(p>=w) test(p-w);
    if(p<w*(h-1)) test(p+w);
  }
  g.putImageData(pixels,0,0);
  return c;
}

// The back neckline, inside label and hanger belong behind the wearer's neck.
// Limit this clipping to the try-on. The cards retain the full product image.
const necklines = {
  "paul-harris": [[.335,0],[.36,.074],[.396,.1],[.453,.272],[.53,.103],[.55,.064],[.546,0]],
  "zara-floral": [[.42,0],[.44,.11],[.5,.35],[.59,.084],[.59,0]],
  "pierre-cardin": [[.386,0],[.419,.042],[.49,.145],[.58,.037],[.59,0]],
  "karin-stevens": [[.465,0],[.47,.15],[.535,.32],[.59,.13],[.58,0]],
  bailey: [[.41,0],[.427,.069],[.471,.163],[.515,.104],[.539,0]],
  jantzen: [[.474,0],[.483,.063],[.53,.14],[.57,.05],[.586,0]],
  B1: [[.387,0],[.435,.2],[.49,.293],[.566,.21],[.614,0]],
  S432B3EF5: [[.33,0],[.36,.072],[.49,.216],[.666,.074],[.64,0]]
};
function prepare(item,img) {
  const points=necklines[item.id];
  if (!points && !item.mask) return img;
  const c=item.mask ? matte(img) : document.createElement("canvas");
  if (item.id==="wide-leg") {
    // Follow the top edge of the waistband. Leave the pocket flaps intact.
    const g=c.getContext("2d");
    g.beginPath();
    for(const [x,y] of [[0,0],[0,.005],[.16,.005],[.52,.029],[.9,.024],[1,.04],[1,0]]) {
      g.lineTo(x*c.width,y*c.height);
    }
    g.clearRect(.91*c.width,0,.09*c.width,.06*c.height);
    g.save(); g.clip(); g.clearRect(0,0,c.width,c.height); g.restore();
  }
  if (!points) return c;
  if (!item.mask) {
    c.width=img.width;
    c.height=img.height;
    c.getContext("2d").drawImage(img,0,0);
  }
  const g=c.getContext("2d");
  g.globalCompositeOperation="destination-out";
  g.beginPath();
  for(const [x,y] of points) g.lineTo(x*c.width,y*c.height);
  g.fill();
  return c;
}

function detect(photo) {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const g = c.getContext("2d"), r = 192 / Math.max(photo.width,photo.height);
  g.fillStyle = "black";
  g.fillRect(0,0,192,192);
  g.imageSmoothingQuality = "high";
  g.drawImage(photo,(192-photo.width*r)/2,(192-photo.height*r)/2,photo.width*r,photo.height*r);
  const pose = new Uint8Array(g.getImageData(0,0,192,192).data.buffer);
  c.width=c.height=256;
  g.imageSmoothingQuality="high";
  g.drawImage(photo,0,0,256,256);
  const shape=g.getImageData(0,0,256,256).data;
  return new Promise(resolve => {
    let worker, points;
    const timer = setTimeout(() => finish(),30000);
    function finish(mask) {
      clearTimeout(timer);
      worker?.terminate();
      cancelPose = null;
      resolve({points,mask});
    }
    cancelPose = () => finish();
    try {
      worker = new Worker(new URL("./fitting-pose.js",import.meta.url),{type:"module"});
      worker.onmessage = ({data}) => {
        if(data.points) points=data.points;
        else finish(data.mask);
      };
      worker.onerror = () => finish();
      worker.postMessage({pose,shape},[pose.buffer,shape.buffer]);
    } catch { finish(); }
  });
}

async function readPhoto(file) {
  if (file && (!/^image\/(jpeg|png|webp|avif|heic|heif)$/i.test(file.type) || file.size > 20*1024*1024)) {
    throw new Error("Use a photo under 20 MB. JPEG, PNG and WebP work best.");
  }
  const src = file ? URL.createObjectURL(file) : photos + "model.webp";
  try {
    const img = image(src);
    await img.decode();
    const photo = document.createElement("canvas");
    const r = Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
    photo.width = Math.round(img.naturalWidth*r);
    photo.height = Math.round(img.naturalHeight*r);
    if (Math.min(photo.width,photo.height) < 120) throw new Error();
    const g=photo.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0,0,photo.width,photo.height);
    g.imageSmoothingQuality="high";
    g.drawImage(img,0,0,photo.width,photo.height);
    return photo;
  } catch { throw new Error("We couldn’t open that photo. Try a larger JPEG or PNG."); }
  finally { if (file) URL.revokeObjectURL(src); }
}

const defaults={dx:0,dy:0,scale:100,stretch:100,tilt:0,drop:100,chest:100,waist:100,hips:100};
const fresh = item => ({...byId(item.id),...defaults});
async function start(file, items) {
  const request = ++opening;
  announce("Opening photo…");
  let photo;
  try { photo = await readPhoto(file); }
  catch (e) { if (request===opening) announce(e.message); return; }
  if (request!==opening) return;
  const id = ++job;
  cancelPose?.();
  base=photo;
  manual=false;
  front=null;
  styled=null;
  const source=$("source-photo");
  source.width=photo.width;
  source.height=photo.height;
  source.getContext("2d").drawImage(photo,0,0);
  own=!!file;
  body=null;
  canvas.width=photo.width;
  canvas.height=photo.height;
  outfit=items.map(fresh);
  active=outfit.at(-1);
  before=false;
  drag=null;
  adjust(false);
  refresh();
  if(file) announce("Finding your outline on this device…");
  const {points,mask}=file ? await detect(photo) : samplePose();
  if (id!==job) return;
  body=frame(landmarks(points,photo.width,photo.height),photo.width,photo.height,mask);
  front=foreground(photo,body,mask);
  refresh();
  for (const item of outfit) fit(item);
  const warning=body.shoulders && body.hips && !body.profile && !body.bent
    ? "Outline unclear. Check the position with Adjust." : "";
  announce(warning,warning?6200:0);
}
function closeStudio() {
  job++;
  opening++;
  cancelPose?.();
  base=body=front=active=drag=styled=null;
  own=before=false;
  outfit=[];
  for (const c of [canvas,$("source-photo")]) c.width=c.height=1;
  $("upload").value="";
  adjust(false);
  announce("");
  refresh();
  start(null,[displayed]);
}

async function fit(item) {
  const img=image(item.img);
  try {
    await img.decode();
    if (!outfit.includes(item) || !body) return;
    const cut = prepare(item,img);
    item.cut=cut;
    Object.assign(item,fabric(item,body,cut));
  } catch {
    if (!outfit.includes(item)) return;
    announce("Couldn’t load " + item.name + ". Select it to retry.");
    remove(item);
    return;
  }
  refresh();
}
function choose(item,add=false) {
  if (!base) return start(null,[item]);
  styled=null;
  const existing=outfit.find(p=>p.id===item.id);
  if(add && existing) return remove(existing);
  active=fresh(item);
  outfit=add ? combine(outfit,active) : [active];
  before=false;
  adjust(false);
  refresh();
  if (body) fit(active);
}
$("style-it").onclick=()=>{
  if(!active || !body) return;
  if(styled) {
    outfit=styled.outfit;
    active=styled.active;
    styled=null;
  } else {
    styled={outfit,active};
    outfit=[active,...styleWith(active).map(fresh)];
    outfit.slice(1).forEach(fit);
  }
  before=false;
  adjust(false);
  refresh();
};
function remove(item) {
  styled=null;
  outfit=outfit.filter(p => p!==item);
  if (active===item) active=outfit.at(-1);
  before=false;
  adjust(false);
  refresh();
}

function placementIssue() {
  if(!body || manual || !own || !outfit.length) return "";
  const clothing=outfit.some(p=>["top","jacket","dress","bottom"].includes(p.slot));
  if(!clothing) return "";
  if(!body.points.length) return "Automatic placement unavailable. Try another photo or adjust the piece yourself.";
  if(!body.shoulders) return "Shoulders unclear. Try a front-facing photo.";
  if(body.bent) return "For a better preview, use a standing photo.";
  const lower=outfit.some(p=>p.slot==="bottom" || p.slot==="dress");
  if(lower && !body.hips) return "Include your waist and hips to see this piece.";
  if(outfit.some(p=>p.id==="wide-leg") && !body.leg) return "Include your feet to place the jeans.";
  return "";
}
$("another").onclick=()=>$("upload").click();
$("manual").onclick=()=>{manual=true; refresh(); adjust(true);};
function draw() {
  if (!base) return;
  ctx.drawImage(base,0,0);
  if (before || placementIssue()) return;
  let restore=!!front;
  function inFront() {
    ctx.drawImage(front.hands,0,0);
    if(!outfit.some(p=>p.slot==="jacket" || ["bailey","zara-midi"].includes(p.id))) {
      ctx.drawImage(front.forearms,0,0);
    }
  }
  for (const p of sorted()) {
    if(restore && order.indexOf(p.slot)>order.indexOf("jacket")) {
      inFront();
      restore=false;
    }
    if (!p.layer) continue;
    ctx.save();
    ctx.translate(p.x+p.dx,p.y+p.dy);
    ctx.rotate(p.tilt*Math.PI/180);
    ctx.scale(p.scale*p.stretch/10000,p.scale/100);
    ctx.shadowColor="#24090a38";
    ctx.shadowBlur=canvas.height*.004;
    ctx.shadowOffsetY=canvas.height*.003;
    ctx.drawImage(p.layer,-p.layer.width/2,-p.layer.height/2);
    ctx.restore();
  }
  if(restore) inFront();
}
function sorted() {
  return [...outfit].sort((a,b) => order.indexOf(a.slot)-order.indexOf(b.slot));
}
function refresh() {
  displayed=active || displayed;
  $("add").querySelector("span").textContent=own ? "Change photo" : "Add your photo";
  $("remove-photo").hidden=!own;
  $("model-label").hidden=own;
  for(const group of ["rack","quick"]) for(const b of $(group).children) {
    pressed(b,outfit.some(p=>p.id===b.dataset.id));
  }
  $("piece-image").src=displayed.img;
  $("piece-image").alt=displayed.name;
  $("item-name").textContent=displayed.name;
  $("item-size").textContent=displayed.size;
  $("size-help").hidden=!displayed.ebay;
  $("listing").href=url(displayed);
  $("listing").textContent=displayed.ebay ? "View on eBay ↗" : "View sample ↗";
  $("style-it").hidden=!active || (!styled && !styleWith(active).length);
  $("style-it").textContent=styled ? "Undo styling" : "Style it";
  pressed($("style-it"),!!styled);
  const issue=placementIssue();
  $("retake").hidden=!issue;
  $("reason").textContent=issue;
  const ready=active && outfit.every(p => p.layer);
  $("manual").disabled=!ready;
  for(const id of ["save","compare","download-look","adjust"]) $(id).disabled=!ready || !!issue;
  $("download-look").disabled=!ready || before || !!issue;
  $("compare").querySelector("span").textContent=before ? "After" : "Before";
  pressed($("compare"),before);
  $("clear").hidden=!active;
  $("style-it").disabled=!ready || (!!issue && !styled);
  $("layers").hidden=outfit.length<2;
  $("layer-add").textContent=active?"+ Add a layer":"Choose a piece";
  $("save").setAttribute("aria-pressed",String(!!active && saved.some(ids=>ids.join()===sorted().map(p=>p.id).join())));
  $("layers").replaceChildren(...outfit.map(p => {
    const layer=el("div","","layer"+(active===p?" current":""));
    const focus=button("",() => { active=p; before=false; refresh(); adjust(!placementIssue() && !!active.layer); },"Adjust "+p.name);
    focus.append(image(p.img),p.name);
    const del=button("",()=>remove(p),"Remove "+p.name);
    del.innerHTML='<svg><use href="#close"/></svg>';
    layer.append(focus,del);
    return layer;
  }));
  draw();
}

const controls=["scale","stretch","tilt","drop","chest","waist","hips"];
const zones=["drop","chest","waist","hips"];
function adjust(open) {
  $("adjustments").hidden=!open;
  $("adjust").setAttribute("aria-expanded",String(open));
  if (!open || !active) return;
  $("adjust-name").textContent=active.name;
  for (const key of controls) {
    $(key).parentElement.hidden=zones.includes(key) && (!active.ebay || active.slot==="eyes" ||
      (key==="chest" && active.slot==="bottom"));
    $(key).value=active[key];
    $(key).nextElementSibling.value=active[key]+(key==="tilt"?"°":"%");
  }
}
for (const key of controls) $(key).oninput=() => {
  active[key]=Number($(key).value);
  if(zones.includes(key)) Object.assign(active,fabric(active,body,active.cut));
  adjust(true);
  draw();
};
$("adjust").onclick=() => {
  before=false;
  refresh();
  adjust($("adjustments").hidden);
  if(!$("adjustments").hidden) $("adjustments").scrollIntoView({block:"nearest"});
};
$("done").onclick=()=>adjust(false);
$("reset").onclick=() => {
  Object.assign(active,defaults,fabric({...active,...defaults},body,active.cut));
  adjust(true);
  draw();
};
$("compare").onclick=()=>{ before=!before; adjust(false); refresh(); };
$("clear").onclick=()=>{ styled=null; outfit=[]; active=null; before=false; adjust(false); refresh(); };
$("help").onclick=()=>$("tips").showModal();
$("tips-add").onclick=()=>{ $("tips").close(); $("upload").click(); };
$("add").onclick=()=>$("upload").click();
$("pick-photo").onclick=()=>$("upload").click();
$("remove-photo").onclick=closeStudio;
$("upload").onchange=e=>{
  const file=e.target.files[0];
  e.target.value="";
  if(file) start(file,outfit.length ? outfit : [displayed]);
};
for(const event of ["dragover","drop"]) window.addEventListener(event,e=>{
  if (!e.dataTransfer.types.includes("Files")) return;
  e.preventDefault();
  if(event==="drop" && e.dataTransfer.files[0])
    start(e.dataTransfer.files[0], outfit.length ? outfit : [displayed]);
});

function position(e) {
  const b=canvas.getBoundingClientRect();
  return {x:(e.clientX-b.left)*canvas.width/b.width,y:(e.clientY-b.top)*canvas.height/b.height};
}
function contains(p,{x,y}) {
  if (!p.layer) return false;
  const a=p.tilt*Math.PI/180, dx=x-p.x-p.dx,dy=y-p.y-p.dy;
  const u=(dx*Math.cos(a)+dy*Math.sin(a))*10000/(p.scale*p.stretch)+p.layer.width/2;
  const v=(dy*Math.cos(a)-dx*Math.sin(a))*100/p.scale+p.layer.height/2;
  return u>=0 && v>=0 && u<p.layer.width && v<p.layer.height &&
    p.layer.getContext("2d").getImageData(u,v,1,1).data[3]>40;
}
function move(p,x,y) {
  p.dx=clamp(x,-p.x,canvas.width-p.x);
  p.dy=clamp(y,-p.y,canvas.height-p.y);
  draw();
}
canvas.onpointerdown=e=>{
  if (!active?.layer || before || placementIssue() || drag) return;
  const pos=position(e);
  active=sorted().reverse().find(p=>contains(p,pos)) || active;
  drag={id:e.pointerId,p:active,x:pos.x-active.dx,y:pos.y-active.dy};
  canvas.setPointerCapture(e.pointerId);
  refresh();
  adjust(!$("adjustments").hidden);
};
canvas.onpointermove=e=>{
  if (drag?.id!==e.pointerId) return;
  const pos=position(e);
  move(drag.p,pos.x-drag.x,pos.y-drag.y);
};
canvas.onlostpointercapture=()=>{drag=null;};
canvas.onkeydown=e=>{
  if (!active?.layer || before || placementIssue()) return;
  const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
  if (!delta) return;
  e.preventDefault();
  const step=e.shiftKey ? 15 : 3;
  move(active,active.dx+step*delta[0],active.dy+step*delta[1]);
};
$("download-look").onclick=()=>{
  const copy=document.createElement("canvas");
  copy.width=canvas.width; copy.height=canvas.height;
  const g=copy.getContext("2d");
  g.drawImage(canvas,0,0);
  const size=Math.max(10,Math.min(canvas.width/32,canvas.height/42));
  g.fillStyle="#401427dc";
  g.fillRect(0,copy.height-size*2,copy.width,size*2);
  g.font=size+"px sans-serif";
  g.fillStyle="white";
  g.fillText("Holliewood & Vine  ·  AI-styled preview",size*.7,copy.height-size*.63,copy.width-size*1.4);
  copy.toBlob(blob=>{
    if (!blob) return announce("Couldn’t download the image. Try a smaller photo.");
    const a=el("a");
    a.download="holliewood-and-vine-look.jpg";
    a.href=URL.createObjectURL(blob);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  },"image/jpeg",.94);
};

// Persist approved item IDs only. Never serialize an uploaded photo or pose.
function count() {
  $("count").hidden=!saved.length;
  $("count").textContent=saved.length;
}
try {
  const data=JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(data)) saved=data.filter(ids=>Array.isArray(ids) && ids.length && ids.every(byId));
} catch { /* Storage can be disabled in private browsing. */ }
count();
function store() {
  count();
  try { localStorage.setItem(storageKey,JSON.stringify(saved)); return true; }
  catch {
    $("storage-note").textContent="Storage is unavailable. These combinations last until you close this page.";
    return false;
  }
}
$("save").onclick=()=>{
  const ids=sorted().map(p=>p.id);
  if (saved.some(s=>s.join()===ids.join())) return announce("This combination is already in Saved looks.",3500);
  saved.unshift(ids);
  refresh();
  announce(store() ? "Outfit added to Saved looks." : "Saved for this session only.",3500);
};
function savedList() {
  $("saved-list").replaceChildren(...saved.map((ids,index)=>{
    const row=el("div","","saved-item"), items=ids.map(byId);
    const use=button("",()=>{
      $("closet").close();
      if(!base) return start(null,items);
      styled=null;
      outfit=items.map(fresh);
      active=outfit.at(-1);
      before=false;
      adjust(false);
      refresh();
      if (body) outfit.forEach(fit);
      window.scrollTo(0,0);
    },"Try on "+items.map(p=>p.name).join(", "));
    for (const p of items) use.append(image(p.img));
    use.append("Try on");
    row.append(use,button("Delete",()=>{ saved.splice(index,1); store(); refresh(); savedList(); },"Delete saved look "+(index+1)));
    return row;
  }));
  if (!saved.length) $("saved-list").append(el("p","No looks yet. Try a piece and choose Save look to keep the combination here."));
}
$("saved").onclick=()=>{ savedList(); $("closet").showModal(); };
const requested=byId(new URLSearchParams(location.search).get("try"));
if (requested) filter(requested.category);
start(null,[requested || displayed]);
