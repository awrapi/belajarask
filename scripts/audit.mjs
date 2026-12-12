import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { bank, lookup } from './load-bank.mjs'
import { chapters } from '../src/catalog.ts'
import { numerical, numericTokens } from './numerical.mjs'
import { relevance } from './relevance.mjs'
import tables from '../data/tables.json' with { type: 'json' }

assert.equal(bank.length, 245)
assert.equal(lookup.size, bank.length, 'ID duplikat')
const tally = values => Object.fromEntries([...Map.groupBy(values, item => item)].map(([key, rows]) => [key, rows.length]))
const pageCount = 231
const stems = new Set()
const csv = [['ID', 'Bank', 'Bab', 'Pengajar', 'Konsep', 'Kesulitan', 'Bloom', 'Bahasa', 'Halaman PDF', 'Cek numerik', 'Relevansi internal']]
for (const chapter of chapters) {
  const rows = bank.filter(q => q.chapter === chapter.id)
  assert.deepEqual(tally(rows.map(q => q.bank)), { practice: 30, holdout: 5 })
  assert.deepEqual(tally(rows.filter(q => q.bank === 'practice').map(q => q.difficulty)), { E: 3, M: 9, H: 12, V: 6 })
  assert.deepEqual(tally(rows.filter(q => q.bank === 'holdout').map(q => q.difficulty)), { M: 1, H: 3, V: 1 })
  for (const q of rows) {
    const normalized = q.stem.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ')
    assert(!stems.has(normalized), `Stem duplikat ${q.id}`)
    stems.add(normalized)
    assert.equal(new Set(q.options.map(o => o.text.toLowerCase())).size, 4, q.id)
    assert.equal(q.options.filter(o => o.id === q.correctId).length, 1, q.id)
    assert.equal(new Set(q.options.map(o => o.explanation.toLowerCase())).size, 4, `Pembahasan opsi berulang ${q.id}`)
    const ranges = q.references.split(';').map(range => range.split('-').map(Number))
    assert(ranges.every(range => range.every(n => Number.isInteger(n) && n >= 1 && n <= pageCount) &&
      (range.length === 1 || range[0] < range[1])), `Rujukan invalid ${q.id}`)
    assert(ranges.some(([page]) => page >= chapter.pages[0] && page <= chapter.pages[1]), `Bab rujukan invalid ${q.id}`)
    assert(!/\b(?:TODO|TBD|lorem ipsum|placeholder)\b/i.test([q.stem, ...q.options.flatMap(o => [o.text, o.explanation])].join(' ')), q.id)
    const score = relevance(q)
    assert(score >= 0 && score <= 100, q.id)
    csv.push([q.id, q.bank, chapter.title, chapter.lecturer, q.subtopic, q.difficulty, `C${q.bloom}`, q.language, q.references, numerical[q.id] ? 'Ya' : '', score])
  }
}

for (const [id, compute] of Object.entries(numerical)) {
  const q = lookup.get(id)
  const expected = compute()
  const keyed = q.options.find(option => option.id === q.correctId)
  const actual = numericTokens(keyed.text, q.language)
  assert.equal(actual.length, expected.length, `${id}: ${keyed.text}`)
  expected.forEach((value, i) => assert(Math.abs(actual[i] - value) < 1e-8, `${id}: ${actual[i]} != ${value}`))
}

for (const [id, table] of Object.entries(tables)) {
  assert(lookup.has(id), `Tabel lepas dari bank soal: ${id}`)
  assert(table.caption && table.kind === 'table' && table.headers.length >= 2 && table.rows.length >= 1, id)
  assert(table.rows.every(row => row.length === table.headers.length), `Dimensi tabel keliru: ${id}`)
}

const lengthOutliers = bank.filter(q => q.options[0].text.length > 1.6 * (q.options.slice(1).reduce((n, o) => n + o.text.length, 0) / 3))
const english = bank.filter(q => q.language === 'en').length
assert(english / bank.length >= 0.25 && english / bank.length <= 0.35)
const stemTrigrams = bank.map(q => {
  const words = q.stem.toLowerCase().match(/[\p{L}\p{N}]+/gu)
  return new Set(words.slice(2).map((word, i) => `${words[i]} ${words[i + 1]} ${word}`))
})
const lexicalCandidates = []
for (let i = 0; i < bank.length; i++) {
  for (let j = i + 1; j < bank.length; j++) {
    const a = stemTrigrams[i], b = stemTrigrams[j]
    const common = [...a].filter(word => b.has(word)).length
    const similarity = common / (a.size + b.size - common)
    if (similarity >= 0.35) lexicalCandidates.push([bank[i].id, bank[j].id, Number(similarity.toFixed(3))])
  }
}
const audit = {
  total: bank.length, bank: tally(bank.map(q => q.bank)),
  difficulty: tally(bank.map(q => q.difficulty)), bloom: tally(bank.map(q => `C${q.bloom}`)),
  language: tally(bank.map(q => q.language)), numerical: Object.keys(numerical).length,
  lengthOutliers: lengthOutliers.map(q => q.id),
  lexicalCandidates,
}
if (process.argv.includes('--write-coverage')) {
  writeFileSync(new URL('../docs/coverage.csv', import.meta.url),
    '\ufeff' + csv.map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(',')).join('\r\n') + '\r\n')
}
console.log(JSON.stringify(audit, null, 2))
