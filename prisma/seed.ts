import net from "net";
import { PrismaClient, BeltContext } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

if (typeof net.setDefaultAutoSelectFamily === "function") {
  net.setDefaultAutoSelectFamily(false);
}

dotenv.config();

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "postgresql://postgres:postgrespassword@localhost:5436/portfolio?schema=public";
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Starting database seed...");

  // 1. Seed Admin User
  const adminEmail = (process.env.ADMIN_INITIAL_EMAIL || "admin@enamul.dev").toLowerCase().trim();
  const rawPassword = process.env.ADMIN_INITIAL_PASSWORD || "AdminPassword123!";
  const passwordHash = await bcrypt.hash(rawPassword, 12);

  const admin = await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {
      passwordHash,
    },
    create: {
      email: adminEmail,
      passwordHash,
    },
  });
  console.log(`👤 Admin user created/verified: ${admin.email}`);

  // 2. Seed Default ThemeConfig
  const existingTheme = await prisma.themeConfig.findFirst({
    where: { isActive: true },
  });

  if (!existingTheme) {
    const theme = await prisma.themeConfig.create({
      data: {
        isActive: true,
        accentColor: "#7C3AED",
        accentSecondary: "#22D3EE",
        bodyBackgroundMode: "gradient-mesh",
        bodyBaseColor: "#020617",
        bodySecondaryColor: "#1e1b4b",
        glassBlurPx: 24,
        glassOpacity: 0.06,
        glassBorderOpacity: 0.12,
        fontHeading: "Space Grotesk",
        fontBody: "Inter",
        fontMono: "JetBrains Mono",
      },
    });
    console.log(`🎨 Default ThemeConfig seeded (ID: ${theme.id})`);
  } else {
    console.log(`🎨 ThemeConfig already exists (ID: ${existingTheme.id})`);
  }

  // 3. Seed Skills
  const defaultSkills = [
    { name: "NestJS", category: "Backend", proficiency: 95, order: 1 },
    { name: "Next.js", category: "Frontend", proficiency: 95, order: 2 },
    { name: "Node.js / Express", category: "Backend", proficiency: 92, order: 3 },
    { name: "TypeScript", category: "Languages", proficiency: 95, order: 4 },
    { name: "PostgreSQL & Prisma", category: "Database", proficiency: 90, order: 5 },
    { name: "MongoDB & Mongoose", category: "Database", proficiency: 88, order: 6 },
    { name: "Supabase & TanStack", category: "Full Stack", proficiency: 90, order: 7 },
    { name: "Redis Caching", category: "Database", proficiency: 88, order: 8 },
    { name: "RAG & AI SSE Streaming", category: "AI & Real-time", proficiency: 92, order: 9 },
    { name: "Docker & VPS CI/CD", category: "DevOps", proficiency: 85, order: 10 },
  ];

  for (const skill of defaultSkills) {
    const existing = await prisma.skill.findFirst({ where: { name: skill.name } });
    if (!existing) {
      await prisma.skill.create({ data: skill });
    }
  }
  console.log(`⚡ Skills seeded (${defaultSkills.length} skills)`);

  // 4. Seed Belt Items
  const defaultBelts = [
    { label: "Product & System Architecture", context: BeltContext.GLOBAL, order: 1 },
    { label: "RAG & Real-time AI Voice (SSE)", context: BeltContext.GLOBAL, order: 2 },
    { label: "NestJS & Node.js SaaS Backends", context: BeltContext.GLOBAL, order: 3 },
    { label: "Next.js SSR / SSG / ISR Rendering", context: BeltContext.GLOBAL, order: 4 },
    { label: "PostgreSQL & MongoDB Database Migrations", context: BeltContext.GLOBAL, order: 5 },
    { label: "Redis Caching & Invalidation", context: BeltContext.GLOBAL, order: 6 },
    { label: "Docker & VPS CI/CD Pipelines", context: BeltContext.GLOBAL, order: 7 },
  ];

  for (const belt of defaultBelts) {
    const existing = await prisma.beltItem.findFirst({
      where: { label: belt.label, context: belt.context },
    });
    if (!existing) {
      await prisma.beltItem.create({ data: belt });
    }
  }
  console.log(`🎗️ Belt Items seeded (${defaultBelts.length} items)`);

  // 5. Seed Starter Projects (Multiple to showcase 3-primary + pagination)
  const defaultProjects = [
    {
      slug: "smart-bus-monitoring-system",
      title: "Smart Bus Monitoring System",
      summary: "Real-time IoT bus tracking with YOLO-powered violation detection, live GPS telemetry, geofencing, and a full passenger ETA portal.",
      description: "Five-layer architecture: ESP32-S3 CAM + NEO-M8N GPS for telemetry and on-demand image capture. Firebase Realtime Database relays position, speed, and heading to an Express.js backend handling Kalman filtering and geofencing via Turf.js. YOLO11n-cls classifier (via ONNX Runtime in-process) confirms or dismisses stop-zone violations. PostgreSQL/Prisma persistence feeds a Next.js admin dashboard and a passenger search/ETA view.",
      techTags: ["ESP32-S3", "YOLO11n", "ONNX Runtime", "Firebase", "Express.js", "Turf.js", "Next.js", "PostgreSQL", "Prisma", "TypeScript", "Kalman Filter", "Socket.io"],
      liveUrl: null,
      repoUrl: null,
      featured: true,
      order: 0,
    },
    {
      slug: "ora-voice-sales-agent",
      title: "ORA — Voice-First AI Sales Agent",
      summary: "Multi-tenant, voice-first autonomous sales agent delivered as a single <script> embed with real-time Gemini Live audio streaming and full commerce checkout.",
      description: "ORA is a SaaS platform that lets merchants embed a real-time AI voice/chat agent on any storefront. It behaves like a human salesperson: it knows the merchant catalog, understands store policy, remembers context across sessions, and executes full transactions — search, compare, add to cart, and order placement.\n\nArchitected as a high-throughput monorepo: NestJS 11+ backend with Google Gemini Live API for bidirectional audio streaming, text-embedding-004 for vector RAG retrieval with fallback cascades, MongoDB for tenant-scoped business isolation, Redis 7 + BullMQ for queues and sessions, and dual billing via Stripe (USD) and bKash (BDT). Fronted by a Next.js 16+ merchant dashboard and SuperAdmin command center.",
      techTags: ["NestJS", "Next.js 16", "Gemini Live API", "RAG / Vector", "MongoDB", "Redis", "BullMQ", "WebSockets", "Stripe", "bKash", "Docker", "Caddy"],
      liveUrl: "http://45.132.158.59/",
      repoUrl: "https://github.com/EnamulBokshi/Ora-voice-agent",
      featured: true,
      order: 1,
    },
    {
      slug: "adcut-ai-video-editor",
      title: "Adcut — AI Video Editor & Unified Timeline",
      summary: "General-purpose AI video editor built around a unified-timeline paradigm with deterministic EditOp mutations, Skia-rendered animated captions, and FFmpeg rendering.",
      description: "Traditional AI video tools treat editing as a black box. Adcut takes the opposite approach: raw footage lands on a real multi-track timeline, while conversational AI operations execute as deterministic timeline mutations (EditOp) with mathematical scope enforcement.\n\nRuns 100% offline out-of-the-box with bundled static FFmpeg binaries, or scales with cloud providers. Key subsystems include an intelligent multilingual rough-cut engine with whole-word boundary integrity, acoustic loudness & visual motion dynamics, Skia-powered frame-by-frame text layers (@napi-rs/canvas) bypassing FFmpeg libass limitations for complex scripts (Bengali & English), and a decoupled background worker fleet with atomic job leasing.",
      techTags: ["Next.js 16", "React 19", "TypeScript", "Tailwind CSS v4", "FFmpeg", "Skia / Canvas", "Prisma", "PostgreSQL", "Docker", "Whisper STT", "Zustand"],
      liveUrl: null,
      repoUrl: null,
      featured: true,
      order: 2,
    },
    {
      slug: "interactive-portfolio-v2",
      title: "Dynamic Interactive Portfolio",
      summary: "Modern developer portfolio with real-time DB-backed content, glassmorphic UI, and interactive contact inbox.",
      description: "A showcase portfolio built with Next.js App Router, Tailwind CSS v4, Framer Motion, and PostgreSQL. Features complete admin dashboard, custom session auth, and real-time email notification loops.",
      techTags: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Prisma", "PostgreSQL", "Docker"],
      liveUrl: "https://enamulbokshi.com",
      repoUrl: "https://github.com/EnamulBokshi/portfolio-v2",
      featured: true,
      order: 2,
    },
    {
      slug: "cloud-metrics-orchestrator",
      title: "Cloud Infrastructure Observability",
      summary: "Distributed microservices monitoring dashboard with real-time metrics telemetry and automated alerts.",
      description: "High-throughput metric ingestion pipeline processing millions of events per minute using Node.js streams, Redis Pub/Sub, and PostgreSQL timeseries aggregations with glassmorphic charts.",
      techTags: ["TypeScript", "Node.js", "Redis", "Docker", "PostgreSQL", "Tailwind CSS"],
      liveUrl: "https://metrics.enamul.dev",
      repoUrl: "https://github.com/EnamulBokshi/cloud-metrics",
      featured: true,
      order: 3,
    },
    {
      slug: "realtime-collab-canvas",
      title: "Real-time Collaboration Engine",
      summary: "Multiplayer state synchronization canvas with conflict-free replicated data types (CRDTs).",
      description: "Low-latency collaborative editor supporting live cursor presence, optimistic UI reconciliation, and end-to-end WebSocket persistence for distributed engineering teams.",
      techTags: ["React", "WebSockets", "CRDTs", "TypeScript", "Tailwind CSS", "Next.js"],
      liveUrl: "https://collab.enamul.dev",
      repoUrl: "https://github.com/EnamulBokshi/collab-canvas",
      featured: true,
      order: 3,
    },
    {
      slug: "ai-workflow-automation-agent",
      title: "Autonomous AI Agent & RAG Pipeline",
      summary: "Agentic workflow orchestrator executing multi-step LLM tool calling, real-time voice streaming with SSE, and RAG knowledge retrieval.",
      description: "Engineered scalable background task workers with priority queues, structured JSON validation with Zod, and resilient fallback strategies for autonomous generative AI pipelines.",
      techTags: ["NestJS", "Next.js", "OpenAI / Claude", "Zod", "Docker", "TypeScript", "PostgreSQL"],
      liveUrl: "https://ai-agent.enamul.dev",
      repoUrl: "https://github.com/EnamulBokshi/ai-agent-pipeline",
      featured: false,
      order: 4,
    },
    {
      slug: "secure-auth-gateway",
      title: "Zero-Trust Auth & Session Gateway",
      summary: "High-performance cryptographic session verification proxy with rate limiting and audit logging.",
      description: "Lightweight, edge-compatible authentication middleware enforcing JWT verification with jose, brute-force IP throttling, and seamless token rotation.",
      techTags: ["Next.js 16 Proxy", "jose", "bcryptjs", "TypeScript", "Redis"],
      liveUrl: "https://auth.enamul.dev",
      repoUrl: "https://github.com/EnamulBokshi/secure-gateway",
      featured: false,
      order: 5,
    },
  ];

  for (const proj of defaultProjects) {
    const existing = await prisma.project.findFirst({ where: { slug: proj.slug } });
    if (!existing) {
      await prisma.project.create({ data: proj });
    }
  }
  console.log(`🚀 Projects seeded (${defaultProjects.length} projects)`);

  // 6. Seed Starter Achievement
  const existingAchievement = await prisma.achievement.findFirst();
  if (!existingAchievement) {
    await prisma.achievement.create({
      data: {
        title: "Full Stack Engineering Excellence",
        description: "Recognized for building robust, scalable web applications with state-of-the-art developer experience and sleek design aesthetics.",
        issuer: "Professional Recognition",
        date: new Date(),
        order: 1,
      },
    });
    console.log("🏆 Sample Achievement seeded");
  }

  // 7. Seed Work Experiences
  const defaultExperiences = [
    {
      role: "Software Engineer",
      company: "Hype Corporation",
      companyUrl: "https://example.com",
      location: "Dhaka, Bangladesh / Remote",
      startDate: new Date("2023-01-01"),
      endDate: null,
      current: true,
      description: "Designing end-to-end product architectures, comprehensive ERDs, AI RAG services, real-time voice & SSE chat systems, and high-throughput SaaS backends.",
      highlights: [
        "Architected complete product systems from initial ERD design to automated database migrations using PostgreSQL (Prisma) and MongoDB (Mongoose).",
        "Engineered production RAG AI services featuring real-time chat and voice interaction streaming over Server-Sent Events (SSE).",
        "Designed and developed scalable SaaS backends with NestJS, Node.js, Express, and high-throughput Redis caching layers.",
        "Collaborated with frontend teams to implement optimized client-side caching (TanStack Query) and Next.js SSR, SSG, CSR, and ISR rendering strategies.",
        "Automated containerization and production deployments across VPS and Vercel environments using Docker and CI/CD pipelines."
      ],
      techTags: ["NestJS", "Node.js", "Express", "Next.js", "Supabase", "TanStack Query", "Prisma ORM", "Mongoose", "PostgreSQL", "MongoDB", "Redis", "Docker"],
      order: 1,
    },
  ];

  for (const exp of defaultExperiences) {
    const existing = await prisma.experience.findFirst({
      where: { role: exp.role, company: exp.company },
    });
    if (!existing) {
      await prisma.experience.create({ data: exp });
    } else {
      await prisma.experience.update({
        where: { id: existing.id },
        data: exp,
      });
    }
  }
  console.log(`💼 Work Experiences seeded (${defaultExperiences.length} roles)`);

  // 8. Seed Active CV
  const existingCv = await prisma.cV.findFirst({ where: { isActive: true } });
  if (!existingCv) {
    await prisma.cV.create({
      data: {
        fileUrl: "https://example.com/enamul-bokshi-cv.pdf",
        versionLabel: "Enamul_Bokshi_Resume_2026.pdf",
        isActive: true,
        uploadedAt: new Date(),
      },
    });
    console.log("📄 Active CV seeded");
  }

  console.log("✅ Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
