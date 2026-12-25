/* Local Swedish voice. Runtime and model are served by Lära's own Pages site. */
let enginePromise, outputLines = [];
async function engine() {
  if (!enginePromise) enginePromise = (async () => {
    importScripts('./voice/ort/ort.wasm.min.js', './voice/phonemize/piper_phonemize.js');
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = new URL('./voice/ort/', self.location.href).href;
    const config = await fetch('./voice/alma.json').then(r => {if (!r.ok) throw Error('Stimmkonfiguration fehlt'); return r.json();});
    const phonemizer = await createPiperPhonemize({
      locateFile: f => new URL('./voice/phonemize/' + f, self.location.href).href,
      print: l => { try {outputLines.push(JSON.parse(l));} catch {} }, printErr: () => {}
    });
    const model = await fetch('./voice/alma.onnx').then(r => {if (!r.ok) throw Error('Stimmmodell fehlt'); return r.arrayBuffer();});
    const session = await ort.InferenceSession.create(model, {executionProviders:['wasm']});
    return {config, phonemizer, session};
  })().catch(e => {enginePromise = null; throw e;});
  return enginePromise;
}
async function synthesize(text, pace) {
  const {config, phonemizer, session} = await engine();
  outputLines = [];
  phonemizer.callMain(['--espeak_data', '/espeak-ng-data', '--language', config.espeak.voice, '--input', JSON.stringify([{text}])]);
  const ids = outputLines.flatMap(item => item.phoneme_ids || []);
  if (!ids.length) throw Error('Keine Phoneme erkannt');
  const eos = config.phoneme_id_map['$'][0];
  const chunks = []; let current = [];
  for (const id of ids) {current.push(id); if (id === eos) {chunks.push(current); current = [];}}
  if (current.length) chunks.push(current);
  const rate = config.audio.sample_rate, inf = config.inference || {}, parts = [];
  for (const sentence of chunks) {
    const input = new ort.Tensor('int64', BigInt64Array.from(sentence, BigInt), [1,sentence.length]);
    const input_lengths = new ort.Tensor('int64', BigInt64Array.of(BigInt(sentence.length)), [1]);
    const scales = new ort.Tensor('float32', Float32Array.of(inf.noise_scale ?? .667, (inf.length_scale ?? 1) / Math.max(.5,Math.min(1.3,pace)), inf.noise_w ?? .8), [3]);
    const result = await session.run({input,input_lengths,scales});
    parts.push(Float32Array.from(result[session.outputNames[0]].data),new Float32Array(Math.round(rate*.13)));
  }
  const pcm = new Float32Array(parts.reduce((n,p) => n+p.length,0)); let offset=0;
  for (const part of parts) {pcm.set(part,offset); offset+=part.length;}
  return {pcm,rate};
}
let queue = Promise.resolve();
self.onmessage = ({data}) => {const {id,text,pace} = data; queue = queue.then(async () => {
  try {const {pcm,rate} = await synthesize(String(text).slice(0,3500),Number(pace)||1); postMessage({id,pcm,rate},[pcm.buffer]);}
  catch(e) {postMessage({id,error:String(e?.message||e)});}
});};
