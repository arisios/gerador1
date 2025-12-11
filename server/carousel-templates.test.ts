import { describe, it, expect } from "vitest";
import { CAROUSEL_TEMPLATES, getCarouselTemplate, getCarouselTemplateIds } from "../shared/carouselTemplates";

describe("Carousel Templates", () => {
  describe("Template Structure", () => {
    it("should have 7 different carousel templates", () => {
      expect(CAROUSEL_TEMPLATES).toHaveLength(7);
    });

    it("should have all required template IDs", () => {
      const expectedIds = [
        "educational",
        "list",
        "storytelling",
        "before_after",
        "myths",
        "problem_solution",
        "comparative",
      ];
      
      const templateIds = getCarouselTemplateIds();
      expectedIds.forEach(id => {
        expect(templateIds).toContain(id);
      });
    });

    it("should have complete structure for each template", () => {
      CAROUSEL_TEMPLATES.forEach(template => {
        expect(template).toHaveProperty("id");
        expect(template).toHaveProperty("name");
        expect(template).toHaveProperty("description");
        expect(template).toHaveProperty("icon");
        expect(template).toHaveProperty("slideCount");
        expect(template).toHaveProperty("structure");
        expect(template).toHaveProperty("promptInstructions");
        expect(template).toHaveProperty("exampleNiches");
        
        // Structure should have hook, slides, and cta
        expect(template.structure).toHaveProperty("hook");
        expect(template.structure).toHaveProperty("slides");
        expect(template.structure).toHaveProperty("cta");
        expect(Array.isArray(template.structure.slides)).toBe(true);
      });
    });
  });

  describe("getCarouselTemplate", () => {
    it("should return correct template by ID", () => {
      const educational = getCarouselTemplate("educational");
      expect(educational).toBeDefined();
      expect(educational?.name).toBe("Carrossel Educativo");
    });

    it("should return undefined for invalid ID", () => {
      const invalid = getCarouselTemplate("invalid_template");
      expect(invalid).toBeUndefined();
    });

    it("should return list template correctly", () => {
      const list = getCarouselTemplate("list");
      expect(list).toBeDefined();
      expect(list?.name).toBe("Carrossel Lista");
      expect(list?.icon).toBe("📝");
    });

    it("should return storytelling template correctly", () => {
      const storytelling = getCarouselTemplate("storytelling");
      expect(storytelling).toBeDefined();
      expect(storytelling?.name).toBe("Carrossel Storytelling");
    });
  });

  describe("Template Content", () => {
    it("educational template should have correct structure", () => {
      const template = getCarouselTemplate("educational");
      expect(template?.structure.slides).toHaveLength(3);
      expect(template?.promptInstructions).toContain("educativo");
    });

    it("before_after template should focus on transformation", () => {
      const template = getCarouselTemplate("before_after");
      expect(template?.description).toContain("transformação");
      expect(template?.icon).toBe("🔄");
    });

    it("myths template should have comparison structure", () => {
      const template = getCarouselTemplate("myths");
      expect(template?.name).toContain("Mitos");
      expect(template?.structure.slides.some(s => s.includes("MITO"))).toBe(true);
    });
  });
});
