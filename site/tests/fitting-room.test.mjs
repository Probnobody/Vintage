import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";
import test from "node:test";
import { pieces, looks, sampleRack, combine } from "../fitting-rack.js";
import { landmarks, frame, placement } from "../fitting-mesh.js";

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

test("production includes fitting assets and pinned, same-origin inference", () => {
  const worker=read("fitting-pose.js");
  assert.doesNotMatch(worker,/https?:\/\//);
  assert.match(read("storefront.html"),/href="fitting-room.html"/);
  assert.match(read("catalog.js"),/fitting-room\.html\?try=/);
  for (const file of ["fitting-room.html","fitting-room.css","fitting-room.js","fitting-pose.js","fitting-mesh.js","fitting-rack.js"]) {
    assert.ok(read("build.mjs").includes('"'+file+'"'));
  }
  for (const [file,digest] of [
    ["movenet-lightning.onnx","bc8caeb8e96c60a728ff8e1c891f178341af88bf530324639283148e305c4a86"],
    ["ort-wasm-simd-threaded.wasm","71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4"]
  ]) {
    const bytes=readFileSync(asset("assets/fitting-room/engine/"+file));
    assert.equal(createHash("sha256").update(bytes).digest("hex"),digest);
  }
});
