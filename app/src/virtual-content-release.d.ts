declare module 'virtual:content-release' {
  export interface ReleasedChapter {
    bookId: string
    chapterId: string
    chapterNumber: number
    partCount: number
    complete: boolean
  }
  export interface ReleasedWord {
    original: string
    pronunciation: string
    translation: string
    reverseAnswer: string
    reversePrompt?: string
  }
  export interface ReleasedVocabulary {
    bookId: string
    bookTitle: string
    chapterId: string
    chapterNumber: number
    partNumber: number
    words: readonly ReleasedWord[]
  }
  const release: {
    schemaVersion: 1
    manifestSha256: string
    releaseFingerprint: string
    librarySha256: string
    packages: readonly { path: string; sha256: string }[]
    chapters: readonly ReleasedChapter[]
    vocabulary: readonly ReleasedVocabulary[]
  }
  export default release
}
