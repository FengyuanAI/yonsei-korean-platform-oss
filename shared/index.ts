export interface Example {
  ko: string
  zh: string
  audioKey?: string
  vocabIds?: string[]
}
export interface VocabItem {
  id: string
  book: number
  lesson: number
  unit: number
  ko: string
  zh: string
  pos: 'v' | 'adj' | 'n' | 'adv' | 'expr' | 'other' | 'pron' | 'particle' | 'interj' | string
  posZh?: string
  en?: string
  origin?: string
  hanja?: string
  legacyId?: string
  irregularType?: string
  honorificLemma?: string
  pronunciationOverride?: string
  grammarIds?: string[]
  examples?: Example[]
  audioKey?: string
  acceptedKo?: string[]
  acceptedZh?: string[]
}
export interface GrammarItem {
  id: string
  book: number
  lesson?: number
  unit?: number
  title: string
  pattern: string
  attachRule: string
  meaningZh: string
  usageNotes: string[]
  confusableIds?: string[]
  examples: Example[]
}
export type ConjugationForm =
  | 'present'
  | 'past'
  | 'future'
  | 'progressive'
  | 'negative'
  | 'honorific'
  | 'modifier_present'
  | 'modifier_past'
  | 'modifier_future'
export interface PronunciationStep {
  ruleId: string
  ruleName: string
  from: string
  to: string
  explanation: string
}
export interface PronunciationResult {
  surface: string
  pronounced: string
  steps: PronunciationStep[]
  isOverride: boolean
  status?: 'verified' | 'inferred' | 'unknown'
}
export interface ConjugationResult {
  form: ConjugationForm
  labelZh: string
  surface: string
  pronunciation: PronunciationResult
  ruleNote: string
  grammarId?: string
  audioKey?: string
}
export interface PhonologyRule {
  id: string
  title: string
  explanation: string
  examples: { surface: string; pronounced: string; audioKey?: string }[]
}
export interface ProgressRecord {
  label?: string
  memory?: {
    stability: number
    difficulty: number
    scheduled_days: number
    learning_steps: number
    reps: number
    lapses: number
    state: 0 | 1 | 2 | 3
  }
  attempts: number
  correct: number
  streak: number
  due: number
  updated: number
}
