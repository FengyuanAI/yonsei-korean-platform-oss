<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { PhMagnifyingGlass, PhSpeakerHigh, PhArrowRight, PhTreeStructure } from '@phosphor-icons/vue'
import families from '../data/families.json'
import { words } from './course'
const props = defineProps<{ initial?: string }>()
const emit = defineEmits<{ play: [text: string]; jump: [id: string]; start: [ids: string[]] }>()
const byId = new Map(words.map((w) => [w.id, w]))
const selected = ref(props.initial || '學'),
  query = ref(''),
  limit = ref(24)
const active = computed(() => families.find((f) => f.ch === selected.value)!)
const entries = computed(() => active.value.ids.map((id) => byId.get(id)!))
const list = computed(() => {
  const q = query.value.trim()
  if (!q) return families
  return families
    .filter(
      (f) =>
        f.ch === q ||
        f.alias === q ||
        f.sounds.includes(q) ||
        f.ids.some((id) => {
          const w = byId.get(id)!
          return w.ko.includes(q) || (q.length > 1 && (w.hanja?.includes(q) || w.zh.includes(q)))
        }),
    )
    .sort((a, b) => rank(b) - rank(a))
  function rank(f: (typeof families)[number]) {
    return [f.ch, f.alias].includes(q) ? 3 : f.sounds.includes(q) ? 2 : 0
  }
})
watch(list, (all) => {
  limit.value = 24
  if (query.value.trim() && all.length) selected.value = all[0].ch
})
const relations = computed(() => {
  const matches = new Set(active.value.ids)
  return families
    .filter((f) => f.ch !== selected.value)
    .map((f) => {
      const common = f.ids.filter((id) => matches.has(id)).map((id) => byId.get(id)!)
      const sample = common.sort((a, b) => a.ko.length - b.ko.length)[0]
      return { ch: f.ch, sample, count: common.length }
    })
    .filter((r) => r.count)
    .sort((a, b) => b.count - a.count || a.sample.ko.length - b.sample.ko.length)
    .slice(0, 4)
})
function branch(ch: string) {
  query.value = ''
  selected.value = ch
}
</script>
<template>
  <section class="families">
    <div class="heading">
      <h1>汉字词家族 <span lang="ko">한자어</span></h1>
    </div>
    <div class="family-grid">
      <aside class="panel">
        <h3>
          <PhTreeStructure />查找词族 <small>{{ list.length }} 个字</small>
        </h3>
        <label class="search"
          ><PhMagnifyingGlass /><input
            placeholder="学、學、학 或 학교"
            aria-label="查找词族"
            type="search"
            v-model="query"
        /></label>
        <div class="roots">
          <button
            v-for="f in list.slice(0, limit)"
            :key="f.ch"
            :aria-pressed="f.ch === selected"
            @click="selected = f.ch"
          >
            <b>{{ f.ch }}</b
            ><small lang="ko">{{ f.sounds[0] || '—' }}</small>
          </button>
        </div>
        <button v-if="list.length > limit" class="more" @click="limit += 36">显示更多</button>
        <p v-if="!list.length">暂无匹配，试试「學」「國」或「人」。</p>
      </aside>
      <article class="panel" v-if="list.length">
        <div class="family-head">
          <div class="seal">{{ active.ch }}</div>
          <div>
            <h2 lang="ko">{{ active.sounds.join(' / ') || active.ch }}</h2>
            <small
              >{{ active.alias === active.ch ? '' : '简体 ' + active.alias + ' · ' }}六册共
              {{ entries.length }} 条</small
            >
          </div>
          <button
            class="primary"
            @click="
              emit(
                'start',
                entries.map((w) => 'choice:' + w.id),
              )
            "
          >
            词族测验
          </button>
        </div>
        <div class="branches" v-if="relations.length">
          <span>{{ active.ch }}</span>
          <div class="twigs">
            <button
              v-for="f in relations"
              :key="f.ch"
              :aria-label="'从' + f.sample.ko + '查看' + f.ch + '字词族'"
              @click="branch(f.ch)"
            >
              <b lang="ko">{{ f.sample.ko }}</b
              ><small>{{ f.sample.hanja }}</small
              ><em>{{ f.ch }} <PhArrowRight /></em>
            </button>
          </div>
        </div>
        <small class="tips"
          >按词源归组。<template v-if="relations.length">点击分支查看相关字，</template
          >点击下方词条回到原课。</small
        >
        <div v-for="w in entries" :key="w.id" class="row">
          <button class="speak" :aria-label="'朗读' + w.ko" @click="emit('play', w.ko)">
            <PhSpeakerHigh />
          </button>
          <button class="target" @click="emit('jump', w.id)">
            <div>
              <b lang="ko">{{ w.ko }}</b
              ><span>{{ w.zh }}</span
              ><small
                ><template v-for="(c, i) in w.hanja" :key="i"
                  ><strong v-if="c === selected">{{ c }}</strong
                  ><template v-else>{{ c }}</template></template
                ></small
              >
            </div>
            <small>第 {{ w.book }} 册 · {{ w.lesson }} 课</small><PhArrowRight />
          </button>
        </div>
      </article>
      <article v-else class="panel">词表中还没有收录这个词族。</article>
    </div>
  </section>
</template>
<style scoped>
.branches {
  display: flex;
  align-items: center;
  margin: 20px 0;
  gap: 24px;
}
.branches > span {
  display: grid;
  place-items: center;
  width: 42px;
  aspect-ratio: 1;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--teal);
  color: white;
  font-size: 23px;
}
.twigs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  flex: 1;
  gap: 8px 12px;
  position: relative;
  min-width: 0;
}
.twigs:before {
  content: '';
  position: absolute;
  left: -24px;
  width: 24px;
  top: 50%;
  border-top: 1px solid #a8c8bd;
}
.twigs button {
  display: grid;
  grid-template-columns: 1fr auto;
  text-align: left;
  background: #f1f7f3;
  border-radius: 12px;
  padding: 9px 14px;
  gap: 4px;
  overflow-wrap: anywhere;
  position: relative;
}
.twigs button:before {
  content: '';
  position: absolute;
  left: -12px;
  width: 12px;
  top: 50%;
  border-top: 1px solid #a8c8bd;
}
.twigs:after {
  content: '';
  position: absolute;
  left: -12px;
  top: calc(25% - 2px);
  height: calc(50% + 4px);
  border-left: 1px solid #a8c8bd;
}
.twigs:has(button:nth-child(2):last-child):after,
.twigs:has(button:only-child):after {
  display: none;
}
.twigs button:hover {
  background: #e2f0e8;
}
.twigs em {
  grid-column: 2;
  grid-row: 1/3;
  display: flex;
  gap: 4px;
  align-items: center;
  font-style: normal;
  color: var(--teal);
}
.twigs svg {
  width: 16px;
}
.twigs small {
  grid-column: 1;
  font-size: 13px;
}
@media (max-width: 970px) {
  .branches {
    gap: 14px;
  }
  .branches > span {
    display: none;
  }
  .twigs:before,
  .twigs:after,
  .twigs button:before {
    display: none;
  }
  .twigs button {
    padding: 9px;
    font-size: 14px;
  }
  .twigs svg {
    display: none;
  }
}

.family-grid {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 22px;
  align-items: start;
  padding-bottom: 46px;
}
.family-grid > * {
  padding: 24px;
  min-width: 0;
}
aside h3 small,
.family-head .primary {
  margin-left: auto;
}
.roots {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 7px;
  max-height: 450px;
  overflow: auto;
}
.roots button {
  flex-direction: column;
  gap: 2px;
  border-radius: 12px;
  padding: 9px;
  background: #f7f7f3;
  color: #354e4a;
}
.roots b {
  font-size: 21px;
}
.roots button[aria-pressed='true'] {
  background: var(--teal);
  color: white;
}
.roots button[aria-pressed='true'] small {
  color: white;
}
.more {
  width: 100%;
  color: var(--teal);
  font-weight: bold;
  margin-top: 14px;
}
.family-head {
  display: flex;
  gap: 13px;
  align-items: center;
  flex-wrap: wrap;
}
.family-head {
  background: #fff3df;
  margin: -24px -24px 12px;
  padding: 24px;
}
.seal {
  border: 2px solid #b35b31;
  color: #ad4b29;
  box-shadow:
    inset 0 0 0 3px #fff3df,
    inset 0 0 0 4px #d08959;
  width: 78px;
  height: 78px;
  display: grid;
  place-items: center;
  font-family: KaiTi, serif;
  font-size: 48px;
  border-radius: 10px;
  transform: rotate(-5deg);
}
.tips {
  display: block;
  margin: 14px 0;
  line-height: 1.7;
}
.target {
  flex: 1;
  text-align: left;
  justify-content: space-between;
  min-width: 0;
}
.target div {
  flex: 1;
  overflow-wrap: anywhere;
}
.target b {
  font-size: 19px;
  margin-right: 12px;
}
.target small {
  display: block;
  margin-top: 4px;
  line-height: 1.6;
}
.target strong {
  font-size: 16px;
  color: #bb4f26;
}
@media (max-width: 800px) {
  .family-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }
  .family-grid > * {
    padding: 16px;
  }
  .roots {
    grid-template-columns: repeat(6, 1fr);
    max-height: 132px;
  }
  .roots button {
    padding: 5px 1px;
  }
  .seal {
    width: 55px;
    height: 55px;
    font-size: 35px;
  }
  .family-head {
    margin: -16px -16px 13px;
    padding: 16px;
    gap: 10px;
  }
  .family-head .primary {
    padding: 0 12px;
    font-size: 13px;
  }
  .target span {
    display: block;
  }
  .target > small {
    font-size: 11px;
  }
}
</style>
