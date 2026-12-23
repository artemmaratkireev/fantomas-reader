const speedAssets: Readonly<Record<string, string>> = {
  'le-pendu-de-londres-ch018': 'chapter18',
  'le-pendu-de-londres-ch019': 'chapter19',
  'le-pendu-de-londres-ch020': 'chapter20',
  'le-pendu-de-londres-ch021': 'chapter21',
  'le-pendu-de-londres-ch022': 'chapter22',
  'le-pendu-de-londres-ch023': 'chapter23',
  'le-pendu-de-londres-ch024': 'chapter24',
  'le-pendu-de-londres-ch025': 'chapter25',
  'le-pendu-de-londres-ch026': 'chapter26',
  'le-pendu-de-londres-ch027': 'chapter27',
  'le-pendu-de-londres-ch028': 'chapter28',
  'le-pendu-de-londres-ch029': 'chapter29',
  'le-pendu-de-londres-ch030': 'chapter30',
  'la-fille-de-fantomas-ch001': 'fille-chapter1',
  'la-fille-de-fantomas-ch002': 'fille-chapter2',
  'la-fille-de-fantomas-ch003': 'fille-chapter3',
  'la-fille-de-fantomas-ch004': 'fille-chapter4',
  'la-fille-de-fantomas-ch005': 'fille-chapter5',
  'la-fille-de-fantomas-ch006': 'fille-chapter6',
  'la-fille-de-fantomas-ch007': 'fille-chapter7',
  'la-fille-de-fantomas-ch008': 'fille-chapter8',
  'la-fille-de-fantomas-ch009': 'fille-chapter9',
  'la-fille-de-fantomas-ch010': 'fille-chapter10',
  'la-fille-de-fantomas-ch011': 'fille-chapter11',
  'la-fille-de-fantomas-ch012': 'fille-chapter12',
  'la-fille-de-fantomas-ch013': 'fille-chapter13',
  'la-fille-de-fantomas-ch014': 'fille-chapter14',
  'la-fille-de-fantomas-ch015': 'fille-chapter15',
  'la-fille-de-fantomas-ch016': 'fille-chapter16',
  'la-fille-de-fantomas-ch017': 'fille-chapter17',
  'la-fille-de-fantomas-ch018': 'fille-chapter18',
  'la-fille-de-fantomas-ch019': 'fille-chapter19',
  'la-fille-de-fantomas-ch020': 'fille-chapter20',
  'la-fille-de-fantomas-ch021': 'fille-chapter21',
  'la-fille-de-fantomas-ch022': 'fille-chapter22',
  'la-fille-de-fantomas-ch023': 'fille-chapter23',
  'la-fille-de-fantomas-ch024': 'fille-chapter24',
}

// Russian translation assets (speed/<asset>.json) for the translation speed-reading mode.
const translationAssets: Readonly<Record<string, string>> = {
  'le-pendu-de-londres-ch027': 'chapter27-ru',
  'le-pendu-de-londres-ch028': 'chapter28-ru',
  'le-pendu-de-londres-ch029': 'chapter29-ru',
  'le-pendu-de-londres-ch030': 'chapter30-ru',
  'la-fille-de-fantomas-ch001': 'fille-chapter1-ru',
  'la-fille-de-fantomas-ch002': 'fille-chapter2-ru',
  'la-fille-de-fantomas-ch003': 'fille-chapter3-ru',
  'la-fille-de-fantomas-ch004': 'fille-chapter4-ru',
  'la-fille-de-fantomas-ch005': 'fille-chapter5-ru',
  'la-fille-de-fantomas-ch006': 'fille-chapter6-ru',
  'la-fille-de-fantomas-ch007': 'fille-chapter7-ru',
  'la-fille-de-fantomas-ch008': 'fille-chapter8-ru',
  'la-fille-de-fantomas-ch009': 'fille-chapter9-ru',
  'la-fille-de-fantomas-ch010': 'fille-chapter10-ru',
  'la-fille-de-fantomas-ch011': 'fille-chapter11-ru',
  'la-fille-de-fantomas-ch012': 'fille-chapter12-ru',
  'la-fille-de-fantomas-ch013': 'fille-chapter13-ru',
  'la-fille-de-fantomas-ch014': 'fille-chapter14-ru',
  'la-fille-de-fantomas-ch015': 'fille-chapter15-ru',
  'la-fille-de-fantomas-ch016': 'fille-chapter16-ru',
  'la-fille-de-fantomas-ch017': 'fille-chapter17-ru',
  'la-fille-de-fantomas-ch018': 'fille-chapter18-ru',
  'la-fille-de-fantomas-ch019': 'fille-chapter19-ru',
  'la-fille-de-fantomas-ch020': 'fille-chapter20-ru',
  'la-fille-de-fantomas-ch021': 'fille-chapter21-ru',
  'la-fille-de-fantomas-ch022': 'fille-chapter22-ru',
  'la-fille-de-fantomas-ch023': 'fille-chapter23-ru',
  'la-fille-de-fantomas-ch024': 'fille-chapter24-ru',
}

export const speedBookId = 'le-pendu-de-londres'
const speedBookIds: readonly string[] = [speedBookId, 'la-fille-de-fantomas']

function belongsToSpeedBook(bookId: string | undefined, chapterId: string): bookId is string {
  return bookId !== undefined && speedBookIds.includes(bookId) && chapterId.startsWith(`${bookId}-`)
}

// Speed reading depends only on these maps and the chapter's French source file,
// not on whether Navigator parts are published.
export function speedAssetFor(bookId: string | undefined, chapterId: string): string | undefined {
  return belongsToSpeedBook(bookId, chapterId) ? speedAssets[chapterId] : undefined
}

export function speedTranslationAssetFor(bookId: string | undefined, chapterId: string): string | undefined {
  return belongsToSpeedBook(bookId, chapterId) ? translationAssets[chapterId] : undefined
}

// Chapter lists of the primary speed-reading book (speedBookId).
export const speedChapterIds: readonly string[] = Object.keys(speedAssets).filter((id) => id.startsWith(`${speedBookId}-`))
export const speedTranslationChapterIds: readonly string[] = Object.keys(translationAssets).filter((id) => id.startsWith(`${speedBookId}-`))
