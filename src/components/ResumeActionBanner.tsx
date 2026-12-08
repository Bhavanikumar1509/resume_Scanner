import React from 'react';
import { Upload, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';

interface ResumeActionBannerProps {
  onOpenUpload: () => void;
  onOpenTailor: () => void;
  onOpenChecker: () => void;
  currentName: string;
  jobCount: number;
  skillCount: number;
}

export const ResumeActionBanner: React.FC<ResumeActionBannerProps> = ({
  onOpenUpload,
  onOpenTailor,
  onOpenChecker,
  currentName,
  jobCount,
  skillCount
}) => {
  return (
    <div className="bg-white rounded-xl p-5 mb-5 border border-slate-200/90 shadow-2xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        
        {/* Left Info */}
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-2xs font-semibold uppercase tracking-wider text-slate-500">
              Active Profile
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-2xs font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
              {currentName || 'Untitled Candidate'} ({jobCount} roles · {skillCount} skills)
            </span>
          </div>
          
          <h2 className="text-base font-semibold text-slate-900 tracking-tight">
            ATS Resume Builder & Real-Time Formatting Preview
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
            Edit your experience, education, and skills on the left to watch the single-column ATS document update in real time.
          </p>
        </div>

        {/* Right Quick Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={onOpenUpload}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            <span>Upload File</span>
          </button>

          <button
            onClick={onOpenTailor}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Job Matcher</span>
          </button>

          <button
            onClick={onOpenChecker}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-2xs transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Run ATS Audit</span>
          </button>
        </div>

      </div>
    </div>
  );
};
