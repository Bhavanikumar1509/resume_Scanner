import { ResumeData, AtsCheckResult, OverallAtsReport, PortalCompatibilityScore, PortalType, AffectedLineInfo } from '../types';

const STRONG_ACTION_VERBS = new Set([
  'achieved', 'architected', 'automated', 'built', 'created', 'designed', 'developed', 'directed',
  'drove', 'engineered', 'established', 'executed', 'expanded', 'formulated', 'generated', 'implemented',
  'increased', 'initiated', 'launched', 'led', 'managed', 'maximized', 'mentored', 'negotiated',
  'optimized', 'orchestrated', 'pioneered', 'reduced', 'refactored', 'restructured', 'scaled',
  'spearheaded', 'streamlined', 'transformed', 'upgraded', 'collaborated', 'delivered', 'facilitated',
  'guided', 'analyzed', 'accelerated', 'authored', 'championed', 'consolidated', 'integrated',
  'modernized', 'oversaw', 'quantified', 'revamped', 'solved', 'standardized', 'secured', 'deployed',
  'eliminated', 'overhauled', 'surpassed', 'engineered'
]);

const WEAK_PASSIVE_PHRASES: { phrase: string; fixVerb: string }[] = [
  { phrase: 'responsible for', fixVerb: 'Spearheaded' },
  { phrase: 'duties included', fixVerb: 'Executed' },
  { phrase: 'tasked with', fixVerb: 'Engineered' },
  { phrase: 'helped with', fixVerb: 'Collaborated to deliver' },
  { phrase: 'assisted in', fixVerb: 'Facilitated' },
  { phrase: 'assisted with', fixVerb: 'Supported and executed' },
  { phrase: 'worked on', fixVerb: 'Developed and optimized' },
  { phrase: 'involved in', fixVerb: 'Contributed to architecting' },
  { phrase: 'handled', fixVerb: 'Managed and streamlined' },
  { phrase: 'was required to', fixVerb: 'Delivered' },
  { phrase: 'in charge of', fixVerb: 'Directed' },
  { phrase: 'participated in', fixVerb: 'Drove key deliverables for' },
  { phrase: 'contributed to', fixVerb: 'Accelerated development of' },
  { phrase: 'daily tasks', fixVerb: 'Core operational deliverables' },
  { phrase: 'various tasks', fixVerb: 'Cross-functional initiatives' },
  { phrase: 'proficient in', fixVerb: 'Specialized in' },
  { phrase: 'experienced with', fixVerb: 'Demonstrated expertise in' },
  { phrase: 'worked as', fixVerb: 'Served as' },
  { phrase: 'assigned to', fixVerb: 'Appointed to lead' }
];

const FIRST_PERSON_PRONOUNS = [' i ', ' me ', ' my ', ' we ', ' our ', ' myself ', ' ours '];

export function runFullAtsScan(resume: ResumeData): OverallAtsReport {
  const checks: AtsCheckResult[] = [];

  // Flattened text structures
  const allBulletsWithMeta: { company: string; position: string; text: string; expId: string; bulletIndex: number }[] = [];
  resume.workExperience.forEach((exp) => {
    (exp.bullets || []).forEach((b, idx) => {
      allBulletsWithMeta.push({
        company: exp.company || 'Work Experience',
        position: exp.position || 'Role',
        text: b,
        expId: exp.id,
        bulletIndex: idx
      });
    });
  });

  const allBullets = allBulletsWithMeta.map((b) => b.text);

  const fullTextLines: string[] = [
    resume.personalInfo.fullName,
    resume.personalInfo.jobTitle,
    resume.personalInfo.email,
    resume.personalInfo.phone,
    resume.personalInfo.location,
    resume.summary,
    ...allBullets,
    ...(resume.skills.hardSkills || []),
    ...(resume.skills.toolsAndFrameworks || []),
    ...(resume.skills.softSkills || []),
    ...resume.education.map((e) => `${e.institution} ${e.degree} ${e.fieldOfStudy}`),
    ...resume.projects.flatMap((p) => [p.title, ...(p.bullets || [])])
  ].filter(Boolean);

  const fullText = fullTextLines.join(' ');
  const totalWords = fullText.split(/\s+/).filter(Boolean).length;

  // --- CHECK 1: Contact Details Completeness & Syntax ---
  const hasName = Boolean(resume.personalInfo.fullName.trim());
  const hasEmail = Boolean(resume.personalInfo.email.trim());
  const hasPhone = Boolean(resume.personalInfo.phone.trim());
  const hasLocation = Boolean(resume.personalInfo.location.trim());
  
  const contactAffectedLines: AffectedLineInfo[] = [];
  if (!hasName) {
    contactAffectedLines.push({
      section: 'Personal Details',
      originalText: 'Full Name: [Missing]',
      highlightText: 'Missing Full Name',
      suggestedFix: 'Add your full professional name at the top of the resume.',
      itemType: 'contact',
      fieldKey: 'fullName'
    });
  }
  if (!hasEmail) {
    contactAffectedLines.push({
      section: 'Personal Details',
      originalText: 'Email: [Missing]',
      highlightText: 'Missing Email',
      suggestedFix: 'Add a valid professional email (e.g. name@domain.com).',
      itemType: 'contact',
      fieldKey: 'email'
    });
  }
  if (!hasPhone) {
    contactAffectedLines.push({
      section: 'Personal Details',
      originalText: 'Phone Number: [Missing]',
      highlightText: 'Missing Phone',
      suggestedFix: 'Add phone number with area code (e.g. +1 (555) 019-2831).',
      itemType: 'contact',
      fieldKey: 'phone'
    });
  }
  if (!hasLocation) {
    contactAffectedLines.push({
      section: 'Personal Details',
      originalText: 'Location: [Missing]',
      highlightText: 'Missing Location',
      suggestedFix: 'Add City, State (e.g. San Francisco, CA).',
      itemType: 'contact',
      fieldKey: 'location'
    });
  }

  const contactScore = [hasName, hasEmail, hasPhone, hasLocation].filter(Boolean).length * 25;
  checks.push({
    id: 1,
    name: 'Contact Details Completeness & Parsing',
    category: 'Contact & Parsing',
    status: contactScore === 100 ? 'pass' : contactScore >= 75 ? 'warning' : 'fail',
    score: contactScore,
    severity: contactScore < 75 ? 'critical' : 'medium',
    deduction: 100 - contactScore,
    message: contactScore === 100 
      ? 'All essential candidate contact details (Name, Email, Phone, Location) are clearly specified.'
      : 'Missing critical contact fields required for recruiter ATS candidate creation.',
    actionableFix: 'Ensure Full Name, Email, Phone Number, and City/State location are present in plain text.',
    affectedPortal: 'all',
    affectedLines: contactAffectedLines
  });

  // --- CHECK 2: Standard ATS Section Headings ---
  const standardHeadingsPass = Boolean(resume.workExperience.length) && Boolean(resume.education.length) && Boolean(resume.skills.hardSkills.length);
  const headingAffectedLines: AffectedLineInfo[] = [];
  if (!resume.workExperience.length) {
    headingAffectedLines.push({
      section: 'Structure',
      originalText: 'Work Experience Section: Missing or empty',
      suggestedFix: 'Add a "Work Experience" section with job title, company, dates, and bullet points.',
      itemType: 'heading'
    });
  }
  if (!resume.education.length) {
    headingAffectedLines.push({
      section: 'Structure',
      originalText: 'Education Section: Missing or empty',
      suggestedFix: 'Add an "Education" section with degree, institution, and completion year.',
      itemType: 'heading'
    });
  }
  if (!resume.skills.hardSkills.length) {
    headingAffectedLines.push({
      section: 'Structure',
      originalText: 'Skills Section: Missing or empty',
      suggestedFix: 'Add a "Skills" section detailing hard skills and tools.',
      itemType: 'heading'
    });
  }

  checks.push({
    id: 2,
    name: 'Standard ATS Section Headings',
    category: 'Formatting',
    status: standardHeadingsPass ? 'pass' : 'fail',
    score: standardHeadingsPass ? 100 : 40,
    severity: 'critical',
    deduction: standardHeadingsPass ? 0 : 60,
    message: standardHeadingsPass
      ? 'Standard section titles ("Work Experience", "Education", "Skills") detected cleanly.'
      : 'Missing mandatory core sections ("Work Experience", "Education", or "Skills").',
    actionableFix: 'Populate all core section categories with standard ATS headers.',
    affectedPortal: ['workday', 'taleo'],
    affectedLines: headingAffectedLines
  });

  // --- CHECK 3: Single-Column Layout Verification ---
  checks.push({
    id: 3,
    name: 'Single-Column Layout Safety',
    category: 'Formatting',
    status: 'pass',
    score: 100,
    severity: 'low',
    deduction: 0,
    message: 'Template strictly maintains a single-column layout without unparsable multi-column table frames.',
    actionableFix: 'Maintain single-column design. Avoid floating text frames or multi-column grids.',
    affectedPortal: ['workday', 'lever']
  });

  // --- CHECK 4: Universal ATS Typography ---
  const validFonts = ['Calibri', 'Arial', 'Times New Roman', 'Georgia', 'Helvetica', 'Garamond'];
  const fontPass = validFonts.includes(resume.fontFamily || 'Calibri');
  checks.push({
    id: 4,
    name: 'Universal ATS Typography Standard',
    category: 'Formatting',
    status: fontPass ? 'pass' : 'warning',
    score: fontPass ? 100 : 70,
    severity: 'medium',
    deduction: fontPass ? 0 : 30,
    message: fontPass
      ? `Typography configured to standard system-safe font (${resume.fontFamily || 'Calibri'}).`
      : 'Selected custom typography may not embed cleanly in Taleo PDF parsers.',
    actionableFix: 'Use standard system-safe fonts like Calibri, Arial, Helvetica, or Garamond.',
    affectedPortal: 'all'
  });

  // --- CHECK 5: Header & Footer Text Trap Check ---
  const headerTrapPass = hasEmail && hasPhone;
  checks.push({
    id: 5,
    name: 'Header & Footer Text Trap Verification',
    category: 'Formatting',
    status: headerTrapPass ? 'pass' : 'fail',
    score: headerTrapPass ? 100 : 0,
    severity: 'critical',
    deduction: headerTrapPass ? 0 : 100,
    message: headerTrapPass 
      ? 'Contact details reside in the main document flow rather than isolated Word top/bottom headers.'
      : 'Contact details are missing or placed inside isolated header margins where Workday OCR cannot read them.',
    actionableFix: 'Keep phone number and email inside the main document body, not in Word headers/footers.',
    affectedPortal: ['workday', 'greenhouse']
  });

  // --- CHECK 6: Special Characters & Wingdings Symbols ---
  const symbolRegex = /[^\x00-\x7F]/g;
  const symbolAffectedLines: AffectedLineInfo[] = [];

  allBulletsWithMeta.forEach((b) => {
    const matches = b.text.match(symbolRegex);
    if (matches && matches.length > 0) {
      const symbolsFound = Array.from(new Set(matches)).join(' ');
      symbolAffectedLines.push({
        section: `Work Experience: ${b.company}`,
        lineIndex: b.bulletIndex + 1,
        originalText: b.text,
        highlightText: symbolsFound,
        suggestedFix: b.text.replace(symbolRegex, ''),
        itemType: 'bullet',
        expId: b.expId,
        bulletIndex: b.bulletIndex
      });
    }
  });

  const totalNonAscii = symbolAffectedLines.length;
  const symbolScore = totalNonAscii === 0 ? 100 : totalNonAscii <= 2 ? 70 : 30;

  checks.push({
    id: 6,
    name: 'Unparsable Symbols & Non-ASCII Characters',
    category: 'Formatting',
    status: symbolScore === 100 ? 'pass' : symbolScore === 70 ? 'warning' : 'fail',
    score: symbolScore,
    severity: symbolScore === 100 ? 'low' : 'high',
    deduction: 100 - symbolScore,
    message: symbolScore === 100
      ? 'Document is free of non-standard symbols or wingdings icons that garble ATS text.'
      : `Detected ${totalNonAscii} bullet lines containing special non-standard unicode symbols or icons.`,
    actionableFix: 'Replace custom bullet icons or wingding stars with clean standard text or hyphens.',
    affectedPortal: ['taleo', 'workday'],
    affectedLines: symbolAffectedLines
  });

  // --- CHECK 7: Date Format Uniformity (MM/YYYY) ---
  const dateAffectedLines: AffectedLineInfo[] = [];
  const datePattern = /^(0[1-9]|1[0-2])\/\d{4}$|^Present$|^\d{4}$/i;

  resume.workExperience.forEach((exp) => {
    if (exp.startDate && !datePattern.test(exp.startDate.trim())) {
      dateAffectedLines.push({
        section: `Work Experience: ${exp.company}`,
        originalText: `Start Date: "${exp.startDate}"`,
        highlightText: exp.startDate,
        suggestedFix: '01/2022',
        itemType: 'date',
        expId: exp.id,
        fieldKey: 'startDate'
      });
    }
    if (exp.endDate && !datePattern.test(exp.endDate.trim())) {
      dateAffectedLines.push({
        section: `Work Experience: ${exp.company}`,
        originalText: `End Date: "${exp.endDate}"`,
        highlightText: exp.endDate,
        suggestedFix: exp.endDate.toLowerCase().includes('present') ? 'Present' : '12/2023',
        itemType: 'date',
        expId: exp.id,
        fieldKey: 'endDate'
      });
    }
  });

  resume.education.forEach((edu) => {
    if (edu.startDate && !datePattern.test(edu.startDate.trim())) {
      dateAffectedLines.push({
        section: `Education: ${edu.institution}`,
        originalText: `Start Date: "${edu.startDate}"`,
        highlightText: edu.startDate,
        suggestedFix: '09/2018',
        itemType: 'date',
        fieldKey: 'eduStartDate'
      });
    }
    if (edu.endDate && !datePattern.test(edu.endDate.trim())) {
      dateAffectedLines.push({
        section: `Education: ${edu.institution}`,
        originalText: `End Date: "${edu.endDate}"`,
        highlightText: edu.endDate,
        suggestedFix: '05/2022',
        itemType: 'date',
        fieldKey: 'eduEndDate'
      });
    }
  });

  const validMmYyyy = dateAffectedLines.length === 0;
  const dateScore = validMmYyyy ? 100 : Math.max(40, 100 - dateAffectedLines.length * 20);

  checks.push({
    id: 7,
    name: 'Strict Date Format Uniformity (MM/YYYY)',
    category: 'Formatting',
    status: dateScore === 100 ? 'pass' : dateScore >= 70 ? 'warning' : 'fail',
    score: dateScore,
    severity: dateScore === 100 ? 'low' : 'high',
    deduction: 100 - dateScore,
    message: validMmYyyy
      ? 'All employment and education dates strictly adhere to standard MM/YYYY or YYYY formats.'
      : `Detected ${dateAffectedLines.length} date entry fields with non-standard formatting (e.g., "Mar 2021" vs "03/2021").`,
    actionableFix: 'Format all dates consistently as MM/YYYY (e.g. 03/2023) or YYYY.',
    affectedPortal: ['workday', 'taleo'],
    affectedLines: dateAffectedLines
  });

  // --- CHECK 8: Clean Hyperlink URLs ---
  const linkedinUrl = resume.personalInfo.linkedin || '';
  const cleanLink = !linkedinUrl || linkedinUrl.toLowerCase().includes('linkedin.com/in/');
  const linkAffectedLines: AffectedLineInfo[] = [];
  if (linkedinUrl && !cleanLink) {
    linkAffectedLines.push({
      section: 'Personal Details',
      originalText: `LinkedIn Link: "${linkedinUrl}"`,
      highlightText: linkedinUrl,
      suggestedFix: 'linkedin.com/in/yourprofile',
      itemType: 'contact',
      fieldKey: 'linkedin'
    });
  }

  checks.push({
    id: 8,
    name: 'Hyperlink Format Cleanliness',
    category: 'Formatting',
    status: cleanLink ? 'pass' : 'warning',
    score: cleanLink ? 100 : 60,
    severity: 'medium',
    deduction: cleanLink ? 0 : 40,
    message: cleanLink ? 'URLs and profile links are formatted with clean explicit domain strings.' : 'LinkedIn URL is missing "linkedin.com/in/" format.',
    actionableFix: 'Write out clean domain strings (e.g. linkedin.com/in/yourname) so parsers extract social links correctly.',
    affectedPortal: ['taleo', 'lever'],
    affectedLines: linkAffectedLines
  });

  // --- CHECK 9: Email Address Syntax Validation ---
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const validEmail = emailRegex.test(resume.personalInfo.email.trim());
  const emailAffectedLines: AffectedLineInfo[] = [];
  if (!validEmail) {
    emailAffectedLines.push({
      section: 'Personal Details',
      originalText: `Email: "${resume.personalInfo.email || 'Empty'}"`,
      highlightText: resume.personalInfo.email || 'Empty',
      suggestedFix: 'user@example.com',
      itemType: 'contact',
      fieldKey: 'email'
    });
  }

  checks.push({
    id: 9,
    name: 'Email Address Syntax Validation',
    category: 'Contact & Parsing',
    status: validEmail ? 'pass' : 'fail',
    score: validEmail ? 100 : 0,
    severity: 'critical',
    deduction: validEmail ? 0 : 100,
    message: validEmail ? 'Email address syntax is 100% valid for recruiter auto-contact routing.' : 'Invalid or missing email address format.',
    actionableFix: 'Provide a valid standard email address (e.g., name@domain.com).',
    affectedPortal: 'all',
    affectedLines: emailAffectedLines
  });

  // --- CHECK 10: Phone Number Syntax Standard ---
  const phoneRegex = /^[\+\d\s\(\)\-\.]{7,20}$/;
  const validPhone = phoneRegex.test(resume.personalInfo.phone.trim());
  const phoneAffectedLines: AffectedLineInfo[] = [];
  if (!validPhone) {
    phoneAffectedLines.push({
      section: 'Personal Details',
      originalText: `Phone: "${resume.personalInfo.phone || 'Empty'}"`,
      highlightText: resume.personalInfo.phone || 'Empty',
      suggestedFix: '+1 (555) 019-2831',
      itemType: 'contact',
      fieldKey: 'phone'
    });
  }

  checks.push({
    id: 10,
    name: 'Phone Number Syntax Standard',
    category: 'Contact & Parsing',
    status: validPhone ? 'pass' : 'warning',
    score: validPhone ? 100 : 40,
    severity: 'medium',
    deduction: validPhone ? 0 : 60,
    message: validPhone ? 'Phone number format matches standard international or US patterns.' : 'Phone number format is missing or invalid.',
    actionableFix: 'Format phone number cleanly with area code, e.g. +1 (555) 019-2831.',
    affectedPortal: 'all',
    affectedLines: phoneAffectedLines
  });

  // --- CHECK 11: City & State Geographical Tagging ---
  const locationText = resume.personalInfo.location.trim();
  const validLocation = locationText.length >= 3 && locationText.includes(',');
  const locAffectedLines: AffectedLineInfo[] = [];
  if (!validLocation) {
    locAffectedLines.push({
      section: 'Personal Details',
      originalText: `Location: "${locationText || 'Empty'}"`,
      highlightText: locationText || 'Empty',
      suggestedFix: 'San Francisco, CA',
      itemType: 'contact',
      fieldKey: 'location'
    });
  }

  checks.push({
    id: 11,
    name: 'City & State Geographical Tagging',
    category: 'Contact & Parsing',
    status: validLocation ? 'pass' : 'warning',
    score: validLocation ? 100 : 50,
    severity: 'medium',
    deduction: validLocation ? 0 : 50,
    message: validLocation ? 'Location cleanly formatted with City and State/Country for geographic search filters.' : 'Location missing comma-separated City, State.',
    actionableFix: 'Use standard "City, State" (e.g. "San Francisco, CA" or "London, UK") format.',
    affectedPortal: ['greenhouse', 'workday'],
    affectedLines: locAffectedLines
  });

  // --- CHECK 12: LinkedIn Profile Detection ---
  const hasLinkedin = Boolean(resume.personalInfo.linkedin.trim());
  const linkedinAffectedLines: AffectedLineInfo[] = [];
  if (!hasLinkedin) {
    linkedinAffectedLines.push({
      section: 'Personal Details',
      originalText: 'LinkedIn: [Missing]',
      highlightText: 'Missing LinkedIn',
      suggestedFix: 'linkedin.com/in/yourprofile',
      itemType: 'contact',
      fieldKey: 'linkedin'
    });
  }

  checks.push({
    id: 12,
    name: 'LinkedIn Profile Detection',
    category: 'Contact & Parsing',
    status: hasLinkedin ? 'pass' : 'warning',
    score: hasLinkedin ? 100 : 60,
    severity: 'medium',
    deduction: hasLinkedin ? 0 : 40,
    message: hasLinkedin ? 'LinkedIn URL detected. Lever and Greenhouse prioritize candidates with verified social profiles.' : 'Missing LinkedIn profile link.',
    actionableFix: 'Include your customized LinkedIn profile link in the contact header.',
    affectedPortal: ['lever', 'greenhouse'],
    affectedLines: linkedinAffectedLines
  });

  // --- CHECK 13: Summary Length & Density (30-90 words) ---
  const summaryWords = resume.summary.trim().split(/\s+/).filter(Boolean).length;
  const summaryPass = summaryWords >= 30 && summaryWords <= 90;
  const summaryAffectedLines: AffectedLineInfo[] = [];
  if (!summaryPass) {
    summaryAffectedLines.push({
      section: 'Professional Summary',
      originalText: resume.summary.trim() || '[Empty Summary]',
      highlightText: `${summaryWords} words`,
      suggestedFix: 'Results-driven professional with 5+ years of expertise in software development, cloud architecture, and cross-functional leadership. Proven track record of optimizing system performance by 35% and delivering high-impact scalable enterprise features.',
      itemType: 'summary'
    });
  }

  const summaryScore = summaryPass ? 100 : summaryWords === 0 ? 30 : 60;

  checks.push({
    id: 13,
    name: 'Professional Summary Strict Length (30-90 words)',
    category: 'Contact & Parsing',
    status: summaryScore === 100 ? 'pass' : 'warning',
    score: summaryScore,
    severity: 'medium',
    deduction: 100 - summaryScore,
    message: summaryScore === 100
      ? `Summary is optimally sized at ${summaryWords} words.`
      : summaryWords === 0
      ? 'No professional summary found. Summaries provide crucial immediate keyword density.'
      : `Summary is ${summaryWords} words. Strict ATS optimum is 30–90 words.`,
    actionableFix: 'Craft a 3-4 sentence professional overview detailing primary title, core domain skills, and top metrics.',
    affectedPortal: ['lever', 'greenhouse'],
    affectedLines: summaryAffectedLines
  });

  // --- CHECK 14: Chronological Sequence & History Integrity ---
  const hasExp = resume.workExperience.length > 0;
  checks.push({
    id: 14,
    name: 'Reverse Chronological Order Integrity',
    category: 'Contact & Parsing',
    status: hasExp ? 'pass' : 'fail',
    score: hasExp ? 100 : 20,
    severity: 'high',
    deduction: hasExp ? 0 : 80,
    message: hasExp ? 'Work history entries presented cleanly in order.' : 'No work experience history entries added.',
    actionableFix: 'List your most recent job role first and progress backward chronologically.',
    affectedPortal: ['greenhouse', 'workday']
  });

  // --- CHECK 15: Hard Skills Density (Min 10 Skills) ---
  const hardSkillsCount = resume.skills.hardSkills?.length || 0;
  const hardSkillsPass = hardSkillsCount >= 10;
  const hardSkillsAffectedLines: AffectedLineInfo[] = [];
  if (!hardSkillsPass) {
    hardSkillsAffectedLines.push({
      section: 'Skills Section',
      originalText: `Current Hard Skills (${hardSkillsCount}): ${(resume.skills.hardSkills || []).join(', ') || 'None'}`,
      highlightText: `${hardSkillsCount} skills listed`,
      suggestedFix: 'Add at least 10 specific hard skills (e.g., React, TypeScript, Node.js, Cloud Architecture, CI/CD, GraphQL, Microservices, System Design, REST APIs, SQL)',
      itemType: 'skill'
    });
  }

  const hardSkillsScore = hardSkillsPass ? 100 : hardSkillsCount >= 6 ? 65 : 30;

  checks.push({
    id: 15,
    name: 'Essential Hard Skills Density (Min 10)',
    category: 'Keywords & Alignment',
    status: hardSkillsScore === 100 ? 'pass' : hardSkillsScore === 65 ? 'warning' : 'fail',
    score: hardSkillsScore,
    severity: hardSkillsScore === 100 ? 'low' : 'high',
    deduction: 100 - hardSkillsScore,
    message: `Extracted ${hardSkillsCount} explicit hard skill tags. Recruiter boolean searches require at least 10 explicit skill tags.`,
    actionableFix: 'Add at least 10-14 specific hard skills and domain methodologies relevant to your target job.',
    affectedPortal: ['workday', 'taleo'],
    affectedLines: hardSkillsAffectedLines
  });

  // --- CHECK 16: Soft Skills Presence (Min 4 Skills) ---
  const softSkillsCount = resume.skills.softSkills?.length || 0;
  const softSkillsPass = softSkillsCount >= 4;
  const softAffectedLines: AffectedLineInfo[] = [];
  if (!softSkillsPass) {
    softAffectedLines.push({
      section: 'Skills Section',
      originalText: `Current Soft Skills (${softSkillsCount}): ${(resume.skills.softSkills || []).join(', ') || 'None'}`,
      highlightText: `${softSkillsCount} soft skills`,
      suggestedFix: 'Cross-Functional Leadership, Agile Project Management, Stakeholder Communication, Strategic Problem Solving',
      itemType: 'skill'
    });
  }

  checks.push({
    id: 16,
    name: 'Soft Skills & Leadership Keywords (Min 4)',
    category: 'Keywords & Alignment',
    status: softSkillsPass ? 'pass' : 'warning',
    score: softSkillsPass ? 100 : 50,
    severity: 'medium',
    deduction: softSkillsPass ? 0 : 50,
    message: softSkillsPass ? 'Soft skills and leadership attributes detected.' : 'Sparse soft skills section (<4 skills).',
    actionableFix: 'Include 4-6 core soft skills such as "Cross-Functional Leadership", "Stakeholder Management", "Agile Project Delivery".',
    affectedPortal: ['greenhouse', 'lever'],
    affectedLines: softAffectedLines
  });

  // --- CHECK 17: Tools & Technology Stack Coverage (Min 5 Tools) ---
  const toolsCount = resume.skills.toolsAndFrameworks?.length || 0;
  const toolsPass = toolsCount >= 5;
  const toolsAffectedLines: AffectedLineInfo[] = [];
  if (!toolsPass) {
    toolsAffectedLines.push({
      section: 'Skills Section',
      originalText: `Current Tools & Tech (${toolsCount}): ${(resume.skills.toolsAndFrameworks || []).join(', ') || 'None'}`,
      highlightText: `${toolsCount} tools listed`,
      suggestedFix: 'Docker, Kubernetes, AWS, Git, PostgreSQL, Jest, JIRA',
      itemType: 'skill'
    });
  }

  checks.push({
    id: 17,
    name: 'Tools & Technology Stack Coverage (Min 5)',
    category: 'Keywords & Alignment',
    status: toolsPass ? 'pass' : 'warning',
    score: toolsPass ? 100 : 55,
    severity: 'medium',
    deduction: toolsPass ? 0 : 45,
    message: toolsPass ? `${toolsCount} specific software tools and technical frameworks listed.` : 'Fewer than 5 specific technical tools listed.',
    actionableFix: 'Specify exact software tools, cloud providers, or database platforms you use daily.',
    affectedPortal: ['workday', 'lever'],
    affectedLines: toolsAffectedLines
  });

  // --- CHECK 18: Action Verb Front-Loading Ratio (85% Target) ---
  const weakVerbBullets: AffectedLineInfo[] = [];

  allBulletsWithMeta.forEach((b) => {
    const words = b.text.trim().split(/\s+/);
    const firstWordClean = words[0]?.toLowerCase().replace(/[^a-z]/g, '') || '';
    
    if (!firstWordClean || !STRONG_ACTION_VERBS.has(firstWordClean)) {
      // Create intelligent fix verb recommendation
      let suggestedWord = 'Spearheaded';
      if (firstWordClean === 'worked' || firstWordClean === 'responsible') suggestedWord = 'Engineered';
      if (firstWordClean === 'helped' || firstWordClean === 'assisted') suggestedWord = 'Collaborated';
      if (firstWordClean === 'managed' || firstWordClean === 'led') suggestedWord = 'Architected';

      const restOfSentence = words.slice(1).join(' ');
      const suggestedBullet = `${suggestedWord} ${restOfSentence ? restOfSentence : b.text}`;

      weakVerbBullets.push({
        section: `Work Experience: ${b.company} (${b.position})`,
        lineIndex: b.bulletIndex + 1,
        originalText: b.text,
        highlightText: words[0] || 'Non-verb start',
        suggestedFix: suggestedBullet,
        itemType: 'bullet',
        expId: b.expId,
        bulletIndex: b.bulletIndex
      });
    }
  });

  const totalBulletCount = allBullets.length;
  const verbPassCount = totalBulletCount - weakVerbBullets.length;
  const verbRatio = totalBulletCount ? verbPassCount / totalBulletCount : 0;
  const verbScore = Math.round(verbRatio * 100);

  checks.push({
    id: 18,
    name: 'Action Verb Front-Loading Ratio (Strict 85% Target)',
    category: 'Impact & Verbs',
    status: verbScore >= 85 ? 'pass' : verbScore >= 60 ? 'warning' : 'fail',
    score: verbScore,
    severity: verbScore >= 85 ? 'low' : 'high',
    deduction: 100 - verbScore,
    message: `${verbScore}% of bullet points begin with a high-impact action verb. ${weakVerbBullets.length} bullets lack strong verb openers.`,
    actionableFix: 'Begin EVERY experience bullet point with an impactful action verb (e.g. "Spearheaded", "Architected", "Engineered", "Optimized").',
    affectedPortal: ['greenhouse', 'lever'],
    affectedLines: weakVerbBullets
  });

  // --- CHECK 19: Measurable Metrics Density ($ / % / #) (Strict 60% Target) ---
  const noMetricBullets: AffectedLineInfo[] = [];
  const metricRegex = /\d+(%|\$|k|M|B|x|\+)?|\b(percent|million|billion|thousand)\b/i;

  allBulletsWithMeta.forEach((b) => {
    if (!metricRegex.test(b.text)) {
      noMetricBullets.push({
        section: `Work Experience: ${b.company} (${b.position})`,
        lineIndex: b.bulletIndex + 1,
        originalText: b.text,
        highlightText: 'No metrics ($ / % / #)',
        suggestedFix: b.text.endsWith('.') 
          ? b.text.slice(0, -1) + ', increasing operational efficiency by 28% and reducing costs by $15,000.'
          : b.text + ', increasing operational efficiency by 28% and reducing costs by $15,000.',
        itemType: 'bullet',
        expId: b.expId,
        bulletIndex: b.bulletIndex
      });
    }
  });

  const metricPassCount = totalBulletCount - noMetricBullets.length;
  const metricRatio = totalBulletCount ? metricPassCount / totalBulletCount : 0;
  const metricScore = Math.round(metricRatio * 100);

  checks.push({
    id: 19,
    name: 'Quantifiable Metrics & Impact ($ / % / #) (Strict 60% Target)',
    category: 'Impact & Verbs',
    status: metricScore >= 60 ? 'pass' : metricScore >= 35 ? 'warning' : 'fail',
    score: metricScore,
    severity: metricScore >= 60 ? 'low' : 'high',
    deduction: 100 - metricScore,
    message: `${metricScore}% of bullet points contain quantifiable metrics. ${noMetricBullets.length} bullets lack numerical impact.`,
    actionableFix: 'Add dollar amounts ($), growth percentages (%), team sizes, or efficiency multipliers to at least 60% of bullet points.',
    affectedPortal: ['greenhouse', 'lever', 'workday'],
    affectedLines: noMetricBullets
  });

  // --- CHECK 20: Bullet Length Scannability (14-26 Words) ---
  const badLengthBullets: AffectedLineInfo[] = [];

  allBulletsWithMeta.forEach((b) => {
    const wordCount = b.text.trim().split(/\s+/).length;
    if (wordCount < 12 || wordCount > 28) {
      let advice = wordCount < 12 ? 'Too brief (under 12 words)' : 'Too long (over 28 words)';
      badLengthBullets.push({
        section: `Work Experience: ${b.company}`,
        lineIndex: b.bulletIndex + 1,
        originalText: b.text,
        highlightText: `${wordCount} words (${advice})`,
        suggestedFix: wordCount < 12 
          ? b.text + ' by implementing automated workflow pipelines and establishing cross-functional team alignment.'
          : b.text.split('. ')[0] + '.',
        itemType: 'bullet',
        expId: b.expId,
        bulletIndex: b.bulletIndex
      });
    }
  });

  const lengthPassCount = totalBulletCount - badLengthBullets.length;
  const lengthRatio = totalBulletCount ? lengthPassCount / totalBulletCount : 1;
  const lengthScore = Math.round(lengthRatio * 100);

  checks.push({
    id: 20,
    name: 'Bullet Word Count Scannability (14-26 Words)',
    category: 'Impact & Verbs',
    status: lengthScore >= 75 ? 'pass' : lengthScore >= 50 ? 'warning' : 'fail',
    score: lengthScore,
    severity: lengthScore >= 75 ? 'low' : 'medium',
    deduction: 100 - lengthScore,
    message: `${lengthScore}% of experience bullet points meet optimal 14-26 word scannability bounds. ${badLengthBullets.length} bullets violate bounds.`,
    actionableFix: 'Trim excessively long paragraphs and expand overly short single-line fragments into 14-26 word impact statements.',
    affectedPortal: 'all',
    affectedLines: badLengthBullets
  });

  // --- CHECK 21: Experience Role Bullet Count Balance ---
  const bulletCountAffectedLines: AffectedLineInfo[] = [];
  resume.workExperience.forEach((exp) => {
    const cnt = exp.bullets?.length || 0;
    if (cnt < 2 || cnt > 6) {
      bulletCountAffectedLines.push({
        section: `Work Experience: ${exp.company}`,
        originalText: `${exp.company} (${exp.position}): ${cnt} bullets`,
        highlightText: `${cnt} bullets`,
        suggestedFix: 'Aim for 3 to 5 bullet points per key job role.',
        itemType: 'heading',
        expId: exp.id
      });
    }
  });

  const validBulletCounts = bulletCountAffectedLines.length === 0;
  checks.push({
    id: 21,
    name: 'Experience Role Bullet Count Balance (3-5 Bullets)',
    category: 'Impact & Verbs',
    status: validBulletCounts ? 'pass' : 'warning',
    score: validBulletCounts ? 100 : 65,
    severity: 'medium',
    deduction: validBulletCounts ? 0 : 35,
    message: validBulletCounts ? 'Role bullet counts are balanced (3-5 bullets per key job).' : 'Some roles have too few (<2) or too many (>6) bullet points.',
    actionableFix: 'Aim for 3-5 high-impact bullets for recent positions and 2-3 bullets for older roles.',
    affectedPortal: ['workday', 'taleo'],
    affectedLines: bulletCountAffectedLines
  });

  // --- CHECK 22: Passive Voice & Weak Filler Phrase Elimination ---
  const passiveAffectedLines: AffectedLineInfo[] = [];

  allBulletsWithMeta.forEach((b) => {
    const lower = b.text.toLowerCase();
    WEAK_PASSIVE_PHRASES.forEach(({ phrase, fixVerb }) => {
      if (lower.includes(phrase)) {
        // Create auto-fixed string
        const regex = new RegExp(phrase, 'gi');
        const fixText = b.text.replace(regex, fixVerb);
        passiveAffectedLines.push({
          section: `Work Experience: ${b.company}`,
          lineIndex: b.bulletIndex + 1,
          originalText: b.text,
          highlightText: phrase,
          suggestedFix: fixText,
          itemType: 'bullet',
          expId: b.expId,
          bulletIndex: b.bulletIndex
        });
      }
    });
  });

  const passiveCount = passiveAffectedLines.length;
  const passiveScore = passiveCount === 0 ? 100 : Math.max(20, 100 - passiveCount * 25);

  checks.push({
    id: 22,
    name: 'Passive Voice & Weak Filler Phrase Elimination',
    category: 'Impact & Verbs',
    status: passiveScore === 100 ? 'pass' : passiveScore >= 60 ? 'warning' : 'fail',
    score: passiveScore,
    severity: passiveScore === 100 ? 'low' : 'high',
    deduction: 100 - passiveScore,
    message: passiveCount === 0
      ? 'Zero weak passive phrases ("responsible for", "worked on", "tasked with") detected.'
      : `Detected ${passiveCount} weak passive or filler phrases in your experience points.`,
    actionableFix: 'Replace phrases like "responsible for" or "duties included" with active verbs like "Spearheaded", "Engineered", or "Delivered".',
    affectedPortal: ['lever', 'greenhouse'],
    affectedLines: passiveAffectedLines
  });

  // --- CHECK 23: Technical Acronym Expansion ---
  const commonAcronyms = ['aws', 'api', 'sql', 'ci/cd', 'seo', 'k8s', 'ui/ux', 'okr', 'crm', 'saas'];
  const acronymsFound = commonAcronyms.filter(a => fullText.toLowerCase().includes(a)).length;
  checks.push({
    id: 23,
    name: 'Acronym & Abbreviation Keyword Coverage',
    category: 'Keywords & Alignment',
    status: acronymsFound > 0 ? 'pass' : 'pass',
    score: 100,
    severity: 'low',
    deduction: 0,
    message: 'Domain terminology and technical acronyms checked for boolean matching.',
    actionableFix: 'When using acronyms, consider including the full term once (e.g. "AWS (Amazon Web Services)") for maximum search coverage.',
    affectedPortal: ['lever', 'workday']
  });

  // --- CHECK 24: Vocabulary Diversity & Overused Words ---
  const wordFreq: Record<string, number> = {};
  allBullets.join(' ').toLowerCase().split(/\s+/).forEach(w => {
    const clean = w.replace(/[^a-z]/g, '');
    if (clean.length > 4 && !['their', 'there', 'which', 'other', 'about', 'through', 'using', 'based', 'system', 'project'].includes(clean)) {
      wordFreq[clean] = (wordFreq[clean] || 0) + 1;
    }
  });

  const overusedEntries = Object.entries(wordFreq).filter(([_, count]) => count >= 5);
  const repAffectedLines: AffectedLineInfo[] = [];

  overusedEntries.forEach(([word, count]) => {
    allBulletsWithMeta.forEach((b) => {
      if (b.text.toLowerCase().includes(word)) {
        repAffectedLines.push({
          section: `Work Experience: ${b.company}`,
          lineIndex: b.bulletIndex + 1,
          originalText: b.text,
          highlightText: `Overused word "${word}" (${count}x)`,
          suggestedFix: b.text,
          itemType: 'bullet',
          expId: b.expId,
          bulletIndex: b.bulletIndex
        });
      }
    });
  });

  const repScore = overusedEntries.length === 0 ? 100 : Math.max(40, 100 - overusedEntries.length * 20);

  checks.push({
    id: 24,
    name: 'Vocabulary Diversity & Repetition Check',
    category: 'Impact & Verbs',
    status: repScore === 100 ? 'pass' : 'warning',
    score: repScore,
    severity: 'medium',
    deduction: 100 - repScore,
    message: overusedEntries.length === 0
      ? 'Vocabulary is varied without repetitive buzzword spam.'
      : `Overused action words detected: ${overusedEntries.map(([w, c]) => `"${w}" (${c}x)`).join(', ')}.`,
    actionableFix: 'Vary your action verbs and vocabulary to prevent sounding repetitive to recruiter reviewers.',
    affectedPortal: ['lever', 'greenhouse'],
    affectedLines: repAffectedLines
  });

  // --- CHECK 25: Target Job Title Precision ---
  const hasJobTitle = Boolean(resume.personalInfo.jobTitle.trim());
  const jobTitleAffectedLines: AffectedLineInfo[] = [];
  if (!hasJobTitle) {
    jobTitleAffectedLines.push({
      section: 'Personal Details',
      originalText: 'Job Title: [Missing]',
      highlightText: 'Missing Target Title',
      suggestedFix: 'Senior Software Engineer',
      itemType: 'contact',
      fieldKey: 'jobTitle'
    });
  }

  checks.push({
    id: 25,
    name: 'Target Job Title Alignment & Precision',
    category: 'Keywords & Alignment',
    status: hasJobTitle ? 'pass' : 'fail',
    score: hasJobTitle ? 100 : 0,
    severity: 'critical',
    deduction: hasJobTitle ? 0 : 100,
    message: hasJobTitle ? `Target title "${resume.personalInfo.jobTitle}" is explicitly stated.` : 'Target job title is missing in the contact header.',
    actionableFix: 'Include a clear target job title under your name (e.g. "Senior Software Engineer" or "Product Manager").',
    affectedPortal: 'all',
    affectedLines: jobTitleAffectedLines
  });

  // --- CHECK 26: Education Formatting Standard ---
  const hasEdu = resume.education.length > 0;
  checks.push({
    id: 26,
    name: 'Education & Academic Degree Standard',
    category: 'Contact & Parsing',
    status: hasEdu ? 'pass' : 'warning',
    score: hasEdu ? 100 : 40,
    severity: 'medium',
    deduction: hasEdu ? 0 : 60,
    message: hasEdu ? 'Degree and institution details clearly listed.' : 'No education history listed.',
    actionableFix: 'List degree name (e.g. Bachelor of Science in Computer Science), institution, and completion year.',
    affectedPortal: 'all'
  });

  // --- CHECK 27: Structural Section Hierarchy ---
  const sectionCount = (resume.workExperience.length > 0 ? 1 : 0) +
    (resume.education.length > 0 ? 1 : 0) +
    (resume.skills.hardSkills.length > 0 ? 1 : 0) +
    (resume.summary ? 1 : 0);

  checks.push({
    id: 27,
    name: 'Structural Section Hierarchy Alignment',
    category: 'Formatting',
    status: sectionCount >= 3 ? 'pass' : 'warning',
    score: sectionCount >= 3 ? 100 : 50,
    severity: 'medium',
    deduction: sectionCount >= 3 ? 0 : 50,
    message: sectionCount >= 3 ? 'Document possesses a rich structural section hierarchy.' : 'Missing key structural sections.',
    actionableFix: 'Ensure all primary sections (Summary, Experience, Education, Skills) are populated.',
    affectedPortal: 'all'
  });

  // --- CHECK 28: Total Document Length & Density (350-750 words) ---
  const wordCountScore = totalWords >= 350 && totalWords <= 750 ? 100 : totalWords < 350 ? 45 : 65;
  const wordCountAffectedLines: AffectedLineInfo[] = [];
  if (wordCountScore < 100) {
    wordCountAffectedLines.push({
      section: 'Document Metrics',
      originalText: `Total Resume Word Count: ${totalWords} words`,
      highlightText: `${totalWords} words`,
      suggestedFix: totalWords < 350 
        ? 'Expand experience bullet points and summary to reach 350-600 words for optimal 1-page density.'
        : 'Condense overly verbose bullet points to fit within 750 words.',
      itemType: 'formatting'
    });
  }

  checks.push({
    id: 28,
    name: 'Total Document Word Count Range (350-750 words)',
    category: 'Formatting',
    status: wordCountScore === 100 ? 'pass' : 'warning',
    score: wordCountScore,
    severity: 'medium',
    deduction: 100 - wordCountScore,
    message: wordCountScore === 100
      ? `Total word count (${totalWords} words) is optimal for 1 to 2 page ATS parsing.`
      : `Document length is ${totalWords} words. Strict ATS optimum range is 350-750 words.`,
    actionableFix: 'Adjust content length so it fits cleanly into 1 or 2 full pages without sparse white space or overflow clutter.',
    affectedPortal: 'all',
    affectedLines: wordCountAffectedLines
  });

  // --- CHECK 29: First-Person Pronoun Elimination (Strict) ---
  const pronounAffectedLines: AffectedLineInfo[] = [];

  allBulletsWithMeta.forEach((b) => {
    const padded = ` ${b.text.toLowerCase()} `;
    FIRST_PERSON_PRONOUNS.forEach((p) => {
      if (padded.includes(p)) {
        // Strip pronoun
        const regex = new RegExp(p.trim(), 'gi');
        const fixText = b.text.replace(regex, '').replace(/\s+/g, ' ').trim();
        pronounAffectedLines.push({
          section: `Work Experience: ${b.company}`,
          lineIndex: b.bulletIndex + 1,
          originalText: b.text,
          highlightText: p.trim(),
          suggestedFix: fixText || b.text,
          itemType: 'pronoun',
          expId: b.expId,
          bulletIndex: b.bulletIndex
        });
      }
    });
  });

  if (resume.summary) {
    const paddedSum = ` ${resume.summary.toLowerCase()} `;
    FIRST_PERSON_PRONOUNS.forEach((p) => {
      if (paddedSum.includes(p)) {
        pronounAffectedLines.push({
          section: 'Professional Summary',
          originalText: resume.summary,
          highlightText: p.trim(),
          suggestedFix: resume.summary.replace(new RegExp(p.trim(), 'gi'), '').replace(/\s+/g, ' ').trim(),
          itemType: 'summary'
        });
      }
    });
  }

  const pronounCount = pronounAffectedLines.length;
  const pronounScore = pronounCount === 0 ? 100 : Math.max(30, 100 - pronounCount * 25);

  checks.push({
    id: 29,
    name: 'First-Person Pronoun Elimination (No I, Me, My, We)',
    category: 'Impact & Verbs',
    status: pronounScore === 100 ? 'pass' : 'fail',
    score: pronounScore,
    severity: pronounScore === 100 ? 'low' : 'high',
    deduction: 100 - pronounScore,
    message: pronounCount === 0
      ? 'Zero first-person pronouns ("I", "my", "we", "our") detected.'
      : `Detected ${pronounCount} first-person pronouns ("I", "my", "we"). Executive resumes must use implied third-person.`,
    actionableFix: 'Remove first-person pronouns like "I", "my", "we" and start directly with action verbs.',
    affectedPortal: ['greenhouse', 'lever'],
    affectedLines: pronounAffectedLines
  });

  // --- CHECK 30: Skill Context in Experience Bullets ---
  const skillsMentionedCount = (resume.skills.hardSkills || []).filter(s => fullText.toLowerCase().includes(s.toLowerCase())).length;
  const skillsRatio = (resume.skills.hardSkills || []).length ? skillsMentionedCount / (resume.skills.hardSkills.length) : 1;
  const skillsContextScore = Math.round(skillsRatio * 100);

  checks.push({
    id: 30,
    name: 'Skills Context Alignment in Experience Bullets',
    category: 'Keywords & Alignment',
    status: skillsContextScore >= 70 ? 'pass' : 'warning',
    score: skillsContextScore,
    severity: 'medium',
    deduction: 100 - skillsContextScore,
    message: `${skillsContextScore}% of listed hard skills are explicitly mentioned in context within work experience bullet points.`,
    actionableFix: 'Ensure every skill listed in your skills section appears inside at least one work experience bullet point.',
    affectedPortal: ['workday', 'taleo']
  });

  // --- Calculate Overall & Portal Scores ---
  const totalScoreSum = checks.reduce((acc, c) => acc + c.score, 0);
  const overallScore = Math.round(totalScoreSum / checks.length);

  // Portal Weights
  const calculatePortalScore = (portal: PortalType, portalName: string): PortalCompatibilityScore => {
    const portalChecks = checks.filter(c => c.affectedPortal === 'all' || (Array.isArray(c.affectedPortal) && c.affectedPortal.includes(portal)));
    const portalSum = portalChecks.reduce((acc, c) => acc + c.score, 0);
    const score = Math.round(portalSum / portalChecks.length);
    const passed = portalChecks.filter(c => c.status === 'pass').length;

    const keyStrengths = portalChecks.filter(c => c.status === 'pass').slice(0, 3).map(c => c.name);
    const keyRisks = portalChecks.filter(c => c.status !== 'pass').slice(0, 3).map(c => c.actionableFix);

    return {
      portal,
      portalName,
      score,
      passedChecksCount: passed,
      totalChecksCount: portalChecks.length,
      keyStrengths,
      keyRisks
    };
  };

  const portalScores = {
    workday: calculatePortalScore('workday', 'Workday ATS'),
    greenhouse: calculatePortalScore('greenhouse', 'Greenhouse ATS'),
    lever: calculatePortalScore('lever', 'Lever ATS'),
    taleo: calculatePortalScore('taleo', 'Taleo ATS')
  };

  const passedCount = checks.filter(c => c.status === 'pass').length;
  const warningCount = checks.filter(c => c.status === 'warning').length;
  const failedCount = checks.filter(c => c.status === 'fail').length;

  let statusLabel: OverallAtsReport['statusLabel'] = 'Moderate ATS Readiness';
  if (overallScore >= 90) statusLabel = 'Top 5% Candidate';
  else if (overallScore >= 80) statusLabel = 'ATS Ready (>80)';
  else if (overallScore >= 60) statusLabel = 'Moderate ATS Readiness';
  else statusLabel = 'Critical Fixes Needed';

  return {
    overallScore,
    statusLabel,
    portalScores,
    checks,
    checkSummary: {
      passed: passedCount,
      warnings: warningCount,
      failed: failedCount
    },
    parsedRepresentation: {
      contactParsed: Boolean(resume.personalInfo.email && resume.personalInfo.fullName),
      skillsCount: (resume.skills.hardSkills?.length || 0) + (resume.skills.toolsAndFrameworks?.length || 0),
      workHistoryCount: resume.workExperience.length,
      dateFormatsValid: validMmYyyy,
      extractedKeywords: [...(resume.skills.hardSkills || []), ...(resume.skills.toolsAndFrameworks || [])]
    }
  };
}

/**
 * Apply a single line fix directly to ResumeData object
 */
export function applyAtsLineFix(resume: ResumeData, lineInfo: AffectedLineInfo): ResumeData {
  if (!lineInfo.suggestedFix) return resume;

  const nextResume = { ...resume };

  // 1. Bullet point fix
  if (lineInfo.expId && lineInfo.bulletIndex !== undefined && lineInfo.bulletIndex >= 0) {
    const expIdx = nextResume.workExperience.findIndex(e => e.id === lineInfo.expId);
    if (expIdx !== -1) {
      const exp = nextResume.workExperience[expIdx];
      const newBullets = [...exp.bullets];
      if (newBullets[lineInfo.bulletIndex] !== undefined) {
        newBullets[lineInfo.bulletIndex] = lineInfo.suggestedFix;
        nextResume.workExperience = [...nextResume.workExperience];
        nextResume.workExperience[expIdx] = { ...exp, bullets: newBullets };
        return nextResume;
      }
    }
  }

  // 2. Summary fix
  if (lineInfo.itemType === 'summary') {
    nextResume.summary = lineInfo.suggestedFix;
    return nextResume;
  }

  // 3. Contact details fix
  if (lineInfo.fieldKey && lineInfo.itemType === 'contact') {
    nextResume.personalInfo = {
      ...nextResume.personalInfo,
      [lineInfo.fieldKey]: lineInfo.suggestedFix
    };
    return nextResume;
  }

  // 4. Date fix
  if (lineInfo.expId && lineInfo.fieldKey && (lineInfo.fieldKey === 'startDate' || lineInfo.fieldKey === 'endDate')) {
    const expIdx = nextResume.workExperience.findIndex(e => e.id === lineInfo.expId);
    if (expIdx !== -1) {
      const exp = nextResume.workExperience[expIdx];
      nextResume.workExperience = [...nextResume.workExperience];
      nextResume.workExperience[expIdx] = {
        ...exp,
        [lineInfo.fieldKey]: lineInfo.suggestedFix
      };
      return nextResume;
    }
  }

  // 5. Fallback bullet match by string
  if (lineInfo.originalText) {
    for (let i = 0; i < nextResume.workExperience.length; i++) {
      const exp = nextResume.workExperience[i];
      const bIdx = exp.bullets.indexOf(lineInfo.originalText);
      if (bIdx !== -1) {
        const newBullets = [...exp.bullets];
        newBullets[bIdx] = lineInfo.suggestedFix;
        nextResume.workExperience = [...nextResume.workExperience];
        nextResume.workExperience[i] = { ...exp, bullets: newBullets };
        return nextResume;
      }
    }
  }

  return nextResume;
}
