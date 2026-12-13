import type { PronunciationResult, PronunciationStep } from '../../../shared/index.ts'
import {
  composeSyllable,
  decomposeSyllable,
  hasAnyHangulSyllable,
  isHangulSyllable,
  stripDisplayBrackets,
  type Cho,
  type Jong,
} from '../hangul.ts'
import { VERIFIED_PRONUNCIATIONS } from './overrides.ts'

const NEUTRALIZE_JONG: Partial<Record<Jong, Jong>> = {
  ㄲ: 'ㄱ',
  ㅋ: 'ㄱ',
  ㅅ: 'ㄷ',
  ㅆ: 'ㄷ',
  ㅈ: 'ㄷ',
  ㅊ: 'ㄷ',
  ㅌ: 'ㄷ',
  ㅎ: 'ㄷ',
  ㅍ: 'ㅂ',
}

const DOUBLE_JONG_SPLIT: Partial<Record<Jong, [Jong, Cho]>> = {
  ㄳ: ['ㄱ', 'ㅆ'],
  ㄵ: ['ㄴ', 'ㅈ'],
  ㄶ: ['ㄴ', 'ㅎ'],
  ㄺ: ['ㄹ', 'ㄱ'],
  ㄻ: ['ㄹ', 'ㅁ'],
  ㄼ: ['ㄹ', 'ㅂ'],
  ㄽ: ['ㄹ', 'ㅆ'],
  ㄾ: ['ㄹ', 'ㅌ'],
  ㄿ: ['ㄹ', 'ㅍ'],
  ㅀ: ['ㄹ', 'ㅎ'],
  ㅄ: ['ㅂ', 'ㅆ'],
}

const DOUBLE_JONG_CODA: Partial<Record<Jong, Jong>> = {
  ㄳ: 'ㄱ',
  ㄵ: 'ㄴ',
  ㄶ: 'ㄴ',
  ㄺ: 'ㄱ',
  ㄻ: 'ㅁ',
  ㄼ: 'ㄹ',
  ㄽ: 'ㄹ',
  ㄾ: 'ㄹ',
  ㄿ: 'ㅂ',
  ㅀ: 'ㄹ',
  ㅄ: 'ㅂ',
}

const ASPIRATE_FROM_H: Partial<Record<Cho, Cho>> = {
  ㄱ: 'ㅋ',
  ㄷ: 'ㅌ',
  ㅈ: 'ㅊ',
  ㅂ: 'ㅍ',
}

const ASPIRATE_BEFORE_H: Partial<Record<Jong, Cho>> = {
  ㄱ: 'ㅋ',
  ㄲ: 'ㅋ',
  ㅋ: 'ㅋ',
  ㄷ: 'ㅌ',
  ㅅ: 'ㅌ',
  ㅆ: 'ㅌ',
  ㅈ: 'ㅊ',
  ㅊ: 'ㅊ',
  ㅌ: 'ㅌ',
  ㅂ: 'ㅍ',
  ㅍ: 'ㅍ',
}

const TENSIFY_CHO: Partial<Record<Cho, Cho>> = {
  ㄱ: 'ㄲ',
  ㄷ: 'ㄸ',
  ㅂ: 'ㅃ',
  ㅅ: 'ㅆ',
  ㅈ: 'ㅉ',
}

const OBSTRUENT_CODA = new Set<Jong>(['ㄱ', 'ㄷ', 'ㅂ'])

const LK_VERB_STEMS = new Set(['읽', '맑', '밝', '늙', '붉', '굵', '긁', '묽'])

function runPhonologyPipeline(cleanText: string): { pronounced: string; steps: PronunciationStep[] } {
  const chars = [...cleanText]
  const steps: PronunciationStep[] = []

  // Pass 1: Cross-space -(으)ㄹ 거예요 / -(으)ㄹ 수 tensification (5-4)
  for (let i = 0; i < chars.length - 2; i++) {
    if (chars[i + 1] !== ' ') continue
    const left = decomposeSyllable(chars[i])
    const right = decomposeSyllable(chars[i + 2])
    if (!left || !right || left.jong !== 'ㄹ') continue
    const rest = chars.slice(i + 2).join('')
    if (
      (rest.startsWith('거예요') ||
        rest.startsWith('것') ||
        rest.startsWith('수') ||
        rest.startsWith('줄')) &&
      TENSIFY_CHO[right.cho]
    ) {
      const nextCho = TENSIFY_CHO[right.cho]!
      const from = `${chars[i]} ${chars[i + 2]}`
      chars[i + 2] = composeSyllable(nextCho, right.jung, right.jong)
      const to = `${chars[i]} ${chars[i + 2]}`
      steps.push({
        ruleId: '5-4',
        ruleName: '-(으)ㄹ 后紧音化',
        from,
        to,
        explanation: `定语词尾 -(으)ㄹ 后的 ${right.cho} 读作紧音 ${nextCho}`,
      })
    }
  }

  // Pass 2: Adjacent Hangul syllable rules
  for (let i = 0; i < chars.length; i++) {
    const a = decomposeSyllable(chars[i])
    if (!a) continue

    const hasNext = i + 1 < chars.length && isHangulSyllable(chars[i + 1])
    if (!hasNext) {
      // Word-final / before space or punctuation: double coda simplification + neutralization
      if (a.jong && DOUBLE_JONG_CODA[a.jong]) {
        const simplified = DOUBLE_JONG_CODA[a.jong]!
        const from = chars[i]
        chars[i] = composeSyllable(a.cho, a.jung, simplified)
        steps.push({
          ruleId: '1-2',
          ruleName: '双收音简化',
          from,
          to: chars[i],
          explanation: `词末双收音 ${a.jong} 简化为 ${simplified}`,
        })
      }
      const afterDouble = decomposeSyllable(chars[i])!
      if (afterDouble.jong && NEUTRALIZE_JONG[afterDouble.jong]) {
        const rep = NEUTRALIZE_JONG[afterDouble.jong]!
        const from = chars[i]
        chars[i] = composeSyllable(afterDouble.cho, afterDouble.jung, rep)
        steps.push({
          ruleId: '1-1',
          ruleName: '收音代表音',
          from,
          to: chars[i],
          explanation: `词末收音 ${afterDouble.jong} 归为代表音 ${rep}`,
        })
      }
      continue
    }

    let left = decomposeSyllable(chars[i])!
    let right = decomposeSyllable(chars[i + 1])!

    // 2a. Aspiration with ㅎ (4-1)
    if ((left.jong === 'ㅎ' || left.jong === 'ㄶ' || left.jong === 'ㅀ') && ASPIRATE_FROM_H[right.cho]) {
      const newJong: Jong = left.jong === 'ㄶ' ? 'ㄴ' : left.jong === 'ㅀ' ? 'ㄹ' : ''
      const newCho = ASPIRATE_FROM_H[right.cho]!
      const from = chars[i] + chars[i + 1]
      chars[i] = composeSyllable(left.cho, left.jung, newJong)
      chars[i + 1] = composeSyllable(newCho, right.jung, right.jong)
      steps.push({
        ruleId: '4-1',
        ruleName: '送气化',
        from,
        to: chars[i] + chars[i + 1],
        explanation: `收音 ${left.jong} 中的 ㅎ 与 ${right.cho} 结合为送气音 ${newCho}`,
      })
      continue
    }

    if (left.jong && right.cho === 'ㅎ' && ASPIRATE_BEFORE_H[left.jong]) {
      const newCho = ASPIRATE_BEFORE_H[left.jong]!
      const from = chars[i] + chars[i + 1]
      chars[i] = composeSyllable(left.cho, left.jung, '')
      chars[i + 1] = composeSyllable(newCho, right.jung, right.jong)
      steps.push({
        ruleId: '4-1',
        ruleName: '送气化',
        from,
        to: chars[i] + chars[i + 1],
        explanation: `收音 ${left.jong} 遇 ㅎ 结合为送气音 ${newCho}`,
      })
      continue
    }

    // 2b. ㅎ + ㅅ -> ㅆ (4-2)
    if ((left.jong === 'ㅎ' || left.jong === 'ㄶ' || left.jong === 'ㅀ') && right.cho === 'ㅅ') {
      const newJong: Jong = left.jong === 'ㄶ' ? 'ㄴ' : left.jong === 'ㅀ' ? 'ㄹ' : ''
      const from = chars[i] + chars[i + 1]
      chars[i] = composeSyllable(left.cho, left.jung, newJong)
      chars[i + 1] = composeSyllable('ㅆ', right.jung, right.jong)
      steps.push({
        ruleId: '4-2',
        ruleName: 'ㅎ 遇 ㅅ 紧音化',
        from,
        to: chars[i] + chars[i + 1],
        explanation: `收音 ${left.jong} 中的 ㅎ 遇 ㅅ 读作紧音 ㅆ`,
      })
      continue
    }

    // 2c. ㅎ drop before vowel ㅇ (4-3)
    if ((left.jong === 'ㅎ' || left.jong === 'ㄶ' || left.jong === 'ㅀ') && right.cho === 'ㅇ') {
      const remainJong: Jong = left.jong === 'ㄶ' ? 'ㄴ' : left.jong === 'ㅀ' ? 'ㄹ' : ''
      const from = chars[i] + chars[i + 1]
      chars[i] = composeSyllable(left.cho, left.jung, remainJong)
      steps.push({
        ruleId: '4-3',
        ruleName: 'ㅎ 脱落',
        from,
        to: chars[i] + chars[i + 1],
        explanation: `收音 ${left.jong} 遇元音时 ㅎ 脱落`,
      })
      left = decomposeSyllable(chars[i])!
      // Fall through to allow liaison of remaining ㄴ/ㄹ
    }

    // 2d. Palatalization ㄷ/ㅌ + 이 (3-1)
    if ((left.jong === 'ㄷ' || left.jong === 'ㅌ') && right.cho === 'ㅇ' && right.jung === 'ㅣ') {
      const palCho: Cho = left.jong === 'ㄷ' ? 'ㅈ' : 'ㅊ'
      const from = chars[i] + chars[i + 1]
      chars[i] = composeSyllable(left.cho, left.jung, '')
      chars[i + 1] = composeSyllable(palCho, right.jung, right.jong)
      steps.push({
        ruleId: '3-1',
        ruleName: '腭化',
        from,
        to: chars[i] + chars[i + 1],
        explanation: `收音 ${left.jong} 遇 이 腭化为 ${palCho}`,
      })
      continue
    }

    // 2e. Liaison before vowel ㅇ (2-1)
    if (left.jong && left.jong !== 'ㅇ' && right.cho === 'ㅇ') {
      const from = chars[i] + chars[i + 1]
      if (DOUBLE_JONG_SPLIT[left.jong]) {
        const [stayJong, moveCho] = DOUBLE_JONG_SPLIT[left.jong]!
        chars[i] = composeSyllable(left.cho, left.jung, stayJong)
        chars[i + 1] = composeSyllable(moveCho, right.jung, right.jong)
        steps.push({
          ruleId: '2-1',
          ruleName: '连音',
          from,
          to: chars[i] + chars[i + 1],
          explanation: `双收音 ${left.jong} 遇元音，保留 ${stayJong} 并把 ${moveCho} 连读到后一音节`,
        })
      } else {
        const moveCho = left.jong as Cho
        chars[i] = composeSyllable(left.cho, left.jung, '')
        chars[i + 1] = composeSyllable(moveCho, right.jung, right.jong)
        steps.push({
          ruleId: '2-1',
          ruleName: '连音',
          from,
          to: chars[i] + chars[i + 1],
          explanation: `收音 ${left.jong} 遇元音连读到后一音节`,
        })
      }
      continue
    }

    // 2f. Double coda simplification before consonant (1-2)
    let forceTensifyAfterLk = false
    if (left.jong && DOUBLE_JONG_CODA[left.jong]) {
      const from = chars[i] + chars[i + 1]
      if (left.jong === 'ㄺ' && right.cho === 'ㄱ' && LK_VERB_STEMS.has(chars[i])) {
        chars[i] = composeSyllable(left.cho, left.jung, 'ㄹ')
        forceTensifyAfterLk = true
        steps.push({
          ruleId: '1-2',
          ruleName: '双收音简化',
          from,
          to: chars[i] + chars[i + 1],
          explanation: '词干 ㄺ 在 ㄱ 开头的词尾前保留 ㄹ',
        })
      } else {
        const simplified = DOUBLE_JONG_CODA[left.jong]!
        chars[i] = composeSyllable(left.cho, left.jung, simplified)
        steps.push({
          ruleId: '1-2',
          ruleName: '双收音简化',
          from,
          to: chars[i] + chars[i + 1],
          explanation: `双收音 ${left.jong} 在辅音前简化为 ${simplified}`,
        })
      }
      left = decomposeSyllable(chars[i])!
    }

    // 2g. Coda neutralization before consonant (1-1)
    if (left.jong && NEUTRALIZE_JONG[left.jong]) {
      const rep = NEUTRALIZE_JONG[left.jong]!
      const from = chars[i]
      chars[i] = composeSyllable(left.cho, left.jung, rep)
      steps.push({
        ruleId: '1-1',
        ruleName: '收音代表音',
        from,
        to: chars[i],
        explanation: `收音 ${left.jong} 在辅音前归为代表音 ${rep}`,
      })
      left = decomposeSyllable(chars[i])!
    }

    // 2h. Nasalization (3-2)
    // ㄱ/ㄷ/ㅂ + ㄹ -> ㅇ/ㄴ/ㅁ + ㄴ
    if (OBSTRUENT_CODA.has(left.jong) && right.cho === 'ㄹ') {
      const nasalJong: Jong = left.jong === 'ㄱ' ? 'ㅇ' : left.jong === 'ㄷ' ? 'ㄴ' : 'ㅁ'
      const from = chars[i] + chars[i + 1]
      chars[i] = composeSyllable(left.cho, left.jung, nasalJong)
      chars[i + 1] = composeSyllable('ㄴ', right.jung, right.jong)
      steps.push({
        ruleId: '3-2',
        ruleName: '鼻音化',
        from,
        to: chars[i] + chars[i + 1],
        explanation: `收音 ${left.jong} 与 ㄹ 相遇发生相互鼻音化，读作 ${nasalJong}+ㄴ`,
      })
      continue
    }

    // ㅁ/ㅇ + ㄹ -> ㅁ/ㅇ + ㄴ
    if ((left.jong === 'ㅁ' || left.jong === 'ㅇ') && right.cho === 'ㄹ') {
      const from = chars[i] + chars[i + 1]
      chars[i + 1] = composeSyllable('ㄴ', right.jung, right.jong)
      steps.push({
        ruleId: '3-2',
        ruleName: '鼻音化',
        from,
        to: chars[i] + chars[i + 1],
        explanation: `收音 ${left.jong} 后的 ㄹ 同化为鼻音 ㄴ`,
      })
      continue
    }

    // ㄱ/ㄷ/ㅂ + ㄴ/ㅁ -> ㅇ/ㄴ/ㅁ + ㄴ/ㅁ
    if (OBSTRUENT_CODA.has(left.jong) && (right.cho === 'ㄴ' || right.cho === 'ㅁ')) {
      const nasalJong: Jong = left.jong === 'ㄱ' ? 'ㅇ' : left.jong === 'ㄷ' ? 'ㄴ' : 'ㅁ'
      const from = chars[i] + chars[i + 1]
      chars[i] = composeSyllable(left.cho, left.jung, nasalJong)
      steps.push({
        ruleId: '3-2',
        ruleName: '鼻音化',
        from,
        to: chars[i] + chars[i + 1],
        explanation: `收音 ${left.jong} 在 ${right.cho} 前同化为鼻音 ${nasalJong}`,
      })
      continue
    }

    // 2i. Liquidization ㄴ+ㄹ / ㄹ+ㄴ -> ㄹ+ㄹ (3-3)
    if (left.jong === 'ㄴ' && right.cho === 'ㄹ') {
      const from = chars[i] + chars[i + 1]
      chars[i] = composeSyllable(left.cho, left.jung, 'ㄹ')
      steps.push({
        ruleId: '3-3',
        ruleName: '流音化',
        from,
        to: chars[i] + chars[i + 1],
        explanation: '收音 ㄴ 遇 ㄹ 同化为 ㄹ',
      })
      continue
    }
    if (left.jong === 'ㄹ' && right.cho === 'ㄴ') {
      const from = chars[i] + chars[i + 1]
      chars[i + 1] = composeSyllable('ㄹ', right.jung, right.jong)
      steps.push({
        ruleId: '3-3',
        ruleName: '流音化',
        from,
        to: chars[i] + chars[i + 1],
        explanation: '收音 ㄹ 后的 ㄴ 同化为 ㄹ',
      })
      continue
    }

    // 2j. Post-obstruent tensification (5-1)
    if ((OBSTRUENT_CODA.has(left.jong) || forceTensifyAfterLk) && TENSIFY_CHO[right.cho]) {
      const tenseCho = TENSIFY_CHO[right.cho]!
      const from = chars[i] + chars[i + 1]
      chars[i + 1] = composeSyllable(tenseCho, right.jung, right.jong)
      steps.push({
        ruleId: '5-1',
        ruleName: '紧音化',
        from,
        to: chars[i] + chars[i + 1],
        explanation: forceTensifyAfterLk
          ? `词干 ㄺ 后的 ${right.cho} 读作紧音 ${tenseCho}`
          : `收音 ${left.jong} 后的 ${right.cho} 读作紧音 ${tenseCho}`,
      })
    }
  }

  return { pronounced: chars.join(''), steps }
}

export function analyzePronunciation(text: string, override?: string): PronunciationResult {
  const surface = text.trim()
  const cleanSurface = surface.replace(/[.?!,。？！，]+$/g, '').trim()

  if (!cleanSurface || !hasAnyHangulSyllable(cleanSurface)) {
    const cleanOverride = override ? stripDisplayBrackets(override) : ''
    if (cleanOverride) {
      return {
        surface,
        pronounced: cleanOverride,
        steps: [],
        isOverride: true,
        status: 'verified',
      }
    }
    return {
      surface,
      pronounced: surface,
      steps: [],
      isOverride: false,
      status: 'unknown',
    }
  }

  const verified = VERIFIED_PRONUNCIATIONS[cleanSurface]
  const cleanOverride = override ? stripDisplayBrackets(override) : ''

  if (cleanOverride) {
    if (verified && verified.pronounced === cleanOverride) {
      return {
        surface,
        pronounced: cleanOverride,
        steps: verified.steps,
        isOverride: true,
        status: 'verified',
      }
    }
    const inferred = runPhonologyPipeline(cleanSurface)
    const steps: PronunciationStep[] =
      inferred.pronounced === cleanOverride
        ? inferred.steps
        : [
            {
              ruleId: '5-1',
              ruleName: '词条校对读音',
              from: cleanSurface,
              to: cleanOverride,
              explanation: '采用词条记录的读音，可能包含词法或边界音变。',
            },
          ]
    return {
      surface,
      pronounced: cleanOverride,
      steps,
      isOverride: true,
      status: 'verified',
    }
  }

  if (verified) {
    return {
      surface,
      pronounced: verified.pronounced,
      steps: verified.steps,
      isOverride: Boolean(verified.lexicalOverride),
      status: 'verified',
    }
  }

  const inferred = runPhonologyPipeline(cleanSurface)
  return {
    surface,
    pronounced: inferred.pronounced,
    steps: inferred.steps,
    isOverride: false,
    status: 'inferred',
  }
}
