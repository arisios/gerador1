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
  name: varchar("name", { length: 255 }).notNull(), // Nome da marca
  niche: varchar("niche", { length: 255 }).notNull(), // Cliente ideal / público-alvo
  nicheDescription: text("nicheDescription"), // Descrição detalhada do cliente ideal
  solution: text("solution"), // Produto/solução que será promovido
  solutionDescription: text("solutionDescription"), // Características que tornam o produto a solução
  idealClient: text("idealClient"), // Descrição do cliente ideal (para quem o produto é a solução perfeita)
  templateType: varchar("templateType", { length: 50 }).default("educational"), // Tipo de template padrão
  generationMode: mysqlEnum("generationMode", ["fast", "assertive"]).default("fast").notNull(), // Modo de geração: rápido (5 slides fixos) ou assertivo (templates variados)
  quizCompleted: int("quizCompleted").default(0).notNull(), // Se o quiz foi completado
  status: mysqlEnum("status", ["quiz", "discovery", "selection", "generation", "texts", "images", "assembly", "complete"]).default("quiz").notNull(),
  totalCarousels: int("totalCarousels").default(0).notNull(),
  totalReels: int("totalReels").default(0).notNull(),
  currentBatchId: varchar("currentBatchId", { length: 50 }), // ID do lote atual sendo trabalhado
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
  category: mysqlEnum("category", ["common", "secondary", "unexplored"]).default("common").notNull(), // Categoria da dor
  intensity: int("intensity").default(5).notNull(), // Intensidade da dor (1-10)
  recommendedCount: int("recommendedCount").default(20).notNull(),
  selectedCount: int("selectedCount").default(0).notNull(),
  selectedCarousels: int("selectedCarousels").default(0).notNull(), // Quantidade de carrosséis selecionados
  selectedReels: int("selectedReels").default(0).notNull(), // Quantidade de reels selecionados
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
  templateType: varchar("templateType", { length: 50 }).default("educational"), // Tipo de template do carrossel
  slideCount: int("slideCount").default(5).notNull(), // Número de slides baseado no template
  title: text("title"),
  description: text("description"),
  hookText: text("hookText"),
  slide1Text: text("slide1Text"),
  slide2Text: text("slide2Text"),
  slide3Text: text("slide3Text"), // Para templates com mais slides
  slide4Text: text("slide4Text"), // Para templates com mais slides
  slide5Text: text("slide5Text"), // Para templates com mais slides
  msgSubText: text("msgSubText"),
  ctaText: text("ctaText"),
  slidesJson: json("slidesJson"), // JSON com todos os slides para flexibilidade
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  hookImageUrl: text("hookImageUrl"),
  slide1ImageUrl: text("slide1ImageUrl"),
  slide2ImageUrl: text("slide2ImageUrl"),
  slide3ImageUrl: text("slide3ImageUrl"), // Para templates com mais slides
  slide4ImageUrl: text("slide4ImageUrl"), // Para templates com mais slides
  slide5ImageUrl: text("slide5ImageUrl"), // Para templates com mais slides
  msgSubImageUrl: text("msgSubImageUrl"),
  ctaImageUrl: text("ctaImageUrl"),
  textStyle: json("textStyle"),
  isFinalized: int("isFinalized").default(0).notNull(),
  downloadCount: int("downloadCount").default(0).notNull(),
  batchId: varchar("batchId", { length: 50 }), // Identificador do lote de criação (formato: YYYYMMDD_HHMMSS)
  batchName: varchar("batchName", { length: 255 }), // Nome do lote (ex: "Campanha Janeiro")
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
  batchId: varchar("batchId", { length: 50 }), // Identificador do lote (para separar imagens por geração)
  type: mysqlEnum("type", ["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]).notNull(),
  category: varchar("category", { length: 255 }), // Categoria temática (ex: pessoa_frustrada, solucao_app)
  prompt: text("prompt"), // Prompt usado para gerar a imagem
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
  type: mysqlEnum("type", ["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]).notNull(),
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


// ============================================
// GERADOR DE REELS - Módulo Separado
// ============================================

/**
 * Reel Projects - stores Reel generation projects (separate from carousel projects)
 */
export const reelProjects = mysqlTable("reelProjects", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  niche: varchar("niche", { length: 255 }).notNull(),
  solution: text("solution"), // Produto/solução promovido
  solutionDescription: text("solutionDescription"),
  status: mysqlEnum("status", ["script", "videos", "voice", "preview", "complete"]).default("script").notNull(),
  totalReels: int("totalReels").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ReelProject = typeof reelProjects.$inferSelect;
export type InsertReelProject = typeof reelProjects.$inferInsert;

/**
 * Reel Scripts - stores AI-generated scripts for Reels
 */
export const reelScripts = mysqlTable("reelScripts", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  hookText: text("hookText"), // Gancho inicial (3s)
  hookDuration: int("hookDuration").default(3).notNull(), // segundos
  slide1Text: text("slide1Text"),
  slide1Duration: int("slide1Duration").default(3).notNull(),
  slide2Text: text("slide2Text"),
  slide2Duration: int("slide2Duration").default(3).notNull(),
  slide3Text: text("slide3Text"),
  slide3Duration: int("slide3Duration").default(3).notNull(),
  ctaText: text("ctaText"), // Call to action final
  ctaDuration: int("ctaDuration").default(3).notNull(),
  totalDuration: int("totalDuration").default(15).notNull(), // máximo 25s
  status: mysqlEnum("status", ["draft", "approved", "rejected"]).default("draft").notNull(),
  // TTS fields
  audioUrl: text("audioUrl"), // URL do áudio TTS gerado
  audioFileKey: varchar("audioFileKey", { length: 512 }),
  subtitlesJson: text("subtitlesJson"), // JSON com timestamps das legendas
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ReelScript = typeof reelScripts.$inferSelect;
export type InsertReelScript = typeof reelScripts.$inferInsert;

/**
 * Reel Slides - stores individual slides/scenes for a Reel
 */
export const reelSlides = mysqlTable("reelSlides", {
  id: int("id").autoincrement().primaryKey(),
  scriptId: int("scriptId").notNull(),
  slideNumber: int("slideNumber").notNull(), // 1-5
  slideType: mysqlEnum("slideType", ["hook", "slide1", "slide2", "slide3", "cta"]).notNull(),
  text: text("text"),
  duration: int("duration").default(3).notNull(), // máximo 5s
  videoUrl: text("videoUrl"), // URL do vídeo (upload ou gerado)
  videoFileKey: varchar("videoFileKey", { length: 512 }),
  videoSource: mysqlEnum("videoSource", ["upload", "ai_generated"]).default("upload"),
  audioUrl: text("audioUrl"), // URL do áudio TTS
  audioFileKey: varchar("audioFileKey", { length: 512 }),
  subtitlesJson: json("subtitlesJson"), // Timestamps das legendas
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ReelSlide = typeof reelSlides.$inferSelect;
export type InsertReelSlide = typeof reelSlides.$inferInsert;

/**
 * User Voices - stores cloned voices for users
 */
export const userVoices = mysqlTable("userVoices", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  voiceId: varchar("voiceId", { length: 255 }).notNull(), // ID da voz na API (ElevenLabs)
  provider: varchar("provider", { length: 50 }).default("elevenlabs").notNull(),
  sampleAudioUrl: text("sampleAudioUrl"), // Áudio original usado para clonagem
  isDefault: int("isDefault").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type UserVoice = typeof userVoices.$inferSelect;
export type InsertUserVoice = typeof userVoices.$inferInsert;

/**
 * Generated Reels - stores final rendered Reels
 */
export const generatedReels = mysqlTable("generatedReels", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  scriptId: int("scriptId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  videoUrl: text("videoUrl").notNull(), // URL do vídeo final
  videoFileKey: varchar("videoFileKey", { length: 512 }).notNull(),
  thumbnailUrl: text("thumbnailUrl"),
  duration: int("duration").notNull(), // segundos
  fileSize: int("fileSize"), // bytes
  voiceId: int("voiceId"), // Referência à voz usada
  subtitleStyle: json("subtitleStyle"), // Estilo das legendas
  downloadCount: int("downloadCount").default(0).notNull(),
  expiresAt: timestamp("expiresAt"), // Para limpeza automática
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GeneratedReel = typeof generatedReels.$inferSelect;
export type InsertGeneratedReel = typeof generatedReels.$inferInsert;

/**
 * Preset Voices - stores pre-defined voices available for all users
 */
export const presetVoices = mysqlTable("presetVoices", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  voiceId: varchar("voiceId", { length: 255 }).notNull(), // ID na API
  provider: varchar("provider", { length: 50 }).default("elevenlabs").notNull(),
  gender: mysqlEnum("gender", ["male", "female", "neutral"]).notNull(),
  language: varchar("language", { length: 10 }).default("pt-BR").notNull(),
  description: text("description"),
  sampleAudioUrl: text("sampleAudioUrl"),
  isActive: int("isActive").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PresetVoice = typeof presetVoices.$inferSelect;
export type InsertPresetVoice = typeof presetVoices.$inferInsert;


/**
 * Carousel Templates - defines the structure of different carousel types
 * Each template has a specific number of slides and image types
 */
export const carouselTemplates = mysqlTable("carouselTemplates", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(), // Ex: "Dor → Solução", "Educacional"
  slug: varchar("slug", { length: 100 }).notNull().unique(), // Ex: "dor-solucao", "educacional"
  description: text("description"), // Descrição do template
  slideCount: int("slideCount").notNull(), // Número de slides (3, 5, 7, etc.)
  slidesConfig: json("slidesConfig").notNull(), // JSON com configuração de cada slide
  // Exemplo: [{ "position": 1, "type": "hook", "label": "GANCHO", "imageType": "impacto_visual" }, ...]
  imageTypes: json("imageTypes").notNull(), // JSON com tipos de imagem necessários
  // Exemplo: [{ "type": "impacto_visual", "description": "Imagem de impacto para gancho", "suggestedPrompt": "..." }, ...]
  isSystem: int("isSystem").default(1).notNull(), // 1 = template do sistema, 0 = criado pelo usuário
  userId: int("userId"), // Se for template do usuário
  isActive: int("isActive").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CarouselTemplate = typeof carouselTemplates.$inferSelect;
export type InsertCarouselTemplate = typeof carouselTemplates.$inferInsert;

/**
 * Reel Templates - defines the structure of different reel types
 */
export const reelTemplates = mysqlTable("reelTemplates", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  description: text("description"),
  slideCount: int("slideCount").notNull(), // Número de cenas/slides
  duration: int("duration").default(15).notNull(), // Duração total em segundos
  slidesConfig: json("slidesConfig").notNull(), // Configuração de cada cena
  videoTypes: json("videoTypes").notNull(), // Tipos de vídeo/b-roll necessários
  isSystem: int("isSystem").default(1).notNull(),
  userId: int("userId"),
  isActive: int("isActive").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ReelTemplate = typeof reelTemplates.$inferSelect;
export type InsertReelTemplate = typeof reelTemplates.$inferInsert;

/**
 * Project Image Types - stores the image types needed for a specific project
 * Based on template + AI analysis of content
 */
export const projectImageTypes = mysqlTable("projectImageTypes", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  category: varchar("category", { length: 100 }).notNull(), // Ex: "pessoa_frustrada", "solucao_app"
  description: text("description"), // Descrição do tipo de imagem
  prompt: text("prompt"), // Prompt para geração com IA
  minQuantity: int("minQuantity").default(5).notNull(), // Quantidade mínima necessária
  forSlideTypes: json("forSlideTypes"), // Para quais tipos de slide (hook, slide1, etc.)
  isAiGenerated: int("isAiGenerated").default(1).notNull(), // Se foi gerado pela análise de IA
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ProjectImageType = typeof projectImageTypes.$inferSelect;
export type InsertProjectImageType = typeof projectImageTypes.$inferInsert;


/**
 * Template Prompts - stores customized prompts for each slide type per project/template
 */
export const templatePrompts = mysqlTable("templatePrompts", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  templateType: varchar("templateType", { length: 100 }).notNull(), // Ex: "educational", "list", "before_after"
  slideType: varchar("slideType", { length: 50 }).notNull(), // Ex: "hook", "slide1", "slide2", "msgSub", "cta"
  prompt: text("prompt").notNull(), // Prompt customizado pelo usuário
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TemplatePrompt = typeof templatePrompts.$inferSelect;
export type InsertTemplatePrompt = typeof templatePrompts.$inferInsert;


/**
 * Style Presets - stores saved text style configurations
 */
export const stylePresets = mysqlTable("stylePresets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  styleConfig: json("styleConfig").notNull(), // JSON com todas as configurações de estilo
  isDefault: int("isDefault").default(0).notNull(), // Se é o preset padrão do usuário
  usageCount: int("usageCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StylePreset = typeof stylePresets.$inferSelect;
export type InsertStylePreset = typeof stylePresets.$inferInsert;
