import React, { useState, useMemo, useEffect } from 'react';
import { ResumeData, OverallAtsReport, JobDescriptionMatch } from './types';
import { SAMPLE_RESUMES } from './data/sampleResumes';
import { runFullAtsScan } from './utils/atsChecker';
import { heuristicParseResumeText } from './utils/heuristicParser';
import { exportToPdf, exportToDocx, exportToPlainText, exportToGoogleDocs } from './utils/exporters';
import { getGoogleAccessToken } from './utils/googleAuth';
import { analyzeJobDescriptionMatch, optimizeResumeTo100PercentAts } from './utils/jobMatcher';
import { auth, onAuthStateChanged, User, db, collection, query, where, getDocs } from './lib/firebase';
import { Header } from './components/Header';
import { AtsExplanationBanner } from './components/AtsExplanationBanner';
import { ResumeActionBanner } from './components/ResumeActionBanner';
import { UploadResumeModal } from './components/UploadResumeModal';
import { AuthModal } from './components/AuthModal';
import { SavedResumesModal } from './components/SavedResumesModal';
import { ResumeEditor } from './components/ResumeEditor';
import { ResumePreview } from './components/ResumePreview';
import { AtsCheckerPanel } from './components/AtsCheckerPanel';
import { ParserSimulator } from './components/ParserSimulator';
import { JobTailorModal } from './components/JobTailorModal';
import { Dashboard } from './components/Dashboard';
import { PdfPreviewModal } from './components/PdfPreviewModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<'editor' | 'checker' | 'parser' | 'tailor' | 'dashboard'>('editor');
  const [resume, setResume] = useState<ResumeData>(() => {
    try {
      const stored = localStorage.getItem('resumeup_last_active_resume');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Error restoring last active resume:', e);
    }
    return SAMPLE_RESUMES[0];
  });
  const [savedResumesCount, setSavedResumesCount] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSavedResumesModalOpen, setIsSavedResumesModalOpen] = useState(false);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);
  const [gdocPublicUrl, setGdocPublicUrl] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(() => {
    try {
      const stored = localStorage.getItem('resumeup_custom_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // Auto-save active resume locally
  useEffect(() => {
    try {
      localStorage.setItem('resumeup_last_active_resume', JSON.stringify(resume));
    } catch (e) {
      console.warn('Local active save warning:', e);
    }
  }, [resume]);

  // Synchronize Cloud Saved Resumes on boot / auth change
  const syncCloudResumes = async () => {
    let items: any[] = [];
    const uid = currentUser?.uid || 'guest';

    // 1. Read local storage fallback
    try {
      const localKey = `resumeup_saved_${uid}`;
      const localRaw = localStorage.getItem(localKey);
      if (localRaw) {
        const parsed = JSON.parse(localRaw);
        if (Array.isArray(parsed)) {
          items = [...parsed];
        }
      }
    } catch (e) {
      console.warn('Local saved resume read error:', e);
    }

    // 2. Query Firestore if logged in
    if (currentUser?.uid) {
      try {
        const q = query(
          collection(db, 'resumes'),
          where('userId', '==', currentUser.uid)
        );
        const snapshot = await getDocs(q);
        snapshot.forEach(docSnap => {
          const data = docSnap.data();
          if (!items.some(i => i.id === docSnap.id)) {
            items.push({ ...data, id: docSnap.id });
          }
        });
      } catch (fsErr) {
        console.warn('Firestore cloud fetch error:', fsErr);
      }
    }

    setSavedResumesCount(items.length);

    // 3. Auto-load latest cloud saved resume if current resume is sample default or empty
    if (items.length > 0) {
      items.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
      const latestSaved = items[0];
      const isSample = SAMPLE_RESUMES.some(s => s.id === resume.id);
      const hasActiveLocalStorage = Boolean(localStorage.getItem('resumeup_last_active_resume'));

      if (latestSaved && latestSaved.resumeData && (!hasActiveLocalStorage || isSample)) {
        setResume(latestSaved.resumeData);
        setToastMessage(`Restored cloud resume: "${latestSaved.title}"`);
        setTimeout(() => setToastMessage(null), 3500);
      }
    }
  };

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
      } else {
        const stored = localStorage.getItem('resumeup_custom_user');
        if (stored) {
          try {
            setCurrentUser(JSON.parse(stored));
          } catch {
            setCurrentUser(null);
          }
        } else {
          setCurrentUser(null);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    syncCloudResumes();
  }, [currentUser]);

  // Compute 28-point ATS Scan Report
  const atsReport: OverallAtsReport = useMemo(() => {
    return runFullAtsScan(resume);
  }, [resume]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Export handlers
  const handleExportPdf = () => {
    setIsPdfPreviewOpen(true);
  };

  const handleExportDocx = async () => {
    try {
      showToast('Generating editable Word .docx document...');
      await exportToDocx(resume, `${resume.personalInfo.fullName.replace(/\s+/g, '_')}_Resume.docx`);
      showToast('Word (.docx) document exported successfully!');
    } catch (err) {
      console.error(err);
      showToast('Failed to export DOCX.');
    }
  };

  const handleExportTxt = () => {
    try {
      exportToPlainText(resume, `${resume.personalInfo.fullName.replace(/\s+/g, '_')}_Resume.txt`);
      showToast('Plain text (.txt) exported!');
    } catch (err) {
      console.error(err);
      showToast('Failed to export TXT.');
    }
  };

  const handleExportGoogleDocs = async () => {
    try {
      showToast('Preparing Google Docs export...');
      let token = (window as any)._googleAccessToken || localStorage.getItem('google_docs_access_token');

      if (!token) {
        try {
          token = await getGoogleAccessToken();
        } catch (authErr) {
          console.warn('Google OAuth token request bypassed or prompt closed:', authErr);
        }
      }

      if (token) {
        showToast('Creating public Google Doc in your Google Drive...');
        const docUrl = await exportToGoogleDocs(resume, token);
        setGdocPublicUrl(docUrl);
        showToast('Public Google Doc created!');
      } else {
        showToast('Exporting Google Docs formatted file...');
        const fileName = `${(resume.personalInfo.fullName || 'Resume').trim().replace(/\s+/g, '_')}_Resume.docx`;
        await exportToDocx(resume, fileName);
        setGdocPublicUrl('https://docs.google.com/document/u/0/create');
        showToast('Downloaded Google Docs document! Click Open Doc to import.');
      }
    } catch (err: any) {
      console.error('Google Docs export error:', err);
      // Clean fallback if token expired or Drive API error
      const fileName = `${(resume.personalInfo.fullName || 'Resume').trim().replace(/\s+/g, '_')}_Resume.docx`;
      await exportToDocx(resume, fileName);
      setGdocPublicUrl('https://docs.google.com/document/u/0/create');
      showToast('Downloaded Google Docs document! Click Open Doc to import.');
    }
  };

  // Load demo data
  const handleLoadDemo = () => {
    const nextIdx = (SAMPLE_RESUMES.findIndex(r => r.id === resume.id) + 1) % SAMPLE_RESUMES.length;
    setResume(SAMPLE_RESUMES[nextIdx]);
    showToast(`Loaded ${SAMPLE_RESUMES[nextIdx].title}`);
  };

  // Clear / Remove Current Resume
  const handleClearResume = () => {
    setResume({
      id: 'resume-blank-' + Date.now(),
      title: 'Blank Resume',
      lastUpdated: new Date().toISOString().split('T')[0],
      personalInfo: {
        fullName: '',
        jobTitle: '',
        email: '',
        phone: '',
        location: '',
        linkedin: '',
        github: '',
        website: ''
      },
      summary: '',
      workExperience: [],
      education: [],
      skills: {
        hardSkills: [],
        softSkills: [],
        toolsAndFrameworks: [],
        languages: []
      },
      certifications: [],
      projects: [],
      templateId: 'classic-ats',
      fontFamily: 'Calibri',
      fontSize: 'standard',
      pageMargin: 'standard'
    });
    showToast('Resume cleared! Ready for new upload or custom details.');
  };

  // Server API: AI Bullet Enhancement
  const handleEnhanceBullet = async (bullet: string, position: string): Promise<string | null> => {
    try {
      const res = await fetch('/api/gemini/enhance-bullet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bullet,
          jobTitle: position,
          targetKeywords: resume.skills.hardSkills
        })
      });

      const json = await res.json();
      if (json.success && json.data?.enhanced) {
        showToast('Bullet point polished with action verbs & metrics!');
        return json.data.enhanced;
      }
    } catch (err) {
      console.error('Enhance bullet error:', err);
    }
    return null;
  };

  // Server API: AI Raw Text Resume Parsing (with Heuristic Fallback)
  const handleParseRawText = async (rawText: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/gemini/parse-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText })
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          const d = json.data;
          setResume(prev => ({
            ...prev,
            personalInfo: {
              ...prev.personalInfo,
              fullName: d.personalInfo?.fullName || prev.personalInfo.fullName,
              jobTitle: d.personalInfo?.jobTitle || prev.personalInfo.jobTitle,
              email: d.personalInfo?.email || prev.personalInfo.email,
              phone: d.personalInfo?.phone || prev.personalInfo.phone,
              location: d.personalInfo?.location || prev.personalInfo.location,
              linkedin: d.personalInfo?.linkedin || prev.personalInfo.linkedin
            },
            summary: d.summary || prev.summary,
            workExperience: (d.workExperience && d.workExperience.length) ? d.workExperience.map((e: any, idx: number) => ({
              id: 'exp-' + idx,
              company: e.company || 'Company',
              position: e.position || 'Role',
              location: e.location || '',
              startDate: e.startDate || '01/2021',
              endDate: e.endDate || 'Present',
              isCurrent: Boolean(e.isCurrent),
              bullets: e.bullets || ['Delivered key business initiatives.']
            })) : prev.workExperience,
            skills: {
              hardSkills: d.skills?.hardSkills || prev.skills.hardSkills,
              softSkills: d.skills?.softSkills || prev.skills.softSkills,
              toolsAndFrameworks: d.skills?.toolsAndFrameworks || prev.skills.toolsAndFrameworks,
              languages: d.skills?.languages || prev.skills.languages
            }
          }));

          showToast('Resume parsed with Gemini AI into ATS fields!');
          return true;
        }
      }
    } catch (err) {
      console.warn('API Parse raw text warning, using heuristic parser:', err);
    }

    // Resilient Fallback Heuristic Parsing
    try {
      setResume(prev => heuristicParseResumeText(rawText, prev));
      showToast('Resume content parsed & structured into ATS fields!');
      return true;
    } catch (fallbackErr) {
      console.error('Fallback parse error:', fallbackErr);
      showToast('Could not structure text automatically. Please paste sections into editor.');
      return false;
    }
  };

  // Server API: AI Job Description Tailoring with resilient algorithmic matching
  const handleAnalyzeJd = async (jobDescription: string): Promise<JobDescriptionMatch | null> => {
    let serverResult: JobDescriptionMatch | null = null;
    try {
      const res = await fetch('/api/gemini/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resume,
          jobDescription
        })
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          serverResult = json.data;
        }
      }
    } catch (err) {
      console.warn('Server tailor API error, using algorithmic matcher:', err);
    }

    // Comprehensive client-side matcher (ensures missing points, keyword frequency, and 100% optimization are always computed)
    const localResult = analyzeJobDescriptionMatch(resume, jobDescription);

    if (serverResult) {
      return {
        ...localResult,
        ...serverResult,
        targetJobTitle: serverResult.targetJobTitle || localResult.targetJobTitle,
        matchScore: serverResult.matchScore || localResult.matchScore,
        missingPoints: (serverResult.missingPoints && serverResult.missingPoints.length > 0) ? serverResult.missingPoints : localResult.missingPoints,
        keywordAnalysis: (serverResult.keywordAnalysis && serverResult.keywordAnalysis.length > 0) ? serverResult.keywordAnalysis : localResult.keywordAnalysis,
        tailoredSkills: serverResult.tailoredSkills || localResult.tailoredSkills,
        suggestedSummary: serverResult.suggestedSummary || localResult.suggestedSummary,
        tailoredBullets: (serverResult.tailoredBullets && serverResult.tailoredBullets.length > 0) ? serverResult.tailoredBullets : localResult.tailoredBullets
      };
    }

    return localResult;
  };

  // Apply Tailoring (Summary, Bullets, Skills, and Target Title)
  const handleApplyTailoring = (
    tailoredSummary?: string,
    tailoredBullets?: JobDescriptionMatch['tailoredBullets'],
    tailoredSkills?: JobDescriptionMatch['tailoredSkills'],
    targetJobTitle?: string
  ) => {
    setResume(prev => {
      const next = { ...prev };

      // 1. Target Title Alignment
      if (targetJobTitle) {
        next.personalInfo = {
          ...next.personalInfo,
          jobTitle: targetJobTitle
        };
      }

      // 2. Summary
      if (tailoredSummary) {
        next.summary = tailoredSummary;
      }

      // 3. Skills (Add all missing skills & tools)
      if (tailoredSkills) {
        next.skills = {
          ...next.skills,
          hardSkills: Array.from(new Set([...next.skills.hardSkills, ...(tailoredSkills.hardSkills || [])])),
          toolsAndFrameworks: Array.from(new Set([...next.skills.toolsAndFrameworks, ...(tailoredSkills.toolsAndFrameworks || [])])),
          softSkills: Array.from(new Set([...next.skills.softSkills, ...(tailoredSkills.softSkills || [])]))
        };
      }

      // 4. Experience Bullets
      if (tailoredBullets && tailoredBullets.length > 0) {
        const updatedWork = next.workExperience.map((exp, expIdx) => {
          const matchForExp = tailoredBullets.find(tb => tb.experienceIndex === expIdx);
          if (matchForExp) {
            const newBullets = [...exp.bullets];
            const bIdx = newBullets.findIndex(b => b === matchForExp.originalBullet);
            if (bIdx !== -1) {
              newBullets[bIdx] = matchForExp.suggestedBullet;
            } else if (newBullets.length > 0) {
              newBullets[0] = matchForExp.suggestedBullet;
            }
            return { ...exp, bullets: newBullets };
          }
          return exp;
        });
        next.workExperience = updatedWork;
      }

      return next;
    });

    showToast('Applied tailored optimizations! Skills, title, summary & bullets updated.');
  };

  const handleApplyFullTailoring = (optimizedResume: ResumeData) => {
    setResume(optimizedResume);
    showToast('Applied 100% ATS Resume Optimizations!');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans antialiased pb-16">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl border border-slate-800 text-xs font-semibold flex items-center space-x-2 animate-in fade-in slide-in-from-bottom-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        report={atsReport}
        onExportPdf={handleExportPdf}
        onExportDocx={handleExportDocx}
        onExportTxt={handleExportTxt}
        onExportGoogleDocs={handleExportGoogleDocs}
        onLoadDemo={handleLoadDemo}
        onOpenUploadModal={() => setIsUploadModalOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onOpenSavedResumes={() => setIsSavedResumesModalOpen(true)}
        currentUser={currentUser}
        resumeTitle={resume.title}
        savedResumesCount={savedResumesCount}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        
        {/* TAB 1: RESUME BUILDER & LIVE PREVIEW */}
        {activeTab === 'editor' && (
          <div className="space-y-6">
            {/* Quick Action Workflow Accelerator Banner */}
            <ResumeActionBanner
              onOpenUpload={() => setIsUploadModalOpen(true)}
              onOpenTailor={() => setActiveTab('tailor')}
              onOpenChecker={() => setActiveTab('checker')}
              currentName={resume.personalInfo.fullName}
              jobCount={resume.workExperience.length}
              skillCount={resume.skills.hardSkills.length + resume.skills.toolsAndFrameworks.length}
            />

            {/* Educational ATS Reality Banner */}
            <AtsExplanationBanner />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Form Editor */}
              <div className="lg:col-span-6 space-y-6">
                <ResumeEditor
                  resume={resume}
                  onChange={setResume}
                  onEnhanceBullet={handleEnhanceBullet}
                  onParseRawText={handleParseRawText}
                />
              </div>

              {/* Live Document Preview */}
              <div className="lg:col-span-6 lg:sticky lg:top-20">
                <ResumePreview
                  resume={resume}
                  onSelectTemplate={(templateId) => setResume(prev => ({ ...prev, templateId }))}
                  onChangeSettings={(updated) => setResume(prev => ({ ...prev, ...updated }))}
                  onExportPdf={handleExportPdf}
                  onExportDocx={handleExportDocx}
                  onExportGoogleDocs={handleExportGoogleDocs}
                  onShowToast={showToast}
                />
              </div>

            </div>

            {/* ATS Diagnostic Audit Callout */}
            <div className="bg-white rounded-xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start space-x-2">
                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200/60 text-2xs font-semibold px-2 py-0.5 rounded">
                    {atsReport.overallScore}% Overall Score
                  </span>
                  <span className="text-slate-400 text-xs">• 30 Strict Portal Diagnostic Checks</span>
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                  Ready to test your resume against Workday, Greenhouse, Lever & Taleo?
                </h3>
                <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
                  Run a full diagnostic scan to detect parsing errors, missing contact details, bullet action verbs, and section order compliance.
                </p>
              </div>

              <button
                onClick={() => {
                  showToast('Running 30-point ATS diagnostic test...');
                  setActiveTab('checker');
                }}
                className="w-full sm:w-auto shrink-0 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg font-semibold text-xs shadow-2xs transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <span>Run Full ATS Audit</span>
                <span>→</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: 30-CHECK STRICT ATS PORTAL SCANNER & LIVE TEST */}
        {activeTab === 'checker' && (
          <AtsCheckerPanel
            report={atsReport}
            resume={resume}
            onUpdateResume={setResume}
            onParseRawText={handleParseRawText}
            onNavigateToTab={setActiveTab}
            onShowToast={showToast}
          />
        )}

        {/* TAB 3: JOB DESCRIPTION TAILORING & 100% ATS OPTIMIZER */}
        {activeTab === 'tailor' && (
          <JobTailorModal
            resume={resume}
            onApplyFullTailoring={handleApplyFullTailoring}
            onApplyTailoring={handleApplyTailoring}
            onAnalyzeJd={handleAnalyzeJd}
            onShowToast={showToast}
          />
        )}

        {/* TAB 4: ATS PARSER SIMULATOR */}
        {activeTab === 'parser' && (
          <ParserSimulator resume={resume} />
        )}

        {/* TAB 5: ATS DASHBOARD */}
        {activeTab === 'dashboard' && (
          <Dashboard
            report={atsReport}
            resume={resume}
            onNavigate={setActiveTab}
          />
        )}

      </main>

      {/* Modal: Upload & Auto-Fill Resume */}
      <UploadResumeModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onParseResume={handleParseRawText}
        onNavigateToTab={setActiveTab}
        onClearResume={handleClearResume}
      />

      {/* Modal: Sign In / User Profile Authentication */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        onShowToast={showToast}
        onCustomLogin={(user) => setCurrentUser(user)}
      />

      {/* Modal: Saved Resumes & Cloud Storage */}
      <SavedResumesModal
        isOpen={isSavedResumesModalOpen}
        onClose={() => {
          setIsSavedResumesModalOpen(false);
          syncCloudResumes();
        }}
        currentUser={currentUser}
        currentResume={resume}
        onLoadResume={(r) => {
          setResume(r);
          syncCloudResumes();
        }}
        onShowToast={showToast}
        onOpenAuth={() => {
          setIsSavedResumesModalOpen(false);
          setIsAuthModalOpen(true);
        }}
      />

      {/* Modal: Public Google Docs Link */}
      {gdocPublicUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                  G
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base leading-tight">Google Docs Link Generated</h3>
                  <p className="text-2xs text-emerald-600 font-medium">Public viewable document</p>
                </div>
              </div>
              <button 
                onClick={() => setGdocPublicUrl(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                Your resume was exported to Google Docs and converted into a <strong>public viewable Google Doc</strong>. Anyone with this link can view your formatted resume.
              </p>

              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <input 
                  type="text" 
                  readOnly 
                  value={gdocPublicUrl} 
                  className="bg-transparent text-xs text-slate-700 font-mono w-full focus:outline-hidden select-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(gdocPublicUrl);
                    showToast('Public link copied to clipboard!');
                  }}
                  className="w-full bg-slate-800 hover:bg-slate-900 text-white font-medium text-xs py-2.5 px-3 rounded-xl transition-all shadow-xs flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <span>📋 Copy Link</span>
                </button>
                <a
                  href={gdocPublicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs py-2.5 px-3 rounded-xl transition-all shadow-xs flex items-center justify-center space-x-1.5 cursor-pointer text-center"
                >
                  <span>🚀 Open Doc</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* High-Fidelity PDF Preview Modal */}
      <PdfPreviewModal
        isOpen={isPdfPreviewOpen}
        onClose={() => setIsPdfPreviewOpen(false)}
        resume={resume}
        onShowToast={showToast}
      />

    </div>
  );
}
