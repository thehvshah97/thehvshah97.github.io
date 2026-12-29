export interface ExperienceItem {
  company: string;
  location: string;
  role: string;
  period: string;
  highlights: string[];
  tags: string[];
}

export type ProjectCategory = 'Systems & Cloud' | 'Full-Stack' | 'AI & ML' | 'Tooling & CS';

export interface ProjectItem {
  slug: string;
  title: string;
  subtitle: string;
  date: string;
  metric: string;
  category: ProjectCategory;
  tech: string[];
  highlights: string[];
  githubUrl: string;
  liveUrl?: string;
  blogSlug?: string;
  image?: string;
  imageAlt?: string;
  featured?: boolean;
}

export interface EducationItem {
  degree: string;
  school: string;
  location: string;
  period: string;
  scoreLabel: string;
  score: string;
  coursework: string[];
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export const profile = {
  name: 'Harshit Viren Shah',
  shortName: 'Harshit Shah',
  monogram: 'HS',
  role: 'Software Engineer',
  headline: 'Cloud Infrastructure, Distributed Systems & Applied AI',
  location: 'India',
  email: 'hvshah97@gmail.com',
  linkedin: 'https://www.linkedin.com/in/hvshah97/',
  github: 'https://github.com/thehvshah97',
  siteUrl: 'https://thehvshah97.github.io',
  tagline:
    'I build reliable, cost-efficient cloud systems, low-latency backend services, and automated AI-driven engineering workflows.',
  about: [
    'I am a Software Engineer at Cimpress in India, working across cloud infrastructure, distributed backend services, and AI-assisted developer tooling. My recent work has focused on migrating legacy workloads to Linux cloud infrastructure, eliminating AWS data-transfer bottlenecks, engineering sub-10ms caching layers, and enabling risk-free production rollouts through traffic shadowing.',
    'Before Cimpress, I built AWS-backed web systems, an NLP chatbot, and a mentor-mentee matching engine at Arizona State University, and earlier spent three years at WTW engineering RESTful integration layers, Elasticsearch search indices, and parallel cloud provisioning across enterprise applications.',
    'I hold an M.S. in Computer Science from Arizona State University (3.93/4.0) and a B.Tech. in Computer Engineering from the University of Mumbai.',
  ],
  quickFacts: [
    { label: 'Current Role', value: 'Software Engineer @ Cimpress' },
    { label: 'Location', value: 'India' },
    { label: 'Education', value: 'M.S. CS, Arizona State University' },
    { label: 'Focus Areas', value: 'Cloud, Backend, Automation & AI' },
  ],
  metrics: [
    { value: '$600K+', label: 'Annual cloud & NAT cost savings' },
    { value: '<10ms', label: 'Latency cut down from 100ms' },
    { value: '12,500+', label: 'Person-hours saved via automation' },
    { value: '3.93/4.0', label: 'M.S. Computer Science GPA @ ASU' },
  ],
  certifications: [
    'ISTQB Certified Tester Foundation Level',
    'Microsoft Azure AZ-900',
  ],
};

export const experience: ExperienceItem[] = [
  {
    company: 'Cimpress',
    location: 'India',
    role: 'Software Engineer',
    period: 'Sep 2025 – Present',
    highlights: [
      'Migrated legacy services to Linux-based cloud infrastructure, optimizing resource utilization, improving response times, and reducing annual operational costs by $500,000.',
      'Designed an AWS S3 storage solution that eliminated data transfer bottlenecks and reduced NAT gateway charges by $100,000.',
      'Reduced system latency from 100ms to under 10ms by engineering a scalable key-value caching service using Amazon ElastiCache.',
      'Designed and deployed an asynchronous traffic-shadowing service to mirror live production traffic to new service versions via configurable percentage-based routing, enabling risk-free dark launches and zero-downtime rollouts.',
      'Built a fully automated AI-driven development pipeline integrating Jira, code generation agents, and CI/CD pipelines to automate task decomposition, code authoring, and dev environment deployment.',
    ],
    tags: ['AWS', 'S3', 'ElastiCache', 'Linux', 'Traffic Shadowing', 'CI/CD', 'AI Agents'],
  },
  {
    company: 'Arizona State University',
    location: 'USA',
    role: 'Software Engineer',
    period: 'Jul 2024 – Jul 2025',
    highlights: [
      'Architected and deployed a scalable web application on AWS, leveraging EC2 instances for the application server.',
      'Developed and implemented an AI-powered chatbot using Natural Language Processing (NLP), pattern matching, and intent classification to improve user query responses.',
      'Built an algorithm-driven matching system considering career aspirations, personal interests, and professional development goals for more effective mentor-mentee pairings.',
    ],
    tags: ['AWS EC2', 'NLP', 'Chatbot', 'Algorithms'],
  },
  {
    company: 'WTW',
    location: 'India',
    role: 'Software Engineer',
    period: 'Jul 2019 – Jul 2022',
    highlights: [
      'Spearheaded an Angular interface powered by Azure orchestrators for real-time application updates, eliminating manual processes, boosting operational efficiency by 40%, and reducing response times.',
      'Architected a unified integration layer through RESTful API services, consolidating siloed applications to improve interoperability and cut operational costs by 25%.',
      'Engineered and maintained Elasticsearch indices storing over 500,000 client records for rapid retrieval by name, contact details, and custom attributes.',
      'Developed an automated onboarding system across 12 applications using Java and Azure Functions, enabling asynchronous parallel provisioning for 2,500+ clients and saving 12,500+ person-hours.',
    ],
    tags: ['Java', 'Angular', 'Azure Functions', 'REST APIs', 'Elasticsearch'],
  },
];

export const projectCategories: ProjectCategory[] = [
  'Systems & Cloud',
  'Full-Stack',
  'AI & ML',
  'Tooling & CS',
];

export const projects: ProjectItem[] = [
  {
    slug: 'msgbridge',
    title: 'msgbridge',
    subtitle: 'Any-to-Any Message Bridge in Go',
    date: 'Dec 2026',
    metric: 'N+M plugins',
    category: 'Systems & Cloud',
    tech: ['Go', 'Kafka', 'AWS SQS', 'LocalStack', 'Docker'],
    highlights: [
      'Replaces N×M broker glue scripts with a single canonical core.Message envelope and zero-dependency core/ package.',
      'Ships Kafka (franz-go, manual offset commit on Ack), AWS SQS (Delete on Ack), file/JSONL, stdin, and stdout connectors with late-bound JSON config.',
      'Adds optional retries with equal-jitter backoff, DLQ routing with diagnostic headers, bounded worker concurrency, and graceful drain on shutdown.',
    ],
    githubUrl: 'https://github.com/thehvshah97/msgbridge',
    blogSlug: 'building-msgbridge',
    featured: true,
  },
  {
    slug: 'agentic-coding-skills',
    title: 'agentic-coding-skills',
    subtitle: 'Portable SKILL.md Workflows for AI Coding Agents',
    date: 'Dec 2026',
    metric: '14 skills',
    category: 'Tooling & CS',
    tech: ['Markdown', 'Shell', 'GitHub Actions', 'AI Agents'],
    highlights: [
      'Curated 14 modular engineering workflows (code review, PR authoring, systematic debugging, TDD, architecture planning, security audit, job tailoring, UML class diagrams, and more) in the portable SKILL.md format.',
      'Works across Antigravity, Claude Code, OpenAI Codex, and Cursor with CI validation.',
    ],
    githubUrl: 'https://github.com/thehvshah97/agentic-coding-skills',
    blogSlug: 'agentic-coding-skills',
    featured: true,
  },
  {
    slug: 'jobfit',
    title: 'jobfit',
    subtitle: 'Local-First, Zero-Hallucination Job Tailoring CLI',
    date: 'Dec 2026',
    metric: 'ID-grounded CLI',
    category: 'AI & ML',
    tech: ['Python 3.11+', 'Typer', 'Pydantic', 'Typst', 'pytest'],
    highlights: [
      'Maintains one master experience.yaml bank and selects only validated IDs to tailor resumes, cover letters, cold emails, and honest skill-gap reports with zero hallucination.',
      'Searches public Greenhouse, Lever, and Ashby ATS feeds (plus optional Adzuna/SerpApi) with India-ready city aliases, offline local matching or BYOK LLMs, and optional 1-page Typst PDF auto-fit.',
    ],
    githubUrl: 'https://github.com/thehvshah97/jobfit',
  },
  {
    slug: 'uml-class-studio',
    title: 'UML Class Studio',
    subtitle: 'Interactive UML Class Diagram Editor & Code Generator',
    date: 'Dec 2026',
    metric: 'Java + TS codegen',
    category: 'Tooling & CS',
    tech: ['React 19', 'TypeScript', 'Vite', 'SVG', 'Vitest'],
    highlights: [
      'Browser-based SVG editor for classes, abstract classes, and interfaces with edge-clipped association, inheritance, composition, and aggregation links (including self-loops).',
      'Live Java and TypeScript skeleton generation via Chain of Responsibility, plus Singleton/Observer state with undo/redo, JSON and legacy CSV import/export, and SVG/2× PNG export.',
    ],
    githubUrl: 'https://github.com/thehvshah97/uml-class-studio',
  },
  {
    slug: 'logicattack',
    title: 'LogicAttack',
    subtitle: 'Adversarial NLI Attacks via Propositional Logic',
    date: 'Mar 2024',
    metric: '90% attack success',
    category: 'AI & ML',
    tech: ['Python', 'Hugging Face', 'RoBERTa', 'NLP'],
    highlights: [
      'Generates adversarial NLI premise–hypothesis pairs using 9 + 2 propositional logic templates (Modus Tollens, Dilemma, Disjunction, Conjunction) across FLAN and SNLI datasets.',
      'Includes a zero-dependency pure-Python rule engine, unit tests, and RoBERTa-large SNLI evaluation notebooks (6,736 processed SNLI rows).',
    ],
    githubUrl: 'https://github.com/thehvshah97/LogicAttack',
    featured: true,
  },
  {
    slug: 'uml-class-studio',
    title: 'uml-class-studio',
    subtitle: 'Interactive UML Class Diagram Editor & Live Code Generator',
    date: 'Dec 2026',
    metric: 'Java + TS',
    category: 'Tooling & CS',
    tech: ['TypeScript', 'React', 'Vite', 'SVG', 'Vitest'],
    highlights: [
      'Browser-based UML class diagram editor with drag-and-drop, snap-to-grid, pan/zoom, self-relationships, undo/redo, light/dark themes, and SVG/PNG export.',
      'Rebuilds classic GoF patterns (Singleton, Observer, Decorator, Chain of Responsibility) for live Java & TypeScript code generation, JSON persistence, and legacy CSV import.',
    ],
    githubUrl: 'https://github.com/thehvshah97/uml-class-studio',
    liveUrl: 'https://thehvshah97.github.io/uml-class-studio/',
  },
  {
    slug: 'design-patterns',
    title: 'Design-Patterns',
    subtitle: 'Complete GoF + Architectural Patterns Catalog in Java 21',
    date: 'Dec 2026',
    metric: '25 patterns',
    category: 'Tooling & CS',
    tech: ['Java 21', 'Maven', 'JUnit 5', 'CLI'],
    highlights: [
      'Implements all 23 Gang of Four patterns plus Blackboard and MVC in cohesive UML-editor and classroom domains.',
      'Includes an interactive CLI runner (--list, --all, --category, <pattern>) and JUnit 5 test coverage for every pattern.',
    ],
    githubUrl: 'https://github.com/thehvshah97/Design-Patterns',
    blogSlug: 'design-patterns-catalog-java',
  },
  {
    slug: 'reddit-api',
    title: 'RedditApi',
    subtitle: 'Java 17 & Spring Boot 3.2 OAuth2 Client Wrapper',
    date: 'Mar 2024',
    metric: '3 OAuth2 flows',
    category: 'Systems & Cloud',
    tech: ['Java 17', 'Spring Boot 3.2', 'OAuth2', 'Maven', 'REST'],
    highlights: [
      'Supports PASSWORD, CLIENT_CREDENTIALS, and AUTHORIZATION_CODE OAuth2 flows with thread-safe token caching and automatic 401 retry.',
      'Usable as either a standalone Java client (RedditClient.builder()) or an auto-configured Spring Boot REST service across 6 domain clients.',
    ],
    githubUrl: 'https://github.com/thehvshah97/RedditApi',
  },
  {
    slug: 'covid-api',
    title: 'Covid-API',
    subtitle: 'Stateless FastAPI Backend for US COVID-19 Data',
    date: 'May 2023',
    metric: 'FastAPI v2',
    category: 'Systems & Cloud',
    tech: ['Python 3.11', 'FastAPI', 'Pydantic v2', 'httpx', 'pytest'],
    highlights: [
      'Revamped from Django to a typed, async FastAPI v2 service serving historical COVID Tracking Project metrics with exponential-backoff retries.',
      'Features a bounded LRU TTL cache, consistent error envelopes, configurable CORS, and automated tests.',
    ],
    githubUrl: 'https://github.com/thehvshah97/Covid-API',
  },
  {
    slug: 'covid-tracker',
    title: 'Covid-Tracker',
    subtitle: 'Interactive Angular 16 Analytics Dashboard',
    date: 'May 2023',
    metric: 'Angular 16',
    category: 'Full-Stack',
    tech: ['Angular 16', 'TypeScript', 'Chart.js', 'REST API'],
    highlights: [
      'Pairs with Covid-API to visualize US state KPIs, 7-day rolling averages, side-by-side state comparisons, and sortable reporting tables.',
      'Supports custom date ranges, surge presets, debounced state search, live API status checks, and CSV export.',
    ],
    githubUrl: 'https://github.com/thehvshah97/Covid-Tracker',
    image: '/images/projects/covid-tracker-dashboard.jpg',
    imageAlt: 'COVID-19 Data Dashboard preview showing state KPI cards and Chart.js time-series visualization',
  },
  {
    slug: 'backpacker',
    title: 'BackPacker',
    subtitle: 'Adventure Travel Booking Platform',
    date: 'Sep 2022',
    metric: 'PHP 8.3 + Docker',
    category: 'Full-Stack',
    tech: ['PHP 8.3', 'MySQL 8', 'PDO', 'Docker Compose', 'CSS'],
    highlights: [
      'Modernized from legacy flat-file PHP into a repository-patterned PHP 8.3 + MySQL 8 (PDO) web app with Docker Compose, CSRF protection, and bcrypt auth.',
      'Features an editorial Trail Guide UI, interactive region spotlight, marketplace filtering, ticket-style booking history, and an admin console.',
    ],
    githubUrl: 'https://github.com/thehvshah97/BackPacker',
    image: '/images/projects/backpacker-home.jpg',
    imageAlt: 'BackPacker adventure travel booking platform home page with Editorial Bento Trail Guide UI',
  },
  {
    slug: 'caption-generator',
    title: 'CaptionGenerator',
    subtitle: 'End-to-End Image Captioning Studio (VGG16 + LSTM)',
    date: 'Feb 2021',
    metric: '0.560 BLEU-1',
    category: 'AI & ML',
    tech: ['Python', 'TensorFlow', 'Keras', 'VGG16', 'Streamlit'],
    highlights: [
      'Trains a 5.53M-parameter VGG16 + LSTM merge decoder on Flickr8k (peak 0.5598 BLEU-1 / 0.3016 BLEU-2 on the 1,000-image test split).',
      'Packaged with a CLI, modular src/ package, quote & hashtag enrichment, and a Streamlit studio UI with offline preview mode.',
    ],
    githubUrl: 'https://github.com/thehvshah97/CaptionGenerator',
  },
  {
    slug: 'leetcode',
    title: 'Leetcode',
    subtitle: 'Algorithmic Solutions & Complexity Trade-Offs',
    date: 'Sep 2022',
    metric: '121 solutions',
    category: 'Tooling & CS',
    tech: ['Python 3.11', 'Algorithms', 'unittest', 'GitHub Actions'],
    highlights: [
      '121 zero-dependency Python solution modules grouped across 19 algorithmic topics, including 41 dynamic programming problems.',
      'Compares recursion, memoization, tabulation, and space-optimized variants with unittest/pytest checks and CI.',
    ],
    githubUrl: 'https://github.com/thehvshah97/Leetcode',
  },
];

export const education: EducationItem[] = [
  {
    degree: 'Master of Science, Computer Science',
    school: 'Arizona State University',
    location: 'Tempe, AZ',
    period: 'May 2024',
    scoreLabel: 'GPA',
    score: '3.93 / 4.0',
    coursework: [
      'Software Design',
      'Software Verification and Testing',
      'Data Mining',
      'Data Visualization',
      'Semantic Web Mining',
    ],
  },
  {
    degree: 'Bachelor of Technology, Computer Engineering',
    school: 'University of Mumbai',
    location: 'India',
    period: 'Jun 2019',
    scoreLabel: 'CGPA',
    score: '8.22 / 10.0',
    coursework: [
      'Analysis of Algorithms',
      'Database Management Systems',
      'Data Mining',
      'Operating Systems',
      'Cloud Computing',
    ],
  },
];

export const skills: SkillGroup[] = [
  {
    category: 'Languages',
    items: ['Java', 'Python', 'TypeScript', 'JavaScript', 'C', 'C++', 'C#', 'SQL', 'R', 'Scala'],
  },
  {
    category: 'Frameworks & Data',
    items: ['React', 'Angular', 'Node.js', 'Spring', 'Django', 'Spark', 'Airflow', 'BigQuery', 'Selenium', 'Puppeteer'],
  },
  {
    category: 'Datastores',
    items: ['MySQL', 'SQL Server', 'MongoDB', 'DynamoDB', 'Elasticsearch', 'Azure Data Lake', 'Hive'],
  },
  {
    category: 'Tools & Platforms',
    items: ['Git', 'Docker', 'Jenkins', 'Kafka', 'Shell', 'JMeter', 'SharePoint', 'Salesforce'],
  },
];
