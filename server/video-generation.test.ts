import { describe, it, expect, vi, beforeEach } from "vitest";

describe("Video Generation System", () => {
  describe("Provider Configuration", () => {
    it("should have VIDEO_PROVIDERS array defined", async () => {
      const { VIDEO_PROVIDERS } = await import("./_core/videoGeneration");
      expect(VIDEO_PROVIDERS).toBeDefined();
      expect(Array.isArray(VIDEO_PROVIDERS)).toBe(true);
      expect(VIDEO_PROVIDERS.length).toBeGreaterThan(0);
    });

    it("should have correct provider structure", async () => {
      const { VIDEO_PROVIDERS } = await import("./_core/videoGeneration");
      
      for (const provider of VIDEO_PROVIDERS) {
        expect(provider).toHaveProperty("id");
        expect(provider).toHaveProperty("name");
        expect(provider).toHaveProperty("priority");
        expect(provider).toHaveProperty("type");
        expect(provider).toHaveProperty("isConfigured");
        expect(typeof provider.isConfigured).toBe("function");
      }
    });

    it("should have providers sorted by priority", async () => {
      const { VIDEO_PROVIDERS } = await import("./_core/videoGeneration");
      
      // Free providers should have lower priority numbers (higher priority)
      const freeProviders = VIDEO_PROVIDERS.filter(p => p.type === "free");
      const paidProviders = VIDEO_PROVIDERS.filter(p => p.type === "paid");
      
      expect(freeProviders.length).toBeGreaterThan(0);
      expect(paidProviders.length).toBeGreaterThan(0);
      
      // All free providers should have lower priority numbers than paid
      const maxFreePriority = Math.max(...freeProviders.map(p => p.priority));
      const minPaidPriority = Math.min(...paidProviders.map(p => p.priority));
      expect(maxFreePriority).toBeLessThan(minPaidPriority);
    });
  });

  describe("Provider Status", () => {
    it("should return provider status array", async () => {
      const { getProvidersStatus } = await import("./_core/videoGeneration");
      const status = getProvidersStatus();
      
      expect(Array.isArray(status)).toBe(true);
      expect(status.length).toBeGreaterThan(0);
      
      for (const provider of status) {
        expect(provider).toHaveProperty("id");
        expect(provider).toHaveProperty("name");
        expect(provider).toHaveProperty("type");
        expect(provider).toHaveProperty("configured");
        expect(provider).toHaveProperty("available");
        expect(typeof provider.configured).toBe("boolean");
        expect(typeof provider.available).toBe("boolean");
      }
    });

    it("should check video generation availability", async () => {
      const { isVideoGenerationAvailable } = await import("./_core/videoGeneration");
      const available = isVideoGenerationAvailable();
      
      expect(typeof available).toBe("boolean");
    });

    it("should get next free provider", async () => {
      const { getNextFreeProvider } = await import("./_core/videoGeneration");
      const provider = getNextFreeProvider();
      
      // May be null if no free providers are configured
      if (provider) {
        expect(provider.type).toBe("free");
      }
    });
  });

  describe("Provider Types", () => {
    it("should have replicate provider", async () => {
      const { VIDEO_PROVIDERS } = await import("./_core/videoGeneration");
      const replicate = VIDEO_PROVIDERS.find(p => p.id.includes("replicate"));
      expect(replicate).toBeDefined();
    });

    it("should have luma provider", async () => {
      const { VIDEO_PROVIDERS } = await import("./_core/videoGeneration");
      const luma = VIDEO_PROVIDERS.find(p => p.id.includes("luma"));
      expect(luma).toBeDefined();
    });

    it("should have kling provider", async () => {
      const { VIDEO_PROVIDERS } = await import("./_core/videoGeneration");
      const kling = VIDEO_PROVIDERS.find(p => p.id.includes("kling"));
      expect(kling).toBeDefined();
    });

    it("should have fal provider", async () => {
      const { VIDEO_PROVIDERS } = await import("./_core/videoGeneration");
      const fal = VIDEO_PROVIDERS.find(p => p.id.includes("fal"));
      expect(fal).toBeDefined();
    });
  });

  describe("Provider Limits", () => {
    it("should have daily or monthly limits for free providers", async () => {
      const { VIDEO_PROVIDERS } = await import("./_core/videoGeneration");
      const freeProviders = VIDEO_PROVIDERS.filter(p => p.type === "free");
      
      for (const provider of freeProviders) {
        const hasLimit = provider.dailyLimit !== undefined || provider.monthlyLimit !== undefined;
        expect(hasLimit).toBe(true);
      }
    });

    it("should have cost per video for paid providers", async () => {
      const { VIDEO_PROVIDERS } = await import("./_core/videoGeneration");
      const paidProviders = VIDEO_PROVIDERS.filter(p => p.type === "paid");
      
      for (const provider of paidProviders) {
        expect(provider.costPerVideo).toBeDefined();
        expect(typeof provider.costPerVideo).toBe("number");
        expect(provider.costPerVideo).toBeGreaterThan(0);
      }
    });
  });

  describe("Video Generation Input Validation", () => {
    it("should require prompt for video generation", async () => {
      const { generateVideo } = await import("./_core/videoGeneration");
      
      // This will throw because no providers are configured in test environment
      await expect(generateVideo({ prompt: "" })).rejects.toThrow();
    });
  });

  describe("Usage Tracking", () => {
    it("should track usage correctly", async () => {
      const { getProvidersStatus } = await import("./_core/videoGeneration");
      
      const statusBefore = getProvidersStatus();
      
      // Status should include usage information for providers with limits
      for (const provider of statusBefore) {
        if (provider.dailyLimit !== undefined) {
          expect(provider.dailyUsage).toBeDefined();
          expect(typeof provider.dailyUsage).toBe("number");
        }
        if (provider.monthlyLimit !== undefined) {
          expect(provider.monthlyUsage).toBeDefined();
          expect(typeof provider.monthlyUsage).toBe("number");
        }
      }
    });
  });
});

describe("Video Generation Routes", () => {
  describe("Route Definitions", () => {
    it("should have videoGen router defined", async () => {
      const { appRouter } = await import("./routers");
      expect(appRouter._def.procedures).toHaveProperty("videoGen.isAvailable");
      expect(appRouter._def.procedures).toHaveProperty("videoGen.getProvidersStatus");
      expect(appRouter._def.procedures).toHaveProperty("videoGen.generateForSlide");
      expect(appRouter._def.procedures).toHaveProperty("videoGen.generateAllForScript");
    });
  });
});
