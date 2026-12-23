import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

type ChapterFile = { number: number; file: string }
type SpeedBook = { directory: string; assetPrefix: string; chapters: ChapterFile[]; translations: ChapterFile[] }

// Speed-reading sources per book. Original chapters: content/books/<directory>/chapters/<file>;
// Russian translations: content/translations/<directory>/ru/<file>.
// Assets are emitted as speed/<assetPrefix><number>.json and speed/<assetPrefix><number>-ru.json.
const books: SpeedBook[] = [
  {
    directory: 'le-pendu-de-londres',
    assetPrefix: 'chapter',
    chapters: [
      { number: 18, file: '18-sur-un-air-de-whisky.fr.md' },
      { number: 19, file: '19-le-policeman-416.fr.md' },
      { number: 20, file: '20-tous-pour-un-un-pour-tous.fr.md' },
      { number: 21, file: '21-louverture-au-roi.fr.md' },
      { number: 22, file: '22-le-pacte-des-seigneurs.fr.md' },
      { number: 23, file: '23-vengez-moi.fr.md' },
      { number: 24, file: '24-la-capture-de-beaumome.fr.md' },
      { number: 25, file: '25-le-triomphe-de-juve.fr.md' },
      { number: 26, file: '26-justiciere-et-complice.fr.md' },
      { number: 27, file: '27-les-petits-benefices-du-bourreau.fr.md' },
      { number: 28, file: '28-lexecution.fr.md' },
      { number: 29, file: '29-est-il-mort.fr.md' },
      { number: 30, file: '30-a-dans-trois-jours.fr.md' },
    ],
    translations: [
      { number: 27, file: '27-les-petits-benefices-du-bourreau.ru.md' },
      { number: 28, file: '28-lexecution.ru.md' },
      { number: 29, file: '29-est-il-mort.ru.md' },
      { number: 30, file: '30-a-dans-trois-jours.ru.md' },
    ],
  },
  {
    directory: 'la-fille-de-fantomas',
    assetPrefix: 'fille-chapter',
    chapters: [
      { number: 1, file: '01-la-tete-de-mort.fr.md' },
      { number: 2, file: '02-un-vol-mysterieux.fr.md' },
      { number: 3, file: '03-chez-les-fous.fr.md' },
      { number: 4, file: '04-est-il-fou.fr.md' },
      { number: 5, file: '05-la-vieille-laetitia.fr.md' },
      { number: 6, file: '06-levasion.fr.md' },
      { number: 7, file: '07-sortie-du-tombeau.fr.md' },
      { number: 8, file: '08-les-premieres-cartouches.fr.md' },
      { number: 9, file: '09-parole-dhonnete-homme-de-fantomas.fr.md' },
      { number: 10, file: '10-une-partie-de-baccara.fr.md' },
      { number: 11, file: '11-une-bonne-farce.fr.md' },
      { number: 12, file: '12-amour-amour.fr.md' },
      { number: 13, file: '13-il-est-mort.fr.md' },
      { number: 14, file: '14-on-ne-rit-pas-de-lui.fr.md' },
      { number: 15, file: '15-le-tronc-darbre-mysterieux.fr.md' },
      { number: 16, file: '16-mort-de-jupiter.fr.md' },
      { number: 17, file: '17-un-medecin-courageux.fr.md' },
      { number: 18, file: '18-laveugle.fr.md' },
      { number: 19, file: '19-au-chevet-de-la-morte.fr.md' },
      { number: 20, file: '20-retour-dun-imposteur.fr.md' },
      { number: 21, file: '21-prisonnier-des-machines.fr.md' },
      { number: 22, file: '22-a-la-derive.fr.md' },
      { number: 23, file: '23-une-tete-de-mort-qui-nest-pas.fr.md' },
      { number: 24, file: '24-lamour-veille.fr.md' },
    ],
    translations: [
      { number: 1, file: '01-la-tete-de-mort.ru.md' },
      { number: 2, file: '02-un-vol-mysterieux.ru.md' },
      { number: 3, file: '03-chez-les-fous.ru.md' },
      { number: 4, file: '04-est-il-fou.ru.md' },
      { number: 5, file: '05-la-vieille-laetitia.ru.md' },
      { number: 6, file: '06-levasion.ru.md' },
      { number: 7, file: '07-sortie-du-tombeau.ru.md' },
      { number: 8, file: '08-les-premieres-cartouches.ru.md' },
      { number: 9, file: '09-parole-dhonnete-homme-de-fantomas.ru.md' },
      { number: 10, file: '10-une-partie-de-baccara.ru.md' },
      { number: 11, file: '11-une-bonne-farce.ru.md' },
      { number: 12, file: '12-amour-amour.ru.md' },
      { number: 13, file: '13-il-est-mort.ru.md' },
      { number: 14, file: '14-on-ne-rit-pas-de-lui.ru.md' },
      { number: 15, file: '15-le-tronc-darbre-mysterieux.ru.md' },
      { number: 16, file: '16-mort-de-jupiter.ru.md' },
      { number: 17, file: '17-un-medecin-courageux.ru.md' },
      { number: 18, file: '18-laveugle.ru.md' },
      { number: 19, file: '19-au-chevet-de-la-morte.ru.md' },
      { number: 20, file: '20-retour-dun-imposteur.ru.md' },
      { number: 21, file: '21-prisonnier-des-machines.ru.md' },
      { number: 22, file: '22-a-la-derive.ru.md' },
      { number: 23, file: '23-une-tete-de-mort-qui-nest-pas.ru.md' },
      { number: 24, file: '24-lamour-veille.ru.md' },
    ],
  },
]

export function speedReading(root: string): Plugin {
  const entries = books.flatMap(({ directory, assetPrefix, chapters, translations }) => [
    ...chapters.map(({ number, file }) => ({
      number,
      source: resolve(root, 'content/books', directory, 'chapters', file),
      asset: `speed/${assetPrefix}${number}.json`,
    })),
    ...translations.map(({ number, file }) => ({
      number,
      source: resolve(root, 'content/translations', directory, 'ru', file),
      asset: `speed/${assetPrefix}${number}-ru.json`,
    })),
  ])
  const payload = (entry: (typeof entries)[number]) => {
    const markdown = readFileSync(entry.source, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
    const body = markdown.replace(/^##[^\n]*\n+/, '')
    if (body === markdown) throw new Error(`Missing chapter ${entry.number} heading`)
    const paragraphs = body.trim().split(/\n\s*\n/).map((p) => p.replace(/\s+/gu, ' ').trim()).filter(Boolean)
    if (!paragraphs.length) throw new Error(`Empty speed-reading chapter ${entry.number}`)
    return JSON.stringify(paragraphs)
  }
  return {
    name: 'speed-reading',
    buildStart() { for (const entry of entries) this.addWatchFile(entry.source) },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const url = (request.url ?? '').split('?')[0]
        const entry = entries.find((item) => url === `${server.config.base}${item.asset}`)
        if (!entry) return next()
        try {
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.setHeader('Cache-Control', 'no-cache')
          response.end(payload(entry))
        } catch (error) { next(error) }
      })
    },
    generateBundle() {
      for (const entry of entries) this.emitFile({ type: 'asset', fileName: entry.asset, source: payload(entry) })
    },
  }
}
