import { STANDARD_ROLES } from '../types/job';
import type {
  AssociationRule,
  CleanJobRow,
  MissingSkillImpact,
  RoleSalaryStat,
  SkillFrequency,
  StandardRole,
} from '../types/job';

export function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const med =
    sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  return Math.round(med * 100) / 100;
}

export function computeMean(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Math.round((sum / values.length) * 100) / 100;
}

export function computeTopSkills(rows: CleanJobRow[], limit = 12): SkillFrequency[] {
  if (rows.length === 0) return [];
  const counts = new Map<string, number>();
  for (const row of rows) {
    for (const skill of row.skills) {
      counts.set(skill, (counts.get(skill) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([skill, count]) => ({
      skill,
      count,
      pct: Math.round((count / rows.length) * 1000) / 10,
    }))
    .sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill))
    .slice(0, limit);
}

export function computeRoleSalaryStats(rows: CleanJobRow[]): RoleSalaryStat[] {
  const grouped = new Map<StandardRole, CleanJobRow[]>();
  for (const role of STANDARD_ROLES) {
    grouped.set(role, []);
  }
  for (const row of rows) {
    const arr = grouped.get(row.role);
    if (arr) arr.push(row);
  }

  return STANDARD_ROLES.map((role) => {
    const roleRows = grouped.get(role) ?? [];
    const salaries = roleRows
      .map((r) => r.avg_lpa)
      .filter((s): s is number => s !== null);

    return {
      role,
      count: roleRows.length,
      disclosedCount: salaries.length,
      avgSalaryLpa: computeMean(salaries),
      medianSalaryLpa: computeMedian(salaries),
    };
  }).filter((stat) => stat.count > 0);
}

export interface SkillGapAnalysis {
  targetRole: StandardRole;
  rolePostingsCount: number;
  top10Skills: SkillFrequency[];
  matchedTop10Skills: string[];
  marketReadinessScore: number;
  missingSkills: MissingSkillImpact[];
}

export function analyzeSkillGap(
  rows: CleanJobRow[],
  targetRole: StandardRole,
  userSkills: string[],
  minedRules: AssociationRule[]
): SkillGapAnalysis {
  const roleRows = rows.filter((r) => r.role === targetRole);
  const allRoleSkills = computeTopSkills(roleRows, 100);
  const top10Skills = allRoleSkills.slice(0, 10);
  const top10Set = new Set(top10Skills.map((s) => s.skill));

  const userSet = new Set(userSkills.map((s) => s.toLowerCase()));
  const matchedTop10Skills = top10Skills
    .filter((s) => userSet.has(s.skill))
    .map((s) => s.skill);

  const marketReadinessScore =
    top10Skills.length > 0
      ? Math.round((matchedTop10Skills.length / top10Skills.length) * 100)
      : 0;

  // Precompute pairwise counts across all clean rows as fallback if current Apriori thresholds exclude a pair
  const totalN = rows.length;
  const globalSkillCounts = new Map<string, number>();
  for (const row of rows) {
    for (const s of row.skills) {
      globalSkillCounts.set(s, (globalSkillCounts.get(s) ?? 0) + 1);
    }
  }

  const missingSkills: MissingSkillImpact[] = allRoleSkills
    .filter((s) => !userSet.has(s.skill))
    .slice(0, 15)
    .map((item) => {
      // 1. Search mined Apriori association rules where antecedent matches user's skills & consequent includes missing skill
      const exactAntecedentRules = minedRules.filter(
        (r) =>
          r.consequent.includes(item.skill) &&
          r.antecedent.every((a) => userSet.has(a))
      );
      const partialAntecedentRules =
        exactAntecedentRules.length > 0
          ? exactAntecedentRules
          : minedRules.filter(
              (r) =>
                r.consequent.includes(item.skill) &&
                r.antecedent.some((a) => userSet.has(a))
            );

      if (partialAntecedentRules.length > 0) {
        const bestRule = [...partialAntecedentRules].sort((a, b) => {
          if (Math.abs(b.lift - a.lift) > 1e-6) return b.lift - a.lift;
          return b.confidence - a.confidence;
        })[0];

        const matchedUserSkills = bestRule.antecedent.filter((a) => userSet.has(a));
        return {
          skill: item.skill,
          roleDemandPct: item.pct,
          roleDemandCount: item.count,
          inTop10: top10Set.has(item.skill),
          strongestCoOccurringUserSkill: matchedUserSkills.join(' + '),
          coOccurrenceLift: Math.round(bestRule.lift * 100) / 100,
          coOccurrenceConfidence: Math.round(bestRule.confidence * 1000) / 10,
          ruleSource: 'apriori',
        };
      }

      // 2. Pairwise fallback if no mined rule passed the active Apriori slider thresholds
      let bestPairSkill: string | null = null;
      let bestPairLift = 0;
      let bestPairConf = 0;

      if (totalN > 0 && userSet.size > 0) {
        const targetCount = globalSkillCounts.get(item.skill) ?? 0;
        if (targetCount > 0) {
          for (const uSkill of userSet) {
            const uCount = globalSkillCounts.get(uSkill) ?? 0;
            if (uCount === 0) continue;
            let both = 0;
            for (const row of rows) {
              if (row.skills.includes(uSkill) && row.skills.includes(item.skill)) {
                both++;
              }
            }
            if (both === 0) continue;
            const conf = both / uCount;
            const lift = conf / (targetCount / totalN);
            if (lift > bestPairLift) {
              bestPairLift = lift;
              bestPairConf = conf;
              bestPairSkill = uSkill;
            }
          }
        }
      }

      return {
        skill: item.skill,
        roleDemandPct: item.pct,
        roleDemandCount: item.count,
        inTop10: top10Set.has(item.skill),
        strongestCoOccurringUserSkill: bestPairSkill,
        coOccurrenceLift: bestPairSkill ? Math.round(bestPairLift * 100) / 100 : null,
        coOccurrenceConfidence: bestPairSkill ? Math.round(bestPairConf * 1000) / 10 : null,
        ruleSource: bestPairSkill ? 'pairwise' : 'none',
      };
    });

  return {
    targetRole,
    rolePostingsCount: roleRows.length,
    top10Skills,
    matchedTop10Skills,
    marketReadinessScore,
    missingSkills,
  };
}
