import assert from 'node:assert/strict'
import test from 'node:test'
import { bank, lookup } from '../scripts/load-bank.mjs'
import { emptyState, expired, finish, firstAttempts, grade, lockAnswer, makeSession, mixedPool, questionElapsed, recordAnswer, recordQuestionTime, restore, shuffle, weaknessPool } from '../src/engine.ts'

const practice = bank.filter(q => q.bank === 'practice')
const holdout = bank.filter(q => q.bank === 'holdout')
const attach = active => ({ ...emptyState(), active })
const option = (q, correct) => q.options.find(o => (o.id === q.correctId) === correct).id

test('shuffle retains each item and position probabilities remain balanced', () => {
  const values = [0, 1, 2, 3]
  const counts = [0, 0, 0, 0]
  let seed = 0x7146aa9
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
  for (let i = 0; i < 20_000; i++) {
    const trial = shuffle(values, random)
    assert.deepEqual(trial.toSorted(), values)
    counts[trial.indexOf(0)]++
  }
  assert(counts.every(total => Math.abs(total - 5000) < 300), counts.join(', '))
})

test('mixed mode balances fresh items by chapter and excludes holdout', () => {
  const previous = practice.filter(q => q.chapter === 1).slice(0, 2).map(q => ({ questionId: q.id }))
  const pool = mixedPool(bank, previous, 21)
  assert.equal(pool.length, 21)
  assert.equal(new Set(pool.map(q => q.id)).size, 21)
  assert(pool.every(q => q.bank === 'practice' && !previous.some(a => a.questionId === q.id)))
  assert.deepEqual([...Map.groupBy(pool, q => q.chapter).values()].map(group => group.length), [3, 3, 3, 3, 3, 3, 3])
  assert.equal(mixedPool(bank, previous, 250).length, 210)
})

test('weakness training includes same-topic alternatives and excludes holdout', () => {
  const q = lookup.get('ASK-3-P14')
  const a = { questionId: q.id, correct: false, confidence: 'high' }
  const pool = weaknessPool(bank, [a, a], 8)
  assert.equal(pool[0].id, q.id)
  assert(pool.some(other => other.id !== q.id && other.chapter === q.chapter && other.subtopic === q.subtopic))
  assert(pool.every(question => question.bank === 'practice'))
})

test('locked practice answer survives persistence and a retry cannot overwrite first accuracy', () => {
  const q = practice[0]
  const session = makeSession([q], 'retry', 'Uji ulang', null, 1000)
  let state = recordAnswer(attach(session), q.id, { optionId: option(q, false), confidence: 'high' }, 1100)
  state = lockAnswer(state, q.id, lookup, 1100)
  assert.strictEqual(recordAnswer(state, q.id, { optionId: option(q, true) }, 1200), state)
  assert.strictEqual(lockAnswer(state, q.id, lookup, 1200), state)
  assert.deepEqual(restore(JSON.stringify(state), lookup), state)
  const retry = makeSession([q], 'retry', 'Uji ulang', null, 1500)
  state = recordAnswer({ ...finish(state, lookup, 1300), active: retry }, q.id, { optionId: option(q, true) }, 1600)
  state = lockAnswer(state, q.id, lookup, 1600)
  state = finish(state, lookup, 1700)
  assert.equal(state.attempts.length, 2)
  assert.equal(firstAttempts(state.attempts).get(q.id).correct, false)
  assert.equal(grade(state.active, lookup).percentage, 100)
})

test('exam saves changes until deadline, grades unanswered as zero and finishes once', () => {
  const q = holdout[0]
  const stateAtStart = attach(makeSession(holdout, 'exam', 'Simulasi', 1, 100_000))
  let state = recordAnswer(stateAtStart, q.id, { optionId: option(q, false) }, 105_000)
  state = recordAnswer(state, q.id, { optionId: option(q, true) }, 107_000)
  assert.strictEqual(lockAnswer(state, q.id, lookup), state)
  assert.equal(state.attempts.length, 0)
  const resumed = restore(JSON.stringify(state), lookup)
  assert.deepEqual(resumed.active.items, stateAtStart.active.items)
  assert.equal(resumed.active.deadline, 160_000)
  assert.equal(expired(resumed.active, 160_000), true)
  assert.strictEqual(recordAnswer(resumed, q.id, { optionId: option(q, false) }, 160_001), resumed)
  const ended = finish(resumed, lookup, 162_000)
  assert.equal(ended.active.finishedAt, 160_000)
  assert.deepEqual(grade(ended.active, lookup), { correct: 1, wrong: 0, unanswered: 34, total: 35, percentage: 100 / 35 })
  assert.strictEqual(finish(ended, lookup, 170_000), ended)
})

test('invalid state and invalid session composition are rejected', () => {
  assert.throws(() => restore('{', lookup))
  assert.throws(() => restore('{}', lookup))
  assert.throws(() => makeSession([], 'mixed', 'Campur', null))
  assert.throws(() => makeSession([practice[0], practice[0]], 'mixed', 'Campur', null))
  assert.throws(() => makeSession([holdout[0]], 'mixed', 'Campur', null))
  assert.throws(() => makeSession([practice[0]], 'exam', 'Simulasi', 1))
  const state = attach(makeSession(practice.slice(0, 3), 'mixed', 'Campur', null))
  state.active.items[0].options = ['o1', 'o1', 'o3', 'o4']
  assert.throws(() => restore(JSON.stringify(state), lookup))
})

test('question timing accumulates revisits, caps at a deadline and survives legacy progress', () => {
  const session = makeSession(holdout.slice(0, 2), 'exam', 'Simulasi', 1, 10_000)
  const first = session.items[0].questionId
  const second = session.items[1].questionId
  let state = recordQuestionTime(attach(session), session.id, first, 11_000, 15_000)
  assert.equal(questionElapsed(state.active, first, undefined, 20_000), 4_000)
  assert.strictEqual(recordQuestionTime(state, session.id, second, 11_000, 15_000), state)
  state = recordQuestionTime(state, session.id, first, 68_000, 75_000)
  assert.equal(state.active.questionTimes[first], 6_000)
  state = finish(state, lookup, 75_000)
  assert.strictEqual(recordQuestionTime(state, session.id, first, 52_000, 60_000), state)
  assert.equal(restore(JSON.stringify(state), lookup).active.questionTimes[first], 6_000)
  const legacy = JSON.parse(JSON.stringify(state))
  delete legacy.active.questionTimes
  delete legacy.history[0].questionTimes
  assert.deepEqual(restore(JSON.stringify(legacy), lookup), legacy)
  legacy.active.questionTimes = { [first]: -1 }
  assert.throws(() => restore(JSON.stringify(legacy), lookup))
})
