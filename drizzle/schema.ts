import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Projects table - stores carousel generation projects
 */
export const projects = mysqlTable("projects", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  niche: varchar("niche", { length: 255 }).notNull(),
  solution: text("solution"), // Produto/solução que será promovido nos carrosséis
  solutionDescription: text("solutionDescription"), // Descrição detalhada do produto/solução
  status: mysqlEnum("status", ["discovery", "texts", "images", "assembly", "complete"]).default("discovery").notNull(),
  totalCarousels: int("totalCarousels").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

/**
 * Pains table - stores discovered pains for a project
 */
export const pains = mysqlTable("pains", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  recommendedCount: int("recommendedCount").default(20).notNull(),
  selectedCount: int("selectedCount").default(0).notNull(),
  isSelected: int("isSelected").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Pain = typeof pains.$inferSelect;
export type InsertPain = typeof pains.$inferInsert;

/**
 * Carousels table - stores individual carousels with their texts
 */
export const carousels = mysqlTable("carousels", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  painId: int("painId").notNull(),
  number: varchar("number", { length: 20 }).notNull(),
  title: text("title"),
  description: text("description"),
  hookText: text("hookText"),
  slide1Text: text("slide1Text"),
  slide2Text: text("slide2Text"),
  msgSubText: text("msgSubText"),
  ctaText: text("ctaText"),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  hookImageUrl: text("hookImageUrl"),
  slide1ImageUrl: text("slide1ImageUrl"),
  slide2ImageUrl: text("slide2ImageUrl"),
  msgSubImageUrl: text("msgSubImageUrl"),
  ctaImageUrl: text("ctaImageUrl"),
  textStyle: json("textStyle"),
  isFinalized: int("isFinalized").default(0).notNull(),
  downloadCount: int("downloadCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Carousel = typeof carousels.$inferSelect;
export type InsertCarousel = typeof carousels.$inferInsert;

/**
 * Images table - stores uploaded images organized by type
 */
export const images = mysqlTable("images", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  type: mysqlEnum("type", ["hook", "slide1", "slide2", "msgSub", "cta"]).notNull(),
  filename: varchar("filename", { length: 255 }).notNull(),
  url: text("url").notNull(),
  fileKey: varchar("fileKey", { length: 512 }).notNull(),
  mimeType: varchar("mimeType", { length: 100 }).notNull(),
  width: int("width"),
  height: int("height"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Image = typeof images.$inferSelect;
export type InsertImage = typeof images.$inferInsert;

/**
 * Image Library - stores reusable AI-generated images across projects
 */
export const imageLibrary = mysqlTable("imageLibrary", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  type: mysqlEnum("type", ["hook", "slide1", "slide2", "msgSub", "cta"]).notNull(),
  prompt: text("prompt").notNull(),
  url: text("url").notNull(),
  fileKey: varchar("fileKey", { length: 512 }).notNull(),
  referenceImageUrl: text("referenceImageUrl"),
  tags: text("tags"),
  usageCount: int("usageCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ImageLibraryItem = typeof imageLibrary.$inferSelect;
export type InsertImageLibraryItem = typeof imageLibrary.$inferInsert;

/**
 * Reference Images - stores reference images for consistent AI generation
 */
export const referenceImages = mysqlTable("referenceImages", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  url: text("url").notNull(),
  fileKey: varchar("fileKey", { length: 512 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ReferenceImage = typeof referenceImages.$inferSelect;
export type InsertReferenceImage = typeof referenceImages.$inferInsert;

/**
 * Solution Insights - stores AI-generated insights about solutions
 */
export const solutionInsights = mysqlTable("solutionInsights", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  solutionType: varchar("solutionType", { length: 100 }).notNull(), // e-book, app, curso, etc.
  solutionName: varchar("solutionName", { length: 255 }).notNull(),
  solutionDescription: text("solutionDescription"),
  benefits: json("benefits"), // Array of main benefits
  targetAudience: text("targetAudience"),
  toneOfVoice: text("toneOfVoice"),
  keywords: json("keywords"), // Array of relevant keywords
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SolutionInsight = typeof solutionInsights.$inferSelect;
export type InsertSolutionInsight = typeof solutionInsights.$inferInsert;

/**
 * Approved Texts - stores user-approved carousel texts for reuse
 */
export const approvedTexts = mysqlTable("approvedTexts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  projectId: int("projectId"),
  carouselId: int("carouselId"),
  niche: varchar("niche", { length: 255 }).notNull(),
  painName: varchar("painName", { length: 255 }),
  solutionType: varchar("solutionType", { length: 100 }),
  title: text("title"),
  description: text("description"),
  hookText: text("hookText"),
  slide1Text: text("slide1Text"),
  slide2Text: text("slide2Text"),
  msgSubText: text("msgSubText"),
  ctaText: text("ctaText"),
  usageCount: int("usageCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ApprovedText = typeof approvedTexts.$inferSelect;
export type InsertApprovedText = typeof approvedTexts.$inferInsert;
