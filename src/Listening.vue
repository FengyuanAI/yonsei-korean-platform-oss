<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  PhSpeakerHigh,
  PhPlay,
  PhStop,
  PhEye,
  PhEyeSlash,
  PhCheckCircle,
  PhArrowCounterClockwise,
  PhCaretRight,
} from '@phosphor-icons/vue'
import listeningRaw from '../data/listening.json'

interface DialogueLine {
  speaker: string
  ko: string
  zh: string
}
interface ListeningTrack {
  id: string
  book: number
  lesson: number
  unit: number
  page: number
  title: string
  lines: DialogueLine[]
  tips: string[]
  points: string[]
  question: string
  answer: string
}

const tracks = listeningRaw as ListeningTrack[]

const props = defineProps<{
  reviewId?: string
  playClip?: (text: string, rate?: number) => Promise<void>
}>()

const emit = defineEmits<{
  play: [text: string, rate?: number]
  stop: []
  result: [id: string, pass: boolean, label?: string]
}>()

type RevealMode = 'blind' | 'ko' | 'both'

const lessonFilter = ref<number | 'all'>('all')
const activeId = ref<string>(tracks[0]?.id || '')
const rate = ref<0.75 | 1>(1)
const reveal = ref<RevealMode>('blind')
const showAnswer = ref(false)
const showNotes = ref(false)
const playingLineIdx = ref<number | null>(null)
const isPlayingAll = ref(false)
const checkedStatus = ref<Record<string, boolean>>({})

let playToken = 0
let fallbackTimer: ReturnType<typeof setTimeout> | null = null

const lessons = computed(() => [...new Set(tracks.map((t) => t.lesson))].sort((a, b) => a - b))

const visibleTracks = computed(() =>
  lessonFilter.value === 'all' ? tracks : tracks.filter((t) => t.lesson === lessonFilter.value),
)

const activeTrack = computed(
  () => tracks.find((t) => t.id === activeId.value) || visibleTracks.value[0] || tracks[0],
)

function stopPlayback() {
  playToken++
  isPlayingAll.value = false
  playingLineIdx.value = null
  if (fallbackTimer !== null) {
    clearTimeout(fallbackTimer)
    fallbackTimer = null
  }
  emit('stop')
}

function selectTrack(t: ListeningTrack) {
  stopPlayback()
  activeId.value = t.id
  reveal.value = 'blind'
  showAnswer.value = false
  showNotes.value = false
}

function setLessonFilter(l: number | 'all') {
  lessonFilter.value = l
  if (visibleTracks.value.length && !visibleTracks.value.some((t) => t.id === activeId.value)) {
    selectTrack(visibleTracks.value[0])
  }
}

function playSingleLine(idx: number) {
  if (!activeTrack.value) return
  stopPlayback()
  const line = activeTrack.value.lines[idx]
  if (!line) return
  playingLineIdx.value = idx
  if (props.playClip) {
    const token = ++playToken
    props.playClip(line.ko, rate.value).finally(() => {
      if (token === playToken) playingLineIdx.value = null
    })
  } else {
    emit('play', line.ko, rate.value)
  }
}

async function playAllLines() {
  if (!activeTrack.value) return
  if (isPlayingAll.value) {
    stopPlayback()
    return
  }
  stopPlayback()
  const token = ++playToken
  isPlayingAll.value = true
  const lines = activeTrack.value.lines

  for (let i = 0; i < lines.length; i++) {
    if (token !== playToken) return
    playingLineIdx.value = i
    const text = lines[i].ko
    if (props.playClip) {
      try {
        await props.playClip(text, rate.value)
      } catch {
        // Ignore playback interruption
      }
      if (token !== playToken) return
      await new Promise<void>((resolve) => {
        fallbackTimer = setTimeout(resolve, 260)
      })
    } else {
      emit('play', text, rate.value)
      const estMs = Math.max(1500, Math.round((text.length * 145) / rate.value))
      await new Promise<void>((resolve) => {
        fallbackTimer = setTimeout(resolve, estMs)
      })
    }
  }

  if (token === playToken) {
    isPlayingAll.value = false
    playingLineIdx.value = null
  }
}

function recordResult(pass: boolean) {
  if (!activeTrack.value) return
  const t = activeTrack.value
  checkedStatus.value[t.id] = pass
  const resultId = `listen:${t.id}`
  const label = `情景听力 · 第${t.lesson}课 ${t.title}`
  emit('result', resultId, pass, label)
}

function nextTrack() {
  const list = visibleTracks.value
  const idx = list.findIndex((t) => t.id === activeTrack.value?.id)
  if (idx >= 0 && list.length > 1) {
    selectTrack(list[(idx + 1) % list.length])
  }
}

function jumpToReview(id?: string) {
  if (!id) return
  const cleanId = id.replace(/^listen:/, '')
  const found = tracks.find((t) => t.id === cleanId)
  if (!found) return
  lessonFilter.value = 'all'
  selectTrack(found)
}

watch(
  () => props.reviewId,
  (id) => jumpToReview(id),
  { immediate: true },
)
onBeforeUnmount(() => stopPlayback())
</script>

<template>
  <section class="listen-wrap">
    <header class="head">
      <div>
        <div class="eyebrow">第一册 · 原创情景对话（{{ tracks.length }} 篇）</div>
        <h1>对话听力 <small lang="ko">듣기 · 대화</small></h1>
      </div>
      <div class="speed" role="group" aria-label="语速切换">
        <button :class="{ on: rate === 0.75 }" @click="rate = 0.75">0.75x 慢速</button>
        <button :class="{ on: rate === 1 }" @click="rate = 1">1.0x 常速</button>
      </div>
    </header>

    <div v-if="!reviewId" class="lesson-pills" role="group" aria-label="按课筛选">
      <button :class="{ on: lessonFilter === 'all' }" @click="setLessonFilter('all')">
        全部 ({{ tracks.length }})
      </button>
      <button v-for="l in lessons" :key="l" :class="{ on: lessonFilter === l }" @click="setLessonFilter(l)">
        第 {{ l }} 课
      </button>
    </div>

    <div class="listen-grid">
      <aside v-if="!reviewId" class="card track-list">
        <div class="list-head">听力目录（{{ visibleTracks.length }}）</div>
        <div class="list-scroll">
          <button
            v-for="t in visibleTracks"
            :key="t.id"
            class="track-item"
            :class="{ on: activeTrack?.id === t.id }"
            @click="selectTrack(t)"
          >
            <div class="track-top">
              <span class="tag">第 {{ t.lesson }} 课 · 单元 {{ t.unit }}</span>
              <span v-if="checkedStatus[t.id] === true" class="dot ok">已懂</span>
              <span v-else-if="checkedStatus[t.id] === false" class="dot again">待复听</span>
            </div>
            <div class="track-title">{{ t.title }}</div>
          </button>
        </div>
      </aside>

      <div v-if="activeTrack" class="main-col">
        <article class="card player-card">
          <div class="player-head">
            <div>
              <div class="tag">第 {{ activeTrack.lesson }} 课 · 第 {{ activeTrack.unit }} 单元</div>
              <h2>{{ activeTrack.title }}</h2>
            </div>
            <div class="player-actions">
              <button class="primary" @click="playAllLines">
                <PhStop v-if="isPlayingAll" weight="fill" />
                <PhPlay v-else weight="fill" />
                <span>{{ isPlayingAll ? '停止连播' : '整段连播' }}</span>
              </button>
            </div>
          </div>

          <div class="reveal-bar" role="group" aria-label="原文显示模式">
            <button :class="{ on: reveal === 'blind' }" @click="reveal = 'blind'">
              <PhEyeSlash />盲听模式
            </button>
            <button :class="{ on: reveal === 'ko' }" @click="reveal = 'ko'"><PhEye />显示韩文</button>
            <button :class="{ on: reveal === 'both' }" @click="reveal = 'both'"><PhEye />中韩对照</button>
          </div>

          <div v-if="reveal === 'blind'" class="blind-box">
            <p>
              已隐藏对话原文（共
              {{ activeTrack.lines.length }} 句）。先点击「整段连播」盲听并尝试回答下方问题，再切到「显示韩文
              / 中韩对照」精听核对。
            </p>
            <div class="blind-dots">
              <button
                v-for="(ln, idx) in activeTrack.lines"
                :key="'b-' + idx"
                class="line-dot"
                :class="{ playing: playingLineIdx === idx }"
                @click="playSingleLine(idx)"
              >
                <PhSpeakerHigh />第 {{ idx + 1 }} 句
              </button>
            </div>
          </div>

          <div v-else class="dialogue-lines">
            <button
              v-for="(ln, idx) in activeTrack.lines"
              :key="idx"
              class="line-row"
              :class="{ playing: playingLineIdx === idx }"
              @click="playSingleLine(idx)"
            >
              <span class="speaker" lang="ko">{{ ln.speaker }}</span>
              <div class="line-body">
                <div class="line-ko" lang="ko">{{ ln.ko }}</div>
                <div v-if="reveal === 'both'" class="line-zh">{{ ln.zh }}</div>
              </div>
              <PhSpeakerHigh class="line-icon" />
            </button>
          </div>
        </article>

        <article class="card qa-card">
          <h3>听力理解小测</h3>
          <p class="qa-q">{{ activeTrack.question }}</p>
          <div class="qa-controls">
            <button class="subtle" @click="showAnswer = !showAnswer">
              {{ showAnswer ? '收起参考答案' : '查看参考答案' }}
            </button>
            <button class="subtle" @click="showNotes = !showNotes">
              {{ showNotes ? '收起听力技巧与要点' : '听力技巧与语法要点' }}
            </button>
          </div>
          <div v-if="showAnswer" class="qa-answer">
            <strong>参考答案：</strong><span lang="ko">{{ activeTrack.answer }}</span>
          </div>
          <div v-if="showNotes" class="notes-box">
            <div v-if="activeTrack.tips.length">
              <strong>听力抓重点</strong>
              <ul>
                <li v-for="(tip, i) in activeTrack.tips" :key="'t-' + i">{{ tip }}</li>
              </ul>
            </div>
            <div v-if="activeTrack.points.length">
              <strong>核心语法与表达</strong>
              <ul>
                <li v-for="(pt, i) in activeTrack.points" :key="'p-' + i">{{ pt }}</li>
              </ul>
            </div>
          </div>

          <p v-if="checkedStatus[activeTrack.id] !== undefined" role="status">
            {{
              checkedStatus[activeTrack.id] ? '已记录听懂，稍后按计划复习。' : '已加入错题本，可以再听一次。'
            }}
          </p>
          <div class="self-check">
            <button
              class="primary"
              :disabled="checkedStatus[activeTrack.id] === true"
              @click="recordResult(true)"
            >
              <PhCheckCircle weight="fill" />听懂了
            </button>
            <button
              class="warn"
              :disabled="checkedStatus[activeTrack.id] === false"
              @click="recordResult(false)"
            >
              <PhArrowCounterClockwise />没听懂 · 加入错题
            </button>
            <button v-if="!reviewId" class="subtle" @click="nextTrack">
              下一篇 <PhCaretRight weight="bold" />
            </button>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.listen-wrap {
  display: grid;
  gap: 16px;
}
.head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
}
.eyebrow {
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 4px;
}
h1 {
  font-size: clamp(22px, 3vw, 28px);
  display: flex;
  align-items: baseline;
  gap: 10px;
}
h1 small {
  font-size: 15px;
  color: var(--muted);
  font-weight: 500;
}
h2 {
  font-size: 19px;
  margin-top: 4px;
}
h3 {
  font-size: 16px;
}
.speed,
.lesson-pills,
.reveal-bar,
.qa-controls,
.self-check {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.speed button,
.lesson-pills button,
.reveal-bar button {
  padding: 6px 13px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--paper);
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
}
.speed button.on,
.lesson-pills button.on,
.reveal-bar button.on {
  background: var(--teal);
  border-color: var(--teal);
  color: #fff;
}
.listen-grid {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
.card {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 18px;
}
.track-list {
  display: grid;
  gap: 10px;
}
.list-head {
  font-size: 14px;
  font-weight: 700;
}
.list-scroll {
  display: grid;
  gap: 6px;
  max-height: 540px;
  overflow-y: auto;
  padding-right: 2px;
}
.track-item {
  width: 100%;
  display: grid;
  justify-items: start;
  gap: 4px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid transparent;
  background: #fafbf9;
  text-align: left;
}
.track-item:hover {
  border-color: var(--line);
  background: var(--soft);
}
.track-item.on {
  border-color: var(--teal);
  background: var(--soft);
}
.track-top {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
}
.tag {
  font-size: 12px;
  color: var(--muted);
  font-weight: 600;
}
.dot {
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 999px;
  font-weight: 600;
}
.dot.ok {
  background: #dff3ea;
  color: var(--teal);
}
.dot.again {
  background: #fdeee9;
  color: var(--red);
}
.track-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
}
.main-col {
  display: grid;
  gap: 14px;
  min-width: 0;
}
.player-card,
.qa-card {
  display: grid;
  gap: 14px;
}
.player-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.primary {
  padding: 9px 18px;
  border-radius: 12px;
  background: var(--teal);
  color: #fff;
  font-weight: 600;
}
.primary:hover {
  color: #fff;
  filter: brightness(1.06);
}
.subtle {
  padding: 8px 14px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--paper);
  color: var(--muted);
  font-size: 13.5px;
}
.warn {
  padding: 9px 15px;
  border-radius: 12px;
  border: 1px solid #ecc6bc;
  background: #fff6f3;
  color: var(--red);
  font-weight: 600;
}
.blind-box {
  background: var(--peach);
  border: 1px solid #eedec6;
  border-radius: 14px;
  padding: 16px;
  display: grid;
  gap: 12px;
  color: #6b4f36;
  font-size: 14px;
  line-height: 1.6;
}
.blind-dots {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.line-dot {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid #e5d2b5;
  background: var(--paper);
  font-size: 13px;
}
.line-dot.playing {
  border-color: var(--teal);
  background: var(--teal);
  color: #fff;
}
.dialogue-lines {
  display: grid;
  gap: 8px;
}
.line-row {
  width: 100%;
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr) 22px;
  align-items: start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: #fafbf9;
  text-align: left;
}
.line-row:hover,
.line-row.playing {
  border-color: var(--teal);
  background: var(--soft);
}
.speaker {
  font-size: 13px;
  font-weight: 700;
  color: var(--teal);
  padding-top: 2px;
}
.line-body {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.line-ko {
  font-size: 16px;
  font-weight: 600;
  color: var(--ink);
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.line-zh {
  font-size: 13.5px;
  color: var(--muted);
  line-height: 1.5;
}
.line-icon {
  color: var(--teal);
  margin-top: 3px;
}
.qa-q {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.5;
}
.qa-answer {
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--soft);
  border: 1px solid #bfe0d4;
  font-size: 14px;
  line-height: 1.5;
}
.notes-box {
  padding: 12px 14px;
  border-radius: 12px;
  background: #fafbf9;
  border: 1px solid var(--line);
  display: grid;
  gap: 10px;
  font-size: 13.5px;
}
.notes-box ul {
  margin: 6px 0 0 18px;
  padding: 0;
  display: grid;
  gap: 4px;
  color: var(--muted);
}
@media (max-width: 820px) {
  .listen-grid {
    grid-template-columns: 1fr;
  }
  .list-scroll {
    display: flex;
    overflow-x: auto;
    scroll-snap-type: x proximity;
  }
  .list-scroll button {
    min-width: 145px;
    scroll-snap-align: start;
  }
  .lesson-pills {
    flex-wrap: nowrap;
    overflow-x: auto;
    max-width: 100%;
  }
  .lesson-pills button {
    flex-shrink: 0;
  }
  .listen-grid,
  .track-list,
  .listen-wrap {
    min-width: 0;
    grid-template-columns: minmax(0, 1fr);
  }
  .listen-wrap > * {
    min-width: 0;
  }

  .card {
    padding: 14px;
  }
  .line-row {
    grid-template-columns: 60px minmax(0, 1fr) 20px;
  }
}
</style>
