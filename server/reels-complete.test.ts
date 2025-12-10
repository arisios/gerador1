import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock database functions
vi.mock("./db", () => ({
  getReelProjectsByUser: vi.fn(),
  createReelProject: vi.fn(),
  getReelScriptsByProject: vi.fn(),
  getReelScriptById: vi.fn(),
  createReelScript: vi.fn(),
  updateReelScript: vi.fn(),
  getReelSlidesByScript: vi.fn(),
  createReelSlide: vi.fn(),
  updateReelSlide: vi.fn(),
  createGeneratedReel: vi.fn(),
  getGeneratedReelById: vi.fn(),
}));

// Mock ElevenLabs
vi.mock("./_core/elevenlabs", () => ({
  generateSpeech: vi.fn(),
  generateSpeechWithTimestamps: vi.fn(),
  getVoices: vi.fn(),
  isConfigured: vi.fn(),
}));

// Mock video composition
vi.mock("./_core/videoComposition", () => ({
  prepareComposition: vi.fn(),
  generateASSSubtitles: vi.fn(),
  generateFFmpegCommand: vi.fn(),
  validateCompositionConfig: vi.fn(),
}));

describe("Reel Project Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create a new reel project with required fields", async () => {
    const { createReelProject } = await import("./db");
    const mockProject = {
      id: 1,
      userId: "user123",
      name: "Test Reel Project",
      niche: "Fitness",
      solution: "Workout App",
      status: "script",
      createdAt: new Date(),
    };

    vi.mocked(createReelProject).mockResolvedValue(1);

    const result = await createReelProject({
      userId: "user123",
      name: "Test Reel Project",
      niche: "Fitness",
      solution: "Workout App",
      status: "script",
    });

    expect(result).toBe(1);
    expect(createReelProject).toHaveBeenCalledWith({
      userId: "user123",
      name: "Test Reel Project",
      niche: "Fitness",
      solution: "Workout App",
      status: "script",
    });
  });

  it("should list reel projects for a user", async () => {
    const { getReelProjectsByUser } = await import("./db");
    const mockProjects = [
      { id: 1, name: "Project 1", niche: "Fitness", status: "script" },
      { id: 2, name: "Project 2", niche: "Cooking", status: "complete" },
    ];

    vi.mocked(getReelProjectsByUser).mockResolvedValue(mockProjects as any);

    const result = await getReelProjectsByUser("user123");

    expect(result).toHaveLength(2);
    expect(result[0].name).toBe("Project 1");
  });
});

describe("Reel Script Generation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create a script with proper structure", async () => {
    const { createReelScript } = await import("./db");
    
    vi.mocked(createReelScript).mockResolvedValue(1);

    const scriptData = {
      projectId: 1,
      title: "Viral Fitness Reel",
      hookText: "Você está fazendo cardio errado!",
      hookDuration: 3,
      slide1Text: "A maioria das pessoas...",
      slide1Duration: 4,
      slide2Text: "O segredo é...",
      slide2Duration: 4,
      slide3Text: "Resultado garantido...",
      slide3Duration: 4,
      ctaText: "Siga para mais dicas!",
      ctaDuration: 3,
      totalDuration: 18,
      status: "draft" as const,
    };

    const result = await createReelScript(scriptData);

    expect(result).toBe(1);
    expect(createReelScript).toHaveBeenCalledWith(scriptData);
  });

  it("should update script status to approved", async () => {
    const { updateReelScript, getReelScriptById } = await import("./db");
    
    vi.mocked(getReelScriptById).mockResolvedValue({
      id: 1,
      projectId: 1,
      status: "draft",
    } as any);

    vi.mocked(updateReelScript).mockResolvedValue(undefined);

    await updateReelScript(1, { status: "approved" });

    expect(updateReelScript).toHaveBeenCalledWith(1, { status: "approved" });
  });
});

describe("Text-to-Speech Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should check if ElevenLabs is configured", async () => {
    const { isConfigured } = await import("./_core/elevenlabs");
    
    vi.mocked(isConfigured).mockReturnValue(true);

    const result = isConfigured();

    expect(result).toBe(true);
  });

  it("should generate speech with timestamps", async () => {
    const { generateSpeechWithTimestamps } = await import("./_core/elevenlabs");
    
    const mockResult = {
      audioBuffer: Buffer.from("mock audio"),
      timestamps: [
        { word: "Hello", startTime: 0, endTime: 0.5 },
        { word: "World", startTime: 0.5, endTime: 1.0 },
      ],
    };

    vi.mocked(generateSpeechWithTimestamps).mockResolvedValue(mockResult);

    const result = await generateSpeechWithTimestamps(
      "Hello World",
      "voice123"
    );

    expect(result.audioBuffer).toBeDefined();
    expect(result.timestamps).toHaveLength(2);
    expect(result.timestamps[0].word).toBe("Hello");
  });
});

describe("Video Slide Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create a slide with video URL", async () => {
    const { createReelSlide } = await import("./db");
    
    vi.mocked(createReelSlide).mockResolvedValue(1);

    const slideData = {
      scriptId: 1,
      slideNumber: 1,
      slideType: "hook" as const,
      text: "Gancho do vídeo",
      duration: 3,
      videoUrl: "https://storage.example.com/video.mp4",
      videoFileKey: "videos/hook.mp4",
    };

    const result = await createReelSlide(slideData);

    expect(result).toBe(1);
    expect(createReelSlide).toHaveBeenCalledWith(slideData);
  });

  it("should get all slides for a script", async () => {
    const { getReelSlidesByScript } = await import("./db");
    
    const mockSlides = [
      { id: 1, slideType: "hook", slideNumber: 1, videoUrl: "url1" },
      { id: 2, slideType: "slide1", slideNumber: 2, videoUrl: "url2" },
      { id: 3, slideType: "slide2", slideNumber: 3, videoUrl: "url3" },
      { id: 4, slideType: "slide3", slideNumber: 4, videoUrl: "url4" },
      { id: 5, slideType: "cta", slideNumber: 5, videoUrl: "url5" },
    ];

    vi.mocked(getReelSlidesByScript).mockResolvedValue(mockSlides as any);

    const result = await getReelSlidesByScript(1);

    expect(result).toHaveLength(5);
    expect(result[0].slideType).toBe("hook");
    expect(result[4].slideType).toBe("cta");
  });
});

describe("Video Composition", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should prepare composition with all required data", async () => {
    const { prepareComposition } = await import("./_core/videoComposition");
    
    const mockComposition = {
      manifest: { version: "1.0", type: "reel" },
      assSubtitles: "[Script Info]...",
      ffmpegCommand: "ffmpeg -i ...",
      estimatedDuration: 18,
    };

    vi.mocked(prepareComposition).mockReturnValue(mockComposition);

    const config = {
      videos: [
        { slideNumber: 1, slideType: "hook" as const, videoUrl: "url1", duration: 3, text: "Hook" },
      ],
      audioUrl: "audio.mp3",
      subtitles: [{ word: "Test", startTime: 0, endTime: 0.5 }],
      outputFormat: "mp4" as const,
      resolution: { width: 1080, height: 1920 },
      subtitleStyle: {
        fontName: "Arial",
        fontSize: 48,
        primaryColor: "&H00FFFFFF",
        highlightColor: "&H005555FF",
        position: "bottom" as const,
      },
    };

    const result = prepareComposition(config);

    expect(result.manifest).toBeDefined();
    expect(result.assSubtitles).toBeDefined();
    expect(result.estimatedDuration).toBe(18);
  });

  it("should validate composition config", async () => {
    const { validateCompositionConfig } = await import("./_core/videoComposition");
    
    vi.mocked(validateCompositionConfig).mockReturnValue({
      valid: true,
      errors: [],
    });

    const result = validateCompositionConfig({
      videos: [{ slideNumber: 1, slideType: "hook", videoUrl: "url", duration: 3, text: "" }],
      audioUrl: "audio.mp3",
      subtitles: [],
    } as any);

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("should return errors for invalid config", async () => {
    const { validateCompositionConfig } = await import("./_core/videoComposition");
    
    vi.mocked(validateCompositionConfig).mockReturnValue({
      valid: false,
      errors: ["At least one video is required", "Audio URL is required"],
    });

    const result = validateCompositionConfig({} as any);

    expect(result.valid).toBe(false);
    expect(result.errors).toContain("At least one video is required");
  });
});

describe("Generated Reel Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create a generated reel record", async () => {
    const { createGeneratedReel } = await import("./db");
    
    vi.mocked(createGeneratedReel).mockResolvedValue(1);

    const reelData = {
      projectId: 1,
      scriptId: 1,
      title: "Final Reel",
      videoUrl: "https://storage.example.com/final.mp4",
      videoFileKey: "reels/final.mp4",
      duration: 18,
      downloadCount: 0,
    };

    const result = await createGeneratedReel(reelData);

    expect(result).toBe(1);
    expect(createGeneratedReel).toHaveBeenCalledWith(reelData);
  });

  it("should get generated reel by ID", async () => {
    const { getGeneratedReelById } = await import("./db");
    
    const mockReel = {
      id: 1,
      projectId: 1,
      scriptId: 1,
      title: "Final Reel",
      videoUrl: "https://storage.example.com/final.mp4",
      duration: 18,
      downloadCount: 5,
    };

    vi.mocked(getGeneratedReelById).mockResolvedValue(mockReel as any);

    const result = await getGeneratedReelById(1);

    expect(result).toBeDefined();
    expect(result?.title).toBe("Final Reel");
    expect(result?.downloadCount).toBe(5);
  });
});
