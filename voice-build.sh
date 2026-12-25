#!/usr/bin/env bash
set -euo pipefail
dest="$PWD/_site"
mkdir -p "$dest/voice/ort" "$dest/voice/phonemize"
cp index.html manifest.webmanifest icon.svg sw.js voice-worker.js voice-license.txt "$dest/"
tmp=$(mktemp -d)
cd "$tmp"
npm pack --silent onnxruntime-web@1.17.3
mkdir ort && tar xzf onnxruntime-web-1.17.3.tgz -C ort
cp ort/package/dist/ort.wasm.min.js "$dest/voice/ort/"
cp ort/package/dist/ort-wasm*.wasm "$dest/voice/ort/"
if [ -f ort/package/LICENSE ]; then cp ort/package/LICENSE "$dest/voice/ort/LICENSE"; fi
npm pack --silent @diffusionstudio/piper-wasm@1.0.0
mkdir piper && tar xzf diffusionstudio-piper-wasm-1.0.0.tgz -C piper
phonemizer=$(find piper -type f -name 'piper_phonemize.js' -print -quit)
test -n "$phonemizer"
cp "$(dirname "$phonemizer")"/piper_phonemize.* "$dest/voice/phonemize/"
if [ -f piper/package/LICENSE ]; then cp piper/package/LICENSE "$dest/voice/phonemize/LICENSE"; fi
# Support the package's ESM export in the dedicated classic worker.
sed -i -E '/^export default createPiperPhonemize;?\s*$/d' "$dest/voice/phonemize/piper_phonemize.js"
base='https://huggingface.co/rhasspy/piper-voices/resolve/5b44ec7bab7c5822cfec48fbd5aa99db71a823d6/sv/sv_SE/alma/medium'
curl --fail --location --retry 3 "$base/sv_SE-alma-medium.onnx" -o "$dest/voice/alma.onnx"
echo "f75455eb6afeb1db9e2905d5bd7e4115afcd3710e0d399b6a40981766d32fedc  $dest/voice/alma.onnx" | sha256sum -c -
curl --fail --location --retry 3 "$base/sv_SE-alma-medium.onnx.json" -o "$dest/voice/alma.json"
curl --fail --location --retry 3 "$base/MODEL_CARD" -o "$dest/voice/MODEL_CARD"
printf '\nBuilt voice bundle: '; du -sh "$dest/voice"
