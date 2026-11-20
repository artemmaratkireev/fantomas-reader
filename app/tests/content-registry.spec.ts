import { expect, test } from '@playwright/test'
import { buildVocabulary, reverseVocabulary } from '../src/lib/contentRegistry'
import type { PartVocabulary, TenWords, VocabularyWord } from '../src/lib/partVocabulary'
import type { ReleasedChapter, ReleasedVocabulary } from 'virtual:content-release'

const chapters: ReleasedChapter[] = [{ bookId: 'fixture-book', chapterId: 'fixture-chapter', chapterNumber: 1, partCount: 2, complete: false }]
const words = Array.from({ length: 10 }, (_, index) => ({ original: `mot${index}`, pronunciation: 'произношени́е', translation: `Meaning ${index}` }))
const legacy: PartVocabulary = { bookId: 'fixture-book', bookTitle: 'Fixture', chapterId: 'fixture-chapter', chapterNumber: 1, partNumber: 1, words: words as unknown as TenWords }
const canonical: ReleasedVocabulary = { ...legacy, partNumber: 2, words: words.map((word, index) => ({ ...word, reverseAnswer: word.original, reversePrompt: `Prompt ${index}` })) }

test('Canonical parts join the registry without manual part-number registration', () => {
  const result = buildVocabulary([legacy], chapters, [canonical])
  expect(result.map((part) => part.partNumber)).toEqual([1, 2])
  expect(result[0]).toBe(legacy)
  expect(reverseVocabulary(result[1]!)[0]).toEqual({ original: 'mot0', translation: 'Prompt 0' })
})

test('Only generated, available part identities can register exams', () => {
  expect(() => buildVocabulary([legacy], [], [])).toThrow('unavailable')
  expect(() => buildVocabulary([legacy], chapters, [{ ...canonical, partNumber: 3 }])).toThrow('unavailable')
  expect(() => buildVocabulary([legacy], chapters, [{ ...canonical, partNumber: 1 }])).toThrow('Duplicate')
  expect(() => buildVocabulary([], [...chapters, chapters[0]!], [])).toThrow('duplicate')
})

test('Malformed canonical word sets fail instead of silently disabling exams', () => {
  expect(() => buildVocabulary([], chapters, [{ ...canonical, words: canonical.words.slice(1) }])).toThrow('explicit reverse')
  expect(() => buildVocabulary([], chapters, [{ ...canonical, words: canonical.words.map((word) => ({ ...word, reverseAnswer: '' })) }])).toThrow('explicit reverse')
  expect(() => buildVocabulary([], chapters, [{ ...canonical, words: canonical.words.map((word) => ({ ...word, translation: '' })) }])).toThrow('ten valid')
  const incomplete = { ...legacy, words: words.map((word, index) => index === 0 ? { ...word, reverseAnswer: word.original } : word) as unknown as TenWords }
  expect(() => reverseVocabulary(incomplete)).toThrow('Incomplete')
})

test('Legacy reverse prompts and unsupported legacy modes retain their behavior', () => {
  const part1 = { ...legacy, bookId: 'le-pendu-de-londres', chapterId: 'le-pendu-de-londres-ch017' }
  expect(reverseVocabulary(part1)[0]).toEqual({ original: 'bénéfices', translation: 'прибыль' })
  expect(reverseVocabulary({ ...part1, partNumber: 2 })[0]).toEqual({ original: 'mot0', translation: 'Meaning 0' })
  expect(reverseVocabulary(legacy)).toEqual([])
})

test('Reverse exams use explicit expected answers instead of display expressions', () => {
  const phraseWords: VocabularyWord[] = words.map((word) => ({ ...word, original: 'la ' + word.original, reverseAnswer: word.original }))
  const part = { ...legacy, words: phraseWords as unknown as TenWords }
  expect(reverseVocabulary(part)[0]).toEqual({ original: 'mot0', translation: 'Meaning 0' })
})
