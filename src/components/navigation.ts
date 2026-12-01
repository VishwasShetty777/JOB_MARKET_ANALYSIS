import { BarChart3, Boxes, Filter, GitMerge, Target } from 'lucide-react';

export type TabId = 'wrangling' | 'explorer' | 'apriori' | 'clustering' | 'skillgap';

export interface NavItem {
  id: TabId;
  navLabel: string;
  pageTitle: string;
  icon: typeof Filter;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'wrangling',
    navLabel: '1. Data Wrangling',
    pageTitle: 'Data Wrangling Pipeline',
    icon: Filter,
  },
  {
    id: 'explorer',
    navLabel: '2. Role & Salary Explorer',
    pageTitle: 'Role & Salary Explorer',
    icon: BarChart3,
  },
  {
    id: 'apriori',
    navLabel: '3. Association Rules',
    pageTitle: 'Skill Co-Occurrence (Apriori)',
    icon: GitMerge,
  },
  {
    id: 'clustering',
    navLabel: '4. Job Clusters',
    pageTitle: 'Job Clustering (K-Means)',
    icon: Boxes,
  },
  {
    id: 'skillgap',
    navLabel: '5. Skill-Gap Checker',
    pageTitle: 'Interactive Skill-Gap Checker',
    icon: Target,
  },
];
