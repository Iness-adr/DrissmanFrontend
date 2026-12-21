import styles from "./DonutChart.module.css";

export type DonutSlice = { label: string; value: number };

/** Répartition en anneau. La légende porte les libellés et les pourcentages : la couleur n'est jamais seule. */
export function DonutChart({ slices }: { slices: DonutSlice[] }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (total === 0) return <p>Aucune donnée à répartir.</p>;
  // Au-delà de quatre parts, le reste est regroupé : une couleur n'est jamais réutilisée.
  const sorted = [...slices].sort((a, b) => b.value - a.value);
  const shown = sorted.length > 4 ? [...sorted.slice(0, 3), { label: "Autres", value: sorted.slice(3).reduce((sum, slice) => sum + slice.value, 0) }] : sorted;
  const parts = shown.map((slice, index) => ({
    ...slice,
    percent: (slice.value / total) * 100,
    offset: (shown.slice(0, index).reduce((sum, item) => sum + item.value, 0) / total) * 100
  }));

  return (
    <div className={styles.donut}>
      <svg viewBox="0 0 42 42" aria-hidden="true" focusable="false">
        {parts.map(part => (
          <circle key={part.label} cx="21" cy="21" r="15.915" pathLength="100" strokeDasharray={`${Math.max(part.percent - (parts.length > 1 ? 0.8 : 0), 0)} 100`} strokeDashoffset={-part.offset} />
        ))}
      </svg>
      <ul>
        {parts.map(part => (
          <li key={part.label}>
            <span aria-hidden="true" />
            {part.label} <strong>{Math.round(part.percent)} %</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
