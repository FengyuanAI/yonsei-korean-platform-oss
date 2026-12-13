import type { PronunciationStep } from '../../../shared/index.ts'

export interface VerifiedPronunciationEntry {
  pronounced: string
  steps: PronunciationStep[]
  lexicalOverride?: boolean
}

const step = (
  ruleId: string,
  ruleName: string,
  from: string,
  to: string,
  explanation: string,
): PronunciationStep => ({ ruleId, ruleName, from, to, explanation })

/**
 * Curated, verified Korean pronunciations covering Yonsei Book 1 Lesson 1,
 * key conjugations of Lesson 1 Unit 4 verbs/adjectives, and classic multi-step examples.
 */
export const VERIFIED_PRONUNCIATIONS: Record<string, VerifiedPronunciationEntry> = {
  // Lesson 1 Unit 1-3 key expressions & words
  안녕하십니까: {
    pronounced: '안녕하심니까',
    steps: [step('3-2', '鼻音化', '십니', '심니', '收音 ㅂ 在 ㄴ 前同化为 ㅁ')],
  },
  그렇습니까: {
    pronounced: '그러씀니까',
    steps: [
      step('4-2', 'ㅎ 遇 ㅅ 紧音化', '렇습', '러씁', '收音 ㅎ 遇 ㅅ 读作 ㅆ'),
      step('3-2', '鼻音化', '씁니', '씀니', '收音 ㅂ 在 ㄴ 前同化为 ㅁ'),
    ],
  },
  왔습니다: {
    pronounced: '왇씀니다',
    steps: [
      step('1-1', '收音代表音', '왔', '왇', '收音 ㅆ 在辅音前归为代表音 ㄷ'),
      step('5-1', '紧音化', '왇습', '왇씁', '收音 ㄷ 后的 ㅅ 读作紧音 ㅆ'),
      step('3-2', '鼻音化', '씁니', '씀니', '收音 ㅂ 在 ㄴ 前同化为 ㅁ'),
    ],
  },
  하십니까: {
    pronounced: '하심니까',
    steps: [step('3-2', '鼻音化', '십니', '심니', '收音 ㅂ 在 ㄴ 前同化为 ㅁ')],
  },
  입니다: {
    pronounced: '임니다',
    steps: [step('3-2', '鼻音化', '입니', '임니', '收音 ㅂ 在 ㄴ 前同化为 ㅁ')],
  },
  입니까: {
    pronounced: '임니까',
    steps: [step('3-2', '鼻音化', '입니', '임니', '收音 ㅂ 在 ㄴ 前同化为 ㅁ')],
  },
  아닙니다: {
    pronounced: '아님니다',
    steps: [step('3-2', '鼻音化', '닙니', '님니', '收音 ㅂ 在 ㄴ 前同化为 ㅁ')],
  },
  한국: {
    pronounced: '한국',
    steps: [],
  },
  한국말: {
    pronounced: '한궁말',
    steps: [step('3-2', '鼻音化', '국말', '궁말', '收音 ㄱ 在 ㅁ 前同化为 ㅇ')],
  },
  중국: {
    pronounced: '중국',
    steps: [],
  },
  독일: {
    pronounced: '도길',
    steps: [step('2-1', '连音', '독일', '도길', '收音 ㄱ 遇元音 이 直接连读')],
  },
  국적: {
    pronounced: '국쩍',
    steps: [step('5-1', '紧音化', '국적', '국쩍', '收音 ㄱ 后的 ㅈ 读作紧音 ㅉ')],
  },
  학생: {
    pronounced: '학쌩',
    steps: [step('5-1', '紧音化', '학생', '학쌩', '收音 ㄱ 后的 ㅅ 读作紧音 ㅆ')],
  },
  대학생: {
    pronounced: '대학쌩',
    steps: [step('5-1', '紧音化', '학생', '학쌩', '收音 ㄱ 后的 ㅅ 读作紧音 ㅆ')],
  },
  직업: {
    pronounced: '지겁',
    steps: [step('2-1', '连音', '직업', '지겁', '收音 ㄱ 遇元音 어 直接连读')],
  },
  은행원: { pronounced: '은행원', steps: [] },
  무엇: {
    pronounced: '무얻',
    steps: [step('1-1', '收音代表音', '엇', '얻', '词末收音 ㅅ 归为代表音 ㄷ')],
  },
  이곳: {
    pronounced: '이곧',
    steps: [step('1-1', '收音代表音', '곳', '곧', '词末收音 ㅅ 归为代表音 ㄷ')],
  },
  싫어하다: {
    pronounced: '시러하다',
    steps: [
      step('4-3', 'ㅎ 脱落', '싫어', '실어', '双收音 ㅀ 遇元音时 ㅎ 脱落'),
      step('2-1', '连音', '실어', '시러', '留下的 ㄹ 连读到 어 上'),
    ],
  },
  학교: {
    pronounced: '학꾜',
    steps: [step('5-1', '紧音化', '학교', '학꾜', '收音 ㄱ 后的 ㄱ 读作紧音 ㄲ')],
  },
  '처음 뵙겠습니다': {
    pronounced: '처음 뵙껟씀니다',
    steps: [
      step('5-1', '紧音化', '뵙겠', '뵙껬', '收音 ㅂ 后的 ㄱ 读作紧音 ㄲ'),
      step('1-1', '收音代表音', '껬', '껟', '收音 ㅆ 在辅音前归为代表音 ㄷ'),
      step('5-1', '紧音化', '껟습', '껟씁', '收音 ㄷ 后的 ㅅ 读作紧音 ㅆ'),
      step('3-2', '鼻音化', '씁니', '씀니', '收音 ㅂ 在 ㄴ 前同化为 ㅁ'),
    ],
  },

  // Lesson 1 Unit 4 verbs & adjective + key conjugations
  반갑다: {
    pronounced: '반갑따',
    steps: [step('5-1', '紧音化', '갑다', '갑따', '收音 ㅂ 后的 ㄷ 读作紧音 ㄸ')],
  },
  반가워요: { pronounced: '반가워요', steps: [] },
  반가웠어요: {
    pronounced: '반가워써요',
    steps: [step('2-1', '连音', '웠어', '워써', '收音 ㅆ 遇元音 어 直接连读')],
  },
  '반가울 거예요': {
    pronounced: '반가울 꺼예요',
    steps: [step('5-4', '-(으)ㄹ 后紧音化', '울 거', '울 꺼', '定语词尾 -(으)ㄹ 后的 ㄱ 读作紧音 ㄲ')],
  },
  '반갑지 않아요': {
    pronounced: '반갑찌 아나요',
    steps: [
      step('5-1', '紧音化', '갑지', '갑찌', '收音 ㅂ 后的 ㅈ 读作紧音 ㅉ'),
      step('4-3', 'ㅎ 脱落', '않아', '안아', '双收音 ㄶ 遇元音时 ㅎ 脱落'),
      step('2-1', '连音', '안아', '아나', '收音 ㄴ 连到后面的 아 上'),
    ],
  },

  먹다: {
    pronounced: '먹따',
    steps: [step('5-1', '紧音化', '먹다', '먹따', '收音 ㄱ 后的 ㄷ 读作紧音 ㄸ')],
  },
  먹어요: {
    pronounced: '머거요',
    steps: [step('2-1', '连音', '먹어', '머거', '收音 ㄱ 遇元音 어 连读到后一音节')],
  },
  먹었어요: {
    pronounced: '머거써요',
    steps: [
      step('2-1', '连音', '먹어', '머거', '收音 ㄱ 连读到 어 上'),
      step('2-1', '连音', '었어', '어써', '收音 ㅆ 连读到 어 上'),
    ],
  },
  '먹을 거예요': {
    pronounced: '머글 꺼예요',
    steps: [
      step('2-1', '连音', '먹을', '머글', '收音 ㄱ 连读到 을 上'),
      step('5-4', '-(으)ㄹ 后紧音化', '글 거', '글 꺼', '定语词尾 -(으)ㄹ 后的 ㄱ 读作紧音 ㄲ'),
    ],
  },
  '먹고 있어요': {
    pronounced: '먹꼬 이써요',
    steps: [
      step('5-1', '紧音化', '먹고', '먹꼬', '收音 ㄱ 后的 ㄱ 读作紧音 ㄲ'),
      step('2-1', '连音', '있어', '이써', '收音 ㅆ 连读到 어 上'),
    ],
  },
  '먹지 않아요': {
    pronounced: '먹찌 아나요',
    steps: [
      step('5-1', '紧音化', '먹지', '먹찌', '收音 ㄱ 后的 ㅈ 读作紧音 ㅉ'),
      step('4-3', 'ㅎ 脱落', '않아', '안아', '双收音 ㄶ 遇元音时 ㅎ 脱落'),
      step('2-1', '连音', '안아', '아나', '收音 ㄴ 连读到 아 上'),
    ],
  },
  먹는: {
    pronounced: '멍는',
    steps: [step('3-2', '鼻音化', '먹는', '멍는', '收音 ㄱ 在 ㄴ 前同化为 ㅇ')],
  },
  먹은: {
    pronounced: '머근',
    steps: [step('2-1', '连音', '먹은', '머근', '收音 ㄱ 连读到 은 上')],
  },
  먹을: {
    pronounced: '머글',
    steps: [step('2-1', '连音', '먹을', '머글', '收音 ㄱ 连读到 을 上')],
  },
  드세요: { pronounced: '드세요', steps: [] },

  입다: {
    pronounced: '입따',
    steps: [step('5-1', '紧音化', '입다', '입따', '收音 ㅂ 后的 ㄷ 读作紧音 ㄸ')],
  },
  입어요: {
    pronounced: '이버요',
    steps: [step('2-1', '连音', '입어', '이버', '收音 ㅂ 连读到 어 上')],
  },
  입는: {
    pronounced: '임는',
    steps: [step('3-2', '鼻音化', '입는', '임는', '收音 ㅂ 在 ㄴ 前同化为 ㅁ')],
  },

  듣다: {
    pronounced: '듣따',
    steps: [step('5-1', '紧音化', '듣다', '듣따', '收音 ㄷ 后的 ㄷ 读作紧音 ㄸ')],
  },
  들어요: {
    pronounced: '드러요',
    steps: [step('2-1', '连音', '들어', '드러', '收音 ㄹ 连读到 어 上')],
  },
  듣는: {
    pronounced: '든는',
    steps: [step('3-2', '鼻音化', '듣는', '든는', '收音 ㄷ 在 ㄴ 前同化为 ㄴ')],
  },
  들으세요: {
    pronounced: '드르세요',
    steps: [step('2-1', '连音', '들으', '드르', '收音 ㄹ 连读到 으 上')],
  },

  읽다: {
    pronounced: '익따',
    steps: [
      step('1-2', '双收音简化', '읽다', '익다', '双收音 ㄺ 在辅音 ㄷ 前保留 ㄱ'),
      step('5-1', '紧音化', '익다', '익따', '收音 ㄱ 后的 ㄷ 读作紧音 ㄸ'),
    ],
  },
  읽어요: {
    pronounced: '일거요',
    steps: [step('2-1', '连音', '읽어', '일거', '双收音 ㄺ 遇元音，保留 ㄹ 并把 ㄱ 连读到后一音节')],
  },
  읽고: {
    pronounced: '일꼬',
    steps: [
      step('1-2', '双收音简化', '읽고', '일고', '词干 ㄺ 在 ㄱ 开头的词尾前保留 ㄹ'),
      step('5-1', '紧音化', '일고', '일꼬', '词干 ㄺ 后的 ㄱ 读作紧音 ㄲ'),
    ],
  },
  '읽고 있어요': {
    pronounced: '일꼬 이써요',
    steps: [
      step('1-2', '双收音简化', '읽고', '일고', '词干 ㄺ 在 ㄱ 开头的词尾前保留 ㄹ'),
      step('5-1', '紧音化', '일고', '일꼬', '词干 ㄺ 后的 ㄱ 读作紧音 ㄲ'),
      step('2-1', '连音', '있어', '이써', '收音 ㅆ 连读到 어 上'),
    ],
  },
  읽는: {
    pronounced: '잉는',
    steps: [
      step('1-2', '双收音简化', '읽는', '익는', '双收音 ㄺ 在 ㄴ 前简化为 ㄱ'),
      step('3-2', '鼻音化', '익는', '잉는', '收音 ㄱ 在 ㄴ 前同化为 ㅇ'),
    ],
  },
  읽은: {
    pronounced: '일근',
    steps: [step('2-1', '连音', '읽은', '일근', '双收音 ㄺ 遇元音，保留 ㄹ 并把 ㄱ 连读到 은 上')],
  },
  읽을: {
    pronounced: '일글',
    steps: [step('2-1', '连音', '읽을', '일글', '双收音 ㄺ 遇元音，保留 ㄹ 并把 ㄱ 连读到 을 上')],
  },
  '읽을 거예요': {
    pronounced: '일글 꺼예요',
    steps: [
      step('2-1', '连音', '읽을', '일글', '双收音 ㄺ 遇元音，保留 ㄹ 并把 ㄱ 连读到 을 上'),
      step('5-4', '-(으)ㄹ 后紧音化', '글 거', '글 꺼', '定语词尾 -(으)ㄹ 后的 ㄱ 读作紧音 ㄲ'),
    ],
  },
  읽으세요: {
    pronounced: '일그세요',
    steps: [step('2-1', '连音', '읽으', '일그', '双收音 ㄺ 遇元音，保留 ㄹ 并把 ㄱ 连读到 으 上')],
  },

  // Classic phonology handbook multi-step & lexicalized exceptions
  같이: {
    pronounced: '가치',
    steps: [step('3-1', '腭化', '같이', '가치', '收音 ㅌ 遇 이 腭化为 ㅊ')],
  },
  국물: {
    pronounced: '궁물',
    steps: [step('3-2', '鼻音化', '국물', '궁물', '收音 ㄱ 在 ㅁ 前同化为 ㅇ')],
  },
  좋다: {
    pronounced: '조타',
    steps: [step('4-1', '送气化', '좋다', '조타', '收音 ㅎ 与 ㄷ 结合为送气音 ㅌ')],
  },
  설날: {
    pronounced: '설랄',
    steps: [step('3-3', '流音化', '설날', '설랄', '收音 ㄹ 后的 ㄴ 同化为 ㄹ')],
  },
  연락: {
    pronounced: '열락',
    steps: [step('3-3', '流音化', '연락', '열락', '收音 ㄴ 遇 ㄹ 同化为 ㄹ')],
  },
  나뭇잎: {
    pronounced: '나문닙',
    lexicalOverride: true,
    steps: [
      step('6-1', 'ㄴ 添加', '나뭇잎', '나뭇닙', '合成词后部以 이 开头时插入 ㄴ'),
      step('1-1', '收音代表音', '뭇', '묻', '收音 ㅅ 归为代表音 ㄷ'),
      step('3-2', '鼻音化', '묻닙', '문닙', '收音 ㄷ 在 ㄴ 前同化为 ㄴ'),
      step('1-1', '收音代表音', '잎', '입', '词末收音 ㅍ 归为代表音 ㅂ'),
    ],
  },
  '할 수': {
    pronounced: '할 쑤',
    steps: [step('5-4', '-(으)ㄹ 后紧音化', '할 수', '할 쑤', '定语词尾 -(으)ㄹ 后的 ㅅ 读作紧音 ㅆ')],
  },
  가다: { pronounced: '가다', steps: [] },
  오다: { pronounced: '오다', steps: [] },
  만나다: { pronounced: '만나다', steps: [] },
  인사하다: { pronounced: '인사하다', steps: [] },
  자다: { pronounced: '자다', steps: [] },
  쓰다: { pronounced: '쓰다', steps: [] },
  주무세요: { pronounced: '주무세요', steps: [] },
}
