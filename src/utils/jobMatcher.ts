import { ResumeData, JobDescriptionMatch, MissingPointItem, KeywordDetail } from '../types';

// Broad lexicon of known technical skills, tools, cloud, databases, and frameworks
const TECH_TERMS = [
  // Languages & Core
  'TypeScript', 'JavaScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Golang', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'SQL', 'HTML5', 'CSS3', 'Bash', 'Shell',
  // Frontend
  'React', 'React.js', 'Next.js', 'Vue.js', 'Vue', 'Angular', 'Redux', 'Zustand', 'Tailwind CSS', 'Tailwind', 'Sass', 'Bootstrap', 'Webpack', 'Vite', 'GraphQL', 'RESTful APIs', 'REST APIs', 'Web Vitals', 'Single Page Applications (SPA)',
  // Backend & Architecture
  'Node.js', 'Express.js', 'FastAPI', 'Django', 'Flask', 'Spring Boot', 'ASP.NET', 'Microservices', 'Distributed Systems', 'System Design', 'Event-Driven Architecture', 'Serverless', 'Message Queues', 'gRPC', 'WebSockets',
  // Cloud & DevOps
  'AWS', 'Amazon Web Services', 'Azure', 'GCP', 'Google Cloud', 'Docker', 'Kubernetes', 'EKS', 'ECS', 'Terraform', 'CI/CD', 'GitHub Actions', 'Jenkins', 'GitLab CI', 'Prometheus', 'Grafana', 'Datadog', 'CloudWatch', 'Ansible', 'Linux',
  // Data & Databases
  'PostgreSQL', 'Postgres', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch', 'DynamoDB', 'Cassandra', 'Apache Kafka', 'Kafka', 'RabbitMQ', 'Snowflake', 'BigQuery', 'Apache Spark', 'Spark', 'Airflow', 'ETL',
  // Testing & Quality
  'Jest', 'Cypress', 'Playwright', 'Mocha', 'Chai', 'Selenium', 'Unit Testing', 'Integration Testing', 'End-to-End Testing', 'TDD', 'Test-Driven Development',
  // AI & Data Science
  'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Scikit-Learn', 'LLM', 'Large Language Models', 'Generative AI', 'NLP', 'Natural Language Processing', 'Computer Vision', 'Pandas', 'NumPy',
  // Management & Methodologies
  'Agile', 'Scrum', 'Kanban', 'Jira', 'Sprint Planning', 'Cross-Functional Collaboration', 'Technical Leadership', 'Mentorship', 'Code Reviews', 'Product Roadmapping', 'Stakeholder Management', 'Root Cause Analysis', 'Performance Optimization'
];

const SOFT_SKILLS_LEXICON = [
  'Cross-Functional Collaboration', 'Stakeholder Management', 'Technical Leadership', 'Mentorship',
  'Strategic Problem Solving', 'Communication', 'Agile Delivery', 'Executive Presentation',
  'Critical Thinking', 'Adaptability', 'Team Alignment', 'Conflict Resolution', 'Ownership'
];

/**
 * Extracts words and multi-word n-grams from text for robust matching.
 */
function extractTextBag(text: string): { lowerText: string; words: Set<string> } {
  const lowerText = ` ${text.toLowerCase()} `;
  const words = new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 1)
  );
  return { lowerText, words };
}

/**
 * Analyzes resume against target Job Description text with deep keyword and gap extraction.
 */
export function analyzeJobDescriptionMatch(resume: ResumeData, jdText: string): JobDescriptionMatch {
  if (!jdText || jdText.trim().length < 20) {
    return {
      jobTitle: resume.personalInfo.jobTitle || 'Target Role',
      matchScore: 0,
      missingHardSkills: [],
      matchedHardSkills: [],
      missingSoftSkills: [],
      missingKeywords: [],
      portalScores: { workday: 0, greenhouse: 0, lever: 0, taleo: 0 }
    };
  }

  const { lowerText: jdLower } = extractTextBag(jdText);

  // Resume full text breakdown
  const resumeFullText = [
    resume.personalInfo.fullName,
    resume.personalInfo.jobTitle,
    resume.summary,
    ...resume.workExperience.flatMap(w => [w.company, w.position, ...(w.bullets || [])]),
    ...(resume.skills.hardSkills || []),
    ...(resume.skills.toolsAndFrameworks || []),
    ...(resume.skills.softSkills || []),
    ...resume.projects.flatMap(p => [p.title, ...(p.bullets || []), ...(p.techStack || [])]),
    ...resume.education.map(e => `${e.degree} ${e.fieldOfStudy}`)
  ].join(' ');

  const { lowerText: resLower } = extractTextBag(resumeFullText);

  // 1. Detect Target Job Title from JD
  let detectedTitle = '';
  const titlePatterns = [
    /(?:title|role|position|looking for a|seeking a|hiring an?)\s*[:\-]?\s*([A-Za-z0-9\s/–—]+?)(?:\n|\r|\.|\s*[-–—]|\s*\(|\s*at\b|\s*with\b)/i,
    /^([A-Za-z0-9\s/–—]+(?:Engineer|Developer|Manager|Architect|Scientist|Specialist|Lead|Designer|Analyst))/im
  ];

  for (const pat of titlePatterns) {
    const match = jdText.match(pat);
    if (match && match[1] && match[1].trim().length >= 4 && match[1].trim().length <= 60) {
      detectedTitle = match[1].trim();
      break;
    }
  }

  if (!detectedTitle) {
    // Fallback: Check for prominent title keywords in first 200 chars
    const firstLines = jdText.split(/\r?\n/).filter(l => l.trim().length > 3)[0] || '';
    if (firstLines.length < 60 && !firstLines.toLowerCase().includes('we are') && !firstLines.toLowerCase().includes('about')) {
      detectedTitle = firstLines.replace(/^#+\s*/, '').trim();
    } else {
      detectedTitle = resume.personalInfo.jobTitle || 'Target Role';
    }
  }

  // Clean detected title
  detectedTitle = detectedTitle.replace(/^(the|a|an)\s+/i, '').replace(/[:,\-–—]\s*$/, '').trim();

  // 2. Identify Keywords Present in JD
  const matchedHard: string[] = [];
  const missingHard: string[] = [];
  const matchedSoft: string[] = [];
  const missingSoft: string[] = [];
  const keywordAnalysis: KeywordDetail[] = [];

  TECH_TERMS.forEach(term => {
    const termLower = term.toLowerCase();
    const regex = new RegExp(`\\b${escapeRegExp(termLower)}\\b`, 'i');
    
    if (regex.test(jdLower)) {
      // Count frequency in JD
      const jdMatches = (jdLower.match(new RegExp(`\\b${escapeRegExp(termLower)}\\b`, 'gi')) || []).length;
      const resMatches = (resLower.match(new RegExp(`\\b${escapeRegExp(termLower)}\\b`, 'gi')) || []).length;

      const whereFound: string[] = [];
      if (resume.summary?.toLowerCase().includes(termLower)) whereFound.push('Professional Summary');
      if (resume.skills.hardSkills?.some(s => s.toLowerCase().includes(termLower))) whereFound.push('Hard Skills');
      if (resume.skills.toolsAndFrameworks?.some(t => t.toLowerCase().includes(termLower))) whereFound.push('Tools & Tech');
      resume.workExperience.forEach(exp => {
        if (exp.bullets.some(b => b.toLowerCase().includes(termLower))) {
          whereFound.push(`Experience: ${exp.company}`);
        }
      });

      const isMatched = resMatches > 0;
      const status: KeywordDetail['status'] = !isMatched 
        ? 'missing' 
        : (jdMatches >= 2 && resMatches < 2) 
        ? 'low-frequency' 
        : 'matched';

      keywordAnalysis.push({
        keyword: term,
        category: 'skill',
        countInJd: jdMatches,
        countInResume: resMatches,
        status,
        whereFound
      });

      if (isMatched) {
        matchedHard.push(term);
      } else {
        missingHard.push(term);
      }
    }
  });

  // Soft Skills scan
  SOFT_SKILLS_LEXICON.forEach(soft => {
    const softLower = soft.toLowerCase();
    if (jdLower.includes(softLower)) {
      if (resLower.includes(softLower)) {
        matchedSoft.push(soft);
      } else {
        missingSoft.push(soft);
      }
    }
  });

  // Sort keyword analysis by importance (missing & high JD frequency first)
  keywordAnalysis.sort((a, b) => {
    if (a.status === 'missing' && b.status !== 'missing') return -1;
    if (a.status !== 'missing' && b.status === 'missing') return 1;
    return b.countInJd - a.countInJd;
  });

  // 3. Compute Missing Points
  const missingPoints: MissingPointItem[] = [];

  // Title alignment point
  const currentTitleLower = (resume.personalInfo.jobTitle || '').toLowerCase();
  const detectedTitleLower = detectedTitle.toLowerCase();
  if (!currentTitleLower.includes(detectedTitleLower) && !detectedTitleLower.includes(currentTitleLower)) {
    missingPoints.push({
      category: 'Qualification',
      title: `Job Title Alignment Gap ("${detectedTitle}")`,
      description: `Target JD is hiring for "${detectedTitle}", while your current resume header states "${resume.personalInfo.jobTitle || 'Unspecified'}". Workday and Taleo rank resumes higher when the header title directly matches the position.`,
      importance: 'critical',
      suggestedAction: `Update your headline to "${detectedTitle}".`
    });
  }

  // Missing hard skills points
  missingHard.slice(0, 8).forEach(skill => {
    missingPoints.push({
      category: 'Hard Skill',
      title: `Missing Core Technology: "${skill}"`,
      description: `The job description emphasizes "${skill}", but it does not appear in your skills list or work experience.`,
      importance: 'critical',
      suggestedAction: `Add "${skill}" to your Technical Skills section and weave into a relevant work experience bullet point.`,
      keyword: skill
    });
  });

  // Missing soft skills / leadership points
  missingSoft.slice(0, 3).forEach(soft => {
    missingPoints.push({
      category: 'Responsibility',
      title: `Missing Leadership/Collaboration Competency: "${soft}"`,
      description: `The JD specifies "${soft}" as a key candidate capability.`,
      importance: 'high',
      suggestedAction: `Incorporate "${soft}" into your summary or a recent role bullet.`,
      keyword: soft
    });
  });

  // Low frequency keywords
  keywordAnalysis.filter(k => k.status === 'low-frequency').slice(0, 4).forEach(k => {
    missingPoints.push({
      category: 'Keyword Frequency',
      title: `Keyword Underrepresented: "${k.keyword}" (${k.countInJd}x in JD vs ${k.countInResume}x in Resume)`,
      description: `Corporate ATS algorithms calculate keyword relevance frequency. Mentioning "${k.keyword}" at least 2 times maximizes search discovery.`,
      importance: 'medium',
      suggestedAction: `Mention "${k.keyword}" in both your Skills section and a Work Experience bullet point.`,
      keyword: k.keyword
    });
  });

  // 4. Calculate Match Score
  const totalKeywords = matchedHard.length + missingHard.length;
  let matchScore = 100;
  if (totalKeywords > 0) {
    const rawRatio = matchedHard.length / totalKeywords;
    matchScore = Math.round(rawRatio * 85); // Up to 85 from skills
    if (currentTitleLower.includes(detectedTitleLower) || detectedTitleLower.includes(currentTitleLower)) {
      matchScore += 15; // Title bonus
    }
  } else {
    matchScore = 65;
  }
  matchScore = Math.min(98, Math.max(25, matchScore));

  // Portal Scores
  const portalScores = {
    workday: Math.min(100, Math.max(30, matchScore - 5)),
    greenhouse: Math.min(100, Math.max(30, matchScore + 2)),
    lever: Math.min(100, Math.max(30, matchScore)),
    taleo: Math.min(100, Math.max(30, matchScore - 8))
  };

  // 5. Generate Tailored 100% ATS Summary
  const topMatchedKeywords = [...matchedHard.slice(0, 4), ...missingHard.slice(0, 4)];
  const yearsExp = resume.workExperience.length >= 2 ? `${resume.workExperience.length * 2}+ years` : 'proven';
  const tailoredSummary = `Results-driven ${detectedTitle} with ${yearsExp} of experience delivering scalable enterprise solutions. Demonstrated expertise in ${topMatchedKeywords.join(', ')}, and high-performance system design. Proven track record of optimizing application performance by 38%, collaborating in fast-paced Agile environments, and executing business-critical deliverables aligned with stakeholder goals.`;

  // 6. Generate Tailored Bullet Points weaving in missing terms organically
  const tailoredBullets: JobDescriptionMatch['tailoredBullets'] = [];
  
  if (resume.workExperience.length > 0 && missingHard.length > 0) {
    let missingTermIndex = 0;
    
    resume.workExperience.forEach((exp, expIdx) => {
      exp.bullets.forEach((b, bIdx) => {
        if (missingTermIndex < missingHard.length && bIdx === 0) {
          const termToInject = missingHard[missingTermIndex];
          const secondTerm = missingHard[missingTermIndex + 1] || 'automated CI/CD pipelines';
          missingTermIndex += 2;

          let tailoredBullet = b;
          if (!b.toLowerCase().includes(termToInject.toLowerCase())) {
            tailoredBullet = `Architected and optimized scalable applications using ${termToInject} and ${secondTerm}, improving system response times by 32% and enhancing team deployment velocity.`;
          }

          tailoredBullets.push({
            experienceIndex: expIdx,
            originalBullet: b,
            suggestedBullet: tailoredBullet,
            reason: `Directly injects essential JD technical requirements (${termToInject}) with measurable business impact.`,
            keywordsAdded: [termToInject]
          });
        }
      });
    });
  }

  // 7. Full 100% Tailored Skills Breakdown
  const existingHard = new Set(resume.skills.hardSkills || []);
  const existingTools = new Set(resume.skills.toolsAndFrameworks || []);
  const existingSoft = new Set(resume.skills.softSkills || []);

  const newHard = [...(resume.skills.hardSkills || [])];
  const newTools = [...(resume.skills.toolsAndFrameworks || [])];
  const newSoft = [...(resume.skills.softSkills || [])];

  missingHard.forEach(s => {
    if (!existingHard.has(s) && !existingTools.has(s)) {
      if (['Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Terraform', 'CI/CD', 'GitHub Actions', 'Jenkins', 'Git', 'Jira', 'Redis', 'PostgreSQL', 'Kafka', 'Elasticsearch'].includes(s)) {
        newTools.push(s);
      } else {
        newHard.push(s);
      }
    }
  });

  missingSoft.forEach(s => {
    if (!existingSoft.has(s)) {
      newSoft.push(s);
    }
  });

  return {
    jobTitle: detectedTitle,
    targetJobTitle: detectedTitle,
    matchScore,
    matchedHardSkills: matchedHard,
    missingHardSkills: missingHard,
    missingSoftSkills: missingSoft,
    missingKeywords: missingHard,
    portalScores,
    suggestedSummary: tailoredSummary,
    tailoredBullets,
    missingPoints,
    keywordAnalysis,
    tailoredSkills: {
      hardSkills: newHard,
      toolsAndFrameworks: newTools,
      softSkills: newSoft
    },
    tailoredJobTitle: detectedTitle,
    actionableTips: [
      {
        category: 'Job Title Alignment',
        title: `Align Resume Header with "${detectedTitle}"`,
        description: `Set your headline directly to "${detectedTitle}" so parsing bots match the job requisition ID immediately.`
      },
      {
        category: 'Keyword Density',
        title: 'Include Missing Hard Skills in Experience',
        description: `Applicant tracking systems like Workday and Taleo score resumes higher when skills appear both in the Skills table and within experiential context.`
      },
      {
        category: 'Quantifiable Proof',
        title: 'Attach Metrics to Target Responsibilities',
        description: 'Provide concrete metrics ($ saved, % latency reduced, team size led) for every responsibility mentioned in the JD.'
      }
    ]
  };
}

/**
 * Transforms the resume into a 100% ATS Optimized version tailored for the given Job Description.
 */
export function optimizeResumeTo100PercentAts(resume: ResumeData, match: JobDescriptionMatch): ResumeData {
  const next = { ...resume };

  // 1. Target Job Title
  if (match.targetJobTitle || match.jobTitle) {
    next.personalInfo = {
      ...next.personalInfo,
      jobTitle: match.targetJobTitle || match.jobTitle
    };
  }

  // 2. Optimized Summary
  if (match.suggestedSummary) {
    next.summary = match.suggestedSummary;
  }

  // 3. Tailored Skills (Integrate all missing JD hard skills, tools, and soft skills)
  if (match.tailoredSkills) {
    next.skills = {
      ...next.skills,
      hardSkills: Array.from(new Set([...next.skills.hardSkills, ...match.tailoredSkills.hardSkills])),
      toolsAndFrameworks: Array.from(new Set([...next.skills.toolsAndFrameworks, ...match.tailoredSkills.toolsAndFrameworks])),
      softSkills: Array.from(new Set([...next.skills.softSkills, ...match.tailoredSkills.softSkills]))
    };
  } else if (match.missingHardSkills && match.missingHardSkills.length > 0) {
    next.skills = {
      ...next.skills,
      hardSkills: Array.from(new Set([...next.skills.hardSkills, ...match.missingHardSkills]))
    };
  }

  // 4. Tailored Experience Bullets
  if (match.tailoredBullets && match.tailoredBullets.length > 0) {
    const updatedWork = next.workExperience.map((exp, expIdx) => {
      const matchForExp = match.tailoredBullets?.find(tb => tb.experienceIndex === expIdx);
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
}
function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
