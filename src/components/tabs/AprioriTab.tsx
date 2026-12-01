import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Download,
  GitMerge,
  Sigma,
} from 'lucide-react';
import {
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { AprioriParams, AprioriResult, AssociationRule } from '../../types/job';
import { serializeRulesToCsv } from '../../engine/apriori';
import { KpiCard } from '../KpiCard';

interface AprioriTabProps {
  aprioriResult: AprioriResult;
  params: AprioriParams;
  onChangeParams: (next: AprioriParams) => void;
}

type SortKey = 'rule' | 'support' | 'confidence' | 'lift';

function getLiftColor(lift: number): string {
  if (lift >= 2.2) return '#2563EB'; // royal blue highlight
  if (lift >= 1.6) return '#18181B'; // solid zinc-900
  if (lift >= 1.25) return '#60A5FA'; // muted blue
  return '#94A3B8'; // slate-400
}

export function AprioriTab({
  aprioriResult,
  params,
  onChangeParams,
}: AprioriTabProps) {
  const [sortKey, setSortKey] = useState<SortKey>('lift');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [formulaOpen, setFormulaOpen] = useState(true);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'rule' ? 'asc' : 'desc');
    }
  };

  const sortedRules = useMemo(() => {
    const copy = [...aprioriResult.rules];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'rule') {
        cmp = `${a.antecedentLabel}->${a.consequentLabel}`.localeCompare(
          `${b.antecedentLabel}->${b.consequentLabel}`
        );
      } else if (sortKey === 'support') {
        cmp = a.support - b.support;
      } else if (sortKey === 'confidence') {
        cmp = a.confidence - b.confidence;
      } else {
        cmp = a.lift - b.lift;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [aprioriResult.rules, sortKey, sortDir]);

  const scatterData = useMemo(
    () =>
      aprioriResult.rules.slice(0, 250).map((r) => ({
        rule: `${r.antecedentLabel} -> ${r.consequentLabel}`,
        support: Math.round(r.support * 10000) / 10000,
        supportPct: Math.round(r.support * 1000) / 10,
        confidencePct: Math.round(r.confidence * 1000) / 10,
        lift: Math.round(r.lift * 1000) / 1000,
        supportCount: r.supportCount,
      })),
    [aprioriResult.rules]
  );

  const topLiftRule: AssociationRule | undefined = aprioriResult.rules[0];

  const handleDownloadRulesCsv = () => {
    const csv = serializeRulesToCsv(sortedRules);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'apriori_skill_association_rules.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Parameter Sliders Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-4 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-950">
              Apriori Frequent Itemset &amp; Rule Thresholds
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Mined{' '}
              <span className="font-mono font-medium text-zinc-900 tabular-nums">
                {aprioriResult.frequentItemsetsCount}
              </span>{' '}
              frequent itemsets (<span className="font-mono tabular-nums">L1={aprioriResult.itemsetsBySize[1] ?? 0}</span>,{' '}
              <span className="font-mono tabular-nums">L2={aprioriResult.itemsetsBySize[2] ?? 0}</span>,{' '}
              <span className="font-mono tabular-nums">L3={aprioriResult.itemsetsBySize[3] ?? 0}</span>) across{' '}
              <span className="font-mono tabular-nums">
                {aprioriResult.totalTransactions.toLocaleString()}
              </span>{' '}
              baskets in{' '}
              <span className="font-mono font-medium text-zinc-800 tabular-nums">
                {aprioriResult.executionMs} ms
              </span>.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadRulesCsv}
            disabled={sortedRules.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs sm:text-[13px] font-medium text-zinc-800 transition-colors hover:bg-zinc-50 hover:border-zinc-300 disabled:opacity-40 cursor-pointer self-start sm:self-auto"
          >
            <Download className="h-4 w-4 text-zinc-500" strokeWidth={1.75} />
            Download Rules CSV (
            <span className="font-mono tabular-nums">{sortedRules.length}</span>)
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Min Support */}
          <div className="rounded-md border border-zinc-200 bg-zinc-50/60 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-700">Minimum Support</span>
              <span className="font-mono font-semibold text-zinc-950 tabular-nums">
                {params.minSupport.toFixed(2)} ({(params.minSupport * 100).toFixed(0)}%)
              </span>
            </div>
            <input
              type="range"
              min={0.01}
              max={0.2}
              step={0.01}
              value={params.minSupport}
              onChange={(e) =>
                onChangeParams({ ...params, minSupport: parseFloat(e.target.value) })
              }
              className="enterprise-slider mt-3 w-full"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-zinc-400 tabular-nums">
              <span>0.01</span>
              <span>Default 0.03</span>
              <span>0.20</span>
            </div>
          </div>

          {/* Min Confidence */}
          <div className="rounded-md border border-zinc-200 bg-zinc-50/60 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-700">Minimum Confidence</span>
              <span className="font-mono font-semibold text-zinc-950 tabular-nums">
                {(params.minConfidence * 100).toFixed(0)}% ({params.minConfidence.toFixed(2)})
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={0.95}
              step={0.05}
              value={params.minConfidence}
              onChange={(e) =>
                onChangeParams({ ...params, minConfidence: parseFloat(e.target.value) })
              }
              className="enterprise-slider mt-3 w-full"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-zinc-400 tabular-nums">
              <span>10%</span>
              <span>Default 40%</span>
              <span>95%</span>
            </div>
          </div>

          {/* Min Lift */}
          <div className="rounded-md border border-zinc-200 bg-zinc-50/60 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-700">Minimum Lift</span>
              <span className="font-mono font-semibold text-zinc-950 tabular-nums">
                {params.minLift.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={1.0}
              max={3.0}
              step={0.05}
              value={params.minLift}
              onChange={(e) =>
                onChangeParams({ ...params, minLift: parseFloat(e.target.value) })
              }
              className="enterprise-slider mt-3 w-full"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-zinc-400 tabular-nums">
              <span>1.00</span>
              <span>Default 1.10</span>
              <span>3.00</span>
            </div>
          </div>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <KpiCard
          label="Association Rules Mined"
          value={aprioriResult.rules.length.toLocaleString()}
          sublabel="Passing Support, Confidence & Lift filters"
          icon={<GitMerge className="h-4 w-4" strokeWidth={1.75} />}
        />
        <KpiCard
          label="Frequent Itemsets (L1-L3)"
          value={aprioriResult.frequentItemsetsCount.toLocaleString()}
          sublabel={`L1: ${aprioriResult.itemsetsBySize[1] ?? 0} | L2: ${aprioriResult.itemsetsBySize[2] ?? 0} | L3: ${aprioriResult.itemsetsBySize[3] ?? 0}`}
          icon={<Sigma className="h-4 w-4" strokeWidth={1.75} />}
        />
        <KpiCard
          label="Strongest Lift"
          value={topLiftRule ? `${topLiftRule.lift.toFixed(2)}x` : 'N/A'}
          sublabel={
            topLiftRule
              ? `${topLiftRule.antecedentLabel} -> ${topLiftRule.consequentLabel} (${(topLiftRule.confidence * 100).toFixed(1)}%)`
              : 'Lower thresholds to discover rules'
          }
        />
      </div>

      {/* Collapsible Formula Box */}
      <div className="rounded-lg border border-zinc-200 bg-white">
        <button
          type="button"
          onClick={() => setFormulaOpen((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-zinc-50 rounded-lg cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Sigma className="h-4 w-4 text-zinc-500" strokeWidth={1.75} />
            <span className="text-sm font-medium text-zinc-900">
              Apriori Formulas: Support, Confidence &amp; Lift
            </span>
          </div>
          {formulaOpen ? (
            <ChevronUp className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
          )}
        </button>
        {formulaOpen && (
          <div className="grid grid-cols-1 gap-3 border-t border-zinc-200 p-4 md:grid-cols-3 text-xs">
            <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3">
              <div className="font-semibold text-zinc-950">1. Support(A -&gt; B)</div>
              <div className="mt-1 font-mono text-[11px] text-blue-700">
                P(A U B) = count(A U B) / N
              </div>
              <p className="mt-1.5 text-zinc-600 leading-relaxed">
                Fraction of job postings containing both skill sets A and B. Pruned using the
                Apriori downward-closure property.
              </p>
            </div>
            <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3">
              <div className="font-semibold text-zinc-950">2. Confidence(A -&gt; B)</div>
              <div className="mt-1 font-mono text-[11px] text-blue-700">
                P(B | A) = Support(A U B) / Support(A)
              </div>
              <p className="mt-1.5 text-zinc-600 leading-relaxed">
                Conditional probability that a posting requires skill set B given that it requires
                skill set A.
              </p>
            </div>
            <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3">
              <div className="font-semibold text-zinc-950">3. Lift(A -&gt; B)</div>
              <div className="mt-1 font-mono text-[11px] text-blue-700">
                Confidence(A -&gt; B) / Support(B)
              </div>
              <p className="mt-1.5 text-zinc-600 leading-relaxed">
                Ratio of observed co-occurrence to random independence. Lift &gt; 1 indicates
                positive association.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Scatter Chart: Support vs. Confidence */}
      <div className="rounded-lg border border-zinc-200 bg-white p-4">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950">
              Support vs. Confidence Distribution (Sized &amp; Colored by Lift)
            </h3>
            <p className="text-xs text-zinc-500">
              Displaying up to top 250 rules ranked by Lift.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-600 font-mono tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> Lift &ge; 2.2
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#18181B]" /> 1.6 - 2.2
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#60A5FA]" /> 1.25 - 1.6
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#94A3B8]" /> &lt; 1.25
            </span>
          </div>
        </div>

        <div className="h-[340px] w-full">
          {scatterData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 12, right: 24, bottom: 20, left: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                <XAxis
                  type="number"
                  dataKey="support"
                  name="Support"
                  tick={{ fill: '#71717A', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${(Number(v) * 100).toFixed(0)}%`}
                  label={{
                    value: 'Support',
                    position: 'insideBottom',
                    offset: -10,
                    fill: '#71717A',
                    fontSize: 12,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="confidencePct"
                  name="Confidence"
                  tick={{ fill: '#71717A', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  unit="%"
                  domain={[0, 100]}
                />
                <ZAxis type="number" dataKey="lift" range={[40, 280]} name="Lift" />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: '#A1A1AA' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const pt = payload[0].payload as (typeof scatterData)[number];
                    return (
                      <div className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs shadow-xs">
                        <div className="font-semibold text-zinc-950">{pt.rule}</div>
                        <div className="mt-1 space-y-0.5 font-mono text-[11px] text-zinc-600 tabular-nums">
                          <div>
                            Support: {pt.support.toFixed(4)} ({pt.supportPct}%, n={pt.supportCount})
                          </div>
                          <div>Confidence: {pt.confidencePct}%</div>
                          <div className="font-semibold text-blue-600">
                            Lift: {pt.lift.toFixed(2)}x
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Scatter data={scatterData}>
                  {scatterData.map((entry, idx) => (
                    <Cell
                      key={`${entry.rule}-${idx}`}
                      fill={getLiftColor(entry.lift)}
                      fillOpacity={0.78}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-zinc-500">
              No association rules match the current thresholds. Lower Minimum Support,
              Confidence, or Lift.
            </div>
          )}
        </div>
      </div>

      {/* Sortable Rules Table */}
      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
        <div className="border-b border-zinc-200 px-4 py-3.5">
          <h3 className="text-sm font-semibold text-zinc-950">
            Mined Association Rules (
            <span className="font-mono tabular-nums">{sortedRules.length.toLocaleString()}</span>)
          </h3>
          <p className="text-xs text-zinc-500">Click any column header to sort results.</p>
        </div>

        <div className="max-h-[420px] overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 bg-zinc-50 text-[11px] font-medium uppercase tracking-wider text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="px-4 py-2.5">#</th>
                <th className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSort('rule')}
                    className="inline-flex items-center gap-1 hover:text-zinc-950 cursor-pointer"
                  >
                    Antecedent -&gt; Consequent
                    <ArrowDownUp className="h-3 w-3" strokeWidth={1.75} />
                  </button>
                </th>
                <th className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('support')}
                    className="inline-flex items-center gap-1 hover:text-zinc-950 cursor-pointer"
                  >
                    Support
                    <ArrowDownUp className="h-3 w-3" strokeWidth={1.75} />
                  </button>
                </th>
                <th className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('confidence')}
                    className="inline-flex items-center gap-1 hover:text-zinc-950 cursor-pointer"
                  >
                    Confidence
                    <ArrowDownUp className="h-3 w-3" strokeWidth={1.75} />
                  </button>
                </th>
                <th className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('lift')}
                    className="inline-flex items-center gap-1 hover:text-zinc-950 cursor-pointer"
                  >
                    Lift
                    <ArrowDownUp className="h-3 w-3" strokeWidth={1.75} />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {sortedRules.slice(0, 200).map((rule, idx) => (
                <tr key={rule.id} className="hover:bg-zinc-50/80">
                  <td className="px-4 py-2.5 font-mono text-zinc-400 tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {rule.antecedent.map((item) => (
                        <span
                          key={`ant-${item}`}
                          className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-800"
                        >
                          {item}
                        </span>
                      ))}
                      <ArrowRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.75} />
                      {rule.consequent.map((item) => (
                        <span
                          key={`cons-${item}`}
                          className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-medium text-blue-800"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-700">
                    {rule.support.toFixed(4)}{' '}
                    <span className="text-[11px] text-zinc-400">({rule.supportCount})</span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-zinc-900">
                    {(rule.confidence * 100).toFixed(1)}%
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold border ${
                        rule.lift >= 2.0
                          ? 'border-blue-200 bg-blue-50 text-blue-800'
                          : rule.lift >= 1.4
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-zinc-200 bg-zinc-50 text-zinc-700'
                      }`}
                    >
                      {rule.lift.toFixed(2)}x
                    </span>
                  </td>
                </tr>
              ))}
              {sortedRules.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                    No rules found above current Support / Confidence / Lift thresholds.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
