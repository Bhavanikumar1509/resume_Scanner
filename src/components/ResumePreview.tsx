import React, { useState } from 'react';
import { ResumeData, SectionId } from '../types';
import { getVisibleContactItems, getEffectiveSkillCategories } from '../utils/resumeHelpers';
import { exportToPdf } from '../utils/exporters';
import { 
  Sparkles, 
  Check, 
  FileText, 
  Type, 
  ShieldCheck, 
  Ruler, 
  Layers, 
  Phone, 
  Mail, 
  Linkedin, 
  Github, 
  Globe, 
  ExternalLink,
  Link as LinkIcon,
  Download,
  Loader2,
  Eye
} from 'lucide-react';

interface ResumePreviewProps {
  resume: ResumeData;
  onSelectTemplate: (templateId: ResumeData['templateId']) => void;
  onChangeSettings?: (updated: Partial<ResumeData>) => void;
  onExportPdf?: () => void;
  onExportDocx?: () => void;
  onExportGoogleDocs?: () => void;
  onShowToast?: (msg: string) => void;
}

export const ResumePreview: React.FC<ResumePreviewProps> = ({
  resume,
  onSelectTemplate,
  onChangeSettings,
  onExportPdf,
  onExportDocx,
  onExportGoogleDocs,
  onShowToast
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const templateId = resume.templateId || 'classic-ats';
  const fontFamily = resume.fontFamily || 'Calibri';
  const fontSize = resume.fontSize || 'standard';
  const pageMargin = resume.pageMargin || 'standard';
  const sectionSpacing = resume.sectionSpacing || 'workday';

  const templateNames: Record<string, string> = {
    'classic-ats': 'Classic ATS',
    'faang-tech-ats': 'IIT / FAANG Tech',
    'modern-corporate': 'Modern Corporate',
    'tech-minimal': 'Tech Minimal',
    'executive-clean': 'Executive Clean',
    'academic-standard': 'Academic'
  };

  const handleDirectDownload = async () => {
    setIsExporting(true);
    const templateLabel = templateNames[templateId] || 'ATS';
    if (onShowToast) onShowToast(`Generating ${templateLabel} PDF...`);
    try {
      const fileName = `${(resume.personalInfo.fullName || 'Resume').trim().replace(/\s+/g, '_')}_${templateId}.pdf`;
      await exportToPdf('resume-preview-document', fileName, resume);
      if (onShowToast) onShowToast(`Downloaded ${templateLabel} PDF successfully!`);
    } catch (err: any) {
      console.error('Direct download error:', err);
      if (onShowToast) onShowToast('Failed to export PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  const defaultOrder: SectionId[] = ['summary', 'workExperience', 'skills', 'education', 'projects', 'certifications'];
  const sectionOrder = resume.sectionOrder || defaultOrder;

  // Font Family Map
  const fontCssMap: Record<string, string> = {
    'Calibri': 'Calibri, "Gill Sans", sans-serif',
    'Arial': 'Arial, Helvetica, sans-serif',
    'Times New Roman': '"Times New Roman", Times, serif',
    'Georgia': 'Georgia, serif',
    'Helvetica': 'Helvetica, Arial, sans-serif',
    'Garamond': 'Garamond, "Baskerville", serif'
  };

  // Font Size Classes
  const getBodyFontSize = () => {
    switch (fontSize) {
      case 'compact': return 'text-[11px] leading-tight';
      case 'spacious': return 'text-[13px] leading-relaxed';
      case 'standard':
      default: return 'text-[12px] leading-normal';
    }
  };

  // Page Margin Padding
  const getMarginPadding = () => {
    switch (pageMargin) {
      case 'narrow': return 'p-6 sm:p-8'; // 0.5 in
      case 'wide': return 'p-10 sm:p-14'; // 1.0 in
      case 'standard':
      default: return 'p-8 sm:p-11'; // 0.75 in
    }
  };

  // Global Section Spacing
  const getSectionMarginBottom = () => {
    switch (sectionSpacing) {
      case 'compact': return 'mb-3';
      case 'spacious': return 'mb-8';
      case 'standard': return 'mb-6';
      case 'workday':
      default: return 'mb-4'; // Workday ATS standard gap
    }
  };

  const getSectionHeaderStyle = (secTitle: string) => {
    switch (templateId) {
      case 'faang-tech-ats':
        return (
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-950 border-b border-slate-950 pb-0.5 mb-2 font-sans">
            {secTitle}
          </h2>
        );
      case 'modern-corporate':
        return (
          <h2 className="text-xs font-bold uppercase tracking-wider text-blue-950 border-l-4 border-blue-600 pl-2.5 py-0.5 mb-2.5 bg-blue-50/40">
            {secTitle}
          </h2>
        );
      case 'tech-minimal':
        return (
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 font-mono border-b border-slate-700 pb-1 mb-2 flex items-center justify-between">
            <span>// {secTitle}</span>
            <span className="text-[10px] text-slate-400 font-normal">[ATS_PARSED]</span>
          </h2>
        );
      case 'executive-clean':
        return (
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-950 border-b-2 border-slate-900 pb-1 mb-2.5 font-serif">
            {secTitle}
          </h2>
        );
      case 'academic-standard':
        return (
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b-2 border-double border-slate-800 pb-1 mb-2 font-serif">
            {secTitle}
          </h2>
        );
      case 'classic-ats':
      default:
        return (
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1 mb-2">
            {secTitle}
          </h2>
        );
    }
  };

  const renderSection = (secId: SectionId) => {
    switch (secId) {
      case 'summary':
        if (!resume.summary) return null;
        return (
          <div key="summary" className={getSectionMarginBottom()}>
            {getSectionHeaderStyle(templateId === 'faang-tech-ats' ? 'OBJECTIVE' : 'Professional Summary')}
            <p className="text-xs text-slate-900 leading-relaxed text-justify">
              {resume.summary}
            </p>
          </div>
        );

      case 'workExperience':
        if (!resume.workExperience || resume.workExperience.length === 0) return null;
        return (
          <div key="workExperience" className={getSectionMarginBottom()}>
            {getSectionHeaderStyle(templateId === 'faang-tech-ats' ? 'EXPERIENCE' : 'Work Experience')}
            <div className="space-y-3.5">
              {resume.workExperience.map((exp) => (
                <div key={exp.id} className="space-y-1">
                  <div className="flex justify-between items-baseline">
                    <p className="text-xs font-bold text-slate-950">
                      {exp.company} <span className="font-normal text-slate-800">| {exp.position}</span>
                    </p>
                    <p className="text-2xs sm:text-xs font-semibold text-slate-900">
                      {exp.location ? `${exp.location} | ` : ''}{exp.startDate} – {exp.isCurrent ? 'Present' : exp.endDate}
                    </p>
                  </div>

                  <ul className="list-disc list-inside space-y-0.5 text-xs text-slate-900">
                    {exp.bullets.map((bullet, idx) => (
                      <li key={idx} className="leading-snug">
                        <span className="-ml-1">{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        );

      case 'skills': {
        if (!resume.skills) return null;
        const categories = getEffectiveSkillCategories(resume.skills);
        if (categories.length === 0) return null;
        return (
          <div key="skills" className={getSectionMarginBottom()}>
            {getSectionHeaderStyle(templateId === 'faang-tech-ats' ? 'TECHNICAL SKILLS' : 'Skills & Technical Expertise')}
            <div className="space-y-1 text-xs text-slate-900">
              {categories.map((cat) => (
                <p key={cat.id}>
                  <strong className="font-bold text-slate-950">{cat.name} : </strong>
                  {cat.skills.join(', ')}
                </p>
              ))}
            </div>
          </div>
        );
      }

      case 'education':
        if (!resume.education || resume.education.length === 0) return null;
        return (
          <div key="education" className={getSectionMarginBottom()}>
            {getSectionHeaderStyle(templateId === 'faang-tech-ats' ? 'EDUCATION' : 'Education')}
            <div className="space-y-2">
              {resume.education.map((edu) => (
                <div key={edu.id} className="space-y-0.5">
                  <div className="flex justify-between items-baseline">
                    <p className="text-xs font-bold text-slate-950">
                      {edu.institution}
                    </p>
                    <p className="text-xs font-bold text-slate-950">
                      {edu.startDate} – {edu.endDate}
                    </p>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <p className="text-xs text-slate-900">
                      {edu.degree} in {edu.fieldOfStudy}
                    </p>
                    {edu.gpa && (
                      <p className="text-xs font-bold text-slate-900">
                        {edu.gpa.includes('CGPA') || edu.gpa.includes('GPA') ? edu.gpa : `CGPA : ${edu.gpa}`}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'certifications':
        if (!resume.certifications || resume.certifications.length === 0) return null;
        return (
          <div key="certifications" className={getSectionMarginBottom()}>
            {getSectionHeaderStyle(templateId === 'faang-tech-ats' ? 'CERTIFICATIONS' : 'Certifications & Credentials')}
            {templateId === 'faang-tech-ats' ? (
              <p className="text-xs text-slate-900 leading-relaxed font-normal">
                {resume.certifications.map(cert => `${cert.name}${cert.issuer ? ' - ' + cert.issuer : ''}`).join('  ·  ')}
              </p>
            ) : (
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-800">
                {resume.certifications.map((cert) => (
                  <li key={cert.id} className="leading-snug">
                    <span className="font-bold text-slate-900">{cert.name}</span>
                    {cert.issuer && <span className="text-slate-700"> – {cert.issuer}</span>}
                    {cert.date && <span className="text-slate-600"> ({cert.date})</span>}
                    {cert.credentialId && <span className="text-slate-500 font-mono text-2xs ml-1.5">[ID: {cert.credentialId}]</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );

      case 'projects':
        if (!resume.projects || resume.projects.length === 0) return null;
        return (
          <div key="projects" className={getSectionMarginBottom()}>
            {getSectionHeaderStyle(templateId === 'faang-tech-ats' ? 'PROJECTS' : 'Key Projects')}
            <div className="space-y-3">
              {resume.projects.map((proj) => (
                <div key={proj.id} className="space-y-0.5">
                  <div className="flex justify-between items-baseline">
                    <p className="text-xs font-bold text-slate-950">
                      <span>{proj.title}</span>
                      {proj.link && (
                        <a href={proj.link} target="_blank" rel="noreferrer" className="inline-flex items-center text-slate-900 hover:underline ml-1">
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {proj.techStack?.length ? (
                        <span className="font-normal text-slate-800"> | {proj.techStack.join(', ')}</span>
                      ) : null}
                    </p>
                    {proj.role && <p className="text-2xs font-semibold text-slate-700">{proj.role}</p>}
                  </div>
                  <ul className="list-disc list-inside text-xs text-slate-900 space-y-0.5">
                    {proj.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      {/* Template & Portal Typography Control Bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
        {/* Row 1: Templates */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-800">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>ATS Approved Templates:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'classic-ats', name: 'Classic ATS' },
              { id: 'faang-tech-ats', name: 'IIT / FAANG Tech' },
              { id: 'modern-corporate', name: 'Modern Corporate' },
              { id: 'tech-minimal', name: 'Tech Minimal' },
              { id: 'executive-clean', name: 'Executive Clean' },
              { id: 'academic-standard', name: 'Academic' }
            ].map(tpl => (
              <button
                key={tpl.id}
                onClick={() => onSelectTemplate(tpl.id as ResumeData['templateId'])}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${
                  templateId === tpl.id
                    ? 'bg-slate-900 text-white shadow-2xs font-semibold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                {templateId === tpl.id && <Check className="w-3.5 h-3.5" />}
                <span>{tpl.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Typography, Font Size, Margins & Portal Compliance Specs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Font Selector */}
            <div className="flex items-center space-x-1.5">
              <Type className="w-3.5 h-3.5 text-slate-400" />
              <label className="text-2xs font-medium text-slate-500 uppercase">Font:</label>
              <select
                value={fontFamily}
                onChange={(e) => onChangeSettings?.({ fontFamily: e.target.value as any })}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-400 cursor-pointer"
              >
                <option value="Calibri">Calibri (Workday)</option>
                <option value="Arial">Arial (Standard)</option>
                <option value="Times New Roman">Times New Roman</option>
                <option value="Georgia">Georgia</option>
                <option value="Helvetica">Helvetica</option>
                <option value="Garamond">Garamond</option>
              </select>
            </div>

            {/* Font Size Selector */}
            <div className="flex items-center space-x-1.5">
              <span className="text-2xs font-medium text-slate-500 uppercase">Size:</span>
              <select
                value={fontSize}
                onChange={(e) => onChangeSettings?.({ fontSize: e.target.value as any })}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-400 cursor-pointer"
              >
                <option value="compact">Compact (10pt)</option>
                <option value="standard">Standard (10.5pt)</option>
                <option value="spacious">Spacious (11pt)</option>
              </select>
            </div>

            {/* Page Margin Selector */}
            <div className="flex items-center space-x-1.5">
              <Ruler className="w-3.5 h-3.5 text-slate-400" />
              <label className="text-2xs font-medium text-slate-500 uppercase">Margin:</label>
              <select
                value={pageMargin}
                onChange={(e) => onChangeSettings?.({ pageMargin: e.target.value as any })}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-400 cursor-pointer"
              >
                <option value="narrow">Narrow (0.5 in)</option>
                <option value="standard">Standard (0.75 in)</option>
                <option value="wide">Wide (1.0 in)</option>
              </select>
            </div>

            {/* Section Spacing Selector */}
            <div className="flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <label className="text-2xs font-medium text-slate-500 uppercase">Spacing:</label>
              <select
                value={sectionSpacing}
                onChange={(e) => onChangeSettings?.({ sectionSpacing: e.target.value as any })}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-400 cursor-pointer"
              >
                <option value="workday">Workday (14px)</option>
                <option value="standard">Standard (16px)</option>
                <option value="compact">Compact (10px)</option>
                <option value="spacious">Spacious (22px)</option>
              </select>
            </div>

            {/* Workday Spacing Preset Quick Action */}
            <button
              onClick={() => onChangeSettings?.({
                fontFamily: 'Calibri',
                pageMargin: 'standard',
                fontSize: 'standard',
                sectionSpacing: 'workday'
              })}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-medium transition-all flex items-center space-x-1 cursor-pointer"
              title="Apply Workday ATS Standard Typography, Margins & Section Spacing"
            >
              <span>Workday Preset</span>
            </button>
          </div>

          {/* Global Portal Specs Indicator */}
          <div className="flex items-center space-x-1.5 bg-slate-50 text-slate-600 border border-slate-200 px-2.5 py-1 rounded-lg text-2xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Workday · Greenhouse · Lever · Taleo Verified</span>
          </div>
        </div>
      </div>

      {/* Resume Builder Dedicated Download Toolbar */}
      <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-slate-700">
            Selected Template: <strong className="text-slate-900 font-bold">{templateNames[templateId] || 'Classic ATS'}</strong>
          </span>
          <span className="text-3xs text-slate-400 hidden sm:inline">• Export will match this format</span>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={handleDirectDownload}
            disabled={isExporting}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 shadow-2xs transition-all cursor-pointer"
            title={`Download ${templateNames[templateId] || 'Resume'} PDF matching active template`}
          >
            {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-300" /> : <Download className="w-3.5 h-3.5 text-slate-300" />}
            <span>Download {templateNames[templateId] ? `${templateNames[templateId]} PDF` : 'PDF'}</span>
          </button>

          {onExportDocx && (
            <button
              onClick={onExportDocx}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              title="Download editable Word .docx document"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>Word (.docx)</span>
            </button>
          )}

          {onExportPdf && (
            <button
              onClick={onExportPdf}
              className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              title="Open PDF Preview & Google Drive Sync Modal"
            >
              <Eye className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden md:inline">Drive Sync</span>
            </button>
          )}
        </div>
      </div>

      {/* Render Document Stage */}
      <div className="bg-slate-200/60 p-4 sm:p-8 rounded-2xl border border-slate-300 overflow-x-auto flex justify-center">
        <div
          id="resume-preview-document"
          className={`bg-white text-slate-950 shadow-xl rounded-sm w-full max-w-[800px] min-h-[1050px] transition-all relative ${getMarginPadding()} ${getBodyFontSize()}`}
          style={{
            fontFamily: fontCssMap[fontFamily] || 'Arial, sans-serif'
          }}
        >
          
          {/* Header Contact - Rendered based on selected templateId */}
          {(() => {
            const contactItems = getVisibleContactItems(resume.personalInfo);
            const showJobTitle = resume.personalInfo.visibleFields?.jobTitle !== false;

            if (templateId === 'faang-tech-ats') {
              return (
                <div className="text-center pb-3 border-b border-slate-950 mb-5">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-wider text-slate-950 uppercase font-sans">
                    {resume.personalInfo.fullName || 'SAI LOKESH DEVATHI'}
                  </h1>
                  {showJobTitle && resume.personalInfo.jobTitle && (
                    <p className="text-xs font-bold text-slate-800 mt-1 uppercase tracking-wider">
                      {resume.personalInfo.jobTitle}
                    </p>
                  )}
                  <div className="flex flex-wrap justify-center items-center gap-2.5 text-xs text-slate-900 mt-2 font-medium">
                    {contactItems.map((item) => {
                      let icon = <LinkIcon className="w-3.5 h-3.5 text-slate-900 shrink-0" />;
                      if (item.key === 'phone') icon = <Phone className="w-3.5 h-3.5 text-slate-900 shrink-0" />;
                      if (item.key === 'email') icon = <Mail className="w-3.5 h-3.5 text-slate-900 shrink-0" />;
                      if (item.key === 'linkedin') icon = <Linkedin className="w-3.5 h-3.5 text-slate-900 shrink-0" />;
                      if (item.key === 'github') icon = <Github className="w-3.5 h-3.5 text-slate-900 shrink-0" />;
                      if (item.key === 'website') icon = <Globe className="w-3.5 h-3.5 text-slate-900 shrink-0" />;

                      let displayVal = item.value;
                      if (item.key === 'linkedin') displayVal = 'Linkedin';
                      if (item.key === 'github') displayVal = 'Github';
                      if (item.key === 'website') displayVal = 'Portfolio';

                      return (
                        <span key={item.id} className="flex items-center gap-1">
                          {icon}
                          <span>{item.isCustom ? `${item.label}: ${item.value}` : displayVal}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            }

            if (templateId === 'modern-corporate') {
              return (
                <div className="pb-4 border-b-2 border-blue-600 mb-6">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-blue-950 uppercase">
                        {resume.personalInfo.fullName || 'YOUR FULL NAME'}
                      </h1>
                      {showJobTitle && resume.personalInfo.jobTitle && (
                        <p className="text-sm font-bold text-blue-700 mt-0.5 tracking-wide">
                          {resume.personalInfo.jobTitle}
                        </p>
                      )}
                    </div>
                    <div className="text-right text-xs text-slate-600 space-y-0.5">
                      {contactItems.map((item) => (
                        <div key={item.id}>
                          {item.isCustom ? `${item.label}: ${item.value}` : item.value}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            }

            if (templateId === 'tech-minimal') {
              return (
                <div className="pb-4 border-b border-slate-800 mb-6 font-mono">
                  <div className="flex items-center justify-between text-2xs text-slate-500 mb-1">
                    <span>[ATS_RESUME_DOC]</span>
                    <span>SYSTEM_READY</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                    {resume.personalInfo.fullName || 'YOUR FULL NAME'}
                  </h1>
                  {showJobTitle && resume.personalInfo.jobTitle && (
                    <p className="text-xs font-semibold text-slate-700 mt-1 uppercase tracking-wider">
                      &gt; {resume.personalInfo.jobTitle}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 text-xs text-slate-600 mt-2">
                    {contactItems.map((item) => (
                      <span key={item.id} className="bg-slate-100 px-1.5 py-0.5 rounded text-2xs font-mono">
                        {item.isCustom ? `${item.label}: ${item.value}` : item.value}
                      </span>
                    ))}
                  </div>
                </div>
              );
            }

            if (templateId === 'executive-clean') {
              return (
                <div className="pb-4 border-b-2 border-slate-900 mb-6 font-serif">
                  <div className="border-t-4 border-slate-900 pt-3 text-center">
                    <h1 className="text-3xl font-extrabold tracking-widest text-slate-950 uppercase">
                      {resume.personalInfo.fullName || 'YOUR FULL NAME'}
                    </h1>
                    {showJobTitle && resume.personalInfo.jobTitle && (
                      <p className="text-sm font-semibold text-slate-800 mt-1 uppercase tracking-wider">
                        {resume.personalInfo.jobTitle}
                      </p>
                    )}
                    <div className="flex flex-wrap justify-center items-center gap-3 text-xs text-slate-700 mt-2">
                      {contactItems.map((item, idx) => (
                        <span key={item.id}>
                          {idx > 0 && <span className="mr-3 text-slate-400">•</span>}
                          {item.isCustom ? `${item.label}: ${item.value}` : item.value}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            }

            if (templateId === 'academic-standard') {
              return (
                <div className="text-center pb-4 border-b-4 border-double border-slate-900 mb-6 font-serif">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-normal text-slate-900 uppercase">
                    {resume.personalInfo.fullName || 'YOUR FULL NAME'}
                  </h1>
                  {showJobTitle && resume.personalInfo.jobTitle && (
                    <p className="text-xs font-bold text-slate-800 mt-1 uppercase tracking-widest">
                      {resume.personalInfo.jobTitle}
                    </p>
                  )}
                  <p className="text-xs text-slate-700 mt-2">
                    {contactItems.map((item) => item.isCustom ? `${item.label}: ${item.value}` : item.value).join('  •  ')}
                  </p>
                </div>
              );
            }

            // Classic ATS fallback
            return (
              <div className="text-center pb-4 border-b border-slate-300 mb-6">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 uppercase">
                  {resume.personalInfo.fullName || 'YOUR FULL NAME'}
                </h1>
                {showJobTitle && resume.personalInfo.jobTitle && (
                  <p className="text-sm font-semibold text-slate-700 mt-1 uppercase tracking-wide">
                    {resume.personalInfo.jobTitle}
                  </p>
                )}
                <div className="flex flex-wrap justify-center items-center gap-2 sm:gap-3 text-xs text-slate-600 mt-2.5">
                  {contactItems.map((item, idx) => (
                    <React.Fragment key={item.id}>
                      {idx > 0 && <span className="text-slate-300">•</span>}
                      <span>{item.isCustom ? `${item.label}: ${item.value}` : item.value}</span>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Dynamic ATS Section Order Rendering */}
          {sectionOrder.map((secId) => renderSection(secId))}

        </div>
      </div>
    </div>
  );
};
