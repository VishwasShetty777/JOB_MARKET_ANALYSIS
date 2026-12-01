import type { RawJobRow } from '../types/job';

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function maybeCased(rng: () => number, skill: string): string {
  const variants: Record<string, string[]> = {
    python: ['Python', 'python', 'PYTHON', 'Python 3'],
    sql: ['SQL', 'sql', 'MySQL', 'PostgreSQL / SQL'],
    java: ['Java', 'java', 'JAVA', 'Java 17'],
    aws: ['AWS', 'aws', 'Amazon Web Services'],
    azure: ['Azure', 'AZURE', 'Microsoft Azure'],
    gcp: ['GCP', 'gcp', 'Google Cloud'],
    docker: ['Docker', 'docker', 'DOCKER'],
    kubernetes: ['Kubernetes', 'kubernetes', 'K8s', 'k8s'],
    spark: ['Spark', 'PySpark', 'Apache Spark', 'spark'],
    hadoop: ['Hadoop', 'hadoop', 'Apache Hadoop'],
    kafka: ['Kafka', 'Apache Kafka', 'kafka'],
    airflow: ['Airflow', 'Apache Airflow', 'airflow'],
    pandas: ['Pandas', 'pandas', 'PANDAS'],
    'machine learning': ['Machine Learning', 'machine learning', 'ML', 'Scikit-Learn'],
    'deep learning': ['Deep Learning', 'deep learning', 'DL'],
    nlp: ['NLP', 'nlp', 'Natural Language Processing'],
    'power bi': ['Power BI', 'power bi', 'PowerBI'],
    tableau: ['Tableau', 'tableau', 'TABLEAU'],
    excel: ['Excel', 'MS Excel', 'excel'],
    react: ['React', 'React.js', 'react.js', 'ReactJS'],
    'node.js': ['Node.js', 'NodeJS', 'node.js', 'Node'],
    javascript: ['JavaScript', 'javascript', 'JS', 'ES6'],
    'spring boot': ['Spring Boot', 'spring boot', 'SpringBoot'],
    git: ['Git', 'git', 'GitHub'],
    linux: ['Linux', 'linux', 'Unix/Linux'],
    fastapi: ['FastAPI', 'fastapi', 'Fast API'],
    mongodb: ['MongoDB', 'mongodb', 'Mongo DB'],
    typescript: ['TypeScript', 'typescript', 'TS'],
    postgresql: ['PostgreSQL', 'Postgres', 'postgresql'],
    pytorch: ['PyTorch', 'pytorch'],
    terraform: ['Terraform', 'terraform'],
    'ci/cd': ['CI/CD', 'ci/cd', 'Jenkins / CI-CD'],
  };
  const list = variants[skill];
  return list ? pick(rng, list) : skill;
}

interface RoleTemplate {
  titles: string[];
  coreSkills: string[];
  secondarySkills: string[];
  lpaMin: number;
  lpaMax: number;
  weight: number;
}

const ROLE_TEMPLATES: RoleTemplate[] = [
  {
    titles: [
      'Jr. Data Engg',
      'Data Engineer - I',
      'ETL / Spark Developer',
      'Senior Data Engineer',
      'Big Data & PySpark Engineer',
      'Data Pipeline Engineer',
    ],
    coreSkills: ['python', 'sql', 'spark'],
    secondarySkills: ['airflow', 'kafka', 'hadoop', 'aws', 'azure', 'gcp', 'linux', 'docker', 'git'],
    lpaMin: 7,
    lpaMax: 22,
    weight: 0.18,
  },
  {
    titles: [
      'ML Engineer',
      'Data Scientist',
      'Sr. Data Scientist (NLP)',
      'AI / Machine Learning Engineer',
      'Applied Scientist - ML',
      'Junior ML Engineer',
    ],
    coreSkills: ['python', 'machine learning', 'pandas'],
    secondarySkills: ['sql', 'deep learning', 'nlp', 'pytorch', 'fastapi', 'docker', 'aws', 'git'],
    lpaMin: 9,
    lpaMax: 26,
    weight: 0.17,
  },
  {
    titles: [
      'BI Developer',
      'Data Analyst',
      'Business Analyst - Analytics',
      'Power BI / Reporting Analyst',
      'Senior Product Data Analyst',
      'MIS & Data Analyst',
    ],
    coreSkills: ['sql', 'excel'],
    secondarySkills: ['power bi', 'tableau', 'python', 'pandas', 'git'],
    lpaMin: 4.5,
    lpaMax: 13,
    weight: 0.16,
  },
  {
    titles: [
      'SDE-1 (Backend)',
      'Backend Developer - Java',
      'Python Backend Engineer',
      'Senior Java Spring Boot Dev',
      'API & Microservices Developer',
      'Backend SDE - II',
    ],
    coreSkills: ['git', 'sql'],
    secondarySkills: ['java', 'spring boot', 'python', 'fastapi', 'node.js', 'postgresql', 'mongodb', 'docker', 'kafka', 'linux', 'aws'],
    lpaMin: 6.5,
    lpaMax: 21,
    weight: 0.16,
  },
  {
    titles: [
      'Frontend Engineer (React)',
      'UI / React.js Developer',
      'Jr. Frontend Developer',
      'Senior Frontend Engg',
      'Web UI Engineer',
    ],
    coreSkills: ['javascript', 'react', 'git'],
    secondarySkills: ['typescript', 'node.js', 'docker', 'ci/cd'],
    lpaMin: 5,
    lpaMax: 16,
    weight: 0.10,
  },
  {
    titles: [
      'Full Stack Developer (MERN)',
      'Fullstack Software Engineer',
      'SDE - Full Stack',
      'Full-Stack JS Engineer',
    ],
    coreSkills: ['javascript', 'react', 'node.js'],
    secondarySkills: ['mongodb', 'typescript', 'sql', 'postgresql', 'docker', 'aws', 'git'],
    lpaMin: 6,
    lpaMax: 19,
    weight: 0.10,
  },
  {
    titles: [
      'AWS Infrastructure Engineer',
      'DevOps / SRE Engineer',
      'Cloud Platform Engineer',
      'Kubernetes DevOps Specialist',
      'Site Reliability Engineer',
    ],
    coreSkills: ['linux', 'docker', 'kubernetes'],
    secondarySkills: ['aws', 'azure', 'gcp', 'terraform', 'ci/cd', 'python', 'git'],
    lpaMin: 8,
    lpaMax: 24,
    weight: 0.10,
  },
  {
    titles: [
      'Associate Technical Consultant',
      'Systems Integration Specialist',
      'Enterprise Support Engineer',
    ],
    coreSkills: ['sql', 'linux'],
    secondarySkills: ['python', 'java', 'git', 'excel', 'aws'],
    lpaMin: 4,
    lpaMax: 10,
    weight: 0.03,
  },
];

const LOCATIONS = [
  'Bengaluru, Karnataka',
  'Hyderabad, Telangana',
  'Pune, Maharashtra',
  'Mumbai, Maharashtra',
  'Gurugram, Haryana',
  'Chennai, Tamil Nadu',
  'Remote',
] as const;

const LOCATION_WEIGHTS = [0.34, 0.18, 0.15, 0.11, 0.10, 0.07, 0.05];

function pickWeightedLocation(rng: () => number): string {
  const r = rng();
  let acc = 0;
  for (let i = 0; i < LOCATIONS.length; i++) {
    acc += LOCATION_WEIGHTS[i];
    if (r <= acc) return LOCATIONS[i];
  }
  return LOCATIONS[0];
}

function pickTemplate(rng: () => number): RoleTemplate {
  const r = rng();
  let acc = 0;
  for (const tpl of ROLE_TEMPLATES) {
    acc += tpl.weight;
    if (r <= acc) return tpl;
  }
  return ROLE_TEMPLATES[0];
}

function formatMessySalary(rng: () => number, minLpa: number, maxLpa: number): string | null {
  const roll = rng();
  if (roll < 0.14) return 'Not Disclosed';
  if (roll < 0.20) return null;

  const span = maxLpa - minLpa;
  const low = Math.round((minLpa + rng() * span * 0.55) * 2) / 2;
  const high = Math.round((low + 2 + rng() * Math.max(2, span * 0.4)) * 2) / 2;

  const formatKind = rng();
  if (formatKind < 0.28) {
    return `${low}-${high} Lacs PA`;
  }
  if (formatKind < 0.56) {
    return `${low} - ${high} LPA`;
  }
  if (formatKind < 0.78) {
    const lowInr = Math.round(low * 100000).toLocaleString('en-IN');
    const highInr = Math.round(high * 100000).toLocaleString('en-IN');
    return `₹${lowInr} - ₹${highInr}`;
  }
  if (formatKind < 0.92) {
    return `${low.toFixed(1)} - ${high.toFixed(1)} Lakhs/yr`;
  }
  return `${Math.round(((low + high) / 2) * 10) / 10} LPA`;
}

function buildMessySkills(rng: () => number, tpl: RoleTemplate): string {
  const chosen = new Set<string>();

  // Guarantee core stack coherence while adding realistic variance
  for (const c of tpl.coreSkills) {
    if (rng() < 0.88) chosen.add(c);
  }

  // Ensure backend role picks either Java+Spring Boot or Python+FastAPI or Node.js cleanly
  if (tpl.titles[0].startsWith('SDE-1')) {
    const sub = rng();
    if (sub < 0.42) {
      chosen.add('java');
      if (rng() < 0.82) chosen.add('spring boot');
    } else if (sub < 0.75) {
      chosen.add('python');
      if (rng() < 0.68) chosen.add('fastapi');
      chosen.add('postgresql');
    } else {
      chosen.add('node.js');
      chosen.add('javascript');
      chosen.add('mongodb');
    }
  }

  // Ensure Data Analyst gets Power BI or Tableau strongly
  if (tpl.titles[0] === 'BI Developer') {
    if (rng() < 0.72) chosen.add('power bi');
    if (rng() < 0.55) chosen.add('tableau');
  }

  const targetExtras = 2 + Math.floor(rng() * 4);
  for (let i = 0; i < targetExtras; i++) {
    chosen.add(pick(rng, tpl.secondarySkills));
  }

  if (chosen.size < 3) {
    chosen.add(tpl.coreSkills[0]);
    chosen.add(tpl.secondarySkills[0]);
  }

  const formatted = Array.from(chosen).map((s) => maybeCased(rng, s));
  const delimiter = pick(rng, [', ', ' | ', ' / ', ', ']);
  return formatted.join(delimiter);
}

/**
 * Generates 1,200 realistic, intentionally dirty Indian tech job postings
 * with ~50 exact duplicates and ~2.5% missing titles/skills.
 */
export function generateSampleMessyDataset(seed = 20261201): RawJobRow[] {
  const rng = createRng(seed);
  const totalTarget = 1200;
  const exactDuplicateCount = 50;
  const baseCount = totalTarget - exactDuplicateCount; // 1,150 base rows

  const baseRows: Omit<RawJobRow, 'rowIndex'>[] = [];

  for (let i = 0; i < baseCount; i++) {
    const tpl = pickTemplate(rng);
    const title = pick(rng, tpl.titles);
    const salary = formatMessySalary(rng, tpl.lpaMin, tpl.lpaMax);
    const skills = buildMessySkills(rng, tpl);
    const location = pickWeightedLocation(rng);

    baseRows.push({
      rawTitle: title,
      rawSalary: salary,
      rawSkills: skills,
      rawLocation: location,
    });
  }

  // Inject ~2.5% missing (null / empty) job titles & skill strings (~30 rows)
  const missingIndices = new Set<number>();
  while (missingIndices.size < 30) {
    missingIndices.add(Math.floor(rng() * baseCount));
  }
  let toggle = 0;
  for (const idx of missingIndices) {
    if (toggle % 2 === 0) {
      baseRows[idx].rawTitle = toggle % 4 === 0 ? null : '   ';
    } else {
      baseRows[idx].rawSkills = toggle % 4 === 1 ? null : '';
    }
    toggle++;
  }

  // Add exactly 50 exact duplicate rows sampled from valid rows so deduplication catches ~50
  const validBase = baseRows.filter((r) => r.rawTitle && r.rawSkills);
  const combined: Omit<RawJobRow, 'rowIndex'>[] = [...baseRows];
  for (let d = 0; d < exactDuplicateCount; d++) {
    const src = validBase[(d * 17) % validBase.length];
    combined.push({ ...src });
  }

  // Deterministic Fisher-Yates shuffle so duplicates & nulls appear naturally throughout the dataset
  for (let i = combined.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }

  return combined.map((row, idx) => ({
    rowIndex: idx + 1,
    ...row,
  }));
}
