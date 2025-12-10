/**
 * Video Composition Helper
 * 
 * This module provides utilities for composing Reels from video clips, audio, and subtitles.
 * 
 * Note: Full FFmpeg video composition requires significant server resources.
 * For production, consider using:
 * - AWS Elastic Transcoder
 * - AWS MediaConvert
 * - Cloudinary Video API
 * - Mux Video
 * 
 * This implementation provides the data structures and preparation logic,
 * with actual video rendering delegated to external services or client-side.
 */

interface SlideVideo {
  slideNumber: number;
  slideType: "hook" | "slide1" | "slide2" | "slide3" | "cta";
  videoUrl: string;
  duration: number;
  text: string;
}

interface WordTimestamp {
  word: string;
  startTime: number;
  endTime: number;
}

interface CompositionConfig {
  videos: SlideVideo[];
  audioUrl: string;
  subtitles: WordTimestamp[];
  outputFormat: "mp4" | "webm";
  resolution: {
    width: number;
    height: number;
  };
  subtitleStyle: {
    fontName: string;
    fontSize: number;
    primaryColor: string;
    highlightColor: string;
    position: "top" | "center" | "bottom";
  };
}

interface CompositionResult {
  success: boolean;
  videoUrl?: string;
  duration?: number;
  error?: string;
  metadata?: {
    resolution: string;
    format: string;
    fileSize?: number;
  };
}

/**
 * Generate FFmpeg filter complex for video concatenation with subtitles
 */
export function generateFFmpegCommand(config: CompositionConfig): string {
  const { videos, audioUrl, resolution, subtitleStyle } = config;
  
  // Input files
  const inputs = videos.map((v, i) => `-i "${v.videoUrl}"`).join(" ");
  const audioInput = `-i "${audioUrl}"`;
  
  // Scale and pad each video to target resolution
  const scaleFilters = videos.map((_, i) => 
    `[${i}:v]scale=${resolution.width}:${resolution.height}:force_original_aspect_ratio=decrease,` +
    `pad=${resolution.width}:${resolution.height}:(ow-iw)/2:(oh-ih)/2,setsar=1[v${i}]`
  ).join("; ");
  
  // Concatenate videos
  const concatInputs = videos.map((_, i) => `[v${i}]`).join("");
  const concatFilter = `${concatInputs}concat=n=${videos.length}:v=1:a=0[vout]`;
  
  // Full filter complex
  const filterComplex = `${scaleFilters}; ${concatFilter}`;
  
  // Output command
  const command = [
    "ffmpeg",
    inputs,
    audioInput,
    `-filter_complex "${filterComplex}"`,
    `-map "[vout]"`,
    `-map ${videos.length}:a`,
    `-c:v libx264 -preset fast -crf 23`,
    `-c:a aac -b:a 128k`,
    `-movflags +faststart`,
    `-y output.mp4`,
  ].join(" ");
  
  return command;
}

/**
 * Generate ASS subtitle file content for FFmpeg
 */
export function generateASSSubtitles(
  subtitles: WordTimestamp[],
  config: CompositionConfig["subtitleStyle"],
  resolution: CompositionConfig["resolution"],
  wordsPerLine: number = 3
): string {
  const { fontName, fontSize, primaryColor, highlightColor, position } = config;
  const { width, height } = resolution;
  
  // Calculate margin based on position
  const marginV = position === "top" ? 50 : position === "bottom" ? 100 : height / 2;
  const alignment = position === "top" ? 8 : position === "bottom" ? 2 : 5;
  
  const header = `[Script Info]
Title: Reel Subtitles
ScriptType: v4.00+
PlayResX: ${width}
PlayResY: ${height}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${fontName},${fontSize},${primaryColor},${highlightColor},&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,3,2,${alignment},20,20,${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events: string[] = [];
  
  for (let i = 0; i < subtitles.length; i += wordsPerLine) {
    const chunk = subtitles.slice(i, i + wordsPerLine);
    if (chunk.length === 0) continue;
    
    const startTime = chunk[0].startTime;
    const endTime = chunk[chunk.length - 1].endTime;
    
    // Create text with karaoke effect
    let text = "";
    let lastEnd = startTime;
    
    for (const word of chunk) {
      const duration = Math.round((word.endTime - word.startTime) * 100);
      const delay = Math.round((word.startTime - lastEnd) * 100);
      
      if (delay > 0) {
        text += `{\\k${delay}}`;
      }
      text += `{\\kf${duration}}${word.word} `;
      lastEnd = word.endTime;
    }
    
    events.push(`Dialogue: 0,${formatASSTime(startTime)},${formatASSTime(endTime)},Default,,0,0,0,,${text.trim()}`);
  }
  
  return header + events.join("\n");
}

function formatASSTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const cs = Math.floor((seconds % 1) * 100);
  
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

/**
 * Prepare composition data for client-side or external service rendering
 */
export function prepareComposition(config: CompositionConfig): {
  manifest: object;
  assSubtitles: string;
  ffmpegCommand: string;
  estimatedDuration: number;
} {
  const estimatedDuration = config.videos.reduce((sum, v) => sum + v.duration, 0);
  
  const manifest = {
    version: "1.0",
    type: "reel",
    resolution: config.resolution,
    format: config.outputFormat,
    duration: estimatedDuration,
    tracks: {
      video: config.videos.map(v => ({
        type: v.slideType,
        url: v.videoUrl,
        duration: v.duration,
        text: v.text,
      })),
      audio: {
        url: config.audioUrl,
      },
      subtitles: {
        words: config.subtitles,
        style: config.subtitleStyle,
      },
    },
  };
  
  const assSubtitles = generateASSSubtitles(
    config.subtitles,
    config.subtitleStyle,
    config.resolution
  );
  
  const ffmpegCommand = generateFFmpegCommand(config);
  
  return {
    manifest,
    assSubtitles,
    ffmpegCommand,
    estimatedDuration,
  };
}

/**
 * Create a composition job (for future queue-based processing)
 */
export interface CompositionJob {
  id: string;
  status: "pending" | "processing" | "completed" | "failed";
  config: CompositionConfig;
  progress: number;
  result?: CompositionResult;
  createdAt: Date;
  updatedAt: Date;
}

export function createCompositionJob(config: CompositionConfig): CompositionJob {
  return {
    id: `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    status: "pending",
    config,
    progress: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

/**
 * Validate composition config
 */
export function validateCompositionConfig(config: Partial<CompositionConfig>): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (!config.videos || config.videos.length === 0) {
    errors.push("At least one video is required");
  }
  
  if (!config.audioUrl) {
    errors.push("Audio URL is required");
  }
  
  if (!config.subtitles || config.subtitles.length === 0) {
    errors.push("Subtitles are required");
  }
  
  if (config.videos) {
    for (const video of config.videos) {
      if (!video.videoUrl) {
        errors.push(`Video URL missing for slide ${video.slideNumber}`);
      }
      if (video.duration <= 0 || video.duration > 10) {
        errors.push(`Invalid duration for slide ${video.slideNumber}: must be 1-10 seconds`);
      }
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}
