import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";
import test from "node:test";
import { pieces, looks, sampleRack, combine, styleWith, sizeGuide, dimensions, compareDimension } from "../fitting-rack.js";
import { portraits } from "../fitting-looks.js";
import { landmarks, frame, placement, rowWidth, rowHeight } from "../fitting-mesh.js";
import { samplePose } from "../fitting-model.js";

const asset = file => new URL("../" + file, import.meta.url);
const read = file => readFileSync(asset(file), "utf8");
const demo = vm.runInNewContext(["catalog-data.js", "room-products.js", "demo-products.js"]
  .map(read).join("\n") + "\nHNV_ITEMS.filter(item => item.cat === 'fashion')");
const samples = Array.from(sampleRack(demo));

test("fitting room includes the shop rack, campaign pieces and every distinct sample", () => {
  const all = [...pieces, ...samples];
  assert.equal(samples.length, demo.length);
  assert.equal(new Set(pieces.map(p => p.ebay)).size, pieces.length);
  assert.equal(new Set(all.map(p => p.id)).size, all.length);
  for (const p of pieces) {
    assert.match(p.ebay, /^\d{12}$/);
    assert.ok(p.size && p.size !== "Sample");
  }
  for (const sample of samples) assert.ok(!sample.ebay && sample.category === "Samples");
  for (const item of all) assert.ok(existsSync(asset(item.img)), item.name);
  for (const look of looks) {
    assert.ok(pieces.some(p=>p.id===look.id));
    assert.ok(existsSync(asset("assets/fitting-room/" + look.photo + ".webp")));
  }
  assert.ok(existsSync(asset("assets/fitting-room/model.webp")));
});

test("dresses replace separates, jackets and accessories stack, each slot stays unique", () => {
  const wear = (...slots) => slots.reduce((items,slot) => combine(items, {slot}), []).map(p => p.slot);
  assert.deepEqual(wear("top","bottom","eyes","jacket","dress"), ["eyes","jacket","dress"]);
  assert.deepEqual(wear("dress","jacket","bottom","top","top"), ["jacket","bottom","top"]);
  assert.deepEqual(wear("top","bottom","jumpsuit","jacket"), ["jumpsuit","jacket"]);
  assert.deepEqual(wear("jumpsuit","dress","jumpsuit","top"), ["top"]);
  assert.deepEqual(wear("shoe","eyes","pair","eyes"), ["pair","eyes"]);
});

test("letterboxing is reversed for portrait and landscape pictures", () => {
  const points = new Float32Array(51);
  points.set([.25,.625,1], 15);
  assert.deepEqual(landmarks(points,400,800)[5], {x:300, y:200, score:1});
  assert.deepEqual(landmarks(points,800,400)[5], {x:500, y:0, score:1});
  assert.deepEqual(landmarks(null,600,800), []);
});

test("all pieces have a finite manual placement if automatic detection fails", () => {
  for (const dims of [[540,940], [1600,880], [320,320]]) {
    const body=frame([], ...dims);
    assert.equal(body.shoulders,false);
    for (const item of [...pieces, ...samples]) {
      const box=placement(item,body,1);
      assert.ok(box.w>0 && box.h>0 && Object.values(box).every(Number.isFinite),item.name);
    }
  }
});

test("body, face and leg anchors follow the detected person away from the center", () => {
  const points = [];
  for(const [i,x,y] of [[1,170,100],[2,130,100],[5,230,230],[6,70,230],[11,260,480],[12,140,480]]) {
    points[i]={x,y,score:.9};
  }
  const body=frame(points,1000,1000);
  const boxFor=slot=>placement(pieces.find(piece=>piece.slot===slot),body,1);
  assert.equal(boxFor("eyes").x,150);
  assert.equal(boxFor("eyes").y,100);
  assert.equal(boxFor("jacket").x,150);
  assert.equal(boxFor("bottom").x,200);
  assert.ok(boxFor("bottom").y>boxFor("jacket").y);
});

test("Black Cherry opens with the burgundy bag, then Flea Market Morning is one swipe away", () => {
  const [lead, next] = pieces;
  assert.equal(lead.id, "zara-halter");
  assert.deepEqual(portraits[lead.id].map(view => view.src.split("/").pop()),
    ["black-cherry.webp", "black-cherry-clutch.webp"]);
  assert.match(portraits[lead.id][0].description, /burgundy bag/);
  assert.equal(lead.category, "One-pieces");
  assert.match(sizeGuide(lead), /shoulder-to-crotch length and inseam/);
  assert.equal(next.id, "pierre-cardin");
  assert.match(portraits[next.id][0].src, /flea-market\.webp$/);
  assert.match(portraits["paul-harris"][0].src, /red-zip-mirror\.webp$/);
});

test("every piece opens on a reviewed portrait, separate from product photography", () => {
  assert.deepEqual(Object.keys(portraits).sort(), pieces.map(p => p.id).sort());
  const originals = new Set(pieces.map(p => p.img));
  for (const piece of pieces) {
    const views = portraits[piece.id];
    assert.ok(views.length > 0, piece.id);
    assert.equal(new Set(views.map(view => view.label)).size, views.length);
    assert.equal(new Set(views.map(view => view.src)).size, views.length);
    for (const { src, label, description } of views) {
      assert.ok(label && description);
      assert.match(src, /^assets\/fitting-room\/(looks\/)?[a-z-]+\.webp$/);
      assert.ok(!originals.has(src) && existsSync(asset(src)), src);
    }
  }
  assert.match(portraits["wide-leg"][0].src, /wide-denim/);
});

test("storefront links to the model rack without loading the old photo editor", () => {
  const page = read("fitting-room.html") + read("fitting-room.js");
  assert.match(read("storefront.html"), /href="fitting-room.html"/);
  assert.match(read("catalog.js"), /href="fitting-room.html"/);
  assert.doesNotMatch(read("catalog.js"), /Try on this sample/);
  assert.match(page, /AI-styled lookbook/);
  assert.match(page, /Actual item/);
  assert.doesNotMatch(page, /<input|<canvas|fitting-(pose|mesh|shape|model)\.js|new Worker/);
  const build = read("build.mjs");
  for (const file of ["fitting-room.html","fitting-room.css","fitting-room.js","fitting-rack.js","fitting-looks.js"]) {
    assert.ok(build.includes('"'+file+'"'));
  }
  assert.doesNotMatch(build, /"fitting-(pose|mesh|shape|model)\.js"/);
});

test("archived photo preview keeps its original pinned local inference assets", () => {
  assert.doesNotMatch(read("fitting-pose.js"), /https?:\/\//);
  for (const [file,digest] of [
    ["movenet-lightning.onnx","bc8caeb8e96c60a728ff8e1c891f178341af88bf530324639283148e305c4a86"],
    ["selfie-multiclass.onnx","35ec1ecd9ee7f85073c99c00020b7f6751b69506eeacf683bc8665f6117f85b0"],
    ["ort-wasm-simd-threaded.wasm","71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4"]
  ]) {
    const bytes=readFileSync(asset("assets/fitting-room/engine/"+file));
    assert.equal(createHash("sha256").update(bytes).digest("hex"),digest);
  }
});

test("each shop piece offers a compatible styling suggestion and measurement guidance", () => {
  for(const item of pieces) {
    const others=styleWith(item);
    assert.ok(others.length>0);
    assert.ok(others.every(p=>p.ebay && p.id!==item.id));
    assert.equal(others.reduce(combine,[item]).length,1+others.length);
    assert.doesNotMatch(sizeGuide(item),/undefined/);
  }
  assert.deepEqual(styleWith(samples[0]),[]);
});

const portrait=(chest,waist,hips)=>{
  const pts=[];
  for(const [i,x,y] of [[5,158,45],[6,98,45],[11,146,120],[12,110,120],
      [13,145,170],[14,111,170],[15,144,220],[16,112,220]]) {
    pts[i]={x,y,score:.96};
  }
  const mask=new Uint8Array(256*256);
  for(let y=40;y<140;y++) {
    const half=(y<80 ? chest : y<106 ? waist : hips)/2;
    mask.fill(4,y*256+128-half,y*256+128+half);
  }
  return frame(pts,256,256,mask);
};

test("the same shoulder landmarks can have different visible chest, waist and hip widths", () => {
  const reference=portrait(60,50,70);
  for(const [index,level] of [.30,.61,1].entries()) {
    const widths=[60,50,70];
    widths[index]+=20;
    const other=portrait(...widths);
    assert.equal(other.span,reference.span);
    assert.ok(rowWidth(other,{},level)>rowWidth(reference,{},level)+10);
    for(const t of [.30,.61,1]) if(t!==level) {
      assert.ok(Math.abs(rowWidth(reference,{},t)-rowWidth(other,{},t))<.01);
    }
  }
});

test("waist adjustment does not change hips or hem, and length keeps the waistband fixed", () => {
  const b=portrait(70,50,86), jeans=pieces.find(p=>p.id==="wide-leg");
  const wider={...jeans,waist:115}, longer={...jeans,drop:115};
  assert.equal(rowWidth(b,wider,1),rowWidth(b,jeans,1));
  assert.ok(rowWidth(b,wider,.61)>rowWidth(b,jeans,.61));
  assert.equal(rowHeight(b,jeans,0),rowHeight(b,longer,0));
  assert.equal(rowHeight(b,jeans,1),rowHeight(b,wider,1));
  assert.equal(rowHeight(b,jeans,1),216);
  assert.ok(rowHeight(b,longer,1)>rowHeight(b,jeans,1));
});

test("unclear outlines fall back to joint positions and seated legs are flagged",()=>{
  const b=portrait(70,55,70);
  const empty=frame(b.points,256,256,new Uint8Array(65536));
  assert.equal(empty.profile,undefined);
  assert.ok(Number.isFinite(rowWidth(empty,{},.6)));
  b.points[13].y=124;
  const seated=frame(b.points,256,256);
  assert.ok(seated.bent);
  assert.equal(seated.leg,undefined);
});

test("bundled sample landmarks and semantic mask produce usable independent anchors",()=>{
  const {mask,points}=samplePose();
  assert.equal(mask.length,65536);
  assert.ok(mask.every(v=>v<6));
  const body=frame(landmarks(points,1024,1536),1024,1536,mask);
  assert.ok(body.shoulders && body.hips && body.leg && body.profile);
  assert.ok(body.profile.hip>body.profile.middle);
});

test("compare only dimensions supplied in the same unit, without assuming physical fit",()=>{
  for(const piece of pieces) assert.ok(dimensions(piece).length);
  assert.equal(compareDimension("Waist laid flat",15.5,16,"in"),"The shop piece is 0.5 in narrower here.");
  assert.equal(compareDimension("Inseam",25.4,24,"cm"),"The shop piece is 1.4 cm longer here.");
  assert.equal(compareDimension("Inseam",10,10,"in"),"Both pieces have the same measurement here.");
  for(const value of [NaN,0,-2,Infinity]) assert.equal(compareDimension("Length",10,value,"in"),"");
});
