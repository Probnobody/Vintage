// A one-shot worker receives only the two downsampled views. No photo leaves the browser.
import * as ort from "./assets/fitting-room/engine/ort.wasm.min.mjs";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("./assets/fitting-room/engine/", import.meta.url).href;

async function infer(model, name, input) {
  const session = await ort.InferenceSession.create(ort.env.wasm.wasmPaths + model, {executionProviders:["wasm"]});
  try {
    const output = await session.run({[name]:input});
    return output[session.outputNames[0]].data;
  } finally {
    await session.release();
  }
}

async function segment(pixels) {
  const rgb = new Float32Array(256*256*3);
  for(let i=0;i<256*256;i++) {
    for(let k=0;k<3;k++) rgb[3*i+k]=pixels[4*i+k]/255;
  }
  const logits = await infer("selfie-multiclass.onnx","input_29",new ort.Tensor("float32",rgb,[1,256,256,3]));
  const labels = new Uint8Array(256*256);
  for(let i=0;i<labels.length;i++) {
    for(let k=1;k<6;k++) if(logits[6*i+k]>logits[6*i+labels[i]]) labels[i]=k;
  }
  return labels;
}

self.onmessage = async ({data}) => {
  try {
    const input = new ort.Tensor("uint8", data.pose, [1,192,192,4]);
    const points = await infer("movenet-lightning.onnx","pixel_values",input);
    self.postMessage({points});
    const mask = await segment(data.shape);
    self.postMessage({mask},[mask.buffer]);
  } catch {
    // A pose remains useful if the optional outline model is unavailable.
    self.postMessage({failed:true});
  }
};
