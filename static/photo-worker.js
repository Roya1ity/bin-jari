// 글자 읽기는 몇 초 걸려서 화면이 멈추지 않게 따로 돌린다. 모델(약 33MB)은 처음 한 번만 받고 이 기기에 간직한다.
import * as ort from './ocr/ort.wasm.min.mjs';
import { reader, readPack } from './photo.js';
const FILES = { wasm: ['ort-wasm-simd-threaded.wasm', 14848852], det: ['det.onnx', 4748769], rec: ['rec.onnx', 13443278], dict: ['dict.txt', 47452] };
const TOTAL = Object.values(FILES).reduce((a, f) => a + f[1], 0);
let ready = null;
async function start() {
  const box = await caches.open('binjari-ocr-1').catch(() => null); let got = 0;
  const one = async ([name, size]) => {
    const url = new URL('ocr/' + name, import.meta.url).href, had = await box?.match(url); if (had) { got += size; return had.arrayBuffer(); }
    const r = await fetch(url); if (!r.ok) throw new Error('net');
    const parts = []; let n = 0; for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got += value.length; postMessage({ load: Math.min(1, got / TOTAL) }); }
    if (n !== size) throw new Error('net'); // 받다가 끊긴 것을 간직하면 다음에도 안 된다
    const b = new Blob(parts); await box?.put(url, new Response(b)).catch(() => {}); return b.arrayBuffer();
  };
  const [wasm, det, rec, dict] = await Promise.all(Object.values(FILES).map(one));
  ort.env.wasm.wasmBinary = wasm; ort.env.wasm.wasmPaths = new URL('ocr/', import.meta.url).href; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  const open = b => ort.InferenceSession.create(new Uint8Array(b), { executionProviders: ['wasm'] });
  return reader({ ort, det: await open(det), rec: await open(rec), dict: [...new TextDecoder().decode(dict).replace(/\r?\n$/, '').split(/\r?\n/), ' '] });
}
onmessage = async ({ data: { data, w, h } }) => {
  try {
    ready ??= start(); const read = await ready.catch(e => { ready = null; throw e; });
    postMessage({ step: 0 }); const r = await readPack(read, { data, w, h }, step => postMessage({ step }));
    postMessage({ done: r });
  } catch (e) { postMessage({ fail: e?.message === 'net' || e instanceof TypeError ? 'net' : 'run' }); }
};
