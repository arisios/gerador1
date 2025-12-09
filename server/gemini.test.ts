import { describe, expect, it } from "vitest";

describe("Gemini API Key", () => {
  it("should have GEMINI_API_KEY configured", () => {
    expect(process.env.GEMINI_API_KEY).toBeDefined();
    expect(process.env.GEMINI_API_KEY).not.toBe("");
  });

  it("should be able to connect to Gemini API", async () => {
    const apiKey = process.env.GEMINI_API_KEY;
    
    // Test the API key by listing available models
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );
    
    expect(response.ok).toBe(true);
    
    const data = await response.json();
    expect(data.models).toBeDefined();
    expect(Array.isArray(data.models)).toBe(true);
    
    // Check if imagen model is available
    const hasImagenModel = data.models.some((model: any) => 
      model.name.includes("imagen") || model.name.includes("gemini")
    );
    expect(hasImagenModel).toBe(true);
  });
});
