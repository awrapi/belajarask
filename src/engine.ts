import type { Question } from './catalog.ts'

export type Mode = 'chapter' | 'mixed' | 'weakness' | 'retry' | 'exam'
export type Confidence = 'guess' | 'unsure' | 'high'
export type Entry = { questionId: string; options: string[] }
export type Answer = { optionId: string; confidence?: Confidence }
export type Attempt = Answer & { questionId: string; sessionId: string; correct: boolean; at: number }
export type Session = {
  id: string
  mode: Mode
  title: string
  items: Entry[]
  index: number
  createdAt: number
  deadline: number | null
  finishedAt: number | null
  answers: Record<string, Answer>
  locked: string[]
  flags: string[]
  questionTimes?: Record<string, number>
}
export type State = {
  version: 1
  active: Session | null
  history: Session[]
  attempts: Attempt[]
  bookmarks: string[]
  reviewed: string[]
}
export type Lookup = ReadonlyMap<string, Question>

export const emptyState = (): State => ({
  version: 1, active: null, history: [], attempts: [], bookmarks: [], reviewed: [],
})

export function shuffle<T>(values: readonly T[], random = Math.random): T[] {
  const items = [...values]
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

export function makeSession(questions: readonly Question[], mode: Mode, title: string, duration: number | null, now = Date.now()): Session {
  if (!questions.length || new Set(questions.map(q => q.id)).size !== questions.length) {
    throw new Error('Sesi memerlukan soal yang unik.')
  }
  if (questions.some(q => q.bank !== (mode === 'exam' ? 'holdout' : 'practice'))) {
    throw new Error('Soal berasal dari bank yang berbeda dari mode sesi.')
  }
  if (duration !== null && (!Number.isFinite(duration) || duration <= 0)) {
    throw new Error('Durasi harus positif.')
  }
  return {
    id: globalThis.crypto.randomUUID(), mode, title, index: 0, createdAt: now,
    deadline: duration === null ? null : now + duration * 60_000, finishedAt: null,
    items: shuffle(questions).map(q => ({ questionId: q.id, options: shuffle(q.options.map(o => o.id)) })),
    answers: {}, locked: [], flags: [], questionTimes: {},
  }
}

export function mixedPool(questions: readonly Question[], attempts: readonly Attempt[], count: number) {
  const seen = new Set(attempts.map(a => a.questionId))
  const groups = Map.groupBy(questions.filter(q => q.bank === 'practice'), q => q.chapter)
  const chapters = shuffle([...groups.keys()])
  const pool: Question[] = []
  // Round-robin within each priority so fresh items win without overloading a chapter.
  for (const isSeen of [false, true]) {
    const queues = chapters.map(c => shuffle(groups.get(c)!.filter(q => seen.has(q.id) === isSeen)))
    for (let i = 0; i < Math.max(0, ...queues.map(q => q.length)) && pool.length < count; i++) {
      for (const queue of queues) {
        if (queue[i] && pool.length < count) pool.push(queue[i])
      }
    }
  }
  return pool
}

export function weaknessPool(questions: readonly Question[], attempts: readonly Attempt[], count: number) {
  const exercise = questions.filter(q => q.bank === 'practice')
  const lookup = new Map(exercise.map(q => [q.id, q]))
  const groups = Map.groupBy(attempts.filter(a => lookup.has(a.questionId)), a => a.questionId)
  const topicPriority = new Map<string, number>()
  for (const [id, previous] of groups) {
    const q = lookup.get(id)!
    const last = previous.at(-1)!
    const mistakes = previous.filter(a => !a.correct).length
    const weight = last.correct ? Number(last.confidence === 'guess' || last.confidence === 'unsure') :
      4 + Math.min(mistakes, 3) + Number(last.confidence === 'high') * 4
    const key = `${q.chapter}/${q.subtopic}`
    topicPriority.set(key, (topicPriority.get(key) ?? 0) + weight)
  }
  function rank(q: Question) {
    const own = groups.get(q.id)?.at(-1)
    const topic = topicPriority.get(`${q.chapter}/${q.subtopic}`) ?? 0
    const ownPriority = own && !own.correct ? (own.confidence === 'high' ? 24 : 7) : 0
    return topic + ownPriority + (own ? -2 : 3)
  }
  return shuffle(exercise).sort((a, b) => rank(b) - rank(a)).slice(0, count)
}

export function recordAnswer(state: State, questionId: string, answer: Answer, now = Date.now()): State {
  const active = state.active
  if (!active || active.finishedAt !== null || expired(active, now) || active.locked.includes(questionId)) return state
  const item = active.items.find(item => item.questionId === questionId)
  if (!item?.options.includes(answer.optionId)) return state
  return { ...state, active: { ...active, answers: { ...active.answers, [questionId]: answer } } }
}

export function questionElapsed(session: Session, questionId: string, startedAt: number | undefined, now = Date.now()) {
  const stored = session.questionTimes?.[questionId] ?? 0
  if (startedAt === undefined || session.finishedAt !== null || session.locked.includes(questionId)) return stored
  return stored + Math.max(0, Math.min(now, session.deadline ?? now) - startedAt)
}

export function recordQuestionTime(state: State, sessionId: string, questionId: string, startedAt: number, now = Date.now()): State {
  const session = state.active
  if (!session || session.id !== sessionId || session.items[session.index]?.questionId !== questionId) return state
  const elapsed = questionElapsed(session, questionId, startedAt, now)
  if (elapsed === (session.questionTimes?.[questionId] ?? 0)) return state
  return { ...state, active: { ...session, questionTimes: { ...session.questionTimes, [questionId]: elapsed } } }
}

function attemptFor(session: Session, id: string, lookup: Lookup, now: number): Attempt | null {
  const answer = session.answers[id]
  if (!answer) return null
  return { ...answer, questionId: id, sessionId: session.id, correct: answer.optionId === lookup.get(id)!.correctId, at: now }
}

export function lockAnswer(state: State, questionId: string, lookup: Lookup, now = Date.now()): State {
  const active = state.active
  if (!active || active.mode === 'exam' || active.finishedAt !== null || active.locked.includes(questionId)) return state
  const attempt = attemptFor(active, questionId, lookup, now)
  if (!attempt) return state
  return { ...state, active: { ...active, locked: [...active.locked, questionId] }, attempts: [...state.attempts, attempt] }
}

export function finish(state: State, lookup: Lookup, now = Date.now()): State {
  const active = state.active
  if (!active || active.finishedAt !== null) return state
  const at = active.deadline !== null ? Math.min(now, active.deadline) : now
  const locked = active.mode === 'exam' ? Object.keys(active.answers) : active.locked
  const finished = { ...active, locked, finishedAt: at }
  const examAttempts = active.mode === 'exam'
    ? locked.flatMap(id => attemptFor(finished, id, lookup, at) ?? [])
    : []
  return { ...state, active: finished, history: [...state.history, finished], attempts: [...state.attempts, ...examAttempts] }
}

export function expired(session: Session, now = Date.now()) {
  return session.finishedAt === null && session.deadline !== null && now >= session.deadline
}

export function grade(session: Session, lookup: Lookup) {
  const correct = session.locked.filter(id => session.answers[id]?.optionId === lookup.get(id)?.correctId).length
  return {
    correct, wrong: session.locked.length - correct, unanswered: session.items.length - session.locked.length,
    total: session.items.length, percentage: correct / session.items.length * 100,
  }
}

export function firstAttempts(attempts: readonly Attempt[]) {
  const first = new Map<string, Attempt>()
  for (const attempt of attempts) if (!first.has(attempt.questionId)) first.set(attempt.questionId, attempt)
  return first
}

export function restore(raw: string | null, lookup: Lookup): State {
  if (raw === null) return emptyState()
  const state: State = JSON.parse(raw)
  const knownIds = (values: unknown): values is string[] =>
    Array.isArray(values) && new Set(values).size === values.length && values.every(id => typeof id === 'string' && lookup.has(id))
  const validTime = (value: unknown) => typeof value === 'number' && Number.isFinite(value)
  const validConfidence = (value: unknown) => value === undefined || value === 'guess' || value === 'unsure' || value === 'high'
  const validAnswer = (id: string, answer: Answer) =>
    Boolean(answer && validConfidence(answer.confidence) && lookup.get(id)?.options.some(o => o.id === answer.optionId))
  const validSession = (s: Session) => {
    if (!s || typeof s.id !== 'string' || typeof s.title !== 'string' || !['chapter', 'mixed', 'weakness', 'retry', 'exam'].includes(s.mode) ||
      !Array.isArray(s.items) || !s.items.length || !Number.isInteger(s.index) || s.index < 0 || s.index >= s.items.length ||
      !validTime(s.createdAt) || (s.deadline !== null && !validTime(s.deadline)) || (s.finishedAt !== null && !validTime(s.finishedAt))) return false
    const ids = s.items.map(item => item?.questionId)
    return knownIds(ids) && s.items.every(item =>
      lookup.get(item.questionId)?.bank === (s.mode === 'exam' ? 'holdout' : 'practice') &&
      Array.isArray(item.options) && item.options.length === 4 && new Set(item.options).size === 4 &&
      item.options.every(o => lookup.get(item.questionId)?.options.some(option => option.id === o))) &&
      knownIds(s.locked) && knownIds(s.flags) && s.flags.every(id => ids.includes(id)) &&
      Boolean(s.answers && typeof s.answers === 'object' && !Array.isArray(s.answers)) &&
      Object.entries(s.answers).every(([id, answer]) => ids.includes(id) && validAnswer(id, answer)) &&
      (s.questionTimes === undefined || Boolean(s.questionTimes && typeof s.questionTimes === 'object' && !Array.isArray(s.questionTimes) &&
        Object.entries(s.questionTimes).every(([id, time]) => ids.includes(id) && Number.isSafeInteger(time) && time >= 0))) &&
      s.locked.every(id => ids.includes(id) && Boolean(s.answers[id]))
  }
  if (!state || state.version !== 1 || !knownIds(state.bookmarks) || !knownIds(state.reviewed) ||
    (state.active !== null && !validSession(state.active)) ||
    !Array.isArray(state.history) || !state.history.every(s => validSession(s) && s.finishedAt !== null) ||
    !Array.isArray(state.attempts) || !state.attempts.every(a => a && validAnswer(a.questionId, a) &&
      typeof a.sessionId === 'string' && validTime(a.at) && a.correct === (lookup.get(a.questionId)?.correctId === a.optionId))) {
    throw new Error('Format progres rusak atau tidak kompatibel.')
  }
  return state
}
