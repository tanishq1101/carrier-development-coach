/**
 * Skills and roles. Everything that compares a person with a job goes through here,
 * so a resume, a listing and a target role always speak the same vocabulary.
 */

export type SkillCategory =
  | "Languages"
  | "Frontend"
  | "Backend"
  | "Data"
  | "AI"
  | "Cloud"
  | "Quality"
  | "Security"
  | "Mobile"
  | "Design"
  | "Product"
  | "Marketing"
  | "Finance"
  | "Operations"
  | "People"
  | "Health"
  | "Engineering"
  | "Office"
  | "Soft skills";

export type Skill = {
  name: string;
  category: SkillCategory;
  /** Other spellings. One with a capital letter in it only matches with the same capitals. */
  aliases: string[];
  /**
   * The name is also an everyday word or letter. "list" counts it only between list separators.
   * "capital" also counts it mid-sentence when capitalised, as in "strong React skills".
   */
  ambiguous?: "list" | "capital";
  /** Rough hours from beginner to being able to use it on a small project. */
  hours: number;
  /** Official or long-standing free material. Left out when there isn't an obvious one. */
  learn?: string;
};

// name | aliases | hours | learning link | l = ambiguous outside lists, m = ambiguous unless capitalised mid-sentence
const RAW: Record<SkillCategory, string[]> = {
  Languages: [
    "JavaScript|java script,ecmascript,es6|40|https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
    "TypeScript|type script|20|https://www.typescriptlang.org/docs/handbook/intro.html",
    "Python|python3|40|https://docs.python.org/3/tutorial/",
    "Java|java 8,java 11,java 17,core java|60|https://dev.java/learn/",
    "C++|cpp,c plus plus|70|https://www.learncpp.com/",
    "C#|csharp,c sharp|50|https://learn.microsoft.com/en-us/dotnet/csharp/",
    "C|c programming,c language|60||l",
    "Go|golang|30|https://go.dev/tour/|m",
    "Rust|rust lang|60|https://doc.rust-lang.org/book/|m",
    "PHP||35|https://www.php.net/manual/en/",
    "Ruby||35|https://www.ruby-lang.org/en/documentation/",
    "Kotlin||30|https://kotlinlang.org/docs/home.html",
    "Swift||40|https://docs.swift.org/swift-book/|m",
    "Scala||50|https://docs.scala-lang.org/",
    "R|r programming,rstudio|35|https://cran.r-project.org/manuals.html|l",
    "SQL|structured query language,t-sql,pl/sql|20|https://www.postgresql.org/docs/current/tutorial.html",
    "Bash|shell scripting,shell script|12|https://www.gnu.org/software/bash/manual/",
  ],
  Frontend: [
    "HTML|html5|10|https://developer.mozilla.org/en-US/docs/Learn_web_development",
    "CSS|css3|20|https://developer.mozilla.org/en-US/docs/Web/CSS",
    "React|react.js,reactjs|35|https://react.dev/learn|m",
    "Next.js|nextjs,next js|20|https://nextjs.org/docs",
    "Vue|vue.js,vuejs|30|https://vuejs.org/guide/introduction.html",
    "Angular|angularjs,angular.js|40|https://angular.dev/overview",
    "Svelte|sveltekit|20|https://svelte.dev/docs",
    "Redux|redux toolkit|12|https://redux.js.org/introduction/getting-started",
    "Tailwind CSS|tailwind,tailwindcss|8|https://tailwindcss.com/docs",
    "Sass|scss|6|https://sass-lang.com/guide/",
    "Webpack|vite,rollup|8|https://vite.dev/guide/",
    "Web Accessibility|accessibility,wcag,a11y,aria|15|https://www.w3.org/WAI/fundamentals/",
    "Web Performance|core web vitals,lighthouse|12|https://web.dev/learn/performance",
    "Three.js|threejs,webgl|40|https://threejs.org/manual/",
    "Responsive Design|responsive web design,mobile-first|8|https://web.dev/learn/design",
  ],
  Backend: [
    "Node.js|nodejs,node js|25|https://nodejs.org/en/learn",
    "Express|express.js,expressjs|10|https://expressjs.com/|l",
    "NestJS|nest.js|20|https://docs.nestjs.com/",
    "Django|django rest framework|30|https://docs.djangoproject.com/en/stable/intro/tutorial01/",
    "Flask||12|https://flask.palletsprojects.com/en/stable/",
    "FastAPI|fast api|12|https://fastapi.tiangolo.com/tutorial/",
    "Spring Boot|spring framework,springboot,spring mvc|40|https://spring.io/guides",
    ".NET|dotnet,asp.net,.net core|40|https://learn.microsoft.com/en-us/dotnet/",
    "Laravel||30|https://laravel.com/docs",
    "Ruby on Rails|rails|40|https://guides.rubyonrails.org/",
    "REST APIs|rest api,rest apis,restful api,restful apis,restful services,restful web services,RESTful,REST|10",
    "GraphQL|graph ql|15|https://graphql.org/learn/",
    "gRPC|protobuf,protocol buffers|15|https://grpc.io/docs/",
    "Microservices|micro services,microservice|30",
    "WebSockets|websocket,socket.io|8|https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API",
    "Kafka|apache kafka|25|https://kafka.apache.org/documentation/",
    "RabbitMQ|rabbit mq|12|https://www.rabbitmq.com/tutorials",
    "System Design|distributed systems,scalable systems,software architecture|60",
    "Object-Oriented Design|oop,object oriented programming,object-oriented programming,design patterns|25",
    "Data Structures and Algorithms|data structures,algorithms,dsa|80",
    "PostgreSQL|postgres,psql|15|https://www.postgresql.org/docs/current/tutorial.html",
    "MySQL|mariadb|15|https://dev.mysql.com/doc/",
    "MongoDB|mongo,mongoose|15|https://www.mongodb.com/docs/",
    "Redis||8|https://redis.io/docs/latest/",
    "Elasticsearch|elastic search,opensearch,ELK|20|https://www.elastic.co/docs",
    "NoSQL|no-sql,dynamodb,cassandra|12",
    "Prisma|drizzle,typeorm,sequelize|8|https://www.prisma.io/docs",
    "Firebase|firestore|12|https://firebase.google.com/docs",
  ],
  Data: [
    "Pandas||15|https://pandas.pydata.org/docs/getting_started/index.html",
    "NumPy||8|https://numpy.org/doc/stable/user/absolute_beginners.html",
    "Excel|microsoft excel,ms excel,advanced excel,google sheets,spreadsheets|15||m",
    "Power BI|powerbi,dax|20|https://learn.microsoft.com/en-us/power-bi/",
    "Tableau||20|https://www.tableau.com/learn/training",
    "Looker|looker studio,lookml|12",
    "Data Visualization|data visualisation,dashboards,dashboarding,matplotlib,seaborn|15",
    "Statistics|statistical analysis,hypothesis testing,probability|50",
    "A/B Testing|ab testing,a/b test,experimentation|15",
    "Data Modeling|data modelling,dimensional modeling,star schema|20",
    "Data Cleaning|data wrangling,data preparation|10",
    "ETL|elt,data pipelines,data pipeline|25",
    "Apache Spark|Spark,pyspark|30|https://spark.apache.org/docs/latest/",
    "Airflow|apache airflow|15|https://airflow.apache.org/docs/",
    "dbt|data build tool|12|https://docs.getdbt.com/",
    "Snowflake||15|https://docs.snowflake.com/",
    "BigQuery|big query|10|https://cloud.google.com/bigquery/docs",
    "Data Warehousing|data warehouse,redshift|25",
    "Google Analytics|ga4|10|https://support.google.com/analytics",
  ],
  AI: [
    "Machine Learning|ML,supervised learning,predictive modeling,predictive modelling|80|https://developers.google.com/machine-learning/crash-course",
    "Deep Learning|neural networks,CNN,RNN,transformers|80|https://d2l.ai/",
    "TensorFlow|tensor flow,keras|40|https://www.tensorflow.org/tutorials",
    "PyTorch|torch|40|https://docs.pytorch.org/tutorials/",
    "Scikit-learn|sklearn,scikit learn|20|https://scikit-learn.org/stable/user_guide.html",
    "NLP|natural language processing,spacy|40",
    "Computer Vision|opencv,image processing|40",
    "Large Language Models|llm,llms,generative ai,gen ai,genai,langchain|30",
    "RAG|retrieval augmented generation,retrieval-augmented generation,vector database,vector databases|15",
    "Prompt Engineering|prompt design|8",
    "MLOps|ml ops,mlflow,model deployment|40",
  ],
  Cloud: [
    "AWS|amazon web services,ec2,s3,aws lambda|50|https://docs.aws.amazon.com/",
    "Azure|microsoft azure|50|https://learn.microsoft.com/en-us/azure/",
    "Google Cloud|gcp,google cloud platform|50|https://cloud.google.com/docs",
    "Docker|containerization,containerisation|15|https://docs.docker.com/get-started/",
    "Kubernetes|k8s,Helm,EKS,GKE|40|https://kubernetes.io/docs/tutorials/",
    "Terraform|infrastructure as code,iac|20|https://developer.hashicorp.com/terraform/tutorials",
    "Ansible|Puppet|15|https://docs.ansible.com/",
    "CI/CD|ci cd,continuous integration,continuous delivery,github actions,gitlab ci,jenkins|15|https://docs.github.com/en/actions",
    "Linux|unix,ubuntu|25|https://linuxjourney.com/",
    "Networking|tcp/ip,dns,network protocols|30",
    "Observability|prometheus,grafana,datadog,monitoring and alerting|20|https://prometheus.io/docs/introduction/overview/",
    "Serverless|cloud functions|12",
    "Site Reliability|sre,site reliability engineering,incident response|40|https://sre.google/books/",
    "Vercel|netlify|3|https://vercel.com/docs",
  ],
  Quality: [
    "Git|github,gitlab,version control|8|https://git-scm.com/book/en/v2",
    "Unit Testing|jest,vitest,junit,pytest,mocha|15",
    "Test Automation|automation testing,test automation,qa automation,automated testing|30",
    "Cypress||10|https://docs.cypress.io/",
    "Playwright||10|https://playwright.dev/docs/intro",
    "Selenium|selenium webdriver|20|https://www.selenium.dev/documentation/",
    "Manual Testing|test cases,test plans,regression testing,exploratory testing|15",
    "API Testing|postman|8|https://learning.postman.com/",
    "Performance Testing|load testing,jmeter,k6|12",
    "Code Review|code reviews|5",
    "Debugging|troubleshooting|10",
    "Agile|scrum,kanban,sprint planning|6|https://scrumguides.org/",
    "Jira|confluence|3",
  ],
  Security: [
    "Network Security|firewalls,firewall,ids/ips|40",
    "Application Security|appsec,secure coding,owasp|30|https://owasp.org/www-project-top-ten/",
    "Penetration Testing|pentesting,pen testing,ethical hacking,burp suite,metasploit|80|https://portswigger.net/web-security",
    "SIEM|splunk,security monitoring,SOC analyst|25",
    "Threat Modeling|threat modelling,threat intelligence|15",
    "Vulnerability Management|vulnerability assessment,nessus|15",
    "Identity and Access Management|IAM,oauth,SSO|15",
    "Cryptography|encryption|30",
    "Security Compliance|iso 27001,soc 2,nist,gdpr|25",
  ],
  Mobile: [
    "Android|android sdk,jetpack compose,android studio|60|https://developer.android.com/courses",
    "iOS|swiftui,uikit,xcode|60|https://developer.apple.com/tutorials/swiftui",
    "React Native|react-native,Expo|30|https://reactnative.dev/docs/getting-started",
    "Flutter|dart|35|https://docs.flutter.dev/",
    "App Store Release|google play,app store connect|6",
  ],
  Design: [
    "Figma||12|https://help.figma.com/",
    "UI Design|user interface design,visual design,interface design|40",
    "UX Design|user experience design,user experience,ui/ux,ux/ui|40",
    "User Research|usability testing,user interviews,ux research|25",
    "Wireframing|wireframes,prototyping,prototypes|10",
    "Design Systems|design system,component library|20",
    "Interaction Design|micro-interactions,motion design|25",
    "Typography||15",
    "Photoshop|adobe photoshop,illustrator,adobe illustrator,adobe creative suite,creative cloud|25",
    "Video Editing|premiere pro,after effects,final cut|30",
    "Branding|brand identity,brand guidelines|20",
    "Information Architecture|user flows,journey mapping|10",
  ],
  Product: [
    "Product Strategy|product vision,go-to-market,go to market|30",
    "Roadmapping|product roadmap,roadmaps|10",
    "Requirements Writing|prd,prds,user stories,requirements gathering,brd|12",
    "Prioritization|prioritisation,backlog management,backlog|8",
    "Product Analytics|mixpanel,Amplitude,product metrics|15",
    "Stakeholder Management|stakeholder communication,stakeholders|10",
    "Market Research|competitive analysis,competitor analysis|12",
    "Business Analysis|process mapping,gap analysis,business requirements|20",
    "Project Management|project planning,pmp,project delivery|25",
    "Risk Management|risk assessment,risk mitigation|15",
  ],
  Marketing: [
    "SEO|search engine optimization,search engine optimisation|25|https://developers.google.com/search/docs/fundamentals/seo-starter-guide",
    "Content Marketing|content strategy,blogging|20",
    "Copywriting|copy writing|20",
    "Social Media Marketing|social media,community management|12",
    "Paid Advertising|google ads,meta ads,PPC,SEM,facebook ads,paid media|25|https://skillshop.withgoogle.com/",
    "Email Marketing|mailchimp,marketing automation|10",
    "CRM|salesforce,hubspot,zoho|15",
    "Marketing Analytics|attribution,campaign analysis|15",
    "Sales|lead generation,business development,cold calling,b2b sales|20",
    "Customer Success|customer support,customer service,account management|10",
  ],
  Finance: [
    "Financial Modeling|financial modelling,DCF,valuation|40",
    "Financial Analysis|variance analysis,financial reporting|30",
    "Accounting|bookkeeping,general ledger,gaap,ifrs,reconciliation|40",
    "Budgeting|forecasting,budgeting and forecasting|15",
    "Taxation|gst,income tax,tax filing|30",
    "Auditing|internal audit,statutory audit,audit|30",
    "Tally|tally erp,quickbooks,sap fico|12",
    "Investment Research|equity research,portfolio management|40",
  ],
  Operations: [
    "Supply Chain|supply chain management,logistics,procurement|30",
    "Inventory Management|inventory control,warehouse management|12",
    "Process Improvement|six sigma,lean manufacturing,continuous improvement|25",
    "Quality Management|quality control,quality assurance,iso 9001|20",
    "AutoCAD|solidworks,CAD drawings,CAD software,catia|40",
    "ERP|SAP,oracle erp|25",
    "Vendor Management|supplier management|10",
  ],
  People: [
    "Recruiting|recruitment,talent acquisition,sourcing candidates|20",
    "Employee Relations|employee engagement|15",
    "Payroll|hris,compensation and benefits|15",
    "Performance Management|performance reviews|12",
    "Learning and Development|training delivery,instructional design,curriculum development|20",
    "Labour Law|labor law,employment law,hr compliance|25",
    "Teaching|classroom management,lesson planning,tutoring|30",
  ],
  Health: [
    "Patient Care|bedside care,patient assessment,nursing care|40",
    "Medication Administration|drug administration,medication safety,iv therapy|20",
    "Vital Signs Monitoring|vital signs,patient monitoring|8",
    "Wound Care|wound dressing,wound management|12",
    "Infection Control|infection prevention,aseptic technique|8|https://openwho.org/",
    "Life Support|BLS,ACLS,CPR,basic life support,advanced life support|8",
    "Clinical Documentation|EHR,EMR,electronic health records,electronic medical records,patient records,clinical records|10",
  ],
  Engineering: [
    "Structural Analysis|structural design,staad pro,staad,etabs,reinforced concrete|50",
    "Site Supervision|site management,construction supervision,site execution|20",
    "Quantity Surveying|quantity estimation,bill of quantities,BOQ,estimation and costing|25",
    "Land Surveying|total station,levelling|20",
    "Circuit Design|pcb design,altium,kicad,circuit analysis|40",
    "PLC Programming|PLC,SCADA,industrial automation|35",
    "Electrical Systems|power systems,electrical wiring,switchgear,transformers and motors|40",
    "Embedded Systems|microcontrollers,microcontroller,arduino,raspberry pi,firmware|45",
    "MATLAB|simulink|25|https://matlabacademy.mathworks.com/",
  ],
  Office: [
    "Microsoft Office|ms office,microsoft 365,ms word,microsoft word,powerpoint,google workspace|10|https://support.microsoft.com/en-us/training",
    "Data Entry|typing speed,computer operator|5",
    "Calendar Management|diary management,meeting scheduling,travel arrangements|5",
    "Office Administration|front desk,record keeping,filing systems,office management|10",
    "IT Support|help desk,helpdesk,technical support,desktop support|20",
    "Windows Server|active directory,group policy|25|https://learn.microsoft.com/en-us/windows-server/",
    "Virtualization|virtualisation,vmware,hyper-v|20",
    "Backup and Recovery|disaster recovery,backup and restore|12",
  ],
  "Soft skills": [
    "Communication|written communication,verbal communication,presentation skills,public speaking|15",
    "Leadership|team leadership,led a team,people management|20",
    "Teamwork|collaboration,cross-functional,team player|8",
    "Problem Solving|problem-solving,analytical thinking,critical thinking|15",
    "Time Management|time-management,meeting deadlines|5",
    "Mentoring|mentored,coaching|8",
    "Negotiation|conflict resolution|10",
    "Adaptability|fast-paced,flexibility|5",
  ],
};

export const SKILLS: Skill[] = Object.entries(RAW).flatMap(([category, rows]) =>
  rows.map((row) => {
    const [name, aliases = "", hours = "15", learn = "", flag = ""] = row.split("|");
    return {
      name,
      category: category as SkillCategory,
      aliases: aliases.split(",").map((a) => a.trim()).filter(Boolean),
      hours: Number(hours),
      ...(learn && { learn }),
      ...(flag && { ambiguous: flag === "m" ? ("capital" as const) : ("list" as const) }),
    };
  }),
);

const byName = new Map(SKILLS.map((s) => [s.name.toLowerCase(), s]));
const byAlias = new Map(SKILLS.flatMap((s) => s.aliases.map((a) => [a.toLowerCase(), s] as const)));

export function findSkill(raw: string): Skill | undefined {
  const key = raw.trim().toLowerCase().replace(/\s+/g, " ");
  return byName.get(key) ?? byAlias.get(key);
}

export function suggestSkills(query: string, limit = 8): Skill[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const rank = (s: Skill) => {
    const name = s.name.toLowerCase();
    const aliases = s.aliases.map((a) => a.toLowerCase());
    if (name === q || aliases.includes(q)) return 0;
    if (name.startsWith(q)) return 1;
    if (aliases.some((a) => a.startsWith(q))) return 2;
    if (name.includes(q)) return 3;
    return 9;
  };
  return SKILLS.map((s) => ({ s, r: rank(s) }))
    .filter((x) => x.r < 9)
    .sort((a, b) => a.r - b.r || a.s.name.localeCompare(b.s.name))
    .slice(0, limit)
    .map((x) => x.s);
}

/* ── Matching skills in free text ─────────────────────────────────── */

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// \b fails next to symbols such as C++, C# and .NET, so boundaries are spelled out.
const EDGE_L = "(?<![A-Za-z0-9_])";
const EDGE_R = "(?![A-Za-z0-9_+#])";

const MATCHERS = SKILLS.map((skill) => {
  const pattern = (spellings: string[], flags: string) => {
    const parts = spellings.sort((a, b) => b.length - a.length).map((s) => escape(s).replace(/ /g, "\\s+"));
    return parts.length ? new RegExp(`${EDGE_L}(?:${parts.join("|")})${EDGE_R}`, flags) : null;
  };
  const cased = skill.aliases.filter((a) => a !== a.toLowerCase());
  const uncased = skill.aliases.filter((a) => a === a.toLowerCase());
  if (!skill.ambiguous) uncased.push(skill.name);
  // "React 18" is a version. "C1" is a language level.
  const version = skill.name.length > 1 ? "|\\d" : "";
  return {
    skill,
    loose: pattern(uncased, "gi"),
    exact: pattern(cased, "g"),
    // "Go", "R", "C", "React": exact case, sitting between list separators or parentheses.
    listed: skill.ambiguous
      ? new RegExp(
          `(?:^|[,;/|(:•·\\n]|\\band\\b|\\bin\\b|\\busing\\b|\\bwith\\b)\\s*${escape(skill.name)}\\s*(?=$|[,;/|).:•·\\n]|\\band\\b|\\bfor\\b|\\bservers?\\b|\\bAPIs?\\b|\\bdevelop|\\bengineer|\\bcomponent|\\bapp|\\bhooks?\\b${version})`,
          "gm",
        )
      : null,
    midSentence:
      skill.ambiguous === "capital"
        ? new RegExp(`(?<=[a-z]\\s)${escape(skill.name)}(?!\\s*-?\\s*[Tt]o\\b)(?=[\\s,;/).]|$)`, "g")
        : null,
  };
});

export type SkillHit = { skill: Skill; count: number; index: number };

export function extractSkills(text: string): SkillHit[] {
  const hits: SkillHit[] = [];
  for (const m of MATCHERS) {
    const at = new Set<number>();
    for (const re of [m.loose, m.exact, m.listed, m.midSentence]) {
      if (!re) continue;
      // Counted by where the match ends, since "using React" and "React" are one mention.
      for (const found of text.matchAll(re)) at.add(found.index + found[0].trimEnd().length);
    }
    if (at.size) hits.push({ skill: m.skill, count: at.size, index: Math.min(...at) });
  }
  return hits.sort((a, b) => a.index - b.index);
}

/**
 * Some skills can't be used without another. Someone who runs PostgreSQL writes SQL, whether or not the
 * word is on the page. Only certain links belong here: Excel doesn't imply accounting.
 */
const IMPLIES: Record<string, string> = {
  PostgreSQL: "SQL", MySQL: "SQL", BigQuery: "SQL", Snowflake: "SQL", dbt: "SQL",
  TypeScript: "JavaScript", React: "JavaScript", "Next.js": "React,JavaScript", Vue: "JavaScript", Angular: "TypeScript,JavaScript",
  Svelte: "JavaScript", Redux: "React,JavaScript", "Node.js": "JavaScript", Express: "Node.js,JavaScript", NestJS: "Node.js,TypeScript,JavaScript",
  "React Native": "React,JavaScript", Django: "Python", Flask: "Python", FastAPI: "Python,REST APIs", Pandas: "Python,Data Cleaning", NumPy: "Python",
  "Scikit-learn": "Machine Learning,Python", PyTorch: "Deep Learning,Machine Learning,Python", TensorFlow: "Deep Learning,Machine Learning,Python",
  "Deep Learning": "Machine Learning", "Spring Boot": "Java", ".NET": "C#", Laravel: "PHP", "Ruby on Rails": "Ruby",
  "Power BI": "Data Visualization", Tableau: "Data Visualization", Looker: "Data Visualization", "Tailwind CSS": "CSS", Sass: "CSS",
  "Responsive Design": "CSS", Kubernetes: "Docker", MongoDB: "NoSQL", Cypress: "Test Automation", Playwright: "Test Automation",
  Selenium: "Test Automation", Airflow: "ETL", Tally: "Accounting", "Google Analytics": "Marketing Analytics", "Figma": "UI Design",
};

/** Skills these ones show without naming, each with the skill that shows it. Named skills are left out. */
export function impliedSkills(names: Iterable<string>): Map<string, string> {
  const own = new Set(names);
  const out = new Map<string, string>();
  for (const name of own) for (const s of IMPLIES[name]?.split(",") ?? []) if (!own.has(s) && !out.has(s)) out.set(s, name);
  return out;
}

/* ── Roles ────────────────────────────────────────────────────────── */

export type Role = {
  name: string;
  family: "engineering" | "data" | "design" | "product" | "marketing" | "finance" | "operations" | "people" | "health";
  aliases: string[];
  core: string[];
  useful: string[];
  bonus: string[];
};

const role = (
  name: string,
  family: Role["family"],
  aliases: string,
  core: string,
  useful: string,
  bonus = "",
): Role => {
  const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
  return { name, family, aliases: list(aliases), core: list(core), useful: list(useful), bonus: list(bonus) };
};

export const ROLES: Role[] = [
  role("Frontend Developer", "engineering", "front end developer,front-end developer,frontend engineer,ui developer,react developer,web developer,wordpress developer,web designer,javascript developer,angular developer", "HTML,CSS,JavaScript,React,Git", "TypeScript,Next.js,Responsive Design,Web Accessibility,Unit Testing,REST APIs", "Web Performance,Tailwind CSS,Redux,Figma,CI/CD,Playwright"),
  role("Backend Developer", "engineering", "back end developer,back-end developer,backend engineer,api developer,node developer,java developer,python developer,php developer,.net developer,golang developer,database developer,django developer,ruby developer", "SQL,REST APIs,Git,PostgreSQL,Data Structures and Algorithms", "Node.js,System Design,Docker,Unit Testing,Redis,Linux", "AWS,Kafka,Microservices,GraphQL,CI/CD,Observability"),
  role("Full-Stack Developer", "engineering", "full stack developer,fullstack developer,full stack engineer,full-stack engineer,fullstack engineer,mern developer,software developer", "JavaScript,React,Node.js,SQL,REST APIs,Git", "TypeScript,PostgreSQL,HTML,CSS,Docker,Unit Testing", "Next.js,AWS,CI/CD,System Design,MongoDB,Redis"),
  role("Software Engineer", "engineering", "sde,software development engineer,programmer,game developer,blockchain developer,solutions architect,software architect,technical architect,application developer,computer programmer", "Data Structures and Algorithms,Git,SQL,Object-Oriented Design,Unit Testing", "System Design,REST APIs,Python,Java,Docker,Debugging", "AWS,CI/CD,Microservices,Linux,Code Review"),
  role("Mobile Developer", "engineering", "android developer,ios developer,app developer,flutter developer,react native developer,mobile engineer", "Android,Kotlin,REST APIs,Git", "iOS,React Native,Flutter,Unit Testing,Firebase", "App Store Release,CI/CD,UI Design,Swift"),
  role("DevOps Engineer", "engineering", "platform engineer,site reliability engineer,sre,infrastructure engineer", "Linux,Docker,CI/CD,AWS,Git,Bash", "Kubernetes,Terraform,Observability,Networking,Python", "Ansible,Site Reliability,Security Compliance,Go,Serverless"),
  role("Cloud Engineer", "engineering", "aws engineer,azure engineer,cloud architect,cloud developer", "AWS,Linux,Networking,Terraform,Docker", "Kubernetes,Python,CI/CD,Identity and Access Management,Observability", "Azure,Google Cloud,Serverless,Security Compliance"),
  role("QA Engineer", "engineering", "quality assurance engineer,test engineer,sdet,qa analyst,automation tester,software tester,software engineer in test,software development engineer in test,test analyst,manual tester,qa tester", "Manual Testing,Test Automation,API Testing,Git", "Selenium,Playwright,SQL,Agile,JavaScript,Jira", "Performance Testing,CI/CD,Cypress,Python"),
  role("Cybersecurity Analyst", "engineering", "security analyst,security engineer,soc analyst,information security analyst,cyber security analyst", "Network Security,SIEM,Networking,Linux,Vulnerability Management", "Application Security,Identity and Access Management,Python,Security Compliance,Threat Modeling", "Penetration Testing,Cryptography,AWS,Bash"),
  role("Data Analyst", "data", "business intelligence analyst,bi analyst,reporting analyst,analytics analyst,mis executive,mis analyst,insights analyst,product analyst,power bi developer,tableau developer", "SQL,Excel,Data Visualization,Statistics,Data Cleaning", "Python,Power BI,Tableau,Pandas,Communication", "A/B Testing,Google Analytics,Data Modeling,R,Stakeholder Management"),
  role("Data Scientist", "data", "applied scientist,decision scientist", "Python,Statistics,Machine Learning,SQL,Pandas", "Scikit-learn,Data Visualization,A/B Testing,NumPy,Deep Learning", "PyTorch,TensorFlow,NLP,MLOps,Apache Spark"),
  role("Data Engineer", "data", "etl developer,big data engineer,analytics engineer", "SQL,Python,ETL,Data Modeling,Data Warehousing", "Apache Spark,Airflow,AWS,dbt,Git", "Kafka,Snowflake,BigQuery,Docker,Terraform"),
  role("Machine Learning Engineer", "data", "ml engineer,ai engineer,ai/ml engineer,artificial intelligence engineer,deep learning engineer", "Python,Machine Learning,Deep Learning,PyTorch,Git", "MLOps,Docker,SQL,Large Language Models,Scikit-learn,REST APIs", "TensorFlow,Kubernetes,RAG,NLP,Computer Vision,AWS"),
  role("UI/UX Designer", "design", "ux designer,ui designer,ux/ui designer,product designer,interaction designer,ui ux designer", "Figma,UI Design,UX Design,Wireframing,User Research", "Design Systems,Interaction Design,Information Architecture,Typography,Web Accessibility", "HTML,CSS,Photoshop,Product Analytics,Communication"),
  role("Graphic Designer", "design", "visual designer,brand designer,creative designer,video editor,motion designer,graphic design,illustrator", "Photoshop,Typography,Branding,UI Design", "Figma,Video Editing,Communication,Time Management", "Interaction Design,Copywriting,Social Media Marketing"),
  role("Product Manager", "product", "associate product manager,apm,technical product manager,product owner", "Product Strategy,Roadmapping,Requirements Writing,Prioritization,Stakeholder Management", "Product Analytics,User Research,Agile,SQL,Communication", "A/B Testing,Market Research,Figma,Wireframing"),
  role("Business Analyst", "product", "it business analyst,systems analyst,functional analyst", "Business Analysis,Requirements Writing,SQL,Excel,Stakeholder Management", "Data Visualization,Agile,Jira,Communication,Power BI", "Project Management,Wireframing,Tableau,Process Improvement"),
  role("Project Manager", "product", "program manager,scrum master,delivery manager,project coordinator", "Project Management,Stakeholder Management,Agile,Risk Management,Communication", "Jira,Budgeting,Leadership,Prioritization", "Vendor Management,Excel,Process Improvement,Negotiation"),
  role("Digital Marketing Specialist", "marketing", "digital marketer,marketing specialist,marketing executive,growth marketer,marketing manager,seo specialist,seo executive,marketing operations,marketing operations manager,social media manager,social media executive,performance marketer,marketing analyst,marketing intern,brand manager", "SEO,Paid Advertising,Google Analytics,Content Marketing,Social Media Marketing", "Email Marketing,Copywriting,Marketing Analytics,CRM", "A/B Testing,Excel,Branding,Photoshop"),
  role("Content Writer", "marketing", "copywriter,content strategist,technical writer,content creator,content writing,editor,journalist", "Copywriting,Content Marketing,SEO,Communication", "Social Media Marketing,Google Analytics,Time Management", "Email Marketing,Branding,HTML"),
  role("Sales Executive", "marketing", "sales representative,business development executive,account executive,sales manager,business development manager,business development associate,lead generation,inside sales,sales associate,relationship manager,sales officer", "Sales,CRM,Communication,Negotiation", "Customer Success,Market Research,Time Management,Excel", "Email Marketing,Leadership,Marketing Analytics"),
  role("Customer Success Manager", "marketing", "customer support,customer support specialist,account manager,client success manager,customer service representative,customer service executive,customer care executive,call center executive,technical support engineer", "Customer Success,Communication,CRM,Problem Solving", "Stakeholder Management,Time Management,Negotiation", "Excel,Product Analytics,Project Management"),
  role("Financial Analyst", "finance", "investment analyst,equity research analyst,fp&a analyst,finance analyst,investment banking analyst,credit analyst,risk analyst,treasury analyst", "Financial Analysis,Excel,Financial Modeling,Accounting", "Budgeting,Investment Research,SQL,Power BI,Communication", "Python,Risk Management,Statistics"),
  role("Accountant", "finance", "chartered accountant,accounts executive,junior accountant,accounts manager,auditor,accounts assistant,accounts payable,accounts receivable,bookkeeper,tax consultant,audit associate,article assistant", "Accounting,Excel,Taxation,Tally", "Auditing,Budgeting,Financial Analysis,Payroll", "ERP,Communication,Time Management"),
  role("Operations Manager", "operations", "operations executive,operations analyst,supply chain manager,supply chain analyst,logistics manager,operations associate,warehouse manager,store manager,procurement executive,logistics executive,operations coordinator", "Process Improvement,Supply Chain,Excel,Leadership,Communication", "Inventory Management,Vendor Management,Budgeting,Project Management", "ERP,SQL,Data Visualization,Quality Management"),
  role("Mechanical Engineer", "operations", "mechanical design engineer,design engineer,maintenance engineer,automobile engineer,production engineer,manufacturing engineer,quality engineer", "AutoCAD,Quality Management,Process Improvement,Problem Solving", "Project Management,Excel,Communication", "ERP,Python,Vendor Management"),
  role("HR Specialist", "people", "human resources,hr executive,hr manager,recruiter,talent acquisition specialist,hr generalist,hr intern,hr assistant,hr business partner,technical recruiter", "Recruiting,Employee Relations,Communication,Payroll", "Performance Management,Labour Law,Excel,Learning and Development", "Negotiation,Data Visualization,CRM"),
  role("Teacher", "people", "lecturer,trainer,instructional designer,tutor,educator,corporate trainer,professor,assistant professor,school teacher,academic coordinator", "Teaching,Communication,Learning and Development", "Time Management,Leadership,Adaptability", "Excel,Video Editing,Problem Solving"),
  role("Registered Nurse", "health", "nurse,staff nurse,nursing officer,clinical nurse,ward nurse,icu nurse,nursing assistant,healthcare assistant", "Patient Care,Medication Administration,Vital Signs Monitoring,Clinical Documentation,Communication", "Infection Control,Life Support,Wound Care,Teamwork,Time Management", "Mentoring,Adaptability,Problem Solving"),
  role("Civil Engineer", "operations", "site engineer,structural engineer,construction engineer,quantity surveyor,site supervisor,construction manager", "AutoCAD,Site Supervision,Quantity Surveying,Structural Analysis", "Land Surveying,Project Management,Quality Management,Excel,Communication", "Budgeting,Vendor Management,Risk Management"),
  role("Electrical Engineer", "operations", "electrical design engineer,electronics engineer,embedded engineer,embedded systems engineer,firmware engineer,electrical maintenance engineer,instrumentation engineer", "Electrical Systems,Circuit Design,AutoCAD,Problem Solving", "PLC Programming,MATLAB,Embedded Systems,Quality Management,Communication", "C,Python,Project Management"),
  role("System Administrator", "engineering", "systems administrator,network administrator,network engineer,it administrator,it support engineer,it support specialist,desktop support engineer,database administrator,linux administrator,windows administrator,it executive", "Linux,Networking,Windows Server,IT Support,Backup and Recovery", "Virtualization,Network Security,Bash,Observability,SQL", "AWS,Azure,Ansible,Python,Docker"),
  role("Administrative Assistant", "operations", "office assistant,executive assistant,office administrator,data entry operator,data entry,receptionist,office manager,personal assistant,virtual assistant,back office executive,computer operator,admin executive,admin assistant,secretary", "Microsoft Office,Data Entry,Office Administration,Communication,Time Management", "Excel,Calendar Management,Customer Success,Teamwork", "Accounting,CRM,Project Management"),
];

const LEVEL_WORDS =
  /\b(senior|sr\.?|junior|jr\.?|lead(?! generation)|staff(?! nurse)|principal|associate|entry[- ]level|intern(ship)?|trainee|graduate|fresher|remote|i{1,3}|iv)\b/gi;

/** Titles that contain a known one and mean something else. */
const NOT_THE_ROLE = /\b(?:personal trainer|fitness trainer|dog trainer|gym trainer|film editor)\b/;

const SPELLINGS = ROLES.flatMap((r) => [r.name.toLowerCase(), ...r.aliases].map((spelling) => ({ r, spelling }))).sort((a, b) => b.spelling.length - a.spelling.length);
/** Whole words only, so "Constrainer" isn't a trainer. A slash or a hyphen also ends a word. */
const contains = (key: string, spelling: string) => ` ${key.replace(/[/]/g, " ")} `.includes(` ${spelling.replace(/[/]/g, " ")} `) || key.split(/\s+-\s+/).includes(spelling);

export function findRole(raw: string): Role | undefined {
  const plain = raw.toLowerCase().replace(LEVEL_WORDS, " ");
  // What's in brackets is a place or a team, unless the rest says nothing: "Engineer (Civil)".
  for (const text of [plain.replace(/\(.*?\)/g, " "), plain]) {
    const key = text.replace(/[^a-z0-9&+#./ -]+/g, " ").replace(/\s+/g, " ").trim();
    if (!key || NOT_THE_ROLE.test(key)) continue;
    const exact = SPELLINGS.find((x) => x.spelling === key);
    // Longest spelling contained in the title wins: "react native developer" beats "developer".
    const found = exact ?? SPELLINGS.find((x) => contains(key, x.spelling));
    if (found) return found.r;
  }
  return undefined;
}
