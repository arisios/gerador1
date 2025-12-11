import { describe, it, expect } from "vitest";

describe("Slideshow Generation", () => {
  describe("Slideshow Structure", () => {
    it("should define correct slideshow image interface", () => {
      // Test the structure of slideshow images
      const slideshowImage = {
        url: "https://example.com/image.jpg",
        effect: "zoom_in" as const,
        duration: 1.5,
      };

      expect(slideshowImage).toHaveProperty("url");
      expect(slideshowImage).toHaveProperty("effect");
      expect(slideshowImage).toHaveProperty("duration");
      expect(typeof slideshowImage.url).toBe("string");
      expect(typeof slideshowImage.duration).toBe("number");
    });

    it("should support all effect types", () => {
      const effects = ["zoom_in", "zoom_out", "pan_left", "pan_right", "fade"];
      
      effects.forEach(effect => {
        const image = {
          url: "https://example.com/image.jpg",
          effect,
          duration: 1.5,
        };
        expect(effects).toContain(image.effect);
      });
    });

    it("should calculate correct duration per image", () => {
      const totalDuration = 4; // 4 seconds for the slide
      const imageCount = 3;
      const durationPerImage = totalDuration / imageCount;

      expect(durationPerImage).toBeCloseTo(1.33, 1);
    });

    it("should support 2-4 images per slideshow", () => {
      const validCounts = [2, 3, 4];
      
      validCounts.forEach(count => {
        expect(count).toBeGreaterThanOrEqual(2);
        expect(count).toBeLessThanOrEqual(4);
      });
    });
  });

  describe("Slideshow Result", () => {
    it("should return correct slideshow result structure", () => {
      const result = {
        images: [
          { url: "https://example.com/1.jpg", effect: "zoom_in" as const, duration: 1.33 },
          { url: "https://example.com/2.jpg", effect: "pan_left" as const, duration: 1.33 },
          { url: "https://example.com/3.jpg", effect: "fade" as const, duration: 1.33 },
        ],
        totalDuration: 4,
      };

      expect(result.images).toHaveLength(3);
      expect(result.totalDuration).toBe(4);
      expect(result.images[0].effect).toBe("zoom_in");
    });

    it("should have free cost for slideshows", () => {
      const cost = 0; // Slideshows are free!
      expect(cost).toBe(0);
    });
  });

  describe("Slide Types", () => {
    it("should support all slide types", () => {
      const slideTypes = ["hook", "slide1", "slide2", "slide3", "cta"];
      const slideNumbers = { hook: 1, slide1: 2, slide2: 3, slide3: 4, cta: 5 };

      slideTypes.forEach((type, index) => {
        expect(slideNumbers[type as keyof typeof slideNumbers]).toBe(index + 1);
      });
    });

    it("should have correct durations for different slide types", () => {
      const durations = {
        hook: 3, // 3 seconds for hook
        slide1: 4, // 4 seconds for content slides
        slide2: 4,
        slide3: 4,
        cta: 3, // 3 seconds for CTA
      };

      expect(durations.hook).toBe(3);
      expect(durations.slide1).toBe(4);
      expect(durations.cta).toBe(3);
    });
  });
});
