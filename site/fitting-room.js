import { pieces, looks, photos, sampleRack, combine } from "./fitting-rack.js";
import { frame, landmarks, fabric, clamp } from "./fitting-mesh.js";

const $ = id => document.getElementById(id);
const canvas = $("preview"), ctx = canvas.getContext("2d");
const catalog = [...pieces, ...sampleRack(HNV_ITEMS)];
const byId = id => catalog.find(p => p.id === id);
const order = ["bottom","top","dress","jacket","necklace","hat","eyes","earrings","shoe","pair","bag"];
const storageKey = "hnv-fitting-looks-v1";
const url = p => p.ebay ? "https://www.ebay.com/itm/" + p.ebay : "storefront.html#item-" + p.id;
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
    const b = button("", () => choose(item));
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
  if (item.id==="wide-leg") c.getContext("2d").clearRect(.913*c.width,0,.087*c.width,.02*c.height);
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
  const pixels = new Uint8Array(g.getImageData(0,0,192,192).data.buffer);
  return new Promise(resolve => {
    let worker;
    const timer = setTimeout(() => finish(null),20000);
    function finish(data) {
      clearTimeout(timer);
      worker?.terminate();
      cancelPose = null;
      resolve(landmarks(data,photo.width,photo.height));
    }
    cancelPose = () => finish(null);
    try {
      worker = new Worker(new URL("./fitting-pose.js",import.meta.url),{type:"module"});
      worker.onmessage = e => finish(e.data);
      worker.onerror = () => finish(null);
      worker.postMessage(pixels,[pixels.buffer]);
    } catch { finish(null); }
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

const fresh = item => ({...byId(item.id), dx:0, dy:0, scale:100, stretch:100, tilt:0});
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
  window.scrollTo(0,0);
  announce("Finding your pose on this device…");
  const points = await detect(photo);
  if (id!==job) return;
  body = frame(points,photo.width,photo.height);
  announce(!points.length ? "Automatic placement unavailable. Drag a piece and use Adjust to fit it." :
    !body.shoulders ? "Shoulders unclear. Drag each piece into place, or try a wider photo." :
    !body.hips ? "Hips out of view. Try a full-length photo for bottoms." : "Pose found. Drag a piece to move it.", 6500);
  refresh();
  for (const item of outfit) fit(item);
}
function closeStudio() {
  job++;
  opening++;
  cancelPose?.();
  base=body=active=drag=null;
  own=before=false;
  outfit=[];
  canvas.width=canvas.height=1;
  $("upload").value="";
  adjust(false);
  announce("");
  refresh();
}
async function fit(item) {
  const img=image(item.img);
  try {
    await img.decode();
    if (!outfit.includes(item) || !body) return;
    const cut = prepare(item,img);
    Object.assign(item,fabric(item,body,cut));
  } catch {
    if (!outfit.includes(item)) return;
    announce("Couldn’t load " + item.name + ". Select it to retry.");
    remove(item);
    return;
  }
  refresh();
}
function choose(item) {
  if (!base) return start(null,[item]);
  const existing=outfit.find(p => p.id === item.id);
  if (existing) return remove(existing);
  active=fresh(item);
  outfit=combine(outfit,active);
  before=false;
  adjust(false);
  refresh();
  if (body) fit(active);
}
function remove(item) {
  outfit=outfit.filter(p => p!==item);
  if (active===item) active=outfit.at(-1);
  before=false;
  adjust(false);
  refresh();
}

function draw() {
  if (!base) return;
  ctx.drawImage(base,0,0);
  if (before) return;
  for (const p of sorted()) {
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
}
function sorted() {
  return [...outfit].sort((a,b) => order.indexOf(a.slot)-order.indexOf(b.slot));
}
function refresh() {
  document.documentElement.classList.toggle("editing",!!base);
  $("editorial").hidden=!!base;
  $("studio").hidden=$("wearing").hidden=!base;
  $("mode").textContent=before ? "Before" : own ? "Your photo" : "AI-styled model";
  $("add").querySelector("span").textContent=own ? "Change photo" : "Add your photo";
  $("remove-photo").hidden=!own;
  $("example").hidden=!!base;
  $("welcome").textContent=base ? "Layer pieces from the rack. Drag to move or adjust the fit." : "Pick a piece and see it on yourself or our model.";
  for(const b of $("rack").children) pressed(b,outfit.some(p => p.id===b.dataset.id));
  const ready=active && outfit.every(p => p.layer);
  for(const id of ["save","compare","download-look","adjust"]) $(id).disabled=!ready;
  $("download-look").disabled=!ready || before;
  $("compare").querySelector("span").textContent=before ? "After" : "Before";
  pressed($("compare"),before);
  $("clear").hidden=!active;
  $("listing").hidden=!active;
  $("layers").replaceChildren(...outfit.map(p => {
    const layer=el("div","","layer"+(active===p?" current":""));
    const focus=button("",() => { active=p; before=false; refresh(); adjust(true); },"Adjust "+p.name);
    focus.append(image(p.img),p.name);
    const del=button("",()=>remove(p),"Remove "+p.name);
    del.innerHTML='<svg><use href="#close"/></svg>';
    layer.append(focus,del);
    return layer;
  }));
  if(active) {
    $("listing").href=url(active);
    $("listing").textContent=active.ebay ? "View on eBay" : "View sample";
    const tip=looks.find(l=>l.id===active.id)?.tip;
    $("hint").textContent=active.size+" · "+(tip || (active.ebay ? "Check listing for exact fit." : "Styling only"));
  } else $("hint").textContent="Choose a piece below to try it on.";
  draw();
}

const controls=["scale","stretch","tilt"];
function adjust(open) {
  $("adjustments").hidden=!open;
  $("adjust").setAttribute("aria-expanded",String(open));
  if (!open || !active) return;
  $("adjust-name").textContent=active.name;
  for (const key of controls) {
    $(key).value=active[key];
    $(key).nextElementSibling.value=active[key]+(key==="tilt"?"°":"%");
  }
}
for (const key of controls) $(key).oninput=() => {
  active[key]=Number($(key).value);
  adjust(true);
  draw();
};
$("adjust").onclick=() => { before=false; refresh(); adjust($("adjustments").hidden); };
$("done").onclick=()=>adjust(false);
$("reset").onclick=() => {
  Object.assign(active,{dx:0,dy:0,scale:100,stretch:100,tilt:0});
  adjust(true);
  draw();
};
$("compare").onclick=()=>{ before=!before; adjust(false); refresh(); };
$("clear").onclick=()=>{ outfit=[]; active=null; before=false; adjust(false); refresh(); };
$("help").onclick=()=>$("tips").showModal();
$("tips-add").onclick=()=>{ $("tips").close(); $("upload").click(); };
$("add").onclick=()=>$("upload").click();
$("example").onclick=()=>start(null,[byId(look.id)]);
$("remove-photo").onclick=$("exit").onclick=closeStudio;
$("upload").onchange=e=>{
  const file=e.target.files[0];
  e.target.value="";
  if(file) start(file,outfit.length ? outfit : [byId(look.id)]);
};
for(const event of ["dragover","drop"]) window.addEventListener(event,e=>{
  if (!e.dataTransfer.types.includes("Files")) return;
  e.preventDefault();
  if(event==="drop" && e.dataTransfer.files[0])
    start(e.dataTransfer.files[0], outfit.length ? outfit : [byId(look.id)]);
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
  if (!active?.layer || before || drag) return;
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
  if (!active?.layer || before) return;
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
  announce(store() ? "Outfit added to Saved looks." : "Saved for this session only.",3500);
};
function savedList() {
  $("saved-list").replaceChildren(...saved.map((ids,index)=>{
    const row=el("div","","saved-item"), items=ids.map(byId);
    const use=button("",()=>{
      $("closet").close();
      if(!base) return start(null,items);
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
    row.append(use,button("Delete",()=>{ saved.splice(index,1); store(); savedList(); },"Delete saved look "+(index+1)));
    return row;
  }));
  if (!saved.length) $("saved-list").append(el("p","No looks yet. Try a piece and choose Save look to keep the combination here."));
}
$("saved").onclick=()=>{ savedList(); $("closet").showModal(); };
const requested=byId(new URLSearchParams(location.search).get("try"));
if (requested) {
  filter(requested.category);
  start(null,[requested]);
}
