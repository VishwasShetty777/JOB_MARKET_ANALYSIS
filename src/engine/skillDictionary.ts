import type { StandardRole } from '../types/job';

export interface SkillDefinition {
  canonical: string;
  patterns: RegExp[];
}

export const SKILL_DICTIONARY: SkillDefinition[] = [
  { canonical: 'python', patterns: [/(?<![a-z0-9])python(?:\s*3)?(?![a-z0-9])/i] },
  {
    canonical: 'sql',
    patterns: [/(?<![a-z0-9])(?:sql|my\s*sql|t-sql|pl\/sql|nosql)(?![a-z0-9])/i],
  },
  {
    canonical: 'postgresql',
    patterns: [/(?<![a-z0-9])(?:postgre\s*sql|postgres)(?![a-z0-9])/i],
  },
  {
    canonical: 'javascript',
    patterns: [/(?<![a-z0-9])(?:javascript|js|ecmascript|es6)(?![a-z0-9])/i],
  },
  {
    canonical: 'typescript',
    patterns: [/(?<![a-z0-9])(?:typescript|ts)(?![a-z0-9])/i],
  },
  {
    canonical: 'java',
    patterns: [/(?<![a-z0-9])java(?:\s*(?:8|11|17|21|ee))?(?![a-z0-9]|script)/i],
  },
  {
    canonical: 'aws',
    patterns: [/(?<![a-z0-9])(?:aws|amazon\s+web\s+services)(?![a-z0-9])/i],
  },
  {
    canonical: 'azure',
    patterns: [/(?<![a-z0-9])(?:microsoft\s+)?azure(?![a-z0-9])/i],
  },
  {
    canonical: 'gcp',
    patterns: [/(?<![a-z0-9])(?:gcp|google\s+cloud(?:\s+platform)?)(?![a-z0-9])/i],
  },
  {
    canonical: 'docker',
    patterns: [/(?<![a-z0-9])docker(?![a-z0-9])/i],
  },
  {
    canonical: 'kubernetes',
    patterns: [/(?<![a-z0-9])(?:kubernetes|k8s)(?![a-z0-9])/i],
  },
  {
    canonical: 'terraform',
    patterns: [/(?<![a-z0-9])terraform(?![a-z0-9])/i],
  },
  {
    canonical: 'ci/cd',
    patterns: [/(?<![a-z0-9])(?:ci\s*[/&-]\s*cd|cicd|jenkins|github\s+actions)(?![a-z0-9])/i],
  },
  {
    canonical: 'spark',
    patterns: [/(?<![a-z0-9])(?:apache\s+)?(?:py)?spark(?![a-z0-9])/i],
  },
  {
    canonical: 'hadoop',
    patterns: [/(?<![a-z0-9])(?:apache\s+)?hadoop(?![a-z0-9])/i],
  },
  {
    canonical: 'kafka',
    patterns: [/(?<![a-z0-9])(?:apache\s+)?kafka(?![a-z0-9])/i],
  },
  {
    canonical: 'airflow',
    patterns: [/(?<![a-z0-9])(?:apache\s+)?airflow(?![a-z0-9])/i],
  },
  {
    canonical: 'pandas',
    patterns: [/(?<![a-z0-9])pandas(?![a-z0-9])/i],
  },
  {
    canonical: 'machine learning',
    patterns: [/(?<![a-z0-9])(?:machine\s*learning|ml|scikit[-\s]*learn|sklearn)(?![a-z0-9])/i],
  },
  {
    canonical: 'deep learning',
    patterns: [/(?<![a-z0-9])(?:deep\s*learning|dl|neural\s*networks?)(?![a-z0-9])/i],
  },
  {
    canonical: 'pytorch',
    patterns: [/(?<![a-z0-9])pytorch(?![a-z0-9])/i],
  },
  {
    canonical: 'tensorflow',
    patterns: [/(?<![a-z0-9])tensorflow(?![a-z0-9])/i],
  },
  {
    canonical: 'nlp',
    patterns: [/(?<![a-z0-9])(?:nlp|natural\s+language\s+processing|llms?)(?![a-z0-9])/i],
  },
  {
    canonical: 'power bi',
    patterns: [/(?<![a-z0-9])power\s*bi(?![a-z0-9])/i],
  },
  {
    canonical: 'tableau',
    patterns: [/(?<![a-z0-9])tableau(?![a-z0-9])/i],
  },
  {
    canonical: 'excel',
    patterns: [/(?<![a-z0-9])(?:ms\s*)?excel(?![a-z0-9])/i],
  },
  {
    canonical: 'react',
    patterns: [/(?<![a-z0-9])react(?:\.?js)?(?![a-z0-9])/i],
  },
  {
    canonical: 'node.js',
    patterns: [/(?<![a-z0-9])node(?:\.?js)(?![a-z0-9])/i],
  },
  {
    canonical: 'spring boot',
    patterns: [/(?<![a-z0-9])spring\s*boot(?![a-z0-9])/i],
  },
  {
    canonical: 'git',
    patterns: [/(?<![a-z0-9])git(?:hub|lab)?(?![a-z0-9])/i],
  },
  {
    canonical: 'linux',
    patterns: [/(?<![a-z0-9])(?:linux|unix|bash|shell\s+scripting)(?![a-z0-9])/i],
  },
  {
    canonical: 'fastapi',
    patterns: [/(?<![a-z0-9])fast\s*api(?![a-z0-9])/i],
  },
  {
    canonical: 'mongodb',
    patterns: [/(?<![a-z0-9])mongo(?:\s*db)?(?![a-z0-9])/i],
  },
];

export const ALL_CANONICAL_SKILLS = SKILL_DICTIONARY.map((d) => d.canonical);

/**
 * Extract normalized canonical skills from a noisy delimited skill string.
 */
export function extractSkills(rawSkills: string): string[] {
  if (!rawSkills) return [];
  const found: string[] = [];
  for (const def of SKILL_DICTIONARY) {
    if (def.patterns.some((re) => re.test(rawSkills))) {
      found.push(def.canonical);
    }
  }
  return found;
}

interface RolePatternRule {
  role: StandardRole;
  patterns: RegExp[];
}

const ROLE_RULES: RolePatternRule[] = [
  {
    role: 'Data Engineer',
    patterns: [
      /\bdata\s*eng/i,
      /\betl\b/i,
      /\bspark\s*dev/i,
      /\bbig\s*data/i,
      /\bdata\s*pipeline/i,
      /\bdata\s*architect/i,
      /\banalytics\s*engineer/i,
    ],
  },
  {
    role: 'Data Scientist / ML',
    patterns: [
      /\bdata\s*scien/i,
      /\bml\s*eng/i,
      /\bmachine\s*learning/i,
      /\bai\s*eng/i,
      /\bnlp\b/i,
      /\bdeep\s*learning/i,
      /\bcomputer\s*vision/i,
      /\bresearch\s*scien/i,
    ],
  },
  {
    role: 'Data Analyst',
    patterns: [
      /\bdata\s*analy/i,
      /\bbusiness\s*analy/i,
      /\bbi\s*(?:dev|analy|eng)/i,
      /\bbusiness\s*intelligence/i,
      /\bproduct\s*analy/i,
      /\bpower\s*bi/i,
      /\btableau\b/i,
      /\breporting\s*analy/i,
    ],
  },
  {
    role: 'Full Stack Developer',
    patterns: [
      /\bfull[\s-]*stack/i,
      /\bmern\b/i,
      /\bmean\b/i,
      /\bsoftware\s*eng.*full/i,
    ],
  },
  {
    role: 'Frontend Developer',
    patterns: [
      /\bfront[\s-]*end/i,
      /\bui\s*(?:dev|eng)/i,
      /\breact(?:\.?js)?\s*(?:dev|eng)/i,
      /\bangular\s*(?:dev|eng)/i,
      /\bweb\s*ui\b/i,
    ],
  },
  {
    role: 'Backend Developer',
    patterns: [
      /\bback[\s-]*end/i,
      /\bjava\s*(?:dev|eng)/i,
      /\bpython\s*(?:dev|eng)/i,
      /\bnode(?:\.?js)?\s*(?:dev|eng)/i,
      /\bspring\s*boot/i,
      /\bapi\s*(?:dev|eng)/i,
      /\bsde[-\s]*\d*\s*\(?\s*backend/i,
      /\bsoftware\s*(?:dev|eng)/i,
      /\bsde\b/i,
    ],
  },
  {
    role: 'Cloud / DevOps',
    patterns: [
      /\bdevops\b/i,
      /\bcloud\b/i,
      /\bsre\b/i,
      /\bsite\s*reliability/i,
      /\baws\s*(?:infra|eng|arch)/i,
      /\bazure\s*(?:infra|eng|arch)/i,
      /\bgcp\s*(?:infra|eng|arch)/i,
      /\binfrastructure\s*eng/i,
      /\bplatform\s*eng/i,
      /\bkubernetes\b/i,
    ],
  },
];

/**
 * Standardize noisy/inconsistent job titles into 8 clean role buckets.
 */
export function standardizeTitle(rawTitle: string): StandardRole {
  const cleaned = rawTitle.trim();
  for (const rule of ROLE_RULES) {
    if (rule.patterns.some((p) => p.test(cleaned))) {
      return rule.role;
    }
  }
  return 'Other Tech';
}
