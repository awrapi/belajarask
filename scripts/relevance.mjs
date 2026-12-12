import { chapters } from '../src/catalog.ts'

// 0–4 in rubric order: source emphasis, competence, worked math, case
// application, misconceptions, cross-topic transfer. Anchors are in the blueprint.
const rubric = [
  { model: [4, 4, 1, 4, 4, 4], cartographic: [4, 4, 1, 4, 3, 4], buffer: [3, 3, 1, 4, 3, 3],
    overlay: [4, 4, 3, 4, 4, 4], criterion: [4, 4, 3, 4, 4, 4], rank: [4, 3, 3, 4, 4, 4],
    bobot: [4, 4, 4, 4, 4, 4], RUSLE: [3, 4, 4, 4, 4, 4], dinamika: [3, 4, 1, 4, 4, 4],
    CA: [4, 4, 3, 4, 4, 4], ABM: [3, 3, 1, 4, 3, 3] },
  { dasar: [4, 4, 1, 3, 4, 4], lokal: [3, 4, 1, 4, 4, 3], variogram: [4, 4, 4, 4, 4, 4],
    pola: [4, 4, 3, 4, 4, 3], bobot: [4, 4, 4, 4, 4, 4], Moran: [4, 4, 4, 4, 4, 4],
    Geary: [4, 4, 4, 4, 4, 3], semivarians: [4, 4, 4, 4, 4, 4], lag: [4, 3, 3, 4, 3, 3],
    range: [4, 4, 3, 4, 4, 3], nugget: [4, 4, 3, 4, 4, 3], stasioneritas: [3, 4, 2, 4, 4, 4],
    anisotropi: [3, 4, 2, 4, 4, 4], residual: [4, 4, 2, 4, 4, 4], Ripley: [2, 3, 3, 3, 3, 3] },
  { lineage: [4, 4, 1, 4, 4, 4], kelengkapan: [3, 4, 2, 4, 4, 4], topologi: [3, 4, 1, 4, 4, 4],
    posisi: [4, 4, 3, 4, 4, 4], skala: [4, 4, 4, 4, 4, 4], resolusi: [3, 4, 2, 4, 4, 4],
    waktu: [3, 4, 1, 4, 4, 4], matrix: [4, 4, 4, 4, 4, 4], Kappa: [4, 4, 4, 4, 4, 3], input: [4, 4, 1, 4, 4, 4] },
  { 'skala data': [3, 4, 2, 4, 4, 4], deskriptif: [3, 3, 3, 3, 3, 3], regresi: [4, 4, 4, 4, 4, 4],
    'hujan efektif': [4, 4, 4, 4, 4, 4], R2: [4, 4, 4, 4, 4, 4], Weibull: [4, 4, 4, 4, 4, 4],
    distribusi: [4, 4, 4, 4, 4, 3], plotting: [4, 4, 3, 4, 4, 4], residual: [3, 4, 2, 4, 4, 4] },
  { 'jenis model': [4, 4, 2, 4, 4, 3], odds: [4, 4, 4, 4, 4, 3], transisi: [4, 4, 4, 4, 4, 4],
    logit: [4, 4, 4, 4, 4, 4], koefisien: [4, 4, 4, 4, 4, 4], prediktor: [4, 4, 2, 4, 4, 4],
    pipeline: [4, 4, 2, 4, 4, 4], probabilitas: [4, 4, 4, 4, 4, 4], validasi: [4, 4, 3, 4, 4, 4] },
  { komponen: [4, 4, 1, 4, 4, 4], elemen: [4, 4, 2, 4, 4, 4], UH: [4, 4, 4, 4, 4, 4],
    loss: [4, 4, 4, 4, 4, 4], Clark: [4, 4, 3, 4, 4, 4], baseflow: [3, 4, 3, 4, 4, 4],
    routing: [4, 4, 4, 4, 4, 4], waduk: [3, 4, 4, 4, 4, 4], hujan: [4, 4, 3, 4, 4, 4],
    'Modified Puls': [4, 4, 4, 4, 4, 4], kontrol: [4, 4, 2, 4, 4, 4], kalibrasi: [4, 4, 3, 4, 4, 4],
    diversion: [3, 3, 3, 4, 3, 3], DSS: [3, 3, 2, 3, 3, 2], limitasi: [3, 4, 1, 4, 4, 4] },
  { AR5: [4, 4, 2, 4, 4, 4], kerentanan: [4, 4, 2, 4, 4, 4], 'impact chain': [4, 4, 2, 4, 4, 4],
    AR4: [4, 4, 1, 3, 4, 3], adaptasi: [4, 4, 1, 4, 4, 4], normalisasi: [4, 4, 4, 4, 4, 4],
    'water status': [4, 4, 4, 4, 4, 4], paparan: [4, 4, 2, 4, 4, 4], agregasi: [4, 4, 4, 4, 4, 4],
    indikator: [4, 4, 3, 4, 4, 4], komunikasi: [3, 3, 2, 4, 4, 3], monitoring: [2, 3, 1, 4, 4, 4] },
]

export function relevance(question) {
  const chapter = chapters[question.chapter - 1]
  const vector = rubric[question.chapter - 1][question.subtopic].slice()
  if (question.references.split(';').some(range => {
    const page = Number(range.split('-')[0])
    return page < chapter.pages[0] || page > chapter.pages[1]
  })) vector[5] = 4
  const weights = [25, 20, 20, 15, 10, 10]
  return Math.round(vector.reduce((total, value, i) => total + value * weights[i] / 4, 0))
}
