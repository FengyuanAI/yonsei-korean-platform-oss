import type { ProgressRecord } from '../shared'

export type Day = { attempts: number; correct: number; newWords: number; reviews: number }

export type BackupState = {
  version: 1
  current: string
  positions?: Record<number, string>
  lastLesson?: Record<number, number>
  goal?: number
  days?: Record<string, Day>
  stars: string[]
  results: Record<string, ProgressRecord>
  slow: boolean
  hide: boolean
}

/**
 * Restore as much progress as possible instead of rejecting the whole backup.
 *
 * A vocabulary update can remove or rename an id. Treating that as a fatal
 * error used to leave the app with an empty state, which the next save then
 * wrote back over the user's history. Only structural damage is fatal now;
 * unknown ids and malformed individual records are dropped and counted.
 */
export function repair<T extends BackupState>(
  input: T,
  ids: Set<string>,
  keys: Pick<Set<string>, 'has'>,
  isLabKey: (key: string) => boolean,
): { state: T; dropped: number } {
  const fail = () => {
    throw Error('无法识别此备份，请使用本站导出的 JSON 文件。')
  }
  if (
    !input ||
    typeof input !== 'object' ||
    input.version !== 1 ||
    !Array.isArray(input.stars) ||
    !input.results ||
    typeof input.results !== 'object' ||
    Array.isArray(input.results) ||
    typeof input.slow !== 'boolean' ||
    typeof input.hide !== 'boolean'
  )
    fail()

  let dropped = 0
  const stars = new Set<string>()
  for (const id of input.stars) {
    if (typeof id !== 'string' || !ids.has(id)) dropped++
    else stars.add(id)
  }

  const first = ids.values().next().value as string | undefined
  const current = ids.has(input.current) ? input.current : first || ''
  if (current !== input.current) dropped++

  const positions: Record<number, string> = {}
  if (input.positions !== undefined) {
    if (!input.positions || typeof input.positions !== 'object' || Array.isArray(input.positions)) {
      dropped++
    } else {
      for (const [lesson, id] of Object.entries(input.positions)) {
        if (/^(?:[1-9]|10|[2-6](?:0[1-9]|10))$/.test(lesson) && ids.has(id)) positions[Number(lesson)] = id
        else dropped++
      }
    }
  }

  const lastLesson: Record<number, number> = {}
  if (input.lastLesson !== undefined) {
    if (!input.lastLesson || typeof input.lastLesson !== 'object' || Array.isArray(input.lastLesson)) {
      dropped++
    } else {
      for (const [b, l] of Object.entries(input.lastLesson)) {
        if (/^[1-6]$/.test(b) && Number.isInteger(l) && l >= 1 && l <= 10) lastLesson[Number(b)] = l
        else dropped++
      }
    }
  }

  const days: Record<string, Day> = {}
  if (input.days !== undefined) {
    if (!input.days || typeof input.days !== 'object' || Array.isArray(input.days)) {
      dropped++
    } else {
      for (const [day, d] of Object.entries(input.days)) {
        if (
          /^\d{4}-\d{2}-\d{2}$/.test(day) &&
          d &&
          [d.attempts, d.correct, d.newWords, d.reviews].every((n) => Number.isSafeInteger(n) && n >= 0) &&
          d.correct <= d.attempts
        )
          days[day] = d
        else dropped++
      }
    }
  }

  const results: Record<string, ProgressRecord> = {}
  for (const [key, value] of Object.entries(input.results)) {
    if (!keys.has(key) && !isLabKey(key)) {
      dropped++
      continue
    }
    if (!validRecord(value)) {
      dropped++
      continue
    }
    results[key] = value
  }

  // An export consisting entirely of corrupt results is not a valid replacement.
  if (Object.keys(input.results).length && !Object.values(input.results).some(validRecord)) fail()
  const goal =
    input.goal !== undefined && Number.isInteger(input.goal) && input.goal >= 1 && input.goal <= 100
      ? input.goal
      : undefined

  const state = {
    ...input,
    current,
    stars: [...stars],
    results,
    ...(input.positions !== undefined ? { positions } : {}),
    ...(input.lastLesson !== undefined ? { lastLesson } : {}),
    ...(input.days !== undefined ? { days } : {}),
    ...(goal !== undefined ? { goal } : {}),
  } as T
  if (goal === undefined) delete (state as Partial<BackupState>).goal

  return { state, dropped }
}

function validRecord(value: unknown): value is ProgressRecord {
  if (!value || typeof value !== 'object') return false
  const r = value as Partial<ProgressRecord>
  if (r.label !== undefined && (typeof r.label !== 'string' || r.label.length > 160)) return false
  if (
    ![r.attempts, r.correct, r.streak, r.updated, r.due].every(
      (n) => Number.isSafeInteger(n) && (n as number) >= 0,
    ) ||
    (r.attempts as number) === 0 ||
    (r.correct as number) > (r.attempts as number) ||
    (r.streak as number) > (r.correct as number)
  )
    return false
  const m = r.memory
  if (m !== undefined) {
    if (
      !m ||
      ![0, 1, 2, 3].includes(m.state) ||
      ![m.stability, m.difficulty, m.scheduled_days, m.learning_steps, m.reps, m.lapses].every(
        (n) => Number.isFinite(n) && n >= 0,
      ) ||
      m.difficulty > 10 ||
      m.stability > 1e6 ||
      ![m.scheduled_days, m.learning_steps, m.reps, m.lapses].every(Number.isSafeInteger)
    )
      return false
  }
  return true
}
