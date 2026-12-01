import type {
  CleanJobRow,
  ClusterSkillWeight,
  ClusterSummary,
  KMeansResult,
  StandardRole,
} from '../types/job';

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function squaredEuclidean(a: Float64Array, b: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return sum;
}

function euclidean(a: Float64Array, b: Float64Array): number {
  return Math.sqrt(squaredEuclidean(a, b));
}

/**
 * K-Means++ Clustering on the binary one-hot encoded skill matrix.
 */
export function runKMeansClustering(
  rows: CleanJobRow[],
  k: number,
  seed = 42
): KMeansResult {
  const startTime = performance.now();
  const n = rows.length;

  if (n === 0) {
    return {
      k,
      assignments: [],
      clusters: [],
      silhouetteScore: 0,
      silhouetteSampled: false,
      iterations: 0,
      inertia: 0,
      vocabulary: [],
      executionMs: 0,
    };
  }

  // Build sorted skill vocabulary from active clean rows
  const skillSet = new Set<string>();
  for (const row of rows) {
    for (const s of row.skills) skillSet.add(s);
  }
  const vocabulary = Array.from(skillSet).sort();
  const dims = vocabulary.length;
  const skillToIdx = new Map<string, number>();
  vocabulary.forEach((s, idx) => skillToIdx.set(s, idx));

  // One-hot encode binary skill matrix X (N x D)
  const matrix: Float64Array[] = rows.map((row) => {
    const vec = new Float64Array(dims);
    for (const s of row.skills) {
      const idx = skillToIdx.get(s);
      if (idx !== undefined) vec[idx] = 1;
    }
    return vec;
  });

  const effectiveK = Math.min(Math.max(1, k), n);
  const rng = createRng(seed);

  // K-Means++ initialization
  const centroids: Float64Array[] = [];
  const firstIdx = Math.floor(rng() * n);
  centroids.push(new Float64Array(matrix[firstIdx]));

  const minDistSq = new Float64Array(n).fill(Infinity);
  for (let c = 1; c < effectiveK; c++) {
    let totalWeight = 0;
    const latestCentroid = centroids[c - 1];
    for (let i = 0; i < n; i++) {
      const dSq = squaredEuclidean(matrix[i], latestCentroid);
      if (dSq < minDistSq[i]) minDistSq[i] = dSq;
      totalWeight += minDistSq[i];
    }

    if (totalWeight <= 0) {
      const fallbackIdx = Math.floor(rng() * n);
      centroids.push(new Float64Array(matrix[fallbackIdx]));
      continue;
    }

    let threshold = rng() * totalWeight;
    let chosenIdx = n - 1;
    for (let i = 0; i < n; i++) {
      threshold -= minDistSq[i];
      if (threshold <= 0) {
        chosenIdx = i;
        break;
      }
    }
    centroids.push(new Float64Array(matrix[chosenIdx]));
  }

  // Lloyd's iterations
  const assignments = new Array<number>(n).fill(0);
  const maxIterations = 50;
  let iterations = 0;
  let inertia = 0;

  for (let iter = 0; iter < maxIterations; iter++) {
    iterations = iter + 1;
    let changed = false;
    inertia = 0;

    const counts = new Int32Array(effectiveK);
    const pointDistSq = new Float64Array(n);

    // Assignment step
    for (let i = 0; i < n; i++) {
      let bestCluster = 0;
      let bestDist = Infinity;
      for (let c = 0; c < effectiveK; c++) {
        const dSq = squaredEuclidean(matrix[i], centroids[c]);
        if (dSq < bestDist) {
          bestDist = dSq;
          bestCluster = c;
        }
      }
      if (assignments[i] !== bestCluster) {
        changed = true;
        assignments[i] = bestCluster;
      }
      counts[bestCluster]++;
      pointDistSq[i] = bestDist;
      inertia += bestDist;
    }

    // Handle any empty cluster by stealing the worst-fit point
    for (let c = 0; c < effectiveK; c++) {
      if (counts[c] === 0) {
        let worstIdx = 0;
        let worstDist = -1;
        for (let i = 0; i < n; i++) {
          if (counts[assignments[i]] > 1 && pointDistSq[i] > worstDist) {
            worstDist = pointDistSq[i];
            worstIdx = i;
          }
        }
        counts[assignments[worstIdx]]--;
        assignments[worstIdx] = c;
        counts[c]++;
        changed = true;
      }
    }

    // Update step: recompute centroids as mean of assigned binary vectors
    const sums: Float64Array[] = Array.from({ length: effectiveK }, () => new Float64Array(dims));
    for (let i = 0; i < n; i++) {
      const c = assignments[i];
      const vec = matrix[i];
      const sumVec = sums[c];
      for (let d = 0; d < dims; d++) {
        sumVec[d] += vec[d];
      }
    }

    for (let c = 0; c < effectiveK; c++) {
      const cnt = counts[c];
      if (cnt > 0) {
        const sumVec = sums[c];
        for (let d = 0; d < dims; d++) {
          centroids[c][d] = sumVec[d] / cnt;
        }
      }
    }

    if (!changed) break;
  }

  // Group indices per raw cluster ID and sort clusters by size descending for clean presentation
  const clusterMembers: number[][] = Array.from({ length: effectiveK }, () => []);
  for (let i = 0; i < n; i++) {
    clusterMembers[assignments[i]].push(i);
  }

  const order = Array.from({ length: effectiveK }, (_, c) => c).sort(
    (a, b) => clusterMembers[b].length - clusterMembers[a].length
  );
  const oldToNewId = new Array<number>(effectiveK);
  order.forEach((oldId, newIdx) => {
    oldToNewId[oldId] = newIdx;
  });

  const remappedAssignments = assignments.map((oldId) => oldToNewId[oldId]);

  // Compute Silhouette Score S in [-1, 1]
  // Exact for N <= 1800, uniform sample of 1200 for huge CSVs
  const silhouetteSampleLimit = 1800;
  const silhouetteSampled = n > silhouetteSampleLimit;
  const sampleIndices: number[] = [];
  if (!silhouetteSampled) {
    for (let i = 0; i < n; i++) sampleIndices.push(i);
  } else {
    const step = n / 1200;
    for (let s = 0; s < 1200; s++) {
      sampleIndices.push(Math.min(n - 1, Math.floor(s * step)));
    }
  }

  let silhouetteSum = 0;
  let validSilhouetteCount = 0;

  if (effectiveK > 1) {
    // Group sampled indices by remapped cluster ID
    const sampledByCluster: number[][] = Array.from({ length: effectiveK }, () => []);
    for (const idx of sampleIndices) {
      sampledByCluster[remappedAssignments[idx]].push(idx);
    }

    for (const i of sampleIndices) {
      const myCluster = remappedAssignments[i];
      const sameMembers = sampledByCluster[myCluster];
      if (sameMembers.length <= 1) {
        // Singleton cluster point contributes 0 by standard Silhouette definition
        validSilhouetteCount++;
        continue;
      }

      let intraSum = 0;
      for (const j of sameMembers) {
        if (i !== j) intraSum += euclidean(matrix[i], matrix[j]);
      }
      const a = intraSum / (sameMembers.length - 1);

      let b = Infinity;
      for (let c = 0; c < effectiveK; c++) {
        if (c === myCluster || sampledByCluster[c].length === 0) continue;
        const otherMembers = sampledByCluster[c];
        let interSum = 0;
        for (const j of otherMembers) {
          interSum += euclidean(matrix[i], matrix[j]);
        }
        const meanDist = interSum / otherMembers.length;
        if (meanDist < b) b = meanDist;
      }

      if (Number.isFinite(b) && Math.max(a, b) > 0) {
        silhouetteSum += (b - a) / Math.max(a, b);
      }
      validSilhouetteCount++;
    }
  }

  const silhouetteScore =
    validSilhouetteCount > 0
      ? Math.round((silhouetteSum / validSilhouetteCount) * 1000) / 1000
      : 0;

  // Build ClusterSummary cards
  const clusters: ClusterSummary[] = order.map((oldId, newIdx) => {
    const memberIndices = clusterMembers[oldId];
    const centroid = centroids[oldId];
    const jobCount = memberIndices.length;

    const skillWeights: ClusterSkillWeight[] = vocabulary
      .map((skill, d) => ({
        skill,
        weight: Math.round(centroid[d] * 1000) / 1000,
        count: Math.round(centroid[d] * jobCount),
      }))
      .filter((sw) => sw.weight > 0)
      .sort((a, b) => b.weight - a.weight || a.skill.localeCompare(b.skill));

    const topThreeSkills = skillWeights.slice(0, 3).map((s) => s.skill);
    const label =
      topThreeSkills.length > 0
        ? `Cluster ${newIdx + 1}: ${topThreeSkills.join(' + ')}`
        : `Cluster ${newIdx + 1}`;

    let salarySum = 0;
    let disclosedSalaryCount = 0;
    const roleCounts = new Map<StandardRole, number>();

    for (const idx of memberIndices) {
      const row = rows[idx];
      if (row.avg_lpa !== null) {
        salarySum += row.avg_lpa;
        disclosedSalaryCount++;
      }
      roleCounts.set(row.role, (roleCounts.get(row.role) ?? 0) + 1);
    }

    let dominantRole: StandardRole = 'Other Tech';
    let maxRoleCount = -1;
    for (const [r, cnt] of roleCounts.entries()) {
      if (cnt > maxRoleCount) {
        maxRoleCount = cnt;
        dominantRole = r;
      }
    }

    return {
      clusterId: newIdx + 1,
      label,
      topThreeSkills,
      jobCount,
      sharePct: Math.round((jobCount / n) * 1000) / 10,
      avgSalaryLpa:
        disclosedSalaryCount > 0
          ? Math.round((salarySum / disclosedSalaryCount) * 100) / 100
          : null,
      disclosedSalaryCount,
      dominantRole,
      topSkills: skillWeights.slice(0, 6),
    };
  });

  return {
    k: effectiveK,
    assignments: remappedAssignments,
    clusters,
    silhouetteScore,
    silhouetteSampled,
    iterations,
    inertia: Math.round(inertia * 10) / 10,
    vocabulary,
    executionMs: Math.round((performance.now() - startTime) * 10) / 10,
  };
}
