import React, { useState, useEffect } from 'react';
import { ResumeData } from '../types';
import { generatePdfPreviewData, uploadPdfBlobToDrive, PdfPreviewResult } from '../utils/exporters';
import { getGoogleAccessToken } from '../utils/googleAuth';
import { Download, HardDrive, CheckCircle2, Loader2, ZoomIn, ZoomOut, RotateCcw, X, ExternalLink, Copy, FileText, Eye } from 'lucide-react';

interface PdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  resume: ResumeData;
  onShowToast: (msg: string) => void;
}

export const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({
  isOpen,
  onClose,
  resume,
  onShowToast
}) => {
  const [loading, setLoading] = useState(true);
  const [previewResult, setPreviewResult] = useState<PdfPreviewResult | null>(null);
  const [pdfObjectUrl, setPdfObjectUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'iframe' | 'canvas'>('iframe');
  const [zoom, setZoom] = useState(100);
  const [savingToDrive, setSavingToDrive] = useState(false);
  const [driveUrl, setDriveUrl] = useState<string | null>(null);
  const [autoSaveDrive, setAutoSaveDrive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fileName = `${(resume.personalInfo.fullName || 'Resume').trim().replace(/\s+/g, '_')}_Resume.pdf`;

  useEffect(() => {
    if (!isOpen) {
      if (pdfObjectUrl) {
        URL.revokeObjectURL(pdfObjectUrl);
        setPdfObjectUrl(null);
      }
      setPreviewResult(null);
      setDriveUrl(null);
      setError(null);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    generatePdfPreviewData(resume)
      .then((result) => {
        if (!isMounted) return;
        setPreviewResult(result);
        const url = URL.createObjectURL(result.pdfBlob);
        setPdfObjectUrl(url);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to render PDF preview:', err);
        if (!isMounted) return;
        setError('Failed to generate high-fidelity PDF preview.');
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, resume]);

  if (!isOpen) return null;

  const handleSaveToDrive = async () => {
    if (!previewResult) return;
    setSavingToDrive(true);
    try {
      onShowToast('Connecting to Google Drive...');
      let token = (window as any)._googleAccessToken || localStorage.getItem('google_docs_access_token');
      if (!token) {
        try {
          token = await getGoogleAccessToken();
        } catch (authErr) {
          console.warn('Google Auth token error:', authErr);
        }
      }

      if (!token) {
        throw new Error('Google authorization is required to save directly to Drive.');
      }

      onShowToast('Uploading PDF to your Google Drive...');
      const url = await uploadPdfBlobToDrive(previewResult.pdfBlob, fileName, token);
      setDriveUrl(url);
      onShowToast('Successfully saved PDF to Google Drive!');
    } catch (err: any) {
      console.error('Save to Drive error:', err);
      onShowToast(err.message || 'Failed to save PDF to Google Drive.');
    } finally {
      setSavingToDrive(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!previewResult) return;

    // Trigger local download
    previewResult.pdfDoc.save(fileName);
    onShowToast('PDF downloaded successfully!');

    // Auto-save to Google Drive if token available or toggle enabled
    if (autoSaveDrive && !driveUrl) {
      const token = (window as any)._googleAccessToken || localStorage.getItem('google_docs_access_token');
      if (token) {
        try {
          uploadPdfBlobToDrive(previewResult.pdfBlob, fileName, token)
            .then((url) => {
              console.log('Auto-saved PDF to Drive:', url);
              setDriveUrl(url);
            })
            .catch((e) => console.warn('Background Drive auto-save failed:', e));
        } catch (e) {
          console.warn(e);
        }
      }
    }

    onClose();
  };

  const copyDriveLink = () => {
    if (driveUrl) {
      navigator.clipboard.writeText(driveUrl);
      onShowToast('Google Drive link copied to clipboard!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-5xl w-full h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white leading-tight flex items-center space-x-2">
                <span>High-Fidelity PDF Preview</span>
                <span className="text-3xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-wider">Vector Print</span>
              </h2>
              <p className="text-xs text-slate-400">Verify spacing, alignment, and formatting before downloading or saving to Drive</p>
            </div>
          </div>

          {/* Controls & Close */}
          <div className="flex items-center space-x-2">
            {/* View Switcher */}
            <div className="bg-slate-800 p-1 rounded-xl border border-slate-700/60 hidden sm:flex space-x-1 text-xs">
              <button
                onClick={() => setActiveTab('canvas')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${
                  activeTab === 'canvas' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Crisp View</span>
              </button>
              <button
                onClick={() => setActiveTab('iframe')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${
                  activeTab === 'iframe' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF Document</span>
              </button>
            </div>

            {/* Zoom Controls */}
            {activeTab === 'canvas' && (
              <div className="flex items-center bg-slate-800/80 border border-slate-700/60 rounded-xl p-1 text-slate-300">
                <button
                  onClick={() => setZoom((prev) => Math.max(60, prev - 15))}
                  className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-2xs font-mono font-medium px-2 min-w-[3.5rem] text-center text-slate-300">
                  {zoom}%
                </span>
                <button
                  onClick={() => setZoom((prev) => Math.min(180, prev + 15))}
                  className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setZoom(100)}
                  className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer border-l border-slate-700/60 ml-0.5"
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-auto bg-slate-950 p-4 sm:p-8 flex flex-col items-center justify-start relative select-none">
          {loading ? (
            <div className="my-auto flex flex-col items-center justify-center space-y-4 py-12">
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 animate-pulse">
                  <FileText className="w-6 h-6" />
                </div>
                <Loader2 className="w-6 h-6 text-blue-400 animate-spin absolute -top-2 -right-2" />
              </div>
              <div className="text-center space-y-1">
                <p className="text-sm font-semibold text-white">Rendering High-Fidelity PDF Layout...</p>
                <p className="text-xs text-slate-400">Rasterizing vector typography, borders, and ATS elements</p>
              </div>
            </div>
          ) : error ? (
            <div className="my-auto bg-red-500/10 border border-red-500/20 rounded-2xl p-6 text-center max-w-md">
              <p className="text-sm font-medium text-red-400 mb-2">{error}</p>
              <button
                onClick={onClose}
                className="mt-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-4 py-2 rounded-xl transition-colors cursor-pointer"
              >
                Close & Retry
              </button>
            </div>
          ) : activeTab === 'iframe' && pdfObjectUrl ? (
            <div className="w-full h-full max-w-4xl rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-900">
              <iframe
                src={pdfObjectUrl}
                title="PDF Document Preview"
                className="w-full h-full border-0"
              />
            </div>
          ) : previewResult ? (
            <div className="flex flex-col items-center transition-all duration-200 ease-out py-2">
              <div
                className="bg-white rounded-xs shadow-2xl border border-slate-200 overflow-hidden transition-transform duration-200 origin-top"
                style={{
                  width: `${800 * (zoom / 100)}px`,
                  maxWidth: '100%'
                }}
              >
                <img
                  src={previewResult.dataUrl}
                  alt="Resume PDF Preview"
                  className="w-full h-auto block"
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* Google Drive Status Bar if saved */}
        {driveUrl && (
          <div className="bg-emerald-950/60 border-t border-emerald-800/50 px-5 py-3 flex items-center justify-between text-xs text-emerald-300">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-semibold text-emerald-200">Saved to Google Drive:</span>
              <span className="font-mono text-emerald-300/80 truncate max-w-xs sm:max-w-md hidden sm:inline">{driveUrl}</span>
            </div>
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={copyDriveLink}
                className="px-2.5 py-1 rounded-lg bg-emerald-900/60 hover:bg-emerald-800/80 text-emerald-200 border border-emerald-700/50 flex items-center space-x-1 font-medium transition-colors cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Copy Link</span>
              </button>
              <a
                href={driveUrl}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center space-x-1 font-medium shadow-xs transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Open in Drive</span>
              </a>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="px-5 py-4 border-t border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Left Action: Save to Google Drive */}
          <div className="flex items-center space-x-3">
            <button
              onClick={handleSaveToDrive}
              disabled={loading || savingToDrive}
              className="bg-slate-800 hover:bg-slate-700 active:bg-slate-800 border border-slate-700 text-slate-100 hover:text-white font-medium text-xs py-2.5 px-4 rounded-xl transition-all shadow-xs flex items-center space-x-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {savingToDrive ? (
                <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
              ) : (
                <HardDrive className="w-4 h-4 text-emerald-400" />
              )}
              <span>{savingToDrive ? 'Saving to Drive...' : 'Save to Google Drive'}</span>
            </button>

            <label className="hidden sm:flex items-center space-x-2 text-2xs text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSaveDrive}
                onChange={(e) => setAutoSaveDrive(e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-blue-600 focus:ring-blue-500/20"
              />
              <span>Auto-save to Drive on download</span>
            </label>
          </div>

          {/* Right Actions: Cancel / Download PDF */}
          <div className="flex items-center space-x-2.5">
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-200 hover:bg-slate-800 font-medium text-xs py-2.5 px-4 rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>

            <button
              onClick={handleDownloadPdf}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold text-xs py-2.5 px-5 rounded-xl transition-all shadow-md shadow-blue-900/30 flex items-center space-x-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF File</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
