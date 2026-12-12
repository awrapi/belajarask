export const chapters = [
  { id: 1, title: 'Pemodelan Spasial', pages: [1, 17], lecturer: 'I Putu Santikayasa' },
  { id: 2, title: 'Spatial Autocorrelation', pages: [18, 55], lecturer: 'I Putu Santikayasa' },
  { id: 3, title: 'Kualitas Data Spasial', pages: [56, 90], lecturer: 'Bambang Dwi Dasanto' },
  { id: 4, title: 'Statistik Spasial I', pages: [91, 110], lecturer: 'Bambang Dwi Dasanto' },
  { id: 5, title: 'Statistik Spasial II', pages: [111, 129], lecturer: 'Bambang Dwi Dasanto' },
  { id: 6, title: 'Hidrologi dan HEC-HMS', pages: [130, 185], lecturer: 'I Putu Santikayasa' },
  { id: 7, title: 'Risiko Perubahan Iklim', pages: [186, 231], lecturer: 'I Putu Santikayasa' },
] as const

const english: Record<number, number[]> = {
  1: [2, 6, 9, 11, 13, 19, 20, 26, 28, 32, 35],
  2: [2, 5, 7, 10, 14, 18, 20, 23, 25, 28, 31, 34],
  3: [2, 4, 7, 9, 11, 16, 18, 22, 26, 29, 30, 33, 35],
  4: [2, 4, 7, 10, 14, 17, 19, 25, 28, 30, 32, 35],
  5: [2, 4, 6, 10, 14, 17, 19, 24, 27, 29, 32, 35],
  6: [1, 4, 7, 10, 13, 17, 19, 21, 25, 27, 30, 32, 35],
  7: [2, 4, 7, 9, 12, 14, 18, 20, 26, 28, 32, 35],
}

export const difficultyNames = { E: 'Dasar', M: 'Menengah', H: 'Sulit', V: 'Sangat sulit' } as const
export type Difficulty = keyof typeof difficultyNames
export type Bank = 'practice' | 'holdout'
export type Option = { id: string; text: string; explanation: string }
export type Question = {
  id: string
  chapter: number
  subtopic: string
  tags: string[]
  bank: Bank
  language: 'id' | 'en'
  difficulty: Difficulty
  bloom: number
  stem: string
  options: Option[]
  correctId: string
  explanation: string
  references: string
}

export function parseChapter(source: string, feedback: string, chapter: number, bank: Bank): Question[] {
  const lines = source.trim().split(/\r?\n/)
  const notes = feedback.trim().split(/\r?\n/)
  if (notes.length !== 35 || lines.length !== (bank === 'practice' ? 30 : 5)) {
    throw new Error(`Jumlah soal atau pembahasan keliru untuk bab ${chapter}`)
  }
  return lines.map((line, index) => {
    const fields = line.split('|').map(field => field.trim())
    const [references, subtopic, level, stem, correct, ...rest] = fields
    const [first, second, third, explanation] = rest
    const fullIndex = index + (bank === 'practice' ? 0 : 30)
    const reasons = notes[fullIndex].split('|').map(note => note.trim())
    const id = `ASK-${chapter}-${bank === 'practice' ? 'P' : 'U'}${String(index + 1).padStart(2, '0')}`
    if (fields.length !== 9 || fields.some(field => !field) || !/^[EMHV][1-5]$/.test(level) ||
      reasons.length !== 3 || reasons.some(reason => !reason)) {
      throw new Error(`Format soal atau pembahasan keliru: ${id}`)
    }
    const options = [correct, first, second, third].map((text, position) => ({
      id: `o${position + 1}`, text, explanation: position === 0 ? explanation : reasons[position - 1],
    }))
    // Stable IDs travel with option text. Both question and option order shuffle per session.
    return {
      id, chapter, bank, references, subtopic, tags: [subtopic],
      difficulty: level[0] as Difficulty, bloom: Number(level[1]),
      language: english[chapter].includes(fullIndex + 1) ? 'en' : 'id',
      stem, options, correctId: options[0].id, explanation,
    }
  })
}
