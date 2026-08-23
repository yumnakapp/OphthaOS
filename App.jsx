import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Stethoscope, Pill, Calculator, AlertTriangle, Gauge, FileText,
  Settings, ChevronRight, Search, DatabaseBackup, ClipboardCheck, X, Pencil, Languages,
  ClipboardList, Layers, BookMarked,
} from 'lucide-react';

import TargetIOPEngine from './Screen_TargetIOP';
import EmergencyProtocols from './Screen_Emergency';
import ClinicFlowAssistant from './Screen_ClinicFlow';
import EssentialCalculators from './Screen_Calculators';
import SaudiMedsAtlas from './Screen_Medications';
import PrescriptionLibrary from './Screen_Prescriptions';
import BackupSettings from './Screen_BackupSettings';
import ClinicalTestingMode from './Screen_ClinicalTesting';
import ContentReviewScreen from './Screen_ContentReview';
import ClinicalTestsReference from './Screen_TestsReference';
import AmslerGridTool from './Screen_AmslerGrid';
import GradingScales from './Screen_GradingScales';
import SymptomsSignsReference from './Screen_SymptomsAndSigns';
import { getRecentItems, getAllContentStatuses } from './Core_Database';
import { searchAll } from './Core_SearchIndex';
import { computeStatusCounts } from './Core_ContentRegistry';
import { EditModeProvider, useEditMode } from './Core_EditModeContext';
import { LanguageProvider, useLanguage } from './Core_LanguageContext';
import { LANGUAGES } from './Core_Translations';

/* =========================================================================
   MODULE REGISTRY
   -------------------------------------------------------------------------
   Single source of truth for the home grid AND the router switch below.
   Adding a 7th module means one entry here + one case in the switch —
   nothing else in the shell needs to change. titleKey/descKey resolve
   through i18n.js so the grid re-renders in whichever language is active.
   ========================================================================= */

const MODULES = [
  { key: 'clinicFlow', titleKey: 'moduleClinicFlowTitle', descKey: 'moduleClinicFlowDesc', icon: Stethoscope, color: 'cyan' },
  { key: 'prescriptions', titleKey: 'moduleRxTitle', descKey: 'moduleRxDesc', icon: FileText, color: 'cyan' },
  { key: 'meds', titleKey: 'moduleMedsTitle', descKey: 'moduleMedsDesc', icon: Pill, color: 'emerald' },
  { key: 'calculators', titleKey: 'moduleCalcTitle', descKey: 'moduleCalcDesc', icon: Calculator, color: 'amber' },
  { key: 'targetIOP', titleKey: 'moduleIOPTitle', descKey: 'moduleIOPDesc', icon: Gauge, color: 'amber' },
  { key: 'emergency', titleKey: 'moduleEmergencyTitle', descKey: 'moduleEmergencyDesc', icon: AlertTriangle, color: 'rose' },
  { key: 'testsReference', titleKey: 'moduleTestsTitle', descKey: 'moduleTestsDesc', icon: ClipboardList, color: 'cyan' },
  { key: 'gradingScales', titleKey: 'moduleGradingTitle', descKey: 'moduleGradingDesc', icon: Layers, color: 'emerald' },
  { key: 'symptomsSigns', titleKey: 'moduleSSTitle', descKey: 'moduleSSDesc', icon: BookMarked, color: 'amber' },
];

const RECENT_MODULE_LABEL_KEYS = {
  clinicFlow: 'moduleClinicFlowTitle',
  meds: 'moduleMedsTitle',
  calculators: 'moduleCalcTitle',
  targetIOP: 'moduleIOPTitle',
  emergencyProtocols: 'moduleEmergencyTitle',
  prescriptions: 'moduleRxTitle',
};

const colorClasses = { cyan: 'text-cyan-400', emerald: 'text-emerald-400', amber: 'text-amber-400', rose: 'text-rose-400' };

const SEARCH_TYPE_COLOR = {
  emergency: 'text-rose-400', medication: 'text-emerald-400', diagnosis: 'text-cyan-400',
  prescription: 'text-cyan-400', complaint: 'text-slate-300', calculator: 'text-amber-400',
};

// ---------------------------------------------------------------------------
// GLOBAL SEARCH DROPDOWN
// ---------------------------------------------------------------------------

function SearchResults({ groups, onSelect }) {
  const { t } = useLanguage();
  if (groups.length === 0) {
    return <p className="text-center text-xs text-slate-500 py-8">{t('noResults')}</p>;
  }
  return (
    <div className="space-y-4">
      {groups.map(group => (
        <div key={group.type}>
          <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide px-1 mb-1.5">{group.label}</h3>
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl divide-y divide-slate-800/60">
            {group.results.map(entry => (
              <button
                key={entry.id}
                onClick={() => onSelect(entry)}
                className="w-full p-3 flex items-center justify-between text-right hover:bg-slate-800/40 transition first:rounded-t-xl last:rounded-b-xl"
              >
                <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${SEARCH_TYPE_COLOR[group.type] ?? 'text-slate-200'}`}>{entry.title}</p>
                  <p className="text-[11px] text-slate-500 truncate">{entry.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// HOME SCREEN
// ---------------------------------------------------------------------------

function ModuleCard({ icon: Icon, titleKey, descKey, color, onClick }) {
  const { t } = useLanguage();
  return (
    <button
      onClick={onClick}
      className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800/80 hover:border-slate-700 p-4 rounded-2xl transition text-right flex flex-col justify-between shadow-sm"
    >
      <div className="p-2.5 bg-slate-800/60 w-fit rounded-xl mb-3">
        <Icon className={`w-6 h-6 ${colorClasses[color]}`} />
      </div>
      <div>
        <h3 className="font-medium text-slate-200 text-sm">{t(titleKey)}</h3>
        <p className="text-xs text-slate-400 mt-0.5">{t(descKey)}</p>
      </div>
    </button>
  );
}

function RecentItem({ title, category, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full p-3.5 flex items-center justify-between hover:bg-slate-800/40 transition first:rounded-t-xl last:rounded-b-xl text-right"
    >
      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-200 truncate">{title}</p>
        <span className="text-[11px] text-cyan-400 font-medium">{category}</span>
      </div>
    </button>
  );
}

function StatsStrip({ onOpenReview }) {
  const { t } = useLanguage();
  const [counts, setCounts] = useState({ draft: 0, reviewed: 0, verified: 0 });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const statusMap = await getAllContentStatuses();
      if (!cancelled) setCounts(computeStatusCounts(statusMap));
    })();
    return () => { cancelled = true; };
  }, []);

  const items = [
    { key: 'draft', label: t('statDraft'), value: counts.draft, color: 'text-amber-400' },
    { key: 'reviewed', label: t('statReviewed'), value: counts.reviewed, color: 'text-blue-400' },
    { key: 'verified', label: t('statVerified'), value: counts.verified, color: 'text-emerald-400' },
  ];

  return (
    <div className="grid grid-cols-3 gap-2 mb-2">
      {items.map(item => (
        <button
          key={item.key}
          onClick={() => onOpenReview(item.key)}
          className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl px-2 py-2.5 text-center transition active:scale-95"
        >
          <p className={`font-mono text-lg font-bold ${item.color}`}>{item.value}</p>
          <p className="text-[9px] text-slate-500 uppercase tracking-wide">{item.label}</p>
        </button>
      ))}
    </div>
  );
}

function HomeScreen({ onOpenModule, onSelectSearchResult, onOpenSettings, onOpenReview, recents }) {
  const [searchQuery, setSearchQuery] = useState('');
  const searchGroups = useMemo(() => searchAll(searchQuery), [searchQuery]);
  const isSearching = searchQuery.trim().length > 0;
  const { editMode, toggleEditMode } = useEditMode();
  const { t } = useLanguage();

  return (
    <>
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-cyan-600 flex items-center justify-center font-bold text-lg shadow-lg shadow-cyan-900/50">EA</div>
          <h1 className="text-lg font-semibold tracking-wide">{t('appName')}</h1>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleEditMode}
            title="Edit Mode"
            className={`p-2 rounded-lg transition ${editMode ? 'bg-violet-500/15 text-violet-300' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <Pencil className="w-5 h-5" />
          </button>
          <button onClick={onOpenSettings} className="p-2 text-slate-400 hover:text-slate-200 transition">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {editMode && (
        <div className="px-4 pt-3">
          <div className="flex items-center gap-2 bg-violet-500/10 border border-violet-600/30 text-violet-300 text-[11px] font-medium px-3 py-2 rounded-xl">
            <Pencil className="w-3.5 h-3.5 shrink-0" />
            {t('editModeOn')}
          </div>
        </div>
      )}

      <div className="p-4 bg-slate-900/40 border-b border-slate-800/60">
        <div className="relative">
          <Search className="absolute right-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={t('searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pr-10 pl-9 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition shadow-inner"
          />
          {isSearching && (
            <button onClick={() => setSearchQuery('')} className="absolute left-3 top-2.5 text-slate-500 hover:text-slate-300">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <main className="flex-1 p-4 pb-8 max-w-2xl mx-auto w-full space-y-4">
        {isSearching ? (
          <SearchResults groups={searchGroups} onSelect={onSelectSearchResult} />
        ) : (
          <>
            <StatsStrip onOpenReview={onOpenReview} />

            <div className="grid grid-cols-2 gap-3">
              {MODULES.map(m => <ModuleCard key={m.key} {...m} onClick={() => onOpenModule(m.key)} />)}
            </div>

            {recents.length > 0 && (
              <div className="mt-6">
                <h2 className="text-xs font-semibold text-slate-400 tracking-wider uppercase mb-3 px-1">{t('recentlyUsed')}</h2>
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl divide-y divide-slate-800/60">
                  {recents.map(item => (
                    <RecentItem
                      key={item.id}
                      title={item.title}
                      category={t(RECENT_MODULE_LABEL_KEYS[item.module]) ?? item.module}
                      onClick={() => onOpenModule(item.module === 'emergencyProtocols' ? 'emergency' : item.module)}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}

// ---------------------------------------------------------------------------
// SETTINGS SCREEN (Backup + Testing Mode entry points)
// ---------------------------------------------------------------------------

function SettingsScreen({ onBack, onOpenBackup, onOpenTesting }) {
  const { t, lang, setLang } = useLanguage();
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 text-slate-400 hover:text-slate-200">
          <ChevronRight className="w-5 h-5 rotate-180" />
        </button>
        <Settings className="w-5 h-5 text-slate-400" />
        <h1 className="text-sm font-semibold">{t('settings')}</h1>
      </header>
      <main className="p-4 max-w-2xl mx-auto space-y-3">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Languages className="w-4 h-4 text-cyan-400" />
            <p className="text-sm font-medium text-slate-200">{t('language')}</p>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {LANGUAGES.map(l => (
              <button
                key={l.code}
                onClick={() => setLang(l.code)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-medium transition
                  ${lang === l.code ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
              >
                {l.label}
                {lang === l.code && <span className="text-[10px] font-mono">✓</span>}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-600 mt-3 leading-relaxed">
            هذا يترجم واجهة التطبيق (القوائم والأزرار). المحتوى الطبي التفصيلي (التشخيصات، الوصفات، الطوارئ) لسا بصيغته الأصلية — ترجمته خطوة قادمة منفصلة.
          </p>
        </div>

        <button onClick={onOpenBackup} className="w-full flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-4 text-right hover:border-slate-700 transition">
          <DatabaseBackup className="w-5 h-5 text-slate-300 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-200">النسخ الاحتياطي</p>
            <p className="text-xs text-slate-500">تصدير واستعادة بياناتك الشخصية</p>
          </div>
        </button>
        <button onClick={onOpenTesting} className="w-full flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-4 text-right hover:border-slate-700 transition">
          <ClipboardCheck className="w-5 h-5 text-violet-400 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-200">وضع الاختبار السريري</p>
            <p className="text-xs text-slate-500">تحقق من سرعة سير العمل لكل سيناريو</p>
          </div>
        </button>
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ROOT SHELL / ROUTER
// ---------------------------------------------------------------------------

export default function EyeAssistantApp() {
  const [activeModule, setActiveModule] = useState(null);
  const [moduleProps, setModuleProps] = useState({});
  const [recents, setRecents] = useState([]);

  const refreshRecents = useCallback(async () => {
    try {
      setRecents(await getRecentItems(6));
    } catch {
      setRecents([]);
    }
  }, []);

  useEffect(() => { refreshRecents(); }, [refreshRecents]);

  const goHome = useCallback(() => {
    setActiveModule(null);
    setModuleProps({});
    refreshRecents();
  }, [refreshRecents]);

  const openModule = useCallback((key, props = {}) => {
    setModuleProps(props);
    setActiveModule(key);
  }, []);

  // Called by ClinicFlowAssistant when a diagnosis maps to an emergency protocol
  const openEmergencyProtocol = useCallback((protocolKey) => {
    openModule('emergency', { initialOpenKey: protocolKey });
  }, [openModule]);

  // Called by PrescriptionLibrary / SaudiMedsAtlas cross-links
  const openMedicationByName = useCallback((genericName) => {
    openModule('meds', { initialQuery: genericName });
  }, [openModule]);

  const openPrescriptionById = useCallback((prescriptionId) => {
    openModule('prescriptions', { initialFocusId: prescriptionId });
  }, [openModule]);

  // Global search result → navigate using the entry's own descriptor
  const handleSelectSearchResult = useCallback((entry) => {
    openModule(entry.navigate.module, entry.navigate.props);
  }, [openModule]);

  let content;
  switch (activeModule) {
    case 'clinicFlow':
      content = (
        <ClinicFlowAssistant
          onBack={goHome}
          onOpenEmergencyProtocol={openEmergencyProtocol}
          onOpenPrescription={openPrescriptionById}
          {...moduleProps}
        />
      );
      break;
    case 'prescriptions':
      content = (
        <PrescriptionLibrary
          onBack={goHome}
          onOpenMedication={openMedicationByName}
          {...moduleProps}
        />
      );
      break;
    case 'meds':
      content = (
        <SaudiMedsAtlas
          onBack={goHome}
          onOpenPrescription={openPrescriptionById}
          {...moduleProps}
        />
      );
      break;
    case 'calculators':
      content = <EssentialCalculators onBack={goHome} {...moduleProps} />;
      break;
    case 'targetIOP':
      content = <TargetIOPEngine onBack={goHome} {...moduleProps} />;
      break;
    case 'emergency':
      content = <EmergencyProtocols onBack={goHome} {...moduleProps} />;
      break;
    case 'settings':
      content = (
        <SettingsScreen
          onBack={goHome}
          onOpenBackup={() => openModule('backup')}
          onOpenTesting={() => openModule('testing')}
        />
      );
      break;
    case 'backup':
      content = <BackupSettings onBack={() => openModule('settings')} />;
      break;
    case 'testing':
      content = <ClinicalTestingMode onBack={() => openModule('settings')} />;
      break;
    case 'testsReference':
      content = (
        <ClinicalTestsReference
          onBack={goHome}
          onOpenAmslerGrid={() => openModule('amslerGrid')}
        />
      );
      break;
    case 'amslerGrid':
      content = <AmslerGridTool onBack={() => openModule('testsReference')} />;
      break;
    case 'gradingScales':
      content = <GradingScales onBack={goHome} />;
      break;
    case 'symptomsSigns':
      content = <SymptomsSignsReference onBack={goHome} />;
      break;
    case 'review':
      content = (
        <ContentReviewScreen
          onBack={goHome}
          onNavigateToItem={(nav) => openModule(nav.module, nav.props)}
          {...moduleProps}
        />
      );
      break;
    default:
      content = (
        <HomeScreen
          onOpenModule={openModule}
          onSelectSearchResult={handleSelectSearchResult}
          onOpenSettings={() => openModule('settings')}
          onOpenReview={(statusFilter) => openModule('review', { initialStatusFilter: statusFilter })}
          recents={recents}
        />
      );
  }

  return (
    <LanguageProvider>
      <EditModeProvider>
        <AppShell content={content} />
      </EditModeProvider>
    </LanguageProvider>
  );
}

/** Reads the active language to set the shell's text direction — split out
 *  from EyeAssistantApp so useLanguage() has a provider above it in the tree. */
function AppShell({ content }) {
  const { dir } = useLanguage();
  return (
    <div dir={dir} className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      {content}
    </div>
  );
}
