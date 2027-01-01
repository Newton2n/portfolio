export interface Experience {
  /** Stable identifier used as the React list key. */
  id: string;
  company: string;
  /** Optional path to a logo inside /public (for example "/image/company/logo.webp"). */
  logo?: string;
  /** Official company LinkedIn profile URL. Leave empty or omit to hide the links. */
  linkedin?: string;
  jobTitle: string;
  employmentType: string;
  /** Location or remote status (for example "Remote, Bangladesh"). */
  location: string;
  /** Human-readable duration (for example "November 2026 – Present"). */
  duration: string;
  /** "current" adds the subtle active-role status indicator. */
  status?: "current" | "previous";
  /** Short professional summary shown on the card and in the detail modal. */
  summary: string;
  technologies: string[];
  /** Complete verified responsibilities shown in the detail modal. */
  responsibilities: string[];
}


export const previousExperiences: Experience[] = [];

/**
 * Verified current professional experience.
 * Logo assets live in /public/image/company/ and are referenced by path only,
 * so replacing an image requires no component changes.
 */
export const currentExperiences: Experience[] = [
  {
    id: "gobaadi-mern-stack-intern",
    company: "Gobaadi",
    logo: "/image/company/gobaadi.webp",
    // Official Gobaadi company LinkedIn profile. Clear this URL to hide the links.
    linkedin: "https://www.linkedin.com/company/gobaadi",
    jobTitle: "MERN Stack Intern",
    employmentType: "Internship",
    location: "Remote, Bangladesh",
    duration: "November 2026 – Present",
    status: "current",
    summary:
      "Working remotely on React Native marketplace screens, NestJS REST APIs, and PostgreSQL-backed application features.",
    technologies: [
      "React Native",
      "Expo",
      "TypeScript",
      "NestJS",
      "PostgreSQL",
      "TypeORM",
      "Redux Toolkit",
      "AWS",
      "Docker",
    ],
    responsibilities: [
      "Developed 49+ Marketplace screens using React Native, Expo, and TypeScript.",
      "Built and integrated REST APIs using NestJS, TypeORM, and PostgreSQL.",
      "Implemented mobile application features and API integrations using Redux Toolkit.",
      "Resolved 300+ UI, API, and functionality issues.",
      "Worked with Docker Compose, including containers, volumes, networking, and restart policies.",
      "Integrated AWS EC2 and S3 services into application workflows.",
      "Collaborated remotely with the development team using Git-based workflows.",
    ],
  },
];
