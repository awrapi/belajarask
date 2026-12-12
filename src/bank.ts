import { chapters, parseChapter } from './catalog.ts'

const sources = import.meta.glob<string>('../data/{practice,holdout,feedback}/*.txt', { eager: true, query: '?raw', import: 'default' })

export const bank = (['practice', 'holdout'] as const).flatMap(group => chapters.flatMap(({ id }) => {
  const file = `${String(id).padStart(2, '0')}.txt`
  return parseChapter(sources[`../data/${group}/${file}`], sources[`../data/feedback/${file}`], id, group)
}))
