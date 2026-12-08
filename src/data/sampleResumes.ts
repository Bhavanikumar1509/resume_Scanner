import { ResumeData } from '../types';

export const SAMPLE_RESUMES: ResumeData[] = [
  {
    id: 'sample-software-engineer',
    title: 'Senior Software Engineer (ATS Optimized)',
    lastUpdated: '2026-07-30',
    templateId: 'classic-ats',
    personalInfo: {
      fullName: 'Alex Vance',
      jobTitle: 'Senior Software Engineer',
      email: 'alex.vance@example.com',
      phone: '+1 (555) 382-9102',
      location: 'San Francisco, CA',
      linkedin: 'linkedin.com/in/alexvance-dev',
      github: 'github.com/alexvance-dev',
      website: 'alexvance.dev',
    },
    summary: 'Results-oriented Senior Software Engineer with over 6 years of experience architecting distributed cloud systems, high-throughput microservices, and web applications. Proven track record of reducing system latency by 42% and driving engineering team efficiency through CI/CD pipeline automation.',
    workExperience: [
      {
        id: 'exp-1',
        company: 'CloudScale Technologies',
        position: 'Senior Software Engineer',
        location: 'San Francisco, CA',
        startDate: '03/2023',
        endDate: 'Present',
        isCurrent: true,
        bullets: [
          'Architected and deployed enterprise microservices in TypeScript, Node.js, and React serving 1.8M daily active users with 99.99% uptime.',
          'Optimized PostgreSQL query execution plans and Redis caching layer, reducing API latency by 42% across core user workflows.',
          'Spearheaded migration to Kubernetes on AWS (EKS), cutting cloud infrastructure costs by $115,000 annually.',
          'Mentored 5 junior engineers and introduced automated GitHub Actions workflows, accelerating deployment frequency from bi-weekly to daily.'
        ],
        technologies: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AWS EKS', 'Redis', 'Docker', 'GraphQL']
      },
      {
        id: 'exp-2',
        company: 'Apex Data Labs',
        position: 'Software Engineer',
        location: 'San Jose, CA',
        startDate: '06/2020',
        endDate: '02/2023',
        isCurrent: false,
        bullets: [
          'Engineered real-time data streaming pipeline handling over 100,000 events/sec using Apache Kafka and Python.',
          'Built responsive front-end dashboard with React, Redux, and Tailwind CSS for enterprise data analytics visualization.',
          'Refactored legacy REST endpoints to GraphQL, decreasing payload size by 35% and client load time by 600ms.'
        ],
        technologies: ['React', 'Python', 'Apache Kafka', 'GraphQL', 'Tailwind CSS', 'Docker']
      }
    ],
    education: [
      {
        id: 'edu-1',
        institution: 'University of California, Berkeley',
        degree: 'Bachelor of Science (B.S.)',
        fieldOfStudy: 'Computer Science',
        location: 'Berkeley, CA',
        startDate: '08/2016',
        endDate: '05/2020',
        gpa: '3.82 / 4.0',
        highlights: ['Dean\'s Honors List (6 consecutive semesters)', 'ACM Programming Club President']
      }
    ],
    skills: {
      hardSkills: [
        'TypeScript', 'JavaScript (ES6+)', 'Node.js', 'React.js', 'Python', 'GraphQL', 'RESTful API Design',
        'System Architecture', 'Database Optimization', 'Microservices Architecture', 'CI/CD Pipelines'
      ],
      softSkills: [
        'Technical Leadership', 'Cross-Functional Collaboration', 'Agile / Scrum', 'Mentorship', 'Problem Solving'
      ],
      toolsAndFrameworks: [
        'AWS (EKS, Lambda, S3)', 'Docker', 'Kubernetes', 'PostgreSQL', 'Redis', 'Apache Kafka', 'Git', 'GitHub Actions'
      ],
      languages: ['English (Native)', 'Spanish (Professional)']
    },
    certifications: [
      {
        id: 'cert-1',
        name: 'AWS Certified Solutions Architect – Associate',
        issuer: 'Amazon Web Services',
        date: '11/2023'
      }
    ],
    projects: [
      {
        id: 'proj-1',
        title: 'OpenPulse - Real-time Server Performance Monitor',
        role: 'Creator & Maintainer',
        link: 'github.com/alexvance-dev/openpulse',
        bullets: [
          'Built open-source telemetry dashboard in Node.js and React with over 1,200 GitHub stars.',
          'Integrated WebSockets and Prometheus metrics for sub-10ms system health alerts.'
        ],
        techStack: ['Node.js', 'React', 'Prometheus', 'WebSockets', 'Tailwind CSS']
      }
    ]
  },
  {
    id: 'sample-product-manager',
    title: 'Senior Product Manager',
    lastUpdated: '2026-07-28',
    templateId: 'modern-corporate',
    personalInfo: {
      fullName: 'Sarah Lin',
      jobTitle: 'Senior Product Manager',
      email: 'sarah.lin@example.com',
      phone: '+1 (555) 749-2041',
      location: 'New York, NY',
      linkedin: 'linkedin.com/in/sarahlin-pm',
      github: '',
      website: 'sarahlinpm.com',
    },
    summary: 'Data-driven Product Leader with 7+ years of experience launching B2B SaaS and consumer mobile products from 0 to 1. Track record of driving 38% YoY ARR growth and scaling active user retention through quantitative user research, OKR alignment, and roadmap prioritization.',
    workExperience: [
      {
        id: 'exp-1',
        company: 'Vanguard SaaS Solutions',
        position: 'Senior Product Manager',
        location: 'New York, NY',
        startDate: '01/2022',
        endDate: 'Present',
        isCurrent: true,
        bullets: [
          'Led cross-functional team of 14 engineers, designers, and data analysts to launch AI-driven automated onboarding flow, boosting conversion rate by 28%.',
          'Managed product lifecycle and quarterly OKRs for core enterprise tier, growing annual recurring revenue (ARR) from $12M to $16.5M in 18 months.',
          'Conducted 80+ customer discovery interviews and quantitative A/B experiments to redesign checkout funnel, cutting user churn by 14%.'
        ]
      },
      {
        id: 'exp-2',
        company: 'FlowMetrics Mobile',
        position: 'Product Manager',
        location: 'New York, NY',
        startDate: '08/2018',
        endDate: '12/2021',
        isCurrent: false,
        bullets: [
          'Owned product roadmap for iOS and Android mobile app with 500k+ MAU, prioritizing feature backlogs using RICE framework.',
          'Partnered with UX research and engineering to deliver dark mode and notification customization, improving 30-day retention by 19%.'
        ]
      }
    ],
    education: [
      {
        id: 'edu-1',
        institution: 'Columbia University',
        degree: 'Bachelor of Arts (B.A.)',
        fieldOfStudy: 'Economics & Psychology',
        location: 'New York, NY',
        startDate: '09/2014',
        endDate: '05/2018'
      }
    ],
    skills: {
      hardSkills: [
        'Product Strategy', 'Product Lifecycle Management', 'Roadmapping', 'A/B Testing', 'User Research',
        'Agile / Scrum Methodology', 'SQL Data Analysis', 'Wireframing', 'Go-To-Market (GTM) Strategy'
      ],
      softSkills: [
        'Executive Stakeholder Management', 'Cross-Functional Leadership', 'Conflict Resolution', 'Data-Informed Decision Making'
      ],
      toolsAndFrameworks: [
        'Jira', 'Confluence', 'Mixpanel', 'Amplitude', 'Figma', 'Productboard', 'SQL', 'Tableau'
      ],
      languages: ['English (Native)', 'Mandarin (Fluent)']
    },
    certifications: [
      {
        id: 'cert-1',
        name: 'Certified Scrum Product Owner (CSPO)',
        issuer: 'Scrum Alliance',
        date: '04/2021'
      }
    ],
    projects: []
  },
  {
    id: 'sample-mlops-engineer',
    title: 'AI/ML & MLOps Engineer (IIT / FAANG Tech ATS)',
    lastUpdated: '2026-07-30',
    templateId: 'faang-tech-ats',
    personalInfo: {
      fullName: 'Sai Lokesh Devathi',
      jobTitle: 'AI/ML, Generative AI & MLOps Engineer',
      email: 'devathilokesh2001@gmail.com',
      phone: '+91 9014552366',
      location: 'Bengaluru, India',
      linkedin: 'linkedin.com/in/sai-lokesh-devathi',
      github: 'github.com/lokeshdevathi',
      website: '',
    },
    summary: 'AI/ML, Generative AI, and MLOps Engineer with expertise in building and deploying scalable LLM pipelines, RAG systems, Agentic AI workflows, and production-grade AI solutions across diverse industries. Experienced in bridging the gap between ML research and real-world client deployments with a strong foundation for Forward Deployed Engineering roles.',
    workExperience: [
      {
        id: 'exp-ml-1',
        company: 'Chubb',
        position: 'MLOps Engineer (AI / ML)',
        location: 'Bengaluru, India',
        startDate: 'April 2025',
        endDate: 'Present',
        isCurrent: true,
        bullets: [
          'Built and deployed ML models across SIT, UAT, and Production on Databricks, leveraging a config-driven approach to dynamically adapt models and packages, and integrated MLflow experiment tracking to log metrics and artifacts across runs.',
          'Developed and deployed FastAPI services for AI/ML using Docker and Kubernetes (AKS) with Kustomize-based manifests, Cosmos DB for config storage, DNS certificates, and NSGs for secure deployments.',
          'Automated CI/CD pipelines for APIs and ML models, reducing manual effort by 40% and accelerating release cycles.',
          'Designed and productionized RAG pipelines using a config-driven architecture, enabling multi-source data ingestion, intelligent summarization, and seamless delivery of processed datasets into ADLS and Snowflake.',
          'Built an LLM-powered Invoice Fraud Detection pipeline with multi-step prompting and structured outputs, improving accuracy and significantly reducing false positives.',
          'Developed a Kafka service to publish real event payloads to Kafka topics, enabling end-to-end validation of the production pipeline.'
        ],
        technologies: ['Databricks', 'MLflow', 'FastAPI', 'Docker', 'Kubernetes (AKS)', 'Cosmos DB', 'RAG', 'ADLS', 'Snowflake', 'Kafka', 'CI/CD']
      },
      {
        id: 'exp-ml-2',
        company: 'Evertz',
        position: 'Software Engineer (Intern & Full-time)',
        location: 'Bengaluru, India',
        startDate: 'October 2022',
        endDate: 'April 2025',
        isCurrent: false,
        bullets: [
          'Implemented Machine Learning models for forecasting and recommendation systems using Python, SQL, and advanced statistical methods, improving decision-making accuracy.',
          'Developed responsive, high-performance Angular UIs and integrated REST APIs for scalable, real-time application features.',
          'Applied key ML techniques: Regression, Classification, Clustering to build end-to-end data pipelines and analytical workflows.',
          'Developed Deep Learning solutions using TensorFlow/Keras (CNNs, RNNs) and implemented OpenCV-based computer vision pipelines. Experimented with LLMs for advanced predictive and generative applications.'
        ],
        technologies: ['Python', 'SQL', 'Angular', 'REST APIs', 'TensorFlow', 'Keras', 'OpenCV', 'Scikit-learn']
      }
    ],
    education: [
      {
        id: 'edu-ml-1',
        institution: 'KL University',
        degree: 'MBA',
        fieldOfStudy: 'Data Science',
        location: 'India',
        startDate: '2023',
        endDate: '2025',
        gpa: 'CGPA : 8.7'
      },
      {
        id: 'edu-ml-2',
        institution: 'REVA University',
        degree: 'B.Tech',
        fieldOfStudy: 'Computer Science & Information Technology',
        location: 'India',
        startDate: '2019',
        endDate: '2023',
        gpa: 'CGPA : 9.16'
      }
    ],
    skills: {
      hardSkills: [
        'Python', 'SQL', 'Machine Learning', 'Deep Learning', 'MLOps', 'Angular'
      ],
      softSkills: [
        'Forward Deployed Engineering', 'ML System Design', 'Cross-Functional Collaboration'
      ],
      toolsAndFrameworks: [
        'LLMs', 'LangChain', 'LangGraph', 'Scikit-learn', 'Numpy', 'Pandas', 'TensorFlow', 'Hugging Face', 'FastAPI', 'Databricks', 'Docker', 'Kubernetes (AKS)', 'Azure ML', 'ADLS', 'Snowflake', 'Groq', 'OpenAI API', 'Git', 'Bitbucket', 'Jira'
      ],
      languages: ['English', 'Hindi', 'Telugu']
    },
    certifications: [
      {
        id: 'cert-ml-1',
        name: 'Azure',
        issuer: 'Microsoft',
        date: '2024'
      },
      {
        id: 'cert-ml-2',
        name: 'Python - Star Certification',
        issuer: 'Star Certification',
        date: '2023'
      },
      {
        id: 'cert-ml-3',
        name: 'Data Science',
        issuer: 'Scaler',
        date: '2023'
      },
      {
        id: 'cert-ml-4',
        name: 'Data Scientist',
        issuer: 'DataCamp',
        date: '2023'
      },
      {
        id: 'cert-ml-5',
        name: 'Tableau',
        issuer: 'DataCamp',
        date: '2023'
      }
    ],
    projects: [
      {
        id: 'proj-ml-1',
        title: 'ResearchAI - Multi-Agent Agentic AI System',
        role: 'Lead Architect',
        link: '',
        techStack: ['Python', 'FastAPI', 'Groq LLM', 'Docker'],
        bullets: [
          'Built production-ready multi-agent system with chain-of-thought reasoning, document retrieval, and self-critique with all test scenarios passing.',
          'Implemented intelligent caching, exponential backoff retry, and context optimization.'
        ]
      },
      {
        id: 'proj-ml-2',
        title: 'AI Image Recognition System',
        role: 'Creator',
        link: '',
        techStack: ['Python', 'TensorFlow', 'OpenCV', 'Pandas', 'Numpy'],
        bullets: [
          'Engineered a deep learning model achieving 97.75% accuracy in image classification through Transfer Learning with MobileNetV2.',
          'Involved data preprocessing and real-time prediction using CNN, Streamlit, and Docker.'
        ]
      },
      {
        id: 'proj-ml-3',
        title: 'Machine Learning-Driven Credit Card Fraud Detection',
        role: 'Developer',
        link: '',
        techStack: ['Gradient Boosting', 'RandomizedSearchCV'],
        bullets: [
          'Developed a fraud detection model with Gradient Boosting, achieving 94.42% accuracy, 95.79% precision, and 99.15% ROC-AUC.',
          'Optimized with RandomizedSearchCV and handling class imbalance to reduce false negatives.'
        ]
      }
    ]
  }
];

export const SAMPLE_JOB_DESCRIPTIONS = [
  {
    id: 'jd-sr-frontend',
    title: 'Senior Fullstack Engineer',
    company: 'FinTech Innovations Inc.',
    description: `We are looking for a Senior Software Engineer to join our high-growth platform team.

Key Responsibilities:
- Design, build, and maintain scalable web applications and microservices using TypeScript, React, and Node.js.
- Optimize database queries (PostgreSQL/Redis) for low latency and high availability.
- Work closely with DevOps to deploy microservices on AWS (EKS / Lambda) using Docker and Kubernetes.
- Drive frontend performance improvements, web vitals, and unit/integration testing (Jest, Cypress).
- Collaborate in an Agile/Scrum environment with cross-functional product managers and designers.

Required Hard Skills & Qualifications:
- 5+ years of production experience with TypeScript, React, Node.js, and RESTful/GraphQL APIs.
- Deep experience with PostgreSQL, Redis, Docker, and AWS cloud infrastructure.
- Demonstrated experience in CI/CD pipeline automation and Kubernetes orchestration.
- Bachelor's degree in Computer Science, Software Engineering, or equivalent experience.
- Strong problem-solving, system design, and technical communication skills.`
  },
  {
    id: 'jd-ai-ml',
    title: 'AI / Machine Learning Engineer',
    company: 'Nexus Intelligence Labs',
    description: `Seeking an AI / Machine Learning Engineer to design and deploy LLM applications and predictive intelligence pipelines.

Key Responsibilities:
- Build production-ready multi-agent systems and fine-tune Large Language Models (LLMs) with PyTorch and Python.
- Develop low-latency inference APIs with FastAPI and Docker on AWS or GCP.
- Implement Retrieval-Augmented Generation (RAG) using vector databases (Pinecone, Milvus) and LangChain.
- Monitor model drift and performance metrics using MLflow and Prometheus.
- Collaborate with software engineers to integrate AI models into high-throughput web applications.

Required Qualifications:
- 4+ years of hands-on experience in Machine Learning, Deep Learning, and NLP.
- Strong proficiency in Python, PyTorch, TensorFlow, Scikit-Learn, and FastAPI.
- Experience with Docker, Kubernetes, CI/CD, and vector search architectures.
- MS or BS in Computer Science, Data Science, or related engineering discipline.`
  },
  {
    id: 'jd-devops-cloud',
    title: 'Cloud & DevOps Architect',
    company: 'Apex Infrastructure Group',
    description: `We are hiring a Cloud & DevOps Architect to scale enterprise multi-region cloud infrastructure.

Responsibilities:
- Architect and manage Kubernetes (EKS) clusters, Helm charts, and Terraform infrastructure as code (IaC).
- Build automated, secure CI/CD pipelines with GitHub Actions and GitLab CI.
- Optimize cloud expenditures on AWS and GCP, reducing compute and egress overhead.
- Establish comprehensive observability using Prometheus, Grafana, and Datadog for 99.99% availability.
- Enforce Zero Trust security, IAM role least privilege, and container security scanning.

Requirements:
- 5+ years specializing in Cloud Architecture (AWS, Azure, or GCP) and Docker/Kubernetes.
- Expert-level Terraform, Linux, Bash, and Python scripting skills.
- Proven track record implementing microservices infrastructure and distributed system monitoring.`
  },
  {
    id: 'jd-lead-pm',
    title: 'Lead Product Manager',
    company: 'CloudScale Enterprises',
    description: `Seeking a Lead Product Manager to drive product strategy and execution for our core B2B SaaS platform.

Responsibilities:
- Define product roadmaps, quarterly OKRs, and go-to-market strategies aligned with revenue targets.
- Conduct quantitative cohort analysis using Mixpanel/Amplitude and qualitative customer discovery interviews.
- Lead cross-functional engineering and UX teams using Agile frameworks (Jira, RICE prioritization).
- Analyze churn metrics, customer acquisition costs (CAC), and lifetime value (LTV) to optimize conversion funnels.

Qualifications:
- 6+ years in Product Management for B2B SaaS platforms.
- Proven expertise with SQL data extraction, Mixpanel, Jira, and Figma wireframing.
- CSPO or Agile Certification preferred. Strong executive presentation skills.`
  }
];
