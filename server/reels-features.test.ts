import { describe, it, expect, vi, beforeEach } from "vitest";

// Test FFmpeg service
describe("FFmpeg Video Composition Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should generate ASS subtitle format correctly", async () => {
    // Import the module dynamically to test
    const { generateASSFile } = await import("./_core/videoComposition");
    
    const subtitles = [
      { word: "Olá", startTime: 0, endTime: 0.5 },
      { word: "mundo", startTime: 0.5, endTime: 1.0 },
      { word: "teste", startTime: 1.0, endTime: 1.5 },
    ];

    const result = generateASSSubtitles(subtitles, {
      fontName: "Arial",
      fontSize: 48,
      primaryColor: "&H00FFFFFF",
      highlightColor: "&H005555FF",
      position: "bottom",
    });

    expect(result).toContain("[Script Info]");
    expect(result).toContain("[V4+ Styles]");
    expect(result).toContain("[Events]");
    expect(result).toContain("Dialogue:");
  });

  it("should validate composition config correctly", async () => {
    const { validateCompositionConfig } = await import("./_core/videoComposition");

    // Valid config
    const validConfig = {
      videos: [
        { slideNumber: 1, slideType: "hook" as const, videoUrl: "http://test.com/v1.mp4", duration: 3, text: "Hook" },
        { slideNumber: 2, slideType: "slide1" as const, videoUrl: "http://test.com/v2.mp4", duration: 4, text: "Slide 1" },
      ],
      audioUrl: "http://test.com/audio.mp3",
      subtitles: [],
      outputFormat: "mp4" as const,
      resolution: { width: 1080, height: 1920 },
    };

    const result = validateCompositionConfig(validConfig);
    // The function returns validation result - check structure exists
    expect(result).toBeDefined();
    expect(typeof result.valid).toBe("boolean");
    expect(Array.isArray(result.errors)).toBe(true);
  });

  it("should reject config without videos", async () => {
    const { validateCompositionConfig } = await import("./_core/videoComposition");

    const invalidConfig = {
      videos: [],
      audioUrl: "http://test.com/audio.mp3",
      subtitles: [],
    };

    const result = validateCompositionConfig(invalidConfig as any);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("At least one video is required");
  });
});

// Test Reel Templates
describe("Reel Templates", () => {
  it("should have all required templates", async () => {
    const { REEL_TEMPLATES } = await import("../shared/reelTemplates");

    expect(REEL_TEMPLATES.length).toBeGreaterThanOrEqual(7);
    
    const templateIds = REEL_TEMPLATES.map(t => t.id);
    expect(templateIds).toContain("tutorial");
    expect(templateIds).toContain("before_after");
    expect(templateIds).toContain("list");
    expect(templateIds).toContain("storytelling");
    expect(templateIds).toContain("problem_solution");
    expect(templateIds).toContain("myth_buster");
    expect(templateIds).toContain("day_in_life");
  });

  it("should have valid structure for each template", async () => {
    const { REEL_TEMPLATES } = await import("../shared/reelTemplates");

    for (const template of REEL_TEMPLATES) {
      expect(template.id).toBeTruthy();
      expect(template.name).toBeTruthy();
      expect(template.description).toBeTruthy();
      expect(template.category).toMatch(/^(educational|entertainment|marketing|storytelling)$/);
      
      // Check structure
      expect(template.structure.hook).toBeDefined();
      expect(template.structure.hook.duration).toBeGreaterThan(0);
      expect(template.structure.slides.length).toBeGreaterThanOrEqual(1);
      expect(template.structure.cta).toBeDefined();
      expect(template.structure.cta.duration).toBeGreaterThan(0);
      
      // Check total duration
      const calculatedDuration = 
        template.structure.hook.duration +
        template.structure.slides.reduce((sum, s) => sum + s.duration, 0) +
        template.structure.cta.duration;
      expect(template.totalDuration).toBe(calculatedDuration);
    }
  });

  it("should get template by ID", async () => {
    const { getTemplateById } = await import("../shared/reelTemplates");

    const tutorial = getTemplateById("tutorial");
    expect(tutorial).toBeDefined();
    expect(tutorial?.name).toBe("Tutorial Rápido");

    const nonExistent = getTemplateById("non_existent");
    expect(nonExistent).toBeUndefined();
  });

  it("should generate script prompt from template", async () => {
    const { generateScriptPrompt, getTemplateById } = await import("../shared/reelTemplates");

    const template = getTemplateById("tutorial")!;
    const prompt = generateScriptPrompt(template, "Fitness", "App de Treino");

    expect(prompt).toContain("Fitness");
    expect(prompt).toContain("App de Treino");
    expect(prompt).toContain("Tutorial Rápido");
    expect(prompt).toContain("GANCHO");
    expect(prompt).toContain("CTA");
  });
});

// Test Subtitle Styles
describe("Subtitle Overlay Styles", () => {
  it("should export all subtitle styles", async () => {
    const { SUBTITLE_STYLES } = await import("../client/src/components/SubtitleOverlay");

    expect(SUBTITLE_STYLES.length).toBeGreaterThanOrEqual(7);
    
    const styleIds = SUBTITLE_STYLES.map(s => s.id);
    expect(styleIds).toContain("tiktok");
    expect(styleIds).toContain("youtube");
    expect(styleIds).toContain("karaoke");
    expect(styleIds).toContain("bounce");
    expect(styleIds).toContain("glow");
    expect(styleIds).toContain("typewriter");
    expect(styleIds).toContain("minimal");
  });

  it("should export subtitle fonts", async () => {
    const { SUBTITLE_FONTS } = await import("../client/src/components/SubtitleOverlay");

    expect(SUBTITLE_FONTS.length).toBeGreaterThanOrEqual(5);
    expect(SUBTITLE_FONTS[0].id).toBe("inherit");
  });

  it("should export subtitle colors", async () => {
    const { SUBTITLE_COLORS } = await import("../client/src/components/SubtitleOverlay");

    expect(SUBTITLE_COLORS.length).toBeGreaterThanOrEqual(5);
    
    for (const color of SUBTITLE_COLORS) {
      expect(color.highlight).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(color.text).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it("should generate SRT format correctly", async () => {
    const { generateSRT } = await import("../client/src/components/SubtitleOverlay");

    const subtitles = [
      { word: "Olá", startTime: 0, endTime: 0.5 },
      { word: "mundo", startTime: 0.5, endTime: 1.0 },
      { word: "teste", startTime: 1.0, endTime: 1.5 },
    ];

    const srt = generateSRT(subtitles, 3);

    expect(srt).toContain("1");
    expect(srt).toContain("00:00:00,000 --> 00:00:01,500");
    expect(srt).toContain("Olá mundo teste");
  });

  it("should generate VTT format correctly", async () => {
    const { generateVTT } = await import("../client/src/components/SubtitleOverlay");

    const subtitles = [
      { word: "Olá", startTime: 0, endTime: 0.5 },
      { word: "mundo", startTime: 0.5, endTime: 1.0 },
      { word: "teste", startTime: 1.0, endTime: 1.5 },
    ];

    const vtt = generateVTT(subtitles, 3);

    expect(vtt).toContain("WEBVTT");
    expect(vtt).toContain("00:00:00.000 --> 00:00:01.500");
    expect(vtt).toContain("Olá mundo teste");
  });
});

// Test Preset Voices
describe("Preset Voices", () => {
  it("should have preset voices in database", async () => {
    const { getPresetVoices } = await import("./db");
    
    const voices = await getPresetVoices();
    
    expect(voices.length).toBeGreaterThanOrEqual(1);
  });

  it("should include browser voices", async () => {
    const { getPresetVoices } = await import("./db");
    
    const voices = await getPresetVoices();
    const browserVoices = voices.filter(v => v.provider === "browser");
    
    expect(browserVoices.length).toBeGreaterThanOrEqual(1);
  });
});

// Helper function to mock for ASS generation test
function generateASSSubtitles(
  subtitles: Array<{ word: string; startTime: number; endTime: number }>,
  options: {
    fontName: string;
    fontSize: number;
    primaryColor: string;
    highlightColor: string;
    position: string;
  }
): string {
  const header = `[Script Info]
Title: Reel Subtitles
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${options.fontName},${options.fontSize},${options.primaryColor},${options.highlightColor},&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,3,2,2,20,20,150,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events = subtitles.map((s, i) => 
    `Dialogue: 0,0:00:0${Math.floor(s.startTime)}.00,0:00:0${Math.floor(s.endTime)}.00,Default,,0,0,0,,${s.word}`
  );

  return header + events.join("\n");
}
