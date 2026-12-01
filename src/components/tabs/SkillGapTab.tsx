import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  GitMerge,
  Plus,
  Search,
  Target,
  X,
} from 'lucide-react';
import { STANDARD_ROLES } from '../../types/job';
import type { AssociationRule, CleanJobRow, StandardRole } from '../../types/job';
import { analyzeSkillGap } from '../../engine/analytics';
import { ALL_CANONICAL_SKILLS } from '../../engine/skillDictionary';
import { KpiCard } from '../KpiCard';
import { VivaNote } from '../VivaNote';

interface SkillGapTabProps {
  cleanRows: CleanJobRow[];
  minedRules: AssociationRule[];
}

export function SkillGapTab({ cleanRows, minedRules }: SkillGapTabProps) {
  const availableRoles = useMemo(() => {
    return STANDARD_ROLES.filter((r) => cleanRows.some((row) => row.role === r));
  }, [cleanRows]);

  const [targetRole, setTargetRole] = useState<StandardRole>('Data Engineer');
  const effectiveTargetRole = availableRoles.includes(targetRole)
    ? targetRole
    : availableRoles[0] ?? 'Data Engineer';

  const [selectedSkills, setSelectedSkills] = useState<string[]>(['python', 'sql']);
  const [searchQuery, setSearchQuery] = useState('');

  const allSkillOptions = useMemo(() => {
    const set = new Set<string>(ALL_CANONICAL_SKILLS);
    for (const row of cleanRows) {
      for (const s of row.skills) set.add(s);
    }
    return Array.from(set).sort();
  }, [cleanRows]);

  const filteredSkillOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allSkillOptions;
    return allSkillOptions.filter((s) => s.includes(q));
  }, [allSkillOptions, searchQuery]);

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const gapAnalysis = useMemo(
    () => analyzeSkillGap(cleanRows, effectiveTargetRole, selectedSkills, minedRules),
    [cleanRows, effectiveTargetRole, selectedSkills, minedRules]
  );

  const selectedSet = useMemo(() => new Set(selectedSkills), [selectedSkills]);

  return (
    <div className="space-y-5">
      {/* Configuration Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-4 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-950">
              Target Role &amp; Skill Profile Configuration
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Benchmark your current skills against Top 10 role requirements and mined Apriori
              co-occurrence rules.
            </p>
          </div>

          <label className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-zinc-500 whitespace-nowrap">
              Target Role
            </span>
            <select
              value={effectiveTargetRole}
              onChange={(e) => setTargetRole(e.target.value as StandardRole)}
              className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs sm:text-[13px] font-medium text-zinc-950 focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 cursor-pointer"
            >
              {availableRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Searchable Multi-Select Skill Selector */}
        <div className="space-y-3 rounded-md border border-zinc-200 bg-zinc-50/60 p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs font-medium text-zinc-700">
              Selected Skills (
              <span className="font-mono tabular-nums">{selectedSkills.length}</span>)
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter skills (e.g. spark, docker)"
                  className="w-full rounded-md border border-zinc-200 bg-white py-1.5 pl-8 pr-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                />
              </div>
              {selectedSkills.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedSkills([])}
                  className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-0.5">
            {filteredSkillOptions.map((skill) => {
              const active = selectedSet.has(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleSkill(skill)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-zinc-900 bg-zinc-900 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
                  }`}
                >
                  {active ? (
                    <X className="h-3 w-3 text-zinc-300" strokeWidth={1.75} />
                  ) : (
                    <Plus className="h-3 w-3 text-zinc-400" strokeWidth={1.75} />
                  )}
                  {skill}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Readiness KPI & Top 10 Role Coverage */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <KpiCard
          label="Market Readiness Score"
          value={`${gapAnalysis.marketReadinessScore}%`}
          sublabel={`Covers ${gapAnalysis.matchedTop10Skills.length} of Top ${gapAnalysis.top10Skills.length} skills for ${effectiveTargetRole}`}
          icon={<Target className="h-4 w-4" strokeWidth={1.75} />}
        />

        <div className="lg:col-span-2 rounded-lg border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-zinc-950">
                Top 10 Skills for {effectiveTargetRole} (
                <span className="font-mono tabular-nums">
                  {gapAnalysis.rolePostingsCount.toLocaleString()}
                </span>{' '}
                postings)
              </h3>
              <p className="text-xs text-zinc-500">
                Click any skill below to toggle coverage in your profile.
              </p>
            </div>
            <span className="font-mono text-sm font-semibold text-zinc-950 tabular-nums">
              {gapAnalysis.matchedTop10Skills.length} / {gapAnalysis.top10Skills.length}
            </span>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${gapAnalysis.marketReadinessScore}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {gapAnalysis.top10Skills.map((item) => {
              const hasIt = selectedSet.has(item.skill);
              return (
                <button
                  key={item.skill}
                  type="button"
                  onClick={() => toggleSkill(item.skill)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                    hasIt
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
                  }`}
                >
                  {hasIt && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" strokeWidth={1.75} />}
                  <span className="font-medium">{item.skill}</span>
                  <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                    {item.pct}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ranked Table: Highest-Impact Missing Skills */}
      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
        <div className="border-b border-zinc-200 px-4 py-3.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950">
              Highest-Impact Missing Skills for {effectiveTargetRole}
            </h3>
            <p className="text-xs text-zinc-500">
              Ranked by demand share within target role and linked to your existing skills via
              mined association rules.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-500 tabular-nums">
            <GitMerge className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
            {minedRules.length} active rules
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-[11px] font-medium uppercase tracking-wider text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="px-4 py-2.5">Rank</th>
                <th className="px-4 py-2.5">Missing Skill</th>
                <th className="px-4 py-2.5">Target Role Demand</th>
                <th className="px-4 py-2.5">Strongest Co-Occurrence With Your Skills</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {gapAnalysis.missingSkills.map((item, idx) => (
                <tr key={item.skill} className="hover:bg-zinc-50/80">
                  <td className="px-4 py-3 font-mono text-zinc-400 tabular-nums">
                    #{idx + 1}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-zinc-950">
                        {item.skill}
                      </span>
                      {item.inTop10 && (
                        <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                          Top 10
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className="h-full rounded-full bg-zinc-900"
                          style={{ width: `${Math.min(100, item.roleDemandPct)}%` }}
                        />
                      </div>
                      <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                        {item.roleDemandPct}%{' '}
                        <span className="text-[11px] font-normal text-zinc-400">
                          ({item.roleDemandCount})
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {item.strongestCoOccurringUserSkill ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-900">
                          {item.strongestCoOccurringUserSkill} -&gt; {item.skill}
                        </span>
                        <span className="font-mono text-[11px] text-blue-700 tabular-nums">
                          Lift {item.coOccurrenceLift?.toFixed(2)}x |{' '}
                          {item.coOccurrenceConfidence}% conf
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          ({item.ruleSource === 'apriori' ? 'Apriori rule' : 'Pairwise'})
                        </span>
                      </div>
                    ) : (
                      <span className="text-zinc-400">
                        Select at least 1 current skill to compute co-occurrence
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSkill(item.skill)}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-800 hover:bg-zinc-50 hover:border-zinc-300 cursor-pointer"
                    >
                      <Plus className="h-3 w-3 text-zinc-500" strokeWidth={1.75} />
                      Add Skill
                    </button>
                  </td>
                </tr>
              ))}
              {gapAnalysis.missingSkills.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-emerald-700">
                    All extracted skills for {effectiveTargetRole} are covered in your profile.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <VivaNote title="Recommender & Skill-Gap Scoring Logic (Viva Reference)">
        <p>
          <strong>Market Readiness Score:</strong> Computed as{' '}
          <code>|UserSkills intersect Top10(Role)| / 10 * 100%</code>, measuring direct coverage
          of the 10 most frequently requested skills for the selected role.
        </p>
        <p>
          <strong>Association-Rule Guided Upskilling:</strong> For each missing skill <em>m</em>,
          we query the live Apriori rules mined in Tab 3 for rules <code>U -&gt; m</code> where{' '}
          <code>U subset UserSkills</code>, selecting the strongest co-occurrence by Lift.
        </p>
      </VivaNote>
    </div>
  );
}
