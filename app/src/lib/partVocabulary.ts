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
  {
    bookId: 'le-pendu-de-londres',
    bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch015',
    chapterNumber: 15,
    partNumber: 17,
    words: [
      { original: 'réquisitoire', pronunciation: 'рэкизитуа́р', translation: 'обвинительная речь' },
      { original: 'déclaration', pronunciation: 'дэкларасьо́̃', translation: 'заявление' },
      { original: 'prisonnier', pronunciation: 'призонье́', translation: 'заключённый, узник' },
      { original: 'témoins', pronunciation: 'тэмуэ́̃', translation: 'свидетели' },
      { original: 'inculpé', pronunciation: 'э̃кюльпэ́', translation: 'обвиняемый' },
      { original: 'déposer', pronunciation: 'дэпозэ́', translation: 'давать свидетельские показания' },
      { original: 'sincérité', pronunciation: 'сэ̃сэритэ́', translation: 'искренность' },
      { original: 'innocent', pronunciation: 'иноса́̃', translation: 'невиновный' },
      { original: 'fuite', pronunciation: 'фюи́т', translation: 'бегство; в обороте en fuite — в бегах' },
      { original: 'condamner', pronunciation: 'ко̃данэ́', translation: 'осудить, вынести обвинительный приговор' },
    ],
  },
  {
    bookId: 'le-pendu-de-londres',
    bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch015',
    chapterNumber: 15,
    partNumber: 18,
    words: [
      { original: 'glacial', pronunciation: 'глясья́ль', translation: 'ледяной, холодный; здесь — о спокойствии' },
      { original: 'silence', pronunciation: 'силя́̃с', translation: 'молчание, тишина' },
      { original: 'jurés', pronunciation: 'жюрэ́', translation: 'присяжные заседатели' },
      { original: 'justice', pronunciation: 'жюсти́с', translation: 'правосудие' },
      { original: 'tribunal', pronunciation: 'трибюна́ль', translation: 'суд' },
      { original: 'défense', pronunciation: 'дэфа́̃с', translation: 'защита; защитительная речь' },
      { original: 'débats', pronunciation: 'дэба́', translation: 'судебные прения' },
      { original: 'impartial', pronunciation: 'э̃парсья́ль', translation: 'беспристрастный' },
      { original: 'preuves', pronunciation: 'прё́в', translation: 'доказательства' },
      { original: 'présomptions', pronunciation: 'прэзо̃псьо́̃', translation: 'улики, косвенные основания для подозрения' },
    ],
  },
]
