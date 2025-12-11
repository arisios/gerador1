/**
 * Slideshow Generation - Pseudo-vídeo com imagens em sequência
 * 
 * Gera 3-4 imagens relacionadas ao texto do slide e cria um "vídeo"
 * usando efeitos de transição (zoom, pan, fade) via CSS/JS no frontend.
 */

import { generateImage } from "./imageGeneration";
import { invokeLLM } from "./llm";

export interface SlideshowImage {
  url: string;
  effect: "zoom_in" | "zoom_out" | "pan_left" | "pan_right" | "fade";
  duration: number; // em segundos
}

export interface SlideshowResult {
  images: SlideshowImage[];
  totalDuration: number;
}

// Efeitos disponíveis para as imagens
const EFFECTS: SlideshowImage["effect"][] = [
  "zoom_in",
  "zoom_out", 
  "pan_left",
  "pan_right",
  "fade"
];

/**
 * Gera prompts variados para cada imagem da sequência
 */
async function generateImagePrompts(
  slideText: string,
  slideType: string,
  niche: string,
  imageCount: number = 3
): Promise<string[]> {
  const response = await invokeLLM({
    messages: [
      {
        role: "system",
        content: `Você é um especialista em criar prompts para geração de imagens para vídeos do TikTok/Reels.
Gere ${imageCount} prompts DIFERENTES mas RELACIONADOS para criar uma sequência visual interessante.
Cada prompt deve descrever uma cena/momento diferente que ilustre o texto do slide.
Os prompts devem ser em inglês e otimizados para geração de imagem.
Retorne APENAS um JSON array com os prompts, sem explicações.`
      },
      {
        role: "user",
        content: `Nicho: ${niche}
Tipo de slide: ${slideType}
Texto do slide: "${slideText}"

Gere ${imageCount} prompts para imagens que formem uma sequência visual interessante.
Pense em: diferentes ângulos, momentos, ou aspectos do tema.
Formato: ["prompt1", "prompt2", "prompt3"]`
      }
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "image_prompts",
        strict: true,
        schema: {
          type: "object",
          properties: {
            prompts: {
              type: "array",
              items: { type: "string" }
            }
          },
          required: ["prompts"],
          additionalProperties: false
        }
      }
    }
  });

  const content = response.choices[0]?.message?.content;
  if (!content || typeof content !== "string") {
    throw new Error("Falha ao gerar prompts de imagem");
  }

  const parsed = JSON.parse(content);
  return parsed.prompts.slice(0, imageCount);
}

/**
 * Gera um slideshow com múltiplas imagens e efeitos
 */
export async function generateSlideshow(
  slideText: string,
  slideType: string,
  niche: string,
  slideDuration: number = 4, // duração total do slide em segundos
  imageCount: number = 3
): Promise<SlideshowResult> {
  // Gerar prompts variados
  const prompts = await generateImagePrompts(slideText, slideType, niche, imageCount);
  
  // Calcular duração de cada imagem
  const durationPerImage = slideDuration / imageCount;
  
  // Gerar imagens em paralelo
  const imagePromises = prompts.map(async (prompt, index) => {
    const result = await generateImage({
      prompt: `${prompt}, vertical format 9:16, high quality, cinematic lighting, professional photography`,
    });
    
    // Atribuir efeito variado para cada imagem
    const effect = EFFECTS[index % EFFECTS.length];
    
    return {
      url: result.url || "",
      effect,
      duration: durationPerImage
    } as SlideshowImage;
  });
  
  const images = await Promise.all(imagePromises);
  
  return {
    images,
    totalDuration: slideDuration
  };
}

/**
 * Gera slideshow simplificado com menos imagens (mais rápido)
 */
export async function generateQuickSlideshow(
  slideText: string,
  slideType: string,
  niche: string,
  slideDuration: number = 4
): Promise<SlideshowResult> {
  return generateSlideshow(slideText, slideType, niche, slideDuration, 2);
}

/**
 * Gera slideshow completo com mais imagens (mais elaborado)
 */
export async function generateFullSlideshow(
  slideText: string,
  slideType: string,
  niche: string,
  slideDuration: number = 5
): Promise<SlideshowResult> {
  return generateSlideshow(slideText, slideType, niche, slideDuration, 4);
}
