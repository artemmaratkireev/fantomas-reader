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
}

// Russian translation assets (speed/<asset>.json) for the translation speed-reading mode.
const translationAssets: Readonly<Record<string, string>> = {
  'le-pendu-de-londres-ch027': 'chapter27-ru',
  'le-pendu-de-londres-ch028': 'chapter28-ru',
  'le-pendu-de-londres-ch029': 'chapter29-ru',
  'le-pendu-de-londres-ch030': 'chapter30-ru',
}

export const speedBookId = 'le-pendu-de-londres'

// Speed reading depends only on this map and the chapter's French source file,
// not on whether Navigator parts are published.
export function speedAssetFor(bookId: string | undefined, chapterId: string): string | undefined {
  return bookId === speedBookId ? speedAssets[chapterId] : undefined
}

export function speedTranslationAssetFor(bookId: string | undefined, chapterId: string): string | undefined {
  return bookId === speedBookId ? translationAssets[chapterId] : undefined
}

export const speedChapterIds: readonly string[] = Object.keys(speedAssets)
export const speedTranslationChapterIds: readonly string[] = Object.keys(translationAssets)
