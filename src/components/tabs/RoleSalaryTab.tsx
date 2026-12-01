import { useMemo, useState } from 'react';
import { Award, Briefcase, IndianRupee, TrendingUp } from 'lucide-react';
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
import { STANDARD_ROLES } from '../../types/job';
import type { CleanJobRow, StandardRole } from '../../types/job';
import {
  computeMean,
  computeMedian,
  computeRoleSalaryStats,
  computeTopSkills,
} from '../../engine/analytics';
import { KpiCard } from '../KpiCard';
import { VivaNote } from '../VivaNote';

interface RoleSalaryTabProps {
  cleanRows: CleanJobRow[];
}

export function RoleSalaryTab({ cleanRows }: RoleSalaryTabProps) {
  const [selectedRole, setSelectedRole] = useState<'All Roles' | StandardRole>('All Roles');

  const filteredRows = useMemo(() => {
    if (selectedRole === 'All Roles') return cleanRows;
    return cleanRows.filter((r) => r.role === selectedRole);
  }, [cleanRows, selectedRole]);

  const disclosedSalaries = useMemo(
    () => filteredRows.map((r) => r.avg_lpa).filter((s): s is number => s !== null),
    [filteredRows]
  );

  const avgSalary = useMemo(() => computeMean(disclosedSalaries), [disclosedSalaries]);
  const medianSalary = useMemo(() => computeMedian(disclosedSalaries), [disclosedSalaries]);
  const top12Skills = useMemo(() => computeTopSkills(filteredRows, 12), [filteredRows]);
  const roleSalaryComparison = useMemo(() => {
    return computeRoleSalaryStats(cleanRows)
      .filter((s) => s.avgSalaryLpa !== null)
      .sort((a, b) => (b.avgSalaryLpa ?? 0) - (a.avgSalaryLpa ?? 0));
  }, [cleanRows]);

  const topSkill = top12Skills[0];

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-950">
            Role Distribution &amp; Compensation Benchmarks
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Live descriptive statistics computed across{' '}
            <span className="font-mono font-medium text-zinc-800 tabular-nums">
              {cleanRows.length.toLocaleString()}
            </span>{' '}
            cleaned job postings.
          </p>
        </div>

        <label className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-zinc-500 whitespace-nowrap">
            Standardized Role
          </span>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value as 'All Roles' | StandardRole)}
            className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs sm:text-[13px] font-medium text-zinc-950 focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 cursor-pointer"
          >
            <option value="All Roles">All Roles ({cleanRows.length})</option>
            {STANDARD_ROLES.map((role) => {
              const cnt = cleanRows.filter((r) => r.role === role).length;
              if (cnt === 0) return null;
              return (
                <option key={role} value={role}>
                  {role} ({cnt})
                </option>
              );
            })}
          </select>
        </label>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Postings Analyzed"
          value={filteredRows.length.toLocaleString()}
          sublabel={
            selectedRole === 'All Roles'
              ? 'Across all standardized role buckets'
              : `${Math.round((filteredRows.length / Math.max(1, cleanRows.length)) * 1000) / 10}% of cleaned dataset`
          }
          icon={<Briefcase className="h-4 w-4" strokeWidth={1.75} />}
        />
        <KpiCard
          label="Avg Disclosed Salary"
          value={avgSalary !== null ? `${avgSalary.toFixed(2)} LPA` : 'N/A'}
          sublabel={`From ${disclosedSalaries.length.toLocaleString()} disclosed postings`}
          icon={<IndianRupee className="h-4 w-4" strokeWidth={1.75} />}
        />
        <KpiCard
          label="Median Salary"
          value={medianSalary !== null ? `${medianSalary.toFixed(2)} LPA` : 'N/A'}
          sublabel="50th percentile (robust to outliers)"
          icon={<TrendingUp className="h-4 w-4" strokeWidth={1.75} />}
        />
        <KpiCard
          label="#1 Demanded Skill"
          value={topSkill ? topSkill.skill : 'N/A'}
          sublabel={
            topSkill
              ? `In ${topSkill.pct}% (${topSkill.count.toLocaleString()}) of postings`
              : 'No skills found'
          }
          icon={<Award className="h-4 w-4" strokeWidth={1.75} />}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Horizontal Bar Chart: Top 12 Skills */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-zinc-950">
              Top 12 Skills — {selectedRole}
            </h3>
            <p className="text-xs text-zinc-500">
              Ranked by posting frequency across{' '}
              <span className="font-mono tabular-nums">
                {filteredRows.length.toLocaleString()}
              </span>{' '}
              postings
            </p>
          </div>
          <div className="h-[370px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={top12Skills}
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
                  dataKey="skill"
                  width={116}
                  tick={{ fill: '#18181B', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F4F4F5' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const item = payload[0].payload as {
                      skill: string;
                      count: number;
                      pct: number;
                    };
                    return (
                      <div className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs shadow-xs">
                        <div className="font-semibold text-zinc-950">{item.skill}</div>
                        <div className="mt-1 font-mono text-zinc-600 tabular-nums">
                          {item.count.toLocaleString()} postings ({item.pct}%)
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  {top12Skills.map((entry, idx) => (
                    <Cell
                      key={entry.skill}
                      fill={idx === 0 ? '#2563EB' : idx < 3 ? '#18181B' : '#94A3B8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart: Average Disclosed Salary Across All Standardized Roles */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-zinc-950">
              Average Disclosed Salary (LPA) by Role
            </h3>
            <p className="text-xs text-zinc-500">
              Comparison across standardized role buckets (undisclosed excluded)
            </p>
          </div>
          <div className="h-[370px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={roleSalaryComparison}
                margin={{ top: 8, right: 16, left: 28, bottom: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                <XAxis
                  dataKey="role"
                  tick={{ fill: '#71717A', fontSize: 12 }}
                  angle={-24}
                  textAnchor="end"
                  interval={0}
                  height={64}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: '#71717A', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  unit=" LPA"
                />
                <Tooltip
                  cursor={{ fill: '#F4F4F5' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const p = payload[0].payload as {
                      role: string;
                      avgSalaryLpa: number;
                      medianSalaryLpa: number | null;
                      disclosedCount: number;
                    };
                    return (
                      <div className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs shadow-xs">
                        <div className="font-semibold text-zinc-950">{p.role}</div>
                        <div className="mt-1 space-y-0.5 font-mono text-zinc-600 tabular-nums">
                          <div>Mean: {p.avgSalaryLpa.toFixed(2)} LPA</div>
                          <div>
                            Median: {p.medianSalaryLpa !== null ? `${p.medianSalaryLpa.toFixed(2)} LPA` : 'N/A'}
                          </div>
                          <div className="text-zinc-400">n = {p.disclosedCount}</div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="avgSalaryLpa" radius={[4, 4, 0, 0]} maxBarSize={38}>
                  {roleSalaryComparison.map((entry) => {
                    const isSelected =
                      selectedRole !== 'All Roles' && selectedRole === entry.role;
                    const isDimmed =
                      selectedRole !== 'All Roles' && selectedRole !== entry.role;
                    return (
                      <Cell
                        key={entry.role}
                        fill={isSelected ? '#2563EB' : isDimmed ? '#CBD5E1' : '#18181B'}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <VivaNote title="Exploratory Data Analysis (EDA) & Central Tendency (Viva Reference)">
        <p>
          <strong>Mean vs. Median Salary:</strong> Compensation distributions are typically
          right-skewed due to senior/principal packages. Comparing the arithmetic mean (
          <code>avg_lpa</code>) against the 50th percentile median highlights skewness during EDA.
        </p>
        <p>
          <strong>Missing Salary Handling:</strong> Rather than imputing{' '}
          <code>&quot;Not Disclosed&quot;</code> rows with the global mean (which distorts variance),
          undisclosed values remain <code>null</code> for salary aggregations while preserving all
          records for skill co-occurrence mining.
        </p>
      </VivaNote>
    </div>
  );
}
