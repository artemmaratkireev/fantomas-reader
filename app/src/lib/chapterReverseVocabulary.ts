import type { PartVocabulary } from './partVocabulary'
import type { ReverseWord } from './contentRegistry'

// Exact exam words from the indicated parts, not glossary-only vocabulary.
export const chapter17ReverseWords = [
  { original: 'châssis', translation: 'кассеты', partNumber: 16 },
  { original: 'travail', translation: 'работа', partNumber: 16 },
  { original: 'verte', translation: 'зелёная', partNumber: 19 },
  { original: 'foule', translation: 'толпа', partNumber: 19 },
  { original: 'pellicule', translation: 'плёнка', partNumber: 20 },
  { original: 'plancher', translation: 'пол', partNumber: 20 },
  { original: 'sensationnelles', translation: 'сенсационные', partNumber: 17 },
  { original: 'juridiquement', translation: 'юридически', partNumber: 17 },
  { original: 'fuite', translation: 'бегство', partNumber: 21 },
  { original: 'préfecture', translation: 'префектура', partNumber: 21 },
  { original: 'voilée', translation: 'засвеченная', partNumber: 15 },
  { original: 'collègue', translation: 'коллега', partNumber: 15 },
  { original: 'boutique', translation: 'магазин', partNumber: 14 },
  { original: 'gagner', translation: 'добраться', partNumber: 14 },
  { original: 'furtivement', translation: 'украдкой', partNumber: 18 },
  { original: 'réponse', translation: 'ответ', partNumber: 18 },
  { original: 'destruction', translation: 'уничтожение', partNumber: 23 },
  { original: 'document', translation: 'документ', partNumber: 23 },
  { original: 'mission', translation: 'задание', partNumber: 22 },
  { original: 'cabine', translation: 'кабина', partNumber: 22 },
] as const

export function chapterReverseVocabulary(target: PartVocabulary, parts: readonly PartVocabulary[]): readonly ReverseWord[] {
  if (target.bookId !== 'le-pendu-de-londres' || target.chapterId !== 'le-pendu-de-londres-ch017') return []
  const chapter = parts.filter((part) => part.bookId === target.bookId && part.chapterId === target.chapterId)
  if (chapter17ReverseWords.length !== 20 || new Set(chapter17ReverseWords.map((word) => word.original)).size !== 20 || new Set(chapter17ReverseWords.map((word) => word.translation)).size !== 20) throw new Error('Chapter reverse exam requires 20 distinct words and prompts')
  for (const word of chapter17ReverseWords) {
    if (!/^\p{L}+$/u.test(word.original)) throw new Error('Chapter reverse answers must be single words')
    if (!chapter.some((part) => part.partNumber === word.partNumber && part.words.some((entry) => entry.original === word.original))) return []
  }
  return chapter17ReverseWords.map(({ original, translation }) => ({ original, translation }))
}
