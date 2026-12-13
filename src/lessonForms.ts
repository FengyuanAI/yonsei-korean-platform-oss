import { conjugate } from './engines/index.ts'
import type { VocabItem } from '../shared/index.ts'
export function lessonForms(w: VocabItem) {
  if (w.book === 1 && w.lesson === 1) return conjugate(w)
  if (!['v', 'adj'].includes(w.pos)) return []
  return conjugate(w, ['present', 'past', 'future', 'negative'])
}
