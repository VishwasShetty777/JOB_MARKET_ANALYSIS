import { useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { NAV_ITEMS } from './components/navigation';
import type { TabId } from './components/navigation';
import { WranglingTab } from './components/tabs/WranglingTab';
import { RoleSalaryTab } from './components/tabs/RoleSalaryTab';
import { AprioriTab } from './components/tabs/AprioriTab';
import { ClusteringTab } from './components/tabs/ClusteringTab';
import { SkillGapTab } from './components/tabs/SkillGapTab';
import { generateSampleMessyDataset } from './engine/sampleGenerator';
import { mapRecordsToRawRows, parseCustomCsvFile } from './engine/csvParser';
import { runWranglingPipeline } from './engine/wrangler';
import { runApriori } from './engine/apriori';
import { runKMeansClustering } from './engine/kmeans';
import type {
  AprioriParams,
  ColumnMapping,
  RawJobRow,
  WranglingResult,
} from './types/job';

function formatNowTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('wrangling');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Initialize with 1,200-row sample messy dataset and auto-run wrangling pipeline
  const initialRaw = useMemo(() => generateSampleMessyDataset(20261201), []);
  const [rawRows, setRawRows] = useState<RawJobRow[]>(initialRaw);
  const [wrangling, setWrangling] = useState<WranglingResult>(() =>
    runWranglingPipeline(initialRaw)
  );
  const [datasetName, setDatasetName] = useState<string>(
    'Sample Dataset (1,200 Indian Tech Jobs)'
  );
  const [lastRunAt, setLastRunAt] = useState<string>(() => formatNowTime());

  // Custom CSV state
  const [isCustomCsv, setIsCustomCsv] = useState(false);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRecords, setCsvRecords] = useState<Record<string, unknown>[]>([]);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Apriori parameters (Tab 3 -> also feeds Tab 5)
  const [aprioriParams, setAprioriParams] = useState<AprioriParams>({
    minSupport: 0.03,
    minConfidence: 0.4,
    minLift: 1.1,
    maxItemsetSize: 3,
  });

  // K-Means parameters (Tab 4)
  const [k, setK] = useState<number>(5);
  const [kmeansSeed, setKmeansSeed] = useState<number>(42);

  const handleLoadSample = () => {
    setUploadError(null);
    const freshSample = generateSampleMessyDataset(20261201);
    setIsCustomCsv(false);
    setCsvHeaders([]);
    setCsvRecords([]);
    setColumnMapping(null);
    setDatasetName('Sample Dataset (1,200 Indian Tech Jobs)');
    setRawRows(freshSample);
    setWrangling(runWranglingPipeline(freshSample));
    setLastRunAt(formatNowTime());
  };

  const handleUploadCsv = async (file: File) => {
    setUploadError(null);
    try {
      const parsed = await parseCustomCsvFile(file);
      setIsCustomCsv(true);
      setCsvHeaders(parsed.headers);
      setCsvRecords(parsed.records);
      setColumnMapping(parsed.detectedMapping);
      setDatasetName(file.name);
      setRawRows(parsed.rawRows);
      setWrangling(runWranglingPipeline(parsed.rawRows));
      setLastRunAt(formatNowTime());
      setActiveTab('wrangling');
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to parse the selected CSV file.'
      );
    }
  };

  const handleUpdateColumnMapping = (nextMapping: ColumnMapping) => {
    setColumnMapping(nextMapping);
    const remapped = mapRecordsToRawRows(csvRecords, nextMapping);
    setRawRows(remapped);
    setWrangling(runWranglingPipeline(remapped));
    setLastRunAt(formatNowTime());
  };

  const handleRunPipeline = () => {
    setWrangling(runWranglingPipeline(rawRows));
    setLastRunAt(formatNowTime());
  };

  const skillBaskets = useMemo(
    () => wrangling.cleanRows.map((row) => row.skills),
    [wrangling.cleanRows]
  );

  const aprioriResult = useMemo(
    () => runApriori(skillBaskets, aprioriParams),
    [skillBaskets, aprioriParams]
  );

  const kmeansResult = useMemo(
    () => runKMeansClustering(wrangling.cleanRows, k, kmeansSeed),
    [wrangling.cleanRows, k, kmeansSeed]
  );

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        datasetName={datasetName}
        rawCount={wrangling.audit.rawRowCount}
        cleanCount={wrangling.audit.finalCleanRows}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-60 flex min-h-screen flex-col">
        <TopBar
          pageTitle={currentNav.pageTitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLoadSample={handleLoadSample}
          onUploadCsv={handleUploadCsv}
          uploadError={uploadError}
        />

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">
            {activeTab === 'wrangling' && (
              <WranglingTab
                wrangling={wrangling}
                isCustomCsv={isCustomCsv}
                csvHeaders={csvHeaders}
                columnMapping={columnMapping}
                onUpdateColumnMapping={handleUpdateColumnMapping}
                onRunPipeline={handleRunPipeline}
                lastRunAt={lastRunAt}
              />
            )}

            {activeTab === 'explorer' && (
              <RoleSalaryTab cleanRows={wrangling.cleanRows} />
            )}

            {activeTab === 'apriori' && (
              <AprioriTab
                aprioriResult={aprioriResult}
                params={aprioriParams}
                onChangeParams={setAprioriParams}
              />
            )}

            {activeTab === 'clustering' && (
              <ClusteringTab
                kmeans={kmeansResult}
                k={k}
                onChangeK={setK}
                onRerun={() => setKmeansSeed((s) => s + 17)}
              />
            )}

            {activeTab === 'skillgap' && (
              <SkillGapTab
                cleanRows={wrangling.cleanRows}
                minedRules={aprioriResult.rules}
              />
            )}
          </div>
        </main>

        <footer className="border-t border-zinc-200 bg-white px-6 py-3 text-xs text-zinc-400">
          Job Market Skill &amp; Co-Occurrence Analyzer • Client-Side Data Wrangling, Apriori &amp;
          K-Means Analytics
        </footer>
      </div>
    </div>
  );
}

export default App;
