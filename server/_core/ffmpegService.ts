/**
 * FFmpeg Video Composition Service
 * 
 * This service handles video composition for Reels:
 * - Concatenating video clips
 * - Adding audio tracks
 * - Rendering subtitles
 * - Generating final MP4
 */

import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

const execAsync = promisify(exec);

interface SlideVideo {
  slideNumber: number;
  slideType: string;
  videoUrl: string;
  duration: number;
}

interface WordTimestamp {
  word: string;
  startTime: number;
  endTime: number;
}

interface CompositionOptions {
  videos: SlideVideo[];
  audioUrl: string | null;
  subtitles: WordTimestamp[];
  outputFormat?: "mp4" | "webm";
  resolution?: { width: number; height: number };
  subtitleStyle?: {
    fontName?: string;
    fontSize?: number;
    primaryColor?: string;
    highlightColor?: string;
    position?: "top" | "center" | "bottom";
  };
}

interface CompositionResult {
  success: boolean;
  outputPath?: string;
  duration?: number;
  fileSize?: number;
  error?: string;
}

/**
 * Download a file from URL to local path
 */
async function downloadFile(url: string, outputPath: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download: ${response.statusText}`);
  }
  const buffer = await response.arrayBuffer();
  await fs.promises.writeFile(outputPath, Buffer.from(buffer));
}

/**
 * Generate ASS subtitle file for FFmpeg
 */
function generateASSFile(
  subtitles: WordTimestamp[],
  options: CompositionOptions["subtitleStyle"] = {},
  resolution: { width: number; height: number } = { width: 1080, height: 1920 }
): string {
  const {
    fontName = "Arial",
    fontSize = 48,
    primaryColor = "&H00FFFFFF",
    highlightColor = "&H005555FF",
    position = "bottom",
  } = options;

  const marginV = position === "top" ? 100 : position === "bottom" ? 150 : 960;
  const alignment = position === "top" ? 8 : position === "bottom" ? 2 : 5;

  const header = `[Script Info]
Title: Reel Subtitles
ScriptType: v4.00+
PlayResX: ${resolution.width}
PlayResY: ${resolution.height}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${fontName},${fontSize},${primaryColor},${highlightColor},&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,3,2,${alignment},20,20,${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events: string[] = [];
  const wordsPerLine = 3;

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

    events.push(
      `Dialogue: 0,${formatASSTime(startTime)},${formatASSTime(endTime)},Default,,0,0,0,,${text.trim()}`
    );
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
 * Create a file list for FFmpeg concat demuxer
 */
function createConcatFile(videoPaths: string[]): string {
  return videoPaths.map((p) => `file '${p}'`).join("\n");
}

/**
 * Compose a Reel from video clips, audio, and subtitles
 */
export async function composeReel(
  options: CompositionOptions
): Promise<CompositionResult> {
  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "reel-"));
  const videoPaths: string[] = [];

  try {
    // 1. Download all video files
    console.log("Downloading video files...");
    for (let i = 0; i < options.videos.length; i++) {
      const video = options.videos[i];
      const videoPath = path.join(tempDir, `video_${i}.mp4`);
      await downloadFile(video.videoUrl, videoPath);
      videoPaths.push(videoPath);
    }

    // 2. Download audio if available
    let audioPath: string | null = null;
    if (options.audioUrl) {
      console.log("Downloading audio file...");
      audioPath = path.join(tempDir, "audio.mp3");
      await downloadFile(options.audioUrl, audioPath);
    }

    // 3. Generate subtitle file if subtitles provided
    let assPath: string | null = null;
    if (options.subtitles && options.subtitles.length > 0) {
      console.log("Generating subtitle file...");
      const assContent = generateASSFile(
        options.subtitles,
        options.subtitleStyle,
        options.resolution
      );
      assPath = path.join(tempDir, "subtitles.ass");
      await fs.promises.writeFile(assPath, assContent);
    }

    // 4. Create concat file
    const concatPath = path.join(tempDir, "concat.txt");
    await fs.promises.writeFile(concatPath, createConcatFile(videoPaths));

    // 5. Build FFmpeg command
    const outputPath = path.join(tempDir, "output.mp4");
    const resolution = options.resolution || { width: 1080, height: 1920 };

    let filterComplex = "";
    let mapOptions = "";

    // Scale and pad each video to target resolution
    const scaleFilters = videoPaths
      .map(
        (_, i) =>
          `[${i}:v]scale=${resolution.width}:${resolution.height}:force_original_aspect_ratio=decrease,` +
          `pad=${resolution.width}:${resolution.height}:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=30[v${i}]`
      )
      .join("; ");

    // Concatenate videos
    const concatInputs = videoPaths.map((_, i) => `[v${i}]`).join("");
    filterComplex = `${scaleFilters}; ${concatInputs}concat=n=${videoPaths.length}:v=1:a=0[vconcat]`;

    // Add subtitles if available
    if (assPath) {
      filterComplex += `; [vconcat]ass='${assPath.replace(/'/g, "'\\''")}'[vout]`;
      mapOptions = '-map "[vout]"';
    } else {
      mapOptions = '-map "[vconcat]"';
    }

    // Build input arguments
    const inputArgs = videoPaths.map((p) => `-i "${p}"`).join(" ");
    const audioInputArg = audioPath ? `-i "${audioPath}"` : "";
    const audioMapArg = audioPath ? `-map ${videoPaths.length}:a` : "-an";

    const ffmpegCmd = [
      "ffmpeg -y",
      inputArgs,
      audioInputArg,
      `-filter_complex "${filterComplex}"`,
      mapOptions,
      audioMapArg,
      "-c:v libx264 -preset fast -crf 23",
      audioPath ? "-c:a aac -b:a 128k" : "",
      "-movflags +faststart",
      "-shortest",
      `"${outputPath}"`,
    ]
      .filter(Boolean)
      .join(" ");

    console.log("Running FFmpeg command...");
    console.log(ffmpegCmd);

    // 6. Execute FFmpeg
    const { stdout, stderr } = await execAsync(ffmpegCmd, {
      maxBuffer: 50 * 1024 * 1024, // 50MB buffer
    });

    // 7. Check output file
    const stats = await fs.promises.stat(outputPath);

    // 8. Get duration
    const { stdout: durationOutput } = await execAsync(
      `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${outputPath}"`
    );
    const duration = parseFloat(durationOutput.trim());

    return {
      success: true,
      outputPath,
      duration,
      fileSize: stats.size,
    };
  } catch (error) {
    console.error("FFmpeg composition error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Clean up temporary files after composition
 */
export async function cleanupTempFiles(tempDir: string): Promise<void> {
  try {
    await fs.promises.rm(tempDir, { recursive: true, force: true });
  } catch (error) {
    console.error("Failed to cleanup temp files:", error);
  }
}

/**
 * Get video duration using ffprobe
 */
export async function getVideoDuration(videoPath: string): Promise<number> {
  const { stdout } = await execAsync(
    `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${videoPath}"`
  );
  return parseFloat(stdout.trim());
}

/**
 * Generate a thumbnail from a video
 */
export async function generateThumbnail(
  videoPath: string,
  outputPath: string,
  timeOffset: number = 0
): Promise<void> {
  await execAsync(
    `ffmpeg -y -i "${videoPath}" -ss ${timeOffset} -vframes 1 -q:v 2 "${outputPath}"`
  );
}
