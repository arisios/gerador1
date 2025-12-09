import { describe, it, expect } from "vitest";
import * as db from "./db";

describe("Image Assignment Check", () => {
  it("should show images by type", async () => {
    const images = await db.getImagesByProject(1);
    
    const byType: Record<string, number> = {};
    for (const img of images) {
      byType[img.type] = (byType[img.type] || 0) + 1;
    }
    
    console.log("=== Imagens por tipo ===");
    console.log(byType);
    
    expect(images.length).toBeGreaterThan(0);
  });

  it("should show carousels with assigned images", async () => {
    const pending = await db.getPendingCarouselsByProject(1);
    const finalized = await db.getFinalizedCarouselsByProject(1);
    
    console.log("\n=== Carrosséis ===");
    console.log("Pendentes:", pending.length);
    console.log("Finalizados:", finalized.length);
    
    // Check first pending carousel
    if (pending.length > 0) {
      const c = pending[0];
      console.log("\n=== Primeiro carrossel pendente ===");
      console.log("ID:", c.id);
      console.log("hookImageUrl:", c.hookImageUrl ? "SIM" : "NÃO");
      console.log("slide1ImageUrl:", c.slide1ImageUrl ? "SIM" : "NÃO");
      console.log("slide2ImageUrl:", c.slide2ImageUrl ? "SIM" : "NÃO");
      console.log("msgSubImageUrl:", c.msgSubImageUrl ? "SIM" : "NÃO");
      console.log("ctaImageUrl:", c.ctaImageUrl ? "SIM" : "NÃO");
    }
    
    expect(pending.length + finalized.length).toBeGreaterThan(0);
  });

  it("should test auto assign function", async () => {
    console.log("\n=== Testando autoAssign ===");
    
    // Get counts before
    const pendingBefore = await db.getPendingCarouselsByProject(1);
    const withoutImages = pendingBefore.filter(c => !c.hookImageUrl);
    console.log("Carrosséis sem hookImageUrl antes:", withoutImages.length);
    
    // Run auto assign
    const assigned = await db.autoAssignImagesToCarousels(1);
    console.log("Carrosséis atribuídos:", assigned);
    
    // Get counts after
    const pendingAfter = await db.getPendingCarouselsByProject(1);
    const withoutImagesAfter = pendingAfter.filter(c => !c.hookImageUrl);
    console.log("Carrosséis sem hookImageUrl depois:", withoutImagesAfter.length);
    
    expect(assigned).toBeGreaterThanOrEqual(0);
  });
});
