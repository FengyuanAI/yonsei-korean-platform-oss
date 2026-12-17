<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  PhSpeakerHigh,
  PhWaveform,
  PhMagnifyingGlass,
  PhEye,
  PhEyeSlash,
  PhArrowRight,
} from '@phosphor-icons/vue'
import { CHO } from './engines/hangul'
import { slots, groups, endings, hints } from './engines/paradigm'
import { analyzePronunciation } from './engines'
import {
  library,
  keyOf,
  hasTag,
  original,
  question,
  paired,
  type Row,
  exampleKey,
  writingTips,
  isPhrase,
  soundText,
  buildIndex,
} from './formLibrary'
import { allowImport, importBank } from './formSource'
import { state } from './store'
import { shuffle, words } from './course'
const props = defineProps<{ mode: string; initial?: string }>()
const emit = defineEmits<{
  play: [s: string]
  start: [ids: string[]]
  jump: [id: string]
  detail: [result: ReturnType<typeof analyzePronunciation>]
  stop: []
}>()
const query = ref(''),
  book = ref(-1),
  filter = ref(-1),
  initial = ref(''),
  page = ref(0),
  selected = ref(props.initial || ''),
  hidden = ref(false),
  revealed = ref<number[]>([]),
  pair = ref(0),
  kind = ref(''),
  message = ref(''),
  slot = ref(-1),
  writing = ref('51')
const groupsSeen = computed(() => new Set(library.value.rows.filter(hasTag).map((r) => r.g)))
const totalFocus = computed(() => library.value.rows.flatMap((r) => r.refs).filter((s) => s.tag).length)
const match = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFC')
    .replace(/[\s().?!。]/g, '')
const q = computed(() => match(query.value))
const matches = (s: string) => match(s).includes(q.value)
const cho = (s: string) => CHO[Math.floor(((s.match(/[가-힣]/)?.[0].charCodeAt(0) || 0) - 44032) / 588)]
const compare = computed(() => props.mode === '易错对照')
const onlyNew = ref(false)
const allWords = computed(() => props.mode === '全库速查')
const isWriting = computed(() => props.mode === 'TOPIK 写作')
const sentences = computed(() => props.mode === '例句与搭配' || isWriting.value)
const lines = computed(() =>
  library.value.examples.filter(
    (e) =>
      (isWriting.value ? e.kind === writing.value : !kind.value || e.kind === kind.value) &&
      matches(e.ko + e.zh),
  ),
)
const taken = computed(() => new Set(paired.flat()))
function sources(r: Row) {
  return r.refs.filter(
    (s) =>
      (book.value < 0 || s.b === book.value) &&
      (props.mode !== 'TOPIK 重点' ||
        (s.tag &&
          (/^5/.test(kind.value)
            ? s.tag.split('写作')[1]?.includes(kind.value + ' ')
            : s.tag.includes(kind.value)))) &&
      (props.mode !== '综合补充' || (s.b === 0 && (!totalFocus.value || s.p))),
  )
}
const scope = computed(() =>
  library.value.rows.filter((r) => {
    if (allWords.value && onlyNew.value && r.ids.length) return false
    if (compare.value) return paired[pair.value].includes(r.ko)
    if (props.mode === '词组与短语' && !isPhrase(r)) return false
    if (kind.value === '易错' && !r.trap && !taken.value.has(r.ko)) return false
    return sources(r).length > 0
  }),
)
const counts = computed(() => {
  const n = groups.map(() => 0)
  for (const r of scope.value) n[r.g]++
  return n
})
const results = computed(() =>
  scope.value
    .filter(
      (r) =>
        (filter.value < 0 || r.g === filter.value) &&
        (!initial.value || cho(r.ko) === initial.value) &&
        (!q.value ||
          matches(r.ko + soundText(r.ko) + (r.alias || '') + r.refs.map((x) => x.zh + x.tag).join('|')) ||
          r.forms.some(matches) ||
          r.ids.some((id) => matches((original.get(id)?.ko || '') + '|' + (original.get(id)?.zh || '')))),
    )
    .sort((a, b) => a.ko.localeCompare(b.ko, 'ko')),
)
const other = computed(() =>
  allWords.value && !onlyNew.value
    ? words.filter(
        (w) =>
          !library.value.links.has(w.id) &&
          (book.value < 0 || w.book === book.value) &&
          (!initial.value || cho(w.ko) === initial.value) &&
          matches(w.ko + w.zh),
      )
    : [],
)
const active = computed(
  () => results.value.find((x) => keyOf(x) === selected.value) ?? results.value[page.value * 12],
)
const forms = computed(
  () => active.value?.forms.map((s, i) => ({ s, i, phon: analyzePronunciation(s) })) || [],
)
const visible = (i: number) => !hidden.value || revealed.value.includes(i)
const turn = (i: number) => {
  revealed.value = visible(i) ? revealed.value.filter((x) => x !== i) : [...revealed.value, i]
}
const reset = () => {
  page.value = 0
  selected.value = ''
  revealed.value = []
}
watch([book, filter, query, initial, pair, kind, writing, onlyNew], reset)
watch(active, () => {
  revealed.value = []
  emit('stop')
})
watch(
  () => props.initial,
  (v) => {
    selected.value = v || ''
    if (v)
      page.value = Math.floor(
        Math.max(
          0,
          results.value.findIndex((x) => keyOf(x) === v),
        ) / 12,
      )
  },
  { immediate: true },
)
function shift(n: number) {
  page.value += n
  selected.value = ''
  revealed.value = []
  document.querySelector('.atlas')?.scrollIntoView({ block: 'start' })
}
const questions = computed(() =>
  results.value.flatMap((r) =>
    slot.value < 0 ? slots.map((_, i) => question(r, i)) : [question(r, slot.value)],
  ),
)
const weak = computed(() => {
  const error = slots.map(() => 0)
  const present = new Set(results.value.map(keyOf))
  for (const k of Object.keys(state.value.results)) {
    if (!k.startsWith('grid:') || !present.has(k.slice(5, k.lastIndexOf(':')))) continue
    const n = Number(k.split(':').pop())
    if (n >= 12 || (slot.value !== -1 && n !== slot.value)) continue
    const stat = state.value.results[k]
    if (stat && !stat.streak) error[Number(k.split(':').pop())]++
  }
  return error
    .map((n, i) => ({ i, n }))
    .filter((x) => x.n)
    .sort((a, b) => b.n - a.n)
})
async function local(event: Event) {
  const el = event.target as HTMLInputElement,
    file = el.files?.[0]
  if (!file) return
  message.value = '正在读取资料…'
  try {
    library.value = buildIndex(await importBank(file))
    message.value = '已载入本机资料，未上传。'
    reset()
  } catch {
    message.value = '未能导入。请选择有效的 form-bank.json，并检查浏览器存储权限。'
  }
  el.value = ''
}
const lineIds = computed(() => lines.value.map(exampleKey))
const lineTypes = computed(() => Array.from(new Set(library.value.examples.map((e) => e.kind))))
</script>

<template>
  <section class="atlas">
    <div v-if="isWriting" class="choose">
      <button
        v-for="(t, n) in ['通知与回信', '因果与建议', '图表描述']"
        :aria-pressed="writing === String(51 + n)"
        @click="writing = String(51 + n)"
      >
        {{ 51 + n }} · {{ t }}
      </button>
    </div>
    <div v-if="compare" class="choose">
      <button v-for="(list, i) in paired" :aria-pressed="pair === i" @click="pair = i">
        {{ list.join(' / ') }}
      </button>
    </div>
    <div v-else class="filters panel">
      <label
        ><PhMagnifyingGlass /><input
          v-model="query"
          :placeholder="sentences ? '查例句或中文' : '查原形、活用、短语或中文'"
          aria-label="变形手册搜索"
          type="search"
      /></label>
      <template v-if="!sentences">
        <select v-if="mode !== '综合补充'" v-model="book" aria-label="按册筛选">
          <option :value="-1">全部册次</option>
          <option v-for="b in 6" :value="b">第 {{ b }} 册</option>
          <option :value="0">补充与示例</option>
        </select>
        <select v-if="mode === 'TOPIK 重点'" v-model="kind" aria-label="重点来源">
          <option value="">全部来源</option>
          <option>词表</option>
          <option>写作</option>
          <option v-for="n in [51, 52, 53]" :value="String(n)">写作 {{ n }}</option>
        </select>
        <select v-if="mode !== '按规律' && !allWords" v-model="filter" aria-label="变形规律">
          <option :value="-1">全部规律</option>
          <option v-for="(g, i) in groups" :value="i" :disabled="!counts[i]">
            {{ g }} · {{ counts[i] }}
          </option>
        </select>
        <button
          v-if="mode === '按规律'"
          :aria-pressed="kind === '易错'"
          @click="
            () => {
              kind = kind ? '' : '易错'
              filter = -1
            }
          "
        >
          只看易错
        </button>
      </template>
      <select v-else-if="!isWriting" v-model="kind" aria-label="例句来源">
        <option value="">所有来源</option>
        <option v-for="k in lineTypes" :value="k">{{ /^5/.test(k) ? '写作 ' + k : k }}</option>
      </select>
      <button
        @click="
          () => {
            query = ''
            onlyNew = false
            book = filter = -1
            initial = kind = ''
            reset()
          }
        "
      >
        重置
      </button>
    </div>
    <div v-if="mode === '按规律'" class="classify choose">
      <button
        v-for="(g, i) in groups"
        :disabled="!counts[i]"
        :aria-pressed="filter === i"
        @click="filter = filter === i ? -1 : i"
      >
        {{ g }} <small>{{ counts[i] }}</small>
      </button>
    </div>
    <div v-if="allWords" class="choose letters">
      <button :aria-pressed="onlyNew" @click="onlyNew = !onlyNew">仅新增</button>
      <button v-for="s in CHO" :aria-pressed="s === initial" @click="initial = initial === s ? '' : s">
        {{ s }}
      </button>
    </div>
    <div v-if="mode === 'TOPIK 重点'" class="notice">
      <span v-if="totalFocus"
        >{{ totalFocus }} 条来源记录 · {{ groupsSeen.size }} 类。跨册同词合并展示，标记仅供复习参考。</span
      >
      <span v-else>载入个人资料包后可按词表或写作出处筛选。也可直接练习「TOPIK 写作」。</span>
      <label v-if="allowImport" class="load"
        >导入本机资料包<input type="file" accept=".json" @change="local"
      /></label>
      <span role="status">{{ message }}</span>
    </div>
    <p v-if="mode === '综合补充' && totalFocus" class="notice">
      综合补充 · {{ scope.flatMap((r) => sources(r)).length }} 条来源记录，相同词条只展示一次。
    </p>
    <div v-if="isWriting" class="notice">{{ writingTips[writing] }} 按示例补写，用于练习词尾。</div>
    <div class="tools-row">
      <strong
        >{{ sentences ? lines.length + ' 条示例' : results.length + ' 张变形卡'
        }}<span v-if="allWords"> · {{ other.length }} 个其他教材词条</span></strong
      >
      <button
        :aria-pressed="hidden"
        @click="
          () => {
            hidden = !hidden
            revealed = []
          }
        "
      >
        <component :is="hidden ? PhEye : PhEyeSlash" />{{ hidden ? '显示答案' : '遮盖自测' }}
      </button>
      <template v-if="!sentences && results.length">
        <select aria-label="指定练习词尾" v-model="slot">
          <option :value="-1">混合十二格</option>
          <option v-for="(s, i) in slots" :value="i">{{ s }}</option>
        </select>
        <button class="primary" @click="emit('start', shuffle(questions).slice(0, 10))">
          模拟练习 · {{ Math.min(10, questions.length) }} 题
        </button>
      </template>
      <button
        v-if="sentences && lines.length"
        class="primary"
        @click="emit('start', shuffle(lineIds).slice(0, 10))"
      >
        {{ isWriting ? '练习补句' : '例句默写' }}
      </button>
    </div>
    <div class="choose" v-if="!sentences && weak.length">
      待巩固
      <button
        v-for="{ i, n } in weak"
        @click="
          emit(
            'start',
            questions.filter((k) => k.endsWith(':' + i) && state.results[k]?.streak === 0),
          )
        "
      >
        {{ slots[i] }} · {{ n }}
      </button>
    </div>
    <p class="notice" v-if="!(sentences ? lines.length : results.length + other.length)">
      没有匹配项，请调整筛选条件。
    </p>
    <template v-if="sentences">
      <article class="panel sample" v-for="(e, i) in lines.slice(page * 12, page * 12 + 12)" :key="e.ko">
        <div>
          <small>{{ writingTips[e.kind] ? 'TOPIK ' + e.kind : e.kind }}</small>
          <h3 lang="ko" v-if="visible(i)">{{ e.ko }}</h3>
          <button v-else @click="turn(i)">
            {{ e.end ? e.ko.slice(0, e.ko.lastIndexOf(e.end)) + ' ____' : '查看韩语' }}
          </button>
          <p>{{ e.zh }}</p>
        </div>
        <button class="speak" aria-label="播放示例" @click="emit('play', e.ko)"><PhSpeakerHigh /></button>
        <button @click="emit('start', [exampleKey(e)])">{{ e.end ? '补句' : '默写' }}</button>
      </article>
    </template>
    <template v-else>
      <div class="compare panel" v-if="compare">
        <div><b>原形与词义</b><b>现在礼貌</b><b>条件</b><b>现在定语</b></div>
        <div v-for="(r, k) in results" :class="{ current: r === active }">
          <button @click="selected = keyOf(r)">{{ r.ko }} · {{ r.zh }}</button>
          <button
            v-for="i in [0, 3, 6]"
            @click="visible(100 + k * 12 + i) ? emit('play', r.forms[i]) : turn(100 + k * 12 + i)"
          >
            {{ visible(100 + k * 12 + i) ? r.forms[i] : '查看' }}
          </button>
        </div>
      </div>
      <div class="spread" v-if="active" :class="{ single: compare }">
        <aside class="panel directory" v-if="!compare">
          <button
            v-for="r in results.slice(page * 12, page * 12 + 12)"
            :key="keyOf(r)"
            :aria-pressed="active === r"
            @click="selected = keyOf(r)"
          >
            <b lang="ko">{{ r.ko }}</b><small>{{ sources(r)[0]?.zh || r.zh }}</small>
          </button>
        </aside>
        <article class="panel sheet">
          <div class="meta">
            {{ groups[active.g] }} · {{ active.pos === '判' ? '名词判断' : active.pos + '词' }}
            <em v-if="hasTag(active)">TOPIK</em><em v-if="active.trap || taken.has(active.ko)">易错</em>
          </div>
          <div class="tools-row title">
            <h2 lang="ko">{{ active.ko }}</h2>
            <button aria-label="朗读原形" class="speak" @click="emit('play', soundText(active.ko))">
              <PhSpeakerHigh />
            </button>
            <span>{{ [...new Set(sources(active).map((s) => s.zh))].join(' / ') }}</span>
          </div>
          <p class="rule-tip" v-if="!hidden">{{ hints[active.g] }}</p>
          <div class="grid12">
            <div v-for="{ s, i, phon } in forms" :key="i" class="cell">
              <small>{{ slots[i] }} · {{ endings[i] }}</small>
              <template v-if="visible(i)">
                <div>
                  <b lang="ko">{{ s }}</b><button :aria-label="'朗读' + slots[i]" @click="emit('play', s)">
                    <PhSpeakerHigh />
                  </button>
                </div>
                <button class="read" @click="emit('detail', phon)">
                  <PhWaveform />[{{ phon.pronounced }}] {{ phon.status === 'verified' ? '' : '推导' }}
                </button>
              </template>
              <button v-else class="reveal" @click="turn(i)">查看答案</button>
            </div>
          </div>
          <div class="tools-row">
            <button
              class="primary"
              @click="
                emit(
                  'start',
                  slots.map((_, i) => question(active!, i)),
                )
              "
            >
              十二格默写
            </button>
            <button @click="emit('start', [question(active!, 12)])">原形默写</button>
            <button v-for="id in active.ids" @click="emit('jump', id)">
              {{ original.get(id)?.book }} 册 {{ original.get(id)?.lesson }} 课 ·
              {{ original.get(id)?.ko }} 原词卡<PhArrowRight />
            </button>
          </div>
          <details :open="mode === 'TOPIK 重点'">
            <summary>释义与出处 · {{ active.refs.length }}</summary>
            <p v-for="s in active.refs">
              {{ s.at }} · {{ s.zh }} <small v-if="s.p">同类 p.{{ s.p }} / 分册 p.{{ s.bp }}</small>
              <b>{{ s.tag }}</b>
            </p>
          </details>
        </article>
      </div>
      <div v-if="allWords" class="others choose">
        <button v-for="w in other.slice(page * 12, page * 12 + 12)" @click="emit('jump', w.id)">
          {{ w.ko }} · {{ w.zh }} <small>{{ w.book }} 册 {{ w.lesson }} 课</small>
        </button>
      </div>
    </template>
    <div class="pages" v-if="(sentences ? lines.length : Math.max(results.length, other.length)) > 12">
      <button :disabled="!page" @click="shift(-1)">上一页</button>{{ page + 1 }} /
      {{ Math.ceil((sentences ? lines.length : Math.max(results.length, other.length)) / 12) }}
      <button
        :disabled="(page + 1) * 12 >= (sentences ? lines.length : Math.max(results.length, other.length))"
        @click="shift(1)"
      >
        下一页
      </button>
    </div>
  </section>
</template>
<style scoped>
.atlas {
  scroll-margin-top: 90px;
  display: grid;
  gap: 16px;
  padding-bottom: 28px;
  grid-template-columns: minmax(0, 1fr);
  overflow-wrap: anywhere;
}
.filters,
.tools-row,
.choose,
.pages,
.notice,
.sample {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.filters {
  padding: 12px 16px;
}
.filters label {
  flex: 1;
  min-width: 150px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--muted);
}
input[type='search'] {
  flex: 1;
  min-width: 0;
  width: 100%;
  background: none;
  border: 0;
  color: var(--ink);
  padding: 7px;
}
select,
.choose button,
.pages button,
.load {
  border: 1px solid var(--line);
  border-radius: 11px;
  background: white;
  padding: 9px 12px;
  max-width: 100%;
}
.choose button[aria-pressed='true'],
.directory button[aria-pressed='true'],
.tools-row button[aria-pressed='true'],
.filters button[aria-pressed='true'] {
  background: #dcefe8;
  color: var(--teal);
  font-weight: 650;
}
.choose {
  gap: 6px;
}
.classify button {
  justify-content: space-between;
  font-size: 14px;
}
.classify {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));
}
button:disabled {
  opacity: 0.48;
}
.load {
  cursor: pointer;
  color: var(--teal);
  position: relative;
  overflow: hidden;
}
.load input {
  position: absolute;
  inset: 0;
  opacity: 0;
  width: 100%;
  cursor: pointer;
}
.notice {
  background: #fff2dc;
  color: #854829;
  border-radius: 14px;
  padding: 13px 18px;
  line-height: 1.8;
}
.tools-row strong {
  margin-right: auto;
}
.tools-row button:not(.speak, .primary),
.sample > button:last-child,
.sample div button {
  color: var(--teal);
  padding: 9px;
  border-radius: 10px;
  background: var(--soft);
}
.spread {
  display: grid;
  grid-template-columns: minmax(205px, 25%) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}
.single {
  grid-template-columns: minmax(0, 1fr);
}
.sheet {
  padding: 24px;
  min-width: 0;
}
.directory {
  padding: 10px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  max-height: 720px;
  overflow: auto;
}
.directory button {
  padding: 12px;
  display: grid;
  justify-content: start;
  text-align: left;
  border-radius: 10px;
  gap: 5px;
}
.directory button:hover,
.compare .current {
  background: var(--soft);
}
small,
.sample p,
details p,
.sheet span {
  color: var(--muted);
}
.meta,
details b,
.compare button {
  color: var(--teal);
}
.meta em {
  margin-left: 8px;
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 8px;
  background: #fff0dd;
  color: #95401f;
  font-style: normal;
}
.title {
  margin: 12px 0 20px;
}
.title h2 {
  font-size: 30px;
  line-height: 1.35;
}
.rule-tip {
  color: var(--muted);
  line-height: 1.7;
  font-size: 14px;
  margin: -8px 0 16px;
}
.grid12 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 20px;
}
.cell {
  padding: 14px;
  display: grid;
  gap: 8px;
  background: #f1f7f4;
  border-radius: 13px;
  align-content: start;
}
.cell:nth-child(6n + 1),
.cell:nth-child(6n + 2),
.cell:nth-child(6n + 3) {
  background: #faf7ef;
}
.cell div {
  display: flex;
  justify-content: space-between;
  gap: 4px;
}
.cell b {
  font-size: 19px;
  line-height: 1.45;
}
.cell button {
  color: var(--teal);
  min-width: 23px;
}
.cell .read {
  justify-self: start;
  font-size: 12px;
  text-align: left;
  gap: 4px;
}
.reveal {
  height: 50px;
}
details {
  border-top: 1px solid var(--line);
  margin-top: 16px;
  padding-top: 14px;
  font-size: 14px;
}
summary {
  cursor: pointer;
  color: var(--teal);
}
details p,
.sample h3,
.sample p {
  margin-top: 8px;
  line-height: 1.65;
}
.compare {
  padding: 12px;
}
.compare div {
  display: grid;
  grid-template-columns: 1.4fr repeat(3, minmax(0, 1fr));
  align-items: center;
  text-align: center;
  padding: 9px 0;
  gap: 3px;
}
.compare div + div {
  border-top: 1px solid var(--line);
}
.compare button {
  font-size: 16px;
  min-height: 35px;
}
.sample {
  padding: 18px;
}
.sample div {
  flex: 1;
  min-width: 160px;
}
.pages {
  justify-content: center;
}
.others {
  margin-top: 6px;
}
@media (max-width: 920px) {
  .grid12 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .spread {
    gap: 10px;
  }
  .sheet {
    padding: 15px;
  }
}
@media (max-width: 730px) {
  .spread {
    display: flex;
    flex-direction: column;
    align-items: stretch;
  }
  .directory {
    display: flex;
    overflow-x: auto;
  }
  .directory button {
    flex: none;
    max-width: 175px;
  }
  .classify {
    display: flex;
    flex-wrap: nowrap;
    overflow: auto;
  }
  .classify button {
    flex: none;
  }
  .cell {
    padding: 10px;
  }
  .cell b {
    font-size: 16px;
  }
  .sheet {
    padding: 12px;
  }
  .compare {
    padding: 5px;
  }
  .compare button,
  .compare b {
    font-size: 13px;
  }
  .title h2 {
    font-size: 24px;
  }
  .tools-row {
    gap: 7px;
  }
  .tools-row strong {
    width: 100%;
  }
  .grid12 {
    gap: 6px;
  }
  .cell small {
    font-size: 12px;
  }
  .filters label {
    flex-basis: 100%;
  }
  .letters button {
    padding: 7px 10px;
  }
}
</style>
