import type { VocabItem } from '../shared/index.ts'
const spoken: Record<string, string[]> = {
  '2차': ['이차'],
  '주5일 근무제': ['주오일 근무제', '주 오일 근무제'],
  '1인 가구': ['일인 가구'],
  '철인 3종 경기': ['철인 삼종 경기'],
  'N관왕을 차지하다': ['엔관왕을 차지하다', '엔 관왕을 차지하다'],
  '-에 응하다': ['에 응하다'],
  'MP3 플레이어': ['엠피쓰리 플레이어', '엠피스리 플레이어'],
  NGO: ['엔지오'],
  NPO: ['엔피오'],
  '자기 PR': ['자기 피알'],
  '세계무역기구(WTO)': ['더블유티오', '세계무역기구 더블유티오'],
  'KTX(케이티엑스)': ['케이티엑스'],
  '-과/와 씨름하다': ['과 씨름하다', '와 씨름하다'],
}
export function acceptedSpellings(w: VocabItem) {
  const variants = new Set([...(w.acceptedKo || []), ...(spoken[w.ko] || [])])
  if (w.book > 1 && /[()/~]/.test(w.ko)) {
    variants.add(w.ko.replace(/[()~\/-]/g, ''))
    for (const part of w.ko.split('/')) {
      if (!part.startsWith('-')) variants.add(part.replace(/[()~]/g, ''))
      const base = part.replace(/\([^)]*\)/g, '').trim()
      if (base.length && !base.startsWith('-')) variants.add(base)
      for (const sub of part.matchAll(/\(([^)]+)\)/g))
        if (/^[가-힣]{2,}$/.test(sub[1]) && !part.startsWith('(')) variants.add(sub[1])
    }
  }
  return [...variants]
}
