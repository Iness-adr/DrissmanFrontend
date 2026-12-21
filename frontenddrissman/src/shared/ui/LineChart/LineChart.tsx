import styles from "./LineChart.module.css";

export type LinePoint = { label: string; value: number; text: string };

const WIDTH = 320;
const HEIGHT = 120;
const PAD = 8;

/** Évolution d'une seule mesure. Chaque point donne sa valeur au survol ; le tableau dessous les donne toutes. */
export function LineChart({ points, caption }: { points: LinePoint[]; caption: string }) {
  const max = Math.max(1, ...points.map(point => point.value));
  const x = (index: number) => PAD + (index * (WIDTH - 2 * PAD)) / Math.max(1, points.length - 1);
  const y = (value: number) => HEIGHT - PAD - (value / max) * (HEIGHT - 2 * PAD);
  const last = points.at(-1);
  return (
    <figure className={styles.chart}>
      {last ? (
        <p className={styles.latest}>
          {last.text} <span>({last.label})</span>
        </p>
      ) : null}
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={caption}>
        {[0, 0.5, 1].map(step => (
          <line key={step} className={styles.grid} x1={PAD} x2={WIDTH - PAD} y1={y(max * step)} y2={y(max * step)} />
        ))}
        <polyline className={styles.line} points={points.map((point, index) => `${x(index)},${y(point.value)}`).join(" ")} />
        {points.map((point, index) => (
          <g key={point.label}>
            <circle className={styles.dot} cx={x(index)} cy={y(point.value)} r="4" />
            <circle className={styles.hit} cx={x(index)} cy={y(point.value)} r="12">
              <title>{`${point.label} : ${point.text}`}</title>
            </circle>
          </g>
        ))}
      </svg>
      <table className={styles.table}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {points.map(point => (
              <th key={point.label} scope="col">
                {point.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {points.map(point => (
              <td key={point.label}>{new Intl.NumberFormat("fr-FR", { notation: "compact" }).format(point.value)}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </figure>
  );
}
