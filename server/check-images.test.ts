import { describe, it, expect } from "vitest";
import * as db from "./db";

describe("Image Storage Check", () => {
  it("should have images in the database", async () => {
    const images = await db.getImagesByProject(1);
    console.log("Total images:", images.length);
    
    if (images.length > 0) {
      console.log("Sample image URLs:");
      images.slice(0, 3).forEach((img, i) => {
        console.log(`  ${i + 1}. Type: ${img.type}, URL: ${img.url?.substring(0, 80)}...`);
      });
    }
    
    expect(images.length).toBeGreaterThan(0);
  });

  it("should have carousels with image URLs", async () => {
    const carousels = await db.getFinalizedCarouselsByProject(1);
    console.log("Finalized carousels:", carousels.length);
    
    if (carousels.length > 0) {
      const c = carousels[0];
      console.log("First carousel image URLs:");
      console.log("  hookImageUrl:", c.hookImageUrl?.substring(0, 80) || "NULL");
      console.log("  slide1ImageUrl:", c.slide1ImageUrl?.substring(0, 80) || "NULL");
      console.log("  slide2ImageUrl:", c.slide2ImageUrl?.substring(0, 80) || "NULL");
      console.log("  msgSubImageUrl:", c.msgSubImageUrl?.substring(0, 80) || "NULL");
      console.log("  ctaImageUrl:", c.ctaImageUrl?.substring(0, 80) || "NULL");
    }
    
    expect(carousels.length).toBeGreaterThan(0);
  });
});
