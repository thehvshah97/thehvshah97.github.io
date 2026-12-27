export interface ExperienceItem {
  company: string;
  location: string;
  role: string;
  period: string;
  highlights: string[];
  tags: string[];
}

export interface ProjectItem {
  title: string;
  subtitle: string;
  date: string;
  metric: string;
  tech: string[];
  highlights: string[];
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

export const projects: ProjectItem[] = [
  {
    title: 'LogicAttack',
    subtitle: 'Adversarial Attacks using Propositional Logic',
    date: 'Aug 2023',
    metric: '90% attack success rate',
    tech: ['Python', 'Hugging Face'],
    highlights: [
      'Researched LLM vulnerabilities using propositional logic, identifying key weaknesses in RoBERTa, BERT (SNLI & MNLI), and FLAN-T5 models.',
      'Executed propositional logic-based adversarial attacks demonstrating a 90% attack success rate.',
    ],
  },
  {
    title: 'Reddit API Wrapper',
    subtitle: 'Data Querying & Real-Time Dashboard',
    date: 'Jul 2023',
    metric: 'Real-time tracking',
    tech: ['React', 'Django', 'Python'],
    highlights: [
      'Designed a React and Django dashboard for real-time tracking of global COVID-19 infections by integrating external APIs for up-to-date reporting.',
      'Engineered a wrapper simplifying data retrieval through structured querying by tags and custom criteria.',
    ],
  },
  {
    title: 'Neural Image Captioning',
    subtitle: 'Deep Learning for Social Media',
    date: 'May 2019',
    metric: '55.8 BLEU score',
    tech: ['TensorFlow', 'Python', 'PHP'],
    highlights: [
      'Implemented a Deep Recurrent Convolutional Neural Network with an LSTM RNN to identify image context and suggest captions integrable with four major social media platforms.',
      'Achieved a BLEU score of 55.8 on generated captions, equivalent to human-legible speech.',
    ],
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
