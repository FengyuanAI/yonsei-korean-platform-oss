<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { PhSpeakerHigh, PhCheckCircle, PhXCircle, PhArrowClockwise, PhCaretRight } from '@phosphor-icons/vue'
import soundsRaw from '../data/sounds.json'

interface LetterEntry {
  letter: string
  name: string
  sample: string
  roman: string
  tip: string
}
interface CodaEntry {
  rep: string
  members: string[]
  tip: string
  examples: { surface: string; pronounced: string; zh: string }[]
}
interface ContrastGroup {
  id: string
  group: 'coda' | 'liaison' | 'stop3way'
  title: string
  note: string
  items: { ko: string; pronounced: string; zh: string }[]
}
interface SoundQuiz {
  id: string
  prompt?: string
  group: 'letters' | 'classify' | 'coda' | 'liaison' | 'stop3way'
  audioText: string
  pronounced: string
  answer: string
  answerZh: string
  options: { sample?: string; ko: string; pronounced: string; zh: string }[]
  explain: string
}
interface SoundsDataset {
  alphabet40: {
    consonants: LetterEntry[]
    tenseConsonants: LetterEntry[]
    vowels: LetterEntry[]
    compoundVowels: LetterEntry[]
  }
  sevenCodas: CodaEntry[]
  contrastPairs: ContrastGroup[]
  quizzes: SoundQuiz[]
}

const data: SoundsDataset = {
  ...(soundsRaw as SoundsDataset),
  quizzes: [...(soundsRaw.quizzes as SoundQuiz[])],
}
const { consonants, tenseConsonants, vowels, compoundVowels } = data.alphabet40
// Keep merged vowel sounds out of the same question. ㅇ and ㅏ belong to separate tasks.
for (const [section, letters] of [
  [...consonants, ...tenseConsonants],
  [...vowels, ...compoundVowels],
].entries()) {
  const family = (x: LetterEntry) => ['애에', '얘예', '왜웨외'].find((g) => g.includes(x.sample)) || x.sample
  for (const [i, item] of letters.entries()) {
    const choices = [item]
    for (let n = 1; choices.length < 4 && n < letters.length; n++) {
      const other = letters[(i + n) % letters.length]
      if (!choices.some((x) => family(x) === family(other))) choices.push(other)
    }
    data.quizzes.push({
      id: 'alphabet:' + item.letter,
      group: 'letters',
      audioText: item.sample,
      prompt: section ? '听音节，选出元音' : '听音节，选出开头的辅音字母（元音均为 ㅏ）',
      answer: item.letter,
      pronounced: item.sample,
      answerZh: item.name,
      explain: item.tip,
      options: choices.map((x) => ({ ko: x.letter, zh: '', sample: x.sample, pronounced: x.sample })),
    })
  }
}
for (let i = 0; i < 3; i++)
  for (const c of data.sevenCodas) {
    const e = c.examples[i]
    data.quizzes.push({
      id: 'classify:' + e.surface,
      group: 'classify',
      audioText: e.surface,
      prompt: '「' + e.surface + '」单独读时，收音归入哪个代表音？',
      answer: c.rep,
      answerZh: e.zh,
      pronounced: e.pronounced,
      explain: e.surface + ' → [' + e.pronounced + ']。' + c.tip,
      options: data.sevenCodas.map((x) => ({
        ko: x.rep,
        zh: '',
        pronounced: x.examples[0].pronounced,
        sample: x.examples[0].surface,
      })),
    })
  }

const props = defineProps<{
  reviewId?: string
}>()

const emit = defineEmits<{
  play: [text: string, rate?: number]
  stop: []
  result: [id: string, pass: boolean, label?: string]
}>()

type ModeTab = 'quiz' | 'codas' | 'contrasts' | 'alphabet'
type QuizFilter = 'all' | SoundQuiz['group']

const mode = ref<ModeTab>('quiz')
const rate = ref<0.75 | 1>(1)
const quizFilter = ref<QuizFilter>('all')
const quizIndex = ref(0)
const selectedOption = ref<string | null>(null)
const stats = ref({ done: 0, correct: 0 })
const activeLetter = ref<LetterEntry>(data.alphabet40.consonants[0])

const filteredQuizzes = computed(() =>
  quizFilter.value === 'all' ? data.quizzes : data.quizzes.filter((q) => q.group === quizFilter.value),
)

const currentQuiz = computed(() => filteredQuizzes.value[quizIndex.value] || filteredQuizzes.value[0])

const quizOptions = computed(() => {
  const q = currentQuiz.value
  if (!q) return []
  // Deterministic rotation by question id so answer isn't always first
  let hash = 0
  for (const ch of q.id) hash = (hash * 31 + ch.charCodeAt(0)) % 997
  const list = [...q.options]
  const shift = hash % list.length
  return [...list.slice(shift), ...list.slice(0, shift)]
})

const contrastGroups = computed(() => [
  { key: 'coda', label: '收音最小对立', items: data.contrastPairs.filter((c) => c.group === 'coda') },
  {
    key: 'liaison',
    label: '收音连音前后对比',
    items: data.contrastPairs.filter((c) => c.group === 'liaison'),
  },
  {
    key: 'stop3way',
    label: '松音 · 紧音 · 送气音',
    items: data.contrastPairs.filter((c) => c.group === 'stop3way'),
  },
])

const alphabetSections = computed(() => [
  { title: '基本辅音（14）', items: data.alphabet40.consonants },
  { title: '紧音辅音（5）', items: data.alphabet40.tenseConsonants },
  { title: '基本元音（10）', items: data.alphabet40.vowels },
  { title: '复合元音（11）', items: data.alphabet40.compoundVowels },
])

function speak(text: string) {
  emit('play', text, rate.value)
}

function setFilter(f: QuizFilter) {
  emit('stop')
  quizFilter.value = f
  quizIndex.value = 0
  selectedOption.value = null
}

function chooseOption(ko: string) {
  if (selectedOption.value !== null || !currentQuiz.value) return
  selectedOption.value = ko
  const pass = ko === currentQuiz.value.answer
  stats.value.done++
  if (pass) stats.value.correct++
  const kind =
    currentQuiz.value.group === 'letters'
      ? '40 音听辨'
      : currentQuiz.value.group === 'classify'
        ? '收音归类'
        : '收音听辨'
  const label = `${kind} · ${currentQuiz.value.answer} [${currentQuiz.value.pronounced}]`
  emit('result', currentQuiz.value.id, pass, label)
}

function jumpToReview(id?: string) {
  if (!id) return
  const idx = data.quizzes.findIndex((q) => q.id === id)
  if (idx < 0) return
  emit('stop')
  mode.value = 'quiz'
  quizFilter.value = 'all'
  quizIndex.value = idx
  selectedOption.value = null
}

watch(
  () => props.reviewId,
  (id) => jumpToReview(id),
  { immediate: true },
)

function nextQuiz() {
  emit('stop')
  selectedOption.value = null
  quizIndex.value = (quizIndex.value + 1) % filteredQuizzes.value.length
  if (currentQuiz.value) speak(currentQuiz.value.audioText)
}

function restartQuiz() {
  emit('stop')
  quizIndex.value = 0
  selectedOption.value = null
  stats.value = { done: 0, correct: 0 }
}

function selectLetter(item: LetterEntry) {
  activeLetter.value = item
  speak(item.sample)
}

onBeforeUnmount(() => emit('stop'))
</script>

<template>
  <section class="sounds-wrap">
    <header class="head">
      <div>
        <div class="eyebrow">发音与收音专项 · 40 音 / 7 种代表音 / 听辨</div>
        <h1>发音与收音 <small lang="ko">발음 · 받침</small></h1>
      </div>
      <div class="speed" role="group" aria-label="语速切换">
        <button :class="{ on: rate === 0.75 }" @click="rate = 0.75">0.75x 慢速</button>
        <button :class="{ on: rate === 1 }" @click="rate = 1">1.0x 常速</button>
      </div>
    </header>

    <div v-if="!reviewId" class="subtabs" role="tablist" aria-label="发音练习模块">
      <button :class="{ on: mode === 'quiz' }" @click="mode = 'quiz'">收音听辨练习</button>
      <button :class="{ on: mode === 'codas' }" @click="mode = 'codas'">七种收音代表音</button>
      <button :class="{ on: mode === 'contrasts' }" @click="mode = 'contrasts'">最小对立对比</button>
      <button :class="{ on: mode === 'alphabet' }" @click="mode = 'alphabet'">韩语 40 音表</button>
    </div>

    <!-- 1. Listening Discrimination Quiz -->
    <div v-if="mode === 'quiz' && currentQuiz" class="card quiz-card">
      <div v-if="!reviewId" class="quiz-top">
        <div class="chips">
          <button :class="{ on: quizFilter === 'all' }" @click="setFilter('all')">
            全部 ({{ data.quizzes.length }})
          </button>
          <button :class="{ on: quizFilter === 'letters' }" @click="setFilter('letters')">40 音听辨</button>
          <button :class="{ on: quizFilter === 'classify' }" @click="setFilter('classify')">收音归类</button>
          <button :class="{ on: quizFilter === 'coda' }" @click="setFilter('coda')">收音听辨</button>
          <button :class="{ on: quizFilter === 'liaison' }" @click="setFilter('liaison')">
            连音与双收音
          </button>
          <button :class="{ on: quizFilter === 'stop3way' }" @click="setFilter('stop3way')">松紧送气</button>
        </div>
        <div class="meta">
          <span>第 {{ quizIndex + 1 }} / {{ filteredQuizzes.length }} 题</span>
          <span v-if="stats.done">正确 {{ stats.correct }} / {{ stats.done }}</span>
        </div>
      </div>

      <div class="prompt-box">
        <p class="prompt-hint">{{ currentQuiz.prompt || '听发音，选出你听到的韩语词' }}</p>
        <button class="play-big" @click="speak(currentQuiz.audioText)">
          <PhSpeakerHigh weight="bold" />
          <span>播放音频（{{ rate === 0.75 ? '0.75x 慢速' : '1.0x 常速' }}）</span>
        </button>
      </div>

      <div class="opt-grid">
        <button
          v-for="opt in quizOptions"
          :key="opt.ko"
          class="opt-btn"
          :class="{
            right: selectedOption !== null && opt.ko === currentQuiz.answer,
            wrong: selectedOption === opt.ko && opt.ko !== currentQuiz.answer,
          }"
          :disabled="selectedOption !== null"
          @click="chooseOption(opt.ko)"
        >
          <span class="opt-ko" lang="ko">{{ opt.ko }}</span>
          <span class="opt-zh">{{ opt.zh }}</span>
          <span v-if="selectedOption !== null" class="opt-pron" lang="ko">[{{ opt.pronounced }}]</span>
        </button>
      </div>

      <div
        v-if="selectedOption !== null"
        class="feedback"
        role="status"
        aria-live="polite"
        :class="{ ok: selectedOption === currentQuiz.answer }"
      >
        <div class="fb-head">
          <PhCheckCircle v-if="selectedOption === currentQuiz.answer" weight="fill" />
          <PhXCircle v-else weight="fill" />
          <strong>
            {{ selectedOption === currentQuiz.answer ? '答对了！' : '再听辨一次：' }}
            <span lang="ko">{{ currentQuiz.answer }} [{{ currentQuiz.pronounced }}]</span>（{{
              currentQuiz.answerZh
            }}）
          </strong>
        </div>
        <p class="fb-explain">{{ currentQuiz.explain }}</p>
        <div class="fb-compare">
          <span class="cmp-label">点击对比听各选项：</span>
          <button
            v-for="opt in quizOptions"
            :key="'cmp-' + opt.ko"
            class="mini-play"
            @click="speak(opt.sample || opt.ko)"
          >
            <PhSpeakerHigh />
            <span lang="ko">{{ opt.ko }}</span>
          </button>
        </div>
        <div v-if="!reviewId" class="fb-actions">
          <button class="primary" @click="nextQuiz">下一题 <PhCaretRight weight="bold" /></button>
          <button class="subtle" @click="restartQuiz"><PhArrowClockwise />重置计分</button>
        </div>
      </div>
    </div>

    <!-- 2. Seven Representative Codas -->
    <div v-else-if="mode === 'codas'" class="coda-grid">
      <article v-for="coda in data.sevenCodas" :key="coda.rep" class="card coda-card">
        <div class="coda-head">
          <span class="coda-badge" lang="ko">{{ coda.rep }}</span>
          <div class="coda-members">
            <div class="members-label">归入该代表音的收音</div>
            <div class="members-list" lang="ko">{{ coda.members.join(' · ') }}</div>
          </div>
        </div>
        <p class="coda-tip">{{ coda.tip }}</p>
        <div class="coda-examples">
          <button v-for="ex in coda.examples" :key="ex.surface" class="ex-chip" @click="speak(ex.surface)">
            <PhSpeakerHigh />
            <strong lang="ko">{{ ex.surface }}</strong>
            <span class="pron" lang="ko">[{{ ex.pronounced }}]</span>
            <span class="zh">{{ ex.zh }}</span>
          </button>
        </div>
      </article>
    </div>

    <!-- 3. Minimal Pairs & Contrasts -->
    <div v-else-if="mode === 'contrasts'" class="contrast-sections">
      <section v-for="grp in contrastGroups" :key="grp.key" class="contrast-sec">
        <h2>{{ grp.label }}</h2>
        <div class="contrast-grid">
          <article v-for="pair in grp.items" :key="pair.id" class="card pair-card">
            <h3>{{ pair.title }}</h3>
            <p class="pair-note">{{ pair.note }}</p>
            <div class="pair-items">
              <button v-for="it in pair.items" :key="it.ko" class="pair-btn" @click="speak(it.ko)">
                <span class="pair-ko" lang="ko">{{ it.ko }}</span>
                <span class="pair-pron" lang="ko">[{{ it.pronounced }}]</span>
                <span class="pair-zh">{{ it.zh }}</span>
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>

    <!-- 4. 40 Korean Letters -->
    <div v-else class="alpha-layout">
      <div class="card alpha-detail">
        <div class="detail-main">
          <span class="big-letter" lang="ko">{{ activeLetter.letter }}</span>
          <div>
            <div class="detail-name">
              <strong lang="ko">{{ activeLetter.name }}</strong>
              <span class="roman">{{ activeLetter.roman }}</span>
            </div>
            <p class="detail-tip">{{ activeLetter.tip }}</p>
          </div>
        </div>
        <button class="primary" @click="speak(activeLetter.sample)">
          <PhSpeakerHigh weight="bold" />读示例音 <span lang="ko">{{ activeLetter.sample }}</span>
        </button>
      </div>

      <section v-for="sec in alphabetSections" :key="sec.title" class="card alpha-sec">
        <h2>{{ sec.title }}</h2>
        <div class="letter-grid">
          <button
            v-for="item in sec.items"
            :key="item.letter"
            class="letter-tile"
            :class="{ on: activeLetter.letter === item.letter }"
            @click="selectLetter(item)"
          >
            <span class="l-char" lang="ko">{{ item.letter }}</span>
            <span class="l-sample" lang="ko">{{ item.sample }}</span>
            <span class="l-rom">{{ item.roman }}</span>
          </button>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped>
.sounds-wrap {
  display: grid;
  gap: 18px;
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
  font-size: 17px;
  margin-bottom: 12px;
}
h3 {
  font-size: 15px;
  margin-bottom: 6px;
}
.speed,
.subtabs,
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.speed button,
.subtabs button,
.chips button {
  padding: 7px 14px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--paper);
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
}
.speed button.on,
.subtabs button.on,
.chips button.on {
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
.quiz-card {
  display: grid;
  gap: 18px;
}
.quiz-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.meta {
  display: flex;
  gap: 12px;
  font-size: 13px;
  color: var(--muted);
}
.prompt-box {
  background: var(--peach);
  border: 1px solid #eedec6;
  border-radius: 16px;
  padding: 22px 16px;
  text-align: center;
  display: grid;
  justify-items: center;
  gap: 12px;
}
.prompt-hint {
  font-size: 14px;
  color: #735539;
}
.play-big {
  background: var(--teal);
  color: #fff;
  padding: 12px 24px;
  border-radius: 999px;
  font-weight: 600;
}
.play-big:hover {
  color: #fff;
  filter: brightness(1.06);
}
.opt-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.opt-btn {
  display: grid;
  justify-items: center;
  gap: 4px;
  padding: 16px 12px;
  border-radius: 14px;
  border: 1.5px solid var(--line);
  background: var(--paper);
}
.opt-btn:hover:not(:disabled) {
  border-color: var(--teal);
  background: var(--soft);
}
.opt-btn.right {
  border-color: var(--teal);
  background: #e3f4ec;
  color: #0e5247;
}
.opt-btn.wrong {
  border-color: var(--red);
  background: #fdeee9;
  color: var(--red);
}
.opt-ko {
  font-size: 24px;
  font-weight: 700;
}
.opt-zh {
  font-size: 13px;
  color: var(--muted);
}
.opt-pron {
  font-size: 13px;
  color: var(--teal);
  font-weight: 600;
}
.feedback {
  border-radius: 14px;
  padding: 16px;
  border: 1px solid #f0cfc6;
  background: #fff7f4;
  display: grid;
  gap: 10px;
}
.feedback.ok {
  border-color: #bfe0d4;
  background: var(--soft);
}
.fb-head {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--red);
}
.feedback.ok .fb-head {
  color: var(--teal);
}
.fb-explain {
  font-size: 14px;
  line-height: 1.6;
}
.fb-compare {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.cmp-label {
  font-size: 13px;
  color: var(--muted);
}
.mini-play {
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--paper);
  font-size: 13px;
}
.fb-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 4px;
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
  padding: 9px 14px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--paper);
  color: var(--muted);
}
.coda-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 14px;
}
.coda-card {
  display: grid;
  gap: 12px;
  align-content: start;
}
.coda-head {
  display: flex;
  align-items: center;
  gap: 14px;
}
.coda-badge {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: var(--soft);
  color: var(--teal);
  display: grid;
  place-items: center;
  font-size: 24px;
  font-weight: 800;
  flex: none;
}
.members-label {
  font-size: 12px;
  color: var(--muted);
}
.members-list {
  font-size: 16px;
  font-weight: 700;
}
.coda-tip {
  font-size: 13.5px;
  color: var(--muted);
  line-height: 1.55;
}
.coda-examples {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ex-chip {
  padding: 6px 11px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: #fafbf9;
  font-size: 13px;
}
.ex-chip .pron {
  color: var(--teal);
}
.ex-chip .zh {
  color: var(--muted);
}
.contrast-sections {
  display: grid;
  gap: 20px;
}
.contrast-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 14px;
}
.pair-card {
  display: grid;
  gap: 10px;
  align-content: start;
}
.pair-note {
  font-size: 13px;
  color: var(--muted);
  line-height: 1.5;
}
.pair-items {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
  gap: 8px;
}
.pair-btn {
  display: grid;
  justify-items: center;
  gap: 2px;
  padding: 10px 8px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: #fafbf9;
}
.pair-btn:hover {
  border-color: var(--teal);
  background: var(--soft);
}
.pair-ko {
  font-size: 18px;
  font-weight: 700;
}
.pair-pron {
  font-size: 12px;
  color: var(--teal);
}
.pair-zh {
  font-size: 12px;
  color: var(--muted);
}
.alpha-layout {
  display: grid;
  gap: 16px;
}
.alpha-detail {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  background: var(--peach);
  border-color: #eedec6;
}
.detail-main {
  display: flex;
  align-items: center;
  gap: 16px;
}
.big-letter {
  width: 60px;
  height: 60px;
  border-radius: 16px;
  background: var(--paper);
  color: var(--teal);
  font-size: 32px;
  font-weight: 800;
  display: grid;
  place-items: center;
  flex: none;
}
.detail-name {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 16px;
  margin-bottom: 4px;
}
.roman {
  font-size: 13px;
  color: var(--muted);
}
.detail-tip {
  font-size: 13.5px;
  color: #5b4836;
  line-height: 1.5;
}
.letter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(74px, 1fr));
  gap: 8px;
}
.letter-tile {
  display: grid;
  justify-items: center;
  gap: 2px;
  padding: 10px 6px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: #fafbf9;
}
.letter-tile.on,
.letter-tile:hover {
  border-color: var(--teal);
  background: var(--soft);
}
.l-char {
  font-size: 22px;
  font-weight: 700;
}
.l-sample {
  font-size: 13px;
  color: var(--teal);
  font-weight: 600;
}
.l-rom {
  font-size: 11px;
  color: var(--muted);
}
@media (max-width: 640px) {
  .card {
    padding: 14px;
  }
  .opt-grid {
    grid-template-columns: 1fr;
  }
}
</style>
