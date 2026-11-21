import type { PartVocabulary, TenWords } from './partVocabulary'
import type { ReleasedChapter, ReleasedVocabulary } from 'virtual:content-release'

export type ReverseWord = { original: string; translation: string }
const nonempty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
const chapterKey = (bookId: string, chapterId: string) => JSON.stringify([bookId, chapterId])

export function buildVocabulary(legacy: readonly PartVocabulary[], chapters: readonly ReleasedChapter[], canonical: readonly ReleasedVocabulary[]): readonly PartVocabulary[] {
  const available = new Map<string, number>()
  const chapterIds = new Set<string>()
  for (const chapter of chapters) {
    const key = chapterKey(chapter.bookId, chapter.chapterId)
    if (!nonempty(chapter.bookId) || !nonempty(chapter.chapterId) || !Number.isInteger(chapter.partCount) || chapter.partCount < 1 || available.has(key) || chapterIds.has(chapter.chapterId)) throw new Error('Invalid or duplicate released chapter')
    available.set(key, chapter.partCount)
    chapterIds.add(chapter.chapterId)
  }
  const result: PartVocabulary[] = []
  const identities = new Set<string>()
  const append = (part: PartVocabulary) => {
    const count = available.get(chapterKey(part.bookId, part.chapterId))
    if (count === undefined || !Number.isInteger(part.partNumber) || part.partNumber < 1 || part.partNumber > count) throw new Error('Vocabulary refers to an unavailable part')
    if (!Array.isArray(part.words) || part.words.length !== 10 || !part.words.every((word) => nonempty(word.original) && nonempty(word.pronunciation) && nonempty(word.translation))) throw new Error('A vocabulary set must contain ten valid words')
    const identity = JSON.stringify([part.bookId, part.chapterId, part.partNumber])
    if (identities.has(identity)) throw new Error('Duplicate vocabulary part identity')
    identities.add(identity)
    result.push(part)
  }
  legacy.forEach(append)
  for (const part of canonical) {
    if (!Array.isArray(part.words) || part.words.length !== 10 || !part.words.every((word) => nonempty(word.reverseAnswer) && (word.reversePrompt === undefined || nonempty(word.reversePrompt)))) throw new Error('Canonical vocabulary requires explicit reverse answers')
    append({ ...part, words: [...part.words] as unknown as TenWords })
  }
  return result
}

// Compatibility data for already published legacy material, not a registration
// list for new parts. New package exams use reverseAnswer and reversePrompt.
const legacyPart1Reverse: readonly ReverseWord[] = [
  { original: 'bénéfices', translation: 'прибыль' },
  { original: 'lucrative', translation: 'доходная, прибыльная' },
  { original: 'comptabilité', translation: 'бухгалтерия, бухгалтерский учёт' },
  { original: 'recettes', translation: 'доходы, поступления' },
  { original: 'dépenses', translation: 'расходы' },
  { original: 'surpassé', translation: 'превысили (причастие после ont)' },
  { original: 'renseignement', translation: 'сведение, информация' },
  { original: 'accusent', translation: 'показывают, свидетельствуют о' },
  { original: 'écritures', translation: 'бухгалтерские записи' },
  { original: 'investigations', translation: 'расследования' },
]

export function reverseVocabulary(part: PartVocabulary): readonly ReverseWord[] {
  const explicit = part.words.some((word) => word.reverseAnswer !== undefined || word.reversePrompt !== undefined)
  if (explicit) {
    if (!part.words.every((word) => nonempty(word.reverseAnswer) && (word.reversePrompt === undefined || nonempty(word.reversePrompt)))) throw new Error('Incomplete reverse vocabulary')
    return part.words.map((word) => ({ original: word.reverseAnswer!, translation: word.reversePrompt ?? word.translation }))
  }
  if (part.bookId === 'le-pendu-de-londres' && part.chapterId === 'le-pendu-de-londres-ch017') {
    if (part.partNumber === 1) return legacyPart1Reverse
    if (part.partNumber === 2) return part.words.map((word) => ({ original: word.original, translation: word.translation }))
  }
  return []
}
