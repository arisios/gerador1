import { eq, and, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  projects, InsertProject, Project,
  pains, InsertPain, Pain,
  carousels, InsertCarousel, Carousel,
  images, InsertImage, Image,
  imageLibrary, InsertImageLibraryItem, ImageLibraryItem,
  referenceImages, InsertReferenceImage, ReferenceImage,
  solutionInsights, InsertSolutionInsight, SolutionInsight,
  approvedTexts, InsertApprovedText, ApprovedText,
  reelProjects, InsertReelProject, ReelProject,
  reelScripts, InsertReelScript, ReelScript,
  reelSlides, InsertReelSlide, ReelSlide,
  userVoices, InsertUserVoice, UserVoice,
  generatedReels, InsertGeneratedReel, GeneratedReel,
  presetVoices, InsertPresetVoice, PresetVoice
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============ USER FUNCTIONS ============

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ PROJECT FUNCTIONS ============

export async function createProject(project: InsertProject): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(projects).values(project);
  return result[0].insertId;
}

export async function getProjectsByUser(userId: number): Promise<Project[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(projects).where(eq(projects.userId, userId)).orderBy(desc(projects.updatedAt));
}

export async function getProjectById(id: number): Promise<Project | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  return result[0];
}

export async function updateProject(id: number, data: Partial<InsertProject>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(projects).set(data).where(eq(projects.id, id));
}

export async function deleteProject(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(carousels).where(eq(carousels.projectId, id));
  await db.delete(pains).where(eq(pains.projectId, id));
  await db.delete(images).where(eq(images.projectId, id));
  await db.delete(projects).where(eq(projects.id, id));
}

// ============ PAIN FUNCTIONS ============

export async function createPains(painsList: InsertPain[]): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  if (painsList.length > 0) {
    await db.insert(pains).values(painsList);
  }
}

export async function getPainsByProject(projectId: number): Promise<Pain[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(pains).where(eq(pains.projectId, projectId));
}

export async function getPainById(id: number): Promise<Pain | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(pains).where(eq(pains.id, id)).limit(1);
  return result[0];
}

export async function updatePain(id: number, data: Partial<InsertPain>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(pains).set(data).where(eq(pains.id, id));
}

export async function deletePainsByProject(projectId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(pains).where(eq(pains.projectId, projectId));
}

// ============ CAROUSEL FUNCTIONS ============

export async function createCarousels(carouselsList: InsertCarousel[]): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  if (carouselsList.length > 0) {
    await db.insert(carousels).values(carouselsList);
  }
}

export async function getCarouselsByProject(projectId: number): Promise<Carousel[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(carousels).where(eq(carousels.projectId, projectId));
}

export async function getCarouselsByPain(painId: number): Promise<Carousel[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(carousels).where(eq(carousels.painId, painId));
}

export async function getCarouselById(id: number): Promise<Carousel | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(carousels).where(eq(carousels.id, id)).limit(1);
  return result[0];
}

export async function updateCarousel(id: number, data: Partial<InsertCarousel>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(carousels).set(data).where(eq(carousels.id, id));
}

export async function updateCarouselsBatch(ids: number[], data: Partial<InsertCarousel>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  for (const id of ids) {
    await db.update(carousels).set(data).where(eq(carousels.id, id));
  }
}

export async function deleteCarouselsByProject(projectId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(carousels).where(eq(carousels.projectId, projectId));
}

export async function deleteCarouselsByPain(painId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(carousels).where(eq(carousels.painId, painId));
}

// ============ IMAGE FUNCTIONS ============

export async function createImage(image: InsertImage): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(images).values(image);
  return result[0].insertId;
}

export async function getImagesByProject(projectId: number): Promise<Image[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(images).where(eq(images.projectId, projectId));
}

export async function getImagesByType(projectId: number, type: Image["type"]): Promise<Image[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(images).where(
    and(eq(images.projectId, projectId), eq(images.type, type))
  );
}

export async function deleteImage(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(images).where(eq(images.id, id));
}

export async function deleteImagesByProject(projectId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(images).where(eq(images.projectId, projectId));
}

// ============ IMAGE LIBRARY FUNCTIONS ============

export async function createImageLibraryItem(item: InsertImageLibraryItem): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(imageLibrary).values(item);
  return result[0].insertId;
}

export async function getImageLibraryByUser(userId: number): Promise<ImageLibraryItem[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(imageLibrary).where(eq(imageLibrary.userId, userId)).orderBy(desc(imageLibrary.createdAt));
}

export async function getImageLibraryByType(userId: number, type: ImageLibraryItem["type"]): Promise<ImageLibraryItem[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(imageLibrary).where(
    and(eq(imageLibrary.userId, userId), eq(imageLibrary.type, type))
  ).orderBy(desc(imageLibrary.createdAt));
}

export async function incrementImageLibraryUsage(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const item = await db.select().from(imageLibrary).where(eq(imageLibrary.id, id)).limit(1);
  if (item[0]) {
    await db.update(imageLibrary).set({ usageCount: item[0].usageCount + 1 }).where(eq(imageLibrary.id, id));
  }
}

export async function deleteImageLibraryItem(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(imageLibrary).where(eq(imageLibrary.id, id));
}

// ============ REFERENCE IMAGE FUNCTIONS ============

export async function createReferenceImage(ref: InsertReferenceImage): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(referenceImages).values(ref);
  return result[0].insertId;
}

export async function getReferenceImagesByUser(userId: number): Promise<ReferenceImage[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(referenceImages).where(eq(referenceImages.userId, userId)).orderBy(desc(referenceImages.createdAt));
}

export async function getReferenceImageById(id: number): Promise<ReferenceImage | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(referenceImages).where(eq(referenceImages.id, id)).limit(1);
  return result[0];
}

export async function deleteReferenceImage(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(referenceImages).where(eq(referenceImages.id, id));
}


// ============ FINALIZED CAROUSEL FUNCTIONS ============

export async function getFinalizedCarouselsByProject(projectId: number): Promise<Carousel[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(carousels).where(
    and(eq(carousels.projectId, projectId), eq(carousels.isFinalized, 1))
  ).orderBy(desc(carousels.updatedAt));
}

export async function getPendingCarouselsByProject(projectId: number): Promise<Carousel[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(carousels).where(
    and(
      eq(carousels.projectId, projectId), 
      eq(carousels.isFinalized, 0),
      eq(carousels.status, "approved")
    )
  ).orderBy(carousels.number);
}

export async function finalizeCarousel(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(carousels).set({ isFinalized: 1 }).where(eq(carousels.id, id));
}

export async function incrementCarouselDownloadCount(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const carousel = await db.select().from(carousels).where(eq(carousels.id, id)).limit(1);
  if (carousel[0]) {
    await db.update(carousels).set({ 
      downloadCount: carousel[0].downloadCount + 1 
    }).where(eq(carousels.id, id));
  }
}

export async function approveAllPendingCarousels(projectId: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get count of pending carousels
  const pending = await db.select().from(carousels).where(
    and(
      eq(carousels.projectId, projectId),
      eq(carousels.status, "pending")
    )
  );
  
  // Update all pending to approved
  await db.update(carousels).set({ status: "approved" }).where(
    and(
      eq(carousels.projectId, projectId),
      eq(carousels.status, "pending")
    )
  );
  
  return pending.length;
}

export async function deleteCarousel(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(carousels).where(eq(carousels.id, id));
}

export async function deleteAllPendingCarousels(projectId: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get count of pending carousels (status pending OR approved but not finalized)
  const pending = await db.select().from(carousels).where(
    and(
      eq(carousels.projectId, projectId),
      eq(carousels.isFinalized, 0)
    )
  );
  
  // Delete all non-finalized carousels
  await db.delete(carousels).where(
    and(
      eq(carousels.projectId, projectId),
      eq(carousels.isFinalized, 0)
    )
  );
  
  return pending.length;
}

export async function autoAssignImagesToCarousels(projectId: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get all approved carousels without images
  const pendingCarousels = await db.select().from(carousels).where(
    and(
      eq(carousels.projectId, projectId),
      eq(carousels.status, "approved"),
      eq(carousels.isFinalized, 0)
    )
  );
  
  // Get all images for this project
  const projectImages = await db.select().from(images).where(eq(images.projectId, projectId));
  
  // Group images by type
  const imagesByType: Record<string, typeof projectImages> = {
    hook: projectImages.filter(img => img.type === "hook"),
    slide1: projectImages.filter(img => img.type === "slide1"),
    slide2: projectImages.filter(img => img.type === "slide2"),
    msgSub: projectImages.filter(img => img.type === "msgSub"),
    cta: projectImages.filter(img => img.type === "cta"),
  };
  
  let assignedCount = 0;
  
  for (let i = 0; i < pendingCarousels.length; i++) {
    const carousel = pendingCarousels[i];
    const updateData: Partial<InsertCarousel> = {};
    
    // Assign images using round-robin
    if (imagesByType.hook.length > 0 && !carousel.hookImageUrl) {
      updateData.hookImageUrl = imagesByType.hook[i % imagesByType.hook.length].url;
    }
    if (imagesByType.slide1.length > 0 && !carousel.slide1ImageUrl) {
      updateData.slide1ImageUrl = imagesByType.slide1[i % imagesByType.slide1.length].url;
    }
    if (imagesByType.slide2.length > 0 && !carousel.slide2ImageUrl) {
      updateData.slide2ImageUrl = imagesByType.slide2[i % imagesByType.slide2.length].url;
    }
    if (imagesByType.msgSub.length > 0 && !carousel.msgSubImageUrl) {
      updateData.msgSubImageUrl = imagesByType.msgSub[i % imagesByType.msgSub.length].url;
    }
    if (imagesByType.cta.length > 0 && !carousel.ctaImageUrl) {
      updateData.ctaImageUrl = imagesByType.cta[i % imagesByType.cta.length].url;
    }
    
    if (Object.keys(updateData).length > 0) {
      await db.update(carousels).set(updateData).where(eq(carousels.id, carousel.id));
      assignedCount++;
    }
  }
  
  return assignedCount;
}

// ============ SOLUTION INSIGHTS FUNCTIONS ============

export async function saveSolutionInsights(data: {
  projectId: number;
  solutionType: string;
  solutionName: string;
  solutionDescription: string | null;
  benefits: string;
  targetAudience: string;
  toneOfVoice: string;
  keywords: string;
}): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(solutionInsights).values({
    projectId: data.projectId,
    solutionType: data.solutionType,
    solutionName: data.solutionName,
    solutionDescription: data.solutionDescription,
    benefits: data.benefits,
    targetAudience: data.targetAudience,
    toneOfVoice: data.toneOfVoice,
    keywords: data.keywords,
  });
  
  return result[0].insertId;
}

export async function getLatestSolutionInsights(projectId: number): Promise<SolutionInsight | null> {
  const db = await getDb();
  if (!db) return null;
  
  const results = await db.select().from(solutionInsights)
    .where(eq(solutionInsights.projectId, projectId))
    .orderBy(desc(solutionInsights.createdAt))
    .limit(1);
  
  return results[0] || null;
}

// ============ APPROVED TEXTS FUNCTIONS ============

export async function saveApprovedText(data: {
  userId: number;
  projectId: number;
  carouselId: number;
  niche: string;
  painName: string;
  solutionType: string | null;
  title: string | null;
  description: string | null;
  hookText: string;
  slide1Text: string;
  slide2Text: string;
  msgSubText: string;
  ctaText: string;
}): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(approvedTexts).values({
    userId: data.userId,
    projectId: data.projectId,
    carouselId: data.carouselId,
    niche: data.niche,
    painName: data.painName,
    solutionType: data.solutionType,
    title: data.title,
    description: data.description,
    hookText: data.hookText,
    slide1Text: data.slide1Text,
    slide2Text: data.slide2Text,
    msgSubText: data.msgSubText,
    ctaText: data.ctaText,
    usageCount: 1,
  });
  
  return result[0].insertId;
}

export async function getApprovedTextsByProject(projectId: number): Promise<ApprovedText[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(approvedTexts)
    .where(eq(approvedTexts.projectId, projectId))
    .orderBy(desc(approvedTexts.createdAt));
}

export async function incrementApprovedTextUsage(id: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  
  const existing = await db.select().from(approvedTexts).where(eq(approvedTexts.id, id));
  if (existing[0]) {
    await db.update(approvedTexts)
      .set({ usageCount: existing[0].usageCount + 1 })
      .where(eq(approvedTexts.id, id));
  }
}

// ============================================
// GERADOR DE REELS - Funções de Banco de Dados
// ============================================

// ============ REEL PROJECT FUNCTIONS ============

export async function createReelProject(project: InsertReelProject): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(reelProjects).values(project);
  return result[0].insertId;
}

export async function getReelProjectsByUser(userId: number): Promise<ReelProject[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(reelProjects).where(eq(reelProjects.userId, userId)).orderBy(desc(reelProjects.updatedAt));
}

export async function getReelProjectById(id: number): Promise<ReelProject | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(reelProjects).where(eq(reelProjects.id, id)).limit(1);
  return result[0];
}

export async function updateReelProject(id: number, data: Partial<InsertReelProject>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(reelProjects).set(data).where(eq(reelProjects.id, id));
}

export async function deleteReelProject(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Delete all related data
  const scripts = await db.select().from(reelScripts).where(eq(reelScripts.projectId, id));
  for (const script of scripts) {
    await db.delete(reelSlides).where(eq(reelSlides.scriptId, script.id));
  }
  await db.delete(reelScripts).where(eq(reelScripts.projectId, id));
  await db.delete(generatedReels).where(eq(generatedReels.projectId, id));
  await db.delete(reelProjects).where(eq(reelProjects.id, id));
}

// ============ REEL SCRIPT FUNCTIONS ============

export async function createReelScript(script: InsertReelScript): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(reelScripts).values(script);
  return result[0].insertId;
}

export async function getReelScriptsByProject(projectId: number): Promise<ReelScript[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(reelScripts).where(eq(reelScripts.projectId, projectId)).orderBy(desc(reelScripts.createdAt));
}

export async function getReelScriptById(id: number): Promise<ReelScript | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(reelScripts).where(eq(reelScripts.id, id)).limit(1);
  return result[0];
}

export async function updateReelScript(id: number, data: Partial<InsertReelScript>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(reelScripts).set(data).where(eq(reelScripts.id, id));
}

export async function deleteReelScript(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(reelSlides).where(eq(reelSlides.scriptId, id));
  await db.delete(reelScripts).where(eq(reelScripts.id, id));
}

export async function approveReelScript(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(reelScripts).set({ status: "approved" }).where(eq(reelScripts.id, id));
}

export async function rejectReelScript(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(reelScripts).set({ status: "rejected" }).where(eq(reelScripts.id, id));
}

// ============ REEL SLIDE FUNCTIONS ============

export async function createReelSlides(slides: InsertReelSlide[]): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  if (slides.length > 0) {
    await db.insert(reelSlides).values(slides);
  }
}

export async function getReelSlidesByScript(scriptId: number): Promise<ReelSlide[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(reelSlides).where(eq(reelSlides.scriptId, scriptId));
}

export async function updateReelSlide(id: number, data: Partial<InsertReelSlide>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(reelSlides).set(data).where(eq(reelSlides.id, id));
}

export async function deleteReelSlidesByScript(scriptId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(reelSlides).where(eq(reelSlides.scriptId, scriptId));
}

// ============ USER VOICE FUNCTIONS ============

export async function createUserVoice(voice: InsertUserVoice): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(userVoices).values(voice);
  return result[0].insertId;
}

export async function getUserVoicesByUser(userId: number): Promise<UserVoice[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(userVoices).where(eq(userVoices.userId, userId));
}

export async function getUserVoiceById(id: number): Promise<UserVoice | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(userVoices).where(eq(userVoices.id, id)).limit(1);
  return result[0];
}

export async function deleteUserVoice(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(userVoices).where(eq(userVoices.id, id));
}

export async function setDefaultUserVoice(userId: number, voiceId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Reset all voices for user
  await db.update(userVoices).set({ isDefault: 0 }).where(eq(userVoices.userId, userId));
  // Set the selected one as default
  await db.update(userVoices).set({ isDefault: 1 }).where(eq(userVoices.id, voiceId));
}

// ============ PRESET VOICE FUNCTIONS ============

export async function getPresetVoices(): Promise<PresetVoice[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(presetVoices).where(eq(presetVoices.isActive, 1));
}

export async function createPresetVoice(voice: InsertPresetVoice): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(presetVoices).values(voice);
  return result[0].insertId;
}

// ============ GENERATED REEL FUNCTIONS ============

export async function createGeneratedReel(reel: InsertGeneratedReel): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(generatedReels).values(reel);
  return result[0].insertId;
}

export async function getGeneratedReelsByProject(projectId: number): Promise<GeneratedReel[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(generatedReels).where(eq(generatedReels.projectId, projectId)).orderBy(desc(generatedReels.createdAt));
}

export async function getGeneratedReelById(id: number): Promise<GeneratedReel | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(generatedReels).where(eq(generatedReels.id, id)).limit(1);
  return result[0];
}

export async function incrementReelDownloadCount(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const reel = await db.select().from(generatedReels).where(eq(generatedReels.id, id)).limit(1);
  if (reel[0]) {
    await db.update(generatedReels).set({ downloadCount: reel[0].downloadCount + 1 }).where(eq(generatedReels.id, id));
  }
}

export async function deleteGeneratedReel(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(generatedReels).where(eq(generatedReels.id, id));
}


// ============ ADDITIONAL REEL FUNCTIONS ============

export async function approveAllDraftScripts(projectId: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const drafts = await db.select().from(reelScripts).where(
    and(
      eq(reelScripts.projectId, projectId),
      eq(reelScripts.status, "draft")
    )
  );
  
  await db.update(reelScripts).set({ status: "approved" }).where(
    and(
      eq(reelScripts.projectId, projectId),
      eq(reelScripts.status, "draft")
    )
  );
  
  return drafts.length;
}

export async function deleteAllDraftScripts(projectId: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const drafts = await db.select().from(reelScripts).where(
    and(
      eq(reelScripts.projectId, projectId),
      eq(reelScripts.status, "draft")
    )
  );
  
  // Delete slides for each draft script
  for (const script of drafts) {
    await db.delete(reelSlides).where(eq(reelSlides.scriptId, script.id));
  }
  
  // Delete all draft scripts
  await db.delete(reelScripts).where(
    and(
      eq(reelScripts.projectId, projectId),
      eq(reelScripts.status, "draft")
    )
  );
  
  return drafts.length;
}

export async function updateReelSlideVideo(id: number, videoUrl: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(reelSlides).set({ videoUrl }).where(eq(reelSlides.id, id));
}

export async function updateReelSlideAudio(scriptId: number, audioUrl: string, subtitlesJson: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(reelScripts).set({ 
    audioUrl,
    subtitlesJson 
  }).where(eq(reelScripts.id, scriptId));
}

export async function getApprovedScriptsByProject(projectId: number): Promise<ReelScript[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(reelScripts).where(
    and(
      eq(reelScripts.projectId, projectId),
      eq(reelScripts.status, "approved")
    )
  ).orderBy(desc(reelScripts.createdAt));
}

export async function updateGeneratedReel(id: number, data: Partial<InsertGeneratedReel>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(generatedReels).set(data).where(eq(generatedReels.id, id));
}
