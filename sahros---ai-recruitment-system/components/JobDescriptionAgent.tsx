import React, { useState, useRef, useEffect } from 'react';
import { generateJobDescription } from '../services/geminiService';
import type { JobRecord, AppAction } from '../types';
import { SparklesIcon } from './icons/SparklesIcon';
import { UploadIcon } from './icons/UploadIcon';
import { SpinnerIcon } from './icons/SpinnerIcon';
import { DownloadIcon } from './icons/DownloadIcon';
import { parseFile } from '../utils/fileParser';
import { EditIcon } from './icons/EditIcon';

interface JobDescriptionAgentProps {
  activeJob: JobRecord | null;
  setError: (error: string | null) => void;
  onJobCreated: (job: JobRecord) => void;
  dispatch: React.Dispatch<AppAction>;
}

const initialIndustries = ['Information Technology','Healthcare','Finance and Banking','Retail','Manufacturing','Education','Marketing and Advertising','Real Estate','Hospitality','Management Consulting'].sort();
const countries = ["United States", "United Kingdom", "Canada", "Australia", "Germany", "France", "India", "Pakistan", "China", "Japan", "Brazil", "Mexico", "United Arab Emirates", "Saudi Arabia", "Singapore", "Netherlands", "Sweden", "Switzerland", "South Africa", "Other"].sort();
const employmentTypes = ["Permanent","Contractual","Freelance","Part-time","Internship","Temporary","Consultancy"];
const seniorityLevels = ["Entry-level", "Mid-level", "Senior-level", "Lead/Principal", "Managerial", "Executive (C-Suite/VP)"];
const orgStructures = ["Startup", "Scale-up", "Small-to-Medium Enterprise (SME)", "Multilateral/International Org", "Government/Public Sector", "Large Corporate/Conglomerate"];
const orgSizes = ["1-50 employees", "51-200 employees", "201-500 employees", "501-1000 employees", "1000+ employees"];
const usageTypes = ["Internal Corporate JD", "External Job Posting"];

export const JobDescriptionAgent: React.FC<JobDescriptionAgentProps> = ({ activeJob, setError, onJobCreated, dispatch }) => {
  const [role, setRole] = useState('');
  const [jobIdInput, setJobIdInput] = useState('');
  const [industries, setIndustries] = useState([...initialIndustries, 'Other']);
  const [industry, setIndustry] = useState('');
  const [customIndustry, setCustomIndustry] = useState('');
  const [orgStructure, setOrgStructure] = useState('Large Corporate/Conglomerate');
  const [orgSize, setOrgSize] = useState('501-1000 employees');
  const [seniority, setSeniority] = useState('Mid-level');
  const [usageType, setUsageType] = useState('Internal Corporate JD');
  const [country, setCountry] = useState('United States');
  const [stateProvince, setStateProvince] = useState('');
  const [city, setCity] = useState('');
  const [employmentType, setEmploymentType] = useState('Permanent');
  const [isLoading, setIsLoading] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [jobDescription, setJobDescription] = useState('');
  const [isEditingJD, setIsEditingJD] = useState(false);
  
  useEffect(() => {
    if (activeJob) {
        setJobDescription(activeJob.jobDescription || '');
        setRole(activeJob.roleTitle || '');
        setJobIdInput(activeJob.jobId || '');
        setUsageType(activeJob.usageType || 'Internal Corporate JD');
        setEmploymentType(activeJob.employmentType || 'Permanent');
        setOrgStructure(activeJob.orgStructure || 'Large Corporate/Conglomerate');
        setOrgSize(activeJob.orgSize || '501-1000 employees');
        setSeniority(activeJob.seniority || 'Mid-level');
        if (activeJob.region) {
            const parts = activeJob.region.split(',').map(s => s.trim());
            if (parts.length === 3) {
                setCity(parts[0]);
                setStateProvince(parts[1]);
                setCountry(countries.includes(parts[2]) ? parts[2] : 'Other');
            }
        }
    } else {
        setJobDescription(''); setRole(''); setJobIdInput('');
    }
    setIsEditingJD(false);
  }, [activeJob]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleGenerateJD = async () => {
    const finalIndustry = industry === 'Other' ? customIndustry.trim() : industry;
    if (!role || !finalIndustry || !city || !stateProvince || !country) {
      setError('Please provide Position Title, Sector, and Location.');
      return;
    }
    setError(null);
    setIsLoading(true);
    const finalLocation = `${city}, ${stateProvince}, ${country}`;
    try {
      const jd = await generateJobDescription(role, finalIndustry, orgStructure, orgSize, seniority, finalLocation, employmentType, usageType);
      const newJob: JobRecord = { 
        id: crypto.randomUUID(), 
        jobId: jobIdInput, 
        roleTitle: role, 
        jobDescription: jd, 
        createdAt: new Date(), 
        candidates: [], 
        industry: finalIndustry, 
        seniority, 
        orgStructure, 
        orgSize, 
        usageType, 
        region: finalLocation, 
        employmentType 
      };
      onJobCreated(newJob);
      if (industry === 'Other' && finalIndustry && !industries.includes(finalIndustry)) {
        setIndustries([...industries.filter(i => i !== 'Other'), finalIndustry, 'Other']);
        setIndustry(finalIndustry); setCustomIndustry('');
      }
    } catch (error) { setError(error instanceof Error ? error.message : 'JD generation failed.'); }
    finally { setIsLoading(false); }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setIsParsing(true); setError(null);
      try {
        const text = await parseFile(file);
        const roleFromFile = file.name.replace(/\.[^/.]+$/, "").replace(/_/g, ' ').replace(/ jd/i, '').trim();
        const newJob: JobRecord = { 
            id: crypto.randomUUID(), 
            jobId: '', 
            roleTitle: roleFromFile.toUpperCase() || "UPLOADED JOB", 
            jobDescription: text, 
            createdAt: new Date(), 
            candidates: [], 
            industry: 'N/A', 
            seniority: 'N/A', 
            orgStructure: 'N/A', 
            orgSize: 'N/A', 
            usageType: 'Internal Corporate JD', 
            region: 'N/A', 
            employmentType: 'N/A' 
        };
        onJobCreated(newJob);
      } catch (error) { setError(error instanceof Error ? error.message : 'File parsing failed.'); }
      finally { setIsParsing(false); if(fileInputRef.current) fileInputRef.current.value = ''; }
    }
  };

  const handleDownload = () => {
    if (!jobDescription) return;
    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Job Description</title></head><body>";
    const footer = "</body></html>";
    let processedContent = jobDescription.replace(/\n/g, '<br>');
    const sourceHTML = header + `<div style="font-family: 'Times New Roman', Times, serif; font-size: 12pt;">${processedContent}</div>` + footer;
    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
    const fileDownload = document.createElement("a"); document.body.appendChild(fileDownload);
    fileDownload.href = source; fileDownload.download = `${role.replace(/[\s/]/g, '_') || 'Job'}_Description.doc`;
    fileDownload.click(); document.body.removeChild(fileDownload);
  };

  const inputClasses = "w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all";
  const labelClasses = "block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1";

  return (
    <div className="bg-white dark:bg-slate-800/50 p-6 rounded-3xl shadow-lg border border-slate-200 dark:border-slate-700 h-full flex flex-col transition-all">
      <h2 className="text-2xl font-black mb-6 text-slate-800 dark:text-slate-100 flex items-center gap-3">
        <div className="w-2 h-8 bg-blue-600 rounded-full"></div>
        1. Job Description Agent
      </h2>

      <div className="space-y-4">
        {/* Row 1: Position & ID */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <div className="sm:col-span-3">
            <label className={labelClasses}>Position Title</label>
            <input type="text" value={role} onChange={(e) => setRole(e.target.value.toUpperCase())} placeholder="E.G., SOFTWARE ARCHITECT" className={inputClasses} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClasses}>Job ID (Optional)</label>
            <input type="text" value={jobIdInput} onChange={(e) => setJobIdInput(e.target.value.toUpperCase())} placeholder="JOB-123" className={inputClasses} />
          </div>
        </div>

        {/* Row 2: Industry & Employment Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className={labelClasses}>Sector / Domain</label>
              <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={inputClasses}>
                <option value="" disabled>Select Sector</option>
                {industries.map(ind => <option key={ind} value={ind}>{ind}</option>)}
              </select>
            </div>
            <div>
                <label className={labelClasses}>Employment Type</label>
                <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} className={inputClasses}>
                  {employmentTypes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
            </div>
        </div>

        {/* Row 3: Seniority & Org Structure */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
                <label className={labelClasses}>Seniority Level</label>
                <select value={seniority} onChange={(e) => setSeniority(e.target.value)} className={inputClasses}>
                    {seniorityLevels.map(sl => <option key={sl} value={sl}>{sl}</option>)}
                </select>
            </div>
            <div>
                <label className={labelClasses}>Organizational Structure</label>
                <select value={orgStructure} onChange={(e) => setOrgStructure(e.target.value)} className={inputClasses}>
                    {orgStructures.map(os => <option key={os} value={os}>{os}</option>)}
                </select>
            </div>
        </div>

        {/* Row 4: Org Size & Usage Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
                <label className={labelClasses}>Organization Size</label>
                <select value={orgSize} onChange={(e) => setOrgSize(e.target.value)} className={inputClasses}>
                    {orgSizes.map(sz => <option key={sz} value={sz}>{sz}</option>)}
                </select>
            </div>
            <div>
                <label className={labelClasses}>Usage Protocol</label>
                <select value={usageType} onChange={(e) => setUsageType(e.target.value)} className={inputClasses}>
                    {usageTypes.map(ut => <option key={ut} value={ut}>{ut}</option>)}
                </select>
            </div>
        </div>

        {/* Row 5: Location Block */}
        <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
             <span className={labelClasses}>Base Location</span>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <select value={country} onChange={(e) => setCountry(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-semibold">
                  {countries.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <input type="text" value={stateProvince} onChange={(e) => setStateProvince(e.target.value)} placeholder="State/Province" className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs" />
                <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs" />
             </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button onClick={handleGenerateJD} disabled={isLoading || isParsing} className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-bold py-3 px-4 rounded-xl hover:bg-blue-700 disabled:bg-blue-400 transition-all shadow-lg active:scale-95">
            {isLoading ? <SpinnerIcon /> : <SparklesIcon className="w-5 h-5" />} Generate 
          </button>
          <button onClick={() => fileInputRef.current?.click()} disabled={isLoading || isParsing} className="w-full flex items-center justify-center gap-2 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold py-3 px-4 rounded-xl hover:bg-slate-300 dark:hover:bg-slate-700 transition-all active:scale-95">
            {isParsing ? <SpinnerIcon /> : <UploadIcon className="w-5 h-5" />} Upload existing 
          </button>
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".txt,.md,.pdf,.docx" className="hidden" />
        </div>
      </div>

      <div className="mt-8 flex-grow flex flex-col min-h-0">
        <div className="flex justify-between items-center mb-2">
            <label className={labelClasses}>Output Document</label>
            {jobDescription && (
                <button onClick={handleDownload} className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                    <DownloadIcon className="w-4 h-4"/> Download (.doc)
                </button>
            )}
        </div>
        <textarea
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          readOnly={!isEditingJD}
          placeholder="Intelligence results will appear here..."
          className={`w-full flex-grow min-h-[250px] border rounded-2xl p-4 text-slate-800 dark:text-slate-100 transition-all resize-none leading-relaxed text-sm overflow-y-auto ${
            isEditingJD ? 'bg-white dark:bg-slate-900 border-blue-500 shadow-lg' : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800'
          }`}
          style={{ fontFamily: usageType === 'External Job Posting' ? 'inherit' : "'Times New Roman', Times, serif" }}
        />
        <div className="mt-3 flex justify-end gap-2">
          {isEditingJD ? (
            <>
              <button onClick={() => { setJobDescription(activeJob?.jobDescription || ''); setIsEditingJD(false); }} className="px-4 py-2 text-sm font-semibold bg-slate-100 dark:bg-slate-800 rounded-lg">Cancel</button>
              <button onClick={() => { if (!activeJob) return; dispatch({ type: 'UPDATE_JOB_JD', payload: { jobId: activeJob.id, jobDescription } }); setIsEditingJD(false); }} className="px-4 py-2 text-sm font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Changes</button>
            </>
          ) : (
            jobDescription && <button onClick={() => setIsEditingJD(true)} className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-widest bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-all shadow-md active:scale-95">
              <EditIcon className="w-4 h-4" /> Edit Analysis
            </button>
          )}
        </div>
      </div>
    </div>
  );
}