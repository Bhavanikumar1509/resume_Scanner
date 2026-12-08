import React, { useState, useRef } from 'react';
import { OverallAtsReport, PortalType, AtsCheckResult, ResumeData, AffectedLineInfo } from '../types';
import { applyAtsLineFix } from '../utils/atsChecker';
import { extractTextFromFile } from '../utils/fileExtractor';
import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Sparkles, 
  ChevronRight, 
  ChevronDown,
  Building2,
  Upload,
  FileText,
  Loader2,
  Wand2,
  Edit3,
  Check,
  RefreshCw,
  Info,
  Layers,
  Search,
  CheckCheck,
  X,
  FileCheck2
} from 'lucide-react';

interface AtsCheckerPanelProps {
  report: OverallAtsReport;
  resume: ResumeData;
  onUpdateResume: (updatedResume: ResumeData) => void;
  onParseRawText: (rawText: string) => Promise<boolean>;
  onNavigateToTab?: (tab: 'editor' | 'checker' | 'parser' | 'tailor' | 'dashboard') => void;
  onShowToast?: (msg: string) => void;
}

export const AtsCheckerPanel: React.FC<AtsCheckerPanelProps> = ({
  report,
  resume,
  onUpdateResume,
  onParseRawText,
  onNavigateToTab,
  onShowToast
}) => {
  const [selectedPortal, setSelectedPortal] = useState<PortalType | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedCheckId, setExpandedCheckId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'fail' | 'warning' | 'pass'>('all');

  // Live File Upload State inside ATS Checker
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUploader, setShowUploader] = useState(false);
  const [rawTextPaste, setRawTextPaste] = useState('');
  const [uploadTab, setUploadTab] = useState<'file' | 'paste'>('file');

  // Inline Line Editing State
  const [editingLineKey, setEditingLineKey] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const getStatusBadge = (status: AtsCheckResult['status']) => {
    switch (status) {
      case 'pass':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-2xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Passed</span>
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-2xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/70">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            <span>Warning</span>
          </span>
        );
      case 'fail':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-2xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/70">
            <XCircle className="w-3 h-3 text-rose-600" />
            <span>Needs Fix</span>
          </span>
        );
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    await processUploadedFile(file);
  };

  const handleDropFile = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!e.dataTransfer.files || !e.dataTransfer.files[0]) return;
    const file = e.dataTransfer.files[0];
    await processUploadedFile(file);
  };

  const processUploadedFile = async (file: File) => {
    setIsUploading(true);
    setUploadError(null);
    try {
      setUploadStatus(`Extracting text from "${file.name}"...`);
      const extracted = await extractTextFromFile(file);
      if (!extracted || extracted.trim().length < 30) {
        throw new Error('Insufficient text extracted from file. Try pasting raw text below.');
      }
      setUploadStatus('Running 30 strict ATS checks & structural parser...');
      const success = await onParseRawText(extracted);
      if (success) {
        if (onShowToast) onShowToast(`ATS audit completed for ${file.name}!`);
        setShowUploader(false);
      } else {
        throw new Error('Failed to parse resume content into ATS fields.');
      }
    } catch (err: any) {
      setUploadError(err.message || 'Error processing uploaded resume.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleProcessPastedText = async () => {
    if (!rawTextPaste.trim() || rawTextPaste.length < 30) {
      setUploadError('Please paste at least 30 characters of resume text.');
      return;
    }
    setIsUploading(true);
    setUploadError(null);
    try {
      setUploadStatus('Parsing pasted text & running ATS audit...');
      const success = await onParseRawText(rawTextPaste);
      if (success) {
        if (onShowToast) onShowToast('ATS audit completed for pasted resume!');
        setShowUploader(false);
        setRawTextPaste('');
      } else {
        throw new Error('Failed to parse text.');
      }
    } catch (err: any) {
      setUploadError(err.message || 'Failed to process pasted resume.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSingleLineAutoFix = (checkId: number, lineInfo: AffectedLineInfo) => {
    const updated = applyAtsLineFix(resume, lineInfo);
    onUpdateResume(updated);
    if (onShowToast) {
      onShowToast('Applied suggested line fix! Re-evaluated ATS score.');
    }
  };

  const handleFixAllForCheck = (check: AtsCheckResult) => {
    if (!check.affectedLines || check.affectedLines.length === 0) return;
    let current = { ...resume };
    check.affectedLines.forEach((line) => {
      current = applyAtsLineFix(current, line);
    });
    onUpdateResume(current);
    if (onShowToast) {
      onShowToast(`Auto-fixed ${check.affectedLines.length} affected line(s) for "${check.name}"!`);
    }
  };

  const handleSaveInlineLine = (lineInfo: AffectedLineInfo) => {
    if (!editingText.trim()) return;
    const modifiedLineInfo: AffectedLineInfo = {
      ...lineInfo,
      suggestedFix: editingText.trim()
    };
    const updated = applyAtsLineFix(resume, modifiedLineInfo);
    onUpdateResume(updated);
    setEditingLineKey(null);
    setEditingText('');
    if (onShowToast) onShowToast('Updated line text! Live ATS checks updated.');
  };

  const filteredChecks = report.checks.filter((c) => {
    if (selectedPortal !== 'all') {
      if (c.affectedPortal !== 'all' && Array.isArray(c.affectedPortal) && !c.affectedPortal.includes(selectedPortal)) {
        return false;
      }
    }
    if (selectedCategory !== 'all' && c.category !== selectedCategory) {
      return false;
    }
    if (statusFilter !== 'all' && c.status !== statusFilter) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Clean Modern SaaS Section Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-slate-500">
                System Diagnostics
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-2xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
                30 Active Screening Rules
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              ATS Compatibility Audit
            </h1>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Verify your resume against automated parsing filters used by Workday, Greenhouse, Lever, and Taleo before submitting job applications.
            </p>
          </div>

          <div className="flex items-center space-x-2.5 shrink-0 w-full sm:w-auto">
            <button
              onClick={() => setShowUploader(!showUploader)}
              className="w-full sm:w-auto flex items-center justify-center space-x-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200/80 rounded-lg transition-all cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-slate-600" />
              <span>{showUploader ? 'Close Uploader' : 'Upload Resume to Scan'}</span>
            </button>
          </div>
        </div>

        {/* Embedded Clean Uploader Box */}
        {showUploader && (
          <div className="mt-5 pt-5 border-t border-slate-100 space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FileCheck2 className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-semibold text-slate-900">
                  Select Resume Source
                </span>
              </div>
              <div className="flex p-0.5 bg-slate-100 rounded-lg border border-slate-200/60">
                <button
                  onClick={() => setUploadTab('file')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                    uploadTab === 'file' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  File (.pdf, .docx, .txt)
                </button>
                <button
                  onClick={() => setUploadTab('paste')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                    uploadTab === 'paste' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Paste Text
                </button>
              </div>
            </div>

            {uploadTab === 'file' ? (
              <div
                onDrop={handleDropFile}
                onDragOver={(e) => e.preventDefault()}
                onClick={() => fileInputRef.current?.click()}
                className="border border-dashed border-slate-300 hover:border-slate-400 bg-slate-50/60 hover:bg-slate-50 rounded-xl p-6 text-center cursor-pointer transition-all space-y-2"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".pdf,.docx,.doc,.txt,.rtf"
                  className="hidden"
                />
                <FileText className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-xs font-medium text-slate-800">
                  Click to select or drag & drop PDF, Word (.docx), or plain text
                </p>
                <p className="text-2xs text-slate-400">
                  Re-evaluates all 30 ATS rules and highlights exact lines needing revision
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <textarea
                  rows={4}
                  value={rawTextPaste}
                  onChange={(e) => setRawTextPaste(e.target.value)}
                  placeholder="Paste resume content here..."
                  className="w-full p-3 border border-slate-200 rounded-lg text-xs font-mono outline-none focus:ring-1 focus:ring-slate-400 bg-slate-50/50"
                />
                <button
                  onClick={handleProcessPastedText}
                  disabled={isUploading || !rawTextPaste.trim()}
                  className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-medium shadow-2xs flex items-center space-x-1.5 cursor-pointer"
                >
                  {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Scan Pasted Resume</span>
                </button>
              </div>
            )}

            {isUploading && (
              <div className="bg-slate-50 border border-slate-200 text-slate-800 p-3 rounded-lg text-xs flex items-center space-x-2.5">
                <Loader2 className="w-4 h-4 text-slate-600 animate-spin shrink-0" />
                <span className="font-medium">{uploadStatus}</span>
              </div>
            )}

            {uploadError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-lg text-xs">
                {uploadError}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Metric Overview Strip */}
      <div className="bg-white rounded-xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        
        {/* Score Ring & Compliance Status */}
        <div className="md:col-span-4 flex items-center space-x-4 md:border-r border-slate-200/80 pr-4">
          <div className="relative w-18 h-18 shrink-0 flex items-center justify-center">
            <svg className="w-18 h-18 transform -rotate-90">
              <circle
                cx="36"
                cy="36"
                r="30"
                stroke="currentColor"
                strokeWidth="6"
                className="text-slate-100"
                fill="transparent"
              />
              <circle
                cx="36"
                cy="36"
                r="30"
                stroke="currentColor"
                strokeWidth="6"
                strokeDasharray={188.5}
                strokeDashoffset={188.5 - (188.5 * report.overallScore) / 100}
                strokeLinecap="round"
                className={
                  report.overallScore >= 80
                    ? 'text-emerald-600 transition-all duration-700'
                    : report.overallScore >= 60
                    ? 'text-amber-500 transition-all duration-700'
                    : 'text-rose-500 transition-all duration-700'
                }
                fill="transparent"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-xl font-bold text-slate-900 leading-none">{report.overallScore}</span>
              <span className="block text-3xs font-medium text-slate-400 mt-0.5">/ 100</span>
            </div>
          </div>

          <div>
            <span className={`inline-block px-2 py-0.5 rounded text-2xs font-semibold tracking-wide mb-1 ${
              report.overallScore >= 80 
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/60' 
                : 'bg-amber-50 text-amber-800 border border-amber-200/60'
            }`}>
              {report.overallScore >= 90 ? 'High Passing Rate' : report.statusLabel}
            </span>
            <h3 className="font-semibold text-slate-900 text-sm">Overall ATS Score</h3>
            <p className="text-2xs text-slate-500 mt-0.5 leading-snug">
              Calculated across 30 corporate portal parsing standards.
            </p>
          </div>
        </div>

        {/* Audit Status Counters (Interactive filter toggles) */}
        <div className="md:col-span-4 grid grid-cols-3 gap-2 md:border-r border-slate-200/80 pr-4 text-center">
          <button
            onClick={() => setStatusFilter(statusFilter === 'pass' ? 'all' : 'pass')}
            className={`p-3 rounded-lg border text-center transition-all cursor-pointer ${
              statusFilter === 'pass'
                ? 'bg-emerald-50 border-emerald-300 ring-1 ring-emerald-400'
                : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/70'
            }`}
          >
            <p className="text-xl font-bold text-emerald-700 leading-none">{report.checkSummary.passed}</p>
            <p className="text-3xs font-medium uppercase text-slate-500 mt-1">Passed</p>
          </button>

          <button
            onClick={() => setStatusFilter(statusFilter === 'warning' ? 'all' : 'warning')}
            className={`p-3 rounded-lg border text-center transition-all cursor-pointer ${
              statusFilter === 'warning'
                ? 'bg-amber-50 border-amber-300 ring-1 ring-amber-400'
                : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/70'
            }`}
          >
            <p className="text-xl font-bold text-amber-700 leading-none">{report.checkSummary.warnings}</p>
            <p className="text-3xs font-medium uppercase text-slate-500 mt-1">Warnings</p>
          </button>

          <button
            onClick={() => setStatusFilter(statusFilter === 'fail' ? 'all' : 'fail')}
            className={`p-3 rounded-lg border text-center transition-all cursor-pointer ${
              statusFilter === 'fail'
                ? 'bg-rose-50 border-rose-300 ring-1 ring-rose-400'
                : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/70'
            }`}
          >
            <p className="text-xl font-bold text-rose-700 leading-none">{report.checkSummary.failed}</p>
            <p className="text-3xs font-medium uppercase text-slate-500 mt-1">Critical</p>
          </button>
        </div>

        {/* Target Portal Compliance Rates */}
        <div className="md:col-span-4 space-y-2">
          <div className="flex items-center justify-between text-2xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Portal Compatibility</span>
            <span className="text-slate-400 font-normal">Parsed %</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200/70 flex justify-between items-center">
              <span className="text-slate-600 font-medium">Workday</span>
              <span className="font-bold text-slate-900">{report.portalScores.workday.score}%</span>
            </div>
            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200/70 flex justify-between items-center">
              <span className="text-slate-600 font-medium">Greenhouse</span>
              <span className="font-bold text-slate-900">{report.portalScores.greenhouse.score}%</span>
            </div>
            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200/70 flex justify-between items-center">
              <span className="text-slate-600 font-medium">Lever</span>
              <span className="font-bold text-slate-900">{report.portalScores.lever.score}%</span>
            </div>
            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200/70 flex justify-between items-center">
              <span className="text-slate-600 font-medium">Taleo</span>
              <span className="font-bold text-slate-900">{report.portalScores.taleo.score}%</span>
            </div>
          </div>
        </div>

      </div>

      {/* Filter and Category Segmented Bar */}
      <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-2xs font-semibold text-slate-400 uppercase tracking-wider mr-1 hidden sm:inline">
            System:
          </span>
          {[
            { id: 'all', label: `All Checks (${report.checks.length})` },
            { id: 'workday', label: 'Workday' },
            { id: 'greenhouse', label: 'Greenhouse' },
            { id: 'lever', label: 'Lever' },
            { id: 'taleo', label: 'Taleo' }
          ].map(p => (
            <button
              key={p.id}
              onClick={() => setSelectedPortal(p.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                selectedPortal === p.id
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 outline-none cursor-pointer"
          >
            <option value="all">All Categories</option>
            <option value="Formatting">Formatting & Layout</option>
            <option value="Contact & Parsing">Contact & Parsing</option>
            <option value="Keywords & Alignment">Keywords & Alignment</option>
            <option value="Impact & Verbs">Action Verbs & Impact</option>
          </select>

          {statusFilter !== 'all' && (
            <button
              onClick={() => setStatusFilter('all')}
              className="text-2xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer"
            >
              <span>Clear Filter</span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* 30 Strict Audit Checks List */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden divide-y divide-slate-100">
        <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex justify-between items-center text-2xs font-semibold text-slate-500 uppercase tracking-wider">
          <span>Inspection Check ({filteredChecks.length})</span>
          <span>Status & Action</span>
        </div>

        {filteredChecks.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs">
            No diagnostic checks match the selected portal or filter criteria.
          </div>
        ) : (
          filteredChecks.map((check) => {
            const isExpanded = expandedCheckId === check.id;
            const affectedLines = check.affectedLines || [];
            const hasAffectedLines = affectedLines.length > 0;

            return (
              <div key={check.id} className="p-4 hover:bg-slate-50/50 transition-colors">
                <div
                  onClick={() => setExpandedCheckId(isExpanded ? null : check.id)}
                  className="flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center space-x-3.5">
                    <span className="w-7 h-7 rounded-lg font-mono text-2xs font-semibold flex items-center justify-center shrink-0 bg-slate-100 text-slate-700 border border-slate-200">
                      {check.id}
                    </span>
                    <div>
                      <div className="flex items-center space-x-2">
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                          {check.name}
                        </p>
                        <span className="text-3xs font-medium bg-slate-100 text-slate-500 px-2 py-0.5 rounded">
                          {check.category}
                        </span>
                        {hasAffectedLines && check.status !== 'pass' && (
                          <span className="bg-rose-50 text-rose-700 text-3xs font-medium px-2 py-0.5 rounded border border-rose-200">
                            {affectedLines.length} Line Issue{affectedLines.length > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{check.message}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 shrink-0">
                    {getStatusBadge(check.status)}
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                    )}
                  </div>
                </div>

                {/* Expanded Inspection Detail Drawer */}
                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-4 animate-in fade-in duration-150">
                    
                    {/* General Fix Guidance Card */}
                    <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-xl text-xs space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900">ATS Rule Requirement:</p>
                          <p className="text-slate-600 leading-relaxed">{check.actionableFix}</p>
                        </div>

                        {hasAffectedLines && check.status !== 'pass' && (
                          <button
                            onClick={() => handleFixAllForCheck(check)}
                            className="shrink-0 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs px-3.5 py-1.5 rounded-lg shadow-2xs flex items-center space-x-1.5 cursor-pointer transition-colors"
                          >
                            <Wand2 className="w-3.5 h-3.5 text-slate-300" />
                            <span>Auto-Fix All ({affectedLines.length})</span>
                          </button>
                        )}
                      </div>

                      <div className="text-3xs text-slate-400 font-medium uppercase tracking-wider pt-2 border-t border-slate-200/60 flex items-center justify-between">
                        <span>Systems: {Array.isArray(check.affectedPortal) ? check.affectedPortal.join(', ') : 'All Corporate Systems'}</span>
                        {check.deduction !== undefined && check.deduction > 0 && (
                          <span className="text-rose-600 font-semibold">-{check.deduction} ATS Penalty Points</span>
                        )}
                      </div>
                    </div>

                    {/* Affected Line-by-Line Inspector Panel */}
                    {hasAffectedLines ? (
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-2xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
                            <Layers className="w-3.5 h-3.5 text-slate-500" />
                            <span>Affected Resume Text ({affectedLines.length}):</span>
                          </h4>
                          <span className="text-3xs text-slate-400">
                            Click Edit Line to modify directly or apply recommended fix
                          </span>
                        </div>

                        <div className="space-y-2.5">
                          {affectedLines.map((line, idx) => {
                            const lineKey = `${check.id}-${idx}`;
                            const isEditing = editingLineKey === lineKey;

                            return (
                              <div 
                                key={lineKey} 
                                className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 transition-all hover:border-slate-300 shadow-2xs"
                              >
                                {/* Header badge & section info */}
                                <div className="flex items-center justify-between text-xs">
                                  <div className="flex items-center space-x-2">
                                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-3xs font-semibold">
                                      {line.lineIndex ? `Line #${line.lineIndex}` : `Item #${idx + 1}`}
                                    </span>
                                    <span className="font-semibold text-slate-800">
                                      {line.section}
                                    </span>
                                  </div>

                                  {!isEditing && (
                                    <div className="flex items-center space-x-2">
                                      <button
                                        onClick={() => {
                                          setEditingLineKey(lineKey);
                                          setEditingText(line.suggestedFix || line.originalText);
                                        }}
                                        className="text-2xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md transition-colors flex items-center space-x-1 cursor-pointer"
                                      >
                                        <Edit3 className="w-3 h-3 text-slate-400" />
                                        <span>Edit Line</span>
                                      </button>

                                      {line.suggestedFix && (
                                        <button
                                          onClick={() => handleSingleLineAutoFix(check.id, line)}
                                          className="text-2xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-md transition-colors flex items-center space-x-1 cursor-pointer"
                                        >
                                          <Check className="w-3 h-3 text-emerald-600" />
                                          <span>Apply Fix</span>
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {/* Problematic Text snippet with highlighted issue */}
                                {!isEditing ? (
                                  <div className="space-y-1.5">
                                    <div className="bg-rose-50/50 border border-rose-200/70 p-2.5 rounded-lg text-xs font-mono text-slate-800 leading-relaxed">
                                      <span className="text-3xs uppercase font-bold text-rose-700 block mb-0.5">
                                        Current Line:
                                      </span>
                                      <p className="whitespace-pre-wrap">
                                        {line.originalText}
                                      </p>

                                      {line.highlightText && (
                                        <div className="mt-1.5 flex items-center space-x-1.5 text-2xs text-rose-800 font-sans font-medium">
                                          <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                                          <span>
                                            Detected trigger: <span className="bg-rose-100 text-rose-900 px-1 py-0.5 rounded font-mono font-semibold">{line.highlightText}</span>
                                          </span>
                                        </div>
                                      )}
                                    </div>

                                    {/* Suggested replacement box */}
                                    {line.suggestedFix && (
                                      <div className="bg-emerald-50/50 border border-emerald-200/70 p-2.5 rounded-lg text-xs font-mono text-slate-800 leading-relaxed">
                                        <span className="text-3xs uppercase font-bold text-emerald-700 block mb-0.5">
                                          Recommended ATS Replacement:
                                        </span>
                                        <p className="text-emerald-950 font-normal whitespace-pre-wrap">
                                          {line.suggestedFix}
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  /* Inline Editor */
                                  <div className="space-y-2 pt-1">
                                    <label className="text-2xs font-semibold text-slate-700">Modify Line Text:</label>
                                    <textarea
                                      rows={3}
                                      value={editingText}
                                      onChange={(e) => setEditingText(e.target.value)}
                                      className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-mono leading-relaxed outline-none focus:ring-1 focus:ring-slate-400 bg-white"
                                    />
                                    <div className="flex justify-end space-x-2">
                                      <button
                                        onClick={() => setEditingLineKey(null)}
                                        className="px-3 py-1 text-xs text-slate-600 font-medium cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        onClick={() => handleSaveInlineLine(line)}
                                        className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium px-3 py-1 rounded-md flex items-center space-x-1 cursor-pointer"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Save & Update</span>
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : check.status !== 'pass' ? (
                      <p className="text-xs text-slate-500 italic pt-1">
                        General structural recommendation. Populate missing fields or update template formatting to resolve.
                      </p>
                    ) : null}

                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
