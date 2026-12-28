#!/bin/sh
# Fetches the Kokoro voice model (Apache 2.0) while Vercel builds the site. It is too big for Git.
# If this fails, the site still goes live, and the app reads with the device's own voice.
cd "$(dirname "$0")" || exit 0
from=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
curl -fsSL --retry 3 -o model.onnx "$from/kokoro-v1.0.fp16.onnx" && curl -fsSL --retry 3 -o voices.bin "$from/voices-v1.0.bin" && sha256sum -c - <<SUMS
c1610a859f3bdea01107e73e50100685af38fff88f5cd8e5c56df109ec880204  model.onnx
bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d  voices.bin
SUMS
# The voices file is a zip of many voices. Only Emma is kept, because a function on Vercel has a size limit.
if [ $? -eq 0 ] && python3 -c "
import zipfile
with zipfile.ZipFile('voices.bin') as every, zipfile.ZipFile('emma.bin', 'w', zipfile.ZIP_DEFLATED) as one:
    one.writestr('bf_emma.npy', every.read('bf_emma.npy'))
"; then
  rm voices.bin
  echo "The voice is ready."
  exit 0
fi
rm -f model.onnx voices.bin emma.bin
echo "WARNING: the voice could not be fetched. The app will use the device's own voice."
