<script setup lang="ts">
import { computed, ref, nextTick, watch } from 'vue'
import { check, optionsFor } from './course'
import { studyTasks as tasks } from './formLibrary'
import InkPad from './InkPad.vue'
const useInk = ref(false)
import { mark } from './store'
import { PhCheckCircle, PhArrowRight, PhSpeakerHigh, PhArrowClockwise } from '@phosphor-icons/vue'
const props = defineProps<{ ids: string[]; finishLabel?: string }>()
const emit = defineEmits<{ close: []; play: [text: string]; retry: [ids: string[]] }>()
const index = ref(0),
  missed = ref<string[]>([]),
  input = ref(''),
  answered = ref(false),
  passed = ref(false),
  field = ref<HTMLInputElement>()
const task = computed(() => tasks.get(props.ids[index.value])!)
watch(
  task,
  (t) => {
    if ((t?.id.startsWith('listen:') || t?.id.startsWith('num:hear:')) && t.speak) emit('play', t.speak)
  },
  { immediate: true },
)
const options = computed(() => optionsFor(task.value))
function submit(value: string) {
  if (answered.value || !task.value) return
  input.value = value
  passed.value = check(task.value, value)
  answered.value = true
  if (!passed.value) missed.value.push(task.value.id)
  mark(task.value.id, passed.value)
}
function advance() {
  if (!answered.value) return
  index.value++
  input.value = ''
  answered.value = false
  nextTick(() => field.value?.focus())
}
</script>
<template>
  <article v-if="task" class="practice">
    <div class="between">
      <b>{{ task.type }}</b><small>{{ index + 1 }} / {{ ids.length }}</small>
    </div>
    <progress :value="index + Number(answered)" :max="ids.length" />
    <p>{{ task.hint }}</p>
    <h2 lang="ko">
      {{ task.prompt }}
      <button v-if="task.speak" class="speak" aria-label="播放读音" @click="emit('play', task.speak)">
        <PhSpeakerHigh />
      </button>
    </h2>
    <form
      v-if="
        task.id.startsWith('grid:') ||
        task.id.startsWith('line:') ||
        task.id.startsWith('num:write:') ||
        task.id.startsWith('write:') ||
        task.id.startsWith('listen:')
      "
      @submit.prevent="answered ? advance() : submit(input)"
    >
      <input
        ref="field"
        type="text"
        v-model="input"
        lang="ko"
        autocomplete="off"
        :readonly="answered"
        placeholder="输入韩语"
        autofocus
      />
      <button v-if="!answered" class="primary" :disabled="!input.trim()">提交</button>
    </form>
    <template
      v-if="
        task.id.startsWith('grid:') ||
        task.id.startsWith('line:') ||
        task.id.startsWith('num:write:') ||
        task.id.startsWith('write:') ||
        task.id.startsWith('listen:')
      "
    >
      <button v-if="!answered" class="ink-toggle" :aria-expanded="useInk" @click="useInk = !useInk">
        {{ useInk ? '收起手写板' : '韩语手写' }}
      </button>
      <InkPad v-if="useInk && !answered" :key="task.id" @insert="input += $event" />
    </template>
    <div v-else class="answers">
      <button
        v-for="(a, i) in options"
        :key="a"
        :disabled="answered"
        @click="submit(a)"
        :class="{ yes: answered && task.answer === a, no: answered && !passed && input === a }"
      >
        <small>{{ 'ABCD'[i] }}</small>{{ a }}
      </button>
    </div>
    <div v-if="answered" aria-live="polite" class="feedback">
      <b :class="passed ? 'green' : 'red'">{{ passed ? '回答正确' : '已加入错题本' }} · {{ task.answer }}</b>
      <button
        v-if="task.responseAudio"
        class="plainplay"
        aria-label="朗读答案"
        @click="emit('play', task.responseAudio)"
      >
        <PhSpeakerHigh />
      </button>
      <p>{{ task.explain }}</p>
      <button class="primary" @click="advance">
        {{ index + 1 === ids.length ? '查看结果' : '下一题' }}<PhArrowRight />
      </button>
    </div>
    <button v-else class="subtle" @click="submit('')">不会，查看答案</button>
  </article>
  <article class="center" v-else>
    <PhCheckCircle class="green" :size="52" />
    <h2>本轮完成</h2>
    <p>共 {{ ids.length }} 题，答对 {{ ids.length - missed.length }} 题</p>
    <button v-if="missed.length" class="primary" @click="emit('retry', missed)">
      <PhArrowClockwise />重练错题 · {{ missed.length }}
    </button>
    <button v-if="!missed.length || finishLabel" class="primary" @click="emit('close')">
      {{ finishLabel || '回到课程' }}
    </button>
  </article>
</template>
