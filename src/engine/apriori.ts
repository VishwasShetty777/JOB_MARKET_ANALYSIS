import Papa from 'papaparse';
import type { AprioriParams, AprioriResult, AssociationRule, FrequentItemset } from '../types/job';

function keyOf(sortedIndices: number[]): string {
  return sortedIndices.join('|');
}

function getProperSubsets(items: number[]): number[][] {
  const n = items.length;
  const subsets: number[][] = [];
  const totalMasks = 1 << n;
  for (let mask = 1; mask < totalMasks - 1; mask++) {
    const sub: number[] = [];
    for (let bit = 0; bit < n; bit++) {
      if (mask & (1 << bit)) sub.push(items[bit]);
    }
    subsets.push(sub);
  }
  return subsets;
}

/**
 * Genuine client-side Apriori Frequent Itemset Mining & Association Rule Generation.
 * Uses Apriori self-join and downward-closure pruning across skill baskets.
 */
export function runApriori(baskets: string[][], params: AprioriParams): AprioriResult {
  const startTime = performance.now();
  const totalTransactions = baskets.length;

  if (totalTransactions === 0) {
    return {
      rules: [],
      frequentItemsetsCount: 0,
      itemsetsBySize: {},
      totalTransactions: 0,
      executionMs: 0,
    };
  }

  const maxItemsetSize = params.maxItemsetSize ?? 3;
  const minCount = Math.max(1, Math.ceil(params.minSupport * totalTransactions));

  // Map skills to compact integer IDs sorted alphabetically for deterministic Apriori join
  const skillFreq = new Map<string, number>();
  for (const basket of baskets) {
    const unique = new Set(basket);
    for (const s of unique) {
      skillFreq.set(s, (skillFreq.get(s) ?? 0) + 1);
    }
  }

  const frequentSkillNames = Array.from(skillFreq.entries())
    .filter(([, count]) => count >= minCount)
    .map(([skill]) => skill)
    .sort();

  const skillToId = new Map<string, number>();
  frequentSkillNames.forEach((s, idx) => skillToId.set(s, idx));

  // Convert transactions to integer bit/Set representations of frequent 1-items
  const txSets: Set<number>[] = baskets.map((basket) => {
    const set = new Set<number>();
    for (const s of basket) {
      const id = skillToId.get(s);
      if (id !== undefined) set.add(id);
    }
    return set;
  });

  // L1
  const supportCountMap = new Map<string, number>();
  const levels: number[][][] = []; // levels[0] = L1, levels[1] = L2, ...
  const itemsetsBySize: Record<number, number> = {};
  const allFrequentItemsets: FrequentItemset[] = [];

  const l1: number[][] = [];
  for (let id = 0; id < frequentSkillNames.length; id++) {
    const count = skillFreq.get(frequentSkillNames[id]) ?? 0;
    const item = [id];
    const k = keyOf(item);
    supportCountMap.set(k, count);
    l1.push(item);
    allFrequentItemsets.push({
      items: [frequentSkillNames[id]],
      key: k,
      count,
      support: count / totalTransactions,
    });
  }
  levels.push(l1);
  itemsetsBySize[1] = l1.length;

  // Iteratively build Lk for k = 2 .. maxItemsetSize
  for (let k = 2; k <= maxItemsetSize; k++) {
    const prevLevel = levels[k - 2];
    if (!prevLevel || prevLevel.length < 2) break;

    const prevKeySet = new Set(prevLevel.map((arr) => keyOf(arr)));
    const candidates: number[][] = [];

    for (let i = 0; i < prevLevel.length; i++) {
      for (let j = i + 1; j < prevLevel.length; j++) {
        const a = prevLevel[i];
        const b = prevLevel[j];

        // Join condition: first k-2 elements match
        let prefixMatches = true;
        for (let p = 0; p < k - 2; p++) {
          if (a[p] !== b[p]) {
            prefixMatches = false;
            break;
          }
        }
        if (!prefixMatches) break; // prevLevel is lexicographically sorted

        const candidate = [...a, b[k - 2]];

        // Downward-closure (anti-monotonicity) pruning: all (k-1)-subsets must be frequent
        let allSubsetsFrequent = true;
        for (let skip = 0; skip < candidate.length; skip++) {
          const sub = candidate.filter((_, idx) => idx !== skip);
          if (!prevKeySet.has(keyOf(sub))) {
            allSubsetsFrequent = false;
            break;
          }
        }
        if (allSubsetsFrequent) {
          candidates.push(candidate);
        }
      }
    }

    if (candidates.length === 0) break;

    const lk: number[][] = [];
    for (const cand of candidates) {
      let count = 0;
      for (let t = 0; t < txSets.length; t++) {
        const tx = txSets[t];
        if (tx.size < k) continue;
        let hasAll = true;
        for (let c = 0; c < cand.length; c++) {
          if (!tx.has(cand[c])) {
            hasAll = false;
            break;
          }
        }
        if (hasAll) count++;
      }

      if (count >= minCount) {
        const kStr = keyOf(cand);
        supportCountMap.set(kStr, count);
        lk.push(cand);
        allFrequentItemsets.push({
          items: cand.map((id) => frequentSkillNames[id]),
          key: kStr,
          count,
          support: count / totalTransactions,
        });
      }
    }

    if (lk.length === 0) break;
    levels.push(lk);
    itemsetsBySize[k] = lk.length;
  }

  // Generate Association Rules A -> B from Lk (k >= 2)
  const rules: AssociationRule[] = [];
  for (let levelIdx = 1; levelIdx < levels.length; levelIdx++) {
    for (const itemset of levels[levelIdx]) {
      const unionKey = keyOf(itemset);
      const unionCount = supportCountMap.get(unionKey) ?? 0;
      const unionSupport = unionCount / totalTransactions;

      const subsets = getProperSubsets(itemset);
      for (const ant of subsets) {
        const antSet = new Set(ant);
        const cons = itemset.filter((id) => !antSet.has(id));

        const antCount = supportCountMap.get(keyOf(ant)) ?? 0;
        const consCount = supportCountMap.get(keyOf(cons)) ?? 0;
        if (antCount === 0 || consCount === 0) continue;

        const antSupport = antCount / totalTransactions;
        const consSupport = consCount / totalTransactions;
        const confidence = unionSupport / antSupport;
        const lift = confidence / consSupport;

        if (confidence >= params.minConfidence && lift >= params.minLift) {
          const antNames = ant.map((id) => frequentSkillNames[id]);
          const consNames = cons.map((id) => frequentSkillNames[id]);
          const antLabel = antNames.join(' + ');
          const consLabel = consNames.join(' + ');
          rules.push({
            id: `${antLabel}=>${consLabel}`,
            antecedent: antNames,
            consequent: consNames,
            antecedentLabel: antLabel,
            consequentLabel: consLabel,
            supportCount: unionCount,
            support: unionSupport,
            confidence,
            lift,
          });
        }
      }
    }
  }

  // Sort by Lift desc, then Confidence desc, then Support desc
  rules.sort((a, b) => {
    if (Math.abs(b.lift - a.lift) > 1e-6) return b.lift - a.lift;
    if (Math.abs(b.confidence - a.confidence) > 1e-6) return b.confidence - a.confidence;
    return b.support - a.support;
  });

  return {
    rules,
    frequentItemsetsCount: allFrequentItemsets.length,
    itemsetsBySize,
    totalTransactions,
    executionMs: Math.round((performance.now() - startTime) * 10) / 10,
  };
}

export function serializeRulesToCsv(rules: AssociationRule[]): string {
  const rows = rules.map((r) => ({
    antecedent: r.antecedentLabel,
    consequent: r.consequentLabel,
    support_count: r.supportCount,
    support: r.support.toFixed(4),
    confidence_pct: (r.confidence * 100).toFixed(2),
    lift: r.lift.toFixed(3),
  }));
  return Papa.unparse(rows);
}
