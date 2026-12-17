<script setup lang="ts">
import { computed, ref, onMounted, nextTick, watch } from 'vue'
import {
  PhBookOpen,
  PhCalendarDots,
  PhSquaresFour,
  PhMicrophone,
  PhTreeStructure,
  PhHeadphones,
  PhPuzzlePiece,
  PhCards,
  PhNumberCircleOne,
  PhBooks,
  PhWaveform,
  PhArrowsLeftRight,
  PhGearSix,
  PhNotebook,
  PhBookmarkSimple,
  PhSpeakerHigh,
  PhCaretLeft,
  PhCaretRight,
  PhListBullets,
  PhMagnifyingGlass,
  PhCheck,
  PhArrowCounterClockwise,
  PhCheckCircle,
  PhPlay,
  PhPencilSimpleLine,
  PhX,
  PhArrowRight,
  PhQuotes,
  PhDownloadSimple,
  PhUploadSimple,
  PhCaretDown,
  PhEye,
  PhEyeSlash,
  PhTimer,
  PhArrowBendUpLeft,
} from '@phosphor-icons/vue'
import {
  forms,
  wordsById,
  wordsFor,
  words,
  grammar,
  rules,
  verbs,
  pronunciation,
  label,
  tasks,
  shuffle,
} from './course'
import { catalogue } from './course'
import { unitTitle } from './units'
const Numbers = defineAsyncComponent(() => import('./Numbers.vue'))
const Sounds = defineAsyncComponent(() => import('./Sounds.vue'))
const Listening = defineAsyncComponent(() => import('./Listening.vue'))
const Families = defineAsyncComponent(() => import('./Families.vue'))
const Sentences = defineAsyncComponent(() => import('./Sentences.vue'))
const Today = defineAsyncComponent(() => import('./Today.vue'))
const Shadow = defineAsyncComponent(() => import('./Shadow.vue'))
import { rootsOf } from './roots'
import { labKey } from './store'
import type { Example } from '../shared'
import { defineAsyncComponent, onUnmounted } from 'vue'
const drills = [
  ['发音与收音', PhWaveform],
  ['情景听力', PhHeadphones],
  ['汉字词家族', PhTreeStructure],
  ['组句与辨析', PhPuzzlePiece],
  ['跟读对比', PhMicrophone],
  ['TOPIK 写作', PhBookOpen],
] as const
const modules = { sounds: Sounds, listening: Listening, sentences: Sentences }
const familyRoot = ref('學')
const reading = ref<Example>()

import { contexts, clean } from './examples'
import { init, storage, state, mark, readCopy, hasBackup, replaceState } from './store'
import { repair } from './backup'
import type { VocabItem, PronunciationResult } from '../shared'
import LessonScene from './LessonScene.vue'
import BookScene from './BookScene.vue'
import Practice from './Practice.vue'
import { defineAsyncComponent as loadComponent } from 'vue'
import { library, hasTag, keyOf, studyTasks, buildIndex, question } from './formLibrary'
import { restoreBank } from './formSource'
import { slots, endings } from './engines/paradigm'
import { analyzePronunciation as pronounceGrid } from './engines'
const FormAtlas = loadComponent(() => import('./FormAtlas.vue'))
const atlasModes = [
  '本课活用',
  '全库速查',
  '按规律',
  'TOPIK 重点',
  '综合补充',
  '词组与短语',
  '易错对照',
  '例句与搭配',
  'TOPIK 写作',
]
const atlasMode = ref('本课活用'),
  atlasId = ref('')
function openAtlas(name: string, id = '') {
  stopAudio()
  atlasMode.value = name
  atlasId.value = id
}
function openEntry(id: string) {
  const r = library.value.links.get(id)
  if (!r) return
  switchTab(2)
  openAtlas('全库速查', keyOf(r))
}
const cardEntry = computed(() => library.value.links.get(word.value.id))
const verbEntry = computed(() => library.value.links.get(verb.value?.id))
const lessonGrid = computed(() => {
  const w = verb.value,
    r = verbEntry.value
  if (!w) return []
  const old = forms.get(w.id) || []
  if (!r || r.ko !== w.ko) return old
  const mapping = [
    'present',
    'past',
    'formal',
    'condition',
    'reason',
    'connection',
    'modifier_present',
    'modifier_past',
    'modifier_future',
    'and',
    'but',
    'plain',
  ]
  const rows = old.map((f) => {
    const i = mapping.indexOf(f.form)
    if (i === -1 || f.surface === r.forms[i]) return f
    return { ...f, surface: r.forms[i], pronunciation: pronounceGrid(r.forms[i]), ruleNote: endings[i] }
  })
  return [
    ...rows,
    ...mapping.flatMap((form, i) =>
      old.some((f) => f.form === form)
        ? []
        : [
            {
              form,
              surface: r.forms[i],
              labelZh: slots[i],
              ruleNote: endings[i],
              pronunciation: pronounceGrid(r.forms[i]),
              grammarId: undefined,
            },
          ],
    ),
  ]
})

const books = [1, 2, 3, 4, 5, 6]
const bookName = (b: number) => '第' + '一二三四五六'[b - 1] + '册'
const lessons = computed(() =>
  catalogue
    .filter((l) => l.book === pickerBook.value)
    .map((l) => ({
      id: l.lesson,
      zh: l.titleZh,
      ko: l.titleKo,
    })),
)
const nav = [
  ['单词学习', PhCards],
  ['语法手册', PhBooks],
  ['词形活用', PhArrowsLeftRight],
  ['音变规则', PhWaveform],
  ['数词练习', PhNumberCircleOne],
] as const
const tab = ref(0),
  query = ref(''),
  onlyStars = ref(false),
  revealed = ref(false),
  ready = ref(false)
const starSet = computed(() => new Set(state.value.stars))
const word = computed(() => wordsById.get(state.value.current) || words[0])
const lesson = computed(() => word.value.lesson)
const book = computed(() => word.value.book)
const bookLessons = computed(() => catalogue.filter((l) => l.book === book.value))
const currentLesson = computed(() => bookLessons.value.find((l) => l.lesson === lesson.value)!)
const position = (b: number, l: number) => (b === 1 ? l : b * 100 + l)
const units = computed(() =>
  currentLesson.value.units.map((u) => unitTitle(book.value, lesson.value, u.unit, u.titleZh)),
)
const lessonWords = computed(() => wordsFor(book.value, lesson.value))
const unit = computed(() => word.value.unit)
const section = computed(() => lessonWords.value.filter((w) => w.unit === unit.value))
const n = computed(() => section.value.indexOf(word.value))
const list = computed(() =>
  (query.value.trim() || onlyStars.value ? lessonWords.value : section.value).filter(
    (w) => (!onlyStars.value || starSet.value.has(w.id)) && (w.ko + ' ' + w.zh).includes(query.value.trim()),
  ),
)
const wordExample = computed(() =>
  book.value === 1 && word.value.lesson === 1
    ? contexts.get(clean(word.value.ko)) || word.value.examples?.[0]
    : word.value.examples?.[0],
)
const ex = computed(() => wordExample.value || suggested.value[0]?.examples[0])
const hidden = computed(() => state.value.hide && !revealed.value)
const grammarId = ref(grammar[0]?.id)
const activeG = computed(() => grammar.find((g) => g.id === grammarId.value) || grammar[0])
const pickerBook = computed(() => (tab.value === 1 ? activeG.value.book : book.value))
const volumeGrammar = computed(() => grammar.filter((g) => g.book === pickerBook.value))
const visibleG = computed(() => volumeGrammar.value.filter((g) => g.lesson === activeG.value.lesson))
const reviewingGrammar = computed(
  () => activeG.value.book !== book.value || activeG.value.lesson !== lesson.value,
)
function practiceGrammar() {
  if (activeG.value.book === 1 && activeG.value.lesson === 1) drill('grammar:')
  else start(visibleG.value.map((g) => 'pattern:' + g.id))
}
function chooseGrammarSection(i: number, b = book.value) {
  grammarId.value = grammar.find((g) => g.book === b && g.lesson === i)!.id
}
const related = computed(() =>
  grammar.filter(
    (g) =>
      g.book === book.value &&
      (word.value.grammarIds?.includes(g.id) ||
        (g.lesson === lesson.value && (unit.value === 5 || g.unit === unit.value))),
  ),
)
const suggested = computed(() => {
  const all = related.value
  if (book.value === 1 || all.length < 2) return all
  const first = n.value % all.length
  return [...all.slice(first), ...all.slice(0, first)]
})
const verbId = ref(verbs.find((w) => w.ko === '먹다')?.id || verbs[0]?.id)
const lessonVerbs = computed(() => verbs.filter((w) => w.book === book.value && w.lesson === lesson.value))
const verb = computed(() => lessonVerbs.value.find((w) => w.id === verbId.value) || lessonVerbs.value[0]!)
watch([book, lesson], () => {
  verbId.value = lessonVerbs.value[0]?.id
  chooseGrammarSection(lesson.value)
})

// Following a grammar link can preview a different lesson without moving the word card.
const pickerLesson = computed(() => (tab.value === 1 ? (activeG.value.lesson ?? lesson.value) : lesson.value))
function changeBook(b: number) {
  changeLesson(b === book.value ? lesson.value : state.value.lastLesson?.[b] || 1, b)
}
function changeLesson(index: number, b = pickerBook.value) {
  if (tab.value === 1) chooseGrammarSection(index, b)
  if (index === lesson.value && b === book.value) return
  const lastId = state.value.positions?.[position(b, index)]
  const next = wordsFor(b, index).find((w) => w.id === lastId) || wordsFor(b, index)[0]
  if (!next) return
  state.value.lastLesson = { ...state.value.lastLesson, [book.value]: lesson.value, [b]: index }
  state.value.positions = { ...state.value.positions, [position(book.value, lesson.value)]: word.value.id }
  clearFilter()
  stopAudio()
  choose(next)
}
const ruleId = ref(rules[0]?.id),
  rule = computed(() => rules.find((r) => r.id === ruleId.value) || rules[0])
const phon = computed(() => pronunciation(word.value))
const modal = ref<HTMLDialogElement>(),
  mode = ref(''),
  msg = ref(''),
  run = ref<string[]>([]),
  serial = ref(0),
  readout = ref<PronunciationResult>()
const now = ref(Date.now())
const roots = computed(() => rootsOf(word.value))
const samples = computed(() => {
  const current = { ko: word.value.ko, zh: word.value.zh }
  const all = [
    reading.value,
    current,
    ex.value,
    ...related.value.flatMap((g) => g.examples),
    ...section.value,
  ].filter((s): s is Example => !!s)
  return Array.from(new Map(all.map((s) => [s.ko, s])).values())
})
function goWord(id: string) {
  const next = wordsById.get(id)
  if (!next) return
  changeLesson(next.lesson, next.book)
  clearFilter()
  choose(next)
  switchTab(0)
}
function family(ch: string) {
  familyRoot.value = ch
  switchTab(8)
}
function shadow(e?: Example) {
  reading.value = e
  switchTab(10)
}
function extraResult(section: string, id: string, pass: boolean, label?: string) {
  const key = 'lab:' + section + ':' + id
  if (labKey(key)) mark(key, pass, label)
  now.value = Date.now()
}
const specialQueue = ref<string[]>([])
const activeReview = computed(() => {
  const key = specialQueue.value[0]
  if (!key) return undefined
  const [, name, ...id] = key.split(':')
  return { name, id: id.join(':'), component: modules[name as keyof typeof modules] }
})
function reviewResult(id: string, pass: boolean, label?: string) {
  if (activeReview.value) extraResult(activeReview.value.name, id, pass, label)
}
function nextReview() {
  modal.value?.scrollTo(0, 0)
  specialQueue.value.shift()
  if (!specialQueue.value.length) close()
}
function afterBatch() {
  if (specialQueue.value.length) show('专项复习')
  else close()
}
const refresh = window.setInterval(() => (now.value = Date.now()), 30000)
onUnmounted(() => clearInterval(refresh))
const results = computed(() => Object.entries(state.value.results))
const wrong = computed(() => results.value.filter(([, r]) => !r.streak).map(([id]) => id))
const due = computed(() =>
  results.value
    .filter(([, r]) => r.due <= now.value)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([id]) => id),
)
function status(id: string) {
  const r = state.value.results
  const a = ['card:', 'choice:', 'write:', 'listen:'].map((p) => r[p + id]).filter(Boolean)
  return !a.length ? '' : a.some((v) => !v.streak) ? 'again' : 'known'
}
const known = computed(() => lessonWords.value.filter((w) => status(w.id) === 'known').length)
const ids = new Set(words.map((w) => w.id)),
  keys = tasks
let ticker: number
function say(s: string) {
  msg.value = s
  clearTimeout(ticker)
  ticker = window.setTimeout(() => (msg.value = ''), 3000)
}
function switchTab(i: number) {
  stopAudio()
  if (i === 2) openAtlas('本课活用')
  if (i === 2 && forms.has(word.value.id)) verbId.value = word.value.id
  now.value = Date.now()
  tab.value = i
  window.scrollTo(0, 0)
}
function choose(w: VocabItem) {
  state.value.current = w.id
  revealed.value = false
  if (matchMedia('(max-width:800px)').matches) window.scrollTo(0, 0)
}
function changeUnit(u: number) {
  query.value = ''
  onlyStars.value = false
  choose(lessonWords.value.find((w) => w.unit === u)!)
}
function move(dir: number) {
  const words = lessonWords.value
  const i = words.indexOf(word.value) + dir
  const w = words[(i + words.length) % words.length]
  query.value = ''
  onlyStars.value = false
  if (w.unit !== word.value.unit)
    say(i === words.length ? '本课已浏览一轮' : '第 ' + w.unit + ' 单元 · ' + units.value[w.unit - 1])
  choose(w)
}
function grade(pass: boolean) {
  mark('card:' + word.value.id, pass)
  move(1)
}
function star() {
  const id = word.value.id
  state.value.stars = state.value.stars.includes(id)
    ? state.value.stars.filter((x) => x !== id)
    : [...state.value.stars, id]
}
function show(name: string) {
  mode.value = name
  now.value = Date.now()
  nextTick(() => {
    if (!modal.value?.open) modal.value?.showModal()
    modal.value?.scrollTo(0, 0)
  })
}
function close() {
  stopAudio()
  specialQueue.value = []
  modal.value?.close()
  mode.value = ''
}
function start(a: string[], retry = false) {
  if (!a.length) {
    say('当前没有可练习的题目')
    return
  }
  if (!retry) specialQueue.value = a.filter(labKey)
  run.value = shuffle(a.filter((id) => studyTasks.has(id)))
  if (!run.value.length) {
    afterBatch()
    return
  }
  serial.value++
  show('练习')
}
function daily(prefix: string) {
  start(section.value.map((w) => prefix + ':' + w.id))
}
function drill(prefix: string) {
  start([...keys.keys()].filter((s) => s.startsWith(prefix)))
}
function detail(p: PronunciationResult) {
  readout.value = p
  show('读音拆解')
}
function openRule(id: string) {
  if (!rules.some((r) => r.id === id)) {
    say('本课暂未收录这条规则')
    return
  }
  close()
  ruleId.value = id
  switchTab(3)
}
function openGrammar(id: string) {
  grammarId.value = id
  switchTab(1)
}
async function previousBackup() {
  try {
    const previous = await readCopy()
    if (previous === undefined) throw Error()
    const a = document.createElement('a')
    a.download = '韩语学习-替换前副本.json'
    a.href = URL.createObjectURL(
      new Blob([typeof previous === 'string' ? previous : JSON.stringify(previous)], {
        type: 'application/json',
      }),
    )
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  } catch {
    say('无法读取替换前的副本')
  }
}
function backup() {
  const a = document.createElement('a')
  a.download = '韩语自习室-全六册-进度.json'
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state.value)], { type: 'application/json' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
async function restore(e: Event) {
  const input = e.target as HTMLInputElement,
    file = input.files?.[0]
  if (!file) return
  input.value = ''
  try {
    if (file.size > 20000000) throw Error()
    const incoming = JSON.parse(await file.text())
    const retired = Object.keys(incoming?.results || {}).filter((k) =>
      /^lab:listening:listen:l(?:[1-9]|10)-p[0-9]{1,3}-[1-9]$/.test(k),
    )
    const { state: s, dropped } = repair(incoming, ids, studyTasks, labKey)
    const note =
      retired.length && retired.length === dropped
        ? `两版听力内容不同，将跳过 ${retired.length} 条旧听力题记录，保留其余进度和每日统计。\n`
        : dropped
          ? `两版题库可能不同，将跳过 ${dropped} 条无法识别的旧记录，保留其余进度和每日统计。\n`
          : ''
    if (confirm(note + '用该备份替换开源版的六册记录和收藏？')) {
      try {
        await replaceState(s)
      } catch {
        say('无法保存替换前的副本，已取消导入')
        return
      }
      query.value = ''
      onlyStars.value = false
      revealed.value = false
      close()
      switchTab(0)
      say('学习记录已恢复')
    }
  } catch {
    say('备份格式无效，已保留原记录')
  }
}
let audio: HTMLAudioElement | undefined
// Only validated same-directory files are accepted at build time.
declare const __LOCAL_CLIPS__: Record<string, string>
const soundFiles = new Map(Object.entries(__LOCAL_CLIPS__))
let finishClip: (() => void) | undefined
let voices: SpeechSynthesisVoice[] = []
let resumeSpeech: (() => void) | undefined
function refreshVoices() {
  voices = window.speechSynthesis?.getVoices() ?? []
  if (voices.length) resumeSpeech?.()
}
function stopAudio() {
  const end = finishClip
  finishClip = undefined
  audio?.pause()
  audio = undefined
  window.speechSynthesis?.cancel()
  end?.()
}
function speak(text: string, rate?: number): Promise<void> {
  stopAudio()
  return new Promise((resolve) => {
    let timer: number | undefined
    const finish = () => {
      clearTimeout(timer)
      if (resumeSpeech === deliver) resumeSpeech = undefined
      if (finishClip === finish) finishClip = undefined
      resolve()
    }
    finishClip = finish
    let fallback = false
    function tts() {
      if (finishClip !== finish || fallback) return
      fallback = true
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
        say('此浏览器不支持朗读')
        finish()
        return
      }
      if (!voices.length) refreshVoices()
      if (voices.length) return deliver()
      // Some browsers populate voices asynchronously on the first click.
      resumeSpeech = deliver
      timer = window.setTimeout(() => {
        refreshVoices()
        if (resumeSpeech === deliver) deliver()
      }, 650)
    }
    function deliver() {
      if (finishClip !== finish) return
      clearTimeout(timer)
      resumeSpeech = undefined
      const utter = new SpeechSynthesisUtterance(text)
      const v = voices.find((v) => /^ko(?:[-_]|$)/i.test(v.lang))
      if (v) utter.voice = v
      else {
        say('未找到韩语语音，请安装韩语语音包或配置本地音频。')
        finish()
        return
      }
      utter.lang = 'ko-KR'
      utter.rate = rate ?? (state.value.slow ? 0.68 : 0.9)
      utter.onend = finish
      utter.onerror = (e) => {
        if (finishClip === finish && !['canceled', 'interrupted'].includes(e.error))
          say('朗读不可用，请检查设备的韩语语音包')
        finish()
      }
      try {
        speechSynthesis.speak(utter)
      } catch {
        say('朗读不可用，请检查设备的韩语语音包')
        finish()
      }
    }
    const url = soundFiles.get(text)
    if (!url) {
      tts()
      return
    }
    const player = (audio = new Audio('./audio/' + encodeURIComponent(url)))
    player.playbackRate = rate ?? (state.value.slow ? 0.75 : 1)
    player.onended = finish
    player.onerror = tts
    player.play().catch(tts)
  })
}
watch([tab, grammarId, verbId, ruleId], async () => {
  await nextTick()
  const current = document.querySelector<HTMLElement>('.menu .selected')
  if (current?.parentElement && matchMedia('(max-width:800px)').matches) {
    const box = current.parentElement
    box.scrollLeft +=
      current.getBoundingClientRect().left -
      box.getBoundingClientRect().left -
      (box.clientWidth - current.offsetWidth) / 2
  }
})
watch([word, tab], async () => {
  await nextTick()
  const row = document.querySelector<HTMLElement>('.words .selected')
  if (row && row.parentElement) {
    const p = row.parentElement
    p.scrollTop = Math.max(0, row.offsetTop - p.clientHeight / 2)
  }
})
function onKey(e: KeyboardEvent) {
  if (
    mode.value ||
    tab.value ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.isComposing ||
    (e.target instanceof Element && e.target.matches('input,select,textarea,[contenteditable]'))
  )
    return
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    move(e.key === 'ArrowRight' ? 1 : -1)
  }
}
function onStorageError(e: Event) {
  const message = (e as CustomEvent<string>).detail
  say(message || '学习记录保存失败，请到学习设置导出备份')
}
let stopSaving: (() => void) | undefined
onMounted(async () => {
  state.value.current = words[0].id
  try {
    const pack = await restoreBank()
    if (pack) library.value = buildIndex(pack)
  } catch {
    say('未能读取本机变形包，请重新导入。')
  }
  stopSaving = await init(ids, studyTasks)
  if (/已忽略|已暂停/.test(storage.value)) say(storage.value)
  ready.value = true
  refreshVoices()
  window.speechSynthesis?.addEventListener?.('voiceschanged', refreshVoices)
  window.addEventListener('keydown', onKey)
  window.addEventListener('korean-study-storage-error', onStorageError)
})
onUnmounted(() => {
  window.speechSynthesis?.removeEventListener?.('voiceschanged', refreshVoices)
  stopSaving?.()
  stopAudio()
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('korean-study-storage-error', onStorageError)
})
function toggleHint() {
  state.value.hide = !state.value.hide
  revealed.value = false
}
function openOda() {
  switchTab(2)
  verbId.value = verbs.find((w) => w.ko === '오다')!.id
}
function clearFilter() {
  query.value = ''
  onlyStars.value = false
}
function showVerbCard() {
  choose(verb.value)
  switchTab(0)
}
</script>

<template>
  <header>
    <div class="wrap bar">
      <button class="brand" @click="switchTab(0)">
        <span><PhBookOpen weight="fill" /></span>韩语自习室
      </button>
      <nav>
        <button
          v-for="([name, icon], i) in nav"
          :key="name"
          :class="{ active: i === tab }"
          :aria-current="i === tab ? 'page' : undefined"
          @click="switchTab(i)"
        >
          <component :is="icon" />{{ name }}
        </button>
        <button
          :class="{ active: tab >= 6 }"
          :aria-current="tab >= 6 ? 'page' : undefined"
          @click="switchTab(6)"
        >
          <PhSquaresFour />专项训练
        </button>
      </nav>
      <div class="tools">
        <button
          class="today-link"
          aria-label="今日计划"
          :class="{ selected: tab === 5 }"
          :aria-pressed="tab === 5"
          @click="switchTab(5)"
        >
          <PhCalendarDots /><span>今日计划</span>
        </button>
        <button class="review" @click="show('复习中心')">
          <PhNotebook />错题本 <b>{{ wrong.length }}</b></button
        ><button class="icon" aria-label="学习设置" @click="show('学习设置')"><PhGearSix /></button>
      </div>
    </div>
  </header>
  <main class="wrap" v-if="ready">
    <div v-if="tab >= 6" class="drill-switch">
      <button
        v-for="([name, icon], i) in drills"
        :key="name"
        :class="{ selected: tab === 6 + i }"
        :aria-pressed="tab === 6 + i"
        @click="i === 4 ? shadow() : i === 5 ? (switchTab(11), openAtlas('TOPIK 写作')) : switchTab(6 + i)"
      >
        <component :is="icon" />{{ name }}
      </button>
    </div>
    <Today
      v-if="tab === 5"
      :word="word"
      :now="now"
      :due="due"
      :wrong="wrong"
      @start="start"
      @back="switchTab(0)"
      @review="show('复习中心')"
    />
    <Sounds
      v-else-if="tab === 6 && !mode"
      @stop="stopAudio"
      @play="speak"
      @result="(id, pass, label) => extraResult('sounds', id, pass, label)"
    />
    <Listening
      v-else-if="tab === 7 && !mode"
      :play-clip="speak"
      @stop="stopAudio"
      @play="speak"
      @result="(id, pass, label) => extraResult('listening', id, pass, label)"
    />
    <Families v-else-if="tab === 8" :initial="familyRoot" @jump="goWord" @play="speak" @start="start" />
    <Sentences
      v-else-if="tab === 9 && !mode"
      @stop="stopAudio"
      @play="speak"
      @result="(id, pass, label) => extraResult('sentences', id, pass, label)"
    />
    <Shadow v-else-if="tab === 10 && !mode" :samples="samples" :play-clip="speak" @stop="stopAudio" />
    <FormAtlas
      v-if="tab === 11"
      :mode="atlasMode"
      :key="atlasMode"
      @play="speak"
      @jump="goWord"
      @detail="detail"
      @stop="stopAudio"
      @start="start"
    />
    <template v-if="tab < 5">
      <div class="heading between">
        <div>
          <div v-if="tab < 2 || (tab === 2 && atlasMode === '本课活用')" class="eyebrow selectors">
            <label class="jump volume"
              >{{ bookName(pickerBook) }}<PhCaretDown weight="bold" />
              <select
                aria-label="切换册次"
                :value="pickerBook"
                @change="changeBook(+($event.target as HTMLSelectElement).value)"
              >
                <option v-for="b in books" :key="b" :value="b">延世韩国语 · {{ bookName(b) }}</option>
              </select>
            </label>
            <PhCaretRight />
            <span class="picker">
              <label class="jump"
                >第 {{ pickerLesson }} 课 <PhCaretDown weight="bold" />
                <select
                  :value="pickerLesson"
                  aria-label="切换课次"
                  @change="changeLesson(+($event.target as HTMLSelectElement).value)"
                >
                  <option v-for="l in lessons" :key="l.id" :value="l.id">
                    第 {{ l.id }} 课 · {{ l.zh }} {{ l.ko }}
                  </option>
                </select>
              </label></span
            >
          </div>
          <h1>
            {{ tab ? nav[tab][0] : currentLesson.titleZh }}
            <span lang="ko">{{ [currentLesson.titleKo, '문법', '활용', '발음', '수사'][tab] }}</span>
          </h1>
        </div>
        <button v-if="tab === 0" class="progress" @click="show('复习中心')">
          <div class="between">
            <span>本课已掌握</span
            ><span
              ><strong>{{ known }}</strong> / {{ lessonWords.length }}</span
            >
          </div>
          <progress :value="known" :max="lessonWords.length" />
        </button>
      </div>
      <div v-if="tab === 2" class="atlas-tabs">
        <button v-for="name in atlasModes" :aria-pressed="atlasMode === name" @click="openAtlas(name)">
          {{ name }}
        </button>
      </div>
      <FormAtlas
        v-if="tab === 2 && atlasMode !== '本课活用'"
        :key="atlasMode"
        :mode="atlasMode"
        :initial="atlasId"
        @play="speak"
        @jump="goWord"
        @detail="detail"
        @stop="stopAudio"
        @start="start"
      />
      <Numbers v-else-if="tab === 4" @play="speak" @stop="stopAudio" />
      <div v-else-if="tab === 0" class="layout">
        <section>
          <div class="panel study">
            <div
              class="hero"
              :class="{
                extra: book > 1,
                extended:
                  word.zh.length > 17 ||
                  word.ko.length >= 9 ||
                  (book > 1 && (word.zh.length > 9 || word.ko.length > 5)),
              }"
            >
              <LessonScene v-if="book === 1" :lesson="lesson" /><BookScene
                v-else
                :book="book"
                :lesson="lesson"
                :title="currentLesson.titleZh"
              />
              <div class="unit">
                <label
                  ><span>第 {{ unit }} 单元 · {{ units[unit - 1] }}</span
                  ><PhCaretDown /><select
                    aria-label="切换单元"
                    :value="unit"
                    @change="changeUnit(+($event.target as HTMLSelectElement).value)"
                  >
                    <option v-for="(u, i) in units" :key="u" :value="i + 1">
                      第 {{ i + 1 }} 单元 · {{ u }}
                    </option>
                  </select></label
                >
              </div>
              <button
                class="star icon"
                aria-label="收藏词卡"
                :aria-pressed="starSet.has(word.id)"
                @click="star"
              >
                <PhBookmarkSimple :weight="starSet.has(word.id) ? 'fill' : 'regular'" />
              </button>
              <div class="face" :key="word.id">
                <div class="term">
                  <h2 lang="ko" :class="{ long: word.ko.length > (book > 1 ? 5 : 7) }">{{ word.ko }}</h2>
                  <button class="speak" aria-label="播放单词" @click="speak(word.ko)">
                    <PhSpeakerHigh weight="fill" />
                  </button>
                </div>
                <button class="pron" @click="detail(phon)">
                  <span lang="ko">[{{ phon.pronounced }}]</span><PhWaveform />{{
                    phon.status === 'inferred' ? '推导读音' : '读音拆解'
                  }}
                </button>
                <div class="meaning" :class="{ verbose: word.zh.length > 10 }">
                  <span>{{ label(word) }}</span><button v-if="hidden" @click="revealed = true">
                    点击显示释义</button
                  ><template v-else>{{ word.zh }}</template>
                </div>
              </div>
              <div class="counter">
                <b>{{ String(n + 1).padStart(2, '0') }}</b> / {{ section.length }}
              </div>
            </div>
            <div class="actions">
              <button class="arrow" aria-label="上一个" @click="move(-1)"><PhCaretLeft /></button>
              <div>
                <button class="again" @click="grade(false)"><PhArrowCounterClockwise />再练一次</button
                ><button class="primary" @click="grade(true)"><PhCheck />记住了</button>
              </div>
              <button class="arrow" aria-label="下一个" @click="move(1)"><PhCaretRight /></button>
            </div>
          </div>
          <div class="panel example">
            <div class="between">
              <h3>
                <PhQuotes weight="fill" />{{
                  wordExample ? '例句' : unit === 5 ? '本课语法复习' : '本单元语法例句'
                }}
              </h3>
              <button class="subtle" @click="toggleHint">
                <component :is="state.hide ? PhEye : PhEyeSlash" />{{ state.hide ? '显示中文' : '隐藏中文' }}
              </button>
            </div>
            <template v-if="ex"
              ><div class="sentence" lang="ko">
                {{ ex.ko }}
                <button class="plainplay" aria-label="播放例句" @click="speak(ex.ko)">
                  <PhSpeakerHigh />
                </button>
              </div>
              <p v-if="!hidden">{{ ex.zh }}</p></template
            >
            <div class="links">
              <button @click="shadow()"><PhMicrophone />跟读对比</button>
              <button
                v-for="(root, idx) in roots"
                :key="root.ch"
                :aria-label="'汉字词家族 · ' + root.ch"
                @click="family(root.ch)"
              >
                <template v-if="idx === 0"><PhTreeStructure />汉字词家族 · </template>{{ root.ch }}
              </button>
              <button v-if="book === 1 && lesson === 1 && word.ko === '왔습니다'" @click="openOda">
                原形 오다 <PhArrowRight /></button
              ><button v-if="cardEntry" @click="openEntry(word.id)">
                {{ hasTag(cardEntry) ? 'TOPIK · ' : '' }}十二格 <PhArrowRight /></button
              ><button v-if="forms.has(word.id)" @click="switchTab(2)">查看活用 <PhArrowRight /></button
              ><button v-for="g in suggested.slice(0, 3)" :key="g.id" @click="openGrammar(g.id)">
                {{ g.pattern }} <PhArrowRight />
              </button>
            </div>
          </div>
        </section>
        <aside class="panel rail">
          <div class="between">
            <h3>
              <PhListBullets />{{ query || onlyStars ? '本课词表' : '本单元词表' }}
              <small>{{ list.length }}</small>
            </h3>
            <button
              aria-label="只看收藏"
              class="icon"
              :aria-pressed="onlyStars"
              @click="onlyStars = !onlyStars"
            >
              <PhBookmarkSimple :weight="onlyStars ? 'fill' : 'regular'" />
            </button>
          </div>
          <div class="search">
            <PhMagnifyingGlass /><input
              type="search"
              v-model="query"
              placeholder="搜索本课韩语或中文"
              aria-label="搜索本课"
            />
          </div>
          <div class="words">
            <button
              v-for="w in list"
              :key="w.id"
              :aria-current="w.id === word.id ? 'true' : undefined"
              :class="{ selected: w.id === word.id }"
              @click="choose(w)"
            >
              <i :class="status(w.id)"
                ><PhCheckCircle v-if="status(w.id) === 'known'" weight="fill" /><PhArrowCounterClockwise
                  v-else-if="status(w.id) === 'again'"
              /></i>
              <span lang="ko">{{ w.ko }}</span><small>{{ state.hide ? '•••' : w.zh }}</small>
            </button>
            <p v-if="!list.length">
              {{ onlyStars ? '暂无匹配的收藏' : '未找到词条' }}
              <button class="subtle" @click="clearFilter">返回词表</button>
            </p>
          </div>
          <div class="training">
            <button @click="daily('choice')"><PhPlay weight="fill" />单元测验</button
            ><button @click="daily('listen')"><PhSpeakerHigh />听写</button
            ><button @click="daily('write')"><PhPencilSimpleLine />默写</button>
          </div>
        </aside>
      </div>
      <div v-else class="library">
        <aside class="panel menu">
          <h3>
            {{
              ['', bookName(pickerBook) + '语法 · ' + volumeGrammar.length + ' 项', '选择原形', '音变目录'][
                tab
              ]
            }}
          </h3>
          <template v-if="tab === 1">
            <button
              v-for="g in visibleG"
              :key="g.id"
              :class="{ selected: activeG.id === g.id }"
              @click="grammarId = g.id"
            >
              {{ g.pattern }}<PhCaretRight /></button
          ></template>
          <template v-if="tab === 2"
            ><button
              v-for="w in lessonVerbs"
              :key="w.id"
              :class="{ selected: verb.id === w.id }"
              @click="verbId = w.id"
            >
              {{ w.ko }}<small>{{ w.zh }}</small>
            </button></template
          >
          <template v-if="tab === 3"
            ><button
              v-for="r in rules"
              :key="r.id"
              :class="{ selected: rule.id === r.id }"
              @click="ruleId = r.id"
            >
              {{ r.title }}<PhCaretRight /></button
          ></template>
        </aside>
        <section class="panel lesson">
          <template v-if="tab === 1">
            <div class="between grammar-heading">
              <h2>{{ activeG.pattern }}</h2>
              <button class="primary" @click="practiceGrammar">语法练习</button>
            </div>
            <p>第 {{ activeG.unit }} 单元 · {{ activeG.meaningZh }}</p>
            <button v-if="reviewingGrammar" class="subtle" @click="chooseGrammarSection(lesson)">
              回到{{ bookName(book) }}第 {{ lesson }} 课 <PhArrowRight />
            </button>
            <h3>怎么接续</h3>
            <p>{{ activeG.attachRule }}</p>
            <p v-for="s in activeG.usageNotes" :key="s">{{ s }}</p>
            <div v-if="activeG.confusableIds?.length" class="links">
              <button
                v-for="g in grammar.filter((g) => activeG.confusableIds?.includes(g.id))"
                :key="g.id"
                @click="openGrammar(g.id)"
              >
                对比 {{ g.pattern }} <PhArrowRight />
              </button>
            </div>
            <h3>例句</h3>
            <div class="row" v-for="e in activeG.examples" :key="e.ko">
              <div>
                <b lang="ko">{{ e.ko }}</b>
                <p>{{ e.zh }}</p>
                <button class="subtle" @click="shadow(e)"><PhMicrophone />跟读例句</button>
              </div>
              <button class="speak" aria-label="播放例句" @click="speak(e.ko)"><PhSpeakerHigh /></button>
            </div>
          </template>
          <p v-if="tab === 2 && !verb">本课没有可活用的独立谓词，请切换课次。</p>
          <template v-if="tab === 2 && verb">
            <div class="between">
              <h2>
                {{ verb.ko }} <small>{{ verb.zh }}</small>
              </h2>
              <button class="primary" @click="drill('form:' + verb.id + ':')">活用练习</button>
            </div>
            <button class="subtle" @click="showVerbCard"><PhArrowBendUpLeft />查看原词卡</button>
            <div v-if="verbEntry" class="links">
              <button @click="openEntry(verb.id)">
                {{ hasTag(verbEntry) ? 'TOPIK · ' : '' }}十二格速查 <PhArrowRight /></button
              ><button @click="start(slots.map((_, i) => question(verbEntry!, i)))">十二格默写</button>
            </div>
            <div v-for="f in lessonGrid" :key="f.form" class="row">
              <div>
                <small>{{ f.labelZh }}</small>
                <div class="shape">
                  <b lang="ko">{{ f.surface }}</b><button class="pron" @click="detail(f.pronunciation)">
                    [{{ f.pronunciation.pronounced }}] <PhWaveform />{{
                      f.pronunciation.status === 'inferred' ? '推导' : ''
                    }}
                  </button>
                </div>
                <p>{{ f.ruleNote }}</p>
                <button
                  class="subtle"
                  v-if="grammar.some((g) => g.id === f.grammarId)"
                  @click="openGrammar(f.grammarId!)"
                >
                  关联语法 <PhArrowRight />
                </button>
              </div>
              <button class="speak" aria-label="播放活用" @click="speak(f.surface)"><PhSpeakerHigh /></button>
            </div>
          </template>
          <template v-if="tab === 3">
            <div class="between">
              <h2>{{ rule.title }}</h2>
              <button class="primary" @click="drill('sound:')">音变练习</button>
            </div>
            <p>{{ rule.explanation }}</p>
            <h3>读音示例</h3>
            <div class="row" v-for="e in rule.examples" :key="e.surface">
              <b lang="ko">{{ e.surface }} → [{{ e.pronounced }}]</b
              ><button class="speak" aria-label="播放例词" @click="speak(e.surface)">
                <PhSpeakerHigh />
              </button>
            </div>
          </template>
        </section>
      </div>
    </template>
    <footer class="credits">
      韩语自习室 · 非官方学习工具 &nbsp; <a href="./CREDITS.txt" target="_blank" rel="noopener">来源与许可</a>
    </footer>
  </main>
  <dialog
    :class="{ large: mode === '专项复习' }"
    :aria-label="mode || '对话框'"
    ref="modal"
    @cancel="close"
    @click.self="close"
  >
    <div class="inside">
      <button class="exit icon" @click="close" aria-label="关闭"><PhX /></button>
      <Practice
        v-if="mode === '练习'"
        :key="serial"
        :ids="run"
        :finish-label="specialQueue.length ? '继续专项复习' : undefined"
        @play="speak"
        @close="afterBatch"
        @retry="(ids) => start(ids, true)"
      />
      <section v-else-if="mode === '专项复习' && activeReview">
        <div class="review-line">
          <b>专项复习 · 还剩 {{ specialQueue.length }} 题</b
          ><button class="primary" @click="nextReview">
            {{ specialQueue.length > 1 ? '下一道复习题' : '结束复习' }}
          </button>
        </div>
        <component
          :is="activeReview.component"
          :key="specialQueue[0]"
          :review-id="activeReview.id"
          :play-clip="speak"
          @play="speak"
          @stop="stopAudio"
          @result="reviewResult"
        />
      </section>
      <template v-else
        ><h2>{{ mode }}</h2>
        <template v-if="mode === '复习中心'">
          <p>六册共收藏 {{ state.stars.length }} 词 · 各项练习的错题都可以在这里重练。</p>
          <button class="row wide" :disabled="!due.length" @click="start(due)">
            <PhTimer />到期复习 · {{ due.length }}<PhArrowRight />
          </button>
          <div class="between">
            <h3>错题本 · {{ wrong.length }}</h3>
            <button v-if="wrong.length" class="primary" @click="start(wrong)">全部重练</button>
          </div>
          <p v-if="!wrong.length">暂无错题。选「再练一次」或答错的题会出现在这里。</p>
          <button class="row wide" v-for="id in wrong" :key="id" @click="start([id])">
            {{ studyTasks.get(id)?.prompt || state.results[id].label || '专项训练' }}
            <small>{{ studyTasks.get(id)?.type }}</small><PhCaretRight />
          </button>
        </template>
        <template v-if="mode === '学习设置'">
          <label class="row">慢速朗读<input type="checkbox" v-model="state.slow" /></label>
          <label class="row">默认隐藏中文<input type="checkbox" v-model="state.hide" /></label>
          <p>优先使用自备音频，缺少时调用浏览器韩语语音。语音服务可能联网。录音和手写识别在本机完成。</p>
          <h3>学习记录</h3>
          <button v-if="hasBackup" @click="previousBackup" class="plainplay">导出替换前副本</button>
          <p role="status">{{ storage }}。开源版与个人版分开保存。可导入个人版备份，旧听力题不迁移。</p>
          <div class="training">
            <button @click="backup"><PhDownloadSimple />导出备份</button
            ><label
              ><PhUploadSimple />导入备份<input type="file" accept=".json" hidden @change="restore"
            /></label>
          </div>
        </template>
        <template v-if="mode === '读音拆解' && readout">
          <div class="row">
            <b>{{ readout.surface }} → [{{ readout.pronounced }}]</b
            ><button class="speak" aria-label="播放" @click="speak(readout.surface)">
              <PhSpeakerHigh />
            </button>
          </div>
          <small v-if="readout.status === 'inferred'">根据规则推导，仅供参考。</small>
          <p v-if="!readout.steps.length">暂无额外的音变步骤。</p>
          <div v-for="s in readout.steps" :key="s.ruleId + s.from" class="step">
            <h3>{{ s.ruleName }}</h3>
            <b>{{ s.from }} → {{ s.to }}</b>
            <p>{{ s.explanation }}</p>
            <button v-if="rules.some((r) => r.id === s.ruleId)" class="subtle" @click="openRule(s.ruleId)">
              查看规则 <PhArrowRight />
            </button>
          </div>
        </template>
      </template>
      <div v-if="msg && mode" class="toast" role="status">{{ msg }}</div>
    </div>
  </dialog>
  <div class="toast" role="status" v-if="msg && !mode">{{ msg }}</div>
</template>
