export const STANDARD_ROLES = [
  'Data Engineer',
  'Data Scientist / ML',
  'Data Analyst',
  'Backend Developer',
  'Frontend Developer',
  'Full Stack Developer',
  'Cloud / DevOps',
  'Other Tech',
] as const;

export type StandardRole = (typeof STANDARD_ROLES)[number];

export interface RawJobRow {
  rowIndex: number;
  rawTitle: string | null;
  rawSalary: string | null;
  rawSkills: string | null;
  rawLocation: string | null;
}

export type DropReason = 'duplicate' | 'missing_fields' | 'insufficient_skills' | null;

export interface CleanJobRow {
  id: number;
  rawRowIndex: number;
  rawTitle: string;
  rawSalary: string;
  rawSkills: string;
  rawLocation: string;
  role: StandardRole;
  avg_lpa: number | null;
  skills: string[];
  city: string;
}

export interface RawDispositionRow {
  raw: RawJobRow;
  status: 'kept' | 'dropped';
  dropReason: DropReason;
  cleaned?: CleanJobRow;
}

export interface WranglingAudit {
  rawRowCount: number;
  duplicatesRemoved: number;
  nullsDropped: number;
  insufficientSkillsDropped: number;
  finalCleanRows: number;
  salaryDisclosedCount: number;
  salaryParseSuccessRate: number; // % of final clean rows with valid numeric avg_lpa
  nonDisclosedCount: number;
  avgSkillsPerPosting: number;
  uniqueSkillsFound: number;
  executionMs: number;
}

export interface WranglingResult {
  cleanRows: CleanJobRow[];
  audit: WranglingAudit;
  previewRows: CleanJobRow[]; // First 15 clean rows paired with their raw fields
  dispositionSample: RawDispositionRow[]; // First 30 raw rows showing kept/dropped status
  droppedSample: RawDispositionRow[]; // Sample of dropped rows for audit inspection
}

export interface ColumnMapping {
  titleCol: string;
  salaryCol: string;
  skillsCol: string;
  locationCol: string;
}

export interface FrequentItemset {
  items: string[];
  key: string;
  count: number;
  support: number;
}

export interface AssociationRule {
  id: string;
  antecedent: string[];
  consequent: string[];
  antecedentLabel: string;
  consequentLabel: string;
  supportCount: number;
  support: number; // 0..1
  confidence: number; // 0..1
  lift: number;
}

export interface AprioriParams {
  minSupport: number;
  minConfidence: number;
  minLift: number;
  maxItemsetSize?: number;
}

export interface AprioriResult {
  rules: AssociationRule[];
  frequentItemsetsCount: number;
  itemsetsBySize: Record<number, number>;
  totalTransactions: number;
  executionMs: number;
}

export interface ClusterSkillWeight {
  skill: string;
  weight: number; // centroid coordinate (0..1 fraction of jobs in cluster with this skill)
  count: number;
}

export interface ClusterSummary {
  clusterId: number;
  label: string;
  topThreeSkills: string[];
  jobCount: number;
  sharePct: number;
  avgSalaryLpa: number | null;
  disclosedSalaryCount: number;
  dominantRole: StandardRole;
  topSkills: ClusterSkillWeight[];
}

export interface KMeansResult {
  k: number;
  assignments: number[];
  clusters: ClusterSummary[];
  silhouetteScore: number;
  silhouetteSampled: boolean;
  iterations: number;
  inertia: number;
  vocabulary: string[];
  executionMs: number;
}

export interface RoleSalaryStat {
  role: StandardRole;
  count: number;
  disclosedCount: number;
  avgSalaryLpa: number | null;
  medianSalaryLpa: number | null;
}

export interface SkillFrequency {
  skill: string;
  count: number;
  pct: number;
}

export interface MissingSkillImpact {
  skill: string;
  roleDemandPct: number;
  roleDemandCount: number;
  inTop10: boolean;
  strongestCoOccurringUserSkill: string | null;
  coOccurrenceLift: number | null;
  coOccurrenceConfidence: number | null;
  ruleSource: 'apriori' | 'pairwise' | 'none';
}
