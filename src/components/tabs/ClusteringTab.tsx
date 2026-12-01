import { Boxes, Gauge, Grid3X3, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { KMeansResult } from '../../types/job';
import { KpiCard } from '../KpiCard';
import { VivaNote } from '../VivaNote';

interface ClusteringTabProps {
  kmeans: KMeansResult;
  k: number;
  onChangeK: (nextK: number) => void;
  onRerun: () => void;
}

const CLUSTER_BAR_PALETTE = [
  '#2563EB',
  '#18181B',
  '#3B82F6',
  '#52525B',
  '#60A5FA',
  '#71717A',
  '#93C5FD',
  '#A1A1AA',
];

function interpretSilhouette(score: number): string {
  if (score >= 0.5) return 'Strong cluster separation';
  if (score >= 0.25) return 'Reasonable structure on binary vectors';
  if (score > 0) return 'Overlapping stacks (positive separation)';
  return 'Weak separation';
}

export function ClusteringTab({
  kmeans,
  k,
  onChangeK,
  onRerun,
}: ClusteringTabProps) {
  const chartData = kmeans.clusters.map((c) => ({
    name: c.label,
    shortLabel: `C${c.clusterId}: ${c.topThreeSkills.join(' + ')}`,
    jobCount: c.jobCount,
    sharePct: c.sharePct,
    avgSalaryLpa: c.avgSalaryLpa,
    clusterId: c.clusterId,
  }));

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-950">
            K-Means Clustering on One-Hot Skill Matrix
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Partitioned{' '}
            <span className="font-mono font-medium text-zinc-800 tabular-nums">
              {kmeans.assignments.length.toLocaleString()}
            </span>{' '}
            postings across{' '}
            <span className="font-mono font-medium text-zinc-800 tabular-nums">
              {kmeans.vocabulary.length}
            </span>{' '}
            binary skill dimensions in{' '}
            <span className="font-mono tabular-nums">{kmeans.iterations}</span> iterations (
            <span className="font-mono tabular-nums">{kmeans.executionMs} ms</span>).
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5">
            <span className="text-xs font-medium text-zinc-600 whitespace-nowrap">
              Clusters (K)
            </span>
            <input
              type="range"
              min={3}
              max={8}
              step={1}
              value={k}
              onChange={(e) => onChangeK(parseInt(e.target.value, 10))}
              className="enterprise-slider w-28 sm:w-32"
            />
            <span className="w-5 text-center font-mono text-xs font-semibold text-zinc-950 tabular-nums">
              {k}
            </span>
          </div>

          <button
            type="button"
            onClick={onRerun}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs sm:text-[13px] font-medium text-white transition-colors hover:bg-zinc-800 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Re-run Clustering
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <KpiCard
          label="Silhouette Score"
          value={kmeans.silhouetteScore.toFixed(3)}
          sublabel={`${interpretSilhouette(kmeans.silhouetteScore)}${kmeans.silhouetteSampled ? ' (sampled 1,200)' : ' (exact)'}`}
          icon={<Gauge className="h-4 w-4" strokeWidth={1.75} />}
        />
        <KpiCard
          label="Active Clusters (K)"
          value={kmeans.k}
          sublabel={`Converged in ${kmeans.iterations} iterations (WCSS ${kmeans.inertia.toLocaleString()})`}
          icon={<Boxes className="h-4 w-4" strokeWidth={1.75} />}
        />
        <KpiCard
          label="Feature Matrix"
          value={`${kmeans.assignments.length} x ${kmeans.vocabulary.length}`}
          sublabel="Binary one-hot encoded vectors {0, 1}^D"
          icon={<Grid3X3 className="h-4 w-4" strokeWidth={1.75} />}
        />
      </div>

      {/* Horizontal Bar Chart of Job Counts per Cluster */}
      <div className="rounded-lg border border-zinc-200 bg-white p-4">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-zinc-950">
            Job Distribution Across Clusters
          </h3>
          <p className="text-xs text-zinc-500">
            Auto-labeled using the top 3 centroid skill weights per cluster
          </p>
        </div>

        <div
          className="w-full"
          style={{ height: `${Math.max(240, kmeans.clusters.length * 48)}px` }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
              <XAxis
                type="number"
                tick={{ fill: '#71717A', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="category"
                dataKey="shortLabel"
                width={225}
                tick={{ fill: '#18181B', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: '#F4F4F5' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const p = payload[0].payload as {
                    name: string;
                    jobCount: number;
                    sharePct: number;
                    avgSalaryLpa: number | null;
                  };
                  return (
                    <div className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs shadow-xs">
                      <div className="font-semibold text-zinc-950">{p.name}</div>
                      <div className="mt-1 space-y-0.5 font-mono text-zinc-600 tabular-nums">
                        <div>
                          Jobs: {p.jobCount.toLocaleString()} ({p.sharePct}%)
                        </div>
                        {p.avgSalaryLpa !== null && (
                          <div>Avg Salary: {p.avgSalaryLpa.toFixed(2)} LPA</div>
                        )}
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="jobCount" radius={[0, 4, 4, 0]} maxBarSize={22}>
                {chartData.map((entry, idx) => (
                  <Cell
                    key={entry.name}
                    fill={CLUSTER_BAR_PALETTE[idx % CLUSTER_BAR_PALETTE.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Cluster Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {kmeans.clusters.map((cluster, idx) => {
          const barColor = idx === 0 ? '#2563EB' : '#18181B';
          return (
            <div
              key={cluster.clusterId}
              className="rounded-lg border border-zinc-200 bg-white p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-semibold text-zinc-950 leading-snug">
                    {cluster.label}
                  </h4>
                  <span className="shrink-0 rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-800 tabular-nums">
                    {cluster.jobCount} ({cluster.sharePct}%)
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-800 tabular-nums">
                    {cluster.avgSalaryLpa !== null
                      ? `${cluster.avgSalaryLpa.toFixed(2)} LPA avg`
                      : 'Undisclosed'}
                  </span>
                  <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-700">
                    Top role: <strong className="font-medium text-zinc-950">{cluster.dominantRole}</strong>
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                    Top Centroid Skills
                  </div>
                  {cluster.topSkills.map((sw) => {
                    const pct = Math.round(sw.weight * 100);
                    return (
                      <div key={sw.skill} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-zinc-800">{sw.skill}</span>
                          <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                            {pct}% ({sw.count})
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, pct)}%`,
                              backgroundColor: barColor,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <VivaNote title="K-Means Clustering & Silhouette Evaluation (Viva Reference)">
        <p>
          <strong>1. Binary One-Hot Encoding:</strong> Each posting is encoded as a vector{' '}
          <code>x in {'{0, 1}'}^D</code> across the extracted skill vocabulary. Each centroid
          coordinate <code>mu_c[j] in [0, 1]</code> directly represents the empirical prevalence of
          skill <em>j</em> within cluster <em>c</em>.
        </p>
        <p>
          <strong>2. K-Means++ &amp; Lloyd&apos;s Algorithm:</strong> K-Means++ seeds initial
          centroids proportional to squared distance <code>D(x)^2</code> to avoid poor local
          optima, followed by iterative nearest-centroid assignment and mean recomputation.
        </p>
        <p>
          <strong>3. Silhouette Coefficient:</strong> Computed as{' '}
          <code>s(i) = (b(i) - a(i)) / max(a(i), b(i))</code> comparing intra-cluster cohesion{' '}
          <code>a(i)</code> against nearest-neighbor cluster separation <code>b(i)</code>.
        </p>
      </VivaNote>
    </div>
  );
}
