import { describe, it, expect } from "vitest";
import Replicate from "replicate";

describe("Replicate API", () => {
  it("should have REPLICATE_API_TOKEN configured", () => {
    expect(process.env.REPLICATE_API_TOKEN).toBeDefined();
    expect(process.env.REPLICATE_API_TOKEN).not.toBe("");
  });

  it("should connect to Replicate API successfully", async () => {
    const replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN,
    });

    // Test connection by listing models (lightweight operation)
    const models = await replicate.models.list();
    
    expect(models).toBeDefined();
    expect(models.results).toBeDefined();
    console.log(`Replicate API connected! Found ${models.results.length} models.`);
  }, 30000);
});
