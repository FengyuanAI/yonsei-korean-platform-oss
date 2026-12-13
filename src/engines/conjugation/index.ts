import type { ConjugationForm, ConjugationResult, VocabItem } from '../../../shared/index.ts'
import {
  composeSyllable,
  decomposeSyllable,
  getLastSyllableParts,
  hasBatchim,
  isYangVowel,
  replaceLastSyllable,
} from '../hangul.ts'
import { analyzePronunciation } from '../pronunciation/index.ts'

export const VERB_DEFAULT_FORMS: ConjugationForm[] = [
  'present',
  'past',
  'future',
  'progressive',
  'negative',
  'honorific',
  'modifier_present',
  'modifier_past',
  'modifier_future',
]

export const ADJ_DEFAULT_FORMS: ConjugationForm[] = [
  'present',
  'past',
  'future',
  'negative',
  'honorific',
  'modifier_present',
  'modifier_future',
]

const FORM_LABEL_ZH: Record<ConjugationForm, string> = {
  present: '现在时',
  past: '过去时',
  future: '将来表达',
  progressive: '正在进行',
  negative: '否定表达',
  honorific: '尊敬表达',
  modifier_present: '现在时定语形',
  modifier_past: '过去时定语形',
  modifier_future: '将来时定语形',
}

interface StemResult {
  surface: string
  ruleNote: string
}

export function isConjugatable(word: VocabItem): boolean {
  const ko = word.ko.trim()
  if (!ko.endsWith('다') || (ko.endsWith('니다') && (ko.charCodeAt(ko.length - 3) - 0xac00) % 28 === 17))
    return false
  return word.pos === 'v' || word.pos === 'adj'
}

function getNormalizedIrregular(word: VocabItem): string {
  return (word.irregularType || 'regular').trim()
}

function attachAoStem(lemma: string, irregular: string): StemResult {
  const stem = lemma.slice(0, -1)
  const last = getLastSyllableParts(stem)
  if (!last) return { surface: stem + '어', ruleNote: '常规词干接 -아/어' }

  if (irregular === '러' || lemma === '푸르다')
    return { surface: stem + '러', ruleNote: '러 不规则，词干保留，后面的 어 变成 러。' }
  // Special predicates
  if (lemma === '아니다') {
    return { surface: '아니에', ruleNote: '아니다 接 -예요 体系变为 아니에요' }
  }
  if (lemma === '이다') {
    return { surface: '이에', ruleNote: '이다 接礼貌形变为 이에요/예요' }
  }
  if (stem.endsWith('하')) {
    return {
      surface: replaceLastSyllable(stem, '해'),
      ruleNote: '하다 动词/形容词：하 + 여 → 해',
    }
  }

  // ㅂ irregular (반갑다, 춥다, 돕다...)
  if (irregular === 'ㅂ' && last.jong === 'ㅂ') {
    const base = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, ''))
    if (lemma === '돕다' || lemma === '곱다') {
      return { surface: base + '와', ruleNote: 'ㅂ 不规则（돕다/곱다）：ㅂ → 오，与 아 缩合为 와' }
    }
    return { surface: base + '워', ruleNote: 'ㅂ 不规则：词干收音 ㅂ 变为 우，与 어 缩合为 워' }
  }

  // ㄷ irregular (듣다, 걷다[走], 묻다[问]...)
  if (irregular === 'ㄷ' && last.jong === 'ㄷ') {
    const changed = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, 'ㄹ'))
    const vowel = isYangVowel(last.jung) ? '아' : '어'
    return {
      surface: changed + vowel,
      ruleNote: `ㄷ 不规则：元音前 ㄷ 变为 ㄹ，再接 -${vowel}`,
    }
  }

  // ㅅ irregular (낫다, 짓다...)
  if (irregular === 'ㅅ' && last.jong === 'ㅅ') {
    const dropped = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, ''))
    const vowel = isYangVowel(last.jung) ? '아' : '어'
    return {
      surface: dropped + vowel,
      ruleNote: `ㅅ 不规则：元音前 ㅅ 脱落（不缩合），接 -${vowel}`,
    }
  }

  // ㅎ irregular (그렇다, 빨갛다, 하얗다...)
  if (irregular === 'ㅎ' && last.jong === 'ㅎ') {
    const fusedJung = last.jung === 'ㅑ' ? 'ㅒ' : 'ㅐ'
    const fused = replaceLastSyllable(stem, composeSyllable(last.cho, fusedJung, ''))
    return {
      surface: fused,
      ruleNote: 'ㅎ 不规则：ㅎ 脱落并与 -아/어 融合为 ㅐ/ㅒ',
    }
  }

  // 르 irregular (다르다, 모르다, 빠르다...)
  if (irregular === '르' && stem.endsWith('르') && stem.length >= 2) {
    const prev = decomposeSyllable(stem[stem.length - 2])
    if (prev) {
      const prefix = stem.slice(0, -2)
      const prevWithR = composeSyllable(prev.cho, prev.jung, 'ㄹ')
      const ending = isYangVowel(prev.jung) ? '라' : '러'
      return {
        surface: prefix + prevWithR + ending,
        ruleNote: `르 不规则：ㅡ 脱落并补收音 ㄹ，后接 ${ending}`,
      }
    }
  }

  // ㅡ drop (쓰다, 크다, 바쁘다, 예쁘다, 아프다...)
  if (last.jong === '' && last.jung === 'ㅡ') {
    const prev = stem.length >= 2 ? decomposeSyllable(stem[stem.length - 2]) : null
    const useA = prev ? isYangVowel(prev.jung) : false
    const newJung = useA ? 'ㅏ' : 'ㅓ'
    return {
      surface: replaceLastSyllable(stem, composeSyllable(last.cho, newJung, '')),
      ruleNote: `ㅡ 脱落：去掉 ㅡ，按前音节元音接 -${useA ? '아' : '어'}`,
    }
  }

  // Regular without batchim: vowel contraction
  if (last.jong === '') {
    switch (last.jung) {
      case 'ㅏ':
      case 'ㅓ':
      case 'ㅐ':
      case 'ㅔ':
      case 'ㅕ':
        return { surface: stem, ruleNote: '无收音同元音合并（省略重复的 아/어）' }
      case 'ㅗ':
        return {
          surface: replaceLastSyllable(stem, composeSyllable(last.cho, 'ㅘ', '')),
          ruleNote: '元音缩合：ㅗ + 아 → ㅘ',
        }
      case 'ㅜ':
        if (lemma === '푸다') {
          return { surface: '퍼', ruleNote: '푸다 特殊缩合：ㅜ + 어 → ㅓ' }
        }
        return {
          surface: replaceLastSyllable(stem, composeSyllable(last.cho, 'ㅝ', '')),
          ruleNote: '元音缩合：ㅜ + 어 → ㅝ',
        }
      case 'ㅣ':
        return {
          surface: replaceLastSyllable(stem, composeSyllable(last.cho, 'ㅕ', '')),
          ruleNote: '元音缩合：ㅣ + 어 → ㅕ',
        }
      case 'ㅚ':
        return {
          surface: replaceLastSyllable(stem, composeSyllable(last.cho, 'ㅙ', '')),
          ruleNote: '元音缩合：ㅚ + 어 → ㅙ',
        }
      default:
        return {
          surface: stem + (isYangVowel(last.jung) ? '아' : '어'),
          ruleNote: '无收音词干接 -아/어',
        }
    }
  }

  if (lemma === '얇다') return { surface: '얇아', ruleNote: '얇다 接 -아，得到 얇아' }
  // Regular with batchim
  const vowel = isYangVowel(last.jung) ? '아' : '어'
  return {
    surface: stem + vowel,
    ruleNote: `有收音词干（${isYangVowel(last.jung) ? '阳性元音' : '阴性元音'}），接 -${vowel}`,
  }
}

function attachPastFromAo(aoStem: string, lemma: string, baseNote: string): StemResult {
  if (lemma === '아니다') {
    return { surface: '아니었어요', ruleNote: '아니다 过去时：아니 + 었어요 → 아니었어요' }
  }
  const last = getLastSyllableParts(aoStem)
  if (!last) return { surface: aoStem + '었어요', ruleNote: baseNote }
  if (last.jong === '') {
    const withSs = replaceLastSyllable(aoStem, composeSyllable(last.cho, last.jung, 'ㅆ'))
    return { surface: withSs + '어요', ruleNote: `${baseNote}，加过去时标志 -ㅆ어요` }
  }
  return { surface: aoStem + '었어요', ruleNote: `${baseNote}，加过去时 -었어요` }
}

function attachNOrLModifier(lemma: string, irregular: string, targetCoda: 'ㄴ' | 'ㄹ'): StemResult {
  const stem = lemma.slice(0, -1)
  const last = getLastSyllableParts(stem)
  if (!last) return { surface: stem + (targetCoda === 'ㄴ' ? '은' : '을'), ruleNote: '常规接续' }

  // ㄹ drop: 살다 -> 산 / 살
  if (last.jong === 'ㄹ') {
    const replaced = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, targetCoda))
    return {
      surface: replaced,
      ruleNote:
        targetCoda === 'ㄴ' ? 'ㄹ 脱落：词干 ㄹ 在 ㄴ 前脱落，直接换为 ㄴ' : 'ㄹ 词干接 -(으)ㄹ 保留 ㄹ',
    }
  }

  // ㅂ irregular: 반갑다 -> 반가운 / 반가울, 돕다 -> 도운 / 도울
  if (irregular === 'ㅂ' && last.jong === 'ㅂ') {
    const base = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, ''))
    const suffix = targetCoda === 'ㄴ' ? '운' : '울'
    return { surface: base + suffix, ruleNote: `ㅂ 不规则：ㅂ → 우，接 -${targetCoda} 变为 ${suffix}` }
  }

  // ㄷ irregular: 듣다 -> 들은 / 들을
  if (irregular === 'ㄷ' && last.jong === 'ㄷ') {
    const changed = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, 'ㄹ'))
    const suffix = targetCoda === 'ㄴ' ? '은' : '을'
    return { surface: changed + suffix, ruleNote: `ㄷ 不规则：元音前 ㄷ → ㄹ，接 -${suffix}` }
  }

  // ㅅ irregular: 낫다 -> 나은 / 나을
  if (irregular === 'ㅅ' && last.jong === 'ㅅ') {
    const dropped = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, ''))
    const suffix = targetCoda === 'ㄴ' ? '은' : '을'
    return { surface: dropped + suffix, ruleNote: `ㅅ 不规则：元音前 ㅅ 脱落，接 -${suffix}` }
  }

  // ㅎ irregular: 그렇다 -> 그런 / 그럴
  if (irregular === 'ㅎ' && last.jong === 'ㅎ') {
    const replaced = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, targetCoda))
    return { surface: replaced, ruleNote: `ㅎ 不规则：ㅎ 脱落，直接接 -${targetCoda}` }
  }

  // Regular
  if (last.jong === '') {
    const replaced = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, targetCoda))
    return { surface: replaced, ruleNote: `词干无收音，直接接 -${targetCoda}` }
  }
  const suffix = targetCoda === 'ㄴ' ? '은' : '을'
  return { surface: stem + suffix, ruleNote: `词干有收音，接 -${suffix}` }
}

function buildHonorific(word: VocabItem): StemResult {
  const lemma = word.honorificLemma?.trim() || word.ko.trim()
  const isSuppletive = Boolean(word.honorificLemma && word.honorificLemma.trim() !== word.ko.trim())
  const irregular = isSuppletive ? 'regular' : getNormalizedIrregular(word)
  const stem = lemma.slice(0, -1)
  const last = getLastSyllableParts(stem)

  if (!last) return { surface: stem + '세요', ruleNote: '接尊敬词尾 -(으)세요' }

  // Honorific lemmas already ending in 시 (드시다, 주무시다, 계시다, 말씀하시다)
  if (stem.endsWith('시')) {
    const surface = stem.slice(0, -1) + '세요'
    return {
      surface,
      ruleNote: isSuppletive
        ? `特殊敬语词干：${word.ko} → ${lemma} → ${surface}`
        : `敬语词干 ${lemma} 接 -어요 缩合为 ${surface}`,
    }
  }

  // ㄹ drop before ㅅ
  if (last.jong === 'ㄹ') {
    const dropped = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, ''))
    return { surface: dropped + '세요', ruleNote: 'ㄹ 脱落：词干 ㄹ 在 ㅅ 前脱落，接 -세요' }
  }

  // ㅂ irregular
  if (irregular === 'ㅂ' && last.jong === 'ㅂ') {
    const base = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, ''))
    return { surface: base + '우세요', ruleNote: 'ㅂ 不规则：ㅂ 变为 우，接 -세요' }
  }

  // ㄷ irregular
  if (irregular === 'ㄷ' && last.jong === 'ㄷ') {
    const changed = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, 'ㄹ'))
    return { surface: changed + '으세요', ruleNote: 'ㄷ 不规则：ㄷ 变为 ㄹ，接 -으세요' }
  }

  // ㅅ irregular
  if (irregular === 'ㅅ' && last.jong === 'ㅅ') {
    const dropped = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, ''))
    return { surface: dropped + '으세요', ruleNote: 'ㅅ 不规则：ㅅ 脱落，接 -으세요' }
  }

  // ㅎ irregular
  if (irregular === 'ㅎ' && last.jong === 'ㅎ') {
    const dropped = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, ''))
    return { surface: dropped + '세요', ruleNote: 'ㅎ 不规则：ㅎ 脱落，接 -세요' }
  }

  if (hasBatchim(stem)) {
    return { surface: stem + '으세요', ruleNote: '词干有收音，接尊敬词尾 -으세요' }
  }
  return { surface: stem + '세요', ruleNote: '词干无收音，接尊敬词尾 -세요' }
}

function buildModifierPresent(word: VocabItem): { surface: string; ruleNote: string; grammarId: string } {
  const lemma = word.ko.trim()
  const stem = lemma.slice(0, -1)
  const irregular = getNormalizedIrregular(word)

  // Verbs and 있다/없다 take -는
  if (word.pos === 'v' || lemma.endsWith('있다') || lemma.endsWith('없다')) {
    const last = getLastSyllableParts(stem)
    if (last && last.jong === 'ㄹ') {
      const dropped = replaceLastSyllable(stem, composeSyllable(last.cho, last.jung, ''))
      return {
        surface: dropped + '는',
        ruleNote: 'ㄹ 脱落：动词词干 ㄹ 在 ㄴ 前脱落，接 -는',
        grammarId: 'y1-g44',
      }
    }
    return {
      surface: stem + '는',
      ruleNote: '动词现在时定语形：词干直接接 -는',
      grammarId: 'y1-g44',
    }
  }

  // Adjectives take -(으)ㄴ
  const adjMod = attachNOrLModifier(lemma, irregular, 'ㄴ')
  return {
    surface: adjMod.surface,
    ruleNote: `形容词现在时定语形：${adjMod.ruleNote}`,
    grammarId: 'y1-g39',
  }
}

export function conjugate(word: VocabItem, forms?: ConjugationForm[]): ConjugationResult[] {
  if (!isConjugatable(word)) return []

  const lemma = word.ko.trim()
  const stem = lemma.slice(0, -1)
  const irregular = getNormalizedIrregular(word)
  const targetForms =
    forms && forms.length > 0 ? forms : word.pos === 'adj' ? ADJ_DEFAULT_FORMS : VERB_DEFAULT_FORMS

  const ao = attachAoStem(lemma, irregular)

  return targetForms.map((form) => {
    let surface = ''
    let ruleNote = ''
    let grammarId: string | undefined

    switch (form) {
      case 'present':
        surface = `${ao.surface}요`
        ruleNote = `${ao.ruleNote}，接非格式体礼貌终结词尾 -요`
        grammarId = 'y1-g28'
        break

      case 'past': {
        const past = attachPastFromAo(ao.surface, lemma, ao.ruleNote)
        surface = past.surface
        ruleNote = past.ruleNote
        grammarId = 'y1-g34'
        break
      }

      case 'future': {
        const lMod = attachNOrLModifier(lemma, irregular, 'ㄹ')
        surface = `${lMod.surface} 거예요`
        ruleNote = `${lMod.ruleNote}，接 -(으)ㄹ 거예요 表示将来/计划`
        grammarId = 'y1-g59'
        break
      }

      case 'progressive':
        surface = `${stem}고 있어요`
        ruleNote = '词干直接接 -고 있어요 表示正在进行'
        grammarId = 'y1-g68'
        break

      case 'negative':
        surface = `${stem}지 않아요`
        ruleNote = '词干直接接 -지 않아요 表示否定'
        grammarId = 'y1-g21'
        break

      case 'honorific': {
        const hon = buildHonorific(word)
        surface = hon.surface
        ruleNote = hon.ruleNote
        grammarId = 'y1-g30'
        break
      }

      case 'modifier_present': {
        const mp = buildModifierPresent(word)
        surface = mp.surface
        ruleNote = mp.ruleNote
        grammarId = mp.grammarId
        break
      }

      case 'modifier_past': {
        const pastMod = attachNOrLModifier(lemma, irregular, 'ㄴ')
        surface = pastMod.surface
        ruleNote = `动词过去时定语形：${pastMod.ruleNote}`
        grammarId = 'y1-g44'
        break
      }

      case 'modifier_future': {
        const futMod = attachNOrLModifier(lemma, irregular, 'ㄹ')
        surface = futMod.surface
        ruleNote = `将来时定语形：${futMod.ruleNote}`
        grammarId = 'y1-g44'
        break
      }
    }

    return {
      form,
      labelZh: FORM_LABEL_ZH[form],
      surface,
      pronunciation: analyzePronunciation(surface),
      ruleNote,
      grammarId,
      audioKey: `conj:${word.id}:${form}`,
    }
  })
}
