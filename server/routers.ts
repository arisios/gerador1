import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { invokeLLM } from "./_core/llm";
import * as db from "./db";
import { storagePut } from "./storage";

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ============ PROJECT ROUTES ============
  project: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getProjectsByUser(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getProjectById(input.id);
      }),

    create: protectedProcedure
      .input(z.object({ 
        name: z.string().min(1),
        niche: z.string().min(1)
      }))
      .mutation(async ({ ctx, input }) => {
        const id = await db.createProject({
          userId: ctx.user.id,
          name: input.name,
          niche: input.niche,
          status: "discovery",
          totalCarousels: 0,
        });
        return { id };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        status: z.enum(["discovery", "texts", "images", "assembly", "complete"]).optional(),
        totalCarousels: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateProject(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteProject(input.id);
        return { success: true };
      }),
  }),

  // ============ PAIN DISCOVERY ROUTES ============
  pain: router({
    discover: protectedProcedure
      .input(z.object({ 
        projectId: z.number(),
        niche: z.string().min(1)
      }))
      .mutation(async ({ input }) => {
        const prompt = `Você é um especialista em marketing digital e copywriting para redes sociais.

Analise o nicho "${input.niche}" e identifique as 5-10 principais DORES (problemas, frustrações, desafios) que as pessoas nesse nicho enfrentam.

Para cada dor, forneça:
1. Nome curto da dor (máximo 50 caracteres)
2. Descrição detalhada (2-3 frases)
3. Quantidade recomendada de carrosséis (10-25, baseado na relevância)

Responda APENAS em JSON válido no seguinte formato:
{
  "pains": [
    {
      "name": "Nome da Dor",
      "description": "Descrição detalhada da dor...",
      "recommendedCount": 20
    }
  ]
}`;

        const response = await invokeLLM({
          messages: [
            { role: "system", content: "Você é um assistente especializado em marketing digital. Responda sempre em JSON válido." },
            { role: "user", content: prompt }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "pain_discovery",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  pains: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        description: { type: "string" },
                        recommendedCount: { type: "integer" }
                      },
                      required: ["name", "description", "recommendedCount"],
                      additionalProperties: false
                    }
                  }
                },
                required: ["pains"],
                additionalProperties: false
              }
            }
          }
        });

        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error("Failed to get AI response");

        const parsed = JSON.parse(content) as { pains: Array<{ name: string; description: string; recommendedCount: number }> };
        
        // Delete existing pains for this project
        await db.deletePainsByProject(input.projectId);
        
        // Create new pains
        const painsToCreate = parsed.pains.map(pain => ({
          projectId: input.projectId,
          name: pain.name,
          description: pain.description,
          recommendedCount: pain.recommendedCount,
          selectedCount: 0,
          isSelected: 0,
        }));
        
        await db.createPains(painsToCreate);
        
        return { success: true, count: parsed.pains.length };
      }),

    list: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return db.getPainsByProject(input.projectId);
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        isSelected: z.number().optional(),
        selectedCount: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updatePain(id, data);
        return { success: true };
      }),
  }),

  // ============ CAROUSEL GENERATION ROUTES ============
  carousel: router({
    generate: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        pains: z.array(z.object({
          painId: z.number(),
          painName: z.string(),
          count: z.number().min(1).max(50)
        }))
      }))
      .mutation(async ({ input }) => {
        // Delete existing carousels for this project
        await db.deleteCarouselsByProject(input.projectId);
        
        const allCarousels: Array<{
          projectId: number;
          painId: number;
          number: string;
          hookText: string;
          slide1Text: string;
          slide2Text: string;
          msgSubText: string;
          ctaText: string;
          status: "pending" | "approved" | "rejected";
        }> = [];
        
        for (const pain of input.pains) {
          const prompt = `Você é um especialista em criar conteúdo viral para TikTok no estilo de carrosséis educativos.

Crie ${pain.count} carrosséis sobre a dor "${pain.painName}".

Cada carrossel deve ter EXATAMENTE 5 textos em PRIMEIRA PESSOA (como se você tivesse vivido a experiência):
1. GANCHO: Frase impactante que prende atenção (máximo 100 caracteres). Ex: "Eu achei que ia emagrecer 10kg em 1 mês. O que aconteceu foi bem diferente..."
2. SLIDE 1: Desenvolvimento do problema (máximo 150 caracteres)
3. SLIDE 2: A virada/solução descoberta (máximo 150 caracteres)
4. MSG SUB: Mensagem subliminar mencionando uma ferramenta/app que ajudou (máximo 100 caracteres). NÃO mencione nome de app específico.
5. CTA: Pergunta que gera engajamento (máximo 100 caracteres). Ex: "Você também passou por isso?"

Use ganchos variados e criativos. Evite repetições.

Responda APENAS em JSON válido:
{
  "carousels": [
    {
      "hook": "texto do gancho",
      "slide1": "texto do slide 1",
      "slide2": "texto do slide 2",
      "msgSub": "texto da mensagem subliminar",
      "cta": "texto do CTA"
    }
  ]
}`;

          const response = await invokeLLM({
            messages: [
              { role: "system", content: "Você é um copywriter especializado em conteúdo viral para TikTok. Responda sempre em JSON válido." },
              { role: "user", content: prompt }
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "carousel_generation",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    carousels: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          hook: { type: "string" },
                          slide1: { type: "string" },
                          slide2: { type: "string" },
                          msgSub: { type: "string" },
                          cta: { type: "string" }
                        },
                        required: ["hook", "slide1", "slide2", "msgSub", "cta"],
                        additionalProperties: false
                      }
                    }
                  },
                  required: ["carousels"],
                  additionalProperties: false
                }
              }
            }
          });

const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') continue;

          const parsed = JSON.parse(content) as { carousels: Array<{ hook: string; slide1: string; slide2: string; msgSub: string; cta: string }> };
          
          parsed.carousels.forEach((carousel, index) => {
            allCarousels.push({
              projectId: input.projectId,
              painId: pain.painId,
              number: `${pain.painId}.${index + 1}`,
              hookText: carousel.hook,
              slide1Text: carousel.slide1,
              slide2Text: carousel.slide2,
              msgSubText: carousel.msgSub,
              ctaText: carousel.cta,
              status: "pending",
            });
          });
        }
        
        await db.createCarousels(allCarousels);
        await db.updateProject(input.projectId, { 
          status: "texts",
          totalCarousels: allCarousels.length 
        });
        
        return { success: true, count: allCarousels.length };
      }),

    list: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return db.getCarouselsByProject(input.projectId);
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getCarouselById(input.id);
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        hookText: z.string().optional(),
        slide1Text: z.string().optional(),
        slide2Text: z.string().optional(),
        msgSubText: z.string().optional(),
        ctaText: z.string().optional(),
        status: z.enum(["pending", "approved", "rejected"]).optional(),
        hookImageUrl: z.string().optional(),
        slide1ImageUrl: z.string().optional(),
        slide2ImageUrl: z.string().optional(),
        msgSubImageUrl: z.string().optional(),
        ctaImageUrl: z.string().optional(),
        textStyle: z.any().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateCarousel(id, data);
        return { success: true };
      }),

    updateBatch: protectedProcedure
      .input(z.object({
        ids: z.array(z.number()),
        status: z.enum(["pending", "approved", "rejected"]),
      }))
      .mutation(async ({ input }) => {
        await db.updateCarouselsBatch(input.ids, { status: input.status });
        return { success: true };
      }),

    regenerate: protectedProcedure
      .input(z.object({
        id: z.number(),
        painName: z.string(),
      }))
      .mutation(async ({ input }) => {
        const prompt = `Você é um especialista em criar conteúdo viral para TikTok.

Crie 1 carrossel sobre a dor "${input.painName}".

O carrossel deve ter EXATAMENTE 5 textos em PRIMEIRA PESSOA:
1. GANCHO: Frase impactante (máximo 100 caracteres)
2. SLIDE 1: Desenvolvimento do problema (máximo 150 caracteres)
3. SLIDE 2: A virada/solução (máximo 150 caracteres)
4. MSG SUB: Mensagem subliminar sobre ferramenta que ajudou (máximo 100 caracteres)
5. CTA: Pergunta que gera engajamento (máximo 100 caracteres)

Responda APENAS em JSON válido:
{
  "hook": "texto",
  "slide1": "texto",
  "slide2": "texto",
  "msgSub": "texto",
  "cta": "texto"
}`;

        const response = await invokeLLM({
          messages: [
            { role: "system", content: "Você é um copywriter especializado em conteúdo viral. Responda em JSON." },
            { role: "user", content: prompt }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "single_carousel",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  hook: { type: "string" },
                  slide1: { type: "string" },
                  slide2: { type: "string" },
                  msgSub: { type: "string" },
                  cta: { type: "string" }
                },
                required: ["hook", "slide1", "slide2", "msgSub", "cta"],
                additionalProperties: false
              }
            }
          }
        });

        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error("Failed to regenerate");

        const parsed = JSON.parse(content) as { hook: string; slide1: string; slide2: string; msgSub: string; cta: string };
        
        await db.updateCarousel(input.id, {
          hookText: parsed.hook,
          slide1Text: parsed.slide1,
          slide2Text: parsed.slide2,
          msgSubText: parsed.msgSub,
          ctaText: parsed.cta,
          status: "pending",
        });
        
        return { success: true, carousel: parsed };
      }),
  }),

  // ============ IMAGE ROUTES ============
  image: router({
    list: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return db.getImagesByProject(input.projectId);
      }),

    listByType: protectedProcedure
      .input(z.object({ 
        projectId: z.number(),
        type: z.enum(["hook", "slide1", "slide2", "msgSub", "cta"])
      }))
      .query(async ({ input }) => {
        return db.getImagesByType(input.projectId, input.type);
      }),

    create: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        type: z.enum(["hook", "slide1", "slide2", "msgSub", "cta"]),
        filename: z.string(),
        url: z.string(),
        fileKey: z.string(),
        mimeType: z.string(),
        width: z.number().optional(),
        height: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createImage(input);
        return { id };
      }),

    upload: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        type: z.enum(["hook", "slide1", "slide2", "msgSub", "cta"]),
        filename: z.string(),
        base64Data: z.string(),
        mimeType: z.string(),
      }))
      .mutation(async ({ input }) => {
        // Extract base64 data (remove data:image/png;base64, prefix)
        const base64Content = input.base64Data.includes(",") 
          ? input.base64Data.split(",")[1] 
          : input.base64Data;
        
        // Convert base64 to buffer
        const buffer = Buffer.from(base64Content, "base64");
        
        // Generate unique file key
        const timestamp = Date.now();
        const randomSuffix = Math.random().toString(36).substring(2, 8);
        const fileKey = `carrossel/${input.projectId}/${input.type}/${timestamp}-${randomSuffix}-${input.filename}`;
        
        // Upload to S3
        const { url } = await storagePut(fileKey, buffer, input.mimeType);
        
        // Save to database
        const id = await db.createImage({
          projectId: input.projectId,
          type: input.type,
          filename: input.filename,
          url,
          fileKey,
          mimeType: input.mimeType,
        });
        
        return { id, url };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteImage(input.id);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
