import { eq, and, desc, isNull } from "drizzle-orm";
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
  presetVoices, InsertPresetVoice, PresetVoice,
  carouselTemplates, InsertCarouselTemplate, CarouselTemplate,
  reelTemplates, InsertReelTemplate, ReelTemplate,
  projectImageTypes, InsertProjectImageType, ProjectImageType,
  templatePrompts, InsertTemplatePrompt, TemplatePrompt,
  stylePresets, InsertStylePreset, StylePreset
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

export async function getCarouselsByProject(projectId: number, batchId?: string): Promise<Carousel[]> {
  const db = await getDb();
  if (!db) return [];
  
  if (batchId) {
    // Se batchId for 'default', buscar carrosséis sem batchId
    if (batchId === 'default') {
      return db.select().from(carousels).where(
        and(eq(carousels.projectId, projectId), isNull(carousels.batchId))
      );
    }
    // Buscar carrosséis do batchId específico
    return db.select().from(carousels).where(
      and(eq(carousels.projectId, projectId), eq(carousels.batchId, batchId))
    );
  }
  
  return db.select().from(carousels).where(eq(carousels.projectId, projectId));
}

// Listar lotes distintos de um projeto
export async function getProjectBatches(projectId: number): Promise<{ batchId: string; batchName: string | null; createdAt: Date; carouselCount: number; templateType: string | null }[]> {
  const db = await getDb();
  if (!db) return [];
  
  // Buscar o projeto para pegar o currentBatchId (lote em criação)
  const projectResult = await db.select().from(projects).where(eq(projects.id, projectId));
  const project = projectResult[0];
  const currentBatchId = project?.currentBatchId;
  
  // Buscar todos os carrosséis do projeto e agrupar por batchId
  const allCarousels = await db.select().from(carousels).where(eq(carousels.projectId, projectId));
  
  // Agrupar por batchId
  const batchMap = new Map<string, { batchId: string; batchName: string | null; createdAt: Date; carouselCount: number; templateType: string | null }>();
  
  // Se tem um currentBatchId que ainda não tem carrosséis, adicionar como lote vazio
  if (currentBatchId && !allCarousels.some(c => c.batchId === currentBatchId)) {
    batchMap.set(currentBatchId, {
      batchId: currentBatchId,
      batchName: null, // Será preenchido depois se necessário
      createdAt: new Date(),
      carouselCount: 0,
      templateType: project?.templateType || null
    });
  }
  
  for (const carousel of allCarousels) {
    const batchId = carousel.batchId || 'default';
    if (!batchMap.has(batchId)) {
      batchMap.set(batchId, {
        batchId,
        batchName: carousel.batchName,
        createdAt: carousel.createdAt,
        carouselCount: 0,
        templateType: carousel.templateType
      });
    }
    const batch = batchMap.get(batchId)!;
    batch.carouselCount++;
    // Usar a data mais antiga como data de criação do lote
    if (carousel.createdAt < batch.createdAt) {
      batch.createdAt = carousel.createdAt;
    }
  }
  
  // Converter para array e ordenar por data (mais recente primeiro)
  return Array.from(batchMap.values()).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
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

export async function deleteCarouselsByBatch(projectId: number, batchId: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(carousels).where(
    and(eq(carousels.projectId, projectId), eq(carousels.batchId, batchId))
  );
}

export async function deleteImagesByBatch(projectId: number, batchId: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(images).where(
    and(eq(images.projectId, projectId), eq(images.batchId, batchId))
  );
}

export async function renameBatch(projectId: number, batchId: string, batchName: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Atualizar o nome do lote em todos os carrosséis do lote
  await db.update(carousels)
    .set({ batchName })
    .where(and(eq(carousels.projectId, projectId), eq(carousels.batchId, batchId)));
}

// ============ IMAGE FUNCTIONS ============

export async function createImage(image: InsertImage): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(images).values(image);
  return result[0].insertId;
}

export async function getImagesByProject(projectId: number, batchId?: string): Promise<Image[]> {
  const db = await getDb();
  if (!db) return [];
  
  if (batchId) {
    // Primeiro tenta buscar imagens com o batchId específico
    const batchImages = await db.select().from(images).where(
      and(eq(images.projectId, projectId), eq(images.batchId, batchId))
    );
    
    // Se encontrou imagens com batchId, retorna elas
    if (batchImages.length > 0) {
      return batchImages;
    }
    
    // Fallback: buscar imagens sem batchId (imagens antigas do projeto)
    return db.select().from(images).where(
      and(eq(images.projectId, projectId), isNull(images.batchId))
    );
  }
  return db.select().from(images).where(eq(images.projectId, projectId));
}

export async function getImagesByType(projectId: number, type: Image["type"], batchId?: string): Promise<Image[]> {
  const db = await getDb();
  if (!db) return [];
  
  if (batchId) {
    return db.select().from(images).where(
      and(
        eq(images.projectId, projectId), 
        eq(images.type, type),
        eq(images.batchId, batchId)
      )
    );
  }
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

export async function getFinalizedCarouselsByProject(projectId: number, batchId?: string): Promise<Carousel[]> {
  const db = await getDb();
  if (!db) return [];
  
  if (batchId) {
    if (batchId === 'default') {
      return db.select().from(carousels).where(
        and(eq(carousels.projectId, projectId), eq(carousels.isFinalized, 1), isNull(carousels.batchId))
      ).orderBy(desc(carousels.updatedAt));
    }
    return db.select().from(carousels).where(
      and(eq(carousels.projectId, projectId), eq(carousels.isFinalized, 1), eq(carousels.batchId, batchId))
    ).orderBy(desc(carousels.updatedAt));
  }
  
  return db.select().from(carousels).where(
    and(eq(carousels.projectId, projectId), eq(carousels.isFinalized, 1))
  ).orderBy(desc(carousels.updatedAt));
}

export async function getPendingCarouselsByProject(projectId: number, batchId?: string): Promise<Carousel[]> {
  const db = await getDb();
  if (!db) return [];
  
  if (batchId) {
    if (batchId === 'default') {
      return db.select().from(carousels).where(
        and(
          eq(carousels.projectId, projectId), 
          eq(carousels.isFinalized, 0),
          eq(carousels.status, "approved"),
          isNull(carousels.batchId)
        )
      ).orderBy(carousels.number);
    }
    return db.select().from(carousels).where(
      and(
        eq(carousels.projectId, projectId), 
        eq(carousels.isFinalized, 0),
        eq(carousels.status, "approved"),
        eq(carousels.batchId, batchId)
      )
    ).orderBy(carousels.number);
  }
  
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

export async function autoAssignImagesToCarousels(projectId: number, batchId?: string): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get all approved carousels without images (filtered by batchId if provided)
  const pendingCarousels = await db.select().from(carousels).where(
    and(
      eq(carousels.projectId, projectId),
      eq(carousels.status, "approved"),
      eq(carousels.isFinalized, 0),
      batchId ? eq(carousels.batchId, batchId) : undefined
    )
  );
  
  // Get all images for this project (filtered by batchId if provided, with fallback to images without batchId)
  let projectImages = await db.select().from(images).where(
    and(
      eq(images.projectId, projectId),
      batchId ? eq(images.batchId, batchId) : undefined
    )
  );
  
  // Fallback: if no images with batchId, get images without batchId
  if (projectImages.length === 0 && batchId) {
    projectImages = await db.select().from(images).where(
      and(
        eq(images.projectId, projectId),
        isNull(images.batchId)
      )
    );
  }
  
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


// ============ CAROUSEL TEMPLATE FUNCTIONS ============

export async function getCarouselTemplates(): Promise<CarouselTemplate[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(carouselTemplates).where(eq(carouselTemplates.isActive, 1));
}

export async function getCarouselTemplateById(id: number): Promise<CarouselTemplate | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(carouselTemplates).where(eq(carouselTemplates.id, id)).limit(1);
  return result[0] || null;
}

export async function getCarouselTemplateBySlug(slug: string): Promise<CarouselTemplate | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(carouselTemplates).where(eq(carouselTemplates.slug, slug)).limit(1);
  return result[0] || null;
}

export async function createCarouselTemplate(template: InsertCarouselTemplate): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(carouselTemplates).values(template);
  return result[0].insertId;
}

export async function seedDefaultCarouselTemplates(): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Verificar se já existem templates
  const existing = await db.select().from(carouselTemplates).limit(1);
  if (existing.length > 0) return;
  
  const defaultTemplates: InsertCarouselTemplate[] = [
    {
      name: "Dor → Solução",
      slug: "dor-solucao",
      description: "Template simples de 3 slides: apresenta o problema, mostra a solução e finaliza com CTA",
      slideCount: 3,
      slidesConfig: JSON.stringify([
        { position: 1, type: "hook", label: "GANCHO", imageType: "problema_dor", description: "Imagem que representa a dor/problema do cliente" },
        { position: 2, type: "slide1", label: "SOLUÇÃO", imageType: "solucao_produto", description: "Imagem do produto/solução" },
        { position: 3, type: "cta", label: "CTA", imageType: "resultado_positivo", description: "Imagem de resultado positivo/chamada para ação" }
      ]),
      imageTypes: JSON.stringify([
        { type: "problema_dor", description: "Pessoa frustrada, situação problemática", suggestedPrompt: "Pessoa com expressão de frustração ou preocupação, ambiente que representa o problema" },
        { type: "solucao_produto", description: "Produto/app em uso, demonstração da solução", suggestedPrompt: "Mockup do app/produto sendo usado, pessoa interagindo com a solução" },
        { type: "resultado_positivo", description: "Pessoa feliz, resultado alcançado", suggestedPrompt: "Pessoa sorrindo, confiante, ambiente positivo representando sucesso" }
      ]),
      isSystem: 1
    },
    {
      name: "Educacional",
      slug: "educacional",
      description: "Template de 5 slides para conteúdo educativo: gancho, problema, solução, benefícios e CTA",
      slideCount: 5,
      slidesConfig: JSON.stringify([
        { position: 1, type: "hook", label: "GANCHO", imageType: "impacto_visual", description: "Imagem de impacto para chamar atenção" },
        { position: 2, type: "slide1", label: "PROBLEMA", imageType: "problema_dor", description: "Imagem que representa o problema" },
        { position: 3, type: "slide2", label: "SOLUÇÃO", imageType: "solucao_produto", description: "Imagem da solução" },
        { position: 4, type: "msgSub", label: "BENEFÍCIOS", imageType: "beneficios", description: "Imagem dos benefícios/resultados" },
        { position: 5, type: "cta", label: "CTA", imageType: "resultado_positivo", description: "Chamada para ação" }
      ]),
      imageTypes: JSON.stringify([
        { type: "impacto_visual", description: "Imagem chamativa para o gancho", suggestedPrompt: "Imagem impactante, cores vibrantes, que chame atenção imediatamente" },
        { type: "problema_dor", description: "Representação visual do problema", suggestedPrompt: "Pessoa frustrada, situação problemática, ambiente que representa a dor" },
        { type: "solucao_produto", description: "Produto/solução em destaque", suggestedPrompt: "Mockup do produto, pessoa usando a solução, demonstração visual" },
        { type: "beneficios", description: "Benefícios e resultados", suggestedPrompt: "Ícones de benefícios, pessoa satisfeita, comparativo antes/depois" },
        { type: "resultado_positivo", description: "Resultado final positivo", suggestedPrompt: "Pessoa feliz e confiante, sucesso alcançado" }
      ]),
      isSystem: 1
    },
    {
      name: "Storytelling",
      slug: "storytelling",
      description: "Template de 7 slides para narrativa completa: gancho, contexto, conflito, virada, solução, prova e CTA",
      slideCount: 7,
      slidesConfig: JSON.stringify([
        { position: 1, type: "hook", label: "GANCHO", imageType: "impacto_visual", description: "Imagem que prende atenção" },
        { position: 2, type: "slide1", label: "CONTEXTO", imageType: "cenario_inicial", description: "Cenário inicial da história" },
        { position: 3, type: "slide2", label: "CONFLITO", imageType: "problema_dor", description: "O problema/conflito" },
        { position: 4, type: "slide3", label: "VIRADA", imageType: "momento_virada", description: "Momento de descoberta" },
        { position: 5, type: "slide4", label: "SOLUÇÃO", imageType: "solucao_produto", description: "A solução encontrada" },
        { position: 6, type: "msgSub", label: "PROVA", imageType: "prova_social", description: "Prova social/resultados" },
        { position: 7, type: "cta", label: "CTA", imageType: "resultado_positivo", description: "Chamada para ação" }
      ]),
      imageTypes: JSON.stringify([
        { type: "impacto_visual", description: "Imagem de impacto inicial", suggestedPrompt: "Imagem dramática, chamativa, que prenda atenção" },
        { type: "cenario_inicial", description: "Contexto da história", suggestedPrompt: "Cena cotidiana, ambiente familiar ao público-alvo" },
        { type: "problema_dor", description: "Conflito/problema", suggestedPrompt: "Situação problemática, pessoa em dificuldade" },
        { type: "momento_virada", description: "Descoberta/virada", suggestedPrompt: "Momento de insight, luz no fim do túnel, descoberta" },
        { type: "solucao_produto", description: "Solução apresentada", suggestedPrompt: "Produto/serviço em ação, demonstração" },
        { type: "prova_social", description: "Prova/depoimento", suggestedPrompt: "Depoimentos, números, resultados comprovados" },
        { type: "resultado_positivo", description: "Final positivo", suggestedPrompt: "Pessoa feliz, sucesso, transformação completa" }
      ]),
      isSystem: 1
    },
    {
      name: "Antes e Depois",
      slug: "antes-depois",
      description: "Template de 4 slides focado em transformação: gancho, antes, depois e CTA",
      slideCount: 4,
      slidesConfig: JSON.stringify([
        { position: 1, type: "hook", label: "GANCHO", imageType: "impacto_visual", description: "Chamada de atenção" },
        { position: 2, type: "slide1", label: "ANTES", imageType: "situacao_antes", description: "Situação anterior" },
        { position: 3, type: "slide2", label: "DEPOIS", imageType: "situacao_depois", description: "Resultado após" },
        { position: 4, type: "cta", label: "CTA", imageType: "resultado_positivo", description: "Chamada para ação" }
      ]),
      imageTypes: JSON.stringify([
        { type: "impacto_visual", description: "Gancho visual", suggestedPrompt: "Imagem impactante de transformação" },
        { type: "situacao_antes", description: "Situação antes", suggestedPrompt: "Pessoa/situação antes da transformação, problema visível" },
        { type: "situacao_depois", description: "Situação depois", suggestedPrompt: "Pessoa/situação após transformação, resultado positivo" },
        { type: "resultado_positivo", description: "CTA positivo", suggestedPrompt: "Pessoa confiante, chamada para ação" }
      ]),
      isSystem: 1
    }
  ];
  
  for (const template of defaultTemplates) {
    await db.insert(carouselTemplates).values(template);
  }
}

// ============ REEL TEMPLATE FUNCTIONS ============

export async function getReelTemplates(): Promise<ReelTemplate[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(reelTemplates).where(eq(reelTemplates.isActive, 1));
}

export async function getReelTemplateById(id: number): Promise<ReelTemplate | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(reelTemplates).where(eq(reelTemplates.id, id)).limit(1);
  return result[0] || null;
}

export async function seedDefaultReelTemplates(): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const existing = await db.select().from(reelTemplates).limit(1);
  if (existing.length > 0) return;
  
  const defaultTemplates: InsertReelTemplate[] = [
    {
      name: "Reel Rápido",
      slug: "reel-rapido",
      description: "Reel de 15 segundos com 3 cenas rápidas",
      slideCount: 3,
      duration: 15,
      slidesConfig: JSON.stringify([
        { position: 1, type: "hook", label: "GANCHO", duration: 3, videoType: "impacto_rapido" },
        { position: 2, type: "slide1", label: "CONTEÚDO", duration: 7, videoType: "demonstracao" },
        { position: 3, type: "cta", label: "CTA", duration: 5, videoType: "chamada_acao" }
      ]),
      videoTypes: JSON.stringify([
        { type: "impacto_rapido", description: "Vídeo de impacto inicial", suggestedPrompt: "Cena rápida e impactante" },
        { type: "demonstracao", description: "Demonstração do conteúdo", suggestedPrompt: "Demonstração do produto/serviço" },
        { type: "chamada_acao", description: "Chamada para ação", suggestedPrompt: "Pessoa falando CTA" }
      ]),
      isSystem: 1
    },
    {
      name: "Reel Educativo",
      slug: "reel-educativo",
      description: "Reel de 30 segundos com 5 cenas educativas",
      slideCount: 5,
      duration: 30,
      slidesConfig: JSON.stringify([
        { position: 1, type: "hook", label: "GANCHO", duration: 3, videoType: "pergunta_impacto" },
        { position: 2, type: "slide1", label: "PROBLEMA", duration: 5, videoType: "problema_visual" },
        { position: 3, type: "slide2", label: "DICA 1", duration: 7, videoType: "dica_pratica" },
        { position: 4, type: "slide3", label: "DICA 2", duration: 7, videoType: "dica_pratica" },
        { position: 5, type: "cta", label: "CTA", duration: 8, videoType: "chamada_acao" }
      ]),
      videoTypes: JSON.stringify([
        { type: "pergunta_impacto", description: "Pergunta que gera curiosidade", suggestedPrompt: "Pessoa fazendo pergunta impactante" },
        { type: "problema_visual", description: "Visualização do problema", suggestedPrompt: "Cena mostrando o problema" },
        { type: "dica_pratica", description: "Dica prática", suggestedPrompt: "Demonstração de dica/solução" },
        { type: "chamada_acao", description: "CTA final", suggestedPrompt: "Pessoa convidando para ação" }
      ]),
      isSystem: 1
    }
  ];
  
  for (const template of defaultTemplates) {
    await db.insert(reelTemplates).values(template);
  }
}

// ============ PROJECT IMAGE TYPES FUNCTIONS ============

export async function getProjectImageTypes(projectId: number): Promise<ProjectImageType[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(projectImageTypes).where(eq(projectImageTypes.projectId, projectId));
}

export async function createProjectImageType(data: InsertProjectImageType): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(projectImageTypes).values(data);
  return result[0].insertId;
}

export async function deleteProjectImageTypes(projectId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(projectImageTypes).where(eq(projectImageTypes.projectId, projectId));
}

export async function saveProjectImageTypes(projectId: number, types: InsertProjectImageType[]): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Deletar tipos existentes
  await db.delete(projectImageTypes).where(eq(projectImageTypes.projectId, projectId));
  
  // Inserir novos tipos
  if (types.length > 0) {
    await db.insert(projectImageTypes).values(types);
  }
}


// ============ TEMPLATE PROMPTS FUNCTIONS ============

export async function getTemplatePrompts(projectId: number, templateType: string): Promise<TemplatePrompt[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(templatePrompts).where(
    and(
      eq(templatePrompts.projectId, projectId),
      eq(templatePrompts.templateType, templateType)
    )
  );
}

export async function getTemplatePrompt(projectId: number, templateType: string, slideType: string): Promise<TemplatePrompt | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(templatePrompts).where(
    and(
      eq(templatePrompts.projectId, projectId),
      eq(templatePrompts.templateType, templateType),
      eq(templatePrompts.slideType, slideType)
    )
  ).limit(1);
  
  return result[0] || null;
}

export async function saveTemplatePrompt(projectId: number, templateType: string, slideType: string, prompt: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Verificar se já existe
  const existing = await getTemplatePrompt(projectId, templateType, slideType);
  
  if (existing) {
    // Atualizar
    await db.update(templatePrompts).set({ prompt }).where(eq(templatePrompts.id, existing.id));
  } else {
    // Criar novo
    await db.insert(templatePrompts).values({
      projectId,
      templateType,
      slideType,
      prompt
    });
  }
}

export async function deleteTemplatePrompt(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(templatePrompts).where(eq(templatePrompts.id, id));
}



// ============ STYLE PRESETS FUNCTIONS ============

export async function getStylePresetsByUser(userId: number): Promise<StylePreset[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(stylePresets).where(eq(stylePresets.userId, userId)).orderBy(desc(stylePresets.usageCount));
}

export async function getStylePresetById(id: number): Promise<StylePreset | null> {
  const db = await getDb();
  if (!db) return null;
  
  const results = await db.select().from(stylePresets).where(eq(stylePresets.id, id));
  return results[0] || null;
}

export async function createStylePreset(data: Omit<InsertStylePreset, "id" | "createdAt" | "updatedAt">): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(stylePresets).values(data);
  return result[0].insertId;
}

export async function updateStylePreset(id: number, data: Partial<InsertStylePreset>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(stylePresets).set(data).where(eq(stylePresets.id, id));
}

export async function deleteStylePreset(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(stylePresets).where(eq(stylePresets.id, id));
}

export async function incrementStylePresetUsage(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const preset = await getStylePresetById(id);
  if (preset) {
    await db.update(stylePresets).set({ usageCount: preset.usageCount + 1 }).where(eq(stylePresets.id, id));
  }
}

export async function unsetDefaultStylePresets(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(stylePresets).set({ isDefault: 0 }).where(eq(stylePresets.userId, userId));
}

export async function getDefaultStylePreset(userId: number): Promise<StylePreset | null> {
  const db = await getDb();
  if (!db) return null;
  
  const results = await db.select().from(stylePresets).where(
    and(eq(stylePresets.userId, userId), eq(stylePresets.isDefault, 1))
  );
  return results[0] || null;
}
