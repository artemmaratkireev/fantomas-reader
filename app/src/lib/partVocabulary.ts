export interface VocabularyWord {
  original: string
  pronunciation: string
  translation: string
}

type TenWords = readonly [
  VocabularyWord, VocabularyWord, VocabularyWord, VocabularyWord, VocabularyWord,
  VocabularyWord, VocabularyWord, VocabularyWord, VocabularyWord, VocabularyWord,
]

export interface PartVocabulary {
  bookId: string
  bookTitle: string
  chapterId: string
  chapterNumber: number
  partNumber: number
  words: TenWords
}

// Add one set per book/chapter/part; each set must contain exactly ten words.
// Preserve forms found in the source part and translate them in context.
export const partVocabulary: readonly PartVocabulary[] = [
  {
    bookId: 'le-pendu-de-londres',
    bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch015',
    chapterNumber: 15,
    partNumber: 16,
    words: [
      { original: 'inhumation', pronunciation: 'инюмасьо́̃', translation: 'погребение, захоронение' },
      { original: 'vestiges', pronunciation: 'вэсти́ж', translation: 'останки' },
      { original: 'audience', pronunciation: 'одья́̃с', translation: 'судебное заседание' },
      { original: 'dépêche', pronunciation: 'дэпэ́ш', translation: 'депеша, телеграмма' },
      { original: 'paquebots', pronunciation: 'пакбо́', translation: 'пассажирские пароходы' },
      { original: 'accusation', pronunciation: 'акюзасьо́̃', translation: 'обвинение; сторона обвинения' },
      { original: 'imposteur', pronunciation: 'э̃постё́р', translation: 'самозванец, обманщик' },
      { original: 'jury', pronunciation: 'жюри́', translation: 'коллегия присяжных' },
      { original: 'recherches', pronunciation: 'рёшэ́рш', translation: 'поиски, розыск' },
      { original: 'inculpation', pronunciation: 'э̃кюльпасьо́̃', translation: 'предъявление обвинения' },
    ],
  },
]
