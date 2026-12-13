import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
const out = '.generated/standalone/handwriting'
const web = '.generated/web/handwriting'
for (const dir of [out, web]) {
  fs.mkdirSync(dir, { recursive: true })
  fs.copyFileSync('public/CREDITS.txt', path.join(dir, '../CREDITS.txt'))
  for (const file of fs.readdirSync('public/handwriting').filter((f) => f.endsWith('.txt')))
    fs.copyFileSync(path.join('public/handwriting', file), path.join(dir, file))
}

const read = (name, enc = 'utf8') => {
  const base = name.startsWith('ort') ? 'node_modules/onnxruntime-web/dist' : 'resources'
  const bytes = fs.readFileSync(path.join(base, name))
  const expected = digests[name]
  if (expected && createHash('sha256').update(bytes).digest('hex') !== expected)
    throw new Error('Unexpected asset: ' + name)
  return bytes.toString(enc)
}
const digests = {
  'ko.onnx': '30b50029ba534c22ee34b4a250f7cd79b6a74ff1439e6487835520710fbb314b',
  'ko-dictionary.json': '2456411ae245a85f530bc682df4c63fcc2ec5c64e2d77bb1f0399b5957c2c079',
}
// A classic script can load a neighbouring resource on file:// without fetch or a server.
// The worker receives the original bytes for the Korean model and the WASM binary.
const worker = `
ort.env.wasm.numThreads=1
ort.env.logLevel='error'
const unpack=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))
ort.env.wasm.wasmBinary=unpack('${read('ort-wasm-simd-threaded.wasm', 'base64')}')
ort.env.wasm.wasmPaths={mjs:URL.createObjectURL(new Blob([${JSON.stringify(read('ort-wasm-simd-threaded.mjs'))}],{type:'text/javascript'}))}
const dict=${read('ko-dictionary.json')}
const ready=ort.InferenceSession.create(unpack('${read('ko.onnx', 'base64')}'),{executionProviders:['wasm']})
// CTC greedy decode: blank resets repetition.
function decode(out,alphabet){
 const [,steps,size]=out.dims
 if(size!==alphabet.length)throw new Error('Invalid recognition dictionary')
 const tokens=[]
 let prev=0
 for(let row=0;row<steps;row++){
   const start=row*size
   let best=0
   for(let j=1;j<size;j++)if(out.data[start+j]>out.data[start+best])best=j
   if(best!==0 && best!==prev)tokens.push({text:alphabet[best]})
   prev=best
 }
 return tokens
}
self.onmessage=async e=>{
 let input,result
 try{
  const session=await ready
  input=new ort.Tensor('float32',e.data.pixels,[1,3,48,e.data.width])
  result=await session.run({[session.inputNames[0]]:input})
  self.postMessage({tokens:decode(result[session.outputNames[0]],dict)})
 }catch(e){self.postMessage({error:e.message})}
 finally{input?.dispose();if(result) Object.values(result).forEach(v=>v.dispose())}
}
`
const code = read('ort.wasm.min.js').replace(/\/\/# sourceMappingURL=[^\n]*/g, '') + '\n;' + worker
fs.writeFileSync(
  path.join(out, 'korean.js'),
  '/* Korean OCR. See adjacent NOTICE.txt and licenses. */\nwindow.yonseiInkSource=' +
    JSON.stringify(code) +
    ';',
)
// Web builds stream the two large binaries independently. The same CTC decoder runs in both modes.
for (const name of ['ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs', 'ort.wasm.min.js']) {
  fs.copyFileSync('node_modules/onnxruntime-web/dist/' + name, path.join(web, name))
}
fs.copyFileSync('resources/ko.onnx', path.join(web, 'ko.onnx'))
const workerWeb = `
importScripts('./ort.wasm.min.js')
ort.env.wasm.numThreads=1
ort.env.logLevel='error'
ort.env.wasm.wasmPaths=new URL('./',self.location.href).href
const dict=${read('ko-dictionary.json')}
const ready=ort.InferenceSession.create(new URL('ko.onnx',self.location.href).href,{executionProviders:['wasm']})
`
fs.writeFileSync(
  path.join(web, 'worker.js'),
  workerWeb + worker.slice(worker.indexOf('// CTC greedy decode')),
)
console.log('Korean handwriting packages ready')
