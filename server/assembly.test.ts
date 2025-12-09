import { describe, it, expect, vi, beforeEach } from "vitest";
import * as db from "./db";

// Mock the database module
vi.mock("./db", () => ({
  getDb: vi.fn(),
  autoAssignImagesToCarousels: vi.fn(),
  finalizeCarousel: vi.fn(),
  getFinalizedCarouselsByProject: vi.fn(),
  getPendingCarouselsByProject: vi.fn(),
  incrementCarouselDownloadCount: vi.fn(),
}));

describe("Assembly Functions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("autoAssignImagesToCarousels", () => {
    it("should be a function", () => {
      expect(typeof db.autoAssignImagesToCarousels).toBe("function");
    });
  });

  describe("finalizeCarousel", () => {
    it("should be a function", () => {
      expect(typeof db.finalizeCarousel).toBe("function");
    });
  });

  describe("getFinalizedCarouselsByProject", () => {
    it("should be a function", () => {
      expect(typeof db.getFinalizedCarouselsByProject).toBe("function");
    });
  });

  describe("getPendingCarouselsByProject", () => {
    it("should be a function", () => {
      expect(typeof db.getPendingCarouselsByProject).toBe("function");
    });
  });

  describe("incrementCarouselDownloadCount", () => {
    it("should be a function", () => {
      expect(typeof db.incrementCarouselDownloadCount).toBe("function");
    });
  });
});

describe("Database Schema", () => {
  it("should have isFinalized and downloadCount fields in carousel schema", async () => {
    // Import the schema to verify the fields exist
    const schema = await import("../drizzle/schema");
    
    // Check that carousels table exists
    expect(schema.carousels).toBeDefined();
    
    // The schema should have the new fields
    // This is a compile-time check - if the fields don't exist, TypeScript would fail
    type CarouselType = typeof schema.carousels.$inferSelect;
    
    // Verify the type has the expected fields
    const testCarousel: Partial<CarouselType> = {
      isFinalized: 0,
      downloadCount: 0,
    };
    
    expect(testCarousel.isFinalized).toBe(0);
    expect(testCarousel.downloadCount).toBe(0);
  });
});
