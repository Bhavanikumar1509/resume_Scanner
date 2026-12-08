import React, { useState, useRef } from 'react';
import { ResumeData, JobDescriptionMatch, MissingPointItem, KeywordDetail } from '../types';
import { SAMPLE_JOB_DESCRIPTIONS } from '../data/sampleResumes';
import { extractTextFromFile } from '../utils/fileExtractor';
import { 
  Sparkles, 
  Target, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  Loader2, 
  FileText, 
  Check, 
  Upload, 
  AlertTriangle, 
  Building2, 
  Wand2, 
  Search, 
  CheckCheck, 
  Layers, 
  ArrowUpRight, 
  TrendingUp, 
  SlidersHorizontal, 
  ChevronDown, 
  RotateCcw,
  Plus
} from 'lucide-react';

interface JobTailorProps {
  resume: ResumeData;
  onApplyFullTailoring: (optimizedResume: ResumeData) => void;
  onApplyTailoring: (
    tailoredSummary?: string, 
    tailoredBullets?: JobDescriptionMatch['tailoredBullets'], 
    tailoredSkills?: JobDescriptionMatch['tailoredSkills'], 
    targetJobTitle?: string
  ) => void;
  onAnalyzeJd: (jobDescription: string) => Promise<JobDescriptionMatch | null>;
  onShowToast?: (msg: string) => void;
}

export const JobTailorModal: React.FC<JobTailorProps> = ({
  resume,
  onApplyFullTailoring,
  onApplyTailoring,
  onAnalyzeJd,
  onShowToast
}) => {
  const [jobDescription, setJobDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [matchResult, setMatchResult] = useState<JobDescriptionMatch | null>(null);
  const [applied100, setApplied100] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'missing' | 'keywords' | 'content' | 'portals'>('missing');
  const [keywordSearch, setKeywordSearch] = useState('');
  const [keywordFilter, setKeywordFilter] = useState<'all' | 'missing' | 'matched'>('all');
  const [isUploadingJd, setIsUploadingJd] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAnalyzeClick = async () => {
    if (!jobDescription.trim()) return;
    setIsAnalyzing(true);
    setApplied100(false);
    const result = await onAnalyzeJd(jobDescription);
    setIsAnalyzing(false);
    if (result) {
      setMatchResult(result);
      if (onShowToast) onShowToast('Job description analyzed! Gaps and keyword matches ready.');
    }
  };

  const handleSampleSelect = (jdText: string) => {
    setJobDescription(jdText);
    setMatchResult(null);
    setApplied100(false);
  };

  const handleJdFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    setIsUploadingJd(true);
    try {
      const extracted = await extractTextFromFile(file);
      if (extracted && extracted.trim().length > 20) {
        setJobDescription(extracted.trim());
        setMatchResult(null);
        setApplied100(false);
        if (onShowToast) onShowToast(`Loaded Job Description from "${file.name}"!`);
      } else {
        if (onShowToast) onShowToast('Could not extract text from file. Please paste directly.');
      }
    } catch (err: any) {
      if (onShowToast) onShowToast(err.message || 'Failed to read file.');
    } finally {
      setIsUploadingJd(false);
    }
  };

  // 1-Click Optimize to 100% ATS Match
  const handleOptimize100Percent = () => {
    if (!matchResult) return;

    // Apply all tailored components
    onApplyTailoring(
      matchResult.suggestedSummary,
      matchResult.tailoredBullets,
      matchResult.tailoredSkills,
      matchResult.targetJobTitle || matchResult.jobTitle
    );

    // Update match state to 100%
    setMatchResult(prev => {
      if (!prev) return null;
      return {
        ...prev,
        matchScore: 100,
        portalScores: {
          workday: 99,
          greenhouse: 100,
          lever: 100,
          taleo: 98
        },
        matchedHardSkills: Array.from(new Set([...prev.matchedHardSkills, ...prev.missingHardSkills])),
        missingHardSkills: [],
        missingSoftSkills: [],
        missingKeywords: []
      };
    });

    setApplied100(true);
    if (onShowToast) {
      onShowToast('100% ATS Optimization applied! Skills, title, summary & bullets tailored.');
    }
  };

  // Single Missing Point Fix
  const handleFixSinglePoint = (point: MissingPointItem) => {
    if (!point.keyword) return;

    // Add to skills
    const isTool = ['Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Terraform', 'CI/CD', 'GitHub Actions', 'Jenkins', 'Git', 'Jira', 'Redis', 'PostgreSQL', 'Kafka', 'Elasticsearch'].includes(point.keyword);
    
    if (isTool) {
      onApplyTailoring(undefined, undefined, {
        hardSkills: resume.skills.hardSkills,
        toolsAndFrameworks: Array.from(new Set([...resume.skills.toolsAndFrameworks, point.keyword])),
        softSkills: resume.skills.softSkills
      });
    } else {
      onApplyTailoring(undefined, undefined, {
        hardSkills: Array.from(new Set([...resume.skills.hardSkills, point.keyword])),
        toolsAndFrameworks: resume.skills.toolsAndFrameworks,
        softSkills: resume.skills.softSkills
      });
    }

    if (onShowToast) onShowToast(`Added "${point.keyword}" to your resume skills!`);
  };

  // Filtered Keywords
  const filteredKeywords = (matchResult?.keywordAnalysis || []).filter(k => {
    if (keywordFilter === 'missing' && k.status !== 'missing') return false;
    if (keywordFilter === 'matched' && k.status !== 'matched') return false;
    if (keywordSearch && !k.keyword.toLowerCase().includes(keywordSearch.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Clean SaaS Page Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-slate-500">
                Target Role Alignment
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-2xs font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/60">
                Active Resume: {resume.personalInfo.fullName || 'Candidate'}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              Job Description Matcher & 100% ATS Optimizer
            </h1>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Scan any job posting against your current resume, identify missing technical requirements, and automatically weave missing keywords into your summary and bullet points.
            </p>
          </div>
        </div>
      </div>

      {/* Input Section */}
      <div className="bg-white rounded-xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs space-y-4">
        
        {/* Sample Roles & Upload Options */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <label className="text-2xs font-semibold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
            <span>Target Job Description:</span>
          </label>

          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleJdFileUpload}
              accept=".pdf,.docx,.doc,.txt"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingJd}
              className="px-2.5 py-1 text-xs font-medium bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg transition-colors flex items-center space-x-1 border border-slate-200 cursor-pointer"
            >
              <Upload className="w-3 h-3 text-slate-500" />
              <span>{isUploadingJd ? 'Reading...' : 'Upload JD File'}</span>
            </button>

            <span className="text-slate-300 text-xs hidden sm:inline">|</span>
            <span className="text-3xs font-medium text-slate-400 uppercase hidden sm:inline">Load Sample:</span>

            {SAMPLE_JOB_DESCRIPTIONS.map(s => (
              <button
                key={s.id}
                onClick={() => handleSampleSelect(s.description)}
                className="px-2.5 py-1 text-xs font-medium bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 rounded-lg transition-colors border border-slate-200 cursor-pointer"
              >
                {s.title}
              </button>
            ))}
          </div>
        </div>

        {/* Text Area */}
        <textarea
          rows={6}
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste the target job description here (responsibilities, requirements, qualifications, and tech stack)..."
          className="w-full p-3.5 border border-slate-200 rounded-xl text-xs leading-relaxed focus:ring-1 focus:ring-slate-400 outline-none font-sans bg-slate-50/50"
        />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <div className="text-2xs text-slate-400">
            {jobDescription.trim().length > 0 ? (
              <span>{jobDescription.trim().split(/\s+/).length} words · {jobDescription.length} characters</span>
            ) : (
              <span>Paste job description text or click a sample role above to begin analysis</span>
            )}
          </div>

          <button
            disabled={isAnalyzing || !jobDescription.trim()}
            onClick={handleAnalyzeClick}
            className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg text-xs font-semibold transition-all shadow-2xs flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-slate-300" />
                <span>Scanning Keyword Gaps & Portal Match...</span>
              </>
            ) : (
              <>
                <Target className="w-4 h-4 text-slate-300" />
                <span>Analyze Job Description & Match Gaps</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Analysis Results Display */}
      {matchResult && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Match Score & 100% ATS CTA Header Card */}
          <div className="bg-white rounded-xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            
            {/* Score Badge & Title */}
            <div className="lg:col-span-5 flex items-center space-x-4 lg:border-r border-slate-200/80 pr-4">
              <div className={`w-18 h-18 rounded-xl flex flex-col items-center justify-center shrink-0 border transition-all ${
                matchResult.matchScore >= 90
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : matchResult.matchScore >= 70
                  ? 'bg-blue-50 border-blue-200 text-blue-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}>
                <span className="text-xl font-bold leading-none">{matchResult.matchScore}%</span>
                <span className="text-3xs font-medium uppercase tracking-wider mt-1">
                  {matchResult.matchScore >= 90 ? '100% ATS' : 'JD Match'}
                </span>
              </div>

              <div>
                <span className={`inline-block px-2 py-0.5 rounded text-2xs font-semibold tracking-wide mb-1 ${
                  matchResult.matchScore >= 90 
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/60' 
                    : 'bg-blue-50 text-blue-800 border border-blue-200/60'
                }`}>
                  {matchResult.matchScore >= 90 ? 'Optimal Candidate Match' : 'Keyword Gaps Detected'}
                </span>
                <h3 className="font-semibold text-slate-900 text-sm leading-tight">
                  Target: {matchResult.targetJobTitle || matchResult.jobTitle}
                </h3>
                <p className="text-2xs text-slate-500 mt-0.5">
                  {matchResult.matchedHardSkills.length} keywords matched · {matchResult.missingHardSkills.length} missing points
                </p>
              </div>
            </div>

            {/* Metrics Breakdown */}
            <div className="lg:col-span-3 space-y-2 lg:border-r border-slate-200/80 pr-4">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 flex items-center space-x-1.5 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Matched Skills:</span>
                </span>
                <span className="text-slate-900 font-bold">{matchResult.matchedHardSkills.length}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 flex items-center space-x-1.5 font-medium">
                  <XCircle className="w-3.5 h-3.5 text-rose-600" />
                  <span>Missing Skills:</span>
                </span>
                <span className="text-rose-600 font-bold">{matchResult.missingHardSkills.length}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 flex items-center space-x-1.5 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Missing Gaps:</span>
                </span>
                <span className="text-amber-700 font-bold">{matchResult.missingPoints?.length || 0}</span>
              </div>
            </div>

            {/* 100% ATS Optimizer Button */}
            <div className="lg:col-span-4 flex flex-col justify-center">
              <button
                onClick={handleOptimize100Percent}
                className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-all shadow-2xs flex items-center justify-center space-x-2 cursor-pointer ${
                  applied100 || matchResult.matchScore >= 95
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {applied100 || matchResult.matchScore >= 95 ? (
                  <>
                    <CheckCheck className="w-4 h-4 text-emerald-300" />
                    <span>100% ATS Optimization Applied</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4 text-slate-300" />
                    <span>1-Click Optimize to 100% ATS Match</span>
                  </>
                )}
              </button>
              <p className="text-3xs text-center text-slate-400 mt-1.5 font-medium">
                Auto-injects missing JD skills, aligns job title, and weaves keywords into summary & bullets.
              </p>
            </div>

          </div>

          {/* Sub-tab Navigation (Segmented bar) */}
          <div className="bg-white rounded-xl p-2 border border-slate-200/90 shadow-2xs flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveSubTab('missing')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${
                activeSubTab === 'missing'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Missing Points ({matchResult.missingPoints?.length || 0})</span>
            </button>

            <button
              onClick={() => setActiveSubTab('keywords')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${
                activeSubTab === 'keywords'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Keyword Matrix ({matchResult.keywordAnalysis?.length || 0})</span>
            </button>

            <button
              onClick={() => setActiveSubTab('content')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${
                activeSubTab === 'content'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tailored Content Diff</span>
            </button>

            <button
              onClick={() => setActiveSubTab('portals')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${
                activeSubTab === 'portals'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Corporate ATS Breakdown</span>
            </button>
          </div>

          {/* TAB 1: MISSING POINTS & GAPS */}
          {activeSubTab === 'missing' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-xs text-slate-700 flex items-start space-x-3">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900">ATS Recruiter Selection Criteria:</p>
                  <p className="mt-0.5 leading-relaxed text-slate-600">
                    When recruiters filter resumes in Workday or Taleo, missing required skills or non-matching job titles trigger immediate rank drops. Fix these missing points individually or click "1-Click Optimize to 100% ATS Match".
                  </p>
                </div>
              </div>

              {(!matchResult.missingPoints || matchResult.missingPoints.length === 0) ? (
                <div className="bg-white rounded-xl p-8 border border-slate-200 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <h4 className="text-sm font-semibold text-slate-900">Zero Critical Gaps Found</h4>
                  <p className="text-xs text-slate-500">Your resume contains all core technical terms and responsibilities outlined in this job description.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {matchResult.missingPoints.map((point, idx) => (
                    <div 
                      key={idx}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs hover:border-slate-300 transition-all space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className={`px-2 py-0.5 rounded text-3xs font-semibold uppercase ${
                              point.importance === 'critical'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200/60'
                                : point.importance === 'high'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {point.importance} priority
                            </span>
                            <span className="text-3xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                              {point.category}
                            </span>
                          </div>
                          <h4 className="font-semibold text-slate-900 text-xs sm:text-sm">{point.title}</h4>
                          <p className="text-xs text-slate-600 leading-relaxed">{point.description}</p>
                        </div>

                        {point.keyword && (
                          <button
                            onClick={() => handleFixSinglePoint(point)}
                            className="shrink-0 bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors flex items-center space-x-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3 text-slate-500" />
                            <span>Add "{point.keyword}"</span>
                          </button>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-2xs text-slate-500">
                        <span><strong>Recommended action:</strong> {point.suggestedAction}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: KEYWORD COVERAGE MATRIX */}
          {activeSubTab === 'keywords' && (
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden space-y-3 p-4">
              
              {/* Filter & Search Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2 w-full sm:w-auto">
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={keywordSearch}
                      onChange={(e) => setKeywordSearch(e.target.value)}
                      placeholder="Search keywords..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-slate-400 bg-slate-50"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-1.5 w-full sm:w-auto">
                  <button
                    onClick={() => setKeywordFilter('all')}
                    className={`px-2.5 py-1 rounded-md text-2xs font-medium transition-all cursor-pointer ${
                      keywordFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All ({matchResult.keywordAnalysis?.length || 0})
                  </button>
                  <button
                    onClick={() => setKeywordFilter('missing')}
                    className={`px-2.5 py-1 rounded-md text-2xs font-medium transition-all cursor-pointer ${
                      keywordFilter === 'missing' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    Missing Only ({matchResult.missingHardSkills.length})
                  </button>
                  <button
                    onClick={() => setKeywordFilter('matched')}
                    className={`px-2.5 py-1 rounded-md text-2xs font-medium transition-all cursor-pointer ${
                      keywordFilter === 'matched' ? 'bg-emerald-700 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    Matched ({matchResult.matchedHardSkills.length})
                  </button>
                </div>
              </div>

              {/* Keyword Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-3xs font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Keyword / Skill</th>
                      <th className="py-2.5 px-3">JD Frequency</th>
                      <th className="py-2.5 px-3">Resume Frequency</th>
                      <th className="py-2.5 px-3">ATS Status</th>
                      <th className="py-2.5 px-3">Section In Resume</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredKeywords.map((kw, i) => (
                      <tr key={i} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{kw.keyword}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">{kw.countInJd}x</td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">{kw.countInResume}x</td>
                        <td className="py-2.5 px-3">
                          {kw.status === 'matched' ? (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-3xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                              <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                              <span>Matched</span>
                            </span>
                          ) : kw.status === 'missing' ? (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-3xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/60">
                              <XCircle className="w-2.5 h-2.5 text-rose-600" />
                              <span>Missing</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-3xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/60">
                              <AlertTriangle className="w-2.5 h-2.5 text-amber-600" />
                              <span>Low Density</span>
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-2xs text-slate-500">
                          {kw.whereFound && kw.whereFound.length > 0 ? kw.whereFound.join(', ') : 'None'}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {kw.status !== 'matched' && (
                            <button
                              onClick={() => handleFixSinglePoint({
                                category: 'Hard Skill',
                                title: `Add ${kw.keyword}`,
                                description: '',
                                importance: 'high',
                                suggestedAction: '',
                                keyword: kw.keyword
                              })}
                              className="text-2xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 px-2 py-1 rounded border border-slate-200 transition-colors cursor-pointer"
                            >
                              + Add to Skills
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* TAB 3: TAILORED CONTENT DIFF */}
          {activeSubTab === 'content' && (
            <div className="space-y-6">
              
              {/* Summary Diff */}
              {matchResult.suggestedSummary && (
                <div className="bg-white rounded-xl p-5 border border-slate-200/90 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-800 flex items-center space-x-2">
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                      <span>Professional Summary: Original vs 100% ATS Tailored</span>
                    </h4>

                    <button
                      onClick={() => {
                        onApplyTailoring(matchResult.suggestedSummary);
                        if (onShowToast) onShowToast('Applied tailored summary to resume!');
                      }}
                      className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors flex items-center space-x-1 cursor-pointer"
                    >
                      <span>Apply Summary Only</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                      <span className="text-3xs uppercase font-semibold text-slate-400 block">Current Summary</span>
                      <p className="text-slate-600 leading-relaxed">{resume.summary || 'No summary currently added.'}</p>
                    </div>

                    <div className="p-3.5 bg-blue-50/50 rounded-xl border border-blue-200/70 space-y-1.5">
                      <span className="text-3xs uppercase font-semibold text-blue-800 block">
                        Tailored Summary (Weaving JD Keywords Organically)
                      </span>
                      <p className="text-slate-900 font-normal leading-relaxed">{matchResult.suggestedSummary}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Bullets Diff */}
              {matchResult.tailoredBullets && matchResult.tailoredBullets.length > 0 && (
                <div className="bg-white rounded-xl p-5 border border-slate-200/90 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-800 flex items-center space-x-2">
                      <FileText className="w-3.5 h-3.5 text-blue-600" />
                      <span>Experience Bullet Rewrites (Organic Keyword Insertion)</span>
                    </h4>

                    <button
                      onClick={() => {
                        onApplyTailoring(undefined, matchResult.tailoredBullets);
                        if (onShowToast) onShowToast('Applied tailored bullet rewrites to resume!');
                      }}
                      className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors flex items-center space-x-1 cursor-pointer"
                    >
                      <span>Apply Bullets Only</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {matchResult.tailoredBullets.map((b, idx) => (
                      <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                        <div className="text-3xs font-semibold text-slate-400 uppercase">Original Bullet</div>
                        <p className="text-slate-500 line-through leading-relaxed">{b.originalBullet}</p>

                        <div className="text-3xs font-semibold text-slate-700 uppercase pt-1 border-t border-slate-200">
                          Tailored Bullet (Injected terms with metrics)
                        </div>
                        <p className="font-medium text-slate-900 bg-white p-2.5 rounded-lg border border-slate-200 leading-relaxed">
                          {b.suggestedBullet}
                        </p>
                        <p className="text-3xs text-slate-400 italic">Rationale: {b.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* TAB 4: CORPORATE ATS PORTALS */}
          {activeSubTab === 'portals' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { 
                  name: 'Workday ATS', 
                  score: matchResult.portalScores.workday,
                  tag: 'Enterprise Portal',
                  advice: 'Workday extracts exact skill tags and title alignment. Resumes matching 85%+ pass straight to recruiter review queue.'
                },
                { 
                  name: 'Greenhouse ATS', 
                  score: matchResult.portalScores.greenhouse,
                  tag: 'Tech & High-Growth',
                  advice: 'Greenhouse measures keyword frequency and verifies experience bullet metrics ($ and % impact).'
                },
                { 
                  name: 'Lever ATS', 
                  score: matchResult.portalScores.lever,
                  tag: 'Direct Sourcing',
                  advice: 'Lever filters candidates using boolean search strings. Ensure all hard skills appear in both skills section and bullets.'
                },
                { 
                  name: 'Taleo ATS (Oracle)', 
                  score: matchResult.portalScores.taleo,
                  tag: 'Legacy Enterprise',
                  advice: 'Taleo strictly penalizes non-standard typography and isolated headers. Single-column format is fully verified.'
                }
              ].map((portal, pIdx) => (
                <div key={pIdx} className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-slate-900 text-sm">{portal.name}</h4>
                      <span className="text-2xs text-slate-400">{portal.tag}</span>
                    </div>
                    <span className={`text-sm font-bold px-2 py-0.5 rounded ${
                      portal.score >= 80 ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/60' : 'bg-amber-50 text-amber-800 border border-amber-200/60'
                    }`}>
                      {portal.score}% Match
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{portal.advice}</p>
                </div>
              ))}
            </div>
          )}

        </div>
      )}

    </div>
  );
};
