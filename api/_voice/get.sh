#!/bin/sh
# Fetches the voice "Cori" (Piper en_GB-cori-medium, made from public domain LibriVox recordings) while Vercel builds the site. It is too big for Git.
# If this fails, the site still goes live, and the app reads with the device's own voice.
cd "$(dirname "$0")" || exit 0
# "get.sh high" fetches the fuller size instead, for record.py.
name=en_GB-cori-${1:-medium}
if [ "$1" = high ]; then
  model=006bb4db48e066f7f1be91d218db3b76617a707196271694ca6455d7bbd13842
  settings=9e7fb5b5671612c22f3c81cbe46c1ae87b031a4632bcb509e499dad6f1e2adec
else
  model=8b0d3cdd77f2878e0aa2048103eabb4d01b334783f99629f042bcf703aeba487
  settings=e262c16d7f192f69d4edd6b4ef8a5915379e67495fcc402f1ab15eeb33da3d36
fi
if curl -fsSL --retry 3 -o voice.tar.bz2 "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-$name.tar.bz2" && python3 -c "
import tarfile
with tarfile.open('voice.tar.bz2') as every:
    for kept, inside in (('model.onnx', '$name.onnx'), ('model.json', '$name.onnx.json')):
        with open(kept, 'wb') as file:
            file.write(every.extractfile('vits-piper-$name/' + inside).read())
" && sha256sum -c - <<SUMS
$model  model.onnx
$settings  model.json
SUMS
then
  rm voice.tar.bz2
  echo "The voice is ready."
  exit 0
fi
rm -f model.onnx model.json voice.tar.bz2
echo "WARNING: the voice could not be fetched. The app will use the device's own voice."
