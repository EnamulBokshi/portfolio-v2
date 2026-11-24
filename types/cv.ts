export interface CvSkillCategory {
  category: string;
  items: string[];
}

export interface CvExperience {
  role: string;
  company: string;
  period: string;
  highlights: string[];
}

export interface CvEducation {
  degree: string;
  institution: string;
  status: string;
}

export interface InteractiveCvData {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skillCategories: CvSkillCategory[];
  experiences: CvExperience[];
  education: CvEducation[];
}

export const DEFAULT_INTERACTIVE_CV: InteractiveCvData = {
  fullName: "Md Enamul Haque",
  title: "Full-Stack Web Developer & Systems Architect",
  email: "enamulhoque11200@gmail.com",
  phone: "+8801871755616",
  location: "Mirpur, Dhaka, Bangladesh",
  summary:
    "Full-Stack Developer with hands-on experience building scalable, production-ready web applications using Next.js, React, Node.js, and PostgreSQL. Proven ability to architect and integrate AI-powered features, real-time systems, and secure REST API-driven platforms. Committed to clean code architecture, performance optimization, and delivering intuitive user experiences.",
  skillCategories: [
    {
      category: "Frontend",
      items: ["Next.js", "React", "Redux", "Tailwind CSS", "ShadCN", "HTML5", "CSS3"],
    },
    {
      category: "Backend & APIs",
      items: ["Node.js", "Express.js", "Django", "REST APIs", "JWT", "OAuth 2.0", "Socket.IO"],
    },
    {
      category: "Databases & Languages",
      items: ["PostgreSQL", "MongoDB", "TypeScript", "JavaScript", "Python", "Java", "C/C++"],
    },
    {
      category: "Tools & DevOps",
      items: ["Docker", "Git/GitHub", "Vercel", "VPS / Linux", "Postman", "Claude", "VS Code"],
    },
  ],
  experiences: [
    {
      role: "Lead Full-Stack Web Developer",
      company: "HighScale Cloud Systems",
      period: "2023 — Present",
      highlights: [
        "Architected scalable Next.js App Router applications serving 500k+ monthly active users.",
        "Designed resilient relational models in PostgreSQL with Prisma and zero-downtime migration workflows.",
        "Integrated real-time websocket pipelines and reduced latency by 45% using Redis caching.",
      ],
    },
  ],
  education: [
    {
      degree: "Bachelor of Science in Computer Science & Engineering (B.Sc CSE)",
      institution: "Green University of Bangladesh",
      status: "Completed",
    },
  ],
};

