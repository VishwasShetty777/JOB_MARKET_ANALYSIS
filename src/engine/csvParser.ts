import Papa from 'papaparse';
import type { ColumnMapping, RawJobRow } from '../types/job';

export interface ParsedCsvPayload {
  headers: string[];
  records: Record<string, unknown>[];
  detectedMapping: ColumnMapping;
  rawRows: RawJobRow[];
}

function scoreHeader(header: string, patterns: RegExp[]): number {
  const clean = header.trim().toLowerCase();
  for (let i = 0; i < patterns.length; i++) {
    if (patterns[i].test(clean)) {
      return patterns.length - i;
    }
  }
  return 0;
}

export function detectColumns(headers: string[]): ColumnMapping {
  const titlePatterns = [
    /^job[_\s-]*title$/,
    /^title$/,
    /^role$/,
    /^designation$/,
    /job[_\s-]*title|position|role|title|designation/,
  ];
  const salaryPatterns = [
    /^salary$/,
    /^package$/,
    /^ctc$/,
    /^lpa$/,
    /salary|package|ctc|compensation|pay|lpa|stipend/,
  ];
  const skillsPatterns = [
    /^key[_\s-]*skills$/,
    /^skills$/,
    /^it[_\s-]*skills$/,
    /^tech[_\s-]*stack$/,
    /skill|stack|competenc|technolog/,
  ];
  const locationPatterns = [
    /^location$/,
    /^job[_\s-]*location$/,
    /^city$/,
    /location|city|place|region|area/,
  ];

  const pickBest = (patterns: RegExp[], exclude: Set<string>): string => {
    let bestHeader = '';
    let bestScore = 0;
    for (const h of headers) {
      if (exclude.has(h)) continue;
      const s = scoreHeader(h, patterns);
      if (s > bestScore) {
        bestScore = s;
        bestHeader = h;
      }
    }
    return bestHeader;
  };

  const used = new Set<string>();
  const titleCol = pickBest(titlePatterns, used) || headers[0] || '';
  if (titleCol) used.add(titleCol);

  const skillsCol = pickBest(skillsPatterns, used) || headers[1] || '';
  if (skillsCol) used.add(skillsCol);

  const salaryCol = pickBest(salaryPatterns, used) || '';
  if (salaryCol) used.add(salaryCol);

  const locationCol = pickBest(locationPatterns, used) || '';

  return { titleCol, salaryCol, skillsCol, locationCol };
}

export function mapRecordsToRawRows(
  records: Record<string, unknown>[],
  mapping: ColumnMapping
): RawJobRow[] {
  return records.map((rec, idx) => {
    const readCell = (col: string): string | null => {
      if (!col || !(col in rec)) return null;
      const val = rec[col];
      if (val === null || val === undefined) return null;
      return String(val);
    };
    return {
      rowIndex: idx + 1,
      rawTitle: readCell(mapping.titleCol),
      rawSalary: readCell(mapping.salaryCol),
      rawSkills: readCell(mapping.skillsCol),
      rawLocation: readCell(mapping.locationCol),
    };
  });
}

export function parseCustomCsvFile(file: File): Promise<ParsedCsvPayload> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0 && results.data.length === 0) {
          reject(new Error(results.errors[0].message || 'Failed to parse CSV file.'));
          return;
        }
        const headers = results.meta.fields ?? [];
        if (headers.length === 0 || results.data.length === 0) {
          reject(new Error('CSV file appears empty or missing column headers.'));
          return;
        }
        const detectedMapping = detectColumns(headers);
        const rawRows = mapRecordsToRawRows(results.data, detectedMapping);
        resolve({
          headers,
          records: results.data,
          detectedMapping,
          rawRows,
        });
      },
      error: (err) => {
        reject(err);
      },
    });
  });
}
