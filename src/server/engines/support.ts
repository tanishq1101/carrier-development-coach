/**
 * Public money and free training for people looking for work, by country. Every line was read on the
 * scheme's own page or an official announcement on CHECKED. Amounts change, so each entry links to its
 * source and the page says when it was read. Leave out anything you can't confirm there.
 */
export const CHECKED = "2026-12-23";

export const SITUATIONS = [
  { id: "student", label: "Studying or just graduated" },
  { id: "looking", label: "Out of work and looking" },
  { id: "working", label: "Working and want to move up or change" },
  { id: "business", label: "Starting a business" },
] as const;
export type Situation = (typeof SITUATIONS)[number]["id"];

export const KINDS = { paid: "Paid placement", training: "Free or funded training", study: "Money for study", wage: "Paid on top of a job", business: "Business support", help: "Free help" } as const;
export type Kind = keyof typeof KINDS;

export type Scheme = {
  id: string;
  country: string;
  /** Where it applies, when that is less than the whole country. */
  area?: string;
  name: string;
  kind: Kind;
  for: Situation[];
  /** What you get, in one sentence with the figure in it. */
  gives: string;
  /** Who can have it. */
  who: string[];
  /** The first thing to do. */
  start: string;
  url: string;
  /** Where the facts were read, when that isn't the page above. */
  source?: string;
  /** Something that could catch a person out. */
  careful?: string;
};

const pib = (id: number) => `https://www.pib.gov.in/PressReleasePage.aspx?PRID=${id}`;

export const SCHEMES: Scheme[] = [
  {
    id: "in-pmis", country: "India", name: "PM Internship Scheme", kind: "paid", for: ["student", "looking"],
    gives: "At least ₹9,000 a month for a 6 or 9 month internship at one of 300+ large companies, plus ₹6,000 once.",
    who: ["Age 18 to 25", "Final-year degree students, graduates and master’s holders can apply"],
    start: "Register on the portal, then apply to openings as they are posted.",
    url: "https://pminternship.mca.gov.in/", source: pib(2254498),
    careful: "It is still a pilot. Openings are posted on a rolling basis, so check back if nothing fits today.",
  },
  {
    id: "in-naps", country: "India", name: "National Apprenticeship Promotion Scheme (NAPS-2)", kind: "paid", for: ["student", "looking"],
    gives: "A paid apprenticeship. The government pays 25% of the minimum stipend, up to ₹1,500 a month, straight into your bank account. The employer pays the rest.",
    who: ["Anyone taken on as an apprentice under the scheme", "You need a bank account that can receive the payment"],
    start: "Search apprenticeships by trade and city, and apply to the employer.",
    url: "https://www.apprenticeshipindia.gov.in/", source: pib(2238227),
  },
  {
    id: "in-nats", country: "India", name: "National Apprenticeship Training Scheme (NATS)", kind: "paid", for: ["student", "looking"],
    gives: "On-the-job training with a monthly stipend, for people who have finished a degree or diploma.",
    who: ["Graduates and diploma holders"],
    start: "Enrol as a student on the portal, then apply to the listed employers.",
    url: "https://nats.education.gov.in/", source: pib(2291327),
    careful: "The stipend depends on your qualification. Check the current rate on the portal before you accept.",
  },
  {
    id: "in-pmkvy", country: "India", name: "PM Kaushal Vikas Yojana (PMKVY 4.0)", kind: "training", for: ["looking", "student", "working"],
    gives: "Free short courses in 600+ subjects, and a free certificate for skills you already have.",
    who: ["Age 15 to 59"],
    start: "Look for a course and training centre on Skill India Digital Hub.",
    url: "https://www.skillindiadigital.gov.in/", source: pib(2298230),
    careful: "Ask the centre if the batch is funded under PMKVY before you join. A funded batch has no fee.",
  },
  {
    id: "in-vbry", country: "India", name: "PM Viksit Bharat Rozgar Yojana", kind: "wage", for: ["looking", "student"],
    gives: "One month’s EPF wage, up to ₹15,000, in two instalments when you start your first job with a provident fund account.",
    who: ["First time registered with EPFO", "Salary up to ₹1 lakh a month", "Job starts between 1 August 2025 and 31 July 2027"],
    start: "Take a job at an EPFO-registered employer and get your UAN. Ask HR if they file for the scheme.",
    url: "https://pmvbry.epfindia.gov.in/", source: pib(2330544),
    careful: "The first half comes after 6 months in the job. The second comes after 12 months and a short financial literacy course.",
  },
  {
    id: "in-vidyalaxmi", country: "India", name: "PM-Vidyalaxmi education loan", kind: "study", for: ["student"],
    gives: "A study loan with no collateral and no guarantor, and up to 3% of the interest paid for you on loans up to ₹10 lakh.",
    who: ["Admission on merit to one of 1,425 listed institutions", "Interest help: family income up to ₹8 lakh a year"],
    start: "Check that your institution is on the list, then apply through the portal.",
    url: "https://pmvidyalaxmi.co.in/", source: pib(2290972),
    careful: "The interest help can’t be combined with another government scholarship.",
  },
  {
    id: "in-pmegp", country: "India", name: "PM Employment Generation Programme (PMEGP)", kind: "business", for: ["business"],
    gives: "A subsidy of 15% to 35% of the project cost for a new small business. The rest is a bank loan and your own share.",
    who: ["New projects up to ₹50 lakh in manufacturing or ₹20 lakh in services", "Higher rates in rural areas and for women, SC, ST, OBC, minority, ex-service and disabled applicants"],
    start: "Write a project report, then apply on the KVIC portal.",
    url: "https://www.kviconline.gov.in/pmegpeportal/", source: pib(2260904),
    careful: "The approved period ended with 2025-26, and we couldn’t confirm an extension. Check that applications are open before you spend time on it.",
  },
  {
    id: "in-ncs", country: "India", name: "National Career Service", kind: "help", for: ["looking", "student", "working"],
    gives: "Free government job listings, job fairs and career counselling.",
    who: ["Any job seeker"],
    start: "Register on the portal, or call 1514.",
    url: "https://www.ncs.gov.in/",
    careful: "It never charges job seekers. Anyone asking for a fee in its name is running a scam.",
  },

  {
    id: "uk-fcfj", country: "United Kingdom", area: "England", name: "Free courses for jobs", kind: "training", for: ["looking", "working", "student"],
    gives: "A full level 2 or level 3 qualification with the fees paid by the government.",
    who: ["Age 19 or over", "Earning under £25,750 a year, or unemployed"],
    start: "Find a course on the list and ask the college if you qualify.",
    url: "https://www.gov.uk/guidance/free-courses-for-jobs",
    careful: "Some areas set their own earnings limit. The college will know yours.",
  },
  {
    id: "uk-bootcamp", country: "United Kingdom", area: "England", name: "Skills Bootcamps", kind: "training", for: ["looking", "working"],
    gives: "A course of up to 16 weeks in a field that’s hiring, with a job interview at the end. Free if you pay your own way or work for yourself.",
    who: ["Age 19 or over", "Living in England with the right to work"],
    start: "Search for “bootcamp” in the course finder.",
    url: "https://nationalcareers.service.gov.uk/find-a-course",
  },
  {
    id: "uk-apprentice", country: "United Kingdom", area: "England", name: "Apprenticeships", kind: "paid", for: ["student", "looking", "working"],
    gives: "A job with training built in. The apprentice minimum wage is £8 an hour.",
    who: ["Age 16 or over", "Not in full-time education"],
    start: "Search and apply on GOV.UK.",
    url: "https://www.gov.uk/apply-apprenticeship", source: "https://www.gov.uk/become-apprentice",
  },
  {
    id: "uk-all", country: "United Kingdom", area: "England", name: "Advanced Learner Loan", kind: "study", for: ["working", "looking"],
    gives: "Course fees for a level 3 to 6 qualification, with no credit check and no income test.",
    who: ["Age 19 or over", "The course and college must be approved"],
    start: "Ask the college for its learning and funding letter, then apply online.",
    url: "https://www.gov.uk/advanced-learner-loan",
    careful: "It is a loan. Level 4 to 6 courses that start from 1 January 2027 are funded through the Lifelong Learning Entitlement instead.",
  },
  {
    id: "uk-atw", country: "United Kingdom", area: "England, Scotland and Wales", name: "Access to Work", kind: "help", for: ["looking", "working", "business"],
    gives: "A grant for equipment, support workers or travel if a disability or health condition makes work harder. You don’t pay it back.",
    who: ["Age 16 or over", "In a paid job, or about to start one"],
    start: "Apply on GOV.UK.",
    url: "https://www.gov.uk/access-to-work",
  },

  {
    id: "us-wioa", country: "United States", name: "Training through an American Job Center", kind: "training", for: ["looking", "working"],
    gives: "Career advice, and funding for approved training under the Workforce Innovation and Opportunity Act.",
    who: ["Each state sets its own rules", "People on public assistance or a low income, and veterans, get priority"],
    start: "Find your nearest center and ask about WIOA training funds.",
    url: "https://www.careeronestop.org/LocalHelp/AmericanJobCenters/find-american-job-centers.aspx", source: "https://www.dol.gov/agencies/eta/workforce-investment/adult",
  },
  {
    id: "us-apprentice", country: "United States", name: "Registered Apprenticeship", kind: "paid", for: ["looking", "student", "working"],
    gives: "A paid job from the first day, with training and a credential that is recognised nationally.",
    who: ["Each employer sets its own entry requirements"],
    start: "Search by role and place in the apprenticeship finder.",
    url: "https://www.apprenticeship.gov/apprenticeship-job-finder", source: "https://www.apprenticeship.gov/career-seekers",
  },
  {
    id: "us-pell", country: "United States", name: "Federal Pell Grant", kind: "study", for: ["student", "looking", "working"],
    gives: "Up to $7,395 for the 2026 to 2027 year towards a first degree or some career courses. You don’t pay it back.",
    who: ["Shows financial need", "Usually no bachelor’s degree yet"],
    start: "Fill in the FAFSA form. It’s free.",
    url: "https://studentaid.gov/understand-aid/types/grants/pell",
  },

  {
    id: "sg-credit", country: "Singapore", name: "SkillsFuture Credit", kind: "training", for: ["working", "looking", "student"],
    gives: "S$500 towards approved courses, and another S$4,000 for selected courses once you turn 40.",
    who: ["Singapore citizens aged 25 or over"],
    start: "Log in to MySkillsFuture to see your balance and use it on a course.",
    url: "https://courses.myskillsfuture.gov.sg/", source: "https://www.skillsfuture.gov.sg/initiatives/mid-career/credit",
  },
  {
    id: "sg-ccp", country: "Singapore", name: "Career Conversion Programmes", kind: "wage", for: ["working", "looking"],
    gives: "A paid job in a new field with training. The government covers up to 90% of your salary while you train, through the employer.",
    who: ["Singapore citizens and permanent residents changing careers"],
    start: "Pick a programme and apply to its partner employers.",
    url: "https://www.wsg.gov.sg/home/individuals/attachment-placement-programmes/career-conversion-programmes-for-individuals",
  },

  {
    id: "ie-springboard", country: "Ireland", name: "Springboard+", kind: "training", for: ["looking", "working"],
    gives: "College courses in fields that are hiring. Free if you’re unemployed or returning to work. If you have a job you pay 10%, or nothing at level 6.",
    who: ["Living in Ireland", "Out of work, returning to work, or in a job"],
    start: "Choose a course and apply on the Springboard+ site.",
    url: "https://springboardcourses.ie/", source: "https://hea.ie/springboard/",
  },
  {
    id: "ca-grant", country: "Canada", name: "Canada Student Grant for full-time students", kind: "study", for: ["student", "looking", "working"],
    gives: "Up to C$4,200 for the 2026 to 2027 school year. You don’t pay it back. Part-time students can get up to C$2,520.",
    who: ["Depends on family income and size", "Full-time and part-time students"],
    start: "Apply for student aid in your province. You’re considered for the grant automatically.",
    url: "https://www.canada.ca/en/services/benefits/education/student-aid/grants-loans/full-time.html",
  },
  {
    id: "de-gutschein", country: "Germany", name: "Bildungsgutschein (training voucher)", kind: "training", for: ["looking", "working"],
    gives: "Course fees, travel, childcare and lodging paid in full. Unemployment benefit normally continues while you train.",
    who: ["The training has to be needed to end or prevent unemployment"],
    start: "Book a meeting at your employment agency before you sign up for a course.",
    url: "https://www.arbeitsagentur.de/karriere-und-weiterbildung/bildungsgutschein",
    careful: "It’s a decision by your adviser, so go with a job goal and a course in mind.",
  },
];

/** Countries with at least one entry, in the order they appear above. */
export const SUPPORT_COUNTRIES = [...new Set(SCHEMES.map((s) => s.country))];

export function supportFor(country: string | null, situation: Situation | null): Scheme[] {
  const place = country?.trim().toLowerCase();
  return SCHEMES.filter((s) => s.country.toLowerCase() === place && (!situation || s.for.includes(situation)))
    // The one written for this situation first: `for` lists the closest fit at the front.
    .sort((a, b) => (situation ? a.for.indexOf(situation) - b.for.indexOf(situation) : 0));
}
