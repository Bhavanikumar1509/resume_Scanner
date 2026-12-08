import React, { useState } from 'react';
import { 
  FileText, 
  CheckCircle2, 
  Sparkles, 
  Download, 
  Upload, 
  User as UserIcon, 
  Cloud, 
  ShieldCheck,
  ChevronDown,
  FileSpreadsheet,
  FileType
} from 'lucide-react';
import { OverallAtsReport } from '../types';
import { User } from '../lib/firebase';

interface HeaderProps {
  activeTab: 'editor' | 'checker' | 'parser' | 'tailor' | 'dashboard';
  setActiveTab: (tab: 'editor' | 'checker' | 'parser' | 'tailor' | 'dashboard') => void;
  report: OverallAtsReport;
  onExportPdf: () => void;
  onExportDocx: () => void;
  onExportTxt: () => void;
  onExportGoogleDocs?: () => void;
  onLoadDemo: () => void;
  onOpenUploadModal?: () => void;
  onOpenAuth: () => void;
  onOpenSavedResumes: () => void;
  currentUser: User | null;
  resumeTitle: string;
  savedResumesCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  report,
  onExportPdf,
  onExportDocx,
  onExportTxt,
  onExportGoogleDocs,
  onOpenUploadModal,
  onOpenAuth,
  onOpenSavedResumes,
  currentUser,
  savedResumesCount = 0
}) => {
  const [showExportMenu, setShowExportMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200/90 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-15 gap-4">
          
          {/* Zone 1: Clean Brand Wordmark (No overlapping chips or subtitle clutter) */}
          <div className="flex items-center space-x-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm tracking-tighter shadow-2xs">
              R
            </div>
            <div className="flex items-baseline space-x-1.5">
              <span className="font-bold text-slate-900 text-base tracking-tight">ResumeUp</span>
              <span className="text-2xs text-slate-400 font-medium hidden sm:inline">ATS Studio</span>
            </div>
          </div>

          {/* Zone 2: Primary Navigation Tabs (Single line, quiet neutral styling) */}
          <nav className="hidden md:flex items-center p-1 bg-slate-100/90 rounded-xl border border-slate-200/70 space-x-1 shrink-0">
            <button
              onClick={() => setActiveTab('editor')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'editor'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>Resume Builder</span>
            </button>

            <button
              onClick={() => setActiveTab('checker')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'checker'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>ATS Diagnostics</span>
              <span className="ml-1 text-3xs font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                {report.overallScore}%
              </span>
            </button>

            <button
              onClick={() => setActiveTab('tailor')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'tailor'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Job Matcher</span>
            </button>
          </nav>

          {/* Zone 3: Actions & Export Button */}
          <div className="flex items-center space-x-2 shrink-0">
            
            {onOpenUploadModal && (
              <button
                onClick={onOpenUploadModal}
                className="hidden lg:flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Upload</span>
              </button>
            )}

            <button
              onClick={onOpenSavedResumes}
              className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Saved</span>
              {savedResumesCount > 0 && (
                <span className="text-3xs font-mono font-bold bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded-full border border-slate-200">
                  {savedResumesCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenAuth}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors border cursor-pointer ${
                currentUser 
                  ? 'bg-slate-50 text-slate-800 border-slate-200' 
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {currentUser ? <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> : <UserIcon className="w-3.5 h-3.5 text-slate-400" />}
              <span className="hidden sm:inline max-w-[100px] truncate">
                {currentUser ? (currentUser.displayName || currentUser.email?.split('@')[0]) : 'Sign In'}
              </span>
            </button>

            {/* Unified Export Button */}
            <div className="relative">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
                <ChevronDown className="w-3 h-3 opacity-80" />
              </button>

              {showExportMenu && (
                <div className="absolute right-0 mt-1.5 w-60 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <p className="text-3xs font-semibold text-slate-400 uppercase tracking-wider">Download Resume</p>
                  </div>

                  <button
                    onClick={() => { setShowExportMenu(false); onExportPdf(); }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2.5 transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                    <div>
                      <p className="font-semibold text-slate-900 leading-tight">PDF Document</p>
                      <p className="text-3xs text-slate-400 mt-0.5">High-fidelity vector print preview</p>
                    </div>
                  </button>

                  <button
                    onClick={() => { setShowExportMenu(false); onExportDocx(); }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2.5 transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-blue-600 shrink-0" />
                    <div>
                      <p className="font-semibold text-slate-900 leading-tight">Word (.docx)</p>
                      <p className="text-3xs text-slate-400 mt-0.5">Full template-matched format</p>
                    </div>
                  </button>

                  {onExportGoogleDocs && (
                    <button
                      onClick={() => { setShowExportMenu(false); onExportGoogleDocs(); }}
                      className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2.5 transition-colors border-t border-slate-100 cursor-pointer"
                    >
                      <div className="w-4 h-4 rounded-xs bg-blue-600 text-white flex items-center justify-center font-bold text-3xs shrink-0">
                        G
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 leading-tight">Google Docs</p>
                        <p className="text-3xs text-slate-400 mt-0.5">Direct editable Google Drive doc</p>
                      </div>
                    </button>
                  )}

                  <button
                    onClick={() => { setShowExportMenu(false); onExportTxt(); }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2.5 transition-colors border-t border-slate-100 cursor-pointer"
                  >
                    <FileType className="w-4 h-4 text-slate-400 shrink-0" />
                    <div>
                      <p className="font-semibold text-slate-900 leading-tight">Plain Text (.txt)</p>
                      <p className="text-3xs text-slate-400 mt-0.5">Raw text for manual ATS paste</p>
                    </div>
                  </button>
                </div>
              )}
            </div>

          </div>

        </div>

        {/* Mobile View Navigation Strip */}
        <div className="flex md:hidden items-center justify-around py-2 border-t border-slate-100 text-xs">
          <button
            onClick={() => setActiveTab('editor')}
            className={`px-3 py-1 rounded-md font-semibold ${
              activeTab === 'editor' ? 'bg-slate-100 text-slate-900' : 'text-slate-600'
            }`}
          >
            Builder
          </button>
          <button
            onClick={() => setActiveTab('checker')}
            className={`px-3 py-1 rounded-md font-semibold ${
              activeTab === 'checker' ? 'bg-slate-100 text-slate-900' : 'text-slate-600'
            }`}
          >
            Diagnostics ({report.overallScore}%)
          </button>
          <button
            onClick={() => setActiveTab('tailor')}
            className={`px-3 py-1 rounded-md font-semibold ${
              activeTab === 'tailor' ? 'bg-slate-100 text-slate-900' : 'text-slate-600'
            }`}
          >
            Job Matcher
          </button>
        </div>

      </div>
    </header>
  );
};
