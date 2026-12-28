#!/bin/sh
# Fetches the Kokoro voice model (Apache 2.0) while Vercel builds the site. It is too big for Git.
# If this fails, the site still goes live, and the app reads with the device's own voice.
cd "$(dirname "$0")" || exit 0
from=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
curl -fsSL --retry 3 -o model.onnx "$from/kokoro-v1.0.fp16.onnx" && curl -fsSL --retry 3 -o voices.bin "$from/voices-v1.0.bin" && sha256sum -c - <<SUMS && echo "The voice is ready." && exit 0
c1610a859f3bdea01107e73e50100685af38fff88f5cd8e5c56df109ec880204  model.onnx
bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d  voices.bin
SUMS
rm -f model.onnx voices.bin
echo "WARNING: the voice could not be fetched. The app will use the device's own voice."
