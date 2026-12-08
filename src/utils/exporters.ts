import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, TabStopType, TabStopPosition, BorderStyle } from 'docx';
import { ResumeData } from '../types';
import { getVisibleContactItems, getEffectiveSkillCategories } from './resumeHelpers';

export interface PdfPreviewResult {
  pdfBlob: Blob;
  dataUrl: string;
  pdfDoc: jsPDF;
}

/**
 * Generate a 100% Native Vector PDF with real selectable, copyable text primitives for ATS compliance.
 */
export function generateNativeVectorPdf(resume: ResumeData): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 12; // 12mm (~0.47 in)
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const contentWidth = pageWidth - (margin * 2); // 186mm
  let y = 14;

  const templateId = resume.templateId || 'classic-ats';
  const fontFamilySetting = resume.fontFamily || 'Calibri';

  // Determine jsPDF font
  let pdfFont = 'helvetica';
  if (['Times New Roman', 'Georgia', 'Garamond', 'academic-standard', 'executive-clean'].includes(fontFamilySetting) || ['academic-standard', 'executive-clean'].includes(templateId)) {
    pdfFont = 'times';
  } else if ((fontFamilySetting as string) === 'Courier' || templateId === 'tech-minimal') {
    pdfFont = 'courier';
  }

  // Theme colors
  let primaryColor = [15, 23, 42]; // #0f172a
  let accentColor = [15, 23, 42];
  let subTextColor = [71, 85, 105]; // #475569
  let headingBorderColor = [15, 23, 42];

  if (templateId === 'modern-corporate') {
    primaryColor = [9, 30, 66]; // #091e42
    accentColor = [29, 78, 216]; // #1d4ed8
    headingBorderColor = [37, 99, 235]; // #2563eb
  } else if (templateId === 'executive-clean') {
    primaryColor = [2, 6, 23];
    accentColor = [30, 41, 59];
    headingBorderColor = [15, 23, 42];
  } else if (templateId === 'tech-minimal') {
    primaryColor = [15, 23, 42];
    accentColor = [51, 65, 85];
    headingBorderColor = [15, 23, 42];
  }

  const checkNewPage = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const addHeading = (title: string) => {
    checkNewPage(12);
    let headingText = title.toUpperCase();
    if (templateId === 'tech-minimal') {
      headingText = `// ${headingText}`;
    }

    if (templateId === 'modern-corporate') {
      doc.setFillColor(239, 246, 255);
      doc.rect(margin, y - 4, contentWidth, 7, 'F');
      doc.setFillColor(37, 99, 235);
      doc.rect(margin, y - 4, 2, 7, 'F');
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(headingText, margin + 4, y + 1);
      y += 6;
    } else {
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text(headingText, margin, y);
      y += 2;
      doc.setLineWidth(templateId === 'executive-clean' || templateId === 'academic-standard' ? 0.4 : 0.25);
      doc.setDrawColor(headingBorderColor[0], headingBorderColor[1], headingBorderColor[2]);
      doc.line(margin, y, pageWidth - margin, y);
      if (templateId === 'academic-standard') {
        doc.line(margin, y + 0.6, pageWidth - margin, y + 0.6);
        y += 0.6;
      }
      y += 4.5;
    }
  };

  // Header Rendering
  const fullName = (resume.personalInfo.fullName || 'RESUME').toUpperCase();
  const showJobTitle = resume.personalInfo.visibleFields?.jobTitle !== false;
  const jobTitle = resume.personalInfo.jobTitle ? resume.personalInfo.jobTitle.toUpperCase() : '';

  const visibleContactItems = getVisibleContactItems(resume.personalInfo);

  if (templateId === 'faang-tech-ats') {
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text(fullName, pageWidth / 2, y, { align: 'center' });
    y += 5.5;

    if (showJobTitle && jobTitle) {
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      doc.text(jobTitle, pageWidth / 2, y, { align: 'center' });
      y += 4.5;
    }

    const faangContacts = visibleContactItems.map((item) => {
      if (item.key === 'linkedin') return 'Linkedin';
      if (item.key === 'github') return 'Github';
      if (item.key === 'website') return 'Portfolio';
      return item.isCustom ? `${item.label}: ${item.value}` : item.value;
    }).join('  ·  ');

    if (faangContacts) {
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      const contactLines = doc.splitTextToSize(faangContacts, contentWidth);
      contactLines.forEach((cline: string) => {
        doc.text(cline, pageWidth / 2, y, { align: 'center' });
        y += 4;
      });
    }

    y += 1;
    doc.setLineWidth(0.35);
    doc.setDrawColor(15, 23, 42);
    doc.line(margin, y, pageWidth - margin, y);
    y += 4.5;
  } else {
    const contactStr = visibleContactItems.map(i => i.isCustom ? `${i.label}: ${i.value}` : i.value).join('  •  ');
    const alignHeader = (templateId === 'modern-corporate' || templateId === 'tech-minimal') ? 'left' : 'center';
    const headerX = alignHeader === 'center' ? pageWidth / 2 : margin;

    if (templateId === 'executive-clean') {
      doc.setLineWidth(0.8);
      doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.line(margin, y, pageWidth - margin, y);
      y += 4;
    }

    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(18);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(fullName, headerX, y, { align: alignHeader });
    y += 6;

    if (showJobTitle && jobTitle) {
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
      doc.text(templateId === 'tech-minimal' ? `> ${jobTitle}` : jobTitle, headerX, y, { align: alignHeader });
      y += 5;
    }

    if (contactStr) {
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(subTextColor[0], subTextColor[1], subTextColor[2]);
      const contactLines = doc.splitTextToSize(contactStr, contentWidth);
      contactLines.forEach((cline: string) => {
        doc.text(cline, headerX, y, { align: alignHeader });
        y += 4;
      });
    }

    y += 1;
    doc.setLineWidth(0.2);
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  }

  // Sections Order
  const sectionOrder = resume.sectionOrder || ['summary', 'workExperience', 'skills', 'education', 'certifications', 'projects'];

  sectionOrder.forEach(secKey => {
    // 1. Summary / Objective
    if (secKey === 'summary' && resume.summary) {
      addHeading(templateId === 'faang-tech-ats' ? 'OBJECTIVE' : 'Professional Summary');
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(30, 41, 59);
      const lines = doc.splitTextToSize(resume.summary, contentWidth);
      checkNewPage(lines.length * 4.2);
      doc.text(lines, margin, y);
      y += lines.length * 4.2 + 2.5;
    }

    // 2. Work Experience
    if (secKey === 'workExperience' && resume.workExperience && resume.workExperience.length > 0) {
      addHeading(templateId === 'faang-tech-ats' ? 'EXPERIENCE' : 'Work Experience');
      resume.workExperience.forEach(exp => {
        checkNewPage(12);

        if (templateId === 'faang-tech-ats') {
          // Line 1 Right: Location | Dates
          const locDate = `${exp.location ? exp.location + ' | ' : ''}${exp.startDate} – ${exp.isCurrent ? 'Present' : exp.endDate}`;
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(15, 23, 42);
          const rightWidth = doc.getTextWidth(locDate);
          doc.text(locDate, pageWidth - margin, y, { align: 'right' });

          // Line 1 Left: Company (bold) | Position (normal)
          const maxLeftW = contentWidth - rightWidth - 4;
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          const compText = exp.company;
          const compWidth = doc.getTextWidth(compText);
          doc.text(compText, margin, y);

          doc.setFont(pdfFont, 'normal');
          doc.setTextColor(30, 41, 59);
          const posText = ` | ${exp.position}`;
          if (compWidth + doc.getTextWidth(posText) <= maxLeftW) {
            doc.text(posText, margin + compWidth, y);
            y += 4.2;
          } else {
            // Position neatly wraps to line 2 without truncating or colliding with right-aligned dates
            y += 3.8;
            checkNewPage(4);
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(8.8);
            doc.setTextColor(30, 41, 59);
            const posLines = doc.splitTextToSize(exp.position, contentWidth);
            doc.text(posLines, margin, y);
            y += posLines.length * 3.8 + 0.4;
          }

          // Bullets
          exp.bullets.forEach(b => {
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(15, 23, 42);
            const bLines = doc.splitTextToSize(`•   ${b}`, contentWidth - 3);
            checkNewPage(bLines.length * 3.8);
            doc.text(bLines, margin + 2, y);
            y += bLines.length * 3.8 + 0.6;
          });
          y += 2;
        } else {
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(`${exp.company}${exp.location ? ' - ' + exp.location : ''}`, margin, y);

          doc.setFont(pdfFont, 'italic');
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          const dateStr = `${exp.startDate} - ${exp.isCurrent ? 'Present' : exp.endDate}`;
          doc.text(dateStr, pageWidth - margin, y, { align: 'right' });
          y += 4.2;

          doc.setFont(pdfFont, 'italic');
          doc.setFontSize(9);
          doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
          doc.text(exp.position, margin, y);
          y += 4.5;

          exp.bullets.forEach(b => {
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(8.8);
            doc.setTextColor(51, 65, 85);
            const bLines = doc.splitTextToSize(`•  ${b}`, contentWidth - 4);
            checkNewPage(bLines.length * 4);
            doc.text(bLines, margin + 2, y);
            y += bLines.length * 4 + 0.8;
          });
          y += 2.5;
        }
      });
    }

    // 3. Technical Skills
    if (secKey === 'skills' && resume.skills) {
      const categories = getEffectiveSkillCategories(resume.skills);
      if (categories.length > 0) {
        addHeading(templateId === 'faang-tech-ats' ? 'TECHNICAL SKILLS' : 'Skills & Technical Expertise');
        categories.forEach(cat => {
          const label = templateId === 'faang-tech-ats' ? `${cat.name} : ` : `${cat.name}: `;
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(8.8);
          doc.setTextColor(15, 23, 42);
          const labelWidth = doc.getTextWidth(label);

          doc.setFont(pdfFont, 'normal');
          doc.setTextColor(15, 23, 42);
          const words = cat.skills.join(', ').split(' ');
          const lines: string[] = [];
          let currentLine = '';
          let isFirst = true;

          for (let w = 0; w < words.length; w++) {
            const word = words[w];
            const test = currentLine ? `${currentLine} ${word}` : word;
            const maxW = isFirst ? (contentWidth - labelWidth - 1) : contentWidth;
            if (doc.getTextWidth(test) > maxW && currentLine) {
              lines.push(currentLine);
              currentLine = word;
              isFirst = false;
            } else {
              currentLine = test;
            }
          }
          if (currentLine) {
            lines.push(currentLine);
          }

          checkNewPage(Math.max(1, lines.length) * 3.8);

          // Line 1: Draw bold label ONCE
          doc.setFont(pdfFont, 'bold');
          doc.setTextColor(15, 23, 42);
          doc.text(label, margin, y);

          // Line 1 skills: Draw normal text after label
          doc.setFont(pdfFont, 'normal');
          doc.setTextColor(30, 41, 59);
          if (lines.length > 0) {
            doc.text(lines[0], margin + labelWidth, y);
            y += 3.8;
            for (let i = 1; i < lines.length; i++) {
              checkNewPage(3.8);
              doc.text(lines[i], margin, y);
              y += 3.8;
            }
          } else {
            y += 3.8;
          }
          y += 0.8;
        });
        y += 2;
      }
    }

    // 4. Education
    if (secKey === 'education' && resume.education && resume.education.length > 0) {
      addHeading(templateId === 'faang-tech-ats' ? 'EDUCATION' : 'Education');
      resume.education.forEach(edu => {
        checkNewPage(10);
        if (templateId === 'faang-tech-ats') {
          // Line 1: Institution (Bold) on Left, Dates (Bold) on Right
          const dateText = `${edu.startDate} – ${edu.endDate}`;
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(15, 23, 42);
          const dateWidth = doc.getTextWidth(dateText);
          doc.text(dateText, pageWidth - margin, y, { align: 'right' });

          const maxInstW = contentWidth - dateWidth - 4;
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          const instText = edu.institution;
          if (doc.getTextWidth(instText) <= maxInstW) {
            doc.text(instText, margin, y);
            y += 4;
          } else {
            const instLines = doc.splitTextToSize(instText, maxInstW);
            doc.text(instLines[0], margin, y);
            for (let i = 1; i < instLines.length; i++) {
              y += 3.8;
              checkNewPage(4);
              doc.text(instLines[i], margin, y);
            }
            y += 4;
          }

          // Line 2: Degree in Field on Left, CGPA on Right
          let gpaStr = '';
          let gpaWidth = 0;
          if (edu.gpa) {
            doc.setFont(pdfFont, 'bold');
            doc.setFontSize(8.8);
            doc.setTextColor(15, 23, 42);
            gpaStr = edu.gpa.includes('CGPA') || edu.gpa.includes('GPA') ? edu.gpa : `CGPA : ${edu.gpa}`;
            gpaWidth = doc.getTextWidth(gpaStr);
            doc.text(gpaStr, pageWidth - margin, y, { align: 'right' });
          }

          const maxDegW = gpaWidth ? (contentWidth - gpaWidth - 4) : contentWidth;
          doc.setFont(pdfFont, 'normal');
          doc.setFontSize(8.8);
          doc.setTextColor(15, 23, 42);
          const degText = `${edu.degree} in ${edu.fieldOfStudy}`;
          if (doc.getTextWidth(degText) <= maxDegW) {
            doc.text(degText, margin, y);
            y += 4.5;
          } else {
            const degLines = doc.splitTextToSize(degText, maxDegW);
            doc.text(degLines[0], margin, y);
            for (let i = 1; i < degLines.length; i++) {
              y += 3.8;
              checkNewPage(4);
              doc.text(degLines[i], margin, y);
            }
            y += 4.5;
          }
        } else {
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(`${edu.institution}${edu.location ? ', ' + edu.location : ''}`, margin, y);

          doc.setFont(pdfFont, 'italic');
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text(`${edu.startDate} - ${edu.endDate}`, pageWidth - margin, y, { align: 'right' });
          y += 4.2;

          doc.setFont(pdfFont, 'normal');
          doc.setFontSize(9);
          doc.setTextColor(51, 65, 85);
          doc.text(`${edu.degree} in ${edu.fieldOfStudy}${edu.gpa ? ' (GPA: ' + edu.gpa + ')' : ''}`, margin, y);
          y += 4.5;
        }
      });
    }

    // 5. Certifications
    if (secKey === 'certifications' && resume.certifications && resume.certifications.length > 0) {
      addHeading(templateId === 'faang-tech-ats' ? 'CERTIFICATIONS' : 'Certifications & Credentials');
      if (templateId === 'faang-tech-ats') {
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(15, 23, 42);
        const certStr = resume.certifications.map(c => `${c.name}${c.issuer ? ' - ' + c.issuer : ''}`).join('  ·  ');
        const certLines = doc.splitTextToSize(certStr, contentWidth);
        checkNewPage(certLines.length * 3.8);
        doc.text(certLines, margin, y);
        y += certLines.length * 3.8 + 2;
      } else {
        resume.certifications.forEach(c => {
          checkNewPage(5);
          doc.setFont(pdfFont, 'normal');
          doc.setFontSize(8.8);
          doc.setTextColor(51, 65, 85);
          doc.text(`•  ${c.name} - ${c.issuer} (${c.date})`, margin, y);
          y += 4.2;
        });
        y += 2;
      }
    }

    // 6. Key Projects
    if (secKey === 'projects' && resume.projects && resume.projects.length > 0) {
      addHeading(templateId === 'faang-tech-ats' ? 'PROJECTS' : 'Key Projects');
      resume.projects.forEach(p => {
        checkNewPage(10);
        if (templateId === 'faang-tech-ats') {
          // Line 1: Project Title (Bold) | TechStack (Normal) on Left, Role on Right
          const roleText = p.role || '';
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(8.5);
          const roleWidth = roleText ? doc.getTextWidth(roleText) : 0;
          const maxLeftW = roleText ? (contentWidth - roleWidth - 4) : contentWidth;

          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(9.2);
          doc.setTextColor(15, 23, 42);
          const titleText = p.title;
          const titleWidth = doc.getTextWidth(titleText);
          doc.text(titleText, margin, y);

          if (p.techStack?.length) {
            doc.setFont(pdfFont, 'normal');
            doc.setTextColor(30, 41, 59);
            const stackText = ` | ${p.techStack.join(', ')}`;
            if (titleWidth + doc.getTextWidth(stackText) <= maxLeftW) {
              doc.text(stackText, margin + titleWidth, y);
            } else {
              const remainingW = maxLeftW - titleWidth;
              if (remainingW > 35) {
                const words = p.techStack.join(', ').split(' ');
                let line1 = ' | ';
                let line2 = '';
                let onLine1 = true;
                for (const w of words) {
                  if (onLine1) {
                    const test = line1 === ' | ' ? ` | ${w}` : `${line1} ${w}`;
                    if (doc.getTextWidth(test) <= remainingW) {
                      line1 = test;
                    } else {
                      onLine1 = false;
                      line2 = w;
                    }
                  } else {
                    line2 = line2 ? `${line2} ${w}` : w;
                  }
                }
                doc.text(line1, margin + titleWidth, y);
                if (line2) {
                  y += 3.8;
                  checkNewPage(4);
                  const wrap2 = doc.splitTextToSize(line2, contentWidth);
                  doc.text(wrap2, margin, y);
                  y += (wrap2.length - 1) * 3.8;
                }
              } else {
                y += 3.8;
                checkNewPage(4);
                const wrap2 = doc.splitTextToSize(`Tech Stack: ${p.techStack.join(', ')}`, contentWidth);
                doc.text(wrap2, margin, y);
                y += (wrap2.length - 1) * 3.8;
              }
            }
          }

          if (roleText) {
            doc.setFont(pdfFont, 'bold');
            doc.setFontSize(8.5);
            doc.setTextColor(71, 85, 105);
            doc.text(roleText, pageWidth - margin, y, { align: 'right' });
          }
          y += 4;

          p.bullets.forEach(b => {
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(15, 23, 42);
            const bLines = doc.splitTextToSize(`•   ${b}`, contentWidth - 3);
            checkNewPage(bLines.length * 3.8);
            doc.text(bLines, margin + 2, y);
            y += bLines.length * 3.8 + 0.6;
          });
          y += 2;
        } else {
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(9.2);
          doc.setTextColor(15, 23, 42);
          doc.text(`${p.title}${p.role ? ' (' + p.role + ')' : ''}${p.link ? ' | ' + p.link : ''}`, margin, y);
          y += 4.2;

          if (p.techStack?.length) {
            doc.setFont(pdfFont, 'italic');
            doc.setFontSize(8.2);
            doc.setTextColor(100, 116, 139);
            doc.text(`Tech Stack: ${p.techStack.join(', ')}`, margin, y);
            y += 3.8;
          }

          p.bullets.forEach(b => {
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(8.8);
            doc.setTextColor(51, 65, 85);
            const bLines = doc.splitTextToSize(`•  ${b}`, contentWidth - 4);
            checkNewPage(bLines.length * 4);
            doc.text(bLines, margin + 2, y);
            y += bLines.length * 4 + 0.8;
          });
          y += 2;
        }
      });
    }
  });

  return doc;
}

export async function generatePdfPreviewData(resume: ResumeData, containerId: string = 'resume-preview-document'): Promise<PdfPreviewResult> {
  const pdfDoc = generateNativeVectorPdf(resume);
  const pdfBlob = pdfDoc.output('blob');

  let dataUrl = '';
  try {
    const tempElement = createTempResumeElement(resume);
    document.body.appendChild(tempElement);
    const canvas = await html2canvas(tempElement, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      allowTaint: true,
      windowWidth: 800
    });
    if (tempElement.parentNode) {
      tempElement.parentNode.removeChild(tempElement);
    }
    dataUrl = canvas.toDataURL('image/png');
  } catch (err) {
    console.warn('Canvas image preview fallback failed:', err);
  }

  return {
    pdfBlob,
    dataUrl,
    pdfDoc
  };
}

export async function uploadPdfBlobToDrive(pdfBlob: Blob, filename: string, accessToken: string): Promise<string> {
  const metadata = {
    name: filename,
    mimeType: 'application/pdf'
  };

  const boundary = 'pdf_upload_boundary_777';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const headerPart =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    `\r\n--${boundary}\r\nContent-Type: application/pdf\r\n\r\n`;

  const pdfBuffer = await pdfBlob.arrayBuffer();

  const multipartBlob = new Blob([
    headerPart,
    pdfBuffer,
    closeDelimiter
  ], { type: `multipart/related; boundary=${boundary}` });

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`
    },
    body: multipartBlob
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error('Drive PDF upload failed:', errText);
    throw new Error(`Google Drive API error (${res.status}): ${res.statusText}`);
  }

  const fileData = await res.json();
  const fileId = fileData.id;

  try {
    await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone'
      })
    });
  } catch (permErr) {
    console.warn('Failed to make Google Drive PDF public:', permErr);
  }

  return `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
}

/**
 * PDF Export using High-Resolution Visual Capture or Native Vector jsPDF engine
 */
export async function exportToPdf(containerId: string = 'resume-preview-document', filename: string = 'Resume.pdf', resume?: ResumeData): Promise<void> {
  // 1. Prioritize native vector jsPDF engine for 100% ATS selectable text, crisp typography, and exact template rules
  if (resume) {
    try {
      const doc = generateNativeVectorPdf(resume);
      doc.save(filename);
      return;
    } catch (vectorErr) {
      console.warn('Vector PDF generation failed, falling back to DOM capture:', vectorErr);
    }
  }

  // 2. High-resolution DOM capture fallback
  if (typeof document !== 'undefined') {
    const el = document.getElementById(containerId);
    if (el) {
      try {
        const canvas = await html2canvas(el, {
          scale: 2.5,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff'
        });
        const imgData = canvas.toDataURL('image/jpeg', 0.98);
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const imgWidth = 210;
        const pageHeight = 297;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        let heightLeft = imgHeight;
        let position = 0;

        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;

        while (heightLeft > 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
          heightLeft -= pageHeight;
        }

        pdf.save(filename);
        return;
      } catch (domErr) {
        console.warn('DOM capture PDF failed:', domErr);
      }
    }
  }

  throw new Error('Resume data or active preview element required for PDF export.');
}

/**
 * Generate native Word (.docx) Document Blob with tight spacing (0.5 in margins)
 */
export async function generateDocxBlob(resume: ResumeData): Promise<Blob> {
  const children: Paragraph[] = [];
  const docFont = resume.fontFamily || 'Calibri';
  const templateId = resume.templateId || 'classic-ats';

  const headingColor = templateId === 'modern-corporate' ? '1E3A8A' : '000000';
  const headerAlignment = (templateId === 'modern-corporate' || templateId === 'tech-minimal') 
    ? AlignmentType.LEFT 
    : AlignmentType.CENTER;

  // Header - Name
  children.push(
    new Paragraph({
      alignment: headerAlignment,
      spacing: { before: 0, after: 40, line: 240 },
      children: [
        new TextRun({
          text: resume.personalInfo.fullName || 'RESUME',
          bold: true,
          size: 32, // 16pt
          font: docFont,
          color: templateId === 'modern-corporate' ? '091E42' : '000000'
        })
      ]
    })
  );

  // Job Title
  const showJobTitle = resume.personalInfo.visibleFields?.jobTitle !== false;
  if (showJobTitle && resume.personalInfo.jobTitle) {
    children.push(
      new Paragraph({
        alignment: headerAlignment,
        spacing: { before: 0, after: 40, line: 240 },
        children: [
          new TextRun({
            text: templateId === 'tech-minimal' ? `> ${resume.personalInfo.jobTitle}` : resume.personalInfo.jobTitle,
            bold: true,
            size: 24, // 12pt
            color: templateId === 'modern-corporate' ? '1D4ED8' : '333333',
            font: docFont
          })
        ]
      })
    );
  }

  // Contact Info Line
  const contactItems = getVisibleContactItems(resume.personalInfo);
  const contactParts = contactItems.map(i => i.isCustom ? `${i.label}: ${i.value}` : i.value);

  children.push(
    new Paragraph({
      alignment: headerAlignment,
      spacing: { before: 0, after: 120, line: 240 },
      children: [
        new TextRun({
          text: contactParts.join('  •  '),
          size: 20, // 10pt
          color: '555555',
          font: docFont
        })
      ]
    })
  );

  // Helper Section Heading Generator
  const addSectionHeading = (title: string) => {
    let formattedTitle = title.toUpperCase();
    if (templateId === 'tech-minimal') {
      formattedTitle = `// ${formattedTitle}`;
    }

    const headingBorder = (templateId === 'faang-tech-ats' || templateId === 'classic-ats' || templateId === 'modern-corporate' || templateId === 'executive-clean')
      ? {
          bottom: {
            color: templateId === 'modern-corporate' ? '2563EB' : '000000',
            space: 2,
            style: BorderStyle.SINGLE,
            size: 6
          }
        }
      : undefined;

    children.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        border: headingBorder,
        spacing: { before: 140, after: 60, line: 240 },
        children: [
          new TextRun({
            text: formattedTitle,
            bold: true,
            size: 24, // 12pt
            font: docFont,
            color: headingColor
          })
        ]
      })
    );
  };

  const sectionOrder = resume.sectionOrder || ['summary', 'workExperience', 'skills', 'education', 'certifications', 'projects'];

  sectionOrder.forEach(secKey => {
    // Summary
    if (secKey === 'summary' && resume.summary) {
      addSectionHeading('Professional Summary');
      children.push(
        new Paragraph({
          spacing: { before: 20, after: 60, line: 240 },
          children: [
            new TextRun({
              text: resume.summary,
              size: 21,
              font: docFont
            })
          ]
        })
      );
    }

    // Work Experience
    if (secKey === 'workExperience' && resume.workExperience && resume.workExperience.length > 0) {
      addSectionHeading('Work Experience');
      resume.workExperience.forEach(exp => {
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 20, line: 240 },
            tabStops: [
              {
                type: TabStopType.RIGHT,
                position: 10080 // Right margin position for 0.5in margin page
              }
            ],
            children: [
              new TextRun({
                text: `${exp.company}${exp.location ? ' - ' + exp.location : ''}`,
                bold: true,
                size: 22,
                font: docFont
              }),
              new TextRun({
                text: `\t${exp.startDate} - ${exp.isCurrent ? 'Present' : exp.endDate}`,
                italics: true,
                size: 20,
                font: docFont
              })
            ]
          })
        );

        children.push(
          new Paragraph({
            spacing: { before: 0, after: 30, line: 240 },
            children: [
              new TextRun({
                text: exp.position,
                italics: true,
                size: 21,
                font: docFont
              })
            ]
          })
        );

        exp.bullets.forEach(bullet => {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { before: 10, after: 20, line: 240 },
              children: [
                new TextRun({
                  text: bullet,
                  size: 20,
                  font: docFont
                })
              ]
            })
          );
        });
      });
    }

    // Skills
    if (secKey === 'skills' && resume.skills) {
      const categories = getEffectiveSkillCategories(resume.skills);
      if (categories.length > 0) {
        addSectionHeading(templateId === 'faang-tech-ats' ? 'TECHNICAL SKILLS' : 'Skills & Technical Expertise');
        categories.forEach(cat => {
          children.push(
            new Paragraph({
              spacing: { before: 15, after: 25, line: 240 },
              children: [
                new TextRun({ text: `${cat.name}: `, bold: true, size: 20, font: docFont }),
                new TextRun({ text: cat.skills.join(', '), size: 20, font: docFont })
              ]
            })
          );
        });
      }
    }

    // Education
    if (secKey === 'education' && resume.education && resume.education.length > 0) {
      addSectionHeading('Education');
      resume.education.forEach(edu => {
        children.push(
          new Paragraph({
            spacing: { before: 50, after: 20, line: 240 },
            tabStops: [
              {
                type: TabStopType.RIGHT,
                position: 10080
              }
            ],
            children: [
              new TextRun({
                text: `${edu.institution}${edu.location ? ', ' + edu.location : ''}`,
                bold: true,
                size: 21,
                font: docFont
              }),
              new TextRun({
                text: `\t${edu.startDate} - ${edu.endDate}`,
                italics: true,
                size: 19,
                font: docFont
              })
            ]
          })
        );
        children.push(
          new Paragraph({
            spacing: { before: 0, after: 30, line: 240 },
            children: [
              new TextRun({
                text: `${edu.degree} in ${edu.fieldOfStudy}${edu.gpa ? ' (GPA: ' + edu.gpa + ')' : ''}`,
                size: 20,
                font: docFont
              })
            ]
          })
        );
      });
    }

    // Certifications
    if (secKey === 'certifications' && resume.certifications && resume.certifications.length > 0) {
      addSectionHeading('Certifications');
      resume.certifications.forEach(cert => {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { before: 10, after: 20, line: 240 },
            children: [
              new TextRun({ text: `${cert.name} - `, bold: true, size: 20, font: docFont }),
              new TextRun({ text: `${cert.issuer} (${cert.date})`, size: 20, font: docFont })
            ]
          })
        );
      });
    }

    // Key Projects
    if (secKey === 'projects' && resume.projects && resume.projects.length > 0) {
      addSectionHeading('Key Projects');
      resume.projects.forEach(proj => {
        children.push(
          new Paragraph({
            spacing: { before: 50, after: 20, line: 240 },
            children: [
              new TextRun({
                text: `${proj.title}${proj.role ? ' (' + proj.role + ')' : ''}${proj.link ? ' | ' + proj.link : ''}`,
                bold: true,
                size: 21,
                font: docFont
              })
            ]
          })
        );
        if (proj.techStack && proj.techStack.length > 0) {
          children.push(
            new Paragraph({
              spacing: { before: 0, after: 20, line: 240 },
              children: [
                new TextRun({ text: 'Tech Stack: ', italics: true, bold: true, size: 19, font: docFont }),
                new TextRun({ text: proj.techStack.join(', '), italics: true, size: 19, font: docFont })
              ]
            })
          );
        }
        proj.bullets.forEach(b => {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { before: 10, after: 20, line: 240 },
              children: [
                new TextRun({ text: b, size: 20, font: docFont })
              ]
            })
          );
        });
      });
    }
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720, // 0.5 inch
              bottom: 720,
              left: 720,
              right: 720
            }
          }
        },
        children
      }
    ]
  });

  return await Packer.toBlob(doc);
}

/**
 * Native Word (.docx) Document Generator using `docx` package
 */
export async function exportToDocx(resume: ResumeData, filename: string = 'Resume.docx'): Promise<void> {
  const blob = await generateDocxBlob(resume);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generate full-fidelity template-matched HTML for Google Docs conversion
 */
export function generateGoogleDocsHtml(resume: ResumeData): string {
  const fontFamilySetting = resume.fontFamily || 'Calibri';
  const templateId = resume.templateId || 'classic-ats';
  const fontSizeSetting = resume.fontSize || 'standard';
  const marginSetting = resume.pageMargin || 'standard';
  const spacingSetting = resume.sectionSpacing || 'workday';

  const fontCssMap: Record<string, string> = {
    'Calibri': 'Calibri, "Gill Sans", sans-serif',
    'Arial': 'Arial, Helvetica, sans-serif',
    'Times New Roman': '"Times New Roman", Times, serif',
    'Georgia': 'Georgia, serif',
    'Helvetica': 'Helvetica, Arial, sans-serif',
    'Garamond': 'Garamond, "Baskerville", serif'
  };

  const fontFamilyCss = fontCssMap[fontFamilySetting] || 'Calibri, sans-serif';

  // Font Size Specs
  let bodyPt = '10pt';
  let headerPt = '10.5pt';
  let titlePt = '22pt';
  let subTitlePt = '10pt';
  if (fontSizeSetting === 'compact') {
    bodyPt = '9pt';
    headerPt = '10pt';
    titlePt = '20pt';
    subTitlePt = '9.5pt';
  } else if (fontSizeSetting === 'spacious') {
    bodyPt = '11pt';
    headerPt = '11.5pt';
    titlePt = '24pt';
    subTitlePt = '11pt';
  }

  // Margin Specs
  let pageMarginCss = '0.75in';
  if (marginSetting === 'narrow') pageMarginCss = '0.5in';
  if (marginSetting === 'wide') pageMarginCss = '1.0in';

  // Section Spacing Specs
  let secMarginBottom = '14px';
  if (spacingSetting === 'compact') secMarginBottom = '10px';
  if (spacingSetting === 'spacious') secMarginBottom = '22px';
  if (spacingSetting === 'standard') secMarginBottom = '16px';

  const visibleContactItems = getVisibleContactItems(resume.personalInfo);
  const showJobTitle = resume.personalInfo.visibleFields?.jobTitle !== false;
  const fullName = escapeHtml(resume.personalInfo.fullName || 'RESUME');
  const jobTitle = escapeHtml(resume.personalInfo.jobTitle || '');

  // Format Header per Template
  let headerHtml = '';
  if (templateId === 'faang-tech-ats') {
    const faangContactsHtml = visibleContactItems.map((item) => {
      let displayVal = escapeHtml(item.value);
      if (item.key === 'linkedin') {
        displayVal = `<a href="${escapeHtml(item.value)}" style="color: #0f172a; text-decoration: underline;">Linkedin</a>`;
      } else if (item.key === 'github') {
        displayVal = `<a href="${escapeHtml(item.value)}" style="color: #0f172a; text-decoration: underline;">Github</a>`;
      } else if (item.key === 'website') {
        displayVal = `<a href="${escapeHtml(item.value)}" style="color: #0f172a; text-decoration: underline;">Portfolio</a>`;
      } else if (item.key === 'email') {
        displayVal = `<a href="mailto:${escapeHtml(item.value)}" style="color: #0f172a; text-decoration: none;">${escapeHtml(item.value)}</a>`;
      } else if (item.isCustom) {
        displayVal = `${escapeHtml(item.label)}: ${escapeHtml(item.value)}`;
      }
      return displayVal;
    }).join(' &nbsp;·&nbsp; ');

    headerHtml = `
      <div style="text-align: center; border-bottom: 1.5px solid #0f172a; padding-bottom: 8px; margin-bottom: ${secMarginBottom}; font-family: ${fontFamilyCss};">
        <h1 style="font-size: ${titlePt}; font-weight: bold; margin: 0; color: #0f172a; text-transform: uppercase; letter-spacing: 1px;">${fullName}</h1>
        ${showJobTitle && jobTitle ? `<p style="font-size: ${subTitlePt}; font-weight: bold; color: #1e293b; margin: 4px 0 0 0; text-transform: uppercase; letter-spacing: 0.5px;">${jobTitle}</p>` : ''}
        <p style="font-size: 9.5pt; color: #0f172a; margin: 6px 0 0 0; font-weight: 500;">
          ${faangContactsHtml}
        </p>
      </div>
    `;
  } else if (templateId === 'modern-corporate') {
    const contactStr = visibleContactItems.map(i => {
      if (i.key === 'email') return `<a href="mailto:${escapeHtml(i.value)}" style="color: #475569; text-decoration: none;">${escapeHtml(i.value)}</a>`;
      if (i.key === 'linkedin' || i.key === 'github' || i.key === 'website') {
        return `<a href="${escapeHtml(i.value)}" style="color: #2563eb; text-decoration: underline;">${escapeHtml(i.isCustom ? i.label : i.key)}</a>`;
      }
      return i.isCustom ? `${escapeHtml(i.label)}: ${escapeHtml(i.value)}` : escapeHtml(i.value);
    }).join(' &nbsp;•&nbsp; ');

    headerHtml = `
      <div style="border-bottom: 2.5px solid #2563eb; padding-bottom: 12px; margin-bottom: ${secMarginBottom}; font-family: ${fontFamilyCss};">
        <table width="100%" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="vertical-align: top;">
              <h1 style="font-size: ${titlePt}; font-weight: 800; margin: 0; color: #091e42; text-transform: uppercase; letter-spacing: -0.5px;">${fullName}</h1>
              ${showJobTitle && jobTitle ? `<p style="font-size: ${subTitlePt}; font-weight: 700; color: #1d4ed8; margin: 4px 0 0 0; text-transform: uppercase;">${jobTitle}</p>` : ''}
            </td>
          </tr>
        </table>
        <p style="font-size: 9.5pt; color: #475569; margin: 6px 0 0 0;">${contactStr}</p>
      </div>
    `;
  } else if (templateId === 'tech-minimal') {
    const contactStr = visibleContactItems.map(i => i.isCustom ? `${escapeHtml(i.label)}: ${escapeHtml(i.value)}` : escapeHtml(i.value)).join(' &nbsp;•&nbsp; ');
    headerHtml = `
      <div style="border-bottom: 1.5px solid #0f172a; padding-bottom: 12px; margin-bottom: ${secMarginBottom}; font-family: 'Courier New', Courier, monospace;">
        <table width="100%" style="width: 100%; border-collapse: collapse; margin-bottom: 4px;">
          <tr>
            <td style="font-size: 8pt; color: #64748b;">[ATS_RESUME_DOC]</td>
            <td style="font-size: 8pt; color: #64748b; text-align: right;">SYSTEM_READY</td>
          </tr>
        </table>
        <h1 style="font-size: 20pt; font-weight: bold; margin: 0; color: #0f172a;">${fullName}</h1>
        ${showJobTitle && jobTitle ? `<p style="font-size: 10.5pt; font-weight: 600; color: #334155; margin: 4px 0 0 0; text-transform: uppercase;">&gt; ${jobTitle}</p>` : ''}
        <p style="font-size: 9.5pt; color: #475569; margin: 6px 0 0 0;">${contactStr}</p>
      </div>
    `;
  } else if (templateId === 'executive-clean') {
    const contactStr = visibleContactItems.map(i => i.isCustom ? `${escapeHtml(i.label)}: ${escapeHtml(i.value)}` : escapeHtml(i.value)).join(' &nbsp;•&nbsp; ');
    headerHtml = `
      <div style="border-top: 4px solid #0f172a; border-bottom: 2px solid #0f172a; text-align: center; padding: 10px 0 12px 0; margin-bottom: ${secMarginBottom}; font-family: Georgia, serif;">
        <h1 style="font-size: ${titlePt}; font-weight: bold; margin: 0; color: #020617; text-transform: uppercase; letter-spacing: 2px;">${fullName}</h1>
        ${showJobTitle && jobTitle ? `<p style="font-size: ${subTitlePt}; font-weight: 600; color: #1e293b; margin: 4px 0 0 0; text-transform: uppercase; letter-spacing: 1px;">${jobTitle}</p>` : ''}
        <p style="font-size: 9.5pt; color: #334155; margin: 6px 0 0 0;">${contactStr}</p>
      </div>
    `;
  } else if (templateId === 'academic-standard') {
    const contactStr = visibleContactItems.map(i => i.isCustom ? `${escapeHtml(i.label)}: ${escapeHtml(i.value)}` : escapeHtml(i.value)).join(' &nbsp;•&nbsp; ');
    headerHtml = `
      <div style="text-align: center; border-bottom: 3px double #0f172a; padding-bottom: 12px; margin-bottom: ${secMarginBottom}; font-family: 'Garamond', Georgia, serif;">
        <h1 style="font-size: ${titlePt}; font-weight: bold; margin: 0; color: #0f172a; text-transform: uppercase;">${fullName}</h1>
        ${showJobTitle && jobTitle ? `<p style="font-size: ${subTitlePt}; font-weight: bold; color: #1e293b; margin: 4px 0 0 0; text-transform: uppercase;">${jobTitle}</p>` : ''}
        <p style="font-size: 9.5pt; color: #334155; margin: 6px 0 0 0;">${contactStr}</p>
      </div>
    `;
  } else {
    const contactStr = visibleContactItems.map(i => i.isCustom ? `${escapeHtml(i.label)}: ${escapeHtml(i.value)}` : escapeHtml(i.value)).join(' &nbsp;•&nbsp; ');
    headerHtml = `
      <div style="text-align: center; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 12px; margin-bottom: ${secMarginBottom}; font-family: ${fontFamilyCss};">
        <h1 style="font-size: ${titlePt}; font-weight: bold; margin: 0; color: #0f172a; text-transform: uppercase;">${fullName}</h1>
        ${showJobTitle && jobTitle ? `<p style="font-size: ${subTitlePt}; font-weight: 600; color: #334155; margin: 4px 0 0 0; text-transform: uppercase;">${jobTitle}</p>` : ''}
        <p style="font-size: 9.5pt; color: #475569; margin: 6px 0 0 0;">${contactStr}</p>
      </div>
    `;
  }

  // Section Header Generator per Template
  const getSectionHeaderHtml = (title: string) => {
    let text = title.toUpperCase();
    if (templateId === 'modern-corporate') {
      return `
        <table width="100%" style="width: 100%; border-collapse: collapse; background-color: #eff6ff; border-left: 4px solid #2563eb; margin-top: 14px; margin-bottom: 6px;">
          <tr>
            <td style="padding: 4px 8px; font-size: ${headerPt}; font-weight: 800; color: #091e42; font-family: ${fontFamilyCss}; text-transform: uppercase;">${escapeHtml(text)}</td>
          </tr>
        </table>
      `;
    } else if (templateId === 'tech-minimal') {
      return `
        <table width="100%" style="width: 100%; border-collapse: collapse; border-bottom: 1.5px solid #0f172a; margin-top: 14px; margin-bottom: 6px;">
          <tr>
            <td style="font-size: ${headerPt}; font-weight: bold; color: #0f172a; font-family: 'Courier New', Courier, monospace; text-transform: uppercase;">// ${escapeHtml(text)}</td>
            <td style="font-size: 8.5pt; font-weight: normal; color: #94a3b8; font-family: 'Courier New', Courier, monospace; text-align: right;">[ATS_PARSED]</td>
          </tr>
        </table>
      `;
    } else if (templateId === 'executive-clean') {
      return `<h2 style="font-size: ${headerPt}; font-weight: bold; color: #020617; border-bottom: 2px solid #0f172a; padding-bottom: 2px; margin-top: 14px; margin-bottom: 6px; font-family: Georgia, serif; text-transform: uppercase; letter-spacing: 1px;">${escapeHtml(text)}</h2>`;
    } else if (templateId === 'academic-standard') {
      return `<h2 style="font-size: ${headerPt}; font-weight: bold; color: #0f172a; border-bottom: 3px double #0f172a; padding-bottom: 2px; margin-top: 14px; margin-bottom: 6px; font-family: 'Garamond', Georgia, serif; text-transform: uppercase;">${escapeHtml(text)}</h2>`;
    } else if (templateId === 'faang-tech-ats') {
      return `<h2 style="font-size: ${headerPt}; font-weight: bold; color: #0f172a; border-bottom: 1.5px solid #0f172a; padding-bottom: 2px; margin-top: 14px; margin-bottom: 6px; font-family: Arial, sans-serif; text-transform: uppercase; letter-spacing: 0.5px;">${escapeHtml(text)}</h2>`;
    } else {
      return `<h2 style="font-size: ${headerPt}; font-weight: bold; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 2px; margin-top: 14px; margin-bottom: 6px; text-transform: uppercase;">${escapeHtml(text)}</h2>`;
    }
  };

  let bodyHtml = headerHtml;
  const sectionOrder = resume.sectionOrder || ['summary', 'workExperience', 'skills', 'education', 'certifications', 'projects'];

  sectionOrder.forEach(secKey => {
    if (secKey === 'summary' && resume.summary) {
      const secTitle = templateId === 'faang-tech-ats' ? 'OBJECTIVE' : 'Professional Summary';
      bodyHtml += `
        <div style="margin-bottom: ${secMarginBottom};">
          ${getSectionHeaderHtml(secTitle)}
          <p style="font-size: ${bodyPt}; line-height: 1.45; color: #0f172a; margin: 4px 0 0 0; text-align: justify;">${escapeHtml(resume.summary)}</p>
        </div>
      `;
    }

    if (secKey === 'workExperience' && resume.workExperience && resume.workExperience.length > 0) {
      const secTitle = templateId === 'faang-tech-ats' ? 'EXPERIENCE' : 'Work Experience';
      bodyHtml += `
        <div style="margin-bottom: ${secMarginBottom};">
          ${getSectionHeaderHtml(secTitle)}
      `;
      resume.workExperience.forEach(exp => {
        bodyHtml += `
          <div style="margin-bottom: 8px;">
            <table width="100%" style="width: 100%; border-collapse: collapse; margin-top: 4px; margin-bottom: 2px;">
              <tr>
                <td width="70%" style="font-size: ${bodyPt}; font-weight: bold; color: #0f172a; text-align: left; vertical-align: top;">
                  ${escapeHtml(exp.company)} <span style="font-weight: normal; color: #334155;">| ${escapeHtml(exp.position)}</span>
                </td>
                <td width="30%" style="font-size: ${bodyPt}; font-weight: 600; color: #0f172a; text-align: right; vertical-align: top; white-space: nowrap;">
                  ${exp.location ? escapeHtml(exp.location) + ' | ' : ''}${escapeHtml(exp.startDate)} – ${exp.isCurrent ? 'Present' : escapeHtml(exp.endDate)}
                </td>
              </tr>
            </table>
            <ul style="margin: 2px 0 6px 0; padding-left: 18px; font-size: ${bodyPt}; color: #0f172a; line-height: 1.35;">
              ${exp.bullets.map(b => `<li style="margin-bottom: 2px;">${escapeHtml(b)}</li>`).join('')}
            </ul>
          </div>
        `;
      });
      bodyHtml += `</div>`;
    }

    if (secKey === 'skills' && resume.skills) {
      const categories = getEffectiveSkillCategories(resume.skills);
      if (categories.length > 0) {
        const secTitle = templateId === 'faang-tech-ats' ? 'TECHNICAL SKILLS' : 'Skills & Technical Expertise';
        bodyHtml += `
          <div style="margin-bottom: ${secMarginBottom};">
            ${getSectionHeaderHtml(secTitle)}
            <div style="font-size: ${bodyPt}; color: #0f172a; line-height: 1.4; margin-top: 4px;">
              ${categories.map(cat => `<p style="margin: 2px 0;"><strong>${escapeHtml(cat.name)} : </strong>${escapeHtml(cat.skills.join(', '))}</p>`).join('')}
            </div>
          </div>
        `;
      }
    }

    if (secKey === 'education' && resume.education && resume.education.length > 0) {
      const secTitle = templateId === 'faang-tech-ats' ? 'EDUCATION' : 'Education';
      bodyHtml += `
        <div style="margin-bottom: ${secMarginBottom};">
          ${getSectionHeaderHtml(secTitle)}
      `;
      resume.education.forEach(edu => {
        bodyHtml += `
          <div style="margin-bottom: 6px;">
            <table width="100%" style="width: 100%; border-collapse: collapse; margin-top: 4px; margin-bottom: 2px;">
              <tr>
                <td width="70%" style="font-size: ${bodyPt}; font-weight: bold; color: #0f172a; text-align: left; vertical-align: top;">
                  ${escapeHtml(edu.institution)}
                </td>
                <td width="30%" style="font-size: ${bodyPt}; font-weight: bold; color: #0f172a; text-align: right; vertical-align: top; white-space: nowrap;">
                  ${escapeHtml(edu.startDate)} – ${escapeHtml(edu.endDate)}
                </td>
              </tr>
              <tr>
                <td width="70%" style="font-size: ${bodyPt}; color: #0f172a; text-align: left; vertical-align: top;">
                  ${escapeHtml(edu.degree)} in ${escapeHtml(edu.fieldOfStudy)}
                </td>
                <td width="30%" style="font-size: ${bodyPt}; font-weight: bold; color: #0f172a; text-align: right; vertical-align: top; white-space: nowrap;">
                  ${edu.gpa ? (edu.gpa.includes('CGPA') || edu.gpa.includes('GPA') ? escapeHtml(edu.gpa) : 'CGPA : ' + escapeHtml(edu.gpa)) : ''}
                </td>
              </tr>
            </table>
          </div>
        `;
      });
      bodyHtml += `</div>`;
    }

    if (secKey === 'certifications' && resume.certifications && resume.certifications.length > 0) {
      const secTitle = templateId === 'faang-tech-ats' ? 'CERTIFICATIONS' : 'Certifications & Credentials';
      bodyHtml += `
        <div style="margin-bottom: ${secMarginBottom};">
          ${getSectionHeaderHtml(secTitle)}
      `;
      if (templateId === 'faang-tech-ats') {
        bodyHtml += `
          <p style="font-size: ${bodyPt}; color: #0f172a; line-height: 1.4; margin: 4px 0;">
            ${resume.certifications.map(cert => `${escapeHtml(cert.name)}${cert.issuer ? ' - ' + escapeHtml(cert.issuer) : ''}`).join(' &nbsp;·&nbsp; ')}
          </p>
        `;
      } else {
        bodyHtml += `
          <ul style="margin: 2px 0 6px 0; padding-left: 18px; font-size: ${bodyPt}; color: #0f172a; line-height: 1.35;">
            ${resume.certifications.map(c => `<li style="margin-bottom: 2px;"><strong>${escapeHtml(c.name)}</strong>${c.issuer ? ' – ' + escapeHtml(c.issuer) : ''}${c.date ? ' (' + escapeHtml(c.date) + ')' : ''}</li>`).join('')}
          </ul>
        `;
      }
      bodyHtml += `</div>`;
    }

    if (secKey === 'projects' && resume.projects && resume.projects.length > 0) {
      const secTitle = templateId === 'faang-tech-ats' ? 'PROJECTS' : 'Key Projects';
      bodyHtml += `
        <div style="margin-bottom: ${secMarginBottom};">
          ${getSectionHeaderHtml(secTitle)}
      `;
      resume.projects.forEach(p => {
        bodyHtml += `
          <div style="margin-bottom: 6px;">
            <table width="100%" style="width: 100%; border-collapse: collapse; margin-top: 4px; margin-bottom: 2px;">
              <tr>
                <td width="70%" style="font-size: ${bodyPt}; font-weight: bold; color: #0f172a; text-align: left; vertical-align: top;">
                  ${escapeHtml(p.title)}${p.link ? ` (<a href="${escapeHtml(p.link)}" style="color: #2563eb; text-decoration: underline;">Link</a>)` : ''}${p.techStack?.length ? ` | <span style="font-weight: normal; color: #475569;">${escapeHtml(p.techStack.join(', '))}</span>` : ''}
                </td>
                <td width="30%" style="font-size: 9pt; font-weight: 600; color: #475569; text-align: right; vertical-align: top; white-space: nowrap;">
                  ${p.role ? escapeHtml(p.role) : ''}
                </td>
              </tr>
            </table>
            <ul style="margin: 2px 0 6px 0; padding-left: 18px; font-size: ${bodyPt}; color: #0f172a; line-height: 1.35;">
              ${p.bullets.map(b => `<li style="margin-bottom: 2px;">${escapeHtml(b)}</li>`).join('')}
            </ul>
          </div>
        `;
      });
      bodyHtml += `</div>`;
    }
  });

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${fullName}</title>
<style>
  @page { margin: ${pageMarginCss}; }
  body {
    font-family: ${fontFamilyCss};
    color: #0f172a;
    line-height: 1.4;
    margin: 0;
    padding: 0;
    background-color: #ffffff;
  }
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

/**
 * Export resume directly to Google Docs via Google Drive API native conversion upload
 */
export async function exportToGoogleDocs(resume: ResumeData, accessToken: string): Promise<string> {
  const title = `${(resume.personalInfo.fullName || 'Resume').trim().replace(/\s+/g, '_')}_Resume`;
  const htmlContent = generateGoogleDocsHtml(resume);

  const metadata = {
    name: title,
    mimeType: 'application/vnd.google-apps.document'
  };

  const boundary = 'gdocs_html_upload_boundary_999';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const body =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: text/html; charset=UTF-8\r\n\r\n' +
    htmlContent +
    closeDelimiter;

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`
    },
    body: body
  });

  if (!res.ok) {
    const errorText = await res.text();
    console.error('Google Drive Upload Error:', errorText);
    throw new Error(`Google Drive API failed (${res.status}): ${res.statusText}`);
  }

  const fileData = await res.json();
  const fileId = fileData.id;

  // Make document publicly readable via Drive API permissions endpoint
  try {
    await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone'
      })
    });
  } catch (permErr) {
    console.warn('Failed to make Google Doc public:', permErr);
  }

  const docUrl = `https://docs.google.com/document/d/${fileId}/edit?usp=sharing`;
  return docUrl;
}

export function createTempResumeElement(resume: ResumeData): HTMLElement {
  const container = document.createElement('div');
  container.id = 'temp-pdf-export-container';
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0px';
  container.style.width = '800px';
  container.style.zIndex = '9999';
  container.style.opacity = '1';
  container.style.pointerEvents = 'none';
  container.style.backgroundColor = '#ffffff';
  container.style.color = '#0f172a';
  container.style.padding = '40px';
  container.style.boxSizing = 'border-box';

  const fontCssMap: Record<string, string> = {
    'Calibri': 'Calibri, "Gill Sans", sans-serif',
    'Arial': 'Arial, Helvetica, sans-serif',
    'Times New Roman': '"Times New Roman", Times, serif',
    'Georgia': 'Georgia, serif',
    'Helvetica': 'Helvetica, Arial, sans-serif',
    'Garamond': 'Garamond, "Baskerville", serif'
  };

  const fontFamily = resume.fontFamily || 'Calibri';
  container.style.fontFamily = fontCssMap[fontFamily] || 'Arial, sans-serif';

  const templateId = resume.templateId || 'classic-ats';

  const visibleContactItems = getVisibleContactItems(resume.personalInfo);
  const showJobTitle = resume.personalInfo.visibleFields?.jobTitle !== false;
  const contactStr = visibleContactItems.map(i => i.isCustom ? `${i.label}: ${i.value}` : i.value).join('  •  ');

  // Dynamic Header HTML based on templateId
  let headerHtml = '';
  if (templateId === 'faang-tech-ats') {
    const faangContacts = visibleContactItems.map((item) => {
      if (item.key === 'linkedin') return 'Linkedin';
      if (item.key === 'github') return 'Github';
      if (item.key === 'website') return 'Portfolio';
      return item.isCustom ? `${item.label}: ${item.value}` : item.value;
    }).join('  ·  ');

    headerHtml = `
      <div style="text-align: center; border-bottom: 1px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px;">
        <h1 style="font-size: 26px; font-weight: bold; margin: 0; color: #0f172a; text-transform: uppercase; letter-spacing: 1px;">${escapeHtml(resume.personalInfo.fullName || 'RESUME')}</h1>
        ${showJobTitle && resume.personalInfo.jobTitle ? `<p style="font-size: 12px; font-weight: bold; color: #1e293b; margin: 4px 0 0 0; text-transform: uppercase;">${escapeHtml(resume.personalInfo.jobTitle)}</p>` : ''}
        <p style="font-size: 11px; color: #0f172a; margin: 8px 0 0 0; font-weight: 500;">
          ${escapeHtml(faangContacts)}
        </p>
      </div>
    `;
  } else if (templateId === 'modern-corporate') {
    headerHtml = `
      <div style="border-bottom: 2px solid #2563eb; padding-bottom: 16px; margin-bottom: 20px;">
        <h1 style="font-size: 26px; font-weight: 800; margin: 0; color: #091e42; text-transform: uppercase;">${escapeHtml(resume.personalInfo.fullName || 'RESUME')}</h1>
        ${showJobTitle && resume.personalInfo.jobTitle ? `<p style="font-size: 14px; font-weight: 700; color: #1d4ed8; margin: 4px 0 0 0; text-transform: uppercase;">${escapeHtml(resume.personalInfo.jobTitle)}</p>` : ''}
        <p style="font-size: 12px; color: #475569; margin: 8px 0 0 0;">${escapeHtml(contactStr)}</p>
      </div>
    `;
  } else if (templateId === 'tech-minimal') {
    headerHtml = `
      <div style="border-bottom: 1px solid #0f172a; padding-bottom: 16px; margin-bottom: 20px; font-family: monospace;">
        <h1 style="font-size: 24px; font-weight: bold; margin: 0; color: #0f172a;">${escapeHtml(resume.personalInfo.fullName || 'RESUME')}</h1>
        ${showJobTitle && resume.personalInfo.jobTitle ? `<p style="font-size: 13px; font-weight: 600; color: #334155; margin: 4px 0 0 0; text-transform: uppercase;">&gt; ${escapeHtml(resume.personalInfo.jobTitle)}</p>` : ''}
        <p style="font-size: 11px; color: #475569; margin: 8px 0 0 0;">${escapeHtml(contactStr)}</p>
      </div>
    `;
  } else if (templateId === 'executive-clean') {
    headerHtml = `
      <div style="border-top: 4px solid #0f172a; border-bottom: 2px solid #0f172a; text-align: center; padding: 12px 0 16px 0; margin-bottom: 20px; font-family: Georgia, serif;">
        <h1 style="font-size: 28px; font-weight: bold; margin: 0; color: #020617; text-transform: uppercase; letter-spacing: 2px;">${escapeHtml(resume.personalInfo.fullName || 'RESUME')}</h1>
        ${showJobTitle && resume.personalInfo.jobTitle ? `<p style="font-size: 14px; font-weight: 600; color: #1e293b; margin: 6px 0 0 0; text-transform: uppercase; letter-spacing: 1px;">${escapeHtml(resume.personalInfo.jobTitle)}</p>` : ''}
        <p style="font-size: 12px; color: #334155; margin: 8px 0 0 0;">${escapeHtml(contactStr)}</p>
      </div>
    `;
  } else if (templateId === 'academic-standard') {
    headerHtml = `
      <div style="text-align: center; border-bottom: 4px double #0f172a; padding-bottom: 16px; margin-bottom: 20px; font-family: Garamond, serif;">
        <h1 style="font-size: 26px; font-weight: bold; margin: 0; color: #0f172a; text-transform: uppercase;">${escapeHtml(resume.personalInfo.fullName || 'RESUME')}</h1>
        ${showJobTitle && resume.personalInfo.jobTitle ? `<p style="font-size: 13px; font-weight: bold; color: #1e293b; margin: 6px 0 0 0; text-transform: uppercase; letter-spacing: 1px;">${escapeHtml(resume.personalInfo.jobTitle)}</p>` : ''}
        <p style="font-size: 12px; color: #334155; margin: 8px 0 0 0;">${escapeHtml(contactStr)}</p>
      </div>
    `;
  } else {
    headerHtml = `
      <div style="text-align: center; border-bottom: 2px solid #cbd5e1; padding-bottom: 16px; margin-bottom: 20px;">
        <h1 style="font-size: 26px; font-weight: bold; margin: 0; color: #0f172a; text-transform: uppercase;">${escapeHtml(resume.personalInfo.fullName || 'RESUME')}</h1>
        ${showJobTitle && resume.personalInfo.jobTitle ? `<p style="font-size: 14px; font-weight: 600; color: #334155; margin: 6px 0 0 0; text-transform: uppercase;">${escapeHtml(resume.personalInfo.jobTitle)}</p>` : ''}
        <p style="font-size: 12px; color: #475569; margin: 8px 0 0 0;">${escapeHtml(contactStr)}</p>
      </div>
    `;
  }

  const getSectionHeaderHtml = (title: string) => {
    if (templateId === 'modern-corporate') {
      return `<h2 style="font-size: 14px; font-weight: 800; color: #0f172a; border-left: 4px solid #2563eb; padding: 2px 0 2px 8px; background-color: #eff6ff; margin-bottom: 10px; text-transform: uppercase;">${escapeHtml(title)}</h2>`;
    } else if (templateId === 'tech-minimal') {
      return `<h2 style="font-size: 13px; font-weight: bold; color: #0f172a; border-bottom: 1px solid #0f172a; padding-bottom: 4px; margin-bottom: 8px; font-family: monospace; text-transform: uppercase;">// ${escapeHtml(title)}</h2>`;
    } else if (templateId === 'executive-clean') {
      return `<h2 style="font-size: 14px; font-weight: bold; color: #020617; border-bottom: 2px solid #0f172a; padding-bottom: 4px; margin-bottom: 10px; font-family: Georgia, serif; text-transform: uppercase; letter-spacing: 1px;">${escapeHtml(title)}</h2>`;
    } else if (templateId === 'academic-standard') {
      return `<h2 style="font-size: 14px; font-weight: bold; color: #0f172a; border-bottom: 2px double #0f172a; padding-bottom: 4px; margin-bottom: 8px; font-family: Garamond, serif; text-transform: uppercase;">${escapeHtml(title)}</h2>`;
    } else if (templateId === 'faang-tech-ats') {
      return `<h2 style="font-size: 13px; font-weight: bold; color: #0f172a; border-bottom: 1px solid #0f172a; padding-bottom: 2px; margin-bottom: 8px; font-family: sans-serif; text-transform: uppercase;">${escapeHtml(title)}</h2>`;
    } else {
      return `<h2 style="font-size: 14px; font-weight: bold; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px; text-transform: uppercase;">${escapeHtml(title)}</h2>`;
    }
  };

  let html = headerHtml;
  const sectionOrder = resume.sectionOrder || ['summary', 'workExperience', 'skills', 'education', 'certifications', 'projects'];

  sectionOrder.forEach(secKey => {
    if (secKey === 'summary' && resume.summary) {
      html += `
        <div style="margin-bottom: 16px;">
          ${getSectionHeaderHtml(templateId === 'faang-tech-ats' ? 'OBJECTIVE' : 'Professional Summary')}
          <p style="font-size: 11.5px; line-height: 1.45; color: #0f172a; margin: 0; text-align: justify;">${escapeHtml(resume.summary)}</p>
        </div>
      `;
    }

    if (secKey === 'workExperience' && resume.workExperience && resume.workExperience.length > 0) {
      html += `
        <div style="margin-bottom: 16px;">
          ${getSectionHeaderHtml(templateId === 'faang-tech-ats' ? 'EXPERIENCE' : 'Work Experience')}
      `;
      resume.workExperience.forEach(exp => {
        if (templateId === 'faang-tech-ats') {
          html += `
            <div style="margin-bottom: 10px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; font-size: 12px; color: #0f172a;">
                <div>
                  <strong style="font-weight: bold; color: #0f172a;">${escapeHtml(exp.company)}</strong>
                  <span style="font-weight: normal; color: #1e293b;"> | ${escapeHtml(exp.position)}</span>
                </div>
                <div style="font-weight: 600; font-size: 11px; color: #0f172a;">
                  ${exp.location ? escapeHtml(exp.location) + ' | ' : ''}${escapeHtml(exp.startDate)} – ${exp.isCurrent ? 'Present' : escapeHtml(exp.endDate)}
                </div>
              </div>
              <ul style="margin: 3px 0 0 0; padding-left: 18px; font-size: 11.5px; color: #0f172a; line-height: 1.35;">
                ${exp.bullets.map(b => `<li style="margin-bottom: 2px;">${escapeHtml(b)}</li>`).join('')}
              </ul>
            </div>
          `;
        } else {
          html += `
            <div style="margin-bottom: 14px;">
              <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 13px; color: #0f172a;">
                <span>${escapeHtml(exp.company)}${exp.location ? ' - ' + escapeHtml(exp.location) : ''}</span>
                <span style="font-style: italic; font-size: 12px; color: #64748b;">${escapeHtml(exp.startDate)} - ${exp.isCurrent ? 'Present' : escapeHtml(exp.endDate)}</span>
              </div>
              <div style="font-style: italic; font-size: 12px; color: #334155; margin-bottom: 6px;">${escapeHtml(exp.position)}</div>
              <ul style="margin: 0; padding-left: 18px; font-size: 12px; color: #334155; line-height: 1.4;">
                ${exp.bullets.map(b => `<li style="margin-bottom: 3px;">${escapeHtml(b)}</li>`).join('')}
              </ul>
            </div>
          `;
        }
      });
      html += `</div>`;
    }

    if (secKey === 'skills' && resume.skills) {
      const categories = getEffectiveSkillCategories(resume.skills);
      if (categories.length > 0) {
        html += `
          <div style="margin-bottom: 16px;">
            ${getSectionHeaderHtml(templateId === 'faang-tech-ats' ? 'TECHNICAL SKILLS' : 'Skills & Technical Expertise')}
            <div style="font-size: 11.5px; color: #0f172a; line-height: 1.45;">
              ${categories.map(cat => `<div><strong style="font-weight: bold;">${escapeHtml(cat.name)}${templateId === 'faang-tech-ats' ? ' : ' : ': '}</strong>${escapeHtml(cat.skills.join(', '))}</div>`).join('')}
            </div>
          </div>
        `;
      }
    }

    if (secKey === 'education' && resume.education && resume.education.length > 0) {
      html += `
        <div style="margin-bottom: 16px;">
          ${getSectionHeaderHtml(templateId === 'faang-tech-ats' ? 'EDUCATION' : 'Education')}
      `;
      resume.education.forEach(edu => {
        if (templateId === 'faang-tech-ats') {
          html += `
            <div style="margin-bottom: 8px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; font-size: 12px; font-weight: bold; color: #0f172a;">
                <span>${escapeHtml(edu.institution)}</span>
                <span>${escapeHtml(edu.startDate)} – ${escapeHtml(edu.endDate)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: baseline; font-size: 11.5px; color: #0f172a;">
                <span>${escapeHtml(edu.degree)} in ${escapeHtml(edu.fieldOfStudy)}</span>
                ${edu.gpa ? `<strong style="font-weight: bold;">${escapeHtml(edu.gpa.includes('CGPA') || edu.gpa.includes('GPA') ? edu.gpa : 'CGPA : ' + edu.gpa)}</strong>` : ''}
              </div>
            </div>
          `;
        } else {
          html += `
            <div style="margin-bottom: 10px;">
              <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 13px; color: #0f172a;">
                <span>${escapeHtml(edu.institution)}${edu.location ? ', ' + escapeHtml(edu.location) : ''}</span>
                <span style="font-style: italic; font-size: 12px; color: #64748b;">${escapeHtml(edu.startDate)} - ${escapeHtml(edu.endDate)}</span>
              </div>
              <div style="font-size: 12px; color: #334155;">${escapeHtml(edu.degree)} in ${escapeHtml(edu.fieldOfStudy)}${edu.gpa ? ' (GPA: ' + escapeHtml(edu.gpa) + ')' : ''}</div>
            </div>
          `;
        }
      });
      html += `</div>`;
    }

    if (secKey === 'certifications' && resume.certifications && resume.certifications.length > 0) {
      html += `
        <div style="margin-bottom: 16px;">
          ${getSectionHeaderHtml(templateId === 'faang-tech-ats' ? 'CERTIFICATIONS' : 'Certifications & Credentials')}
      `;
      if (templateId === 'faang-tech-ats') {
        html += `
          <p style="margin: 0; font-size: 11.5px; color: #0f172a; line-height: 1.45;">
            ${escapeHtml(resume.certifications.map(c => `${c.name}${c.issuer ? ' - ' + c.issuer : ''}`).join('  ·  '))}
          </p>
        `;
      } else {
        html += `
          <ul style="margin: 0; padding-left: 18px; font-size: 12px; color: #334155; line-height: 1.4;">
            ${resume.certifications.map(c => `<li style="margin-bottom: 3px;"><strong>${escapeHtml(c.name)}</strong> - ${escapeHtml(c.issuer)} (${escapeHtml(c.date)})</li>`).join('')}
          </ul>
        `;
      }
      html += `</div>`;
    }

    if (secKey === 'projects' && resume.projects && resume.projects.length > 0) {
      html += `
        <div style="margin-bottom: 16px;">
          ${getSectionHeaderHtml(templateId === 'faang-tech-ats' ? 'PROJECTS' : 'Key Projects')}
      `;
      resume.projects.forEach(p => {
        if (templateId === 'faang-tech-ats') {
          html += `
            <div style="margin-bottom: 10px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; font-size: 12px; color: #0f172a;">
                <div>
                  <strong style="font-weight: bold;">${escapeHtml(p.title)}</strong>
                  ${p.techStack?.length ? `<span style="font-weight: normal; color: #1e293b;"> | ${escapeHtml(p.techStack.join(', '))}</span>` : ''}
                </div>
                ${p.role ? `<div style="font-weight: 600; font-size: 11px; color: #475569;">${escapeHtml(p.role)}</div>` : ''}
              </div>
              <ul style="margin: 3px 0 0 0; padding-left: 18px; font-size: 11.5px; color: #0f172a; line-height: 1.35;">
                ${p.bullets.map(b => `<li style="margin-bottom: 2px;">${escapeHtml(b)}</li>`).join('')}
              </ul>
            </div>
          `;
        } else {
          html += `
            <div style="margin-bottom: 10px;">
              <div style="font-weight: bold; font-size: 13px; color: #0f172a;">${escapeHtml(p.title)}${p.role ? ' (' + escapeHtml(p.role) + ')' : ''}${p.link ? ' | ' + escapeHtml(p.link) : ''}</div>
              ${p.techStack?.length ? `<div style="font-size: 11px; font-style: italic; color: #64748b;">Tech: ${escapeHtml(p.techStack.join(', '))}</div>` : ''}
              <ul style="margin: 4px 0 0 0; padding-left: 18px; font-size: 12px; color: #334155; line-height: 1.4;">
                ${p.bullets.map(b => `<li style="margin-bottom: 3px;">${escapeHtml(b)}</li>`).join('')}
              </ul>
            </div>
          `;
        }
      });
      html += `</div>`;
    }
  });

  container.innerHTML = html;
  return container;
}

function escapeHtml(str: string): string {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function exportDirectJsPdf(resume: ResumeData, filename: string): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 15;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - (margin * 2);
  let y = 20;

  const checkNewPage = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const addHeading = (title: string) => {
    checkNewPage(12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(title.toUpperCase(), margin, y);
    y += 2;
    doc.setLineWidth(0.3);
    doc.setDrawColor(15, 23, 42);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text((resume.personalInfo.fullName || 'RESUME').toUpperCase(), pageWidth / 2, y, { align: 'center' });
  y += 7;

  if (resume.personalInfo.jobTitle) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(51, 65, 85);
    doc.text(resume.personalInfo.jobTitle.toUpperCase(), pageWidth / 2, y, { align: 'center' });
    y += 6;
  }

  const contactItems = getVisibleContactItems(resume.personalInfo);
  const contactParts = contactItems.map(i => i.isCustom ? `${i.label}: ${i.value}` : i.value);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(contactParts.join('  |  '), pageWidth / 2, y, { align: 'center' });
  y += 6;

  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  const sectionOrder = resume.sectionOrder || ['summary', 'workExperience', 'skills', 'education', 'certifications', 'projects'];

  sectionOrder.forEach(secKey => {
    if (secKey === 'summary' && resume.summary) {
      addHeading('Professional Summary');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      const lines = doc.splitTextToSize(resume.summary, contentWidth);
      checkNewPage(lines.length * 4.5);
      doc.text(lines, margin, y);
      y += lines.length * 4.5 + 4;
    }

    if (secKey === 'workExperience' && resume.workExperience && resume.workExperience.length > 0) {
      addHeading('Work Experience');
      resume.workExperience.forEach(exp => {
        checkNewPage(14);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text(`${exp.company}${exp.location ? ' - ' + exp.location : ''}`, margin, y);

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`${exp.startDate} - ${exp.isCurrent ? 'Present' : exp.endDate}`, pageWidth - margin, y, { align: 'right' });
        y += 4.5;

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9.5);
        doc.setTextColor(51, 65, 85);
        doc.text(exp.position, margin, y);
        y += 5;

        exp.bullets.forEach(b => {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9);
          doc.setTextColor(51, 65, 85);
          const bLines = doc.splitTextToSize(`•  ${b}`, contentWidth - 4);
          checkNewPage(bLines.length * 4);
          doc.text(bLines, margin + 2, y);
          y += bLines.length * 4 + 1;
        });
        y += 3;
      });
    }

    if (secKey === 'skills' && resume.skills) {
      const categories = getEffectiveSkillCategories(resume.skills);
      if (categories.length > 0) {
        addHeading(resume.templateId === 'faang-tech-ats' ? 'Technical Skills' : 'Skills & Technical Expertise');
        categories.forEach(cat => {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(15, 23, 42);
          const sText = `${cat.name}: ${cat.skills.join(', ')}`;
          const sLines = doc.splitTextToSize(sText, contentWidth);
          checkNewPage(sLines.length * 4);
          doc.text(sLines, margin, y);
          y += sLines.length * 4 + 2;
        });
        y += 2;
      }
    }

    if (secKey === 'education' && resume.education && resume.education.length > 0) {
      addHeading('Education');
      resume.education.forEach(edu => {
        checkNewPage(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text(`${edu.institution}${edu.location ? ', ' + edu.location : ''}`, margin, y);

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`${edu.startDate} - ${edu.endDate}`, pageWidth - margin, y, { align: 'right' });
        y += 4.5;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(51, 65, 85);
        doc.text(`${edu.degree} in ${edu.fieldOfStudy}${edu.gpa ? ' (GPA: ' + edu.gpa + ')' : ''}`, margin, y);
        y += 6;
      });
    }

    if (secKey === 'certifications' && resume.certifications && resume.certifications.length > 0) {
      addHeading('Certifications');
      resume.certifications.forEach(c => {
        checkNewPage(5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(51, 65, 85);
        doc.text(`•  ${c.name} - ${c.issuer} (${c.date})`, margin, y);
        y += 4.5;
      });
      y += 2;
    }

    if (secKey === 'projects' && resume.projects && resume.projects.length > 0) {
      addHeading('Key Projects');
      resume.projects.forEach(p => {
        checkNewPage(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text(`${p.title}${p.role ? ' (' + p.role + ')' : ''}${p.link ? ' | ' + p.link : ''}`, margin, y);
        y += 4.5;

        if (p.techStack?.length) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text(`Tech Stack: ${p.techStack.join(', ')}`, margin, y);
          y += 4;
        }

        p.bullets.forEach(b => {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9);
          doc.setTextColor(51, 65, 85);
          const bLines = doc.splitTextToSize(`•  ${b}`, contentWidth - 4);
          checkNewPage(bLines.length * 4);
          doc.text(bLines, margin + 2, y);
          y += bLines.length * 4 + 1;
        });
        y += 2;
      });
    }
  });

  doc.save(filename);
}

/**
 * ASCII Plain Text Export for raw ATS submission portals
 */
export function exportToPlainText(resume: ResumeData, filename: string = 'Resume.txt'): void {
  let text = '';

  text += `${resume.personalInfo.fullName.toUpperCase()}\n`;
  const showJobTitle = resume.personalInfo.visibleFields?.jobTitle !== false;
  if (showJobTitle && resume.personalInfo.jobTitle) {
    text += `${resume.personalInfo.jobTitle}\n`;
  }

  const contactItems = getVisibleContactItems(resume.personalInfo);
  const contactParts = contactItems.map(i => i.isCustom ? `${i.label}: ${i.value}` : i.value);
  text += `${contactParts.join(' | ')}\n\n`;

  const sectionOrder = resume.sectionOrder || ['summary', 'workExperience', 'skills', 'education', 'certifications', 'projects'];

  sectionOrder.forEach(secKey => {
    if (secKey === 'summary' && resume.summary) {
      text += `=========================================\n`;
      text += `PROFESSIONAL SUMMARY\n`;
      text += `=========================================\n`;
      text += `${resume.summary}\n\n`;
    }

    if (secKey === 'workExperience' && resume.workExperience && resume.workExperience.length > 0) {
      text += `=========================================\n`;
      text += `WORK EXPERIENCE\n`;
      text += `=========================================\n`;
      resume.workExperience.forEach(exp => {
        text += `${exp.company} | ${exp.position}\n`;
        text += `${exp.location ? exp.location + ' | ' : ''}${exp.startDate} - ${exp.isCurrent ? 'Present' : exp.endDate}\n`;
        exp.bullets.forEach(b => {
          text += `* ${b}\n`;
        });
        text += `\n`;
      });
    }

    if (secKey === 'skills' && resume.skills) {
      const categories = getEffectiveSkillCategories(resume.skills);
      if (categories.length > 0) {
        text += `=========================================\n`;
        text += `SKILLS & TECHNICAL EXPERTISE\n`;
        text += `=========================================\n`;
        categories.forEach(cat => {
          text += `${cat.name}: ${cat.skills.join(', ')}\n`;
        });
        text += `\n`;
      }
    }

    if (secKey === 'education' && resume.education && resume.education.length > 0) {
      text += `=========================================\n`;
      text += `EDUCATION\n`;
      text += `=========================================\n`;
      resume.education.forEach(edu => {
        text += `${edu.institution} - ${edu.degree} in ${edu.fieldOfStudy}\n`;
        text += `${edu.startDate} - ${edu.endDate}${edu.gpa ? ' | GPA: ' + edu.gpa : ''}\n\n`;
      });
    }

    if (secKey === 'certifications' && resume.certifications && resume.certifications.length > 0) {
      text += `=========================================\n`;
      text += `CERTIFICATIONS\n`;
      text += `=========================================\n`;
      resume.certifications.forEach(cert => {
        text += `* ${cert.name} - ${cert.issuer} (${cert.date})\n`;
      });
      text += `\n`;
    }

    if (secKey === 'projects' && resume.projects && resume.projects.length > 0) {
      text += `=========================================\n`;
      text += `KEY PROJECTS\n`;
      text += `=========================================\n`;
      resume.projects.forEach(proj => {
        text += `${proj.title}${proj.role ? ' (' + proj.role + ')' : ''}${proj.link ? ' | ' + proj.link : ''}\n`;
        if (proj.techStack && proj.techStack.length > 0) {
          text += `Tech Stack: ${proj.techStack.join(', ')}\n`;
        }
        proj.bullets.forEach(b => {
          text += `* ${b}\n`;
        });
        text += `\n`;
      });
    }
  });

  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
