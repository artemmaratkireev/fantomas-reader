import type { PartVocabulary } from './partVocabulary'
import type { ReverseWord } from './contentRegistry'

type ChapterReverseWord = { readonly original: string; readonly translation: string; readonly partNumber: number }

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

// Two exact exam words from each of parts 6-15 of chapter 18.
export const chapter18ReverseWords = [
  { original: 'démasquer', translation: 'разоблачить', partNumber: 6 },
  { original: 'tribunaux', translation: 'суды', partNumber: 6 },
  { original: 'énigmatique', translation: 'загадочный', partNumber: 7 },
  { original: 'gifle', translation: 'пощёчина', partNumber: 7 },
  { original: 'minuit', translation: 'полночь', partNumber: 8 },
  { original: 'escalier', translation: 'лестница', partNumber: 8 },
  { original: 'repaire', translation: 'логово', partNumber: 9 },
  { original: 'tapage', translation: 'дебош', partNumber: 9 },
  { original: 'étouffer', translation: 'задохнуться', partNumber: 10 },
  { original: 'morose', translation: 'угрюмый', partNumber: 10 },
  { original: 'taloche', translation: 'затрещина', partNumber: 11 },
  { original: 'titubant', translation: 'пошатывающийся', partNumber: 11 },
  { original: 'fantôme', translation: 'призрак', partNumber: 12 },
  { original: 'nuque', translation: 'затылок', partNumber: 12 },
  { original: 'gazouillis', translation: 'лепет', partNumber: 13 },
  { original: 'lampe', translation: 'лампа', partNumber: 13 },
  { original: 'voisinage', translation: 'соседи', partNumber: 14 },
  { original: 'colossal', translation: 'громадный', partNumber: 14 },
  { original: 'toits', translation: 'крыши', partNumber: 15 },
  { original: 'poing', translation: 'кулак', partNumber: 15 },
] as const

// One exact exam word from each of parts 1-20 of chapter 19.
export const chapter19ReverseWords = [
  { original: 'saugrenue', translation: 'нелепая', partNumber: 1 },
  { original: 'rumeur', translation: 'гул', partNumber: 2 },
  { original: 'rougeur', translation: 'краснота', partNumber: 3 },
  { original: 'brassard', translation: 'повязка', partNumber: 4 },
  { original: 'maison', translation: 'дом', partNumber: 5 },
  { original: 'cheminées', translation: 'трубы', partNumber: 6 },
  { original: 'recul', translation: 'отступление', partNumber: 7 },
  { original: 'netteté', translation: 'чёткость', partNumber: 8 },
  { original: 'glabre', translation: 'безбородый', partNumber: 9 },
  { original: 'énorme', translation: 'огромный', partNumber: 10 },
  { original: 'coffret', translation: 'шкатулка', partNumber: 11 },
  { original: 'regret', translation: 'сожаление', partNumber: 12 },
  { original: 'condescendance', translation: 'снисходительность', partNumber: 13 },
  { original: 'devisaient', translation: 'беседовали', partNumber: 14 },
  { original: 'subordonné', translation: 'подчинённый', partNumber: 15 },
  { original: 'cligna', translation: 'моргнул', partNumber: 16 },
  { original: 'aviser', translation: 'известить', partNumber: 17 },
  { original: 'désormais', translation: 'отныне', partNumber: 18 },
  { original: 'métier', translation: 'ремесло', partNumber: 19 },
  { original: 'illégalité', translation: 'беззаконие', partNumber: 20 },
] as const

// Exact exam words from parts 4-16 of chapter 20 (single-letter-only answers, 20 distinct prompts).
export const chapter20ReverseWords = [
  { original: 'eussent', translation: 'имели бы', partNumber: 4 },
  { original: 'résolu', translation: 'решили', partNumber: 5 },
  { original: 'devoir', translation: 'долг', partNumber: 7 },
  { original: 'dévoués', translation: 'преданные', partNumber: 9 },
  { original: 'certains', translation: 'уверены', partNumber: 10 },
  { original: 'pendaison', translation: 'повешение', partNumber: 11 },
  { original: 'prescriptions', translation: 'предписания', partNumber: 11 },
  { original: 'policiers', translation: 'полицейские', partNumber: 12 },
  { original: 'longueur', translation: 'длина', partNumber: 12 },
  { original: 'strangulation', translation: 'удушение', partNumber: 13 },
  { original: 'supercherie', translation: 'подлог', partNumber: 13 },
  { original: 'complicité', translation: 'соучастие', partNumber: 13 },
  { original: 'geôlier', translation: 'тюремщик', partNumber: 14 },
  { original: 'miséricorde', translation: 'милосердие', partNumber: 14 },
  { original: 'curieux', translation: 'любопытные', partNumber: 15 },
  { original: 'effarant', translation: 'ошеломляющий', partNumber: 15 },
  { original: 'judas', translation: 'глазок', partNumber: 16 },
  { original: 'machinalement', translation: 'машинально', partNumber: 16 },
  { original: 'endurci', translation: 'ожесточил', partNumber: 16 },
  { original: 'caoutchouc', translation: 'каучук', partNumber: 13 },
] as const

// Exact exam words from parts 1-2 and 6-19 of chapter 21 (20 distinct prompts).
export const chapter21ReverseWords = [
  { original: 'vitrail', translation: 'витраж', partNumber: 1 },
  { original: 'sursaut', translation: 'вздрагивание', partNumber: 1 },
  { original: 'hamac', translation: 'гамак', partNumber: 2 },
  { original: 'casque', translation: 'шлем', partNumber: 2 },
  { original: 'haricots', translation: 'фасоль', partNumber: 6 },
  { original: 'suprême', translation: 'последний', partNumber: 7 },
  { original: 'gamin', translation: 'мальчишка', partNumber: 8 },
  { original: 'végète', translation: 'прозябаю', partNumber: 9 },
  { original: 'meurtre', translation: 'убийство', partNumber: 10 },
  { original: 'poitrine', translation: 'грудь', partNumber: 11 },
  { original: 'conscience', translation: 'совесть', partNumber: 12 },
  { original: 'signature', translation: 'подпись', partNumber: 13 },
  { original: 'otage', translation: 'заложник', partNumber: 14 },
  { original: 'enchevêtrement', translation: 'путаница', partNumber: 14 },
  { original: 'mensonge', translation: 'ложь', partNumber: 15 },
  { original: 'espoir', translation: 'надежда', partNumber: 16 },
  { original: 'sueur', translation: 'пот', partNumber: 17 },
  { original: 'énergie', translation: 'энергия', partNumber: 17 },
  { original: 'tortures', translation: 'муки', partNumber: 18 },
  { original: 'serrure', translation: 'замок', partNumber: 19 },
] as const

// Exact exam words from parts 16-18 of chapter 22 (20 distinct prompts).
export const chapter22ReverseWords = [
  { original: 'provoqué', translation: 'организовала', partNumber: 16 },
  { original: 'réunion', translation: 'собрание', partNumber: 16 },
  { original: 'indiscutable', translation: 'бесспорная', partNumber: 16 },
  { original: 'fermière', translation: 'фермерская', partNumber: 16 },
  { original: 'plombées', translation: 'опломбированные', partNumber: 16 },
  { original: 'incompréhensible', translation: 'непостижимо', partNumber: 16 },
  { original: 'malsain', translation: 'вредный', partNumber: 16 },
  { original: 'malaise', translation: 'недомогание', partNumber: 17 },
  { original: 'mystérieux', translation: 'таинственный', partNumber: 17 },
  { original: 'criminel', translation: 'преступник', partNumber: 17 },
  { original: 'enquêter', translation: 'расследовать', partNumber: 17 },
  { original: 'imbéciles', translation: 'болваны', partNumber: 17 },
  { original: 'amaigri', translation: 'осунувшийся', partNumber: 17 },
  { original: 'prisonnier', translation: 'узник', partNumber: 17 },
  { original: 'bouleversait', translation: 'потрясал', partNumber: 18 },
  { original: 'miséricorde', translation: 'пощада', partNumber: 18 },
  { original: 'interloquée', translation: 'ошеломлённая', partNumber: 18 },
  { original: 'surveillance', translation: 'надзор', partNumber: 18 },
  { original: 'assassins', translation: 'убийцы', partNumber: 18 },
  { original: 'policeman', translation: 'полисмен', partNumber: 18 },
] as const

// Exact exam words from parts 8-12 of chapter 23 (four per part, 20 distinct prompts).
export const chapter23ReverseWords = [
  { original: 'générosité', translation: 'великодушие', partNumber: 8 },
  { original: 'forfaits', translation: 'злодеяния', partNumber: 8 },
  { original: 'expiation', translation: 'искупление', partNumber: 8 },
  { original: 'angoisse', translation: 'тревога', partNumber: 8 },
  { original: 'agonise', translation: 'умирает', partNumber: 9 },
  { original: 'hagards', translation: 'дикие', partNumber: 9 },
  { original: 'affolés', translation: 'обезумевшие', partNumber: 9 },
  { original: 'contraindre', translation: 'принудить', partNumber: 9 },
  { original: 'sauvegarder', translation: 'уберечь', partNumber: 10 },
  { original: 'habile', translation: 'ловкий', partNumber: 10 },
  { original: 'ruses', translation: 'уловки', partNumber: 10 },
  { original: 'précieuse', translation: 'ценная', partNumber: 10 },
  { original: 'malheurs', translation: 'несчастья', partNumber: 11 },
  { original: 'accabler', translation: 'добивать', partNumber: 11 },
  { original: 'triomphait', translation: 'торжествовал', partNumber: 11 },
  { original: 'sourcils', translation: 'брови', partNumber: 11 },
  { original: 'mutisme', translation: 'молчание', partNumber: 12 },
  { original: 'dédaigneux', translation: 'презрительный', partNumber: 12 },
  { original: 'deuil', translation: 'траур', partNumber: 12 },
  { original: 'tressaillit', translation: 'вздрогнул', partNumber: 12 },
] as const

// Exact exam words from parts 9-12 of chapter 24 (five per part, 20 distinct prompts).
export const chapter24ReverseWords = [
  { original: 'allures', translation: 'повадки', partNumber: 9 },
  { original: 'haie', translation: 'цепь', partNumber: 9 },
  { original: 'dévisageait', translation: 'разглядывал', partNumber: 9 },
  { original: 'intervention', translation: 'вмешательство', partNumber: 9 },
  { original: 'perpétuellement', translation: 'постоянно', partNumber: 9 },
  { original: 'colloque', translation: 'беседа', partNumber: 10 },
  { original: 'références', translation: 'рекомендации', partNumber: 10 },
  { original: 'appréhender', translation: 'задержать', partNumber: 10 },
  { original: 'agilité', translation: 'ловкость', partNumber: 10 },
  { original: 'hercules', translation: 'геркулесы', partNumber: 10 },
  { original: 'anxiété', translation: 'тревога', partNumber: 11 },
  { original: 'tempêtait', translation: 'бушевал', partNumber: 11 },
  { original: 'innocent', translation: 'невиновный', partNumber: 11 },
  { original: 'reprocher', translation: 'упрекать', partNumber: 11 },
  { original: 'sévèrement', translation: 'строго', partNumber: 11 },
  { original: 'nervosité', translation: 'нервозность', partNumber: 12 },
  { original: 'méditait', translation: 'обдумывал', partNumber: 12 },
  { original: 'plaisant', translation: 'шутник', partNumber: 12 },
  { original: 'relâcher', translation: 'отпустить', partNumber: 12 },
  { original: 'exhiba', translation: 'предъявил', partNumber: 12 },
] as const

// Exact exam words from parts 11-15 of chapter 25 (four per part, 20 distinct prompts).
export const chapter25ReverseWords = [
  { original: 'vagabondage', translation: 'бродяжничество', partNumber: 11 },
  { original: 'costaud', translation: 'здоровяк', partNumber: 11 },
  { original: 'bêtises', translation: 'пустяки', partNumber: 11 },
  { original: 'plongeon', translation: 'прыжок', partNumber: 11 },
  { original: 'boniment', translation: 'враньё', partNumber: 12 },
  { original: 'imprudence', translation: 'неосторожность', partNumber: 12 },
  { original: 'escamotant', translation: 'проглатывая', partNumber: 12 },
  { original: 'empoisonnement', translation: 'отравление', partNumber: 12 },
  { original: 'mystérieux', translation: 'таинственный', partNumber: 13 },
  { original: 'restituer', translation: 'вернуть', partNumber: 13 },
  { original: 'remplaçant', translation: 'замена', partNumber: 13 },
  { original: 'lumière', translation: 'свет', partNumber: 13 },
  { original: 'enlever', translation: 'забрать', partNumber: 14 },
  { original: 'épouse', translation: 'супруга', partNumber: 14 },
  { original: 'clef', translation: 'ключ', partNumber: 14 },
  { original: 'contraire', translation: 'противоположное', partNumber: 14 },
  { original: 'renseignement', translation: 'сведение', partNumber: 15 },
  { original: 'impassible', translation: 'невозмутимый', partNumber: 15 },
  { original: 'paupières', translation: 'веки', partNumber: 15 },
  { original: 'accablant', translation: 'сокрушительный', partNumber: 15 },
] as const

// Exact exam words from parts 26-30 of chapter 26 (four per part, 20 distinct prompts).
export const chapter26ReverseWords = [
  { original: 'miraculeux', translation: 'чудесный', partNumber: 26 },
  { original: 'précisément', translation: 'как раз', partNumber: 26 },
  { original: 'contestant', translation: 'оспаривая', partNumber: 26 },
  { original: 'songea', translation: 'подумал', partNumber: 26 },
  { original: 'anxieuse', translation: 'жаждущая', partNumber: 27 },
  { original: 'conscience', translation: 'совесть', partNumber: 27 },
  { original: 'maintenez', translation: 'держите', partNumber: 27 },
  { original: 'pendre', translation: 'повесить', partNumber: 27 },
  { original: 'déchéance', translation: 'падение', partNumber: 28 },
  { original: 'iniquité', translation: 'несправедливость', partNumber: 28 },
  { original: 'tressaillit', translation: 'вздрогнул', partNumber: 28 },
  { original: 'résilier', translation: 'расторгнуть', partNumber: 28 },
  { original: 'conformément', translation: 'согласно', partNumber: 29 },
  { original: 'objurgations', translation: 'увещевания', partNumber: 29 },
  { original: 'opposa', translation: 'противопоставил', partNumber: 29 },
  { original: 'dénégations', translation: 'отрицания', partNumber: 29 },
  { original: 'démission', translation: 'отставка', partNumber: 30 },
  { original: 'majestueux', translation: 'величественный', partNumber: 30 },
  { original: 'cocher', translation: 'кучер', partNumber: 30 },
  { original: 'chuchota', translation: 'прошептал', partNumber: 30 },
] as const

const chapterReverseWords = new Map<string, readonly ChapterReverseWord[]>([
  ['le-pendu-de-londres-ch017', chapter17ReverseWords],
  ['le-pendu-de-londres-ch018', chapter18ReverseWords],
  ['le-pendu-de-londres-ch019', chapter19ReverseWords],
  ['le-pendu-de-londres-ch020', chapter20ReverseWords],
  ['le-pendu-de-londres-ch021', chapter21ReverseWords],
  ['le-pendu-de-londres-ch022', chapter22ReverseWords],
  ['le-pendu-de-londres-ch023', chapter23ReverseWords],
  ['le-pendu-de-londres-ch024', chapter24ReverseWords],
  ['le-pendu-de-londres-ch025', chapter25ReverseWords],
  ['le-pendu-de-londres-ch026', chapter26ReverseWords],
])

export function chapterReverseVocabulary(target: PartVocabulary, parts: readonly PartVocabulary[]): readonly ReverseWord[] {
  if (target.bookId !== 'le-pendu-de-londres') return []
  const words = chapterReverseWords.get(target.chapterId)
  if (!words) return []
  const chapter = parts.filter((part) => part.bookId === target.bookId && part.chapterId === target.chapterId)
  if (words.length !== 20 || new Set(words.map((word) => word.original)).size !== 20 || new Set(words.map((word) => word.translation)).size !== 20) throw new Error('Chapter reverse exam requires 20 distinct words and prompts')
  for (const word of words) {
    if (!/^\p{L}+$/u.test(word.original)) throw new Error('Chapter reverse answers must be single words')
    if (!chapter.some((part) => part.partNumber === word.partNumber && part.words.some((entry) => entry.original === word.original))) return []
  }
  return words.map(({ original, translation }) => ({ original, translation }))
}
