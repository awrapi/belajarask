import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { bank } from './bank.ts'
import { chapters, difficultyNames } from './catalog.ts'
import type { Difficulty, Question } from './catalog.ts'
import { emptyState, expired, finish, firstAttempts, grade, lockAnswer, makeSession, mixedPool, questionElapsed, recordAnswer, recordQuestionTime, restore, weaknessPool } from './engine.ts'
import type { Attempt, Confidence, Mode, Session, State } from './engine.ts'
import { figures, QuestionFigure } from './visuals.tsx'
import './style.css'

const lookup = new Map(bank.map(question => [question.id, question]))
const practice = bank.filter(question => question.bank === 'practice')
const holdout = bank.filter(question => question.bank === 'holdout')
const storageKey = 'ask-uas-progress-v1'
const letters = ['A', 'B', 'C', 'D']
const modeNames = { chapter: 'Latihan bab', mixed: 'Latihan campuran', weakness: 'Penguatan materi', retry: 'Uji ulang', exam: 'Simulasi UAS' }
const confidenceNames = { guess: 'Menebak', unsure: 'Masih ragu', high: 'Sangat yakin' }
const views = [
  ['home', 'Ringkasan', 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
  ['practice', 'Latihan', 'M12 5c-2.5-2-6-2-9-1v15c3-1 6.5-1 9 1 2.5-2 6-2 9-1V4c-3-1-6.5-1-9 1z M12 5v15'],
  ['exam', 'Simulasi', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2'],
  ['review', 'Kesalahan', 'M4 11a8 8 0 1 1 1.8 6 M4 4v7h7 M12 8v4l3 2'],
  ['saved', 'Penanda', 'M6 3h12v18l-6-4-6 4z'],
] as const
type View = typeof views[number][0] | 'quiz' | 'result'

function readProgress() {
  try {
    const state = restore(localStorage.getItem(storageKey), lookup)
    return { state: state.active && expired(state.active) ? finish(state, lookup) : state, error: '' }
  } catch {
    return { state: emptyState(), error: 'Progres lama tidak dapat dibaca. Sesi baru bisa digunakan di perangkat ini.' }
  }
}

function pct(correct: number, total: number) {
  return total ? `${Math.round(correct / total * 100)}%` : '—'
}

function duration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter(existing => existing !== value) : [...values, value]
}

function App() {
  const [initial] = useState(readProgress)
  const [state, setState] = useState(initial.state)
  const stateRef = useRef(state)
  const [storageError, setStorageError] = useState(initial.error)
  const [view, setView] = useState<View>('home')
  const [notice, setNotice] = useState('')
  const [mixedCount, setMixedCount] = useState('30')
  const [examMinutes, setExamMinutes] = useState('90')
  const [untimed, setUntimed] = useState(false)
  const [now, setNow] = useState(Date.now)
  const [result, setResult] = useState<Session | null>(null)
  const [confirmation, setConfirmation] = useState<{ text: string; action: () => void } | null>(null)
  const main = useRef<HTMLElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const questionClock = useRef<{ sessionId: string; questionId: string; startedAt: number } | null>(null)
  const clockSession = state.active
  const currentQuestionId = clockSession?.items[clockSession.index]?.questionId
  const timedQuestionId = view === 'quiz' && !confirmation && clockSession?.finishedAt === null &&
    currentQuestionId && !clockSession.locked.includes(currentQuestionId) ? currentQuestionId : undefined

  function update(change: (old: State) => State) {
    const old = stateRef.current
    const next = change(old)
    if (next === old) return next
    stateRef.current = next
    setState(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      setStorageError('Browser gagal menyimpan progres. Ekspor progres sebelum menutup halaman.')
    }
    return next
  }

  function navigate(next: View) {
    if (next !== 'quiz') pauseQuestionClock()
    setView(next)
    setNotice('')
    requestAnimationFrame(() => {
      main.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    })
  }

  function pauseQuestionClock(now = Date.now()) {
    const running = questionClock.current
    questionClock.current = null
    if (running) update(old => recordQuestionTime(old, running.sessionId, running.questionId, running.startedAt, now))
  }

  const readQuestionClock = useCallback((sessionId: string, questionId: string) => {
    const active = stateRef.current.active
    if (!active || active.id !== sessionId) return 0
    const running = questionClock.current
    const since = running?.sessionId === sessionId && running.questionId === questionId ? running.startedAt : undefined
    return questionElapsed(active, questionId, since)
  }, [])

  useEffect(() => {
    const sessionId = clockSession?.id
    if (!sessionId || !timedQuestionId) return
    function startClock() {
      if (document.hidden || !document.hasFocus() || !sessionId || !timedQuestionId || questionClock.current) return
      const session = stateRef.current.active
      if (session?.id !== sessionId || session.items[session.index]?.questionId !== timedQuestionId ||
        session.finishedAt !== null || expired(session) || session.locked.includes(timedQuestionId)) return
      questionClock.current = { sessionId, questionId: timedQuestionId, startedAt: Date.now() }
    }
    const pause = () => pauseQuestionClock()
    const onVisibility = () => document.hidden ? pause() : startClock()
    startClock()
    window.addEventListener('focus', startClock)
    window.addEventListener('blur', pause)
    window.addEventListener('pagehide', pause)
    window.addEventListener('pageshow', startClock)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      pause()
      window.removeEventListener('focus', startClock)
      window.removeEventListener('blur', pause)
      window.removeEventListener('pagehide', pause)
      window.removeEventListener('pageshow', startClock)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [clockSession?.id, timedQuestionId])

  useEffect(() => {
    if (initial.error) return
    try { localStorage.setItem(storageKey, JSON.stringify(initial.state)) }
    catch { setStorageError('Penyimpanan browser tidak dapat digunakan pada perangkat ini.') }
  }, [initial])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey) return
      try {
        const next = restore(event.newValue, lookup)
        stateRef.current = next
        setState(next)
        const nextSession = next.active
        if (!nextSession) setView(current => current === 'quiz' ? 'home' : current)
        else if (nextSession.finishedAt !== null) {
          setResult(nextSession)
          setView(current => current === 'quiz' ? 'result' : current)
        }
      } catch { setStorageError('Perubahan progres dari tab lain tidak dapat dibaca.') }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function finishSession(expectedId: string, timedOut = false) {
    if (stateRef.current.active?.id !== expectedId) return
    const stamp = Date.now()
    pauseQuestionClock(stamp)
    const next = update(old => finish(old, lookup, stamp))
    if (next.active?.id !== expectedId || next.active.finishedAt === null) return
    setResult(next.active)
    setConfirmation(null)
    navigate('result')
    if (timedOut) setNotice('Waktu habis. Jawaban tersimpan dan sesi dikumpulkan otomatis.')
  }

  useEffect(() => {
    if (!state.active || state.active.deadline === null || state.active.finishedAt !== null) return
    const session = state.active
    const tick = () => {
      const time = Date.now()
      setNow(time)
      if (expired(session, time) && stateRef.current.active?.finishedAt === null) finishSession(session.id, true)
    }
    tick()
    const id = window.setInterval(tick, 250)
    return () => clearInterval(id)
  }, [state.active?.id, state.active?.deadline, state.active?.finishedAt])

  useEffect(() => {
    if (confirmation) modal.current?.showModal()
    else modal.current?.close()
  }, [confirmation])

  function start(questions: Question[], mode: Mode, title: string, minutes: number | null = null) {
    const launch = () => {
      const stamp = Date.now()
      const session = makeSession(questions, mode, title, minutes, stamp)
      update(old => ({ ...old, active: session }))
      setNow(stamp)
      setConfirmation(null)
      navigate('quiz')
    }
    if (state.active?.finishedAt === null) {
      setConfirmation({ text: 'Sesi aktif akan diganti. Percobaan latihan yang sudah dikunci tetap tercatat.', action: launch })
    } else launch()
  }

  function openResult(session: Session) {
    setResult(session)
    navigate('result')
  }

  function requestSubmit(session: Session) {
    const blank = session.mode === 'exam'
      ? session.items.length - Object.keys(session.answers).length
      : session.items.length - session.locked.length
    if (!blank && session.mode !== 'exam') {
      finishSession(session.id)
      return
    }
    pauseQuestionClock()
    setConfirmation({
      text: blank ? `Masih ada ${blank} soal kosong. Kumpulkan sesi sekarang?` : 'Kumpulkan seluruh jawaban simulasi?',
      action: () => finishSession(session.id),
    })
  }

  function exportProgress() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'progres-ask.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function importProgress(file?: File) {
    if (!file) return
    try {
      let restored = restore(await file.text(), lookup)
      if (restored.active && expired(restored.active)) restored = finish(restored, lookup)
      setConfirmation({ text: 'Impor ini mengganti progres yang tersimpan di browser. Lanjutkan?', action: () => {
        update(() => restored)
        setConfirmation(null)
        navigate('home')
        setNotice('Progres berhasil diimpor.')
      } })
    } catch { setNotice('Berkas progres tidak valid atau tidak kompatibel.') }
  }

  const first = useMemo(() => firstAttempts(state.attempts.filter(a => lookup.get(a.questionId)?.bank === 'practice')), [state.attempts])
  const firstExam = state.history.find(session => session.mode === 'exam')
  const active = state.active
  const hasResume = active !== null && active.finishedAt === null
  const resume = () => navigate('quiz')
  const bookmark = (id: string) => update(old => ({ ...old, bookmarks: toggle(old.bookmarks, id) }))
  const review = (id: string) => update(old => old.reviewed.includes(id) ? old : { ...old, reviewed: [...old.reviewed, id] })

  return <div className="shell">
    <a className="skip" href="#main">Langsung ke isi</a>
    <aside className="sidebar">
      <button className="brand" onClick={() => navigate('home')} aria-label="ASK, kembali ke ringkasan">
        <span className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
            <path d="m3 8 9-5 9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5" />
          </svg>
        </span><span>ASK</span>
      </button>
      <nav aria-label="Menu utama">
        {views.map(([id, label, icon]) => <button key={id} type="button" onClick={() => navigate(id)}
          aria-current={view === id ? 'page' : undefined}>
          <svg className="nav-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
          <span>{label}</span>
        </button>)}
      </nav>
      <span className="side-foot">GFM · IPB</span>
    </aside>
    <main ref={main} id="main" tabIndex={-1}>
      <header className="topbar">
        <span>Analisis Spasial Kebumian</span>
        {hasResume && view !== 'quiz' && <button className="soft compact" onClick={resume}>Lanjutkan sesi ↗</button>}
      </header>
      {storageError && <p className="notice warning" role="alert">{storageError}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {view === 'home' && <Dashboard first={first} attempts={state.attempts} history={state.history} firstExam={firstExam}
        practiceView={() => navigate('practice')} examView={() => navigate('exam')} openResult={openResult} />}
      {view === 'practice' && <>
        <h1>Latihan</h1>
        <section className="split">
          <form className="panel" onSubmit={event => {
            event.preventDefault()
            const count = Number(mixedCount)
            if (!Number.isInteger(count) || count < 1) { setNotice('Jumlah soal harus berupa bilangan bulat positif.'); return }
            start(mixedPool(practice, state.attempts, Math.min(count, practice.length)), 'mixed',
              count > practice.length ? `Latihan campuran · dibatasi ${practice.length} soal` : 'Latihan campuran')
          }}>
            <h2>Campur bab</h2>
            <p className="muted">Utamakan soal baru dari beberapa bab.</p>
            <div className="controls">
              <label>Jumlah soal <input type="number" min="1" step="1" required value={mixedCount} onChange={e => setMixedCount(e.target.value)} /></label>
              <button className="primary" type="submit">Mulai campuran</button>
            </div>
            {Number(mixedCount) > practice.length && <p role="status" className="muted">Tersedia maksimal {practice.length} soal unik.</p>}
          </form>
          <article className="panel">
            <h2>Penguatan materi</h2>
            <p className="muted">15 soal dari konsep dengan kesalahan berulang dan jawaban yang masih diragukan.</p>
            <button className="soft" onClick={() => start(weaknessPool(practice, state.attempts, 15), 'weakness', 'Penguatan materi')}>
              Mulai penguatan
            </button>
          </article>
        </section>
        <h2>Latihan per bab</h2>
        <div className="chapter-grid">
          {chapters.map(chapter => <article className="panel chapter-card" key={chapter.id}>
            <p className="eyebrow">Bab {chapter.id}</p><h3>{chapter.title}</h3><p className="muted">{chapter.lecturer}</p>
            <button className="soft" onClick={() => start(practice.filter(q => q.chapter === chapter.id), 'chapter', chapter.title)}>
              Kerjakan 30 soal <span aria-hidden="true">↗</span>
            </button>
          </article>)}
        </div>
      </>}
      {view === 'exam' && <>
        <h1>Simulasi UAS</h1>
        <form className="panel study-panel" onSubmit={event => {
          event.preventDefault()
          const minutes = Number(examMinutes)
          if (!untimed && (!Number.isInteger(minutes) || minutes < 1 || minutes > 240)) return
          start(holdout, 'exam', 'Simulasi UAS', untimed ? null : minutes)
        }}>
          <h2>Simulasi akhir</h2>
          <p>35 soal dengan 5 soal per bab. Jawaban dan pembahasan tersedia setelah sesi dikumpulkan.</p>
          {firstExam && <p className="notice">Soal pernah dilihat. Skor awal tercatat {pct(grade(firstExam, lookup).correct, holdout.length)}.</p>}
          <div className="controls">
            <label>Durasi (menit) <input type="number" min="1" max="240" required={!untimed} disabled={untimed}
              value={examMinutes} onChange={event => setExamMinutes(event.target.value)} /></label>
            <label className="checkbox"><input type="checkbox" checked={untimed} onChange={event => setUntimed(event.target.checked)} />Tanpa batas waktu</label>
          </div>
          <button className="primary" type="submit">{firstExam ? 'Ulangi simulasi' : 'Mulai simulasi'}</button>
        </form>
      </>}
      {view === 'review' && <Review state={state} kind="review" onReview={review} onBookmark={bookmark}
        retry={q => start([q], 'retry', `Uji ulang · ${q.subtopic}`)} />}
      {view === 'saved' && <Review state={state} kind="saved" onReview={review} onBookmark={bookmark}
        retry={q => start([q], 'retry', `Uji ulang · ${q.subtopic}`)} />}
      {view === 'quiz' && active && active.finishedAt === null && <Quiz
        key={active.id} session={active} first={first} now={now}
        bookmarks={state.bookmarks}
        onBookmark={bookmark}
        onPick={(questionId, answer) => update(old => old.active?.id === active.id ? recordAnswer(old, questionId, answer) : old)}
        readQuestionClock={readQuestionClock}
        onLock={questionId => {
          pauseQuestionClock()
          update(old => old.active?.id === active.id ? lockAnswer(old, questionId, lookup) : old)
        }}
        onSubmit={() => requestSubmit(active)}
        onMove={index => {
          if (index === stateRef.current.active?.index) return
          pauseQuestionClock()
          update(old => old.active?.id === active.id ? { ...old, active: { ...old.active, index } } : old)
        }}
        onFlag={id => update(old => old.active?.id === active.id ? { ...old, active: { ...old.active, flags: toggle(old.active.flags, id) } } : old)}
      />}
      {view === 'result' && result && <Result
        key={result.id} session={result} firstExam={firstExam} onBookmark={bookmark} bookmarks={state.bookmarks}
        onReview={review} goHome={() => navigate('home')} />}
      {view === 'home' && <footer className="footer">
        <span>Latihan akademik berdasarkan materi kuliah pasca-UTS.</span>
        <div>
          <button className="link" onClick={exportProgress}>Ekspor progres</button>
          <label className="link import-label">Impor progres
            <input aria-label="Impor progres" type="file" accept=".json,application/json"
              onChange={event => { void importProgress(event.target.files?.[0]); event.target.value = '' }} />
          </label>
          <button className="link" onClick={() => setConfirmation({ text: 'Semua sesi, jawaban, dan penanda pada perangkat ini akan dihapus.', action: () => {
            update(() => emptyState())
            setResult(null)
            setConfirmation(null)
            setNotice('Progres sudah direset.')
          } })}>Reset progres</button>
        </div>
      </footer>}
    </main>
    <dialog ref={modal} onCancel={() => setConfirmation(null)} aria-labelledby="dialog-title">
      <h2 id="dialog-title">Konfirmasi</h2>
      <p>{confirmation?.text}</p>
      <div className="controls">
        <button autoFocus className="soft" onClick={() => setConfirmation(null)}>Batal</button>
        <button className="primary" onClick={confirmation?.action}>Lanjutkan</button>
      </div>
    </dialog>
  </div>
}

function Dashboard({ first, attempts, history, firstExam, practiceView, examView, openResult }: {
  first: ReadonlyMap<string, Attempt>; attempts: readonly Attempt[]; history: Session[]; firstExam?: Session
  practiceView: () => void; examView: () => void; openResult: (s: Session) => void
}) {
  const values = [...first.values()]
  const correct = values.filter(a => a.correct).length
  const hard = values.filter(a => ['H', 'V'].includes(lookup.get(a.questionId)!.difficulty))
  const hardCorrect = hard.filter(a => a.correct).length
  const areas = chapters.map(chapter => {
    const chapterAttempts = values.filter(a => lookup.get(a.questionId)?.chapter === chapter.id)
    const right = chapterAttempts.filter(a => a.correct).length
    return { ...chapter, count: chapterAttempts.length, right }
  })
  const firstExamScore = firstExam ? grade(firstExam, lookup) : null
  const worst = areas.filter(a => a.count >= 5).sort((a, b) => a.right / a.count - b.right / b.count)[0]
  const isReady = first.size === practice.length && correct / first.size >= 0.9 &&
    hardCorrect / hard.length >= 0.85 && areas.every(a => a.right / a.count >= 0.85) &&
    (firstExamScore?.percentage ?? 0) >= 90
  const totalMistakes = attempts.filter(a => !a.correct).length
  const uniqueCorrect = new Set(attempts.filter(a => a.correct && lookup.get(a.questionId)?.bank === 'practice').map(a => a.questionId)).size

  return <>
    <section className="hero">
      <div>
        <p className="eyebrow">Persiapan UAS</p>
        <h1>Analisis Spasial<br />Kebumian</h1>
        <p>7 bab, 210 soal latihan, dan 35 soal simulasi akhir.</p>
        <div className="controls">
          <button className="primary" onClick={practiceView}>Pilih latihan <span aria-hidden="true">↗</span></button>
          <button className="soft" onClick={examView}>Simulasi UAS</button>
        </div>
      </div>
      <div className="hero-progress">
        <span>Cakupan latihan</span><strong>{Math.round(first.size / practice.length * 100)}%</strong>
        <progress value={first.size} max={practice.length} aria-label="Cakupan soal latihan" />
        <small>{first.size} dari {practice.length} soal sudah dicoba</small>
      </div>
    </section>
    <div className="metrics">
      <article className="panel metric"><span>Akurasi percobaan pertama</span><strong>{pct(correct, first.size)}</strong><small>{correct} benar dari {first.size} soal</small></article>
      <article className="panel metric"><span>Soal latihan tersisa</span><strong>{practice.length - first.size}</strong><small>{uniqueCorrect} soal latihan unik pernah benar</small></article>
      <article className="panel metric"><span>Kesalahan tercatat</span><strong>{totalMistakes}</strong><small>{attempts.length} jawaban tercatat</small></article>
      <article className="panel metric"><span>Simulasi pertama</span><strong>{firstExamScore ? pct(firstExamScore.correct, firstExamScore.total) : '—'}</strong>
        <small>{firstExamScore ? `${firstExamScore.correct} dari ${firstExamScore.total} benar` : 'Belum ada hasil simulasi'}</small></article>
    </div>
    <div className="dashboard-detail">
      <section className="panel chapter-summary">
        <h2>Progres per bab</h2>
        <div className="chapter-list">
          {areas.map(a => <div key={a.id} className="chapter-row">
            <div><strong>{a.title}</strong><small>{a.count}/30 soal dicoba</small></div>
            <progress value={a.count} max={30} aria-label={`Cakupan ${a.title}`} />
            <span aria-label={`Akurasi pertama ${pct(a.right, a.count)}`}>{pct(a.right, a.count)}</span>
          </div>)}
        </div>
      </section>
      <div className="stack">
        <section className="panel insight">
          <h2>Kesiapan belajar</h2>
          <strong>{first.size < 35 ? 'Data latihan masih terbatas' : isReady ? 'Indikasi kesiapan tinggi' :
            first.size === practice.length && correct / first.size >= 0.85 ? 'Cukup siap' : 'Perlu penguatan'}</strong>
          <p>{worst ? `Fokus: ${worst.title}, akurasi pertama ${pct(worst.right, worst.count)}.` : 'Kerjakan minimal lima soal di satu bab untuk mulai melihat fokus penguatan.'}</p>
          <small>Soal sulit dan sangat sulit: {pct(hardCorrect, hard.length)} ({hardCorrect}/{hard.length})</small>
          <details><summary>Target latihan</summary><p>Seluruh soal latihan dicoba. Akurasi percobaan pertama 85% per bab, 90% keseluruhan, 85% untuk soal sulit, dan 90% pada simulasi pertama.</p></details>
        </section>
        <section className="panel">
          <h2>Riwayat sesi</h2>
          {!history.length ? <p className="muted">Belum ada sesi yang dikumpulkan.</p> : <ul className="history">
            {history.slice(-6).reverse().map(s => {
              const score = grade(s, lookup)
              return <li key={s.id}><button className="link" onClick={() => openResult(s)}>{s.title}</button><span>{score.correct}/{score.total}</span></li>
            })}
          </ul>}
          {history.length > 1 && <details><summary>Statistik sesi</summary>
            {(['chapter', 'mixed', 'weakness', 'retry', 'exam'] as Mode[]).map(mode => {
              const sessions = history.filter(s => s.mode === mode)
              if (!sessions.length) return null
              const scores = sessions.map(s => Math.round(grade(s, lookup).percentage))
              return <p key={mode}>{modeNames[mode]} · {scores.length} sesi · awal {scores[0]}% · terbaru {scores.at(-1)}% · terbaik {Math.max(...scores)}%</p>
            })}
          </details>}
        </section>
      </div>
    </div>
  </>
}

function Explanation({ question, selected, order }: { question: Question; selected?: string; order?: string[] }) {
  const correct = question.options.find(option => option.id === question.correctId)!
  const chosen = question.options.find(option => option.id === selected)
  const ordered = order?.map(id => question.options.find(o => o.id === id)!) ?? question.options
  return <section className="explanation" aria-label="Pembahasan">
    <h3>{chosen ? chosen.id === correct.id ? 'Jawaban benar' : 'Jawaban perlu ditinjau' : 'Belum dijawab'}</h3>
    {chosen && chosen.id !== correct.id && <div>
      <p>Pilihanmu <strong lang={question.language}>{chosen.text}</strong></p>
      <p>{chosen.explanation}</p>
    </div>}
    <p>Jawaban tepat <strong>{correct.text}</strong></p>
    <p>{question.explanation}</p>
    <details>
      <summary>Pembahasan setiap opsi</summary>
      <ol type="A">{ordered.map(option => <li key={option.id}>
        <strong lang={question.language}>{option.text}{option.id === correct.id && ' ✓'}</strong>
        <p>{option.explanation}</p>
      </li>)}</ol>
    </details>
    <p className="source">Konsep {question.subtopic} · ASK merge UAS_compressed.pdf, hlm. {question.references.replaceAll(';', ', ')}</p>
  </section>
}

function QuestionTimer({ sessionId, questionId, locked, stored, read }: {
  sessionId: string; questionId: string; locked: boolean; stored: number
  read: (sessionId: string, questionId: string) => number
}) {
  const [seconds, setSeconds] = useState(() => Math.floor(stored / 1000))
  useEffect(() => {
    if (locked) return
    const tick = () => setSeconds(Math.floor(read(sessionId, questionId) / 1000))
    tick()
    const id = window.setInterval(tick, 250)
    return () => clearInterval(id)
  }, [sessionId, questionId, locked, read])
  return <span className="question-timer" role="timer" aria-label="Waktu soal" aria-live="off">
    <span>Waktu soal</span><strong>{duration(locked ? Math.floor(stored / 1000) : seconds)}</strong>
  </span>
}

function Quiz({ session, now, first, bookmarks, readQuestionClock, onBookmark, onPick, onLock, onMove, onFlag, onSubmit }: {
  session: Session; now: number; first: ReadonlyMap<string, Attempt>; bookmarks: string[]
  readQuestionClock: (sessionId: string, questionId: string) => number
  onBookmark: (id: string) => void; onPick: (id: string, answer: { optionId: string; confidence?: Confidence }) => void
  onLock: (id: string) => void; onMove: (index: number) => void; onFlag: (id: string) => void; onSubmit: () => void
}) {
  const item = session.items[session.index]
  const question = lookup.get(item.questionId)!
  const answer = session.answers[question.id]
  const locked = session.locked.includes(question.id)
  const isExam = session.mode === 'exam'
  const [confidenceDrafts, setConfidenceDrafts] = useState<Record<string, Confidence | undefined>>({})
  const confidence = answer?.confidence ?? confidenceDrafts[question.id]
  const bookmarked = bookmarks.includes(question.id)
  const answered = isExam ? Object.keys(session.answers).length : session.locked.length
  const questionHeading = useRef<HTMLHeadingElement>(null)

  function choose(optionId: string) {
    if (locked) return
    onPick(question.id, { optionId, confidence })
  }

  useEffect(() => {
    const heading = questionHeading.current
    if (!heading) return
    heading.focus({ preventScroll: true })
    const rect = heading.getBoundingClientRect()
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      heading.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'auto' : 'smooth' })
    }
  }, [question.id])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || document.querySelector('dialog[open]') ||
        event.target instanceof HTMLElement && event.target.closest('input, select, textarea, button, summary, a')) return
      const option = item.options[Number(event.key) - 1]
      if (option && '1234'.includes(event.key)) { event.preventDefault(); choose(option) }
      if (event.key === 'ArrowRight' && session.index < session.items.length - 1) { event.preventDefault(); onMove(session.index + 1) }
      if (event.key === 'ArrowLeft' && session.index > 0) { event.preventDefault(); onMove(session.index - 1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return <>
    <div className="quiz-head">
      <div><p className="eyebrow">{modeNames[session.mode]}</p><h1>{session.title}</h1></div>
      {session.deadline !== null && <output className="timer" aria-label="Sisa waktu">{duration(Math.max(0, Math.ceil((session.deadline - now) / 1000)))}</output>}
    </div>
    <div className="quiz-grid">
      <section className="panel question-panel" key={question.id}>
        <div className="question-meta">
          <span>Soal {session.index + 1} / {session.items.length}</span>
          {!isExam && <span>{difficultyNames[question.difficulty]}{first.has(question.id) && !locked ? ' · Pernah dicoba' : ''}</span>}
          <QuestionTimer sessionId={session.id} questionId={question.id} locked={locked}
            stored={session.questionTimes?.[question.id] ?? 0} read={readQuestionClock} />
          <button className="link mark" aria-pressed={isExam ? session.flags.includes(question.id) : bookmarked}
            onClick={() => isExam ? onFlag(question.id) : onBookmark(question.id)}>
            {isExam ? session.flags.includes(question.id) ? 'Bertanda ⚑' : 'Tandai ⚐' : bookmarked ? 'Tersimpan ★' : 'Simpan ☆'}
          </button>
        </div>
        <h2 tabIndex={-1} ref={questionHeading} lang={question.language}>{question.stem}</h2>
        {figures[question.id] && <QuestionFigure figure={figures[question.id]} language={question.language} />}
        <fieldset className="options" lang={question.language}>
          <legend className="sr-only">{question.language === 'en' ? 'Choose one answer' : 'Pilih satu jawaban'}</legend>
          {item.options.map((id, index) => {
            const option = question.options.find(o => o.id === id)!
            const feedback = locked ? id === question.correctId ? 'correct' : id === answer?.optionId ? 'incorrect' : '' : ''
            return <label className={`option ${feedback}`} key={id}>
              <input type="radio" name={question.id} checked={id === answer?.optionId} disabled={locked} onChange={() => choose(id)} />
              <span className="letter">{letters[index]}</span><span>{option.text}</span>
              {feedback && <span className="feedback-icon" aria-label={feedback === 'correct' ? 'Benar' : 'Salah'}>{feedback === 'correct' ? '✓' : '×'}</span>}
            </label>
          })}
        </fieldset>
        {!isExam && !locked && <div className="controls answer-actions">
          <label>Keyakinan <select value={confidence ?? ''} onChange={event => {
            const level = (event.target.value || undefined) as Confidence | undefined
            setConfidenceDrafts(old => ({ ...old, [question.id]: level }))
            if (answer) onPick(question.id, { ...answer, confidence: level })
          }}>
            <option value="">Opsional</option>
            {Object.entries(confidenceNames).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
          </select></label>
          <button className="primary" disabled={!answer} onClick={() => onLock(question.id)}>Kunci jawaban</button>
        </div>}
        {locked && !isExam && <Explanation question={question} selected={answer?.optionId} order={item.options} />}
        <div className="step-controls">
          <button className="soft" disabled={session.index === 0} onClick={() => onMove(session.index - 1)}>← Sebelumnya</button>
          {session.index < session.items.length - 1
            ? <button className="soft" onClick={() => onMove(session.index + 1)}>Berikutnya →</button>
            : <button className="primary" onClick={onSubmit}>Kumpulkan sesi</button>}
        </div>
      </section>
      <aside className="panel quiz-nav" aria-label="Navigasi soal">
        <h2>Progres sesi</h2>
        <p>{answered} / {session.items.length} {isExam ? 'dipilih' : 'dikunci'}</p>
        <progress aria-label="Soal yang sudah dijawab" value={answered} max={session.items.length} />
        <div className="number-grid">
          {session.items.map((entry, index) => {
            const done = isExam ? Boolean(session.answers[entry.questionId]) : session.locked.includes(entry.questionId)
            const flag = session.flags.includes(entry.questionId)
            return <button key={entry.questionId} aria-label={`Soal ${index + 1}${done ? ', terjawab' : ''}${flag ? ', ditandai' : ''}`}
              className={done ? 'done' : ''} aria-current={index === session.index ? 'step' : undefined}
              onClick={() => onMove(index)}>{index + 1}{flag && <sup aria-hidden="true">•</sup>}</button>
          })}
        </div>
        <button className="soft full" onClick={onSubmit}>Kumpulkan sesi</button>
        <small>Pintasan 1–4 dan ← → tersedia saat fokus berada di luar kontrol.</small>
      </aside>
    </div>
  </>
}

function Result({ session, firstExam, onBookmark, onReview, bookmarks, goHome }: {
  session: Session; firstExam?: Session; onBookmark: (id: string) => void; onReview: (id: string) => void
  bookmarks: string[]; goHome: () => void
}) {
  const scores = grade(session, lookup)
  return <>
    <div className="quiz-head">
      <div><p className="eyebrow">{session.mode === 'exam' && firstExam?.id !== session.id ? 'Pengulangan simulasi' : 'Hasil sesi'}</p><h1>{session.title}</h1></div>
      <button className="soft" onClick={goHome}>Ringkasan</button>
    </div>
    <section className="metrics">
      <article className="panel metric"><span>{session.mode === 'exam' ? 'Skor' : 'Akurasi jawaban'}</span>
        <strong>{pct(scores.correct, session.mode === 'exam' ? scores.total : scores.correct + scores.wrong)}</strong>
        <small>{scores.correct + scores.wrong}/{scores.total} selesai</small></article>
      <article className="panel metric"><span>Benar</span><strong>{scores.correct}</strong></article>
      <article className="panel metric"><span>Salah</span><strong>{scores.wrong}</strong></article>
      <article className="panel metric"><span>Kosong</span><strong>{scores.unanswered}</strong></article>
    </section>
    <section className="panel study-panel">
      <h2>Hasil per bab</h2>
      <ul className="history">{chapters.flatMap(chapter => {
        const ids = session.items.filter(item => lookup.get(item.questionId)?.chapter === chapter.id).map(item => item.questionId)
        if (!ids.length) return []
        const answered = ids.filter(id => session.locked.includes(id))
        const correct = answered.filter(id => session.answers[id]?.optionId === lookup.get(id)?.correctId).length
        return [<li key={chapter.id}><span>{chapter.title}</span><span>{correct}/{ids.length} benar</span></li>]
      })}</ul>
    </section>
    <section className="panel study-panel">
      <h2>Pembahasan sesi</h2>
      {session.items.map((entry, index) => {
        if (session.mode !== 'exam' && !session.locked.includes(entry.questionId)) return null
        const q = lookup.get(entry.questionId)!
        const time = session.questionTimes?.[q.id]
        return <details className="review-item" key={q.id} onToggle={event => { if (event.currentTarget.open) onReview(q.id) }}>
          <summary>{index + 1}. {q.stem}{time !== undefined && <span className="review-time">Waktu soal {duration(Math.floor(time / 1000))}</span>}</summary>
          {figures[q.id] && <QuestionFigure figure={figures[q.id]} language={q.language} />}
          <Explanation question={q} selected={session.locked.includes(q.id) ? session.answers[q.id]?.optionId : undefined} order={entry.options} />
          <button className="soft" onClick={() => onBookmark(q.id)}>{bookmarks.includes(q.id) ? 'Hapus penanda' : 'Simpan penanda'}</button>
        </details>
      })}
      {session.mode !== 'exam' && !session.locked.length && <p className="muted">Belum ada jawaban yang dikunci.</p>}
    </section>
  </>
}

function Review({ state, kind, onReview, onBookmark, retry }: {
  state: State; kind: 'review' | 'saved'; onReview: (id: string) => void
  onBookmark: (id: string) => void; retry: (q: Question) => void
}) {
  const [chapter, setChapter] = useState('')
  const [topic, setTopic] = useState('')
  const [level, setLevel] = useState('')
  const [confidence, setConfidence] = useState('')
  const mistakes = Map.groupBy(state.attempts.filter(a => !a.correct), a => a.questionId)
  const source = kind === 'review' ? [...mistakes.keys()] : state.bookmarks
  const questions = source.map(id => lookup.get(id)!).filter(q =>
    q && (q.bank === 'practice' || state.history.some(s => s.mode === 'exam' && s.items.some(entry => entry.questionId === q.id))))
  const topics = [...new Set(questions.filter(q => !chapter || q.chapter === Number(chapter)).map(q => q.subtopic))].sort()
  const shown = questions.filter(q => (!chapter || q.chapter === Number(chapter)) &&
    (!topic || q.subtopic === topic) && (!level || q.difficulty === level) &&
    (!confidence || mistakes.get(q.id)?.some(a => (a.confidence ?? 'unset') === confidence)))

  return <>
    <h1>{kind === 'review' ? 'Review kesalahan' : 'Penanda'}</h1>
    <section className="panel study-panel">
      {kind === 'review' && <div className="controls filters">
        <label>Bab <select value={chapter} onChange={e => { setChapter(e.target.value); setTopic('') }}>
          <option value="">Semua</option>{chapters.map(c => <option value={c.id} key={c.id}>{c.title}</option>)}
        </select></label>
        <label>Konsep <select value={topic} onChange={e => setTopic(e.target.value)}>
          <option value="">Semua</option>{topics.map(t => <option key={t}>{t}</option>)}
        </select></label>
        <label>Kesulitan <select value={level} onChange={e => setLevel(e.target.value)}>
          <option value="">Semua</option>{Object.keys(difficultyNames).map(d => <option value={d} key={d}>{difficultyNames[d as Difficulty]}</option>)}
        </select></label>
        <label>Keyakinan <select value={confidence} onChange={e => setConfidence(e.target.value)}>
          <option value="">Semua</option><option value="unset">Tanpa isian</option>
          {Object.entries(confidenceNames).map(([id, text]) => <option value={id} key={id}>{text}</option>)}
        </select></label>
      </div>}
      {!shown.length && <p className="muted">{questions.length ? 'Tidak ada soal yang cocok dengan filter.' : kind === 'review'
        ? 'Kesalahan akan muncul setelah jawaban dinilai.' : 'Soal yang kamu simpan akan muncul di sini.'}</p>}
      {shown.map(q => {
        const attempts = state.attempts.filter(a => a.questionId === q.id)
        const errors = mistakes.get(q.id) ?? []
        const last = attempts.at(-1)
        const lastError = errors.at(-1)
        const testedOther = lastError && state.attempts.some(a =>
          a.questionId !== q.id && a.at > lastError.at && a.correct &&
          lookup.get(a.questionId)?.chapter === q.chapter && lookup.get(a.questionId)?.subtopic === q.subtopic)
        return <details className="review-item" key={q.id} onToggle={event => { if (event.currentTarget.open) onReview(q.id) }}>
          <summary lang={q.language}>{q.stem}</summary>
          <p className="muted">Bab {q.chapter} · {errors.length} kali salah · {state.reviewed.includes(q.id) ? 'Ditinjau' : 'Belum ditinjau'}
            {errors.length ? ` · ${last?.correct ? 'Uji ulang benar' : 'Jawaban terakhir salah'} · ${testedOther ? 'Soal lain satu konsep telah dijawab benar' : 'Belum benar pada soal lain satu konsep'}` : ''}
          </p>
          {figures[q.id] && <QuestionFigure figure={figures[q.id]} language={q.language} />}
          <Explanation question={q} selected={(kind === 'review' ? lastError : last)?.optionId} />
          <div className="controls">
            {q.bank === 'practice' && <button className="primary" onClick={() => retry(q)}>Kerjakan ulang</button>}
            <button className="soft" onClick={() => onBookmark(q.id)}>{state.bookmarks.includes(q.id) ? 'Hapus penanda' : 'Simpan penanda'}</button>
          </div>
        </details>
      })}
    </section>
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
