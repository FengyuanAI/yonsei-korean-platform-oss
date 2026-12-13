declare const __WEB_INK__: boolean
type Point = { x: number; y: number }
export type Stroke = Point[]
declare global {
  interface Window {
    yonseiInkSource?: string
  }
}
let source: Promise<string> | undefined, worker: Worker | undefined
function load() {
  if (!source)
    source = new Promise<string>((resolve, reject) => {
      const tag = document.createElement('script')
      tag.src = './handwriting/korean.js'
      tag.onload = () => {
        tag.remove()
        if (window.yonseiInkSource) resolve(window.yonseiInkSource)
        else {
          source = undefined
          reject(Error('手写资源不完整。'))
        }
      }
      tag.onerror = () => {
        tag.remove()
        source = undefined
        reject(Error('请将 handwriting 文件夹和网页放在同一目录，或先用键盘输入。'))
      }
      document.head.append(tag)
    })
  return source
}
export function draw(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[],
  width: number,
  height: number,
  line: number,
) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = line
  for (const s of strokes) {
    ctx.beginPath()
    ctx.moveTo(s[0].x * width, s[0].y * height)
    if (s.length === 1) ctx.lineTo(s[0].x * width + 0.1, s[0].y * height)
    for (const p of s) ctx.lineTo(p.x * width, p.y * height)
    ctx.stroke()
  }
}
function inputImage(strokes: Stroke[], w: number, h: number) {
  const pts = strokes.flat(),
    xs = pts.map((p) => p.x * w),
    ys = pts.map((p) => p.y * h)
  const left = Math.min(...xs),
    top = Math.min(...ys),
    iw = Math.max(...xs) - left,
    ih = Math.max(...ys) - top
  if (!pts.length || Math.max(iw, ih) < 8) throw Error('请先写一个完整的韩文字。')
  const scale = Math.min(40 / Math.max(1, ih), 568 / Math.max(1, iw))
  const canvas = document.createElement('canvas')
  const width = (canvas.width = Math.max(16, Math.ceil(iw * scale + 8)))
  canvas.height = 48
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, 48)
  ctx.translate((width - iw * scale) / 2 - left * scale, (48 - ih * scale) / 2 - top * scale)
  draw(ctx, strokes, w * scale, h * scale, Math.min(4, Math.max(1.25, 4 * scale)))
  const rgba = ctx.getImageData(0, 0, width, 48).data
  const size = 48 * width,
    pixels = new Float32Array(size * 3)
  for (let i = 0; i < size; i++) pixels[i] = pixels[i + size] = pixels[i + size * 2] = rgba[i * 4] / 127.5 - 1
  return { pixels, width }
}
let busy = false
export async function recognize(strokes: Stroke[], w: number, h: number) {
  if (busy) throw Error('上一次识别正在完成，请稍后重试。')
  const image = inputImage(strokes, w, h)
  busy = true
  try {
    if (!worker && __WEB_INK__) worker = new Worker('./handwriting/worker.js')
    if (!worker) {
      const url = URL.createObjectURL(new Blob([await load()], { type: 'text/javascript' }))
      try {
        worker = new Worker(url)
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    const channel = worker
    return await new Promise<string>((resolve, reject) => {
      function finish(error?: string, answer = '') {
        clearTimeout(timer)
        channel.onmessage = null
        channel.onerror = null
        if (error) {
          channel.terminate()
          worker = undefined
          reject(Error(error))
        } else resolve(answer)
      }
      const timer = setTimeout(() => finish('识别超时，请重试或用键盘输入。'), 60000)
      channel.onerror = (e) => {
        console.warn(e.message)
        finish('手写引擎启动失败，请用较新版浏览器打开。')
      }
      channel.onmessage = (e) => {
        if (e.data.error) {
          console.warn(e.data.error)
          finish('手写识别失败，可重试或用键盘输入。')
          return
        }
        finish(
          undefined,
          e.data.tokens
            .map((t: { text: string }) => t.text)
            .join('')
            .trim(),
        )
      }
      channel.postMessage(image, [image.pixels.buffer])
    })
  } finally {
    busy = false
  }
}
