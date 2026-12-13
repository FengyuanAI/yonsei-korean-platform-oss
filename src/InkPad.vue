<script setup lang="ts">
import { ref, onBeforeUnmount, onMounted } from 'vue'
import { draw, recognize, type Stroke } from './ink'
import { PhEraser, PhArrowCounterClockwise } from '@phosphor-icons/vue'
const emit = defineEmits<{ insert: [text: string] }>()
const canvas = ref<HTMLCanvasElement>(),
  message = ref('从左到右写一行韩文，字间稍留空隙。')
const strokes: Stroke[] = []
const active = ref(false),
  count = ref(0),
  busy = ref(false)
let pointer = -1,
  alive = true
function paint() {
  const el = canvas.value!
  const { width, height } = el.getBoundingClientRect(),
    ratio = Math.min(devicePixelRatio || 1, 3)
  el.width = width * ratio
  el.height = height * ratio
  const ctx = el.getContext('2d')!
  ctx.strokeStyle = '#183d38'
  draw(ctx, strokes, el.width, el.height, 4 * ratio)
  count.value = strokes.length
}
const observer = new ResizeObserver(paint)
onMounted(() => observer.observe(canvas.value!))
onBeforeUnmount(() => {
  alive = false
  observer.disconnect()
})
function down(e: PointerEvent) {
  if (!e.isPrimary || busy.value || active.value || e.button !== 0) return
  active.value = true
  pointer = e.pointerId
  canvas.value!.setPointerCapture(pointer)
  strokes.push([])
  move(e)
}
function move(e: PointerEvent) {
  if (!active.value || e.pointerId !== pointer) return
  const r = canvas.value!.getBoundingClientRect()
  const clamp = (n: number) => Math.max(0, Math.min(1, n))
  strokes.at(-1)!.push({ x: clamp((e.clientX - r.x) / r.width), y: clamp((e.clientY - r.y) / r.height) })
  paint()
}
function end(e: PointerEvent) {
  if (e.pointerId === pointer) active.value = false
}
function clear(undo = false) {
  if (active.value || busy.value) return
  strokes.length = undo ? Math.max(0, strokes.length - 1) : 0
  paint()
  message.value = '从左到右写一行韩文，字间稍留空隙。'
}
async function read() {
  busy.value = true
  message.value = '正在本机识别，首次加载可能需要几秒…'
  try {
    const box = canvas.value!.getBoundingClientRect()
    const text = await recognize(strokes, box.width, box.height)
    if (!alive) return
    if (!text) {
      message.value = '没有认出文字，请放大字形重新书写。'
      return
    }
    emit('insert', text)
    strokes.length = 0
    paint()
    message.value = '已填入「' + text + '」，可以继续写或用键盘修改。'
  } catch (e) {
    message.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="ink">
    <canvas
      ref="canvas"
      aria-label="韩语手写区"
      @pointerdown="down"
      @pointermove="move"
      @pointerup="end"
      @pointercancel="end"
      @lostpointercapture="end"
    />
    <small role="status">{{ message }}</small>
    <div>
      <button :disabled="!count || active || busy" @click="clear(true)">
        <PhArrowCounterClockwise />撤销</button
      ><button :disabled="!count || busy" @click="clear()"><PhEraser />清空</button>
      <button class="primary" :disabled="!count || active || busy" @click="read">
        {{ busy ? '识别中…' : '识别并填入' }}
      </button>
    </div>
  </section>
</template>
<style scoped>
.ink {
  margin: 12px 0;
}
canvas {
  display: block;
  width: 100%;
  height: clamp(118px, 23vh, 172px);
  touch-action: none;
  border-radius: 12px;
  box-shadow: inset 0 0 0 1px #cadcd5;
  cursor: crosshair;
  background:
    linear-gradient(#e5eeea 1px, transparent 1px), linear-gradient(90deg, #e5eeea 1px, transparent 1px),
    #f9fbf7;
  background-size: 32px 32px;
  background-position: center;
}
small {
  display: block;
  margin: 10px 0;
}
.ink div {
  display: flex;
  gap: 14px;
  align-items: center;
}
.ink button {
  font-size: 13px;
  gap: 4px;
}
.ink button:disabled {
  opacity: 0.5;
}
.ink .primary {
  margin-left: auto;
  padding: 9px 12px;
  min-height: 38px;
}
</style>
