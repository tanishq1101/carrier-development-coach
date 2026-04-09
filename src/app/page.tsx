import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import {
  FileText,
  Shield,
  Lightbulb,
  Mic,
  Globe,
  ArrowRight,
  Sparkles,
  Zap,
  TrendingUp,
  ChevronRight,
  CheckCircle2,
  Star,
  Users,
  Award,
  BookOpen,
  Rocket,
  Brain,
  Target,
  Search,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

/* ── Tools ─────────────────────────────────────── */
const tools = [
  {
    icon: Shield,
    name: "Resume Analyser",
    tagline: "Diagnose & Improve",
    desc: "AI-powered bias detection, ATS scoring, and comprehensive feedback with actionable improvement suggestions.",
    color: "#6366f1",
    bg: "#6366f115",
    href: "/dashboard/bias",
    tag: "Diagnose",
    features: ["Bias Detection", "ATS Score", "Content Quality", "Suggestions"],
    number: "01",
  },
  {
    icon: Lightbulb,
    name: "Skill Suggester",
    tagline: "Bridge Skill Gaps",
    desc: "Discover exactly what skills your target role needs — with salary benchmarks, learning roadmaps, and certifications.",
    color: "#10b981",
    bg: "#10b98115",
    href: "/dashboard/skills",
    tag: "Upskill",
    features: ["Skill Gap Analysis", "Salary Data", "Learning Path", "Certs"],
    number: "02",
  },
  {
    icon: Mic,
    name: "Mock Interviewer",
    tagline: "Practice & Excel",
    desc: "Simulate real interviews with AI-generated questions. Get live scored feedback on your answers instantly.",
    color: "#f59e0b",
    bg: "#f59e0b15",
    href: "/dashboard/interview",
    tag: "Practice",
    features: ["AI Questions", "Live Session", "Scored Feedback", "History"],
    number: "03",
  },
  {
    icon: Globe,
    name: "Portfolio Website",
    tagline: "Showcase & Impress",
    desc: "Build a stunning professional portfolio that showcases your skills, projects, and achievements — live online.",
    color: "#8b5cf6",
    bg: "#8b5cf615",
    href: "/dashboard/portfolio",
    tag: "Present",
    features: ["Project Showcase", "Skills Display", "Contact Form", "Admin"],
    number: "04",
  },
];

/* ── Testimonials ───────────────────────────────── */
const testimonials = [
  {
    name: "Priya Sharma",
    role: "Software Engineer @ Google",
    avatar: "PS",
    color: "#6366f1",
    text: "CareerCDC's pipeline is genius. The Resume Analyser flagged issues I never noticed, and Mock Interviewer prepped me for Google SWE rounds perfectly. Got the offer in 6 weeks!",
    stars: 5,
  },
  {
    name: "Arjun Mehta",
    role: "Data Scientist @ Microsoft",
    avatar: "AM",
    color: "#10b981",
    text: "The Skill Suggester mapped out exactly which skills I needed. Salary benchmarks were spot-on. This saved me months of career confusion — highly recommend.",
    stars: 5,
  },
  {
    name: "Sneha Patel",
    role: "Product Manager @ Razorpay",
    avatar: "SP",
    color: "#f59e0b",
    text: "I went from zero to polished portfolio in one afternoon. The 4-tool pipeline feels like a personal career coach. Mock interviews were scary-accurate to real PM rounds!",
    stars: 5,
  },
];

/* ── Stats ──────────────────────────────────────── */
const stats = [
  { value: "12K+", label: "Resumes Analysed", icon: FileText, color: "#6366f1" },
  { value: "8.5K+", label: "Skills Mapped", icon: Target, color: "#10b981" },
  { value: "5.2K+", label: "Mock Interviews", icon: Mic, color: "#f59e0b" },
  { value: "3.1K+", label: "Portfolios Launched", icon: Globe, color: "#8b5cf6" },
];

/* ── Journey ────────────────────────────────────── */
const journey = [
  { num: "01", title: "Sign Up Free", desc: "Create your account in 30 seconds. No credit card required, ever.", color: "#6366f1" },
  { num: "02", title: "Analyse Your Resume", desc: "Upload your resume and get instant AI-powered feedback and ATS score." , color: "#10b981" },
  { num: "03", title: "Upskill & Interview", desc: "Bridge your skill gaps and ace mock interviews with real-time AI coaching.", color: "#f59e0b" },
  { num: "04", title: "Launch Your Portfolio", desc: "Ship a stunning live portfolio and walk into your interviews with confidence.", color: "#8b5cf6" },
];

/* ── Why CareerCDC ──────────────────────────────── */
const features = [
  { icon: Brain, title: "AI-Native", desc: "Every tool is powered by Gemini & Groq — the most capable AI models available.", color: "#6366f1" },
  { icon: Zap, title: "Lightning Fast", desc: "Resume analysed under 30 seconds. Action items in your hands before coffee cools.", color: "#f59e0b" },
  { icon: TrendingUp, title: "Real Market Data", desc: "Salary benchmarks and skill trends pulled live from current job market data.", color: "#10b981" },
  { icon: Award, title: "Proven Results", desc: "12,000+ users have used our pipeline to land better roles at top companies.", color: "#8b5cf6" },
  { icon: BookOpen, title: "Structured Learning", desc: "Curated roadmaps from beginner to advanced — no more guessing what to learn next.", color: "#f59e0b" },
  { icon: Rocket, title: "End-to-End Pipeline", desc: "Resume → Skills → Interview → Portfolio. One guided platform, zero guesswork.", color: "#6366f1" },
];

export default async function LandingPage() {
  const { userId } = await auth();
  const isSignedIn = !!userId;

  return (
    <div className="min-h-screen" style={{ background: "var(--surface-base)", color: "var(--on-surface)" }}>

      {/* ── Ambient Background Blobs ─────────────── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] rounded-full blur-[120px]"
          style={{ background: "color-mix(in srgb, var(--primary-dim, #6366f1) 8%, transparent)" }}
        />
        <div
          className="absolute bottom-[-15%] left-[-8%] w-[500px] h-[500px] rounded-full blur-[100px]"
          style={{ background: "color-mix(in srgb, #8b5cf6 6%, transparent)" }}
        />
        <div
          className="absolute top-[45%] left-[40%] w-[350px] h-[350px] rounded-full blur-[90px]"
          style={{ background: "color-mix(in srgb, #10b981 4%, transparent)" }}
        />
      </div>

      {/* ══════════════════════════════════════════
          NAVBAR
      ══════════════════════════════════════════ */}
      <header className="navbar">
        <nav className="max-w-7xl mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "color-mix(in srgb, var(--primary-dim, #6366f1) 15%, transparent)" }}
            >
              <Sparkles className="w-4 h-4" style={{ color: "var(--primary, #6366f1)" }} />
            </div>
            <span className="text-lg font-bold" style={{ color: "var(--on-surface)" }}>
              Career<span style={{ color: "var(--primary, #6366f1)" }}>CDC</span>
            </span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-7 text-sm font-medium" style={{ color: "var(--on-surface-variant)" }}>
            <a href="#tools" className="hover:text-on-surface transition-colors" style={{ color: "inherit" }}>Tools</a>
            <a href="#how-it-works" className="hover:text-on-surface transition-colors" style={{ color: "inherit" }}>How It Works</a>
            <a href="#features" className="hover:text-on-surface transition-colors" style={{ color: "inherit" }}>Features</a>
            <a href="#testimonials" className="hover:text-on-surface transition-colors" style={{ color: "inherit" }}>Reviews</a>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {isSignedIn ? (
              <Link href="/dashboard" className="btn-primary text-sm px-5 py-2">
                Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link href="/sign-in" className="btn-ghost text-sm px-4 py-2 hidden sm:inline-flex">
                  Sign In
                </Link>
                <Link href="/sign-up" className="btn-primary text-sm px-4 sm:px-5 py-2">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* ══════════════════════════════════════════
          HERO SECTION
      ══════════════════════════════════════════ */}
      <section className="relative z-10 max-w-5xl mx-auto px-5 md:px-10 pt-24 pb-20 text-center">

        {/* Hero floating shapes */}
        <div className="absolute -top-8 left-8 w-14 h-14 rounded-xl rotate-12 float"
          style={{ background: "color-mix(in srgb, #6366f1 18%, transparent)", border: "1px solid color-mix(in srgb, #6366f1 25%, transparent)" }} />
        <div className="absolute top-16 right-4 w-10 h-10 rounded-full float-slow"
          style={{ background: "color-mix(in srgb, #10b981 12%, transparent)", border: "1px solid color-mix(in srgb, #10b981 20%, transparent)" }} />
        <div className="absolute bottom-24 left-4 w-8 h-8 rounded-lg rotate-45 float"
          style={{ background: "color-mix(in srgb, #8b5cf6 15%, transparent)", border: "1px solid color-mix(in srgb, #8b5cf6 25%, transparent)", animationDelay: "1s" }} />
        <div className="absolute top-32 right-16 w-6 h-6 rounded rotate-12 float-slow"
          style={{ background: "color-mix(in srgb, #f59e0b 18%, transparent)", border: "1px solid color-mix(in srgb, #f59e0b 28%, transparent)", animationDelay: "2s" }} />

        {/* Badge */}
        <div className="animate-in inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-8"
          style={{ background: "color-mix(in srgb, var(--primary-dim, #6366f1) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--primary-dim, #6366f1) 20%, transparent)" }}>
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-[11px] font-semibold tracking-widest uppercase" style={{ color: "var(--primary, #6366f1)" }}>
            AI-Powered Career Pipeline
          </span>
        </div>

        {/* Headline */}
        <h1 className="text-display mb-5 animate-in-delay" style={{ color: "var(--on-surface)" }}>
          Your Career,{" "}
          <span className="shimmer-text">Supercharged</span>
          <br className="hidden md:block" /> by Artificial Intelligence
        </h1>

        {/* Subheading */}
        <p className="text-base md:text-lg mb-10 max-w-2xl mx-auto leading-relaxed animate-in-delay-2"
          style={{ color: "var(--on-surface-variant)" }}>
          Analyse your resume, bridge skill gaps, ace mock interviews, and launch a stunning
          portfolio — all in one guided AI career pipeline.
        </p>

        {/* Hero Search / CTA Bar */}
        <div className="animate-in-delay-2 mb-5">
          {isSignedIn ? (
            <Link href="/dashboard" className="btn-primary text-base px-10 py-3.5 pulse-glow mx-auto">
              Open My Dashboard <ArrowRight className="w-5 h-5" />
            </Link>
          ) : (
            <div className="hero-search">
              <Search className="w-4 h-4 shrink-0" style={{ color: "var(--outline)" }} />
              <input
                type="text"
                placeholder="Where do you want your career to go?"
                readOnly
              />
              <Link href="/sign-in" className="hero-search-cta">
                Start Free <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Taglines under search */}
        {!isSignedIn && (
          <p className="text-xs animate-in-delay-3 mb-14" style={{ color: "var(--on-surface-variant)" }}>
            ✨ Free to start &nbsp;·&nbsp; No credit card &nbsp;·&nbsp; 4 AI career tools in one place
          </p>
        )}

        {/* Stats Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl mx-auto animate-in-delay-3">
          {stats.map((s) => (
            <div key={s.label} className="stat-card flex flex-col items-center gap-1.5">
              <s.icon className="w-[18px] h-[18px]" style={{ color: s.color }} />
              <p className="text-2xl font-extrabold animate-count" style={{ color: "var(--on-surface)" }}>
                {s.value}
              </p>
              <p className="text-xs leading-tight text-center" style={{ color: "var(--on-surface-variant)" }}>
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════
          CORE TOOLS SECTION
      ══════════════════════════════════════════ */}
      <section id="tools" className="relative z-10 max-w-7xl mx-auto px-5 md:px-10 py-24">
        {/* Section header */}
        <div className="text-center mb-16">
          <div className="section-badge mb-5">
            <Zap className="w-3 h-3" />
            The Career Pipeline
          </div>
          <h2 className="text-headline mb-4" style={{ color: "var(--on-surface)" }}>
            Four Tools · One Mission
          </h2>
          <p className="max-w-lg mx-auto" style={{ color: "var(--on-surface-variant)" }}>
            Each tool builds on the last. Follow the pipeline from diagnosis to
            presentation and emerge job-ready.
          </p>
        </div>

        {/* Connector line (desktop) */}
        <div className="hidden xl:flex items-center justify-center gap-0 mb-8 relative px-[calc(12.5%+1rem)]">
          <div className="flex-1 h-[2px] rounded"
            style={{ background: "linear-gradient(to right, #6366f150, #10b98150, #f59e0b50, #8b5cf650)" }} />
        </div>

        {/* Tool Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {tools.map((tool) => (
            <div
              key={tool.name}
              className="tool-card group"
              style={{ borderColor: `${tool.color}18` }}
            >
              {/* Glow on hover */}
              <div
                className="absolute top-0 right-0 w-28 h-28 rounded-full blur-[60px] opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                style={{ background: `${tool.color}20` }}
              />

              {/* Number */}
              <span className="text-[10px] font-black tracking-widest" style={{ color: `${tool.color}60` }}>
                {tool.number}
              </span>

              {/* Icon + Tag */}
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center relative shrink-0 transition-transform group-hover:scale-110"
                  style={{ background: tool.bg }}
                >
                  <div className="absolute inset-0 rounded-xl ping-slow" style={{ background: `${tool.color}25` }} />
                  <tool.icon className="w-5 h-5 relative z-10" style={{ color: tool.color }} />
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.15em]" style={{ color: tool.color }}>
                    {tool.tag}
                  </p>
                  <h3 className="text-base font-bold" style={{ color: "var(--on-surface)" }}>{tool.name}</h3>
                </div>
              </div>

              {/* Tagline */}
              <p className="text-xs font-semibold" style={{ color: tool.color }}>{tool.tagline}</p>

              {/* Description */}
              <p className="text-sm leading-relaxed flex-1" style={{ color: "var(--on-surface-variant)" }}>
                {tool.desc}
              </p>

              {/* Feature tags */}
              <div className="flex flex-wrap gap-1.5">
                {tool.features.map((f) => (
                  <span
                    key={f}
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ color: tool.color, background: `${tool.color}10`, border: `1px solid ${tool.color}22` }}
                  >
                    {f}
                  </span>
                ))}
              </div>

              {/* CTA */}
              {isSignedIn ? (
                <Link
                  href={tool.href}
                  className="inline-flex items-center gap-1 text-xs font-bold opacity-0 group-hover:opacity-100 transition-all mt-auto"
                  style={{ color: tool.color }}
                >
                  Launch Tool <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <Link
                  href="/sign-in"
                  className="inline-flex items-center gap-1 text-xs font-bold opacity-0 group-hover:opacity-100 transition-all mt-auto"
                  style={{ color: tool.color }}
                >
                  Try Free <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          ))}
        </div>

        {/* Pipeline CTA */}
        {!isSignedIn && (
          <div className="text-center mt-12">
            <Link href="/sign-in" className="btn-primary text-base px-10 py-3.5 mx-auto pulse-glow">
              Begin the Pipeline <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        )}
      </section>

      {/* ══════════════════════════════════════════
          HOW IT WORKS
      ══════════════════════════════════════════ */}
      <section id="how-it-works" className="relative z-10 py-24"
        style={{ background: "var(--surface-low)" }}>
        <div className="max-w-6xl mx-auto px-5 md:px-10">
          <div className="text-center mb-16">
            <div className="section-badge mb-5">
              <BookOpen className="w-3 h-3" />
              How It Works
            </div>
            <h2 className="text-headline mb-4" style={{ color: "var(--on-surface)" }}>
              Your Journey in 4 Stages
            </h2>
            <p className="max-w-md mx-auto" style={{ color: "var(--on-surface-variant)" }}>
              Start wherever you are. Complete each stage at your own pace.
              The platform remembers your progress.
            </p>
          </div>

          {/* Steps grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {journey.map((item, idx) => (
              <div key={item.num} className="card relative group text-center">
                {/* Connector arrow (desktop) */}
                {idx < journey.length - 1 && (
                  <div className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 items-center justify-center rounded-full"
                    style={{ background: "var(--surface-high)", border: "1px solid var(--border-card)" }}>
                    <ChevronRight className="w-3 h-3" style={{ color: "var(--on-surface-variant)" }} />
                  </div>
                )}

                {/* Circle number */}
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 relative"
                  style={{ background: `${item.color}12`, border: `2px solid ${item.color}25` }}
                >
                  <span className="text-xl font-extrabold" style={{ color: item.color }}>{item.num}</span>
                </div>

                <h3 className="text-base font-bold mb-2" style={{ color: "var(--on-surface)" }}>{item.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--on-surface-variant)" }}>{item.desc}</p>

                {/* Hover state checkmark */}
                <CheckCircle2
                  className="w-5 h-5 mt-4 mx-auto opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ color: item.color }}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          WHY CAREERCDC / FEATURES
      ══════════════════════════════════════════ */}
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-5 md:px-10 py-24">
        <div className="text-center mb-16">
          <div className="section-badge mb-5" style={{ background: "color-mix(in srgb, #10b981 12%, transparent)", border: "1px solid color-mix(in srgb, #10b981 20%, transparent)", color: "#10b981" }}>
            <Sparkles className="w-3 h-3" />
            Why CareerCDC
          </div>
          <h2 className="text-headline mb-4" style={{ color: "var(--on-surface)" }}>
            Built for Modern Career Growth
          </h2>
          <p className="max-w-lg mx-auto" style={{ color: "var(--on-surface-variant)" }}>
            Everything you need to go from &ldquo;looking for a job&rdquo; to &ldquo;got the offer&rdquo; —
            powered by cutting-edge AI.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <div key={f.title} className="card group relative overflow-hidden">
              <div
                className="absolute top-0 right-0 w-24 h-24 rounded-full blur-[40px] opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: `${f.color}15` }}
              />
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
                style={{ background: `${f.color}12` }}
              >
                <f.icon className="w-5 h-5" style={{ color: f.color }} />
              </div>
              <h3 className="text-base font-semibold mb-2" style={{ color: "var(--on-surface)" }}>{f.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--on-surface-variant)" }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════
          TESTIMONIALS
      ══════════════════════════════════════════ */}
      <section id="testimonials" className="relative z-10 py-24"
        style={{ background: "var(--surface-low)" }}>
        <div className="max-w-7xl mx-auto px-5 md:px-10">
          <div className="text-center mb-16">
            <div className="section-badge mb-5">
              <Users className="w-3 h-3" />
              Success Stories
            </div>
            <h2 className="text-headline mb-4" style={{ color: "var(--on-surface)" }}>
              Loved by Thousands of Job Seekers
            </h2>
            <p className="max-w-md mx-auto" style={{ color: "var(--on-surface-variant)" }}>
              Real people. Real results. Here&rsquo;s what they&rsquo;re saying about CareerCDC.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.name} className="testimonial-card flex flex-col">
                {/* Stars */}
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: t.stars }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current text-amber-400" />
                  ))}
                </div>

                {/* Quote */}
                <p className="text-sm leading-relaxed flex-1 mb-6" style={{ color: "var(--on-surface-variant)" }}>
                  &ldquo;{t.text}&rdquo;
                </p>

                {/* Author */}
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                    style={{ background: `${t.color}20`, color: t.color }}
                  >
                    {t.avatar}
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: "var(--on-surface)" }}>{t.name}</p>
                    <p className="text-xs" style={{ color: "var(--on-surface-variant)" }}>{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          FINAL CTA BANNER
      ══════════════════════════════════════════ */}
      <section className="relative z-10 max-w-7xl mx-auto px-5 md:px-10 py-16 pb-24">
        <div
          className="relative rounded-2xl overflow-hidden py-20 px-8 md:px-16 text-center"
          style={{
            background: "linear-gradient(135deg, #1a1f3c 0%, #1a2540 50%, #0e1d38 100%)",
            border: "1px solid rgba(99, 102, 241, 0.2)",
          }}
        >
          {/* Ambient blobs */}
          <div className="absolute top-0 left-0 w-72 h-72 rounded-full blur-[80px]"
            style={{ background: "#6366f114" }} />
          <div className="absolute bottom-0 right-0 w-72 h-72 rounded-full blur-[80px]"
            style={{ background: "#10b98112" }} />

          <div className="relative z-10">
            <div className="section-badge mb-6 mx-auto" style={{ background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)", color: "#c0c1ff" }}>
              <Rocket className="w-3 h-3" />
              Ready to Launch?
            </div>
            <h2 className="text-headline md:text-4xl font-bold mb-5 text-white">
              Your Next Job Offer Starts Here
            </h2>
            <p className="mb-10 max-w-xl mx-auto text-lg" style={{ color: "rgba(255,255,255,0.65)" }}>
              Join thousands of professionals using CareerCDC&rsquo;s AI pipeline to level up their careers.
              Free, fast, and incredibly powerful.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {isSignedIn ? (
                <Link href="/dashboard" className="btn-primary text-base px-12 py-4">
                  Open Dashboard <ArrowRight className="w-5 h-5" />
                </Link>
              ) : (
                <>
                  <Link href="/sign-in" className="btn-primary text-base px-12 py-4 pulse-glow">
                    🚀 Start Your Career Pipeline
                  </Link>
                  <a href="#tools" className="btn-ghost text-base px-8 py-4" style={{ border: "1px solid rgba(255,255,255,0.2)", color: "rgba(255,255,255,0.8)" }}>
                    See the Tools
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          FOOTER
      ══════════════════════════════════════════ */}
      <footer className="relative z-10 py-14" style={{ borderTop: "1px solid var(--border-card)", background: "var(--surface-low)" }}>
        <div className="max-w-7xl mx-auto px-5 md:px-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
            {/* Brand */}
            <div className="md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5" style={{ color: "var(--primary, #6366f1)" }} />
                <span className="text-base font-bold" style={{ color: "var(--on-surface)" }}>
                  Career<span style={{ color: "var(--primary, #6366f1)" }}>CDC</span>
                </span>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "var(--on-surface-variant)" }}>
                AI-powered career development — from resume to offer letter.
              </p>
            </div>

            {/* Tools */}
            <div>
              <h4 className="text-sm font-bold mb-4 uppercase tracking-wider" style={{ color: "var(--on-surface)" }}>
                Pipeline
              </h4>
              <ul className="space-y-2.5">
                {tools.map((t) => (
                  <li key={t.name}>
                    <a href="#tools" className="text-sm transition-colors hover:underline" style={{ color: "var(--on-surface-variant)" }}>
                      {t.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Platform */}
            <div>
              <h4 className="text-sm font-bold mb-4 uppercase tracking-wider" style={{ color: "var(--on-surface)" }}>
                Platform
              </h4>
              <ul className="space-y-2.5">
                {["Features", "How It Works", "Success Stories", "Pricing"].map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm transition-colors hover:underline" style={{ color: "var(--on-surface-variant)" }}>
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Company */}
            <div>
              <h4 className="text-sm font-bold mb-4 uppercase tracking-wider" style={{ color: "var(--on-surface)" }}>
                Company
              </h4>
              <ul className="space-y-2.5">
                {["About", "Blog", "Privacy Policy", "Terms of Service"].map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm transition-colors hover:underline" style={{ color: "var(--on-surface-variant)" }}>
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4"
            style={{ borderTop: "1px solid var(--border-card)" }}>
            <p className="text-sm" style={{ color: "var(--on-surface-variant)" }}>
              © {new Date().getFullYear()} CareerCDC — Career Development Coach. Built with AI.
            </p>
            <div className="flex items-center gap-6">
              {["Privacy", "Terms", "Contact"].map((l) => (
                <a key={l} href="#" className="text-sm hover:underline transition-colors" style={{ color: "var(--on-surface-variant)" }}>
                  {l}
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
