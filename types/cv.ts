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
  fullName: "Md. Enamul Haque",
  title: "Full-Stack Developer & AI Systems Architect",
  email: "enamulhoque11200@gmail.com",
  phone: "+8801871755616",
  location: "Mirpur, Dhaka, Bangladesh",
  summary:
    "Full-Stack Developer experienced in designing and shipping AI-driven SaaS products end-to-end, from system design to production deployment. Skilled in Next.js, NestJS/Express, TypeScript, PostgreSQL/MongoDB, and AI/LLM integrations, with hands-on ownership of DevOps and a track record of leading engineering teams.",
  skillCategories: [
    {
      category: "Frontend",
      items: ["Next.js", "React", "Tailwind CSS", "Redux", "HTML5", "CSS3"],
    },
    {
      category: "Backend & APIs",
      items: ["Node.js", "Express.js", "NestJS", "REST APIs", "Socket.IO", "WebSockets"],
    },
    {
      category: "AI & LLM",
      items: ["Gemini AI/Live", "LLM Integration", "Prompt Engineering", "AI Agent Orchestration", "RAG"],
    },
    {
      category: "Databases & Caching",
      items: ["PostgreSQL", "MongoDB", "MySQL", "Prisma ORM", "Redis"],
    },
    {
      category: "DevOps & Cloud",
      items: ["Linux VPS", "Docker", "Vercel", "AWS", "Render", "Railway", "Git/CI-CD"],
    },
    {
      category: "Languages",
      items: ["JavaScript", "TypeScript", "Python", "Java", "C/C++"],
    },
  ],
  experiences: [
    {
      role: "Software Developer Intern (Full-Stack)",
      company: "Hype Corporation",
      period: "Jul 2026 – Oct 2026",
      highlights: [
        "Functioned as full-stack developer and technical lead for a 4-developer team, architecting and shipping multiple AI-driven SaaS products (Axo, IndieHacker, ManyGPT, AltName, ExtreamShot CRM) end-to-end.",
        "Directed an AI-native workflow, architecting each system and directing implementation via AI coding agents (Claude Code, Antigravity) using Next.js, NestJS, Express, Supabase, Redis, and BullMQ.",
        "Owned DevOps end-to-end across VPS, Vercel, and Railway; built and shipped a Shopify app and 2 Shopify storefronts.",
      ],
    },
  ],
  education: [
    {
      degree: "B.Sc. in Computer Science and Engineering",
      institution: "Daffodil International University",
      status: "2022 – 2026 (CGPA: 3.43 / 4.00)",
    },
  ],
};

