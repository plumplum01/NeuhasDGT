/**
 * 오늘의 운세 데이터 (목업).
 *
 * 실제 서비스에서는 이 파일을 API 응답으로 교체한다.
 * 지금은 날짜 + 별자리를 시드로 한 결정적 난수로 만들어서,
 * 같은 날 같은 별자리는 항상 같은 결과가 나온다.
 */

export type SignId =
  | 'aries' | 'taurus' | 'gemini' | 'cancer' | 'leo' | 'virgo'
  | 'libra' | 'scorpio' | 'sagittarius' | 'capricorn' | 'aquarius' | 'pisces'

export interface Sign {
  id: SignId
  name: string
}

export const SIGNS: Sign[] = [
  { id: 'aries', name: '양자리' },
  { id: 'taurus', name: '황소자리' },
  { id: 'gemini', name: '쌍둥이자리' },
  { id: 'cancer', name: '게자리' },
  { id: 'leo', name: '사자자리' },
  { id: 'virgo', name: '처녀자리' },
  { id: 'libra', name: '천칭자리' },
  { id: 'scorpio', name: '전갈자리' },
  { id: 'sagittarius', name: '사수자리' },
  { id: 'capricorn', name: '염소자리' },
  { id: 'aquarius', name: '물병자리' },
  { id: 'pisces', name: '물고기자리' },
]

export type ItemKind =
  | 'hairtie' | 'button' | 'receipt' | 'shard' | 'key' | 'marble' | 'ticket' | 'feather'

/** 고양이가 우주를 떠돌며 주운 물건 */
export interface Item {
  id: string
  name: string
  kind: ItemKind
  color: string
}

export const ITEMS: Item[] = [
  { id: 'red-hairtie', name: '빨간 머리끈', kind: 'hairtie', color: '#d8453b' },
  { id: 'yellow-hairtie', name: '노란 머리끈', kind: 'hairtie', color: '#e8b730' },
  { id: 'green-button', name: '초록 단추', kind: 'button', color: '#4f8a5b' },
  { id: 'shell-button', name: '자개 단추', kind: 'button', color: '#e9e1d4' },
  { id: 'receipt', name: '구겨진 영수증', kind: 'receipt', color: '#f4f1ea' },
  { id: 'star-crumb', name: '별 부스러기', kind: 'shard', color: '#ffd66b' },
  { id: 'rusty-key', name: '녹슨 열쇠', kind: 'key', color: '#b0703c' },
  { id: 'silver-key', name: '은색 열쇠', kind: 'key', color: '#a9b0ba' },
  { id: 'blue-marble', name: '파란 구슬', kind: 'marble', color: '#3e6fd8' },
  { id: 'glass-marble', name: '투명한 구슬', kind: 'marble', color: '#bfe3e6' },
  { id: 'half-ticket', name: '반쪽 난 입장권', kind: 'ticket', color: '#f0a58f' },
  { id: 'white-feather', name: '하얀 깃털', kind: 'feather', color: '#f7f7f4' },
]

/**
 * 공문서 본문: 진지하고 진부한 자기계발서풍 문장 (본론).
 * 하루에 12별자리가 서로 다른 문장을 받으므로 12개 이상이어야 한다.
 */
export const QUOTES: string[] = [
  '성공하는 사람은 하루를 새벽 5시에 시작한다.',
  '작은 습관이 큰 차이를 만든다.',
  '오늘 할 일을 내일로 미루지 마라.',
  '위기는 곧 기회다.',
  '생각을 바꾸면 인생이 바뀐다.',
  '꾸준함은 재능을 이긴다.',
  '책상 정리가 곧 마음 정리다.',
  '완벽보다 완료가 낫다.',
  '물 한 잔으로 하루를 시작하라.',
  '거절할 줄 아는 사람이 시간을 지킨다.',
  '기록하는 사람이 기억된다.',
  '먼저 인사하는 사람이 관계를 이끈다.',
  '하루 10분 독서가 인생을 바꾼다.',
  '실패는 성공의 어머니다.',
  '건강을 잃으면 모든 것을 잃는다.',
  '가장 늦었다고 생각할 때가 가장 빠르다.',
  '목표는 종이에 적어야 이루어진다.',
  '감사하는 마음이 행운을 부른다.',
  '정리된 신발장이 하루를 바꾼다.',
  '말보다 행동이 먼저다.',
]

export interface DailyFortune {
  dateKey: string
  dateLabel: string
  docNo: string
  /** 내 별자리에게 내려온 지침. 같은 날 별자리마다 다르다 */
  quote: string
  ranking: Sign[]
  /** 오늘 순위에서 내 별자리의 등수 (1~12) */
  myRank: number
  lucky: { item: Item; foundNear: Sign }
  /** 보따리에서 떠오르는 물건들 (행운 아이템 포함) */
  floating: Item[]
}

export function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getDailyFortune(date: Date, userSign: SignId): DailyFortune {
  const dateKey = toDateKey(date)
  const [y, m, d] = dateKey.split('-')

  // 날짜 단위로 모두에게 같은 값: 순위, 별자리별 지침 배정
  const dayRng = mulberry32(hash(dateKey))
  const ranking = shuffle(SIGNS, dayRng)
  const myRank = ranking.findIndex((s) => s.id === userSign) + 1
  // 문장을 섞은 뒤 별자리 순서대로 나눠 주므로, 같은 날 두 별자리가 같은 지침을 받지 않는다
  const dealt = shuffle(QUOTES, dayRng)
  const quote = dealt[SIGNS.findIndex((s) => s.id === userSign)]

  // 사용자 단위: 행운 아이템, 떠오르는 잡동사니
  const userRng = mulberry32(hash(`${dateKey}:${userSign}`))
  const pool = shuffle(ITEMS, userRng)
  const luckyItem = pool[0]
  const foundNear = SIGNS[Math.floor(userRng() * SIGNS.length)]
  const floating = shuffle(pool.slice(0, 6), userRng)

  return {
    dateKey,
    dateLabel: `${y}. ${Number(m)}. ${Number(d)}.`,
    docNo: `천구-${m}${d}`,
    quote,
    ranking,
    myRank,
    lucky: { item: luckyItem, foundNear },
    floating,
  }
}

export function luckyLabel(f: DailyFortune): string {
  return `${f.lucky.foundNear.name} 근처에서 주운 ${f.lucky.item.name}`
}

// --- seeded random -------------------------------------------------------

function hash(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = arr.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
