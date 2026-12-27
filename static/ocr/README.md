# 글자 읽는 파일

남이 만든 파일이라 고치지 않고 그대로 둔다(`ort.wasm.min.mjs`는 맨 끝 소스맵 줄만 뺐다).

| 파일 | 무엇 | 사용 허락 |
|---|---|---|
| `det.onnx`, `rec.onnx`, `dict.txt` | PaddleOCR PP-OCRv5 mobile 글줄 찾기 · 한글 읽기 모델과 글자 목록 (https://github.com/PaddlePaddle/PaddleOCR). ONNX로 바꾼 것은 ppu-paddle-ocr 6.12.0(MIT)이 받는 파일이다 | Apache-2.0 |
| `ort.wasm.min.mjs`, `ort-wasm-simd-threaded.mjs`, `ort-wasm-simd-threaded.wasm` | ONNX Runtime Web (https://github.com/microsoft/onnxruntime) | MIT |
