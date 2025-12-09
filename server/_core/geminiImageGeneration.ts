/**
 * Gemini Image Generation with Character Consistency
 * 
 * Uses Gemini 3 Pro Image Preview to generate images while maintaining character consistency
 * by using reference images of the same person.
 * 
 * Key points for character consistency:
 * - Use gemini-3-pro-image-preview model (NOT gemini-2.0-flash-exp)
 * - Send text prompt FIRST, then reference images
 * - Up to 5 human reference images for character consistency
 * - Include imageConfig with aspectRatio and imageSize
 */

import { storagePut } from "server/storage";

export type GeminiImageOptions = {
  prompt: string;
  referenceImages?: string[]; // URLs of reference images (up to 5 for humans)
  aspectRatio?: "1:1" | "2:3" | "3:2" | "3:4" | "4:3" | "4:5" | "5:4" | "9:16" | "16:9";
  resolution?: "1K" | "2K" | "4K";
};

export type GeminiImageResponse = {
  url?: string;
  error?: string;
};

// Helper function to convert URL to base64
async function urlToBase64(url: string): Promise<{ base64: string; mimeType: string }> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const buffer = await response.arrayBuffer();
    return {
      base64: Buffer.from(buffer).toString('base64'),
      mimeType: contentType.split(';')[0], // Remove charset if present
    };
  } catch (error) {
    console.error('Error converting URL to base64:', error);
    throw error;
  }
}

export async function generateImageWithGemini(
  options: GeminiImageOptions
): Promise<GeminiImageResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
    return {
      error: "GEMINI_API_KEY não está configurada. Por favor, adicione sua API Key do Google AI Studio.",
    };
  }

  try {
    // Build the parts array - TEXT FIRST, then reference images
    const parts: any[] = [];
    
    // Determine if we have reference images for character consistency
    const hasReferenceImages = options.referenceImages && options.referenceImages.length > 0;
    
    // Build the prompt with character consistency instructions
    let finalPrompt = options.prompt;
    if (hasReferenceImages) {
      finalPrompt = `CRITICAL INSTRUCTION: You MUST use the EXACT same person shown in the reference images I'm providing. 
      
The person in the generated image must have:
- The SAME face (exact facial features, face shape, eyes, nose, mouth)
- The SAME body type
- The SAME hair color and style
- The SAME skin tone
- The SAME age appearance

DO NOT create a different person. DO NOT change any physical characteristics.
Only change the pose, expression, clothing, and scene/background as described below.

Scene to generate: ${options.prompt}

Remember: The person MUST be identical to the reference images. This is the most important requirement.`;
    }
    
    // Add text prompt FIRST (important for character consistency)
    parts.push({ text: finalPrompt });
    
    // Add reference images AFTER the prompt (up to 5 for character consistency)
    if (hasReferenceImages) {
      const imagesToUse = options.referenceImages!.slice(0, 5);
      console.log(`Processing ${imagesToUse.length} reference images for character consistency...`);
      
      for (const imageUrl of imagesToUse) {
        try {
          console.log(`Converting reference image to base64: ${imageUrl.substring(0, 50)}...`);
          const { base64, mimeType } = await urlToBase64(imageUrl);
          console.log(`Reference image converted: ${mimeType}, ${base64.length} bytes`);
          
          parts.push({
            inlineData: {
              mimeType: mimeType,
              data: base64,
            },
          });
        } catch (error) {
          console.error(`Failed to process reference image: ${imageUrl}`, error);
        }
      }
    }

    // Determine which model to use based on whether we need character consistency
    // gemini-3-pro-image-preview is required for character consistency with reference images
    const model = hasReferenceImages ? "gemini-3-pro-image-preview" : "gemini-2.0-flash-exp";
    console.log(`Using model: ${model} (hasReferenceImages: ${hasReferenceImages})`);

    // Build the request body with proper configuration
    const requestBody: any = {
      contents: [{ parts }],
      generationConfig: {
        responseModalities: ["TEXT", "IMAGE"],
      },
    };

    // Add imageConfig for better control (only for gemini-3-pro-image-preview)
    if (hasReferenceImages) {
      requestBody.generationConfig.imageConfig = {
        aspectRatio: options.aspectRatio || "9:16",
        imageSize: options.resolution || "1K",
      };
    }

    console.log(`Calling Gemini API with ${parts.length} parts...`);
    
    // Call Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini API error:", response.status, errorText);
      
      // Check for specific errors
      if (response.status === 429) {
        return {
          error: "Limite de requisições atingido. Aguarde alguns segundos e tente novamente.",
        };
      }
      
      if (response.status === 400) {
        // Try to parse the error for more details
        try {
          const errorJson = JSON.parse(errorText);
          const message = errorJson.error?.message || errorText;
          return {
            error: `Erro na API do Gemini: ${message}`,
          };
        } catch {
          return {
            error: `Erro na API do Gemini: ${errorText}`,
          };
        }
      }
      
      return {
        error: `Erro na API do Gemini: ${response.status} - ${errorText}`,
      };
    }

    const result = await response.json();
    console.log("Gemini API response received");
    
    // Extract the generated image from the response
    if (result.candidates && result.candidates[0]?.content?.parts) {
      for (const part of result.candidates[0].content.parts) {
        // Skip thought images (interim images used for reasoning)
        if (part.thought) {
          console.log("Skipping thought image");
          continue;
        }
        
        if (part.inlineData && part.inlineData.data) {
          console.log("Found generated image, saving to S3...");
          // Save the generated image to S3
          const buffer = Buffer.from(part.inlineData.data, "base64");
          const { url } = await storagePut(
            `gemini-generated/${Date.now()}-${Math.random().toString(36).substring(7)}.png`,
            buffer,
            part.inlineData.mimeType || "image/png"
          );
          console.log("Image saved to S3:", url);
          return { url };
        }
        
        if (part.text) {
          console.log("Gemini text response:", part.text.substring(0, 200));
        }
      }
    }

    // Check if there was a safety block or other issue
    if (result.candidates && result.candidates[0]?.finishReason) {
      const finishReason = result.candidates[0].finishReason;
      if (finishReason === "SAFETY") {
        return {
          error: "A imagem não pôde ser gerada por motivos de segurança. Tente um prompt diferente.",
        };
      }
      console.log("Finish reason:", finishReason);
    }

    return {
      error: "Nenhuma imagem foi gerada. Tente novamente com um prompt diferente.",
    };
  } catch (error) {
    console.error("Error generating image with Gemini:", error);
    return {
      error: `Erro ao gerar imagem: ${error instanceof Error ? error.message : "Erro desconhecido"}`,
    };
  }
}

/**
 * Generate multiple images with character consistency
 */
export async function generateBatchWithGemini(
  prompts: string[],
  referenceImages: string[],
  aspectRatio: GeminiImageOptions["aspectRatio"] = "9:16"
): Promise<GeminiImageResponse[]> {
  const results: GeminiImageResponse[] = [];
  
  console.log(`Starting batch generation: ${prompts.length} images with ${referenceImages.length} reference images`);
  
  for (let i = 0; i < prompts.length; i++) {
    console.log(`Generating image ${i + 1}/${prompts.length}...`);
    
    const result = await generateImageWithGemini({
      prompt: prompts[i],
      referenceImages,
      aspectRatio,
    });
    results.push(result);
    
    if (result.error) {
      console.error(`Image ${i + 1} failed:`, result.error);
    } else {
      console.log(`Image ${i + 1} generated successfully`);
    }
    
    // Add a delay between requests to avoid rate limiting
    // Longer delay for character consistency model
    if (i < prompts.length - 1) {
      const delay = referenceImages.length > 0 ? 3000 : 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  console.log(`Batch generation complete: ${results.filter(r => r.url).length}/${prompts.length} successful`);
  
  return results;
}
