<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { PhArrowClockwise, PhSpeakerHigh, PhArrowsLeftRight, PhCheckCircle } from '@phosphor-icons/vue'
import {
  numberItems,
  groupTitles,
  practiceModes,
  numeralKey,
  native,
  chinese,
  type Group,
  type PracticeMode,
} from './numbers'
import { shuffle } from './course'
import { state } from './store'
import Practice from './Practice.vue'
const emit = defineEmits<{ play: [text: string]; stop: [] }>()
const parts = {
  native: groupTitles.native,
  sino: groupTitles.sino,
  mix: '混合练习',
  counter: groupTitles.counter,
  money: groupTitles.money,
  clock: groupTitles.clock,
}
const group = ref<Group | 'mix'>('native'),
  mode = ref<PracticeMode>('choose'),
  range = ref('low')
const query = ref<number | string>(20)
const lookup = computed(() => {
  const n = Number(query.value)
  return query.value !== '' && Number.isInteger(n) && n >= 0 && n <= 10000 ? n : null
})
const basic = computed(() => ['native', 'sino', 'mix'].includes(group.value))
const pool = computed(() =>
  numberItems.filter((x) => {
    if (group.value === 'mix' ? !['native', 'sino'].includes(x.group) : x.group !== group.value) return false
    if (!basic.value) return true
    if (range.value === 'low') return x.value <= 20 && (x.value > 0 || group.value === 'sino')
    if (range.value === 'high') return x.value > 20 && x.value < 100
    return x.value >= 100
  }),
)
const round = ref<string[]>([]),
  serial = ref(0)
function start(ids?: string[]) {
  emit('stop')
  const items =
    group.value === 'mix'
      ? (['native', 'sino'] as const).flatMap((g) =>
          shuffle(pool.value.filter((x) => x.group === g)).slice(0, 5),
        )
      : shuffle(pool.value).slice(0, 10)
  round.value = shuffle(ids || items.map((x) => numeralKey(x, mode.value)))
  serial.value++
}
function select(g: keyof typeof parts) {
  if (g === group.value) return
  group.value = g
  if (g !== 'sino' && range.value === 'big') range.value = 'low'
}
watch([group, range, mode], () => start(), { immediate: true })
const mistakes = computed(() =>
  Object.keys(state.value.results).filter((k) => k.startsWith('num:') && !state.value.results[k].streak),
)
const guide = {
  native: '单独数数时用 하나、둘、셋、넷。十位和个位连起来读，像 23 就是 스물셋。',
  sino: '先读千、百、十，再读个位。十、百、千前的 일 通常省略，105 读 백오。',
  mix: '看清每题指定的数词系统。同一个 12，固有数词读 열둘，汉字数词读 십이。',
  counter: '개、명、살 前，하나、둘、셋、넷 变成 한、두、세、네。20 岁是 스무 살，21 岁是 스물한 살。',
  money: '韩元金额使用汉字数词。3,500 韩元读 삼천오백 원。',
  clock: '시 前用固有数词，분 表示分钟时用汉字数词。2:15 读 두 시 십오 분。',
}
</script>
<template>
  <div class="numbers">
    <section class="panel number-main">
      <div class="num-top">
        <div class="groups" role="group" aria-label="数词类型">
          <button v-for="(title, g) in parts" :key="g" :aria-pressed="group === g" @click="select(g)">
            {{ title }}
          </button>
        </div>
        <div class="num-settings">
          <div class="formats">
            <button v-for="(title, m) in practiceModes" :key="m" :aria-pressed="mode === m" @click="mode = m">
              {{ title }}
            </button>
          </div>
          <select v-if="basic" v-model="range" aria-label="数词范围">
            <option value="low">{{ group === 'sino' ? 0 : 1 }} – 20</option>
            <option value="high">21 – 99</option>
            <option v-if="group === 'sino'" value="big">100 – 10,000</option>
          </select>
        </div>
      </div>
      <div class="num-run">
        <Practice
          :key="serial"
          :ids="round"
          @play="emit('play', $event)"
          @retry="start($event)"
          @close="start()"
          finish-label="再来一组"
        />
      </div>
      <div class="num-bottom between">
        <button class="subtle" @click="start()"><PhArrowClockwise />换一组</button
        ><button :disabled="!mistakes.length" class="subtle" @click="start(mistakes)">
          <PhCheckCircle />数词错题 · {{ mistakes.length }}
        </button>
      </div>
    </section>
    <aside>
      <div class="panel compare">
        <h3><PhArrowsLeftRight />数词对照</h3>
        <label
          >输入数字
          <input type="number" min="0" max="10000" v-model="query" inputmode="numeric" aria-label="对照数字"
        /></label>
        <template v-if="lookup !== null">
          <div
            class="row"
            v-for="([label, reading], i) in [
              ['固有数词', lookup > 0 && lookup < 100 ? native(lookup) : ''],
              ['汉字数词', chinese(lookup)],
              ['搭配量词 개', lookup > 0 && lookup < 100 ? native(lookup, true) + ' 개' : ''],
            ]"
            :key="i"
            v-show="reading"
          >
            <div>
              <small>{{ label }}</small><b lang="ko">{{ reading }}</b>
            </div>
            <button v-if="reading" class="speak" :aria-label="'朗读' + label" @click="emit('play', reading)">
              <PhSpeakerHigh />
            </button>
          </div>
          <small v-if="lookup < 1 || lookup >= 100">固有数词对照范围为 1 到 99。</small>
        </template>
        <p v-else>请输入 0 到 10,000 之间的整数。</p>
      </div>
      <div class="panel tip">
        <h3>{{ parts[group] }}提示</h3>
        <p>{{ guide[group] }}</p>
      </div>
    </aside>
  </div>
</template>
<style scoped>
.numbers {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 24px;
  margin: 0 0 42px;
  align-items: start;
}
.num-top,
.num-run,
.compare,
.tip {
  padding: 24px 28px;
}
.num-top {
  background: #fafbf8;
  border-bottom: 1px solid var(--line);
}
.groups,
.formats,
.num-settings {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
}
.groups button {
  padding: 9px 13px;
  border: 1px solid #e0e4dc;
  border-radius: 12px;
  background: white;
  font-weight: 600;
  font-size: 14px;
}
.groups button[aria-pressed='true'] {
  color: white;
  background: var(--teal);
  border-color: var(--teal);
}
.num-settings {
  margin-top: 17px;
  justify-content: space-between;
}
.formats button {
  color: #536866;
  padding: 7px 10px;
  border-radius: 8px;
  font-size: 14px;
}
.formats button[aria-pressed='true'] {
  font-weight: 650;
  background: #e0eee7;
  color: #105547;
}
.num-settings select,
.compare input {
  border-radius: 10px;
  border: 1px solid #d4dbd5;
  padding: 7px 10px;
  background: white;
  font-size: 14px;
}
.num-run {
  min-height: 335px;
}
.num-run :deep(.between) {
  padding-right: 0;
}
.num-run :deep(.practice h2) {
  font-size: 38px;
  margin-bottom: 24px;
}
.num-run :deep(.practice h2 .speak) {
  vertical-align: middle;
}
.num-run :deep(.practice p) {
  margin: 14px 0 4px;
}
.num-run :deep(.answers button) {
  font-size: 18px;
  min-height: 60px;
}
.num-run :deep(.center p) {
  margin: 14px 0;
}
.num-bottom {
  margin: 0 28px;
  border-top: 1px solid var(--line);
  padding: 15px 0;
}
.compare label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 19px 0;
  color: #536866;
}
.compare input {
  width: 54%;
  font-size: 19px;
  font-weight: 650;
  color: var(--ink);
}
.compare b {
  display: block;
  font-size: 20px;
}
.tip {
  margin-top: 16px;
  background: var(--peach);
  border-color: #f1e4cf;
}
.tip h3 {
  color: #955735;
  font-size: 16px;
  margin-bottom: 8px;
}
.tip p {
  color: #735539;
}
.num-bottom button:disabled {
  opacity: 0.65;
}
@media (max-width: 1000px) {
  .numbers {
    grid-template-columns: minmax(0, 1fr) 266px;
    gap: 15px;
  }
  .num-top,
  .num-run,
  .compare,
  .tip {
    padding: 19px 18px;
  }
  .groups {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
  }
  .groups button {
    padding: 9px 4px;
  }
}
@media (max-width: 800px) {
  .numbers {
    grid-template-columns: 1fr;
  }
  .num-run :deep(.answers) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .num-run :deep(.answers button) {
    font-size: 16px;
    padding: 10px;
    gap: 6px;
    min-height: 52px;
  }
  .num-run {
    min-height: 305px;
  }
  .num-run :deep(.practice h2) {
    font-size: 30px;
  }
  .num-bottom {
    margin: 0 16px;
  }
  .formats {
    gap: 2px;
  }
  .formats button {
    padding: 8px 5px;
    font-size: 13px;
  }
  .num-settings select {
    padding: 6px;
    font-size: 13px;
    max-width: 105px;
  }
  .num-top {
    padding: 14px;
  }
  .num-settings {
    margin-top: 10px;
  }
}
</style>
