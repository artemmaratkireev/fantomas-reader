import { chapter16Words } from './chapter16Vocabulary'
import { mergeReleasedVocabulary } from './releasedContent'

export interface VocabularyWord {
  original: string
  pronunciation: string
  translation: string
  reverseAnswer?: string
  reversePrompt?: string
}
export type TenWords = readonly [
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
// Compatibility data for existing material.
// Add new parts as content packages, not as manual entries here.
const legacyVocabulary: readonly PartVocabulary[] = [
  {
    bookId: 'le-pendu-de-londres', bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch015', chapterNumber: 15, partNumber: 16,
    words: [
      { original: 'inhumation', pronunciation: 'инюмасьо́̃', translation: 'погребение, захоронение' },
      { original: 'vestiges', pronunciation: 'вэсти́ж', translation: 'останки' },
      { original: 'audience', pronunciation: 'одья́̃с', translation: 'судебного заседания' },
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
    bookId: 'le-pendu-de-londres', bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch015', chapterNumber: 15, partNumber: 17,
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
    bookId: 'le-pendu-de-londres', bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch015', chapterNumber: 15, partNumber: 18,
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
  {
    bookId: 'le-pendu-de-londres', bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch015', chapterNumber: 15, partNumber: 19,
    words: [
      { original: 'arpenter', pronunciation: 'арпа̃тэ́', translation: 'мерить шагами, расхаживать взад и вперёд' },
      { original: 'confrère', pronunciation: 'ко̃фрэ́р', translation: 'коллега по профессии' },
      { original: 'imagination', pronunciation: 'имажинасьо́̃', translation: 'воображение' },
      { original: 'solennité', pronunciation: 'солянитэ́', translation: 'торжественность' },
      { original: 'partiaux', pronunciation: 'парсьо́', translation: 'пристрастные, предвзятые' },
      { original: 'procureur', pronunciation: 'прокюрё́р', translation: 'прокурор' },
      { original: 'requérir', pronunciation: 'рёкэри́р', translation: 'требовать обвинительного приговора' },
      { original: 'condamnation', pronunciation: 'ко̃данасьо́̃', translation: 'осуждение, обвинительный приговор' },
      { original: 'défaite', pronunciation: 'дэфэ́т', translation: 'поражение' },
      { original: 'amour-propre', pronunciation: 'амур-про́пр', translation: 'самолюбие' },
    ],
  },
  {
    bookId: 'le-pendu-de-londres', bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch015', chapterNumber: 15, partNumber: 20,
    words: [
      { original: 'vérité', pronunciation: 'вэритэ́', translation: 'истина, правда' },
      { original: 'sonnerie', pronunciation: 'сонри́', translation: 'звонок, звуковой сигнал' },
      { original: 'délibéré', pronunciation: 'дэлибэрэ́', translation: 'совещались (о присяжных)' },
      { original: 'verdict', pronunciation: 'вэрди́кт', translation: 'вердикт, решение присяжных' },
      { original: 'unanime', pronunciation: 'юнани́м', translation: 'единогласный' },
      { original: 'couloirs', pronunciation: 'кулуа́р', translation: 'коридоры' },
      { original: 'cellule', pronunciation: 'сэлю́ль', translation: 'тюремная камера' },
      { original: 'garde', pronunciation: 'га́рд', translation: 'охрана, стража' },
      { original: 'absence', pronunciation: 'апса́̃с', translation: 'отсутствие' },
      { original: 'authenticité', pronunciation: 'ота̃тиситэ́', translation: 'подлинность' },
    ],
  },
  {
    bookId: 'le-pendu-de-londres', bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch015', chapterNumber: 15, partNumber: 21,
    words: [
      { original: 'tressaillir', pronunciation: 'трэсайи́р', translation: 'вздрогнуть' },
      { original: 'soupir', pronunciation: 'супи́р', translation: 'вздох' },
      { original: 'soulagement', pronunciation: 'сулажма́̃', translation: 'облегчение' },
      { original: 'sauverons', pronunciation: 'совро́̃', translation: 'спасём' },
      { original: 'serment', pronunciation: 'сэрма́̃', translation: 'присяга, клятва' },
      { original: 'culpabilité', pronunciation: 'кюльпабилитэ́', translation: 'виновность' },
      { original: 'impassible', pronunciation: 'э̃паси́бль', translation: 'невозмутимый, бесстрастный' },
      { original: 'sentence', pronunciation: 'са̃та́̃с', translation: 'судебный приговор' },
      { original: 'peine', pronunciation: 'пэ́н', translation: 'наказание; peine suprême — смертная казнь' },
      { original: 'pendu', pronunciation: 'па̃дю́', translation: 'повешенный' },
    ],
  },
  ...chapter16Words.map((words, index) => ({
    bookId: 'le-pendu-de-londres', bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch016', chapterNumber: 16,
    partNumber: index + 1, words,
  })),
  {
    bookId: 'le-pendu-de-londres', bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch017', chapterNumber: 17, partNumber: 1,
    words: [
      { original: 'être en bénéfices', pronunciation: 'этр а̃ бэнэфи́с', translation: 'быть в прибыли' },
      { original: 'une profession lucrative', pronunciation: 'юн профэсьо̃ люкрати́в', translation: 'доходная профессия' },
      { original: 'la comptabilité', pronunciation: 'ля ко̃табилитэ́', translation: 'бухгалтерия, бухгалтерский учёт' },
      { original: 'les recettes', pronunciation: 'ле рёсэ́т', translation: 'доходы, поступления' },
      { original: 'les dépenses', pronunciation: 'ле дэпа́̃с', translation: 'расходы' },
      { original: 'ont surpassé', pronunciation: 'о̃ сюрпасэ́', translation: 'превысили' },
      { original: 'ce précieux renseignement', pronunciation: 'сё прэсьё ра̃сэньма́̃', translation: 'эти ценные сведения' },
      { original: 'accusent à mon égard des résultats favorables', pronunciation: 'акюз а мо̃ нэгар дэ рэзюльта фавора́бль', translation: 'показывают благоприятные для меня результаты' },
      { original: 'faire des écritures', pronunciation: 'фэр дэ зэкритю́р', translation: 'вести бухгалтерские записи' },
      { original: 'vous livrer à des investigations policières', pronunciation: 'ву ливрэ а дэ зэ̃вэстигасьо̃ полисье́р', translation: 'заниматься полицейскими расследованиями' },
    ],
  },
  {
    bookId: 'le-pendu-de-londres', bookTitle: 'Le Pendu de Londres',
    chapterId: 'le-pendu-de-londres-ch017', chapterNumber: 17, partNumber: 2,
    words: [
      { original: 'apparence', pronunciation: 'апара́̃с', translation: 'внешность, внешний вид' },
      { original: 'gratis', pronunciation: 'грати́с', translation: 'бесплатно' },
      { original: 'employés', pronunciation: 'а̃плуайе́', translation: 'служащие, сотрудники' },
      { original: 'louche', pronunciation: 'лу́ш', translation: 'подозрительный' },
      { original: 'boniments', pronunciation: 'бонима́̃', translation: 'басни, обманная болтовня' },
      { original: 'enquête', pronunciation: 'а̃кэ́т', translation: 'расследование' },
      { original: 'deviné', pronunciation: 'дёвинэ́', translation: 'догадались' },
      { original: 'découvrir', pronunciation: 'дэкуври́р', translation: 'выяснить, обнаружить' },
      { original: 'atelier', pronunciation: 'атёлье́', translation: 'ателье, мастерская' },
      { original: 'maîtresse', pronunciation: 'мэтрэ́с', translation: 'любовница' },
    ],
  },
]

export const partVocabulary: readonly PartVocabulary[] = mergeReleasedVocabulary(legacyVocabulary)
