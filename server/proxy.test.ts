import { describe, it, expect } from "vitest";
import * as db from "./db";

describe("Proxy Image Test", () => {
  it("should fetch image from CloudFront URL", async () => {
    // Get a finalized carousel with images
    const finalized = await db.getFinalizedCarouselsByProject(1);
    expect(finalized.length).toBeGreaterThan(0);
    
    const carousel = finalized[0];
    expect(carousel.hookImageUrl).toBeTruthy();
    
    // Test fetching the image directly
    const response = await fetch(carousel.hookImageUrl!);
    expect(response.ok).toBe(true);
    
    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const contentType = response.headers.get('content-type') || 'image/png';
    
    console.log("=== Proxy Test ===");
    console.log("URL:", carousel.hookImageUrl?.substring(0, 60));
    console.log("Status:", response.status);
    console.log("Content-Type:", contentType);
    console.log("Buffer size:", buffer.byteLength, "bytes");
    console.log("Base64 length:", base64.length, "chars");
    console.log("Data URL prefix:", `data:${contentType};base64,${base64.substring(0, 50)}...`);
    
    expect(buffer.byteLength).toBeGreaterThan(0);
    expect(base64.length).toBeGreaterThan(0);
  });
});
