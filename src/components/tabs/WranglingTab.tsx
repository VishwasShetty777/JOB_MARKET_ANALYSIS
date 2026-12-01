import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CopyMinus,
  Download,
  FileWarning,
  Filter,
  Percent,
  Play,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type { ColumnMapping, WranglingResult } from '../../types/job';
import { serializeCleanRowsToCsv } from '../../engine/wrangler';
import { KpiCard } from '../KpiCard';
import { VivaNote } from '../VivaNote';

interface WranglingTabProps {
  wrangling: WranglingResult;
  isCustomCsv: boolean;
  csvHeaders: string[];
  columnMapping: ColumnMapping | null;
  onUpdateColumnMapping: (next: ColumnMapping) => void;
  onRunPipeline: () => void;
  lastRunAt: string;
}

export function WranglingTab({
  wrangling,
  isCustomCsv,
  csvHeaders,
  columnMapping,
  onUpdateColumnMapping,
  onRunPipeline,
  lastRunAt,
}: WranglingTabProps) {
  const [previewMode, setPreviewMode] = useState<'clean' | 'dropped'>('clean');
  const { audit, previewRows, droppedSample } = wrangling;

  const handleDownloadCleanedCsv = () => {
    const csv = serializeCleanRowsToCsv(wrangling.cleanRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cleaned_indian_tech_jobs.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-950">
            5-Stage ETL &amp; Normalization Pipeline
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Executed in{' '}
            <span className="font-mono font-medium text-zinc-800 tabular-nums">
              {audit.executionMs} ms
            </span>{' '}
            • Last run at{' '}
            <span className="font-mono text-zinc-700 tabular-nums">{lastRunAt}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRunPipeline}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs sm:text-[13px] font-medium text-white transition-colors hover:bg-zinc-800 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
            Run Wrangling Pipeline
          </button>
          <button
            type="button"
            onClick={handleDownloadCleanedCsv}
            disabled={wrangling.cleanRows.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs sm:text-[13px] font-medium text-zinc-800 transition-colors hover:bg-zinc-50 hover:border-zinc-300 disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-4 w-4 text-zinc-500" strokeWidth={1.75} />
            Download Cleaned CSV
          </button>
        </div>
      </div>

      {/* Custom CSV Column Mapping Panel */}
      {isCustomCsv && columnMapping && csvHeaders.length > 0 && (
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
            <SlidersHorizontal className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            CSV Column Mapping (Auto-Detected)
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ['titleCol', 'Job Title Column'],
                ['salaryCol', 'Salary / Package Column'],
                ['skillsCol', 'Skills Column'],
                ['locationCol', 'Location / City Column'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-600">{label}</span>
                <select
                  value={columnMapping[key]}
                  onChange={(e) =>
                    onUpdateColumnMapping({ ...columnMapping, [key]: e.target.value })
                  }
                  className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-950 focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                >
                  <option value="">-- Not Mapped --</option>
                  {csvHeaders.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Wrangling Audit Summary KPIs */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          label="Raw Row Count"
          value={audit.rawRowCount.toLocaleString()}
          sublabel="Ingested before cleaning"
          icon={<Filter className="h-4 w-4" strokeWidth={1.75} />}
        />
        <KpiCard
          label="Duplicates Removed"
          value={audit.duplicatesRemoved.toLocaleString()}
          sublabel="Exact row matches"
          icon={<CopyMinus className="h-4 w-4" strokeWidth={1.75} />}
        />
        <KpiCard
          label="Nulls Dropped"
          value={audit.nullsDropped.toLocaleString()}
          sublabel={
            audit.insufficientSkillsDropped > 0
              ? `+ ${audit.insufficientSkillsDropped} rows with <2 skills`
              : 'Missing title or skill string'
          }
          icon={<Trash2 className="h-4 w-4" strokeWidth={1.75} />}
        />
        <KpiCard
          label="Final Clean Rows"
          value={audit.finalCleanRows.toLocaleString()}
          sublabel={`Avg ${audit.avgSkillsPerPosting} skills across ${audit.uniqueSkillsFound} terms`}
          icon={<CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />}
        />
        <KpiCard
          label="Salary Parse Rate"
          value={`${audit.salaryParseSuccessRate}%`}
          sublabel={`${audit.salaryDisclosedCount.toLocaleString()} parsed / ${audit.nonDisclosedCount.toLocaleString()} undisclosed`}
          icon={<Percent className="h-4 w-4" strokeWidth={1.75} />}
        />
      </div>

      {/* 5-Stage Pipeline Steps */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
        {[
          {
            step: 'Stage 01',
            title: 'Deduplicate & Drop Nulls',
            detail: `Removed ${audit.duplicatesRemoved} duplicates & ${audit.nullsDropped} null rows.`,
          },
          {
            step: 'Stage 02',
            title: 'Title Standardization',
            detail: 'Regex-mapped noisy titles into 8 canonical role buckets.',
          },
          {
            step: 'Stage 03',
            title: 'Regex Salary Parsing',
            detail: 'Converted LPA, Lacs, & INR (>1,000 / 100,000) to avg_lpa.',
          },
          {
            step: 'Stage 04',
            title: 'Skill Extraction (>= 2)',
            detail: `Matched ${audit.uniqueSkillsFound} skills; dropped ${audit.insufficientSkillsDropped} with <2.`,
          },
          {
            step: 'Stage 05',
            title: 'Location Cleaning',
            detail: 'Extracted primary city name before comma delimiter.',
          },
        ].map((item) => (
          <div
            key={item.step}
            className="rounded-lg border border-zinc-200 bg-white p-3.5"
          >
            <div className="font-mono text-[11px] font-medium uppercase tracking-wider text-blue-600">
              {item.step}
            </div>
            <div className="mt-1 text-xs font-semibold text-zinc-950">{item.title}</div>
            <p className="mt-1 text-xs text-zinc-500 leading-relaxed">{item.detail}</p>
          </div>
        ))}
      </div>

      {/* Side-by-Side Raw vs. Cleaned Preview Table */}
      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-zinc-200 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950">
              {previewMode === 'clean'
                ? 'Raw vs. Cleaned Data Preview (First 15 Clean Rows)'
                : `Dropped Rows Audit Log (${droppedSample.length} Sample Records)`}
            </h3>
            <p className="text-xs text-zinc-500">
              {previewMode === 'clean'
                ? 'Side-by-side comparison of raw ingested strings and standardized output fields.'
                : 'Records removed for exact duplication, missing mandatory attributes, or fewer than 2 skills.'}
            </p>
          </div>

          <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 self-start">
            <button
              type="button"
              onClick={() => setPreviewMode('clean')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                previewMode === 'clean'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              First 15 Clean
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('dropped')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                previewMode === 'dropped'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <FileWarning className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
              Dropped (
              <span className="font-mono tabular-nums">
                {audit.duplicatesRemoved + audit.nullsDropped + audit.insufficientSkillsDropped}
              </span>
              )
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {previewMode === 'clean' ? (
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-[11px] font-medium uppercase tracking-wider text-zinc-500 border-b border-zinc-200">
                <tr>
                  <th className="px-3 py-2.5">Row</th>
                  <th className="px-3 py-2.5">Raw Title &amp; Location</th>
                  <th className="px-3 py-2.5">Raw Salary</th>
                  <th className="px-3 py-2.5">Raw Skills</th>
                  <th className="px-2 py-2.5 text-center" aria-label="Transform">
                    <ArrowRight className="h-3.5 w-3.5 inline text-zinc-400" strokeWidth={1.75} />
                  </th>
                  <th className="px-3 py-2.5">Standard Role &amp; City</th>
                  <th className="px-3 py-2.5 text-right">avg_lpa</th>
                  <th className="px-3 py-2.5">Extracted Skills</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {previewRows.map((row) => (
                  <tr key={row.id} className="hover:bg-zinc-50/80 align-top">
                    <td className="px-3 py-2.5 font-mono text-zinc-500 tabular-nums">
                      {row.rawRowIndex}
                    </td>
                    <td className="px-3 py-2.5 max-w-[180px]">
                      <div className="font-medium text-zinc-900">{row.rawTitle}</div>
                      <div className="mt-0.5 text-[11px] text-zinc-500">{row.rawLocation}</div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-zinc-700 whitespace-nowrap tabular-nums">
                      {row.rawSalary}
                    </td>
                    <td className="px-3 py-2.5 max-w-[220px] font-mono text-[11px] text-zinc-500 break-words">
                      {row.rawSkills}
                    </td>
                    <td className="px-2 py-2.5 text-center text-zinc-400">
                      <ArrowRight className="h-3.5 w-3.5 inline" strokeWidth={1.75} />
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="inline-block rounded border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-900">
                        {row.role}
                      </span>
                      <div className="mt-1 text-[11px] text-zinc-500">{row.city}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {row.avg_lpa !== null ? (
                        <span className="font-semibold text-zinc-950">
                          {row.avg_lpa.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-zinc-400">null</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 max-w-[260px]">
                      <div className="flex flex-wrap gap-1">
                        {row.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
                {previewRows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-zinc-500">
                      No clean rows remain after filtering. Check column mapping or upload another CSV.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-[11px] font-medium uppercase tracking-wider text-zinc-500 border-b border-zinc-200">
                <tr>
                  <th className="px-3 py-2.5">Raw Row</th>
                  <th className="px-3 py-2.5">Drop Reason</th>
                  <th className="px-3 py-2.5">Raw Title</th>
                  <th className="px-3 py-2.5">Raw Salary</th>
                  <th className="px-3 py-2.5">Raw Skills</th>
                  <th className="px-3 py-2.5">Raw Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {droppedSample.map((item, idx) => (
                  <tr key={`${item.raw.rowIndex}-${idx}`} className="hover:bg-zinc-50/80">
                    <td className="px-3 py-2 font-mono text-zinc-500 tabular-nums">
                      {item.raw.rowIndex}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium border ${
                          item.dropReason === 'duplicate'
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : item.dropReason === 'missing_fields'
                              ? 'border-red-200 bg-red-50 text-red-800'
                              : 'border-zinc-200 bg-zinc-100 text-zinc-700'
                        }`}
                      >
                        {item.dropReason === 'duplicate'
                          ? 'Exact Duplicate'
                          : item.dropReason === 'missing_fields'
                            ? 'Missing Title/Skills'
                            : '< 2 Recognized Skills'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-zinc-800">
                      {item.raw.rawTitle && item.raw.rawTitle.trim() ? (
                        item.raw.rawTitle
                      ) : (
                        <span className="font-mono text-[11px] text-red-700">null</span>
                      )}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-zinc-500">
                      {item.raw.rawSalary ?? <span className="text-zinc-400">null</span>}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-zinc-500 max-w-[260px] truncate">
                      {item.raw.rawSkills && item.raw.rawSkills.trim() ? (
                        item.raw.rawSkills
                      ) : (
                        <span className="text-red-700">null</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-zinc-500">{item.raw.rawLocation ?? 'null'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <VivaNote title="Data Wrangling & ETL Concepts (Viva Reference)">
        <p>
          <strong>1. Deduplication &amp; Null Filtering:</strong> Reposted job listings and missing
          mandatory attributes skew frequency counts. We hash normalized row tuples{' '}
          <code>(title, salary, skills, location)</code> in O(N) time via a <code>Set</code> to
          eliminate exact duplicates, and drop rows missing title or skill strings.
        </p>
        <p>
          <strong>2. Regex Salary Normalization:</strong> Heterogeneous strings (
          <code>&quot;6-10 Lacs PA&quot;</code>, <code>&quot;₹9,00,000 - ₹15,00,000&quot;</code>)
          are stripped of currency/commas, converted from full INR (&gt; 1,000 divided by 100,000)
          into LPA, and averaged into a numeric <code>avg_lpa</code> column while leaving{' '}
          <code>&quot;Not Disclosed&quot;</code> as <code>null</code>.
        </p>
        <p>
          <strong>3. Dictionary-Based Skill Tokenization:</strong> Word-boundary regexes normalize
          mixed delimiters (<code>,</code>, <code>|</code>, <code>/</code>) and aliases (e.g.,{' '}
          <code>K8s -&gt; kubernetes</code>, <code>PySpark -&gt; spark</code>) into canonical skill
          baskets, retaining postings with at least 2 extracted skills.
        </p>
      </VivaNote>
    </div>
  );
}
