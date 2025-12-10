import { describe, it, expect } from "vitest";

describe("ElevenLabs API Key Validation", () => {
  it("should have ELEVENLABS_API_KEY configured", () => {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    expect(apiKey).toBeDefined();
    expect(apiKey).not.toBe("");
    expect(apiKey?.length).toBeGreaterThan(10);
  });

  it("should be able to list voices from ElevenLabs API", async () => {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    
    if (!apiKey) {
      console.log("ELEVENLABS_API_KEY not configured, skipping API test");
      return;
    }

    const response = await fetch("https://api.elevenlabs.io/v1/voices", {
      method: "GET",
      headers: {
        "xi-api-key": apiKey,
      },
    });

    expect(response.ok).toBe(true);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.voices).toBeDefined();
    expect(Array.isArray(data.voices)).toBe(true);
    
    console.log(`ElevenLabs API connected successfully! Found ${data.voices.length} voices available.`);
  });

  it("should be able to get user subscription info", async () => {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    
    if (!apiKey) {
      console.log("ELEVENLABS_API_KEY not configured, skipping API test");
      return;
    }

    const response = await fetch("https://api.elevenlabs.io/v1/user/subscription", {
      method: "GET",
      headers: {
        "xi-api-key": apiKey,
      },
    });

    expect(response.ok).toBe(true);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.character_count).toBeDefined();
    expect(data.character_limit).toBeDefined();
    
    const remaining = data.character_limit - data.character_count;
    console.log(`ElevenLabs subscription: ${remaining} characters remaining out of ${data.character_limit}`);
  });
});
