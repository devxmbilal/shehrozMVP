
import React, { useState, useReducer, useEffect, useMemo } from 'react';
import { JobDescriptionAgent } from './components/JobDescriptionAgent';
import { CandidateEvaluator } from './components/CandidateEvaluator';
import { AutomatedInterviewPanel } from './components/AutomatedInterviewPanel';
import { InterviewPanel } from './components/InterviewPanel';
import { Dashboard } from './components/Dashboard';
import { ReportViewer } from './components/ReportViewer';
import { Chatbot } from './components/Chatbot';
import { appReducer, initialState } from './state/appReducer';
import type { JobRecord, ReportData } from './types';
import { UsersIcon } from './components/icons/UsersIcon';
import { BotIcon } from './components/icons/BotIcon';
import { DashboardIcon } from './components/icons/DashboardIcon';
import { SahrosLogoIcon } from './components/icons/SahrosLogoIcon';
import { prdMarkdownContent } from './utils/prdContent';
import { ClipboardListIcon } from './components/icons/ClipboardListIcon';
import { BriefcaseIcon } from './components/icons/BriefcaseIcon';

const STORAGE_KEY = 'sahros_recruitment_data';

const App: React.FC = () => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [showPRD, setShowPRD] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const savedState = localStorage.getItem(STORAGE_KEY);
    if (savedState) {
      try { dispatch({ type: 'SET_STATE_FROM_STORAGE', payload: JSON.parse(savedState) }); }
      catch (e) { console.error("Failed to load state:", e); }
    }
  }, []);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }, [state]);

  const activeJob: JobRecord | null = useMemo(() => {
    if (!state.activeJobId) return state.jobs.length > 0 ? state.jobs[0] : null;
    return state.jobs.find(job => job.id === state.activeJobId) || null;
  }, [state.activeJobId, state.jobs]);

  const isExternalJob = useMemo(() => activeJob?.usageType === 'External Job Posting', [activeJob]);
  
  useEffect(() => {
    if (isExternalJob && (activeTab === 'ai_interview' || activeTab === 'manual_interview')) {
        setActiveTab('recruitment');
    }
  }, [isExternalJob, activeTab]);

  if (showPRD) {
    return (
      <div className="bg-slate-50 dark:bg-slate-900 min-h-screen">
        <div className="max-w-4xl mx-auto p-4 sm:p-8">
            <button onClick={() => setShowPRD(false)} className="mb-4 bg-blue-600 text-white font-semibold py-2 px-6 rounded-xl hover:bg-blue-700 transition-all">&larr; Back to App</button>
            <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-2xl">
                <pre className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300 font-sans leading-relaxed">{prdMarkdownContent}</pre>
            </div>
        </div>
      </div>
    );
  }

  if (reportData) {
    return (
      <div className="bg-slate-100 dark:bg-slate-900 min-h-screen p-4 sm:p-8">
        <ReportViewer reportData={reportData} onBack={() => setReportData(null)} />
      </div>
    );
  }

  const activeCandidates = activeJob?.candidates || [];
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
    { id: 'recruitment', label: 'Recruitment', icon: BriefcaseIcon, count: activeCandidates.filter(c => c.stage === 'screening').length },
    { id: 'ai_interview', label: 'AI Interview', icon: BotIcon, count: activeCandidates.filter(c => c.stage === 'automated_interview').length, disabled: isExternalJob },
    { id: 'manual_interview', label: 'Manual Interview', icon: UsersIcon, count: activeCandidates.filter(c => c.stage === 'manual_interview').length, disabled: isExternalJob },
  ];

  return (
    <div className="bg-slate-100 dark:bg-slate-950 min-h-screen text-slate-800 dark:text-slate-200">
      <div className="flex">
        <aside className={`fixed lg:relative z-20 h-screen bg-white dark:bg-slate-900/70 backdrop-blur-xl border-r border-slate-200 dark:border-slate-800 p-6 flex flex-col transition-all duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 w-64`}>
          <div className="flex items-center gap-2 mb-10 px-2">
            <SahrosLogoIcon className="w-8 h-8 text-blue-500" />
            <span className="text-xl font-black tracking-tighter">SAHROS</span>
          </div>
          <nav className="space-y-1.5 flex-grow">
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => { if (!item.disabled) { setActiveTab(item.id); setIsSidebarOpen(false); } }}
                disabled={item.disabled}
                className={`w-full flex items-center gap-3 p-3.5 rounded-2xl text-left transition-all group ${activeTab === item.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400'} ${item.disabled ? 'opacity-30 cursor-not-allowed' : ''}`}
              >
                <item.icon className={`w-5 h-5 flex-shrink-0 ${activeTab === item.id ? 'text-white' : 'text-slate-400'}`} />
                <span className="flex-grow text-sm">{item.label}</span>
                {item.count > 0 && <span className={`text-[10px] font-black rounded-full w-5 h-5 flex items-center justify-center ${activeTab === item.id ? 'bg-white text-blue-600' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}`}>{item.count}</span>}
              </button>
            ))}
          </nav>
          <div className="mt-auto border-t border-slate-100 dark:border-slate-800 pt-6 px-2">
            <button onClick={() => setShowPRD(true)} className="w-full text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-blue-500 transition-colors flex items-center gap-2">
                <ClipboardListIcon className="w-4 h-4" />
                System Specs
            </button>
          </div>
        </aside>

        <main className="flex-1 p-6 lg:p-10 overflow-y-auto h-screen bg-slate-100 dark:bg-slate-950">
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="lg:hidden fixed top-6 left-6 z-30 p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
          </button>
          
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && <Dashboard jobs={state.jobs} activeJob={activeJob} onGenerateReport={setReportData} onJobSelect={(id) => { dispatch({ type: 'SET_ACTIVE_JOB_ID', payload: { jobId: id } }); setActiveTab('recruitment'); }} />}
            {activeTab === 'recruitment' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                <JobDescriptionAgent activeJob={activeJob} setError={setError} onJobCreated={(job) => { dispatch({ type: 'ADD_JOB', payload: { job } }); setActiveTab('recruitment'); }} dispatch={dispatch} />
                {isExternalJob ? (
                  <div className="bg-white dark:bg-slate-800/50 p-10 rounded-3xl shadow-lg border border-slate-200 dark:border-slate-700 h-full flex flex-col items-center justify-center text-center">
                    <BotIcon className="w-16 h-16 text-slate-300 dark:text-slate-700 mb-6" />
                    <h2 className="text-xl font-bold mb-3 text-slate-800 dark:text-slate-100">AI Analysis Disabled</h2>
                    <p className="text-slate-500 dark:text-slate-400 max-w-sm">
                      The active campaign is configured for external social reach only. Semantic evaluation systems are offline for this job.
                    </p>
                  </div>
                ) : (
                  <CandidateEvaluator activeJob={activeJob} candidates={activeCandidates.filter(c => c.stage === 'screening')} setError={setError} onStartAutomatedInterview={() => setActiveTab('ai_interview')} dispatch={dispatch} />
                )}
              </div>
            )}
            {activeTab === 'ai_interview' && <AutomatedInterviewPanel job={activeJob} interviewees={activeCandidates.filter(c => c.stage === 'automated_interview')} setError={setError} onMoveToManualInterview={() => setActiveTab('manual_interview')} dispatch={dispatch} />}
            {activeTab === 'manual_interview' && <InterviewPanel job={activeJob} interviewees={activeCandidates.filter(c => c.stage === 'manual_interview')} setError={setError} dispatch={dispatch} />}
          </div>
        </main>
      </div>
      <Chatbot />
    </div>
  );
};

export default App;
