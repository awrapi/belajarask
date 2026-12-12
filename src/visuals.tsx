import extraTables from '../data/tables.json'

export type Figure =
  | { kind: 'table'; caption: string; headers: string[]; rows: (string | number)[][] }
  | { kind: 'line'; caption: string; xLabel: string; yLabel: string; x: number[]; series: { name: string; y: number[] }[] }
  | { kind: 'grid'; caption: string; patterns: { name: string; cells: number[][] }[] }

export const figures: Record<string, Figure> = {
  ...extraTables as Record<string, Extract<Figure, { kind: 'table' }>>,
  'ASK-1-P08': { kind: 'table', caption: 'Skor kandidat', headers: ['Lokasi', 'Akses', 'Kesuburan'], rows: [['A', '0,9', '0,3'], ['B', '0,5', '0,8']] },
  'ASK-2-P04': { kind: 'grid', caption: 'Pola grid dengan kontak sisi', patterns: [
    { name: 'Grid A', cells: [[1, 0], [0, 1]] },
    { name: 'Grid B', cells: [[1, 1], [0, 0]] },
  ] },
  'ASK-2-P19': { kind: 'line', caption: 'Semivariogram A dan B', xLabel: 'Lag (km)', yLabel: 'Semivarians (ppm²)', x: [0, 1, 2, 3, 4, 5, 6], series: [{ name: 'A', y: [2, 10, 10, 10, 10, 10, 10] }, { name: 'B', y: [2, 3, 5, 7, 9, 10, 10] }] },
  'ASK-2-P20': { kind: 'line', caption: 'Directional variograms', xLabel: 'Lag (km)', yLabel: 'Semivariance (ppm²)', x: [0, 1, 2, 3, 4, 6, 8, 10], series: [{ name: 'East–west', y: [2, 3, 4, 5, 6, 8, 10, 10] }, { name: 'North–south', y: [2, 5, 8, 10, 10, 10, 10, 10] }] },
  'ASK-3-P10': { kind: 'table', caption: 'Baris peta, kolom referensi', headers: ['Peta', 'Hutan', 'Nonhutan'], rows: [['Hutan', 36, 9], ['Nonhutan', 4, 51]] },
  'ASK-3-P11': { kind: 'table', caption: 'Reference in rows, map in columns', headers: ['Reference', 'Forest', 'Other'], rows: [['Forest', 45, 5], ['Other', 15, 35]] },
  'ASK-3-P14': { kind: 'table', caption: 'Baris peta, kolom referensi', headers: ['Peta', 'Referensi A', 'Referensi B'], rows: [['A', 35, 5], ['B', 15, 45]] },
  'ASK-3-P17': { kind: 'table', caption: 'Baris referensi, kolom peta', headers: ['Referensi', 'Peta air', 'Peta darat'], rows: [['Air', 18, 12], ['Darat', 2, 68]] },
  'ASK-3-U02': { kind: 'table', caption: 'Baris peta, kolom referensi', headers: ['Peta', 'Referensi A', 'Referensi B'], rows: [['A', 60, 15], ['B', 20, 105]] },
  'ASK-4-P17': { kind: 'table', caption: 'Annual peaks', headers: ['Rank descending', 'Peak (m³/s)'], rows: [[1, 180], [2, 160], [3, 150], [4, 130], [5, 110]] },
  'ASK-5-P14': { kind: 'table', caption: 'Pixel predictors', headers: ['Predictor', 'Value', 'Coefficient'], rows: [['D', 2000, '0.002'], ['R', 400, '−0.005']] },
  'ASK-5-P16': { kind: 'table', caption: 'Transisi dari sawah tahun 2010', headers: ['Kelas awal', 'Sawah 2020', 'Urban 2020', 'Kebun 2020'], rows: [['Sawah', 70, 20, 10]] },
  'ASK-5-U03': { kind: 'table', caption: 'Tabulasi luas transisi (ha)', headers: ['Asal', 'Hutan akhir', 'Kebun akhir'], rows: [['Hutan', 45, 15], ['Kebun', 15, 25]] },
  'ASK-6-P13': { kind: 'line', caption: 'Hydrographs at the two gauges', xLabel: 'Hour', yLabel: 'Flow (m³/s)', x: [10, 11, 12, 13, 14, 15], series: [{ name: 'Upstream', y: [10, 30, 60, 28, 16, 10] }, { name: 'Downstream', y: [10, 14, 33, 45, 32, 20] }] },
  'ASK-6-P16': { kind: 'table', caption: 'Debit masuk pada tiga waktu (m³/s)', headers: ['Ruas', 'Jam 1', 'Jam 2', 'Jam 3'], rows: [['A', 8, 16, 10], ['B', 12, 9, 20]] },
  'ASK-7-P21': { kind: 'table', caption: 'Pasokan dan kebutuhan (ribu m³)', headers: ['Wilayah', 'Pasokan', 'Kebutuhan'], rows: [['West', 100, 80], ['East', 80, 110]] },
  'ASK-7-P27': { kind: 'table', caption: 'Status tiga grid pada desa (m³)', headers: ['Grid A', 'Grid B', 'Grid C'], rows: [['+60', '−20', '−20']] },
}

export function QuestionFigure({ figure, language }: { figure: Figure; language: 'id' | 'en' }) {
  if (figure.kind === 'grid') return <figure className="figure">
    <figcaption>{figure.caption}</figcaption>
    <dl className="pattern-set">{figure.patterns.map(pattern => <div key={pattern.name}>
      <dt>{pattern.name}</dt>
      <dd><table aria-label={pattern.name}><tbody>{pattern.cells.map((row, i) => <tr key={i}>
        {row.map((high, j) => <td key={j} className={`cell ${high ? 'high' : 'low'}`}>{high ? 'Tinggi' : 'Rendah'}</td>)}
      </tr>)}</tbody></table></dd>
    </div>)}</dl>
  </figure>
  if (figure.kind === 'table') {
    return <figure className="figure">
      <table>
        <caption>{figure.caption}</caption>
        <thead><tr>{figure.headers.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{figure.rows.map((row, index) => <tr key={index}>
          {row.map((value, cell) => cell === 0 && row.length > 1 && typeof value === 'string'
            ? <th scope="row" key={cell}>{value}</th>
            : <td key={cell}>{value}</td>)}
        </tr>)}</tbody>
      </table>
    </figure>
  }

  const left = 64, right = 500, top = 18, bottom = 183
  const xMin = Math.min(...figure.x), xMax = Math.max(...figure.x)
  const yMax = Math.max(...figure.series.flatMap(s => s.y))
  const xPosition = (x: number) => left + (right - left) * (x - xMin) / (xMax - xMin)
  const yPosition = (y: number) => bottom - (bottom - top) * y / yMax
  const colors = ['var(--chart-a)', 'var(--chart-b)']
  return <figure className="figure">
    <figcaption>{figure.caption}</figcaption>
    <svg viewBox="0 0 520 225" role="img" aria-label={figure.caption}>
      {[0, 0.25, 0.5, 0.75, 1].map(f => <g key={f}>
        <line x1={left} x2={right} y1={yPosition(f * yMax)} y2={yPosition(f * yMax)} stroke="var(--line)" />
        <text x={left - 8} y={yPosition(f * yMax) + 5} textAnchor="end">{(f * yMax).toLocaleString(language)}</text>
      </g>)}
      {figure.x.map(x => <text key={x} x={xPosition(x)} y={bottom + 16} textAnchor="middle">{x}</text>)}
      <text className="axis-title" x={(left + right) / 2} y={219} textAnchor="middle">{figure.xLabel}</text>
      <text className="axis-title" transform="translate(16 103) rotate(-90)" textAnchor="middle">{figure.yLabel}</text>
      {figure.series.map((series, i) => <g key={series.name}>
        <polyline points={series.y.map((y, n) => `${xPosition(figure.x[n])},${yPosition(y)}`).join(' ')}
          fill="none" stroke={colors[i]} strokeWidth="3" strokeDasharray={i ? '6 4' : undefined} />
        {series.y.map((y, n) => <circle key={n} cx={xPosition(figure.x[n])} cy={yPosition(y)} r="3" fill={colors[i]} />)}
      </g>)}
    </svg>
    <div className="legend">{figure.series.map((s, i) => <span key={s.name} style={{ color: colors[i] }}>{i ? '┄' : '━'} {s.name}</span>)}</div>
    <details>
      <summary>{language === 'en' ? 'View data table' : 'Lihat tabel data'}</summary>
      <QuestionFigure language={language} figure={{ kind: 'table', caption: figure.caption,
        headers: [figure.xLabel, ...figure.series.map(s => s.name)],
        rows: figure.x.map((x, i) => [x, ...figure.series.map(s => s.y[i])]) }} />
    </details>
  </figure>
}
