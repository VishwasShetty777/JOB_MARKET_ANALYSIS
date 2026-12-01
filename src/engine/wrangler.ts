import Papa from 'papaparse';
import type {
  CleanJobRow,
  RawDispositionRow,
  RawJobRow,
  WranglingAudit,
  WranglingResult,
} from '../types/job';
import { extractSkills, standardizeTitle } from './skillDictionary';

const MISSING_TOKENS = new Set(['', 'null', 'nan', 'na', 'n/a', 'none', 'undefined', '-']);

function normalizeMissing(val: string | null | undefined): string | null {
  if (val === null || val === undefined) return null;
  const trimmed = String(val).trim();
  if (MISSING_TOKENS.has(trimmed.toLowerCase())) return null;
  return trimmed;
}

/**
 * Regex salary parser converting messy Indian salary strings to numeric avg_lpa.
 * Handles LPA, Lacs/Lakhs, and full INR (> 1000 divided by 100,000).
 * Ignores "Not Disclosed", null, or unparseable strings.
 */
export function parseSalaryToLpa(rawSalary: string | null | undefined): number | null {
  const cleaned = normalizeMissing(rawSalary);
  if (!cleaned) return null;

  if (/not\s*disclosed|confidential|competitive|negotiable|as\s*per\s*industry|unpaid/i.test(cleaned)) {
    return null;
  }

  const isMonthly = /\b(?:per\s*month|\/\s*mo(?:nth)?|p\.?m\.?)\b/i.test(cleaned);

  // Strip currency symbols and commas so numbers like "₹9,00,000" become "900000"
  const normalizedText = cleaned
    .replace(/[₹$€]/g, ' ')
    .replace(/\b(?:inr|rs\.?)\b/gi, ' ')
    .replace(/,/g, '');

  const matches = normalizedText.match(/\d+(?:\.\d+)?/g);
  if (!matches || matches.length === 0) return null;

  const numericValues = matches
    .map((m) => parseFloat(m))
    .filter((n) => Number.isFinite(n) && n > 0)
    .slice(0, 2)
    .map((n) => {
      if (n > 1000) {
        const annualInr = isMonthly ? n * 12 : n;
        return annualInr / 100_000;
      }
      return isMonthly && n < 10 ? (n * 12) / 100 : n;
    });

  if (numericValues.length === 0) return null;

  const avg =
    numericValues.length === 1
      ? numericValues[0]
      : (numericValues[0] + numericValues[1]) / 2;

  // Guard against corrupt outliers outside reasonable Indian tech LPA bounds
  if (!Number.isFinite(avg) || avg <= 0.5 || avg > 200) return null;

  return Math.round(avg * 100) / 100;
}

/**
 * Clean Indian location strings by extracting the primary city name before the comma.
 */
export function cleanLocation(rawLocation: string | null | undefined): string {
  const normalized = normalizeMissing(rawLocation);
  if (!normalized) return 'Unspecified';

  const beforeComma = normalized.split(',')[0].trim();
  const primary = beforeComma.split('/')[0].trim();
  if (!primary) return 'Unspecified';

  // Normalize common city spelling variants while preserving clean casing
  const lower = primary.toLowerCase();
  if (lower === 'bangalore' || lower === 'bengaluru') return 'Bengaluru';
  if (lower === 'gurgaon' || lower === 'gurugram') return 'Gurugram';
  if (lower === 'remote' || lower === 'work from home' || lower === 'wfh') return 'Remote';

  return primary;
}

/**
 * Execute the 5-stage client-side Data Wrangling Pipeline.
 */
export function runWranglingPipeline(rawRows: RawJobRow[]): WranglingResult {
  const startTime = performance.now();

  const seenFingerprints = new Set<string>();
  const cleanRows: CleanJobRow[] = [];
  const dispositionSample: RawDispositionRow[] = [];
  const droppedSample: RawDispositionRow[] = [];

  let duplicatesRemoved = 0;
  let nullsDropped = 0;
  let insufficientSkillsDropped = 0;
  let salaryDisclosedCount = 0;
  let totalSkillsCount = 0;
  const uniqueSkillSet = new Set<string>();

  for (const row of rawRows) {
    const titleVal = row.rawTitle ?? '';
    const salaryVal = row.rawSalary ?? '';
    const skillsVal = row.rawSkills ?? '';
    const locationVal = row.rawLocation ?? '';

    // 1a. Exact row deduplication
    const fingerprint = `${titleVal.trim()}||${salaryVal.trim()}||${skillsVal.trim()}||${locationVal.trim()}`;
    if (seenFingerprints.has(fingerprint)) {
      duplicatesRemoved++;
      const dropped: RawDispositionRow = { raw: row, status: 'dropped', dropReason: 'duplicate' };
      if (dispositionSample.length < 30) dispositionSample.push(dropped);
      if (droppedSample.length < 25) droppedSample.push(dropped);
      continue;
    }
    seenFingerprints.add(fingerprint);

    // 1b. Drop rows missing titles or skills
    const cleanTitle = normalizeMissing(row.rawTitle);
    const cleanSkillString = normalizeMissing(row.rawSkills);
    if (!cleanTitle || !cleanSkillString) {
      nullsDropped++;
      const dropped: RawDispositionRow = { raw: row, status: 'dropped', dropReason: 'missing_fields' };
      if (dispositionSample.length < 30) dispositionSample.push(dropped);
      if (droppedSample.length < 25) droppedSample.push(dropped);
      continue;
    }

    // 4. Regex-based skill extraction & normalization (>= 2 extracted skills)
    const extractedSkills = extractSkills(cleanSkillString);
    if (extractedSkills.length < 2) {
      insufficientSkillsDropped++;
      const dropped: RawDispositionRow = {
        raw: row,
        status: 'dropped',
        dropReason: 'insufficient_skills',
      };
      if (dispositionSample.length < 30) dispositionSample.push(dropped);
      if (droppedSample.length < 25) droppedSample.push(dropped);
      continue;
    }

    // 2. Title standardization
    const role = standardizeTitle(cleanTitle);

    // 3. Regex salary parsing into numeric avg_lpa
    const avg_lpa = parseSalaryToLpa(row.rawSalary);
    if (avg_lpa !== null) {
      salaryDisclosedCount++;
    }

    // 5. Location cleaning
    const city = cleanLocation(row.rawLocation);

    totalSkillsCount += extractedSkills.length;
    for (const s of extractedSkills) uniqueSkillSet.add(s);

    const cleanRow: CleanJobRow = {
      id: cleanRows.length + 1,
      rawRowIndex: row.rowIndex,
      rawTitle: cleanTitle,
      rawSalary: normalizeMissing(row.rawSalary) ?? 'null',
      rawSkills: cleanSkillString,
      rawLocation: normalizeMissing(row.rawLocation) ?? 'null',
      role,
      avg_lpa,
      skills: extractedSkills,
      city,
    };

    cleanRows.push(cleanRow);

    if (dispositionSample.length < 30) {
      dispositionSample.push({
        raw: row,
        status: 'kept',
        dropReason: null,
        cleaned: cleanRow,
      });
    }
  }

  const finalCleanRows = cleanRows.length;
  const salaryParseSuccessRate =
    finalCleanRows > 0 ? Math.round((salaryDisclosedCount / finalCleanRows) * 1000) / 10 : 0;

  const audit: WranglingAudit = {
    rawRowCount: rawRows.length,
    duplicatesRemoved,
    nullsDropped,
    insufficientSkillsDropped,
    finalCleanRows,
    salaryDisclosedCount,
    salaryParseSuccessRate,
    nonDisclosedCount: finalCleanRows - salaryDisclosedCount,
    avgSkillsPerPosting:
      finalCleanRows > 0 ? Math.round((totalSkillsCount / finalCleanRows) * 10) / 10 : 0,
    uniqueSkillsFound: uniqueSkillSet.size,
    executionMs: Math.round((performance.now() - startTime) * 10) / 10,
  };

  return {
    cleanRows,
    audit,
    previewRows: cleanRows.slice(0, 15),
    dispositionSample,
    droppedSample,
  };
}

/**
 * Serialize cleaned rows to downloadable CSV string using PapaParse.
 */
export function serializeCleanRowsToCsv(cleanRows: CleanJobRow[]): string {
  const flat = cleanRows.map((r) => ({
    id: r.id,
    standardized_role: r.role,
    raw_title: r.rawTitle,
    avg_lpa: r.avg_lpa ?? '',
    city: r.city,
    skills: r.skills.join(', '),
    skill_count: r.skills.length,
  }));
  return Papa.unparse(flat);
}
