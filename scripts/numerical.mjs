// Fixtures transcribe the scenario inputs independently from the keyed answers.
const sum = values => values.reduce((a, b) => a + b, 0)
const dot = (a, b) => sum(a.map((x, i) => x * b[i]))
const round = (x, digits = 0) => Number(x.toFixed(digits))
const logistic = z => 1 / (1 + Math.exp(-z))
const odds = p => p / (1 - p)
const semivariance = differences => sum(differences.map(d => d ** 2)) / (2 * differences.length)
const rankProbability = (m, n) => m / (n + 1)
const weighted = (scores, weights) => dot(scores, weights) / sum(weights)

function indices(x, edges) {
  const mean = sum(x) / x.length
  const z = x.map(value => value - mean)
  const s0 = 2 * edges.length
  const varianceSum = dot(z, z)
  return {
    moran: (x.length / s0) * (2 * sum(edges.map(([i, j]) => z[i] * z[j]))) / varianceSum,
    geary: ((x.length - 1) / (2 * s0)) * (2 * sum(edges.map(([i, j]) => (x[i] - x[j]) ** 2))) / varianceSum,
  }
}

function matrix(rows, orientation) {
  const row = rows.map(sum)
  const column = rows[0].map((_, j) => sum(rows.map(r => r[j])))
  const total = sum(row)
  const diagonal = rows.map((r, i) => r[i])
  const agreement = sum(diagonal) / total
  const expectation = dot(row, column) / total ** 2
  const reference = orientation === 'reference-rows' ? row : column
  const map = orientation === 'reference-rows' ? column : row
  return {
    agreement, kappa: expectation === 1 ? null : (agreement - expectation) / (1 - expectation),
    producer: diagonal.map((x, i) => x / reference[i]),
    user: diagonal.map((x, i) => x / map[i]),
  }
}

// Each entry supplies the recomputation and the numbers expected in the answer.
export const numerical = {
  'ASK-1-P08': () => [[0.9, 0.3], [0.5, 0.8]].map(values => round(weighted(values, [0.75, 0.25]), 3)),
  'ASK-1-P10': () => [round((0.2 / 0.4) * (0.8 / 1) * 100)],
  'ASK-1-P18': () => [round((0.8 - 0.3) / ((0.9 - 0.5) + (0.8 - 0.3)), 3)],
  'ASK-1-P21': () => [round((1 - 0.2) * (1 - 0.15), 2)],
  'ASK-1-P30': () => [50 / (100 / 10)],
  'ASK-1-U03': () => [dot([2, 8], [30, 10]), weighted([30, 10], [2, 8])],
  'ASK-2-P06': () => [-1 / (11 - 1)],
  'ASK-2-P08': () => [semivariance([2, 6])],
  'ASK-2-P09': () => {
    const distances = [1.8, 2, 2.4, 4.1]
    return [distances.filter(d => d <= 2).length, distances.filter(d => d > 2 && d <= 4).length, distances.filter(d => d > 4).length]
  },
  'ASK-2-P13': () => [indices([0, 1, 2], [[0, 1], [1, 2]]).moran],
  'ASK-2-P15': () => [indices([0, 2, 0, 2], [[0, 1], [1, 2], [2, 3]]).geary],
  'ASK-2-P17': () => [weighted([4, 12], [2, 6])],
  'ASK-2-P26': () => [1 / 4, 1 / 1],
  'ASK-2-P29': () => [8 - 2, 2 / 8 * 100],
  'ASK-2-U01': () => [round(semivariance([3 - 5, 4 - 7, 2 - 3]), 2)],
  'ASK-3-P05': () => [0.3 * 25000 / 1000],
  'ASK-3-P06': () => [40000 / 2000],
  'ASK-3-P10': () => [round(matrix([[36, 9], [4, 51]], 'map-rows').agreement * 100)],
  'ASK-3-P11': () => [round(matrix([[45, 5], [15, 35]], 'reference-rows').producer[0] * 100)],
  'ASK-3-P12': () => [64 / 80 * 100],
  'ASK-3-P14': () => [round(matrix([[35, 5], [15, 45]], 'map-rows').kappa, 2)],
  'ASK-3-P15': () => {
    const expected = dot([80, 20], [70, 30]) / 100 ** 2
    return [round((78 / 100 - expected) / (1 - expected), 2)]
  },
  'ASK-3-P16': () => {
    const result = matrix([[108, 12], [0, 0]], 'map-rows')
    return [round(result.agreement * 100), result.kappa]
  },
  'ASK-3-P17': () => [round((1 - matrix([[18, 12], [2, 68]], 'reference-rows').producer[0]) * 100)],
  'ASK-3-P28': () => [0.3 * 50000 / 1000],
  'ASK-3-P30': () => [round(weighted([80, 50], [10, 90]))],
  'ASK-3-U01': () => [0.5 * 60000 / 1000],
  'ASK-3-U02': () => [round(matrix([[60, 15], [20, 105]], 'map-rows').user[0] * 100)],
  'ASK-3-U03': () => [0.8, 0.5].map(expected => round((0.9 - expected) / (1 - expected), 2)),
  'ASK-4-P06': () => [sum([4, 1, 0, 7, 3, 2].slice(-3))],
  'ASK-4-P07': () => [1.5 * (20 - 12)],
  'ASK-4-P08': () => [1 - 64 / 160],
  'ASK-4-P09': () => [rankProbability(4, 39) * 100, 1 / rankProbability(4, 39)],
  'ASK-4-P11': () => [round(1 - 0.96, 2)],
  'ASK-4-P15': () => [round((-0.8) ** 2, 2)],
  'ASK-4-P17': () => [[180, 160, 150, 130, 110][(5 + 1) / 3 - 1]],
  'ASK-4-P18': () => [round((1 - (1 - 0.1) ** 3) * 100, 1)],
  'ASK-4-P26': () => [1 - 125 / 100],
  'ASK-4-P27': () => [rankProbability(2, 19) * 100],
  'ASK-4-U01': () => [2 + 0.8 * sum([12, 4, 0, 9])],
  'ASK-4-U02': () => [round((1 - rankProbability(3, 29)) ** 2 * 100)],
  'ASK-4-U03': () => [100 - 60, 80 - 60],
  'ASK-5-P04': () => [logistic(0)],
  'ASK-5-P05': () => [round(odds(0.8), 2)],
  'ASK-5-P09': () => [logistic(Math.log(3))],
  'ASK-5-P13': () => [round(Math.exp(-0.004 * 250), 3)],
  'ASK-5-P14': () => [logistic(-2 + 0.002 * 2000 - 0.005 * 400)],
  'ASK-5-P16': () => [20 / sum([70, 20, 10]) * 100],
  'ASK-5-U01': () => [round(Math.log(odds(0.2)), 3)],
  'ASK-5-U02': () => [-0.006 * 1000],
  'ASK-5-U03': () => [15 + 15],
  'ASK-5-U04': () => [180 / 300 * 100, 180 / 500 * 100],
  'ASK-6-P06': () => [20 - 5 - 4 * (1 - 5 / 20)],
  'ASK-6-P07': () => [Math.max(...[0, 4, 6, 2, 0].map(x => 2 * x))],
  'ASK-6-P11': () => [(50 - 30) * 10 * 60],
  'ASK-6-P12': () => [weighted([50, 20], [0.7, 0.3])],
  'ASK-6-P14': () => [10 + 14 + 2 * 1800 / 600 - 8],
  'ASK-6-P15': () => {
    const uh = [0, 3, 5, 2, 0]
    return [dot([2, 1], [uh[2], uh[1]])]
  },
  'ASK-6-P16': () => [Math.max(...[8, 16, 10].map((v, i) => v + [12, 9, 20][i]))],
  'ASK-6-P21': () => [80 - 24],
  'ASK-6-P23': () => [sum([10, 10, 10])],
  'ASK-6-P28': () => [((20 + 32) / 2 - (15 + 25) / 2) * 300],
  'ASK-6-U01': () => [35 + 8],
  'ASK-6-U02': () => [25000 - 23000],
  'ASK-7-P07': () => [(30 - 10) / (50 - 10)],
  'ASK-7-P08': () => [1 - 0.75],
  'ASK-7-P09': () => [90000 - 112000],
  'ASK-7-P11': () => [0.6 * 0.4],
  'ASK-7-P12': () => [weighted([0.2, 0.4, 0.8], [0.25, 0.25, 0.5])],
  'ASK-7-P18': () => [sum([0, 0.9, 0.6]) / 3, 0 * 0.9 * 0.6],
  'ASK-7-P21': () => [100 - 80, 80 - 110, sum([100, 80]) - sum([80, 110])],
  'ASK-7-P25': () => [round(0.8 * (0.6 - 0.2) / ((0.9 - 0.5) + (0.6 - 0.2)), 2)],
  'ASK-7-P27': () => [-sum([60, -20, -20].filter(x => x < 0))],
  'ASK-7-U01': () => [72 - sum([40, 25, 15])],
  'ASK-7-U02': () => [0.4 * (0.75 - 0.25)],
  'ASK-7-U04': () => [0.8 * 0.7, 0.7 * 0.75],
}

export function numericTokens(text, lang) {
  // Strip power notation from units before checking the keyed quantities.
  const stripped = text.replace(/[²³]/g, '').replaceAll('−', '-')
  const pattern = lang === 'id' ? /[+-]?\d+(?:\.\d{3})*(?:,\d+)?/g : /[+-]?\d+(?:,\d{3})*(?:\.\d+)?/g
  return (stripped.match(pattern) ?? []).map(token => Number(lang === 'id' ? token.replaceAll('.', '').replace(',', '.') : token.replaceAll(',', '')))
}
