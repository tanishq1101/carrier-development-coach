import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { AtsReport } from "../engines/ats";
import type { ParsedResume } from "../engines/resume-parser";
import type { JobNeeds, MatchReport } from "../engines/jd-match";
import type { SkillsReport } from "../engines/skills-gap";
import type { AnswerScore, InterviewReport, QuestionRubric } from "../engines/interview";
import type { ReadinessSnapshot } from "../engines/cycle";
import type { PortfolioContent } from "../engines/portfolio";
import type { ResumeAiNotes } from "../services/resume";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull();
const owner = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

/* ── Identity ─────────────────────────────────────────────────────────
   Clerk holds the sign-in. This row is the person inside the product, and
   every other table hangs off user.id, so deleting it removes everything
   they own. */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** Empty for accounts from before Clerk until their owner signs in again. */
  clerkId: text("clerk_id").unique(),
  /** A copy for display and export. Not unique: Clerk decides who holds an address. */
  email: text("email"),
  phone: text("phone"),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  syncedAt: timestamp("synced_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* session, account, verification and server_secret belonged to the sign-in used before Clerk. Nothing reads
   them now. They stay until every deployment runs on Clerk, so going back is possible, then can be dropped. */

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: owner(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: owner(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/* ── Career profile and cycle ─────────────────────────────────────── */

export const profile = pgTable("profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  targetRole: text("target_role"),
  level: text("level").$type<"entry" | "mid" | "senior" | "lead">().default("entry").notNull(),
  country: text("country"),
  remoteOnly: boolean("remote_only").default(false).notNull(),
  hoursPerWeek: integer("hours_per_week").default(6).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const cycle = pgTable(
  "cycle",
  {
    id: id(),
    userId: owner(),
    number: integer("number").notNull(),
    status: text("status").$type<"active" | "completed">().default("active").notNull(),
    snapshot: jsonb("snapshot").$type<ReadinessSnapshot>(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("cycle_user_number_idx").on(t.userId, t.number),
    // The database, not the app, guarantees one open cycle per person.
    uniqueIndex("cycle_one_active_idx")
      .on(t.userId)
      .where(sql`${t.status} = 'active'`),
  ],
);

/* ── Stage 1: resume ──────────────────────────────────────────────── */

export const resume = pgTable(
  "resume",
  {
    id: id(),
    userId: owner(),
    cycleId: text("cycle_id").references(() => cycle.id, { onDelete: "set null" }),
    version: integer("version").notNull(),
    fileName: text("file_name").notNull(),
    rawText: text("raw_text").notNull(),
    parsed: jsonb("parsed").$type<ParsedResume>().notNull(),
    ats: jsonb("ats").$type<AtsReport>().notNull(),
    atsScore: integer("ats_score").notNull(),
    aiNotes: jsonb("ai_notes").$type<ResumeAiNotes>(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("resume_user_version_idx").on(t.userId, t.version)],
);

/* ── Stage 2: skills ──────────────────────────────────────────────── */

export const skillAnalysis = pgTable(
  "skill_analysis",
  {
    id: id(),
    userId: owner(),
    cycleId: text("cycle_id").references(() => cycle.id, { onDelete: "set null" }),
    resumeId: text("resume_id").references(() => resume.id, { onDelete: "set null" }),
    role: text("role").notNull(),
    score: integer("score").notNull(),
    report: jsonb("report").$type<SkillsReport>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("skill_analysis_user_idx").on(t.userId, t.createdAt)],
);

/** Skills people confirm themselves, on top of what the resume shows. */
export const userSkill = pgTable(
  "user_skill",
  {
    userId: owner(),
    skill: text("skill").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.skill] })],
);

/* ── Stage 3: plan ────────────────────────────────────────────────── */

export const planTask = pgTable(
  "plan_task",
  {
    id: id(),
    userId: owner(),
    cycleId: text("cycle_id").references(() => cycle.id, { onDelete: "set null" }),
    source: text("source").$type<"resume" | "skills" | "interview" | "job" | "own">().notNull(),
    /** Stable per finding, so re-running an analysis never duplicates a task. */
    dedupeKey: text("dedupe_key").notNull(),
    title: text("title").notNull(),
    detail: text("detail").default("").notNull(),
    skill: text("skill"),
    link: text("link"),
    hours: real("hours").default(1).notNull(),
    priority: integer("priority").default(50).notNull(),
    status: text("status").$type<"todo" | "doing" | "done">().default("todo").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("plan_task_dedupe_idx").on(t.userId, t.dedupeKey),
    index("plan_task_user_idx").on(t.userId, t.status),
  ],
);

/* ── Stage 4: jobs ────────────────────────────────────────────────── */

/** Shared cache of public listings. Holds no user data. */
export const listing = pgTable(
  "listing",
  {
    id: text("id").primaryKey(), // "<source>:<external id>"
    source: text("source").notNull(),
    title: text("title").notNull(),
    company: text("company").notNull(),
    location: text("location").default("").notNull(),
    remote: boolean("remote").default(false).notNull(),
    url: text("url").notNull(),
    description: text("description").notNull(),
    salary: text("salary"),
    /** What the ad asks for, read once when it's fetched. */
    needs: jsonb("needs").$type<JobNeeds>().notNull(),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("listing_fetched_idx").on(t.fetchedAt)],
);

/** One row per feed or feed+query, so a refresh happens once, not per visitor. */
export const feedState = pgTable("feed_state", {
  key: text("key").primaryKey(),
  refreshedAt: timestamp("refreshed_at", { withTimezone: true }).notNull(),
  ok: boolean("ok").default(true).notNull(),
  count: integer("count").default(0).notNull(),
  listingIds: jsonb("listing_ids").$type<string[]>().default([]).notNull(),
});

export type JobStatus = "saved" | "applied" | "interviewing" | "offer" | "closed";

export const job = pgTable(
  "job",
  {
    id: id(),
    userId: owner(),
    cycleId: text("cycle_id").references(() => cycle.id, { onDelete: "set null" }),
    listingKey: text("listing_key").notNull(),
    source: text("source").notNull(),
    title: text("title").notNull(),
    company: text("company").notNull(),
    location: text("location").default("").notNull(),
    url: text("url"),
    description: text("description").notNull(),
    salary: text("salary"),
    matchScore: integer("match_score"),
    match: jsonb("match").$type<MatchReport>(),
    status: text("status").$type<JobStatus>().default("saved").notNull(),
    notes: text("notes").default("").notNull(),
    coverLetter: text("cover_letter"),
    coverLetterBy: text("cover_letter_by"),
    appliedAt: timestamp("applied_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("job_user_listing_idx").on(t.userId, t.listingKey),
    index("job_user_status_idx").on(t.userId, t.status),
  ],
);

/* ── Stage 5: interview ───────────────────────────────────────────── */

export const interview = pgTable(
  "interview",
  {
    id: id(),
    userId: owner(),
    cycleId: text("cycle_id").references(() => cycle.id, { onDelete: "set null" }),
    jobId: text("job_id").references(() => job.id, { onDelete: "set null" }),
    role: text("role").notNull(),
    company: text("company"),
    level: text("level").notNull(),
    kind: text("kind").$type<"technical" | "behavioural" | "mixed">().notNull(),
    secure: boolean("secure").default(false).notNull(),
    /** Issued when a tab opens the session. A second tab replaces it and the first is refused. */
    seat: text("seat"),
    questionCount: integer("question_count").notNull(),
    status: text("status").$type<"active" | "completed" | "abandoned">().default("active").notNull(),
    score: integer("score"),
    integrityScore: integer("integrity_score"),
    report: jsonb("report").$type<InterviewReport>(),
    createdAt: createdAt(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [index("interview_user_idx").on(t.userId, t.createdAt)],
);

export const interviewQuestion = pgTable(
  "interview_question",
  {
    id: id(),
    interviewId: text("interview_id")
      .notNull()
      .references(() => interview.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    kind: text("kind").$type<"technical" | "behavioural" | "code">().notNull(),
    persona: text("persona").notNull(),
    prompt: text("prompt").notNull(),
    /** Never sent to the browser while the interview is running. */
    rubric: jsonb("rubric").$type<QuestionRubric>().notNull(),
    seconds: integer("seconds").notNull(),
    askedAt: timestamp("asked_at", { withTimezone: true }),
    answer: text("answer"),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
    late: boolean("late").default(false).notNull(),
    score: jsonb("score").$type<AnswerScore>(),
  },
  (t) => [uniqueIndex("interview_question_pos_idx").on(t.interviewId, t.position)],
);

export const integrityEvent = pgTable(
  "integrity_event",
  {
    id: id(),
    interviewId: text("interview_id")
      .notNull()
      .references(() => interview.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    detail: text("detail"),
    at: timestamp("at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("integrity_event_interview_idx").on(t.interviewId)],
);

/* ── Coach, portfolio, activity ───────────────────────────────────── */

export const coachMessage = pgTable(
  "coach_message",
  {
    id: id(),
    userId: owner(),
    role: text("role").$type<"user" | "coach">().notNull(),
    content: text("content").notNull(),
    tab: text("tab"),
    createdAt: createdAt(),
  },
  (t) => [index("coach_message_user_idx").on(t.userId, t.createdAt)],
);

export const portfolio = pgTable("portfolio", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  published: boolean("published").default(false).notNull(),
  content: jsonb("content").$type<PortfolioContent>().notNull(),
  updatedAt: updatedAt(),
});

/** What people say about the product. One each, and none is public until `approved` is switched on in the database. */
export const review = pgTable(
  "review",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    detail: text("detail").default("").notNull(),
    text: text("text").notNull(),
    approved: boolean("approved").default(false).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("review_approved_idx").on(t.approved, t.updatedAt)],
);

export const activity = pgTable(
  "activity",
  {
    id: id(),
    userId: owner(),
    type: text("type").notNull(),
    summary: text("summary").notNull(),
    href: text("href"),
    createdAt: createdAt(),
  },
  (t) => [index("activity_user_idx").on(t.userId, t.createdAt)],
);

/** Counters live in the database so limits hold across serverless instances. */
export const rateLimit = pgTable("rate_limit", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

/** Values the server makes for itself on first use, such as the key that signs sessions. */
export const serverSecret = pgTable("server_secret", {
  name: text("name").primaryKey(),
  value: text("value").notNull(),
});

export const interviewRelations = relations(interview, ({ many }) => ({
  questions: many(interviewQuestion),
  events: many(integrityEvent),
}));
export const interviewQuestionRelations = relations(interviewQuestion, ({ one }) => ({
  interview: one(interview, {
    fields: [interviewQuestion.interviewId],
    references: [interview.id],
  }),
}));
export const integrityEventRelations = relations(integrityEvent, ({ one }) => ({
  interview: one(interview, {
    fields: [integrityEvent.interviewId],
    references: [interview.id],
  }),
}));
