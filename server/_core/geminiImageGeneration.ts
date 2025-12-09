/**
 * Gemini Image Generation with Character Consistency
 * 
 * Uses Gemini 3 Pro to generate images while maintaining character consistency
 * by using reference images of the same person.
 * 
 * Example usage:
 *   const { url } = await generateImageWithGemini({
 *     prompt: "A woman looking frustrated at a scale",
 *     referenceImages: ["https://example.com/person1.jpg", "https://example.com/person2.jpg"]
 *   });
 */

import { storagePut } from "server/storage";
import { ENV } from "./env";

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
      mimeType: contentType,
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
    // Build the contents array with prompt and reference images
    const contents: any[] = [];
    
    // Add reference images first (up to 5 for character consistency)
    if (options.referenceImages && options.referenceImages.length > 0) {
      const imagesToUse = options.referenceImages.slice(0, 5); // Max 5 human references
      
      for (const imageUrl of imagesToUse) {
        try {
          const { base64, mimeType } = await urlToBase64(imageUrl);
          contents.push({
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
    
    // Add the prompt with instructions for character consistency
    let finalPrompt = options.prompt;
    if (options.referenceImages && options.referenceImages.length > 0) {
      finalPrompt = `Using the person(s) shown in the reference images provided, generate a new image where: ${options.prompt}. 
      
IMPORTANT: The person in the generated image MUST be the EXACT same person from the reference images. 
Maintain all physical characteristics: face, body type, hair color, skin tone. 
Only change the pose, expression, clothing, and scene as described in the prompt.`;
    }
    
    contents.push({ text: finalPrompt });

    // Call Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ parts: contents }],
          generationConfig: {
            responseModalities: ["TEXT", "IMAGE"],
            // Note: aspectRatio and resolution may need adjustment based on actual API support
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini API error:", errorText);
      
      // Check for specific errors
      if (response.status === 400 && errorText.includes("not available")) {
        return {
          error: "Geração de imagens não está disponível na sua região ou para este modelo. Tente usar o modelo gemini-2.0-flash-exp.",
        };
      }
      
      return {
        error: `Erro na API do Gemini: ${response.status} - ${errorText}`,
      };
    }

    const result = await response.json();
    
    // Extract the generated image from the response
    if (result.candidates && result.candidates[0]?.content?.parts) {
      for (const part of result.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          // Save the generated image to S3
          const buffer = Buffer.from(part.inlineData.data, "base64");
          const { url } = await storagePut(
            `gemini-generated/${Date.now()}.png`,
            buffer,
            part.inlineData.mimeType || "image/png"
          );
          return { url };
        }
      }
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
  
  for (const prompt of prompts) {
    const result = await generateImageWithGemini({
      prompt,
      referenceImages,
      aspectRatio,
    });
    results.push(result);
    
    // Add a small delay between requests to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  return results;
}
