<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  PhSpeakerHigh,
  PhCheckCircle,
  PhXCircle,
  PhArrowCounterClockwise,
  PhCaretRight,
} from '@phosphor-icons/vue'
import sentencesRaw from '../data/sentences.json'

interface ScrambleItem {
  id: string
  book: number
  lesson: number
  zh: string
  ko: string
  chunks: string[]
  grammarPoint: string
  explain: string
}
interface ConfusablePairItem {
  pattern: string
  core: string
  exampleKo: string
  exampleZh: string
}
interface ConfusableQuestion {
  id: string
  book: number
  sentence: string
  translation: string
  answer: string
  options: string[]
  completeKo: string
  explain: string
}
interface ConfusableGroup {
  id: string
  book: number
  title: string
  keyDiff: string
  pair: ConfusablePairItem[]
  questions: ConfusableQuestion[]
}
interface SentencesDataset {
  scrambles: ScrambleItem[]
  confusables: ConfusableGroup[]
}

const data = sentencesRaw as SentencesDataset

const props = defineProps<{
  reviewId?: string
}>()

const emit = defineEmits<{
  play: [text: string, rate?: number]
  stop: []
  result: [id: string, pass: boolean, label?: string]
}>()

type ModeTab = 'scramble' | 'confusable'

const mode = ref<ModeTab>('scramble')
const rate = ref<0.75 | 1>(1)
const bookFilter = ref<number | 'all'>('all')

// Scramble state
const scrambleIdx = ref(0)
const pickedIndices = ref<number[]>([])
const scrambleChecked = ref<null | boolean>(null)
const scrambleStats = ref({ done: 0, correct: 0 })

// Confusable grammar state
const activeGroupId = ref<string>(data.confusables[0]?.id || '')
const answeredMap = ref<Record<string, string>>({})

const filteredScrambles = computed(() =>
  bookFilter.value === 'all' ? data.scrambles : data.scrambles.filter((s) => s.book === bookFilter.value),
)

const currentScramble = computed(
  () => filteredScrambles.value[scrambleIdx.value] || filteredScrambles.value[0],
)

// Deterministic shuffle of chunks so chunk order is never trivially identical to answer
const shuffledChunks = computed(() => {
  const item = currentScramble.value
  if (!item) return []
  const indexed = item.chunks.map((text, origIdx) => ({ text, origIdx }))
  let seed = 17
  for (const ch of item.id) seed = (seed * 37 + ch.charCodeAt(0)) % 1009
  for (let i = indexed.length - 1; i > 0; i--) {
    seed = (seed * 41 + 13) % 1009
    const j = seed % (i + 1)
    ;[indexed[i], indexed[j]] = [indexed[j], indexed[i]]
  }
  if (indexed.every((x, i) => x.origIdx === i) && indexed.length > 1) {
    ;[indexed[0], indexed[indexed.length - 1]] = [indexed[indexed.length - 1], indexed[0]]
  }
  return indexed
})

const assembledText = computed(() =>
  pickedIndices.value
    .map((idx) => shuffledChunks.value[idx]?.text || '')
    .filter(Boolean)
    .join(' '),
)

const filteredConfusables = computed(() =>
  bookFilter.value === 'all' ? data.confusables : data.confusables.filter((c) => c.book === bookFilter.value),
)

const activeGroup = computed(
  () =>
    filteredConfusables.value.find((c) => c.id === activeGroupId.value) ||
    filteredConfusables.value[0] ||
    data.confusables[0],
)

function speak(text: string) {
  emit('play', text, rate.value)
}

function setBook(b: number | 'all') {
  emit('stop')
  bookFilter.value = b
  scrambleIdx.value = 0
  pickedIndices.value = []
  scrambleChecked.value = null
  if (
    filteredConfusables.value.length &&
    !filteredConfusables.value.some((c) => c.id === activeGroupId.value)
  ) {
    activeGroupId.value = filteredConfusables.value[0].id
  }
}

function pickChunk(poolIdx: number) {
  if (scrambleChecked.value !== null) return
  if (pickedIndices.value.includes(poolIdx)) return
  pickedIndices.value = [...pickedIndices.value, poolIdx]
}

function unpickChunk(pos: number) {
  if (scrambleChecked.value !== null) return
  pickedIndices.value = pickedIndices.value.filter((_, i) => i !== pos)
}

function clearPicked() {
  if (scrambleChecked.value !== null) return
  pickedIndices.value = []
}

function submitScramble() {
  if (!currentScramble.value || scrambleChecked.value !== null) return
  if (pickedIndices.value.length !== currentScramble.value.chunks.length) return
  const pass = assembledText.value.trim() === currentScramble.value.ko.trim()
  scrambleChecked.value = pass
  scrambleStats.value.done++
  if (pass) scrambleStats.value.correct++
  const label = `连词成句 · 第${currentScramble.value.book}册 ${currentScramble.value.zh}`
  emit('result', currentScramble.value.id, pass, label)
}

function nextScramble() {
  emit('stop')
  pickedIndices.value = []
  scrambleChecked.value = null
  scrambleIdx.value = (scrambleIdx.value + 1) % filteredScrambles.value.length
}

function retryScramble() {
  pickedIndices.value = []
  scrambleChecked.value = null
}

function rotatedOptions(q: ConfusableQuestion): string[] {
  let hash = 0
  for (const ch of q.id) hash = (hash * 31 + ch.charCodeAt(0)) % 997
  const shift = hash % q.options.length
  return [...q.options.slice(shift), ...q.options.slice(0, shift)]
}

function chooseConfusableOption(q: ConfusableQuestion, opt: string, groupTitle: string) {
  if (answeredMap.value[q.id]) return
  answeredMap.value = { ...answeredMap.value, [q.id]: opt }
  const pass = opt === q.answer
  const label = `语法辨析 · ${groupTitle}`
  emit('result', q.id, pass, label)
}

function resetConfusableQuestion(qId: string) {
  const next = { ...answeredMap.value }
  delete next[qId]
  answeredMap.value = next
}

function jumpToReview(id?: string) {
  if (!id) return
  const sIdx = data.scrambles.findIndex((s) => s.id === id)
  if (sIdx >= 0) {
    emit('stop')
    mode.value = 'scramble'
    bookFilter.value = 'all'
    scrambleIdx.value = sIdx
    pickedIndices.value = []
    scrambleChecked.value = null
    return
  }
  const grp = data.confusables.find((c) => c.id === id || c.questions.some((q) => q.id === id))
  if (grp) {
    emit('stop')
    mode.value = 'confusable'
    bookFilter.value = 'all'
    activeGroupId.value = grp.id
    if (answeredMap.value[id]) resetConfusableQuestion(id)
  }
}

watch(
  () => props.reviewId,
  (id) => jumpToReview(id),
  { immediate: true },
)
onBeforeUnmount(() => emit('stop'))
</script>

<template>
  <section class="sent-wrap">
    <header class="head">
      <div>
        <div class="eyebrow">延世韩国语 1–6 册 · 词块拼句 & 近义语法辨析</div>
        <h1>组句与辨析 <small lang="ko">문장 만들기 · 문법 비교</small></h1>
      </div>
      <div class="speed" role="group" aria-label="语速切换">
        <button :class="{ on: rate === 0.75 }" @click="rate = 0.75">0.75x 慢速</button>
        <button :class="{ on: rate === 1 }" @click="rate = 1">1.0x 常速</button>
      </div>
    </header>

    <div v-if="!reviewId" class="controls-row">
      <div class="subtabs" role="tablist" aria-label="句型训练模式">
        <button :class="{ on: mode === 'scramble' }" @click="mode = 'scramble'">
          连词成句（{{ data.scrambles.length }}）
        </button>
        <button :class="{ on: mode === 'confusable' }" @click="mode = 'confusable'">
          近义语法辨析（{{ data.confusables.length }} 组）
        </button>
      </div>

      <div class="book-pills" role="group" aria-label="按册筛选">
        <button :class="{ on: bookFilter === 'all' }" @click="setBook('all')">全部册次</button>
        <button
          v-for="b in [1, 2, 3, 4, 5, 6]"
          :key="b"
          :class="{ on: bookFilter === b }"
          @click="setBook(b)"
        >
          第 {{ b }} 册
        </button>
      </div>
    </div>

    <!-- 1. Sentence Scramble -->
    <div v-if="mode === 'scramble' && currentScramble" class="card scramble-card">
      <div class="top-meta">
        <span class="tag">
          第 {{ currentScramble.book }} 册 · 第 {{ currentScramble.lesson }} 课 ·
          {{ currentScramble.grammarPoint }}
        </span>
        <span v-if="!reviewId" class="counter">
          第 {{ scrambleIdx + 1 }} / {{ filteredScrambles.length }} 题
          <template v-if="scrambleStats.done">
            · 正确 {{ scrambleStats.correct }} / {{ scrambleStats.done }}</template
          >
        </span>
      </div>

      <div class="zh-box">
        <div class="zh-label">请将下方韩语词块按正确语序拼成完整句子</div>
        <div class="zh-text">{{ currentScramble.zh }}</div>
      </div>

      <div class="answer-tray" :class="{ ok: scrambleChecked === true, bad: scrambleChecked === false }">
        <span v-if="!pickedIndices.length" class="placeholder">点击下方词块依次拼句…</span>
        <button
          v-for="(poolIdx, pos) in pickedIndices"
          :key="'picked-' + poolIdx"
          class="chunk picked"
          :disabled="scrambleChecked !== null"
          @click="unpickChunk(pos)"
        >
          <span lang="ko">{{ shuffledChunks[poolIdx]?.text }}</span>
        </button>
      </div>

      <div class="chunk-bank">
        <button
          v-for="(chunk, poolIdx) in shuffledChunks"
          :key="'bank-' + poolIdx"
          class="chunk"
          :class="{ used: pickedIndices.includes(poolIdx) }"
          :disabled="pickedIndices.includes(poolIdx) || scrambleChecked !== null"
          @click="pickChunk(poolIdx)"
        >
          <span lang="ko">{{ chunk.text }}</span>
        </button>
      </div>

      <div class="action-bar">
        <button
          class="primary"
          :disabled="pickedIndices.length !== currentScramble.chunks.length || scrambleChecked !== null"
          @click="submitScramble"
        >
          提交检查
        </button>
        <button
          class="subtle"
          :disabled="!pickedIndices.length || scrambleChecked !== null"
          @click="clearPicked"
        >
          <PhArrowCounterClockwise />清空重排
        </button>
        <button class="subtle" @click="speak(currentScramble.ko)"><PhSpeakerHigh />听参考句读音</button>
      </div>

      <div
        v-if="scrambleChecked !== null"
        class="feedback"
        role="status"
        aria-live="polite"
        :class="{ ok: scrambleChecked }"
      >
        <div class="fb-head">
          <PhCheckCircle v-if="scrambleChecked" weight="fill" />
          <PhXCircle v-else weight="fill" />
          <strong>{{ scrambleChecked ? '语序完全正确！' : '与参考语序不同，请对照例句' }}</strong>
        </div>
        <div class="ref-line">
          <span lang="ko">{{ currentScramble.ko }}</span>
          <button class="mini-play" @click="speak(currentScramble.ko)"><PhSpeakerHigh />跟读</button>
        </div>
        <p class="fb-explain">{{ currentScramble.explain }}</p>
        <div class="fb-actions">
          <button v-if="!reviewId" class="primary" @click="nextScramble">
            下一题 <PhCaretRight weight="bold" />
          </button>
          <button v-if="!scrambleChecked" class="subtle" @click="retryScramble">再拼一次</button>
        </div>
      </div>
    </div>

    <!-- 2. Confusable Grammar Comparison & Context Drills -->
    <div v-else-if="activeGroup" class="conf-grid">
      <aside v-if="!reviewId" class="card conf-list">
        <div class="list-head">易混语法对照（{{ filteredConfusables.length }}）</div>
        <div class="list-scroll">
          <button
            v-for="g in filteredConfusables"
            :key="g.id"
            class="conf-item"
            :class="{ on: activeGroup.id === g.id }"
            @click="activeGroupId = g.id"
          >
            <span class="tag">第 {{ g.book }} 册</span>
            <span class="conf-title">{{ g.title }}</span>
          </button>
        </div>
      </aside>

      <div class="conf-main">
        <article class="card compare-card">
          <div class="tag">第 {{ activeGroup.book }} 册 · 近义语法对比</div>
          <h2>{{ activeGroup.title }}</h2>
          <p class="key-diff">{{ activeGroup.keyDiff }}</p>

          <div class="pair-grid">
            <div v-for="p in activeGroup.pair" :key="p.pattern" class="pair-box">
              <div class="pair-pattern" lang="ko">{{ p.pattern }}</div>
              <p class="pair-core">{{ p.core }}</p>
              <button class="ex-play" @click="speak(p.exampleKo)">
                <PhSpeakerHigh />
                <div>
                  <div class="ex-ko" lang="ko">{{ p.exampleKo }}</div>
                  <div class="ex-zh">{{ p.exampleZh }}</div>
                </div>
              </button>
            </div>
          </div>
        </article>

        <article class="card drill-card">
          <h3>语境辨析实战</h3>
          <div
            v-for="(q, idx) in activeGroup.questions.filter((q) => !reviewId || reviewId === q.id)"
            :key="q.id"
            class="q-block"
          >
            <div class="q-sentence" lang="ko">{{ idx + 1 }}. {{ q.sentence }}</div>
            <div class="q-trans">{{ q.translation }}</div>

            <div class="q-opts">
              <button
                v-for="opt in rotatedOptions(q)"
                :key="opt"
                class="q-opt"
                :class="{
                  right: answeredMap[q.id] && opt === q.answer,
                  wrong: answeredMap[q.id] === opt && opt !== q.answer,
                }"
                :disabled="Boolean(answeredMap[q.id])"
                @click="chooseConfusableOption(q, opt, activeGroup.title)"
              >
                <span lang="ko">{{ opt }}</span>
              </button>
            </div>

            <div v-if="answeredMap[q.id]" class="q-fb" :class="{ ok: answeredMap[q.id] === q.answer }">
              <div class="fb-head">
                <PhCheckCircle v-if="answeredMap[q.id] === q.answer" weight="fill" />
                <PhXCircle v-else weight="fill" />
                <strong>{{ answeredMap[q.id] === q.answer ? '选择正确！' : `正确答案：${q.answer}` }}</strong>
              </div>
              <div class="ref-line">
                <span lang="ko">{{ q.completeKo }}</span>
                <button class="mini-play" @click="speak(q.completeKo)"><PhSpeakerHigh />听整句</button>
                <button class="mini-play" @click="resetConfusableQuestion(q.id)">重做</button>
              </div>
              <p class="fb-explain">{{ q.explain }}</p>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.sent-wrap {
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
}
h3 {
  font-size: 16px;
}
.controls-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.speed,
.subtabs,
.book-pills,
.action-bar,
.fb-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.speed button,
.subtabs button,
.book-pills button {
  padding: 6px 13px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--paper);
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
}
.speed button.on,
.subtabs button.on,
.book-pills button.on {
  background: var(--teal);
  border-color: var(--teal);
  color: #fff;
}
.card {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 20px;
}
.scramble-card {
  display: grid;
  gap: 16px;
}
.top-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  color: var(--muted);
}
.tag {
  font-size: 12px;
  color: var(--teal);
  font-weight: 600;
}
.zh-box {
  background: var(--peach);
  border: 1px solid #eedec6;
  border-radius: 14px;
  padding: 16px 18px;
  display: grid;
  gap: 6px;
}
.zh-label {
  font-size: 12.5px;
  color: #7c5c3e;
}
.zh-text {
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}
.answer-tray {
  min-height: 64px;
  padding: 12px;
  border-radius: 14px;
  border: 1.5px dashed #c6d4cf;
  background: #fafbf9;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.answer-tray.ok {
  border-style: solid;
  border-color: var(--teal);
  background: var(--soft);
}
.answer-tray.bad {
  border-style: solid;
  border-color: var(--red);
  background: #fff6f3;
}
.placeholder {
  font-size: 13.5px;
  color: var(--muted);
}
.chunk-bank {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.chunk {
  padding: 9px 15px;
  border-radius: 12px;
  border: 1.5px solid var(--line);
  background: var(--paper);
  font-size: 16px;
  font-weight: 600;
}
.chunk:hover:not(:disabled) {
  border-color: var(--teal);
  background: var(--soft);
}
.chunk.picked {
  border-color: var(--teal);
  background: var(--soft);
  color: #0e5247;
}
.chunk.used {
  opacity: 0.35;
}
.primary {
  padding: 9px 18px;
  border-radius: 12px;
  background: var(--teal);
  color: #fff;
  font-weight: 600;
}
.primary:disabled {
  opacity: 0.45;
}
.primary:hover:not(:disabled) {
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
.subtle:disabled {
  opacity: 0.45;
}
.feedback,
.q-fb {
  border-radius: 14px;
  padding: 14px 16px;
  border: 1px solid #f0cfc6;
  background: #fff7f4;
  display: grid;
  gap: 8px;
}
.feedback.ok,
.q-fb.ok {
  border-color: #bfe0d4;
  background: var(--soft);
}
.fb-head {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--red);
}
.feedback.ok .fb-head,
.q-fb.ok .fb-head {
  color: var(--teal);
}
.ref-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 700;
}
.mini-play {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--paper);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--teal);
}
.fb-explain {
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--ink);
}
.conf-grid {
  display: grid;
  grid-template-columns: 270px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
.conf-list {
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
  max-height: 560px;
  overflow-y: auto;
}
.conf-item {
  width: 100%;
  display: grid;
  justify-items: start;
  gap: 3px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid transparent;
  background: #fafbf9;
  text-align: left;
}
.conf-item.on,
.conf-item:hover {
  border-color: var(--teal);
  background: var(--soft);
}
.conf-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink);
}
.conf-main {
  display: grid;
  gap: 14px;
  min-width: 0;
}
.compare-card,
.drill-card {
  display: grid;
  gap: 12px;
}
.key-diff {
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--peach);
  border: 1px solid #eedec6;
  font-size: 14px;
  line-height: 1.6;
  color: #5b4430;
}
.pair-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.pair-box {
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 14px;
  background: #fafbf9;
  display: grid;
  gap: 8px;
  align-content: start;
}
.pair-pattern {
  font-size: 18px;
  font-weight: 800;
  color: var(--teal);
}
.pair-core {
  font-size: 13.5px;
  color: var(--muted);
  line-height: 1.5;
}
.ex-play {
  width: 100%;
  justify-content: flex-start;
  text-align: left;
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--paper);
}
.ex-play:hover {
  border-color: var(--teal);
}
.ex-ko {
  font-size: 14.5px;
  font-weight: 600;
  color: var(--ink);
}
.ex-zh {
  font-size: 12.5px;
  color: var(--muted);
}
.q-block {
  border-top: 1px solid var(--line);
  padding-top: 14px;
  display: grid;
  gap: 8px;
}
.q-block:first-of-type {
  border-top: none;
  padding-top: 0;
}
.q-sentence {
  font-size: 16px;
  font-weight: 700;
}
.q-trans {
  font-size: 13.5px;
  color: var(--muted);
}
.q-opts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.q-opt {
  padding: 8px 16px;
  border-radius: 10px;
  border: 1.5px solid var(--line);
  background: var(--paper);
  font-size: 15px;
  font-weight: 600;
}
.q-opt:hover:not(:disabled) {
  border-color: var(--teal);
  background: var(--soft);
}
.q-opt.right {
  border-color: var(--teal);
  background: #e3f4ec;
  color: #0e5247;
}
.q-opt.wrong {
  border-color: var(--red);
  background: #fdeee9;
  color: var(--red);
}
@media (max-width: 820px) {
  .conf-grid,
  .pair-grid {
    grid-template-columns: 1fr;
  }
  .list-scroll {
    max-height: 200px;
  }
  .card {
    padding: 14px;
  }
}
</style>
