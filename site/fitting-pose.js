// Single-use module worker. Only the downscaled RGBA tensor enters the worker.
// The model and its runtime are same-origin static assets.
import * as ort from "./assets/fitting-room/engine/ort.wasm.min.mjs";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("./assets/fitting-room/engine/", import.meta.url).href;

self.onmessage = async ({data}) => {
  try {
    const session = await ort.InferenceSession.create(
      ort.env.wasm.wasmPaths + "movenet-lightning.onnx", {executionProviders: ["wasm"]}
    );
    const input = new ort.Tensor("uint8", data, [1, 192, 192, 4]);
    const {keypoints} = await session.run({pixel_values: input});
    self.postMessage(keypoints.data);
  } catch {
    self.postMessage(null);
  }
};
