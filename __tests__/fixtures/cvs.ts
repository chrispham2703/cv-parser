import type { Cv } from "../../lib/cv-schema";

// All people, companies and schools here are made up.
type CvFixture = { text: string; expected: Cv };

export const englishCv: CvFixture = {
  text: `Alex Example
Front-end Developer
alex@example.com | (555) 010-0199 | Example City
https://example.com/alex
Full work rights in Exampleland
Profile
Web developer who likes simple tools.
Experience
Web Developer, Example Company, Jan 2023 - Present
Built pages with React and TypeScript
Wrote automated tests
Junior Developer, Sample
Studio, 2021 - 2022
Fixed bugs in an online shop
Education
BSc Computer Science, Example University, 2018 - 2021
Skills
JavaScript, TypeScript, React
Projects
Recipe Box, Mar 2022 - Jun 2022
Weekend team project
https://example.com/recipes
Built search, filters and a shopping list`,
  expected: {
    contact: {
      name: "Alex Example",
      headline: "Front-end Developer",
      email: "alex@example.com",
      phone: "(555) 010-0199",
      location: "Example City",
      links: ["https://example.com/alex"],
      notes: ["Full work rights in Exampleland"],
    },
    summary: "Web developer who likes simple tools.",
    experience: [
      {
        company: "Example Company",
        title: "Web Developer",
        start: "Jan 2023",
        end: "Present",
        details: [
          "Built pages with React and TypeScript",
          "Wrote automated tests",
        ],
      },
      {
        company: "Sample Studio",
        title: "Junior Developer",
        start: "2021",
        end: "2022",
        details: ["Fixed bugs in an online shop"],
      },
    ],
    education: [
      {
        school: "Example University",
        degree: "BSc Computer Science",
        start: "2018",
        end: "2021",
        details: [],
      },
    ],
    skills: ["JavaScript", "TypeScript", "React"],
    projects: [
      {
        name: "Recipe Box",
        link: "https://example.com/recipes",
        start: "Mar 2022",
        end: "Jun 2022",
        details: [
          "Weekend team project",
          "Built search, filters and a shopping list",
        ],
      },
    ],
  },
};

export const vietnameseCv: CvFixture = {
  text: `Nguyễn Thị Hoa
Kỹ sư phần mềm
hoa@example.com
0900 000 000
Kinh nghiệm
Lập trình viên, Công ty Ví Dụ, 2023 đến 2025
Xây dựng trang web bán hàng
Học vấn
Kỹ sư Công nghệ thông tin, Trường Đại học Ví Dụ, 2019 đến 2023
Kỹ năng
React, Node.js`,
  expected: {
    contact: {
      name: "Nguyễn Thị Hoa",
      headline: "Kỹ sư phần mềm",
      email: "hoa@example.com",
      phone: "0900 000 000",
      location: null,
      links: [],
      notes: [],
    },
    summary: null,
    experience: [
      {
        company: "Công ty Ví Dụ",
        title: "Lập trình viên",
        start: "2023",
        end: "2025",
        details: ["Xây dựng trang web bán hàng"],
      },
    ],
    education: [
      {
        school: "Trường Đại học Ví Dụ",
        degree: "Kỹ sư Công nghệ thông tin",
        start: "2019",
        end: "2023",
        details: [],
      },
    ],
    skills: ["React", "Node.js"],
    projects: [],
  },
};

export const studentCv: CvFixture = {
  text: `Sam Sample
sam@example.com
Education
Example High School, 2022 - 2026
Skills
Python, Drawing`,
  expected: {
    contact: {
      name: "Sam Sample",
      headline: null,
      email: "sam@example.com",
      phone: null,
      location: null,
      links: [],
      notes: [],
    },
    summary: null,
    experience: [],
    education: [
      {
        school: "Example High School",
        degree: null,
        start: "2022",
        end: "2026",
        details: [],
      },
    ],
    skills: ["Python", "Drawing"],
    projects: [],
  },
};

export const allCvs = [
  { label: "English", ...englishCv },
  { label: "Vietnamese", ...vietnameseCv },
  { label: "student", ...studentCv },
];
