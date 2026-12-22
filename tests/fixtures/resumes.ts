import type { Layout } from "@/server/engines/resume-parser";

export const NOW = new Date("2026-06-15T00:00:00Z");
export const onePage: Layout = { format: "pdf", pages: 1, columns: 1, tables: false, images: 0, scanned: false };

export const GOOD = `Meera Iyer
Pune, India | meera.iyer@example.com | +91 98765 43210 | linkedin.com/in/meera-example | github.com/meera-example

SUMMARY
Frontend Developer with 3 years of building web apps used by 40,000 people a month.

EXPERIENCE
Frontend Developer | Lumen Retail
Jan 2024 - Present
• Rebuilt the checkout in React and TypeScript, cutting page load from 4.1 seconds to 1.6 seconds
• Led a team of 3 developers to move 24 screens to Next.js, reducing support tickets by 30%
• Added unit testing with Jest across 60 components, which caught 18 bugs before release

Junior Web Developer | Orchard Labs
Jun 2022 - Dec 2023
• Built 12 landing pages in HTML, CSS and JavaScript that raised sign-ups by 22%
• Integrated 5 REST APIs for orders and payments, handling 2,000 requests a day

PROJECTS
Bus Tracker
• Created a live bus map in React used by 900 students, with responsive design for small phones

EDUCATION
B.Tech Computer Science, Pune University, 2022

SKILLS
React, TypeScript, JavaScript, Next.js, HTML, CSS, Git, REST APIs, Jest, Web Accessibility, Figma
`;

export const WEAK = `RAHUL SHARMA
DOB: 12/04/2002
Marital Status: Single
rahul@example.com

My Journey
Intern
Acme Corp
2023 - 2024
➤ Responsible for managing the backend
➤ Worked on various tasks
➤ Helped with testing
Web Intern
Beta Ltd
➤ Assisted in writing code

EDUCATION
BCA from Delhi College

My Toolbox
Python, SQL, C, Go
References available upon request
`;

export const WRAPPED = `Sana Khan
sana@example.com

Work Experience
Data Analyst, Northwind Ltd                         03/2021 – 08/2024
- Automated a weekly sales report in Python and SQL so that the regional team
stopped copying numbers by hand and saved 6 hours a week
- Presented churn findings to 4 directors
Marketing Intern at Brightside Media
May 2020 - Jul 2020
- Wrote 14 blog posts

Education
Bachelor of Science in Statistics
University of Mumbai
2017 - 2020

Skills
Excel, Power BI, SQL, Python (Pandas, NumPy), R, Statistics
`;
