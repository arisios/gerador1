/**
 * Video Generation with Multiple AI Providers
 * 
 * Sistema de rodízio inteligente entre múltiplas APIs de geração de vídeo.
 * Prioriza APIs gratuitas e alterna automaticamente quando limites são atingidos.
 */

import Replicate from "replicate";

// ============ PROVIDER CONFIGURATION ============

export interface VideoProvider {
  id: string;
  name: string;
  priority: number; // Lower = higher priority
  type: "free" | "paid";
  dailyLimit?: number;
  monthlyLimit?: number;
  costPerVideo?: number;
  isConfigured: () => boolean;
}

export const VIDEO_PROVIDERS: VideoProvider[] = [
  {
    id: "replicate_free",
    name: "Replicate (Gratuito)",
    priority: 1,
    type: "free",
    dailyLimit: 5,
    isConfigured: () => !!process.env.REPLICATE_API_TOKEN,
  },
  {
    id: "luma_free",
    name: "Luma AI (Gratuito)",
    priority: 2,
    type: "free",
    monthlyLimit: 8,
    isConfigured: () => !!process.env.LUMA_API_KEY,
  },
  {
    id: "kling_free",
    name: "Kling AI (Gratuito)",
    priority: 3,
    type: "free",
    monthlyLimit: 50, // Conservative estimate
    isConfigured: () => !!process.env.KLING_API_KEY,
  },
  {
    id: "replicate_paid",
    name: "Replicate (Pago)",
    priority: 10,
    type: "paid",
    costPerVideo: 0.20,
    isConfigured: () => !!process.env.REPLICATE_API_TOKEN,
  },
  {
    id: "fal_paid",
    name: "Fal.ai (Pago)",
    priority: 11,
    type: "paid",
    costPerVideo: 0.20,
    isConfigured: () => !!process.env.FAL_API_KEY,
  },
];

// ============ USAGE TRACKING ============

interface UsageRecord {
  providerId: string;
  date: string; // YYYY-MM-DD
  count: number;
}

// In-memory usage tracking (in production, use database)
const usageTracker: Map<string, UsageRecord> = new Map();

function getUsageKey(providerId: string, period: "daily" | "monthly"): string {
  const now = new Date();
  if (period === "daily") {
    return `${providerId}_${now.toISOString().split("T")[0]}`;
  } else {
    return `${providerId}_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  }
}

function getUsageCount(providerId: string, period: "daily" | "monthly"): number {
  const key = getUsageKey(providerId, period);
  return usageTracker.get(key)?.count || 0;
}

function incrementUsage(providerId: string): void {
  // Increment daily
  const dailyKey = getUsageKey(providerId, "daily");
  const dailyRecord = usageTracker.get(dailyKey) || { providerId, date: dailyKey, count: 0 };
  dailyRecord.count++;
  usageTracker.set(dailyKey, dailyRecord);

  // Increment monthly
  const monthlyKey = getUsageKey(providerId, "monthly");
  const monthlyRecord = usageTracker.get(monthlyKey) || { providerId, date: monthlyKey, count: 0 };
  monthlyRecord.count++;
  usageTracker.set(monthlyKey, monthlyRecord);
}

function isProviderAvailable(provider: VideoProvider): boolean {
  if (!provider.isConfigured()) return false;

  if (provider.dailyLimit) {
    const dailyUsage = getUsageCount(provider.id, "daily");
    if (dailyUsage >= provider.dailyLimit) return false;
  }

  if (provider.monthlyLimit) {
    const monthlyUsage = getUsageCount(provider.id, "monthly");
    if (monthlyUsage >= provider.monthlyLimit) return false;
  }

  return true;
}

// ============ PROVIDER IMPLEMENTATIONS ============

interface VideoGenerationInput {
  prompt: string;
  imageUrl?: string;
  duration?: number; // seconds
  aspectRatio?: "9:16" | "16:9" | "1:1";
}

interface VideoGenerationResult {
  videoUrl: string;
  duration: number;
  provider: string;
  cost: number;
}

// Replicate Implementation
async function generateWithReplicate(
  input: VideoGenerationInput,
  isFree: boolean
): Promise<VideoGenerationResult> {
  const apiToken = process.env.REPLICATE_API_TOKEN;
  if (!apiToken) throw new Error("REPLICATE_API_TOKEN not configured");

  const replicate = new Replicate({ auth: apiToken });

  console.log(`[VideoGen] Using Replicate (${isFree ? "free" : "paid"})`);

  let output: any;
  let modelUsed: string;

  if (input.imageUrl) {
    // Image to Video - Use Wan 2.1 (cheaper and good quality)
    modelUsed = "wan-video/wan-2.1-i2v";
    output = await replicate.run(modelUsed as `${string}/${string}`, {
      input: {
        image: input.imageUrl,
        prompt: input.prompt || "smooth cinematic motion",
        num_frames: 81, // ~3 seconds at 24fps
        guidance_scale: 5,
        num_inference_steps: 30,
      },
    });
  } else {
    // Text to Video - Use MiniMax (free tier available)
    modelUsed = isFree ? "minimax/video-01" : "wan-video/wan-2.1-t2v";
    
    if (modelUsed === "minimax/video-01") {
      output = await replicate.run(modelUsed as `${string}/${string}`, {
        input: {
          prompt: input.prompt,
          prompt_optimizer: true,
        },
      });
    } else {
      output = await replicate.run(modelUsed as `${string}/${string}`, {
        input: {
          prompt: input.prompt,
          num_frames: 81,
          guidance_scale: 5,
        },
      });
    }
  }

  // Handle different output formats
  let videoUrl: string;
  if (typeof output === "string") {
    videoUrl = output;
  } else if (Array.isArray(output) && output.length > 0) {
    videoUrl = typeof output[0] === "string" ? output[0] : output[0]?.url || output[0];
  } else if (output?.url) {
    videoUrl = output.url;
  } else if (output?.output) {
    videoUrl = typeof output.output === "string" ? output.output : output.output[0];
  } else {
    throw new Error("Unexpected output format from Replicate");
  }

  return {
    videoUrl,
    duration: input.duration || 3,
    provider: `Replicate (${modelUsed})`,
    cost: isFree ? 0 : 0.20,
  };
}

// Luma AI Implementation
async function generateWithLuma(input: VideoGenerationInput): Promise<VideoGenerationResult> {
  const apiKey = process.env.LUMA_API_KEY;
  if (!apiKey) throw new Error("LUMA_API_KEY not configured");

  console.log("[VideoGen] Using Luma AI Dream Machine");

  const response = await fetch("https://api.lumalabs.ai/dream-machine/v1/generations", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: input.prompt,
      aspect_ratio: input.aspectRatio || "9:16",
      ...(input.imageUrl && { image_url: input.imageUrl }),
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Luma API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  
  // Poll for completion
  let generation = data;
  while (generation.state === "pending" || generation.state === "processing") {
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    const pollResponse = await fetch(
      `https://api.lumalabs.ai/dream-machine/v1/generations/${generation.id}`,
      {
        headers: { "Authorization": `Bearer ${apiKey}` },
      }
    );
    generation = await pollResponse.json();
  }

  if (generation.state !== "completed") {
    throw new Error(`Luma generation failed: ${generation.failure_reason || "Unknown error"}`);
  }

  return {
    videoUrl: generation.assets?.video || generation.video?.url,
    duration: 5,
    provider: "Luma AI Dream Machine",
    cost: 0,
  };
}

// Kling AI Implementation
async function generateWithKling(input: VideoGenerationInput): Promise<VideoGenerationResult> {
  const apiKey = process.env.KLING_API_KEY;
  if (!apiKey) throw new Error("KLING_API_KEY not configured");

  console.log("[VideoGen] Using Kling AI");

  // Kling API implementation
  const response = await fetch("https://api.klingai.com/v1/videos/text2video", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: input.prompt,
      duration: input.duration || 5,
      aspect_ratio: input.aspectRatio || "9:16",
      ...(input.imageUrl && { image_url: input.imageUrl }),
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Kling API error: ${response.status} - ${error}`);
  }

  const data = await response.json();

  // Poll for completion
  let task = data;
  while (task.status === "pending" || task.status === "processing") {
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    const pollResponse = await fetch(
      `https://api.klingai.com/v1/videos/${task.task_id}`,
      {
        headers: { "Authorization": `Bearer ${apiKey}` },
      }
    );
    task = await pollResponse.json();
  }

  if (task.status !== "completed") {
    throw new Error(`Kling generation failed: ${task.error || "Unknown error"}`);
  }

  return {
    videoUrl: task.video_url,
    duration: input.duration || 5,
    provider: "Kling AI",
    cost: 0,
  };
}

// Fal.ai Implementation
async function generateWithFal(input: VideoGenerationInput): Promise<VideoGenerationResult> {
  const apiKey = process.env.FAL_API_KEY;
  if (!apiKey) throw new Error("FAL_API_KEY not configured");

  console.log("[VideoGen] Using Fal.ai");

  const response = await fetch("https://queue.fal.run/fal-ai/wan-t2v", {
    method: "POST",
    headers: {
      "Authorization": `Key ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: input.prompt,
      ...(input.imageUrl && { image_url: input.imageUrl }),
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Fal.ai API error: ${response.status} - ${error}`);
  }

  const data = await response.json();

  // Poll for completion if needed
  if (data.request_id) {
    let result = data;
    while (result.status === "IN_QUEUE" || result.status === "IN_PROGRESS") {
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const pollResponse = await fetch(
        `https://queue.fal.run/fal-ai/wan-t2v/requests/${data.request_id}/status`,
        {
          headers: { "Authorization": `Key ${apiKey}` },
        }
      );
      result = await pollResponse.json();
    }

    if (result.status !== "COMPLETED") {
      throw new Error(`Fal.ai generation failed`);
    }

    return {
      videoUrl: result.video?.url || result.output?.video_url,
      duration: input.duration || 3,
      provider: "Fal.ai (Wan 2.1)",
      cost: 0.20,
    };
  }

  return {
    videoUrl: data.video?.url || data.output?.video_url,
    duration: input.duration || 3,
    provider: "Fal.ai (Wan 2.1)",
    cost: 0.20,
  };
}

// ============ MAIN GENERATION FUNCTION ============

/**
 * Generate video using the best available provider
 * Automatically rotates between providers based on availability and limits
 */
export async function generateVideo(input: VideoGenerationInput): Promise<VideoGenerationResult> {
  console.log("[VideoGen] Starting video generation with rotation system");
  console.log(`[VideoGen] Prompt: ${input.prompt}`);
  console.log(`[VideoGen] Image URL: ${input.imageUrl || "None"}`);

  // Get available providers sorted by priority
  const availableProviders = VIDEO_PROVIDERS
    .filter(p => isProviderAvailable(p))
    .sort((a, b) => a.priority - b.priority);

  if (availableProviders.length === 0) {
    throw new Error(
      "Nenhum provedor de vídeo disponível. Configure pelo menos uma API key ou aguarde o reset dos limites."
    );
  }

  console.log(`[VideoGen] Available providers: ${availableProviders.map(p => p.name).join(", ")}`);

  // Try each provider in order
  for (const provider of availableProviders) {
    try {
      console.log(`[VideoGen] Trying provider: ${provider.name}`);

      let result: VideoGenerationResult;

      switch (provider.id) {
        case "replicate_free":
          result = await generateWithReplicate(input, true);
          break;
        case "replicate_paid":
          result = await generateWithReplicate(input, false);
          break;
        case "luma_free":
          result = await generateWithLuma(input);
          break;
        case "kling_free":
          result = await generateWithKling(input);
          break;
        case "fal_paid":
          result = await generateWithFal(input);
          break;
        default:
          continue;
      }

      // Success! Increment usage and return
      incrementUsage(provider.id);
      console.log(`[VideoGen] Success with ${provider.name}: ${result.videoUrl}`);
      return result;

    } catch (error: any) {
      console.error(`[VideoGen] Failed with ${provider.name}:`, error.message);
      // Continue to next provider
    }
  }

  throw new Error("Todos os provedores falharam. Tente novamente mais tarde.");
}

// ============ UTILITY FUNCTIONS ============

/**
 * Get status of all providers
 */
export function getProvidersStatus(): Array<{
  id: string;
  name: string;
  type: "free" | "paid";
  configured: boolean;
  available: boolean;
  dailyUsage?: number;
  dailyLimit?: number;
  monthlyUsage?: number;
  monthlyLimit?: number;
}> {
  return VIDEO_PROVIDERS.map(provider => ({
    id: provider.id,
    name: provider.name,
    type: provider.type,
    configured: provider.isConfigured(),
    available: isProviderAvailable(provider),
    ...(provider.dailyLimit && {
      dailyUsage: getUsageCount(provider.id, "daily"),
      dailyLimit: provider.dailyLimit,
    }),
    ...(provider.monthlyLimit && {
      monthlyUsage: getUsageCount(provider.id, "monthly"),
      monthlyLimit: provider.monthlyLimit,
    }),
  }));
}

/**
 * Check if any video generation is available
 */
export function isVideoGenerationAvailable(): boolean {
  return VIDEO_PROVIDERS.some(p => isProviderAvailable(p));
}

/**
 * Get the next available free provider
 */
export function getNextFreeProvider(): VideoProvider | null {
  return VIDEO_PROVIDERS
    .filter(p => p.type === "free" && isProviderAvailable(p))
    .sort((a, b) => a.priority - b.priority)[0] || null;
}
