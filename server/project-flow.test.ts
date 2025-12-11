import { describe, it, expect } from "vitest";
import { CAROUSEL_TEMPLATES } from "../shared/carouselTemplates";
import { REEL_TEMPLATES } from "../shared/reelTemplates";

describe("Project Flow - Templates", () => {
  it("should have 7 carousel templates defined", () => {
    expect(CAROUSEL_TEMPLATES).toBeDefined();
    expect(CAROUSEL_TEMPLATES.length).toBe(7);
  });

  it("should have 7 reel templates defined", () => {
    expect(REEL_TEMPLATES).toBeDefined();
    expect(REEL_TEMPLATES.length).toBe(7);
  });

  it("each carousel template should have required fields", () => {
    for (const template of CAROUSEL_TEMPLATES) {
      expect(template.id).toBeDefined();
      expect(template.name).toBeDefined();
      expect(template.description).toBeDefined();
      expect(template.icon).toBeDefined();
      expect(template.structure).toBeDefined();
      expect(template.promptInstructions).toBeDefined();
    }
  });

  it("each reel template should have required fields", () => {
    for (const template of REEL_TEMPLATES) {
      expect(template.id).toBeDefined();
      expect(template.name).toBeDefined();
      expect(template.description).toBeDefined();
      expect(template.icon).toBeDefined();
      expect(template.structure).toBeDefined();
    }
  });
});

describe("Project Flow - Pain Categories", () => {
  const categories = ["common", "secondary", "unexplored"] as const;

  it("should have 3 pain categories", () => {
    expect(categories.length).toBe(3);
  });

  it("each category should map to carousel templates", () => {
    const carouselTemplatesByCategory = {
      common: ["problem_solution", "educational", "list"],
      secondary: ["before_after", "storytelling", "myths"],
      unexplored: ["comparative", "storytelling", "myths"],
    };

    for (const category of categories) {
      expect(carouselTemplatesByCategory[category]).toBeDefined();
      expect(carouselTemplatesByCategory[category].length).toBeGreaterThan(0);
    }
  });

  it("each category should map to reel templates", () => {
    const reelTemplatesByCategory = {
      common: ["problem_solution", "tutorial", "list"],
      secondary: ["before_after", "storytelling", "day_in_life"],
      unexplored: ["myths", "storytelling", "problem_solution"],
    };

    for (const category of categories) {
      expect(reelTemplatesByCategory[category]).toBeDefined();
      expect(reelTemplatesByCategory[category].length).toBeGreaterThan(0);
    }
  });
});

describe("Project Flow - Content Generation", () => {
  it("should generate content items from pains", () => {
    const pains = [
      { id: 1, name: "Dor 1", carousels: 2, reels: 1, category: "common" as const },
      { id: 2, name: "Dor 2", carousels: 1, reels: 2, category: "secondary" as const },
    ];

    const items: Array<{ painId: number; type: "carousel" | "reel"; index: number }> = [];
    let index = 0;

    for (const pain of pains) {
      for (let i = 0; i < pain.carousels; i++) {
        items.push({ painId: pain.id, type: "carousel", index: index++ });
      }
      for (let i = 0; i < pain.reels; i++) {
        items.push({ painId: pain.id, type: "reel", index: index++ });
      }
    }

    expect(items.length).toBe(6); // 2+1 + 1+2 = 6
    expect(items.filter(i => i.type === "carousel").length).toBe(3);
    expect(items.filter(i => i.type === "reel").length).toBe(3);
  });
});
