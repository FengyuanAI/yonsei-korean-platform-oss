<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  PhMicrophone,
  PhPlay,
  PhStop,
  PhSpeakerHigh,
  PhTrash,
  PhWaveform,
  PhArrowsLeftRight,
} from '@phosphor-icons/vue'
import type { Example } from '../shared'
const props = defineProps<{ samples: Example[]; playClip: (text: string, rate?: number) => Promise<void> }>()
const emit = defineEmits<{ stop: [] }>()
const index = ref(0),
  sample = computed(() => props.samples[index.value])
const status = ref(''),
  error = ref(''),
  url = ref(''),
  time = ref(0),
  slow = ref(false)
let stream: MediaStream | undefined, recorder: MediaRecorder | undefined, mine: HTMLAudioElement | undefined
let epoch = 0,
  timer = 0,
  started = 0
const active = computed(() => ['正在录音', '等待麦克风权限', '正在处理'].includes(status.value))
function release() {
  clearInterval(timer)
  stream?.getTracks().forEach((t) => t.stop())
  stream = undefined
}
function stop() {
  epoch++
  emit('stop')
  mine?.pause()
  mine = undefined
  if (recorder?.state === 'recording') recorder.stop()
  release()
  status.value = ''
}
function clear() {
  stop()
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = ''
  time.value = 0
  error.value = ''
}
function select(i: number) {
  if (index.value === i) return
  clear()
  index.value = i
}
async function record() {
  stop()
  const current = epoch
  error.value = ''
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    error.value = '当前浏览器无法录音，请在支持麦克风的浏览器中打开。'
    return
  }
  status.value = '等待麦克风权限'
  try {
    const input = await navigator.mediaDevices.getUserMedia({ audio: true })
    if (current !== epoch) {
      input.getTracks().forEach((t) => t.stop())
      return
    }
    stream = input
    const chunks: Blob[] = []
    const r = (recorder = new MediaRecorder(input))
    r.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    r.onerror = () => {
      if (current === epoch) {
        stop()
        error.value = '录音中断，请重新录制。'
      }
    }
    r.onstop = () => {
      if (current !== epoch) return
      release()
      status.value = ''
      if (!chunks.length) {
        error.value = '没有收到声音，请检查麦克风后重试。'
        return
      }
      if (url.value) URL.revokeObjectURL(url.value)
      url.value = URL.createObjectURL(new Blob(chunks, { type: r.mimeType || chunks[0].type }))
    }
    r.start()
    time.value = 0
    started = performance.now()
    status.value = '正在录音'
    timer = window.setInterval(() => {
      time.value = Math.floor((performance.now() - started) / 1000)
      if (time.value >= 30) finish()
    }, 200)
  } catch (e) {
    if (current !== epoch) return
    stop()
    error.value =
      (e as Error).name === 'NotAllowedError'
        ? '未获得麦克风权限。允许浏览器使用麦克风后可重试。'
        : '未找到可用的麦克风，请检查设备后重试。'
  }
}
function finish() {
  if (recorder?.state !== 'recording') {
    stop()
    return
  }
  status.value = '正在处理'
  recorder.stop()
  release()
}
async function play(mode: 'a' | 'b' | 'both') {
  stop()
  const current = epoch
  error.value = ''
  if (mode !== 'b') {
    status.value = 'A · 示范音'
    await props.playClip(sample.value.ko, slow.value ? 0.75 : 1)
    if (epoch !== current) return
  }
  if (mode === 'a') {
    status.value = ''
    return
  }
  if (!url.value) {
    status.value = ''
    return
  }
  status.value = 'B · 我的录音'
  const audio = (mine = new Audio(url.value))
  audio.onended = () => {
    if (epoch === current) status.value = ''
  }
  audio.onerror = () => {
    if (epoch === current) {
      stop()
      error.value = '录音暂时无法播放，请重新录制。'
    }
  }
  try {
    await audio.play()
  } catch {
    if (epoch === current) {
      stop()
      error.value = '请点击「我的录音」单独播放。'
    }
  }
}
onBeforeUnmount(clear)
</script>
<template>
  <section class="shadow">
    <div class="heading">
      <h1>跟读对比 <span lang="ko">따라 읽기</span></h1>
    </div>
    <div class="layout">
      <article class="panel">
        <div class="script">
          <div class="between">
            <b>第 {{ index + 1 }} / {{ samples.length }} 条</b
            ><label><input type="checkbox" v-model="slow" :disabled="active" />0.75× 慢速示范</label>
          </div>
          <h2 lang="ko">{{ sample.ko }}</h2>
          <p>{{ sample.zh }}</p>
          <button class="demo" :disabled="active" @click="play('a')"><PhSpeakerHigh />A · 示范音</button>
        </div>
        <div class="studio">
          <div class="signal" :class="{ live: status === '正在录音' }" aria-live="polite">
            <PhWaveform />{{ status || (url ? '录音已就绪' : '听完示范，再跟读一遍') }}
            <span v-if="active || url">{{ time }} s</span>
          </div>
          <div class="ctls">
            <button v-if="active" class="red" @click="finish">
              <PhStop weight="fill" />{{ status === '等待麦克风权限' ? '取消' : '停止录音' }}
            </button>
            <button v-else class="primary" @click="record">
              <PhMicrophone />{{ url ? '重新录音' : '开始录音' }}
            </button>
            <button :disabled="!url || active" @click="play('b')">
              <PhPlay weight="fill" />B · 我的录音
            </button>
            <button :disabled="!url || active" @click="play('both')"><PhArrowsLeftRight />A/B 对比</button>
            <button v-if="status && !active" @click="stop">停止播放</button>
            <button v-if="url && !active" @click="clear" aria-label="删除录音"><PhTrash /></button>
          </div>
          <p role="alert" v-if="error">{{ error }}</p>
          <small
            >每段最多 30 秒，录音只在本页临时保存。切换词句或离开时清除。A/B
            对比会先播放示范音，再播放你的录音。</small
          >
        </div>
      </article>
      <aside class="panel">
        <h3>选择跟读内容</h3>
        <div class="samples">
          <button v-for="(s, i) of samples" :key="i" :class="{ selected: index === i }" @click="select(i)">
            <b lang="ko">{{ s.ko }}</b
            ><small>{{ s.zh }}</small>
          </button>
        </div>
      </aside>
    </div>
  </section>
</template>
<style scoped>
.script {
  padding: 30px;
  text-align: center;
  background: linear-gradient(125deg, #fff7eb, #ffe7c7);
}
.script .between {
  font-size: 13px;
  color: #885532;
  flex-wrap: wrap;
}
h2 {
  font-size: clamp(27px, 3.6vw, 43px);
  margin: 40px 0 12px;
  word-break: keep-all;
  overflow-wrap: anywhere;
}
p {
  line-height: 1.75;
  color: #586563;
}
.demo,
.ctls button {
  border-radius: 13px;
  padding: 12px 18px;
  font-weight: 650;
}
.demo {
  margin-top: 24px;
  background: white;
  color: #af4b25;
}
.studio {
  padding: 26px;
}
.signal,
.ctls {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
}
.signal {
  min-height: 42px;
  color: var(--teal);
  font-weight: 650;
}
.signal svg {
  width: 28px;
  height: 28px;
}
.live,
p[role='alert'] {
  color: #ad3f23;
}
.ctls {
  margin: 14px 0 18px;
}
.ctls button:not(.primary, .red) {
  color: var(--teal);
  background: var(--soft);
}
.ctls .red {
  background: #b93e2d;
  color: white;
}
button:disabled {
  opacity: 0.52;
}
small {
  display: block;
  line-height: 1.7;
}
aside {
  padding: 20px;
}
aside h3 {
  margin: 0 0 12px;
}
.samples {
  max-height: 405px;
  overflow: auto;
}
.samples button {
  width: 100%;
  flex-direction: column;
  align-items: start;
  text-align: left;
  border-radius: 10px;
  gap: 2px;
  padding: 11px 14px;
  overflow-wrap: anywhere;
}
.samples button:hover {
  background: var(--soft);
}
@media (max-width: 600px) {
  .script,
  .studio {
    padding: 18px;
  }
  .ctls button {
    font-size: 14px;
    padding: 10px 13px;
  }
}
</style>
