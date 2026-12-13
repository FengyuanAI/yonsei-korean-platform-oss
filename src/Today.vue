<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  PhArrowRight,
  PhCheck,
  PhTimer,
  PhFlame,
  PhCalendarDots,
  PhPencilSimpleLine,
  PhArrowCounterClockwise,
} from '@phosphor-icons/vue'
import { state, localDate, seen } from './store'
import { words } from './course'
import type { VocabItem } from '../shared'
const props = defineProps<{ word: VocabItem; now: number; due: string[]; wrong: string[] }>()
const emit = defineEmits<{ start: [ids: string[]]; back: []; review: [] }>()
const editing = ref(false),
  goal = computed(() => state.value.goal || 10),
  draft = ref(goal.value)
const date = computed(() => localDate(props.now))
const today = computed(
  () => state.value.days?.[date.value] || { attempts: 0, correct: 0, newWords: 0, reviews: 0 },
)
const dayAt = (delta: number) => {
  const d = new Date(props.now)
  d.setDate(d.getDate() + delta)
  return d
}
const week = computed(() =>
  Array.from({ length: 7 }, (_, i) => {
    const d = dayAt(i - 6),
      day = localDate(d.getTime())
    return {
      day,
      title: i === 6 ? '今天' : '周' + '日一二三四五六'[d.getDay()],
      count: state.value.days?.[day]?.attempts || 0,
    }
  }),
)
const streak = computed(() => {
  let n = 0,
    offset = today.value.attempts ? 0 : 1
  while (state.value.days?.[localDate(dayAt(-offset - n).getTime())]?.attempts) n++
  return n
})
const pending = computed(() => {
  const index = words.findIndex((w) => w.id === props.word.id)
  const rest = Math.max(0, goal.value - today.value.newWords)
  if (!rest) return []
  const pool = words
    .slice(index)
    .concat(words.slice(0, index))
    .filter((w) => w.book === props.word.book && !seen(w.id))
  return pool.slice(0, rest).map((w) => 'card:' + w.id)
})
const queue = computed(() => Array.from(new Set([...props.wrong, ...props.due])))
const percent = computed(() => Math.min(today.value.newWords / goal.value, 1) * 100)
function save() {
  if (Number.isInteger(draft.value) && draft.value >= 1 && draft.value <= 100) {
    state.value.goal = draft.value
    editing.value = false
  }
}
function editGoal() {
  draft.value = goal.value
  editing.value = !editing.value
}
</script>
<template>
  <section class="today">
    <div class="between heading">
      <h1>
        今日计划 <span>{{ date.slice(5).replace('-', ' / ') }}</span>
      </h1>
      <b class="streak"><PhFlame weight="fill" />连续 {{ streak }} 天</b>
    </div>
    <div class="plan">
      <article class="panel study-goal">
        <div class="ring" :style="{ '--pct': percent + '%' }">
          <div>
            <strong>{{ today.newWords }}</strong
            ><small> / {{ goal }} 词</small>
          </div>
        </div>
        <div class="goal-content">
          <div class="goal-title">
            <h2>今日新词</h2>
            <button
              class="change"
              @click="editGoal"
            >
              <PhPencilSimpleLine />调整目标
            </button>
          </div>
          <form v-if="editing" @submit.prevent="save">
            <input type="number" min="1" max="100" aria-label="每日新词目标" v-model.number="draft" /><button
              class="primary"
            >
              保存
            </button>
          </form>
          <p v-else>
            {{
              percent >= 100
                ? '今日目标已完成，继续保持！'
                : pending.length
                  ? '从第 ' + word.book + ' 册第 ' + word.lesson + ' 课起，跳过已练过的词。'
                  : '本册词条都练过了，可以切换册次。'
            }}
          </p>
          <button class="primary" v-if="pending.length" @click="emit('start', pending)">
            学习新词 · {{ pending.length }} <PhArrowRight />
          </button>
          <button v-else class="primary" @click="emit('back')">回到单词学习 <PhArrowRight /></button>
        </div>
      </article>
      <article class="panel revision">
        <h3><PhTimer />智能复习</h3>
        <h2>{{ queue.length }} <small>题待练</small></h2>
        <p>错题优先，合并六册到期题，自动去重。</p>
        <button v-if="queue.length" class="primary" @click="emit('start', queue.slice(0, 20))">
          <PhArrowCounterClockwise />开始复习 · {{ Math.min(queue.length, 20) }}
        </button>
        <button v-else class="change" @click="emit('review')"><PhCheck />暂无待复习题 · 查看错题本</button>
      </article>
      <article class="panel history">
        <h3><PhCalendarDots />近七天 <small>完成一道题即打卡</small></h3>
        <div class="week">
          <div v-for="d in week" :key="d.day">
            <small>{{ d.title }}</small
            ><b :class="{ done: d.count }"
              ><PhCheck v-if="d.count" weight="bold" /><template v-else>{{ d.day.slice(-2) }}</template></b
            ><small>{{ d.count }} 题</small>
          </div>
        </div>
      </article>
      <article class="panel stats">
        <h3>今天的练习</h3>
        <div>
          <span>答题 {{ today.attempts }}</span
          ><span>答对 {{ today.correct }}</span
          ><span>复练 {{ today.reviews }}</span>
        </div>
        <p>每题按 FSRS 单独安排复习。答错可立即重练，答对后根据记忆情况调整间隔。</p>
      </article>
    </div>
    <button class="back" @click="emit('back')">
      继续第 {{ word.book }} 册 · 第 {{ word.lesson }} 课 <b lang="ko">{{ word.ko }}</b><PhArrowRight />
    </button>
  </section>
</template>
<style scoped>
.today {
  padding-bottom: 50px;
}
.plan {
  display: grid;
  grid-template-columns: 1.55fr 1fr;
  gap: 18px;
}
article {
  padding: 27px;
}
.streak,
.goal-title,
.change,
.week,
.stats div,
.study-goal {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.streak {
  color: #ae5029;
  gap: 6px;
}
.study-goal {
  background: linear-gradient(135deg, #eff7ef, #e2f1e8);
  gap: clamp(16px, 3vw, 50px);
  justify-content: center;
}
.ring {
  background: conic-gradient(var(--teal) var(--pct), #cedfd4 var(--pct));
  padding: 12px;
  width: clamp(130px, 14vw, 180px);
  aspect-ratio: 1;
  border-radius: 50%;
}
.ring div {
  height: 100%;
  border-radius: 50%;
  background: #fcfff9;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
}
strong {
  font-size: 40px;
  color: var(--teal);
}
.goal-content {
  flex: 1;
  min-width: 210px;
}
.goal-title,
.week,
.stats div {
  justify-content: space-between;
}
.goal-title h2 {
  font-size: 23px;
}
.change,
.back {
  color: var(--teal);
  gap: 5px;
  font-size: 14px;
  font-weight: 600;
}
p {
  line-height: 1.75;
  color: #506861;
  margin: 11px 0 16px;
  font-size: 14px;
}
.revision h2 {
  margin: 13px 0 0;
  font-size: 33px;
}
.revision h2 small {
  font-size: 16px;
}
.week {
  margin-top: 22px;
  flex-wrap: nowrap;
  gap: 4px;
}
.week div {
  display: grid;
  justify-items: center;
  gap: 9px;
}
.week b {
  border-radius: 50%;
  display: grid;
  place-items: center;
  width: clamp(26px, 7vw, 40px);
  aspect-ratio: 1;
  background: #f6f6f1;
  color: var(--muted);
  font-size: 14px;
}
.week .done {
  background: var(--teal);
  color: white;
}
.stats div {
  font-weight: 650;
  color: var(--teal);
  margin: 25px 0 12px;
}
form {
  margin: 12px 0;
}
form input {
  width: 95px;
}
.back {
  margin: 20px 0;
  gap: 12px;
}
@media (max-width: 800px) {
  .plan {
    grid-template-columns: 1fr;
    gap: 13px;
  }
  article {
    padding: 18px;
  }
  .goal-content {
    min-width: 170px;
  }
  .ring {
    width: 100px;
    padding: 7px;
  }
  .week small {
    font-size: 11px;
  }
  .change {
    font-size: 12px;
  }
  .goal-title {
    gap: 4px;
  }
  .study-goal {
    gap: 13px;
  }
  .goal-title h2 {
    font-size: 18px;
  }
}
@media (max-width: 370px) {
  .study-goal {
    flex-direction: column;
  }
  .goal-content {
    width: 100%;
  }
  .streak {
    font-size: 12px;
  }
}
</style>
