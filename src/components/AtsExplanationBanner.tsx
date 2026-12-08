import React, { useState } from 'react';
import { Info, X, FileCode2, Search, CheckCircle2 } from 'lucide-react';

export const AtsExplanationBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-slate-50/80 rounded-xl p-4 sm:p-5 mb-5 border border-slate-200/80 relative">
      <button
        onClick={() => setDismissed(true)}
        className="absolute top-3.5 right-3.5 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-md"
        title="Dismiss guide"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="flex items-start space-x-3.5 max-w-5xl pr-6">
        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg border border-blue-100 shrink-0 mt-0.5">
          <Info className="w-4 h-4" />
        </div>

        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <h3 className="font-semibold text-xs sm:text-sm text-slate-900">
              How Corporate ATS Portals Evaluate Resumes
            </h3>
            <span className="text-3xs bg-slate-200/70 text-slate-700 font-medium px-2 py-0.5 rounded">
              Workday · Greenhouse · Lever · Taleo
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Enterprise applicant systems don't arbitrarily reject applicants with AI chatbots. Instead, recruiter software strips documents into plain text fields and ranks candidates based on structural clarity and exact keyword coverage.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
            <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
              <p className="text-xs font-semibold text-slate-800">1. Linear Hierarchy</p>
              <p className="text-3xs text-slate-500 mt-0.5">Single-column layout ensures clean parsing without lost columns or skipped tables.</p>
            </div>

            <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
              <p className="text-xs font-semibold text-slate-800">2. Keyword Matching</p>
              <p className="text-3xs text-slate-500 mt-0.5">Recruiters filter by technical skills, job titles, and quantifiable metric bullets.</p>
            </div>

            <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
              <p className="text-xs font-semibold text-slate-800">3. Standard Headings</p>
              <p className="text-3xs text-slate-500 mt-0.5">Recognized section titles ("Work Experience", "Education", "Skills") prevent parsing errors.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
