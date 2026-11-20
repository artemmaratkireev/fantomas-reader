import release from 'virtual:content-release'
import type { PartVocabulary } from './partVocabulary'
import { buildVocabulary } from './contentRegistry'

export const publishedChapterIds: ReadonlySet<string> = new Set(release.chapters.map((chapter) => chapter.chapterId))

export function isChapterComplete(bookId: string, chapterId: string): boolean {
  return release.chapters.some((chapter) => chapter.bookId === bookId && chapter.chapterId === chapterId && chapter.complete === true)
}

export function mergeReleasedVocabulary(legacy: readonly PartVocabulary[]): readonly PartVocabulary[] {
  return buildVocabulary(legacy, release.chapters, release.vocabulary)
}

export { reverseVocabulary } from './contentRegistry'
