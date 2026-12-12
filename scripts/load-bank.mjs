import { readFileSync } from 'node:fs'
import { chapters, parseChapter } from '../src/catalog.ts'

export const bank = ['practice', 'holdout'].flatMap(group => chapters.flatMap(({ id }) => {
  const chapter = `${String(id).padStart(2, '0')}.txt`
  const read = folder => readFileSync(new URL(`../data/${folder}/${chapter}`, import.meta.url), 'utf8')
  return parseChapter(read(group), read('feedback'), id, group)
}))
export const lookup = new Map(bank.map(q => [q.id, q]))
