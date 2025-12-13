import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { invokeLLM } from "./_core/llm";
import * as db from "./db";
import { storagePut } from "./storage";
import { generateImage } from "./_core/imageGeneration";
import { generateImageWithGemini, generateBatchWithGemini } from "./_core/geminiImageGeneration";
import { CAROUSEL_TEMPLATES } from "../shared/carouselTemplates";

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

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getProjectById(input.id);
      }),

    create: protectedProcedure
      .input(z.object({ 
        name: z.string().min(1),
        niche: z.string().min(1),
        nicheDescription: z.string().optional(),
        solution: z.string().optional(),
        solutionDescription: z.string().optional(),
        templateType: z.string().optional(),
        fastTemplate: z.enum(["standard", "before_after"]).optional(), // Template do modo rápido
        generationMode: z.enum(["fast", "assertive"]).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const id = await db.createProject({
          userId: ctx.user.id,
          name: input.name,
          niche: input.niche,
          nicheDescription: input.nicheDescription || null,
          solution: input.solution || null,
          solutionDescription: input.solutionDescription || null,
          templateType: input.fastTemplate || input.templateType || "educational",
          generationMode: input.generationMode || "fast",
          status: "quiz",
          totalCarousels: 0,
          totalReels: 0,
        });
        return { id };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        solution: z.string().optional(),
        solutionDescription: z.string().optional(),
        status: z.enum(["quiz", "discovery", "selection", "generation", "texts", "images", "assembly", "complete"]).optional(),
        totalCarousels: z.number().optional(),
        totalReels: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateProject(id, data);
        return { success: true };
      }),

    updateMode: protectedProcedure
      .input(z.object({ 
        id: z.number(),
        mode: z.enum(["fast", "assertive"])
      }))
      .mutation(async ({ input }) => {
        // Ambos os modos começam pela descoberta de dores
        // A diferença é que o Modo Rápido usa 5 slides fixos, Assertivo usa templates variados
        await db.updateProject(input.id, { 
          generationMode: input.mode,
          status: "discovery" 
        });
        return { success: true };
      }),

    // Atualizar template do projeto (para modo rápido)
    updateTemplate: protectedProcedure
      .input(z.object({ 
        id: z.number(),
        templateType: z.enum(["standard", "before_after"]),
        batchId: z.string().optional()
      }))
      .mutation(async ({ input }) => {
        // Atualizar template do projeto e status para discovery
        // Se tiver batchId, também atualizar o currentBatchId
        const updateData: any = { 
          templateType: input.templateType,
          status: "discovery" 
        };
        
        if (input.batchId) {
          updateData.currentBatchId = input.batchId;
        }
        
        await db.updateProject(input.id, updateData);
        return { success: true, templateType: input.templateType, batchId: input.batchId };
      }),

    // Iniciar novo lote de conteúdo em projeto existente
    startNewBatch: protectedProcedure
      .input(z.object({ 
        id: z.number(),
        mode: z.enum(["fast", "assertive"]),
        batchName: z.string().optional()
      }))
      .mutation(async ({ input }) => {
        // Gerar ID único para o lote baseado em timestamp
        const now = new Date();
        const batchId = now.toISOString().replace(/[-:T.Z]/g, '').slice(0, 14); // YYYYMMDDHHMMSS
        
        // Atualizar projeto para o modo selecionado E salvar o batchId atual
        // NÃO alterar o status do projeto - manter o status atual
        await db.updateProject(input.id, { 
          generationMode: input.mode,
          currentBatchId: batchId // Salvar o batchId atual no projeto
        });
        
        return { batchId, batchName: input.batchName || `Lote ${now.toLocaleDateString('pt-BR')}` };
      }),

    // Listar lotes de um projeto
    listBatches: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getProjectBatches(input.id);
      }),

    // Selecionar um lote existente
    selectBatch: protectedProcedure
      .input(z.object({ 
        id: z.number(),
        batchId: z.string()
      }))
      .mutation(async ({ input }) => {
        // Atualizar o currentBatchId do projeto
        await db.updateProject(input.id, { 
          currentBatchId: input.batchId,
          status: "assembly" // Ir direto para montagem quando seleciona lote existente
        });
        return { success: true };
      }),

    // Excluir um lote inteiro (carrosséis e imagens)
    deleteBatch: protectedProcedure
      .input(z.object({ 
        id: z.number(),
        batchId: z.string()
      }))
      .mutation(async ({ input }) => {
        // Excluir todos os carrosséis do lote
        await db.deleteCarouselsByBatch(input.id, input.batchId);
        // Excluir todas as imagens do lote
        await db.deleteImagesByBatch(input.id, input.batchId);
        
        // Se o lote excluído era o atual, limpar o currentBatchId
        const project = await db.getProjectById(input.id);
        if (project?.currentBatchId === input.batchId) {
          await db.updateProject(input.id, { currentBatchId: null });
        }
        
        return { success: true };
      }),

    // Renomear um lote
    renameBatch: protectedProcedure
      .input(z.object({ 
        id: z.number(),
        batchId: z.string(),
        batchName: z.string().min(1)
      }))
      .mutation(async ({ input }) => {
        await db.renameBatch(input.id, input.batchId, input.batchName);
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
        niche: z.string().min(1),
        nicheDescription: z.string().optional(),
        solution: z.string().optional(),
        solutionDescription: z.string().optional(),
        idealClient: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const contextParts = [];
        if (input.nicheDescription) contextParts.push(`Detalhes do público: ${input.nicheDescription}`);
        if (input.solution) contextParts.push(`Solução/Produto: ${input.solution}`);
        if (input.idealClient) contextParts.push(`\n\nCLIENTE IDEAL (foco principal):\n${input.idealClient}\n\nIMPORTANTE: Foque nas dores ESPECÍFICAS deste cliente ideal. As dores devem ser aquelas que o produto/solução resolve perfeitamente.`);
        if (input.solutionDescription) contextParts.push(`Características da solução: ${input.solutionDescription}`);
        const additionalContext = contextParts.length > 0 ? `\n\nCONTEXTO ADICIONAL:\n${contextParts.join("\n")}` : "";
        
        const prompt = `Você é um especialista em marketing digital, psicologia do consumidor e copywriting para redes sociais.

Analise PROFUNDAMENTE o nicho "${input.niche}" e identifique as DORES (problemas, frustrações, desafios) que as pessoas nesse nicho enfrentam.${additionalContext}

DIVIDA AS DORES EM 3 CATEGORIAS:

1. DORES COMUNS (3-5 dores): As dores mais óbvias e frequentemente discutidas. Todo mundo fala sobre elas.
   - Intensidade: 7-10 (muito sentidas)
   - Exemplo: "Não consigo emagrecer" para nicho de emagrecimento

2. DORES SECUNDÁRIAS (3-5 dores): Dores relacionadas, mas menos óbvias. Consequencias das dores principais.
   - Intensidade: 5-8 (moderadamente sentidas)
   - Exemplo: "Roupa não serve mais" para nicho de emagrecimento

3. DORES INEXPLORADAS (2-4 dores): Dores profundas que existem mas são pouco discutidas. Oportunidade de diferenciação.
   - Intensidade: 4-7 (latentes, mas reais)
   - Exemplo: "Medo de fotos em grupo" para nicho de emagrecimento

Para cada dor, forneça:
1. Nome curto da dor (máximo 50 caracteres)
2. Descrição detalhada (2-3 frases explicando a dor)
3. Categoria: "common", "secondary" ou "unexplored"
4. Intensidade: 1-10 (quão forte é essa dor)
5. Quantidade recomendada de conteúdos (5-20, baseado na relevância)

Responda APENAS em JSON válido no seguinte formato:
{
  "pains": [
    {
      "name": "Nome da Dor",
      "description": "Descrição detalhada da dor...",
      "category": "common",
      "intensity": 8,
      "recommendedCount": 15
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
                        category: { type: "string", enum: ["common", "secondary", "unexplored"] },
                        intensity: { type: "integer" },
                        recommendedCount: { type: "integer" }
                      },
                      required: ["name", "description", "category", "intensity", "recommendedCount"],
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

        console.log("[DISCOVER] Resposta da IA:", JSON.stringify(response, null, 2));
        
        if (!response) {
          console.error("[DISCOVER] Resposta nula da IA");
          throw new Error("Erro ao descobrir dores: resposta nula da IA. Tente novamente.");
        }
        
        if (!response.choices) {
          console.error("[DISCOVER] Resposta sem choices:", response);
          throw new Error("Erro ao descobrir dores: resposta sem choices. Tente novamente.");
        }
        
        if (response.choices.length === 0) {
          console.error("[DISCOVER] Choices vazio");
          throw new Error("Erro ao descobrir dores: choices vazio. Tente novamente.");
        }
        
        const content = response.choices[0]?.message?.content;
        console.log("[DISCOVER] Conteúdo:", content);
        
        if (!content || typeof content !== 'string') {
          console.error("[DISCOVER] Conteúdo inválido:", content);
          throw new Error("Erro ao descobrir dores: conteúdo inválido. Tente novamente.");
        }

        const parsed = JSON.parse(content) as { pains: Array<{ name: string; description: string; category: "common" | "secondary" | "unexplored"; intensity: number; recommendedCount: number }> };
        
        // Delete existing pains for this project
        await db.deletePainsByProject(input.projectId);
        
        // Create new pains with category and intensity
        const painsToCreate = parsed.pains.map(pain => ({
          projectId: input.projectId,
          name: pain.name,
          description: pain.description,
          category: pain.category,
          intensity: pain.intensity,
          recommendedCount: pain.recommendedCount,
          selectedCount: 0,
          selectedCarousels: 0,
          selectedReels: 0,
          isSelected: 0,
        }));
        
        await db.createPains(painsToCreate);
        
        // Update project status to discovery
        await db.updateProject(input.projectId, { status: "discovery" });
        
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

    updateSelection: protectedProcedure
      .input(z.object({
        painId: z.number(),
        selectedCarousels: z.number(),
        selectedReels: z.number(),
        isSelected: z.number(),
      }))
      .mutation(async ({ input }) => {
        await db.updatePain(input.painId, {
          selectedCarousels: input.selectedCarousels,
          selectedReels: input.selectedReels,
          isSelected: input.isSelected,
        });
        return { success: true };
      }),
  }),

  // ============ CAROUSEL GENERATION ROUTES ============
  carousel: router({
    // Analyze solution with AI to generate insights
    analyzeSolution: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        niche: z.string(),
        solutionType: z.string(),
        solutionName: z.string(),
        solutionDescription: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const prompt = `Você é um especialista em marketing digital e copywriting.

Analise a seguinte solução/produto e gere insights para criar conteúdo persuasivo:

NICHO: ${input.niche}
TIPO DE SOLUÇÃO: ${input.solutionType}
NOME: ${input.solutionName}
${input.solutionDescription ? `DESCRIÇÃO: ${input.solutionDescription}` : ""}

Gere insights sobre:
1. BENEFÍCIOS: Liste 4-5 principais benefícios que essa solução oferece
2. PÚBLICO-ALVO: Descreva o perfil ideal de quem precisa dessa solução
3. TOM DE VOZ: Qual tom de comunicação funciona melhor (empático, motivacional, educativo, etc)
4. PALAVRAS-CHAVE: Liste 8-10 palavras/termos relevantes para usar nos textos

Responda APENAS em JSON válido:
{
  "benefits": ["benefício 1", "benefício 2", ...],
  "targetAudience": "descrição do público-alvo",
  "toneOfVoice": "descrição do tom de voz recomendado",
  "keywords": ["palavra1", "palavra2", ...]
}`;

        const response = await invokeLLM({
          messages: [
            { role: "system", content: "Você é um especialista em marketing. Responda sempre em JSON válido." },
            { role: "user", content: prompt }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "solution_insights",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  benefits: { type: "array", items: { type: "string" } },
                  targetAudience: { type: "string" },
                  toneOfVoice: { type: "string" },
                  keywords: { type: "array", items: { type: "string" } }
                },
                required: ["benefits", "targetAudience", "toneOfVoice", "keywords"],
                additionalProperties: false
              }
            }
          }
        });

        if (!response || !response.choices || response.choices.length === 0) {
          throw new Error("Erro ao analisar solução: resposta da IA vazia. Tente novamente.");
        }
        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') {
          throw new Error("Erro ao analisar solução: conteúdo inválido. Tente novamente.");
        }

        const insights = JSON.parse(content) as {
          benefits: string[];
          targetAudience: string;
          toneOfVoice: string;
          keywords: string[];
        };

        // Save insights to database
        await db.saveSolutionInsights({
          projectId: input.projectId,
          solutionType: input.solutionType,
          solutionName: input.solutionName,
          solutionDescription: input.solutionDescription || null,
          benefits: JSON.stringify(insights.benefits),
          targetAudience: insights.targetAudience,
          toneOfVoice: insights.toneOfVoice,
          keywords: JSON.stringify(insights.keywords),
        });

        // Update project with solution info
        await db.updateProject(input.projectId, {
          solution: input.solutionName,
          solutionDescription: input.solutionDescription || null,
        });

        return insights;
      }),

    // List approved texts for reuse
    listApprovedTexts: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return db.getApprovedTextsByProject(input.projectId);
      }),

    generate: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        batchId: z.string().optional(),
        pains: z.array(z.object({
          painId: z.number(),
          painName: z.string(),
          count: z.number().min(1).max(50)
        })),
        solutionType: z.string().optional(),
        solutionName: z.string().optional(),
        solutionDescription: z.string().optional(),
        insights: z.object({
          benefits: z.array(z.string()),
          targetAudience: z.string(),
          toneOfVoice: z.string(),
          keywords: z.array(z.string()),
        }).optional(),
      }))
      .mutation(async ({ input }) => {
        // Get project info for context
        const project = await db.getProjectById(input.projectId);
        if (!project) throw new Error("Projeto não encontrado");
        const niche = project.niche;
        const solution = project.solution || "";
        const solutionDescription = project.solutionDescription || "";
        const templateType = (project as any).templateType || "educational";
        
        // Generate batchId if not provided
        const batchId = input.batchId || new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
        
        // Import carousel templates
        const { getCarouselTemplate, CAROUSEL_TEMPLATES, isFastModeTemplate } = await import("../shared/carouselTemplates");
        const template = getCarouselTemplate(templateType) || CAROUSEL_TEMPLATES[0];
        const isBeforeAfterTemplate = templateType === "before_after";
        
        // Get all pains for full context
        const allPains = await db.getPainsByProject(input.projectId);
        const selectedPains = allPains.filter(p => p.isSelected === 1);
        const painsContext = selectedPains.map(p => `- ${p.name}: ${p.description || ""}`).join("\n");
        
        // Delete existing carousels for this batch only (not all project carousels)
        if (batchId) {
          await db.deleteCarouselsByBatch(input.projectId, batchId);
        } else {
          // Fallback: se não tem batchId, não deleta nada para preservar lotes existentes
          // await db.deleteCarouselsByProject(input.projectId);
        }
        
        const allCarousels: Array<{
          projectId: number;
          painId: number;
          number: string;
          title: string;
          description: string;
          hookText: string;
          slide1Text: string;
          slide2Text: string;
          msgSubText: string;
          ctaText: string;
          status: "pending" | "approved" | "rejected";
          templateType?: string;
          slideCount?: number;
          batchId?: string;
        }> = [];
        
        for (const pain of input.pains) {
          // Find the full pain info
          const painInfo = selectedPains.find(p => p.id === pain.painId);
          const painDescription = painInfo?.description || "";
          
          const solutionContext = solution ? `\nSOLUÇÃO/PRODUTO: ${solution}${solutionDescription ? `\nDESCRIÇÃO DO PRODUTO: ${solutionDescription}` : ""}` : "";
          
          // Prompt diferente para template before_after (3 slides)
          const prompt = isBeforeAfterTemplate ? `Você é um especialista em criar conteúdo viral para TikTok no estilo de carrosséis de TRANSFORMAÇÃO.

=== TIPO DE CARROSSEL ===
TIPO: Antes e Depois (before_after)
DESCRIÇÃO: 3 slides de transformação com alto impacto visual
ESTRUTURA (3 slides):
- Gancho (Antes): Situação inicial, a dor vivida
- Transformação: O processo de mudança, o que fez a diferença
- Resultado (Depois): O resultado final, a nova realidade

=== CONTEXTO DO PROJETO ===
NICHO: ${niche}${solutionContext}

TODAS AS DORES DO PÚBLICO-ALVO:
${painsContext}

=== TAREFA ===
Crie ${pain.count} carrosséis de TRANSFORMAÇÃO (Antes e Depois) focados na dor: "${pain.painName}"
Descrição da dor: ${painDescription}

Cada carrossel deve ter EXATAMENTE 3 textos:

1. TÍTULO VIRAL: Um título chamativo sobre a transformação (máximo 60 caracteres)
   - Use gatilhos como "Antes eu...", "Minha transformação...", "De X para Y"

2. DESCRIÇÃO/LEGENDA: Legenda para TikTok (máximo 200 caracteres)
   - Emojis relevantes ao nicho ${niche}
   - Hashtags do nicho
   - CTA sutil para salvar/compartilhar

3. GANCHO (ANTES): Situação INICIAL, a dor vivida (máximo 100 caracteres)
   - Descreva como era ANTES da transformação
   - Use emoção: frustração, dor, problema

4. TRANSFORMAÇÃO: O que mudou, o processo (máximo 150 caracteres)
${solution ? `   - Mencione que descobriu/usou "${solution}" como solução
   - Destaque o momento da virada` : "   - O que fez a diferença\n   - O processo de mudança"}

5. RESULTADO (DEPOIS): O resultado alcançado (máximo 150 caracteres)
   - Descreva a nova realidade
   - Mostre os benefícios conquistados
${solution ? `   - Relacione com o uso de "${solution}"` : ""}

REGRAS:
- Todos os textos em PRIMEIRA PESSOA
- Cada carrossel deve ser ÚNICO e DIFERENTE
- Use vocabulário do nicho ${niche}
- Foco em TRANSFORMAÇÃO e RESULTADO
${solution ? `- O produto "${solution}" deve ser apresentado como A SOLUÇÃO` : ""}

Responda APENAS em JSON válido:
{
  "carousels": [
    {
      "title": "título viral do carrossel",
      "description": "descrição/legenda com emojis e hashtags",
      "hook": "texto do gancho (ANTES)",
      "transformation": "texto da transformação",
      "result": "texto do resultado (DEPOIS)"
    }
  ]
}` : `Você é um especialista em criar conteúdo viral para TikTok no estilo de carrosséis.

=== TIPO DE CARROSSEL ===
TIPO: ${template.name} (${template.id})
DESCRIÇÃO: ${template.description}
ESTRUTURA (${template.slideCount} slides):
${template.slides.map((s, i) => `- ${s.label}: ${s.description}`).join('\n')}

INSTRUÇÕES DO TEMPLATE:
${template.promptInstructions}

=== CONTEXTO DO PROJETO ===
NICHO: ${niche}${solutionContext}

TODAS AS DORES DO PÚBLICO-ALVO:
${painsContext}

=== TAREFA ===
Crie ${pain.count} carrosséis do tipo "${template.name}" focados especificamente na dor: "${pain.painName}"
Descrição da dor: ${painDescription}

IMPORTANTE:
- SIGA A ESTRUTURA DO TEMPLATE "${template.name}" - cada slide deve seguir o formato indicado.
- Todos os textos devem estar 100% ALINHADOS com o nicho "${niche}" e a dor específica "${pain.painName}".
${solution ? `- A SOLUÇÃO apresentada deve ser o produto "${solution}" - apresente-o como a resposta para a dor.
- Use as funcionalidades do produto para mostrar como ele resolve o problema.` : ""}

Cada carrossel deve ter:

1. TÍTULO VIRAL: Um título chamativo relacionado à dor (máximo 60 caracteres)
   - Deve mencionar direta ou indiretamente a dor/problema
   - Use gatilhos como "O erro que...", "Por que...", "Como eu..."

2. DESCRIÇÃO/LEGENDA: Legenda para TikTok (máximo 200 caracteres)
   - Emojis relevantes ao nicho ${niche}
   - Hashtags do nicho
   - CTA sutil para salvar/compartilhar

3. GANCHO: Frase de IMPACTO que mostra a DOR vivida (máximo 100 caracteres)
   - Deve causar identificação imediata com quem sofre essa dor
   - Use emoção: frustração, desespero, confusão

4. SLIDE 1: O PROBLEMA/ERRO que a pessoa comete (máximo 150 caracteres)
   - Descreva o comportamento errado ou situação negativa
   - Relacionado diretamente à dor "${pain.painName}"

5. SLIDE 2: A SOLUÇÃO/VIRADA descoberta (máximo 150 caracteres)
${solution ? `   - Mencione que descobriu/usou "${solution}" como solução
   - Destaque como o produto resolveu a dor` : "   - O que mudou, o que funcionou\n   - Deve ser a solução para a dor apresentada"}

6. MSG SUB: Mensagem subliminar sobre o produto (máximo 100 caracteres)
${solution ? `   - Mencione sutilmente o "${solution}" e como ele ajudou
   - Destaque uma funcionalidade específica que resolveu a dor` : "   - Mencione que usou um app/método/ferramenta que ajudou"}

7. CTA: Pergunta de engajamento (máximo 100 caracteres)
   - Pergunte se a pessoa também sofre com essa dor
   - Gere comentários e identificação
${solution ? `   - Pode mencionar que vai deixar o link do "${solution}" na bio` : ""}

REGRAS:
- Todos os textos em PRIMEIRA PESSOA
- Cada carrossel deve ser ÚNICO e DIFERENTE
- Use vocabulário do nicho ${niche}
- Evite repetições de estrutura e palavras
${solution ? `- O produto "${solution}" deve ser apresentado como A SOLUÇÃO para as dores` : ""}

Responda APENAS em JSON válido:
{
  "carousels": [
    {
      "title": "título viral do carrossel",
      "description": "descrição/legenda com emojis e hashtags",
      "hook": "texto do gancho",
      "slide1": "texto do slide 1",
      "slide2": "texto do slide 2",
      "msgSub": "texto da mensagem subliminar",
      "cta": "texto do CTA"
    }
  ]
}`;

          // Schema diferente para before_after (3 slides) vs standard (5 slides)
          const jsonSchema = isBeforeAfterTemplate ? {
            name: "carousel_generation_before_after",
            strict: true,
            schema: {
              type: "object",
              properties: {
                carousels: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      description: { type: "string" },
                      hook: { type: "string" },
                      transformation: { type: "string" },
                      result: { type: "string" }
                    },
                    required: ["title", "description", "hook", "transformation", "result"],
                    additionalProperties: false
                  }
                }
              },
              required: ["carousels"],
              additionalProperties: false
            }
          } : {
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
                      title: { type: "string" },
                      description: { type: "string" },
                      hook: { type: "string" },
                      slide1: { type: "string" },
                      slide2: { type: "string" },
                      msgSub: { type: "string" },
                      cta: { type: "string" }
                    },
                    required: ["title", "description", "hook", "slide1", "slide2", "msgSub", "cta"],
                    additionalProperties: false
                  }
                }
              },
              required: ["carousels"],
              additionalProperties: false
            }
          };

          const response = await invokeLLM({
            messages: [
              { role: "system", content: "Você é um copywriter especializado em conteúdo viral para TikTok. Responda sempre em JSON válido." },
              { role: "user", content: prompt }
            ],
            response_format: {
              type: "json_schema",
              json_schema: jsonSchema
            }
          });

const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') continue;

          // Parsing diferente para before_after vs standard
          if (isBeforeAfterTemplate) {
            const parsed = JSON.parse(content) as { carousels: Array<{ title: string; description: string; hook: string; transformation: string; result: string }> };
            
            parsed.carousels.forEach((carousel, index) => {
              allCarousels.push({
                projectId: input.projectId,
                painId: pain.painId,
                number: `${pain.painId}.${index + 1}`,
                title: carousel.title,
                description: carousel.description,
                hookText: carousel.hook,
                slide1Text: carousel.transformation, // Transformação vai no slide1
                slide2Text: carousel.result, // Resultado vai no slide2
                msgSubText: "", // Não usado no before_after
                ctaText: "", // Não usado no before_after
                status: "pending",
                templateType: "before_after",
                slideCount: 3, // Template before_after tem 3 slides
                batchId,
              });
            });
          } else {
            const parsed = JSON.parse(content) as { carousels: Array<{ title: string; description: string; hook: string; slide1: string; slide2: string; msgSub: string; cta: string }> };
            
            parsed.carousels.forEach((carousel, index) => {
              allCarousels.push({
                projectId: input.projectId,
                painId: pain.painId,
                number: `${pain.painId}.${index + 1}`,
                title: carousel.title,
                description: carousel.description,
                hookText: carousel.hook,
                slide1Text: carousel.slide1,
                slide2Text: carousel.slide2,
                msgSubText: carousel.msgSub,
                ctaText: carousel.cta,
                status: "pending",
                templateType: "standard",
                batchId,
              });
            });
          }
        }
        
        await db.createCarousels(allCarousels);
        await db.updateProject(input.projectId, { 
          status: "texts",
          totalCarousels: allCarousels.length 
        });
        
        return { success: true, count: allCarousels.length };
      }),

    list: protectedProcedure
      .input(z.object({ projectId: z.number(), batchId: z.string().optional() }))
      .query(async ({ input }) => {
        return db.getCarouselsByProject(input.projectId, input.batchId);
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getCarouselById(input.id);
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        description: z.string().optional(),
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
        projectId: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        // Get project context if available
        let niche = "";
        let painDescription = "";
        if (input.projectId) {
          const project = await db.getProjectById(input.projectId);
          if (project) niche = project.niche;
          const pains = await db.getPainsByProject(input.projectId);
          const pain = pains.find(p => p.name === input.painName);
          if (pain) painDescription = pain.description || "";
        }
        
        const prompt = `Você é um especialista em criar conteúdo viral para TikTok.

${niche ? `NICHO: ${niche}` : ""}
DOR: "${input.painName}"
${painDescription ? `Descrição: ${painDescription}` : ""}

Crie 1 carrossel sobre essa dor. Todos os textos devem estar 100% alinhados com o nicho e a dor.

O carrossel deve ter EXATAMENTE 5 textos em PRIMEIRA PESSOA:
1. GANCHO: Frase de IMPACTO mostrando a dor vivida (máximo 100 caracteres)
2. SLIDE 1: O PROBLEMA/ERRO que a pessoa comete (máximo 150 caracteres)
3. SLIDE 2: A SOLUÇÃO/VIRADA descoberta (máximo 150 caracteres)
4. MSG SUB: Mensagem subliminar sobre ferramenta que ajudou (máximo 100 caracteres)
5. CTA: Pergunta de engajamento sobre a dor (máximo 100 caracteres)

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

    regenerateTitle: protectedProcedure
      .input(z.object({
        id: z.number(),
        hookText: z.string(),
      }))
      .mutation(async ({ input }) => {
        const prompt = `Você é um especialista em criar títulos virais para TikTok.

Baseado neste gancho de carrossel: "${input.hookText}"

Crie 1 título viral, curto e chamativo (máximo 60 caracteres).
O título deve ser impactante e gerar curiosidade.

Exemplos:
- "O erro que me fez engordar 5kg"
- "Descobri isso depois de 3 anos"
- "Ninguém me contou isso antes"

Responda APENAS em JSON válido:
{ "title": "seu título aqui" }`;

        const response = await invokeLLM({
          messages: [
            { role: "system", content: "Você é um copywriter especializado em títulos virais. Responda em JSON." },
            { role: "user", content: prompt }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "title_generation",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  title: { type: "string" }
                },
                required: ["title"],
                additionalProperties: false
              }
            }
          }
        });

        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error("Failed to regenerate title");

        const parsed = JSON.parse(content) as { title: string };
        
        await db.updateCarousel(input.id, { title: parsed.title });
        
        return { success: true, title: parsed.title };
      }),

    regenerateDescription: protectedProcedure
      .input(z.object({
        id: z.number(),
        hookText: z.string(),
      }))
      .mutation(async ({ input }) => {
        const prompt = `Você é um especialista em criar legendas virais para TikTok.

Baseado neste gancho de carrossel: "${input.hookText}"

Crie 1 descrição/legenda persuasiva para TikTok (máximo 200 caracteres).
Deve ter emojis, hashtags relevantes e um CTA sutil.

Exemplos:
- "😱 Eu cometi esse erro por ANOS... Salva esse vídeo! #emagrecimento #dieta #fitness"
- "💡 Descobri isso e mudou tudo! Comenta 'EU' se quer saber mais #dicas #saude"
- "⚠️ Cuidado com isso! Compartilha com quem precisa ver #alerta #fitness"

Responda APENAS em JSON válido:
{ "description": "sua descrição aqui" }`;

        const response = await invokeLLM({
          messages: [
            { role: "system", content: "Você é um copywriter especializado em legendas virais. Responda em JSON." },
            { role: "user", content: prompt }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "description_generation",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  description: { type: "string" }
                },
                required: ["description"],
                additionalProperties: false
              }
            }
          }
        });

        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error("Failed to regenerate description");

        const parsed = JSON.parse(content) as { description: string };
        
        await db.updateCarousel(input.id, { description: parsed.description });
        
        return { success: true, description: parsed.description };
      }),
  }),

  // ============ IMAGE ROUTES ============
  image: router({
    list: protectedProcedure
      .input(z.object({ 
        projectId: z.number(),
        batchId: z.string().optional()
      }))
      .query(async ({ input }) => {
        return db.getImagesByProject(input.projectId, input.batchId);
      }),

    listByType: protectedProcedure
      .input(z.object({ 
        projectId: z.number(),
        type: z.enum(["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]),
        batchId: z.string().optional()
      }))
      .query(async ({ input }) => {
        return db.getImagesByType(input.projectId, input.type, input.batchId);
      }),

    create: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        batchId: z.string().optional(),
        type: z.enum(["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]),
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
        batchId: z.string().optional(),
        type: z.enum(["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]),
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
          batchId: input.batchId,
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

  // ============ AI IMAGE GENERATION ROUTES ============
  aiImage: router({
    // Calculate how many images are needed for a project
    calculateNeeded: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        type: z.enum(["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]),
      }))
      .query(async ({ input }) => {
        // Get total carousels for this project
        const carousels = await db.getCarouselsByProject(input.projectId);
        const totalCarousels = carousels.length;
        
        // Get existing images for this type
        const existingImages = await db.getImagesByProject(input.projectId);
        const imagesOfType = existingImages.filter(img => img.type === input.type).length;
        
        // Each image can be used up to 3 times
        const maxUsagePerImage = 3;
        const imagesNeeded = Math.ceil(totalCarousels / maxUsagePerImage);
        const imagesToGenerate = Math.max(0, imagesNeeded - imagesOfType);
        
        return {
          totalCarousels,
          existingImages: imagesOfType,
          imagesNeeded,
          imagesToGenerate,
          maxUsagePerImage,
        };
      }),

    // Generate multiple images in batch
    generateBatch: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        type: z.enum(["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]),
        count: z.number().min(1).max(10),
        referenceImageId: z.number().optional(),
        customPrompt: z.string().optional(), // Allow user to provide custom prompt
      }))
      .mutation(async ({ ctx, input }) => {
        // Get project info for context
        const project = await db.getProjectById(input.projectId);
        if (!project) throw new Error("Projeto não encontrado");
        const niche = project.niche;
        
        // Get pains for additional context
        const pains = await db.getPainsByProject(input.projectId);
        const selectedPains = pains.filter(p => p.isSelected === 1);
        const painNames = selectedPains.map(p => p.name).slice(0, 3).join(", ");
        
        // Generate dynamic prompts based on niche
        const generateNichePrompts = (type: string): string[] => {
          // Generic templates that work for any niche
          const templates: Record<string, string[]> = {
            hook: [
              `Uma pessoa brasileira com expressão de frustração relacionada a ${niche}, iluminação natural, estilo fotográfico realista, fundo neutro`,
              `Close-up de uma pessoa com expressão de choque ou preocupação, contexto de ${niche}, iluminação dramática`,
              `Uma pessoa brasileira cansada e desanimada, expressão de desespero relacionado a ${niche}, iluminação suave`,
              `Uma pessoa frustrada enfrentando um problema de ${niche}, expressão triste, iluminação natural`,
              `Uma pessoa brasileira com expressão de surpresa negativa, close-up do rosto, contexto de ${niche}`,
            ],
            slide1: [
              `Uma pessoa cometendo um erro comum relacionado a ${niche}, ambiente realista, estilo fotográfico`,
              `Cena mostrando um hábito ruim ou problema de ${niche}, iluminação dramática`,
              `Uma pessoa estressada lidando com problemas de ${niche}, ambiente do dia a dia`,
              `Situação negativa relacionada a ${niche}, ambiente bagunçado ou caótico`,
              `Uma pessoa ansiosa enfrentando dificuldades com ${niche}, expressão de conflito interno`,
            ],
            slide2: [
              `Uma pessoa brasileira feliz após resolver problema de ${niche}, sorrindo, iluminação natural`,
              `Uma pessoa satisfeita e realizada no contexto de ${niche}, expressão de prazer`,
              `Ambiente organizado e positivo relacionado a ${niche}, iluminação natural`,
              `Uma pessoa brasileira sorrindo com resultado positivo em ${niche}, ambiente agradavel`,
              `Cena de sucesso e transformação relacionada a ${niche}, apresentação bonita`,
            ],
            msgSub: [
              `Mockup de celular moderno mostrando app relacionado a ${niche}, design limpo e profissional, fundo gradiente suave`,
              `Mockup de iPhone mostrando plano ou dashboard de ${niche}, design moderno, fundo roxo gradiente`,
              `Mockup de smartphone com app de ${niche} mostrando gráficos de progresso, design minimalista`,
              `Mockup de celular com conteúdo de ${niche}, design moderno, fundo colorido suave`,
              `Mockup de iPhone com interface profissional sobre ${niche}, cores vibrantes, design profissional`,
            ],
            cta: [
              `Uma pessoa brasileira curiosa olhando para o celular, interessada em ${niche}, iluminação natural`,
              `Uma pessoa sorrindo enquanto digita no celular, contexto de ${niche}, expressão de entusiasmo`,
              `Uma pessoa brasileira com expressão de descoberta, pronta para agir em ${niche}`,
              `Close-up de mãos segurando celular, pessoa interessada em ${niche}, iluminação natural`,
              `Uma pessoa animada mostrando algo no celular sobre ${niche}, expressão de empolgação`,
            ],
          };
          return templates[type] || templates.hook;
        };
        
        const promptVariations = generateNichePrompts(input.type);

        // Get reference image if provided
        let originalImages: Array<{ url: string; mimeType: string }> = [];
        let referenceDescription = "";
        if (input.referenceImageId) {
          const refImage = await db.getReferenceImageById(input.referenceImageId);
          if (refImage) {
            originalImages = [{ url: refImage.url, mimeType: "image/jpeg" }];
            referenceDescription = refImage.description || "";
          }
        }

        const results: Array<{ id: number; url: string }> = [];
        // Use custom prompt if provided, otherwise use generated prompts
        const prompts = input.customPrompt ? [input.customPrompt] : promptVariations;

        for (let i = 0; i < input.count; i++) {
          // Select a different prompt for variety
          let prompt = prompts[i % prompts.length];
          
          // If we have a reference image, modify the prompt to maintain physical characteristics
          if (originalImages.length > 0) {
            prompt = `Use a pessoa da imagem fornecida como base. Mantenha o mesmo rosto, corpo, cabelo e tom de pele. ${referenceDescription ? `Pessoa: ${referenceDescription}. ` : ""}Recrie esta pessoa em uma nova cena: ${prompt}. A pessoa deve ser IDENTICA à da imagem de referência, apenas em uma situação diferente.`;
          }

          try {
            // Generate image with AI
            const { url } = await generateImage({
              prompt,
              originalImages: originalImages.length > 0 ? originalImages : undefined,
            });

            if (!url) {
              console.error(`Failed to generate image ${i + 1}`);
              continue;
            }

            // Save to project images
            const fileKey = `ai-generated/${input.projectId}/${input.type}/${Date.now()}-${i}.png`;
            const imageId = await db.createImage({
              projectId: input.projectId,
              type: input.type,
              filename: `ai-${input.type}-${Date.now()}-${i}.png`,
              url,
              fileKey,
              mimeType: "image/png",
              batchId: project.currentBatchId || undefined,
            });

            // Save to library
            await db.createImageLibraryItem({
              userId: ctx.user.id,
              type: input.type,
              prompt,
              url,
              fileKey,
              referenceImageUrl: originalImages[0]?.url || null,
              tags: input.type,
            });

            results.push({ id: imageId, url });
          } catch (error) {
            console.error(`Error generating image ${i + 1}:`, error);
          }
        }

        return { 
          generated: results.length, 
          total: input.count,
          images: results 
        };
      }),

    generate: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        type: z.enum(["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]),
        prompt: z.string().optional(),
        referenceImageId: z.number().optional(),
        saveToLibrary: z.boolean().default(true),
      }))
      .mutation(async ({ ctx, input }) => {
        // Get project info for context
        const project = await db.getProjectById(input.projectId);
        const niche = project?.niche || "conteúdo digital";
        
        // Build prompt based on type if not provided
        let prompt = input.prompt;
        if (!prompt) {
          const prompts: Record<string, string> = {
            hook: `Uma pessoa brasileira com expressão de frustração relacionada a ${niche}, iluminação natural, estilo fotográfico realista, fundo neutro`,
            slide1: `Uma pessoa cometendo um erro comum relacionado a ${niche}, ambiente realista, estilo fotográfico`,
            slide2: `Uma pessoa brasileira feliz após resolver problema de ${niche}, sorrindo, iluminação natural`,
            msgSub: `Mockup de celular moderno mostrando app relacionado a ${niche}, design limpo e profissional, fundo gradiente suave`,
            cta: `Uma pessoa brasileira curiosa olhando para o celular, interessada em ${niche}, iluminação natural`,
          };
          prompt = prompts[input.type] || `Uma imagem profissional para carrossel de TikTok sobre ${niche}`;
        }

        // Get reference image if provided
        let originalImages: Array<{ url: string; mimeType: string }> = [];
        let referenceDescription = "";
        if (input.referenceImageId) {
          const refImage = await db.getReferenceImageById(input.referenceImageId);
          if (refImage) {
            originalImages = [{ url: refImage.url, mimeType: "image/jpeg" }];
            referenceDescription = refImage.description || "";
            
            // Modify prompt to maintain physical characteristics when using reference
            prompt = `Use a pessoa da imagem fornecida como base. Mantenha o mesmo rosto, corpo, cabelo e tom de pele. ${referenceDescription ? `Pessoa: ${referenceDescription}. ` : ""}Recrie esta pessoa em uma nova cena: ${prompt}. A pessoa deve ser IDENTICA à da imagem de referência, apenas em uma situação diferente.`;
          }
        }

        // Generate image with AI
        const { url } = await generateImage({
          prompt,
          originalImages: originalImages.length > 0 ? originalImages : undefined,
        });

        if (!url) {
          throw new Error("Failed to generate image");
        }

        // Save to project images
        const fileKey = `ai-generated/${input.projectId}/${input.type}/${Date.now()}.png`;
        const imageId = await db.createImage({
          projectId: input.projectId,
          type: input.type,
          filename: `ai-${input.type}-${Date.now()}.png`,
          url,
          fileKey,
          mimeType: "image/png",
        });

        // Save to library if requested
        if (input.saveToLibrary) {
          await db.createImageLibraryItem({
            userId: ctx.user.id,
            type: input.type,
            prompt,
            url,
            fileKey,
            referenceImageUrl: originalImages[0]?.url || null,
            tags: input.type,
          });
        }

        return { id: imageId, url };
      }),

    generatePrompt: protectedProcedure
      .input(z.object({
        type: z.enum(["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]),
        context: z.string().optional(),
        projectId: z.number().optional(),
        niche: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        // Get niche from project or input
        let niche = input.niche || "conteúdo digital";
        if (input.projectId && !input.niche) {
          const project = await db.getProjectById(input.projectId);
          if (project) niche = project.niche;
        }
        
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `Você é um especialista em criar prompts para geração de imagens com IA. 
              Crie prompts detalhados e específicos para gerar imagens de alta qualidade para carrosséis de TikTok.
              O prompt deve ser em português e descrever a cena, iluminação, estilo e composição.
              Retorne APENAS o prompt, sem explicações.`
            },
            {
              role: "user",
              content: `Crie um prompt para gerar uma imagem do tipo "${input.type}" para um carrossel de TikTok sobre o nicho: ${niche}.
              ${input.context ? `Contexto adicional: ${input.context}` : ""}
              
              Tipos de imagem:
              - hook: GANCHO - Imagem de impacto emocional que prende atenção (expressões de frustração, choque, desespero relacionado ao nicho)
              - slide1: PROBLEMA - Imagem que ilustra o erro ou problema do nicho (situação negativa, hábito ruim)
              - slide2: SOLUÇÃO - Imagem de transformação positiva (pessoa feliz, resultado positivo no nicho)
              - msgSub: APP - Mockup de celular mostrando app ou interface relacionada ao nicho
              - cta: ENGAJAMENTO - Imagem que gera curiosidade (pessoa interessada, pronta para agir)`
            }
          ],
        });

        const content = response.choices[0]?.message?.content;
        const prompt = typeof content === 'string' ? content : '';
        return { prompt };
      }),
  }),

  // ============ IMAGE LIBRARY ROUTES ============
  imageLibrary: router({
    list: protectedProcedure
      .input(z.object({
        type: z.enum(["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]).optional(),
      }).optional())
      .query(async ({ ctx, input }) => {
        if (input?.type) {
          return db.getImageLibraryByType(ctx.user.id, input.type);
        }
        return db.getImageLibraryByUser(ctx.user.id);
      }),

    use: protectedProcedure
      .input(z.object({
        libraryItemId: z.number(),
        projectId: z.number(),
        type: z.enum(["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]),
      }))
      .mutation(async ({ input }) => {
        // Get library item
        const libraryItems = await db.getImageLibraryByUser(0); // This needs to be fixed
        // For now, just increment usage
        await db.incrementImageLibraryUsage(input.libraryItemId);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteImageLibraryItem(input.id);
        return { success: true };
      }),
  }),

  // ============ REFERENCE IMAGE ROUTES ============
  referenceImage: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getReferenceImagesByUser(ctx.user.id);
    }),

    create: protectedProcedure
      .input(z.object({
        name: z.string(),
        description: z.string().optional(),
        base64Data: z.string(),
        mimeType: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Extract base64 data
        const base64Content = input.base64Data.includes(",") 
          ? input.base64Data.split(",")[1] 
          : input.base64Data;
        
        const buffer = Buffer.from(base64Content, "base64");
        
        // Generate unique file key
        const timestamp = Date.now();
        const randomSuffix = Math.random().toString(36).substring(2, 8);
        const fileKey = `references/${ctx.user.id}/${timestamp}-${randomSuffix}.png`;
        
        // Upload to S3
        const { url } = await storagePut(fileKey, buffer, input.mimeType);
        
        // Save to database
        const id = await db.createReferenceImage({
          userId: ctx.user.id,
          name: input.name,
          description: input.description || null,
          url,
          fileKey,
        });
        
        return { id, url };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteReferenceImage(input.id);
        return { success: true };
      }),
  }),

  // ============ GEMINI IMAGE GENERATION ROUTES ============
  gemini: router({
    // Check if Gemini API is configured
    isConfigured: publicProcedure.query(() => {
      return { configured: !!process.env.GEMINI_API_KEY };
    }),

    // Generate a single image with character consistency
    generate: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        type: z.enum(["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]),
        prompt: z.string().optional(),
        referenceImageIds: z.array(z.number()).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Get project info for context
        const project = await db.getProjectById(input.projectId);
        const niche = project?.niche || "conteúdo digital";
        
        // Get reference images
        const referenceImages: string[] = [];
        if (input.referenceImageIds && input.referenceImageIds.length > 0) {
          for (const refId of input.referenceImageIds) {
            const refImage = await db.getReferenceImageById(refId);
            if (refImage) {
              referenceImages.push(refImage.url);
            }
          }
        }

        // Default prompts for each type - dynamic based on niche
        const defaultPrompts: Record<string, string> = {
          hook: `Uma pessoa brasileira com expressão de frustração relacionada a ${niche}, iluminação natural, estilo fotográfico realista`,
          slide1: `Uma pessoa cometendo um erro comum relacionado a ${niche}, ambiente realista, estilo fotográfico`,
          slide2: `Uma pessoa brasileira feliz após resolver problema de ${niche}, sorrindo, iluminação natural`,
          msgSub: `Mockup de celular moderno mostrando app relacionado a ${niche}, design limpo e profissional`,
          cta: `Uma pessoa brasileira curiosa olhando para o celular, interessada em ${niche}, iluminação natural`,
        };

        const prompt = input.prompt || defaultPrompts[input.type];

        const result = await generateImageWithGemini({
          prompt,
          referenceImages,
          aspectRatio: "9:16",
        });

        if (result.error) {
          throw new Error(result.error);
        }

        if (!result.url) {
          throw new Error("Nenhuma imagem foi gerada");
        }

        // Save to project images
        const fileKey = `gemini-generated/${input.projectId}/${input.type}/${Date.now()}.png`;
        const imageId = await db.createImage({
          projectId: input.projectId,
          type: input.type,
          filename: `gemini-${input.type}-${Date.now()}.png`,
          url: result.url,
          fileKey,
          mimeType: "image/png",
        });

        // Save to library
        await db.createImageLibraryItem({
          userId: ctx.user.id,
          type: input.type,
          prompt,
          url: result.url,
          fileKey,
          referenceImageUrl: referenceImages[0] || null,
          tags: `gemini,${input.type}`,
        });

        return { id: imageId, url: result.url };
      }),

    // Generate multiple images in batch with character consistency
    generateBatch: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        type: z.enum(["hook", "slide1", "slide2", "slide3", "slide4", "slide5", "msgSub", "cta"]),
        count: z.number().min(1).max(10),
        referenceImageIds: z.array(z.number()).optional(),
        customPrompt: z.string().optional(), // Allow user to provide custom prompt
      }))
      .mutation(async ({ ctx, input }) => {
        // Get project info for context
        const project = await db.getProjectById(input.projectId);
        if (!project) throw new Error("Projeto não encontrado");
        const niche = project.niche;
        
        // Get reference images
        const referenceImages: string[] = [];
        if (input.referenceImageIds && input.referenceImageIds.length > 0) {
          for (const refId of input.referenceImageIds) {
            const refImage = await db.getReferenceImageById(refId);
            if (refImage) {
              referenceImages.push(refImage.url);
            }
          }
        }

        // Get carousels to use their texts for varied prompts
        const allCarousels = await db.getCarouselsByProject(input.projectId);
        const approvedCarousels = allCarousels.filter(c => c.status === "approved");
        
        // Get pains for context
        const pains = await db.getPainsByProject(input.projectId);
        const selectedPains = pains.filter(p => p.isSelected === 1);
        
        // Generate intelligent prompts using AI based on carousel context
        const generateSmartPrompt = async (carousel: any, type: string): Promise<string> => {
          const pain = selectedPains.find(p => p.id === carousel.painId);
          const painName = pain?.name || "";
          const painDescription = pain?.description || "";
          
          const slideTexts = {
            hook: carousel.hookText || "",
            slide1: carousel.slide1Text || "",
            slide2: carousel.slide2Text || "",
            msgSub: carousel.msgSubText || "",
            cta: carousel.ctaText || "",
          };
          
          const currentText = slideTexts[type as keyof typeof slideTexts];
          
          // Define the visual purpose of each slide type
          const slideVisualPurpose: Record<string, string> = {
            hook: "Imagem de IMPACTO que captura atenção imediata. Deve mostrar a DOR/PROBLEMA de forma visceral e emocional. Expressão de frustração, desespero, cansaço ou choque.",
            slide1: "Imagem que mostra o PROBLEMA/ERRO comum. Deve ilustrar o comportamento errado ou a situação negativa que a pessoa vive. Ambiente de conflito ou hábito ruim.",
            slide2: "Imagem de TRANSFORMAÇÃO/SOLUÇÃO. Deve mostrar a mudança positiva, o resultado desejado. Expressão de felicidade, satisfação, conquista.",
            msgSub: "Mockup de CELULAR/APP mostrando conteúdo digital. Deve parecer uma captura de tela de app, chat ou plano. Design moderno e profissional.",
            cta: "Imagem de AÇÃO/ENGAJAMENTO. Pessoa interagindo com celular, curiosa, empolgada. Expressão de interesse e motivação.",
          };
          
          try {
            const response = await invokeLLM({
              messages: [
                {
                  role: "system",
                  content: `Você é um especialista em criar prompts para geração de imagens fotorrealistas para carrosséis de TikTok.

NICHO DO PROJETO: ${niche}
DOR/PROBLEMA: ${painName} - ${painDescription}

Regras para criar o prompt:
1. A imagem deve ser FOTORREALISTA, estilo fotografia profissional
2. Protagonista: mulher brasileira, aparência natural e relatável
3. Formato vertical 9:16 (stories/reels)
4. Iluminação natural ou suave
5. Fundo simples e desfocado
6. A imagem deve ILUSTRAR VISUALMENTE o texto do slide
7. NÃO incluir texto na imagem
8. Ser específico sobre expressão facial, postura, ambiente
9. Incluir detalhes de cor, luz e composição`
                },
                {
                  role: "user",
                  content: `Crie um prompt de imagem para este slide:

TIPO: ${type.toUpperCase()}
PROPÓSITO VISUAL: ${slideVisualPurpose[type]}
TEXTO DO SLIDE: "${currentText}"

Contexto dos outros slides:
- Gancho: ${slideTexts.hook}
- Slide 1: ${slideTexts.slide1}
- Slide 2: ${slideTexts.slide2}

Retorne APENAS o prompt de imagem, sem explicações. O prompt deve ter no máximo 200 caracteres e ser muito específico.`
                }
              ],
            });
            
            const content = response.choices[0]?.message?.content;
            const generatedPrompt = typeof content === "string" ? content.trim() : "";
            if (generatedPrompt && generatedPrompt.length > 20) {
              return generatedPrompt;
            }
          } catch (error) {
            console.error("Error generating smart prompt:", error);
          }
          
          // Fallback to context-aware default
          return generateContextPrompt(type, niche, painName, currentText);
        };
        
        // Generate context-aware prompt without AI
        const generateContextPrompt = (type: string, niche: string, painName: string, text: string): string => {
          const nicheLower = niche.toLowerCase();
          const textLower = text.toLowerCase();
          
          // Determine niche-specific elements
          let nicheContext = "";
          let nicheProps = "";
          
          if (nicheLower.includes("emagrecimento") || nicheLower.includes("dieta") || nicheLower.includes("peso")) {
            nicheContext = "contexto de alimentação e saúde";
            nicheProps = "balança, espelho, roupas, comida";
          } else if (nicheLower.includes("fitness") || nicheLower.includes("treino") || nicheLower.includes("academia")) {
            nicheContext = "ambiente de exercícios e treino";
            nicheProps = "academia, pesos, roupa de treino";
          } else if (nicheLower.includes("finanças") || nicheLower.includes("dinheiro") || nicheLower.includes("investimento")) {
            nicheContext = "contexto financeiro e profissional";
            nicheProps = "notebook, calculadora, documentos";
          } else if (nicheLower.includes("relacionamento") || nicheLower.includes("amor")) {
            nicheContext = "contexto de relacionamentos";
            nicheProps = "celular, ambiente aconchegante";
          } else if (nicheLower.includes("produtividade") || nicheLower.includes("carreira")) {
            nicheContext = "ambiente de trabalho e produtividade";
            nicheProps = "escritório, computador, agenda";
          } else if (nicheLower.includes("maternidade") || nicheLower.includes("mãe")) {
            nicheContext = "contexto de maternidade";
            nicheProps = "bebê, casa, ambiente familiar";
          } else if (nicheLower.includes("beleza") || nicheLower.includes("skincare") || nicheLower.includes("maquiagem")) {
            nicheContext = "contexto de beleza e autocuidado";
            nicheProps = "espelho, produtos de beleza, banheiro";
          } else if (nicheLower.includes("receita") || nicheLower.includes("culinária") || nicheLower.includes("cozinha")) {
            nicheContext = "ambiente de cozinha e culinária";
            nicheProps = "cozinha, ingredientes, utensílios";
          }
          
          // Determine emotion based on slide type and text
          let emotion = "neutra";
          let action = "";
          
          if (type === "hook") {
            if (textLower.includes("cansad") || textLower.includes("exaust")) {
              emotion = "exausta e cansada";
              action = "acordando ou após um longo dia";
            } else if (textLower.includes("frustrad") || textLower.includes("raiva")) {
              emotion = "frustrada e irritada";
              action = "olhando para algo com desapontamento";
            } else if (textLower.includes("medo") || textLower.includes("preocup")) {
              emotion = "preocupada e ansiosa";
              action = "pensativa, olhando para baixo";
            } else if (textLower.includes("confus") || textLower.includes("perdid")) {
              emotion = "confusa e perdida";
              action = "com expressão de dúvida";
            } else {
              emotion = "chocada e surpresa negativamente";
              action = "reagindo a algo inesperado";
            }
          } else if (type === "slide1") {
            emotion = "culpada ou envergonhada";
            action = "em situação de erro ou hábito ruim";
          } else if (type === "slide2") {
            emotion = "feliz e realizada";
            action = "celebrando ou aproveitando resultado positivo";
          } else if (type === "cta") {
            emotion = "curiosa e interessada";
            action = "olhando para o celular com interesse";
          }
          
          if (type === "msgSub") {
            return `Mockup de celular moderno mostrando app relacionado a ${niche}. Interface limpa e profissional com gráficos ou lista. Fundo gradiente suave em tons de roxo. Design minimalista.`;
          }
          
          return `Uma mulher brasileira com expressão ${emotion}, ${action}. ${nicheContext ? "Em " + nicheContext + "." : ""} ${nicheProps ? "Elementos visíveis: " + nicheProps + "." : ""} Estilo fotográfico realista, iluminação natural, fundo levemente desfocado. Relacionado a: ${painName || niche}.`;
        };
        
        // Build prompts - use custom prompt if provided, otherwise use AI for approved carousels
        const prompts: string[] = [];
        
        // If user provided a custom prompt, use it for all images
        if (input.customPrompt) {
          for (let i = 0; i < input.count; i++) {
            prompts.push(input.customPrompt);
          }
        } else {
          for (let i = 0; i < input.count; i++) {
            if (i < approvedCarousels.length) {
              // Use AI to generate smart prompt based on carousel context
              const carousel = approvedCarousels[i];
              const smartPrompt = await generateSmartPrompt(carousel, input.type);
              prompts.push(smartPrompt);
            } else {
              // Use context-aware default
              const painName = selectedPains[i % selectedPains.length]?.name || "";
              prompts.push(generateContextPrompt(input.type, niche, painName, ""));
            }
          }
        }
        
        const results: Array<{ id: number; url: string }> = [];

        for (let i = 0; i < input.count; i++) {
          const prompt = prompts[i % prompts.length];

          try {
            const result = await generateImageWithGemini({
              prompt,
              referenceImages,
              aspectRatio: "9:16",
            });

            if (result.error || !result.url) {
              console.error(`Failed to generate image ${i + 1}:`, result.error);
              continue;
            }

            // Save to project images
            const fileKey = `gemini-generated/${input.projectId}/${input.type}/${Date.now()}-${i}.png`;
            const imageId = await db.createImage({
              projectId: input.projectId,
              type: input.type,
              filename: `gemini-${input.type}-${Date.now()}-${i}.png`,
              url: result.url,
              fileKey,
              mimeType: "image/png",
            });

            // Save to library
            await db.createImageLibraryItem({
              userId: ctx.user.id,
              type: input.type,
              prompt,
              url: result.url,
              fileKey,
              referenceImageUrl: referenceImages[0] || null,
              tags: `gemini,${input.type}`,
            });

            results.push({ id: imageId, url: result.url });
          } catch (error) {
            console.error(`Error generating image ${i + 1}:`, error);
          }

          // Add delay between requests
          if (i < input.count - 1) {
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        }

        return {
          generated: results.length,
          total: input.count,
          images: results,
        };
      }),
  }),

  // ============ ASSEMBLY AUTOMATION ROUTES ============
  assembly: router({
    // Auto-assign images to carousels
    autoAssign: protectedProcedure
      .input(z.object({ projectId: z.number(), batchId: z.string().optional() }))
      .mutation(async ({ input }) => {
        const count = await db.autoAssignImagesToCarousels(input.projectId, input.batchId);
        return { assigned: count };
      }),

    // Finalize a carousel (mark as complete)
    finalize: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.finalizeCarousel(input.id);
        return { success: true };
      }),

    // Get finalized carousels
    listFinalized: protectedProcedure
      .input(z.object({ projectId: z.number(), batchId: z.string().optional() }))
      .query(async ({ input }) => {
        return db.getFinalizedCarouselsByProject(input.projectId, input.batchId);
      }),

    // Get pending (not finalized) carousels
    listPending: protectedProcedure
      .input(z.object({ projectId: z.number(), batchId: z.string().optional() }))
      .query(async ({ input }) => {
        return db.getPendingCarouselsByProject(input.projectId, input.batchId);
      }),

    // Increment download count
    incrementDownload: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.incrementCarouselDownloadCount(input.id);
        return { success: true };
      }),

    // Approve all pending carousels for a project
    approveAll: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .mutation(async ({ input }) => {
        const count = await db.approveAllPendingCarousels(input.projectId);
        return { approved: count };
      }),

    // Delete a single carousel
    deleteCarousel: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteCarousel(input.id);
        return { success: true };
      }),

    // Delete all pending carousels for a project
    deleteAllPending: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .mutation(async ({ input }) => {
        const count = await db.deleteAllPendingCarousels(input.projectId);
        return { deleted: count };
      }),
  }),

  // ============ SCREENSHOT/MOCKUP ROUTES ============
  screenshot: router({
    capture: protectedProcedure
      .input(z.object({
        url: z.string().url(),
        projectId: z.number(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Use puppeteer-like approach via fetch to a screenshot service
        // For now, we'll generate a mockup image using AI
        const prompt = `Mockup profissional de celular iPhone moderno mostrando a interface do site ${input.url}. 
        O celular deve estar em ângulo de 3/4, com a tela mostrando uma interface de app de receitas/dieta. 
        Fundo gradiente suave em tons de roxo e rosa. 
        Estilo fotorrealista, alta qualidade, iluminação suave.`;

        const { url } = await generateImage({ prompt });

        if (!url) {
          throw new Error("Failed to generate mockup");
        }

        // Save to project images as msgSub type
        const fileKey = `mockups/${input.projectId}/${Date.now()}.png`;
        const imageId = await db.createImage({
          projectId: input.projectId,
          type: "msgSub",
          filename: `mockup-${Date.now()}.png`,
          url,
          fileKey,
          mimeType: "image/png",
        });

        return { id: imageId, url };
      }),

    generateMockup: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const prompt = input.description || 
          `Mockup profissional de celular iPhone moderno mostrando interface de app de receitas saudáveis. 
          Tela mostrando um plano alimentar colorido com fotos de comida. 
          Design limpo e moderno, cores vibrantes. 
          O celular deve estar em ângulo de 3/4 com sombra suave. 
          Fundo gradiente em tons de verde e azul claro. 
          Estilo fotorrealista, alta qualidade.`;

        const { url } = await generateImage({ prompt });

        if (!url) {
          throw new Error("Failed to generate mockup");
        }

        // Save to project images as msgSub type
        const fileKey = `mockups/${input.projectId}/${Date.now()}.png`;
        const imageId = await db.createImage({
          projectId: input.projectId,
          type: "msgSub",
          filename: `mockup-${Date.now()}.png`,
          url,
          fileKey,
          mimeType: "image/png",
        });

        return { id: imageId, url };
      }),
  }),

  // ============ DOWNLOAD ROUTES ============
  download: router({
    // Render single slide with text and return as base64 PNG
    renderSlide: protectedProcedure
      .input(z.object({
        imageUrl: z.string(),
        text: z.string(),
        style: z.object({
          color: z.string().optional(),
          position: z.enum(["top", "center", "bottom"]).optional(),
          fontSize: z.number().optional(),
          background: z.enum(["dark", "darker", "light", "none"]).optional(),
        }).optional(),
      }))
      .mutation(async ({ input }) => {
        const { renderImageWithText } = await import("./imageRenderer");
        try {
          const buffer = await renderImageWithText(input.imageUrl, input.text, input.style || {});
          const base64 = buffer.toString('base64');
          return {
            success: true,
            data: `data:image/png;base64,${base64}`,
            size: buffer.length,
          };
        } catch (error: any) {
          console.error('[Download] Error rendering slide:', error.message);
          return { success: false, error: error.message };
        }
      }),

    // Render all slides of a carousel and return as ZIP base64
    renderCarouselZip: protectedProcedure
      .input(z.object({
        carouselId: z.number(),
        projectName: z.string(),
        slides: z.array(z.object({
          type: z.string(),
          imageUrl: z.string().nullable(),
          text: z.string(),
        })),
        style: z.object({
          color: z.string().optional(),
          position: z.enum(["top", "center", "bottom"]).optional(),
          fontSize: z.number().optional(),
          background: z.enum(["dark", "darker", "light", "none"]).optional(),
        }).optional(),
      }))
      .mutation(async ({ input }) => {
        const { renderImageWithText } = await import("./imageRenderer");
        const archiver = (await import("archiver")).default;
        const { Readable } = await import("stream");
        
        try {
          // Create ZIP archive in memory
          const chunks: Buffer[] = [];
          const archive = archiver('zip', { zlib: { level: 9 } });
          
          archive.on('data', (chunk) => chunks.push(chunk));
          
          const archivePromise = new Promise<Buffer>((resolve, reject) => {
            archive.on('end', () => resolve(Buffer.concat(chunks)));
            archive.on('error', reject);
          });

          // Render each slide and add to ZIP
          let slideCount = 0;
          for (let i = 0; i < input.slides.length; i++) {
            const slide = input.slides[i];
            if (slide.imageUrl) {
              try {
                const buffer = await renderImageWithText(slide.imageUrl, slide.text, input.style || {});
                const fileName = `${input.projectName}_${input.carouselId}_${i + 1}_${slide.type}.png`;
                archive.append(buffer, { name: fileName });
                slideCount++;
              } catch (err) {
                console.error(`[Download] Error rendering slide ${i}:`, err);
              }
            }
          }

          await archive.finalize();
          const zipBuffer = await archivePromise;
          const base64 = zipBuffer.toString('base64');

          return {
            success: true,
            data: `data:application/zip;base64,${base64}`,
            size: zipBuffer.length,
            slideCount,
            fileName: `${input.projectName}_carrossel_${input.carouselId}.zip`,
          };
        } catch (error: any) {
          console.error('[Download] Error creating ZIP:', error.message);
          return { success: false, error: error.message };
        }
      }),
  }),

  // ============ PROXY ROUTES ============
  proxy: router({
    // Proxy to download image and return as base64 (avoids CORS)
    imageToBase64: publicProcedure
      .input(z.object({ url: z.string() }))
      .mutation(async ({ input }) => {
        try {
          const response = await fetch(input.url);
          if (!response.ok) {
            throw new Error(`Failed to fetch image: ${response.status}`);
          }
          const buffer = await response.arrayBuffer();
          const base64 = Buffer.from(buffer).toString('base64');
          const contentType = response.headers.get('content-type') || 'image/png';
          return { 
            success: true, 
            data: `data:${contentType};base64,${base64}`,
            size: buffer.byteLength
          };
        } catch (error: any) {
          console.error('[Proxy] Error fetching image:', error.message);
          return { success: false, error: error.message };
        }
      }),
  }),

  // ============================================
  // GERADOR DE REELS - Rotas
  // ============================================

  reelProject: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getReelProjectsByUser(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getReelProjectById(input.id);
      }),

    create: protectedProcedure
      .input(z.object({ 
        name: z.string().min(1),
        niche: z.string().min(1),
        solution: z.string().optional(),
        solutionDescription: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const id = await db.createReelProject({
          userId: ctx.user.id,
          name: input.name,
          niche: input.niche,
          solution: input.solution || null,
          solutionDescription: input.solutionDescription || null,
          status: "script",
          totalReels: 0,
        });
        return { id };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        solution: z.string().optional(),
        solutionDescription: z.string().optional(),
        status: z.enum(["script", "videos", "voice", "preview", "complete"]).optional(),
        totalReels: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateReelProject(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteReelProject(input.id);
        return { success: true };
      }),
  }),

  reelScript: router({
    list: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return db.getReelScriptsByProject(input.projectId);
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getReelScriptById(input.id);
      }),

    generate: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        count: z.number().min(1).max(10).default(3),
      }))
      .mutation(async ({ input }) => {
        const project = await db.getReelProjectById(input.projectId);
        if (!project) throw new Error("Projeto não encontrado");

        const prompt = `Você é um especialista em criar roteiros virais para Reels do TikTok e Instagram.

Crie ${input.count} roteiros para vídeos curtos (Reels) sobre o nicho "${project.niche}".
${project.solution ? `O produto/solução a ser promovido é: ${project.solution}` : ''}
${project.solutionDescription ? `Descrição: ${project.solutionDescription}` : ''}

CADA ROTEIRO DEVE TER:
1. **GANCHO** (3 segundos): Frase impactante que prende a atenção imediatamente. Deve criar curiosidade ou choque.
2. **SLIDE 1** (3-5 segundos): Desenvolvimento do problema ou situação.
3. **SLIDE 2** (3-5 segundos): Aprofundamento ou virada.
4. **SLIDE 3** (3-5 segundos): Solução ou revelação.
5. **CTA** (3 segundos): Call-to-action final engajador.

REGRAS:
- Cada texto deve ser CURTO (máximo 15 palavras por slide)
- Use linguagem coloquial e emocional
- Crie urgência e curiosidade
- O gancho deve ser MUITO impactante
- Total máximo: 25 segundos por vídeo
- Promova o produto de forma SUTIL, sem ser propaganda explícita

Responda APENAS em JSON válido:
{
  "scripts": [
    {
      "title": "Título viral do Reel",
      "hookText": "Texto do gancho (3s)",
      "slide1Text": "Texto do slide 1 (3-5s)",
      "slide2Text": "Texto do slide 2 (3-5s)",
      "slide3Text": "Texto do slide 3 (3-5s)",
      "ctaText": "Texto do CTA (3s)"
    }
  ]
}`;

        const response = await invokeLLM({
          messages: [
            { role: "system", content: "Você é um especialista em criar conteúdo viral para TikTok e Instagram Reels. Responda APENAS em JSON válido." },
            { role: "user", content: prompt }
          ],
          response_format: { type: "json_object" }
        });

        const rawContent = response.choices[0]?.message?.content || "{}";
        const content = typeof rawContent === 'string' ? rawContent : JSON.stringify(rawContent);
        let parsed;
        try {
          parsed = JSON.parse(content);
        } catch {
          throw new Error("Falha ao processar resposta da IA");
        }

        const scripts = parsed.scripts || [];
        const createdIds: number[] = [];

        for (const script of scripts) {
          const id = await db.createReelScript({
            projectId: input.projectId,
            title: script.title || "Reel sem título",
            hookText: script.hookText || "",
            hookDuration: 3,
            slide1Text: script.slide1Text || "",
            slide1Duration: 4,
            slide2Text: script.slide2Text || "",
            slide2Duration: 4,
            slide3Text: script.slide3Text || "",
            slide3Duration: 4,
            ctaText: script.ctaText || "",
            ctaDuration: 3,
            totalDuration: 18,
            status: "draft",
          });
          createdIds.push(id);
        }

        // Update project total
        const allScripts = await db.getReelScriptsByProject(input.projectId);
        await db.updateReelProject(input.projectId, { totalReels: allScripts.length });

        return { success: true, count: createdIds.length, ids: createdIds };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        hookText: z.string().optional(),
        hookDuration: z.number().optional(),
        slide1Text: z.string().optional(),
        slide1Duration: z.number().optional(),
        slide2Text: z.string().optional(),
        slide2Duration: z.number().optional(),
        slide3Text: z.string().optional(),
        slide3Duration: z.number().optional(),
        ctaText: z.string().optional(),
        ctaDuration: z.number().optional(),
        totalDuration: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateReelScript(id, data);
        return { success: true };
      }),

    approve: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.approveReelScript(input.id);
        return { success: true };
      }),

    reject: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.rejectReelScript(input.id);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteReelScript(input.id);
        return { success: true };
      }),

    approveAll: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .mutation(async ({ input }) => {
        const scripts = await db.getReelScriptsByProject(input.projectId);
        let count = 0;
        for (const script of scripts) {
          if (script.status === "draft") {
            await db.approveReelScript(script.id);
            count++;
          }
        }
        return { success: true, count };
      }),

    deleteAll: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .mutation(async ({ input }) => {
        const scripts = await db.getReelScriptsByProject(input.projectId);
        for (const script of scripts) {
          await db.deleteReelScript(script.id);
        }
        await db.updateReelProject(input.projectId, { totalReels: 0 });
        return { success: true, count: scripts.length };
      }),
  }),

  reelSlide: router({
    list: protectedProcedure
      .input(z.object({ scriptId: z.number() }))
      .query(async ({ input }) => {
        return db.getReelSlidesByScript(input.scriptId);
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        text: z.string().optional(),
        duration: z.number().optional(),
        videoUrl: z.string().optional(),
        videoFileKey: z.string().optional(),
        videoSource: z.enum(["upload", "ai_generated"]).optional(),
        audioUrl: z.string().optional(),
        audioFileKey: z.string().optional(),
        subtitlesJson: z.any().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateReelSlide(id, data);
        return { success: true };
      }),
  }),

  userVoice: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserVoicesByUser(ctx.user.id);
    }),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        voiceId: z.string().min(1),
        provider: z.string().default("elevenlabs"),
        sampleAudioUrl: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const id = await db.createUserVoice({
          userId: ctx.user.id,
          name: input.name,
          voiceId: input.voiceId,
          provider: input.provider,
          sampleAudioUrl: input.sampleAudioUrl || null,
          isDefault: 0,
        });
        return { id };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteUserVoice(input.id);
        return { success: true };
      }),

    setDefault: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.setDefaultUserVoice(ctx.user.id, input.id);
        return { success: true };
      }),
  }),

  presetVoice: router({
    list: protectedProcedure.query(async () => {
      return db.getPresetVoices();
    }),
  }),

  generatedReel: router({
    list: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return db.getGeneratedReelsByProject(input.projectId);
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getGeneratedReelById(input.id);
      }),

    incrementDownload: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.incrementReelDownloadCount(input.id);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteGeneratedReel(input.id);
        return { success: true };
      }),
  }),

  // ============ TEXT-TO-SPEECH ROUTES ============
  tts: router({
    // Get available preset voices
    getPresetVoices: protectedProcedure.query(async () => {
      // Return hardcoded preset voices (ElevenLabs voices)
      return [
        { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah", gender: "female", description: "Voz feminina suave e profissional" },
        { id: "JBFqnCBsd6RMkjVDRZzb", name: "George", gender: "male", description: "Voz masculina grave e confiante" },
        { id: "onwK4e9ZLuTAKqWW03F9", name: "Daniel", gender: "male", description: "Voz masculina jovem e dinâmica" },
        { id: "XB0fDUnXU5powFXDhCwa", name: "Charlotte", gender: "female", description: "Voz feminina energética" },
        { id: "pFZP5JQG7iQjIQuC4Bku", name: "Lily", gender: "female", description: "Voz feminina jovem e amigável" },
      ];
    }),

    // Check if ElevenLabs is configured
    isConfigured: protectedProcedure.query(async () => {
      return { configured: !!process.env.ELEVENLABS_API_KEY };
    }),

    // Generate TTS for a script
    generateForScript: protectedProcedure
      .input(z.object({
        scriptId: z.number(),
        voiceId: z.string(),
      }))
      .mutation(async ({ input }) => {
        const script = await db.getReelScriptById(input.scriptId);
        if (!script) throw new Error("Roteiro não encontrado");

        // Combine all text parts
        const fullText = [
          script.hookText,
          script.slide1Text,
          script.slide2Text,
          script.slide3Text,
          script.ctaText,
        ].filter(Boolean).join(". ");

        if (!fullText.trim()) {
          throw new Error("Roteiro não tem texto para narrar");
        }

        // Import ElevenLabs helper dynamically
        const { generateSpeechWithTimestamps } = await import("./_core/elevenlabs");

        try {
          const result = await generateSpeechWithTimestamps({
            text: fullText,
            voiceId: input.voiceId,
            languageCode: "pt",
          });

          // Convert base64 to buffer and upload to S3
          const audioBuffer = Buffer.from(result.audioBase64, "base64");
          const fileKey = `reels/audio/${input.scriptId}/${Date.now()}.mp3`;
          const { url } = await storagePut(fileKey, audioBuffer, "audio/mpeg");

          // Save subtitles JSON
          const subtitlesJson = JSON.stringify(result.words);

          // Update script with audio URL and subtitles
          await db.updateReelScript(input.scriptId, {
            audioUrl: url,
            audioFileKey: fileKey,
            subtitlesJson,
          });

          return {
            success: true,
            audioUrl: url,
            duration: result.duration,
            wordCount: result.words.length,
          };
        } catch (error: any) {
          throw new Error(`Erro ao gerar áudio: ${error.message}`);
        }
      }),

    // Clone user voice
    cloneVoice: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        audioBase64: z.string(), // Base64 encoded audio file
      }))
      .mutation(async ({ ctx, input }) => {
        const { cloneVoice } = await import("./_core/elevenlabs");

        try {
          const audioBuffer = Buffer.from(input.audioBase64, "base64");
          const result = await cloneVoice({
            name: input.name,
            audioFiles: [audioBuffer],
          });

          // Save to user voices
          const id = await db.createUserVoice({
            userId: ctx.user.id,
            name: input.name,
            voiceId: result.voiceId,
            provider: "elevenlabs",
            isDefault: 0,
          });

          return { success: true, id, voiceId: result.voiceId };
        } catch (error: any) {
          throw new Error(`Erro ao clonar voz: ${error.message}`);
        }
      }),
  }),

  // ============ REEL VIDEO UPLOAD ROUTES ============
  reelVideo: router({
    // Upload video for a slide
    upload: protectedProcedure
      .input(z.object({
        scriptId: z.number(),
        slideType: z.enum(["hook", "slide1", "slide2", "slide3", "cta"]),
        videoBase64: z.string(),
        mimeType: z.string().default("video/mp4"),
      }))
      .mutation(async ({ input }) => {
        const script = await db.getReelScriptById(input.scriptId);
        if (!script) throw new Error("Roteiro não encontrado");

        // Convert base64 to buffer
        const videoBuffer = Buffer.from(input.videoBase64, "base64");

        // Check file size (max 50MB)
        if (videoBuffer.length > 50 * 1024 * 1024) {
          throw new Error("Vídeo muito grande. Máximo: 50MB");
        }

        // Upload to S3
        const fileKey = `reels/videos/${input.scriptId}/${input.slideType}/${Date.now()}.mp4`;
        const { url } = await storagePut(fileKey, videoBuffer, input.mimeType);

        // Get or create slide
        const slides = await db.getReelSlidesByScript(input.scriptId);
        const slideNumberMap = { hook: 1, slide1: 2, slide2: 3, slide3: 4, cta: 5 };
        const slideNum = slideNumberMap[input.slideType];
        
        let slide = slides.find(s => s.slideNumber === slideNum);
        
        if (slide) {
          // Update existing slide
          await db.updateReelSlide(slide.id, {
            videoUrl: url,
            videoFileKey: fileKey,
            videoSource: "upload",
          });
        } else {
          // Create new slide
          const textField = {
            hook: script.hookText,
            slide1: script.slide1Text,
            slide2: script.slide2Text,
            slide3: script.slide3Text,
            cta: script.ctaText,
          }[input.slideType];

          const durationField = {
            hook: script.hookDuration,
            slide1: script.slide1Duration,
            slide2: script.slide2Duration,
            slide3: script.slide3Duration,
            cta: script.ctaDuration,
          }[input.slideType];

          await db.createReelSlides([{
            scriptId: input.scriptId,
            slideNumber: slideNum,
            slideType: input.slideType,
            text: textField || "",
            duration: durationField,
            videoUrl: url,
            videoFileKey: fileKey,
            videoSource: "upload",
          }]);
        }

        return { success: true, url };
      }),

    // Get slides with videos for a script
    getSlides: protectedProcedure
      .input(z.object({ scriptId: z.number() }))
      .query(async ({ input }) => {
        const slides = await db.getReelSlidesByScript(input.scriptId);
        return slides.sort((a, b) => a.slideNumber - b.slideNumber);
      }),
  }),

  // ============ VIDEO COMPOSITION ROUTES ============
  composition: router({
    // Prepare composition data for a script
    prepare: protectedProcedure
      .input(z.object({ scriptId: z.number() }))
      .mutation(async ({ input }) => {
        const script = await db.getReelScriptById(input.scriptId);
        if (!script) throw new Error("Roteiro não encontrado");

        const slides = await db.getReelSlidesByScript(input.scriptId);
        
        // Check if all slides have videos
        const requiredSlides = ["hook", "slide1", "slide2", "slide3", "cta"];
        const missingVideos = requiredSlides.filter(
          type => !slides.find(s => s.slideType === type && s.videoUrl)
        );
        
        if (missingVideos.length > 0) {
          throw new Error(`Vídeos faltando para: ${missingVideos.join(", ")}`);
        }

        if (!script.audioUrl) {
          throw new Error("Narração não gerada. Gere o áudio primeiro.");
        }

        // Parse subtitles
        let subtitles: Array<{ word: string; startTime: number; endTime: number }> = [];
        if (script.subtitlesJson) {
          try {
            subtitles = typeof script.subtitlesJson === 'string' 
              ? JSON.parse(script.subtitlesJson) 
              : script.subtitlesJson as any;
          } catch {
            subtitles = [];
          }
        }

        // Build composition config
        const videos = slides
          .sort((a, b) => a.slideNumber - b.slideNumber)
          .map(s => ({
            slideNumber: s.slideNumber,
            slideType: s.slideType,
            videoUrl: s.videoUrl!,
            duration: s.duration,
            text: s.text || "",
          }));

        const { prepareComposition } = await import("./_core/videoComposition");
        
        const composition = prepareComposition({
          videos,
          audioUrl: script.audioUrl,
          subtitles,
          outputFormat: "mp4",
          resolution: { width: 1080, height: 1920 },
          subtitleStyle: {
            fontName: "Arial",
            fontSize: 48,
            primaryColor: "&H00FFFFFF",
            highlightColor: "&H005555FF",
            position: "bottom",
          },
        });

        return {
          success: true,
          manifest: composition.manifest,
          assSubtitles: composition.assSubtitles,
          estimatedDuration: composition.estimatedDuration,
        };
      }),

    // Create a generated reel record
    createReel: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        scriptId: z.number(),
        title: z.string(),
        videoUrl: z.string(),
        videoFileKey: z.string(),
        thumbnailUrl: z.string().optional(),
        duration: z.number(),
        resolution: z.string().default("1080x1920"),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createGeneratedReel({
          projectId: input.projectId,
          scriptId: input.scriptId,
          title: input.title,
          videoUrl: input.videoUrl,
          videoFileKey: input.videoFileKey,
          thumbnailUrl: input.thumbnailUrl || null,
          duration: input.duration,
          downloadCount: 0,
        });

        return { success: true, id };
      }),

    // Get composition status (for future async processing)
    getStatus: protectedProcedure
      .input(z.object({ reelId: z.number() }))
      .query(async ({ input }) => {
        const reel = await db.getGeneratedReelById(input.reelId);
        if (!reel) throw new Error("Reel não encontrado");

        return {
          id: reel.id,
          videoUrl: reel.videoUrl,
          duration: reel.duration,
          downloadCount: reel.downloadCount,
        };
      }),

    // Export Reel as MP4 using FFmpeg
    exportReel: protectedProcedure
      .input(z.object({ 
        scriptId: z.number(),
        subtitleStyle: z.enum(["tiktok", "youtube", "minimal"]).default("tiktok"),
      }))
      .mutation(async ({ input }) => {
        const script = await db.getReelScriptById(input.scriptId);
        if (!script) throw new Error("Roteiro não encontrado");

        const slides = await db.getReelSlidesByScript(input.scriptId);
        
        // Check if all slides have videos
        const requiredSlides = ["hook", "slide1", "slide2", "slide3", "cta"];
        const missingVideos = requiredSlides.filter(
          type => !slides.find(s => s.slideType === type && s.videoUrl)
        );
        
        if (missingVideos.length > 0) {
          throw new Error(`Vídeos faltando para: ${missingVideos.join(", ")}`);
        }

        // Parse subtitles
        let subtitles: Array<{ word: string; startTime: number; endTime: number }> = [];
        if (script.subtitlesJson) {
          try {
            subtitles = typeof script.subtitlesJson === 'string' 
              ? JSON.parse(script.subtitlesJson) 
              : script.subtitlesJson as any;
          } catch {
            subtitles = [];
          }
        }

        // Build video list
        const videos = slides
          .sort((a, b) => a.slideNumber - b.slideNumber)
          .map(s => ({
            slideNumber: s.slideNumber,
            slideType: s.slideType,
            videoUrl: s.videoUrl!,
            duration: s.duration,
          }));

        // Import FFmpeg service
        const { composeReel, cleanupTempFiles } = await import("./_core/ffmpegService");
        
        // Compose the reel
        const result = await composeReel({
          videos,
          audioUrl: script.audioUrl || null,
          subtitles,
          resolution: { width: 1080, height: 1920 },
          subtitleStyle: {
            fontName: "Arial",
            fontSize: 48,
            primaryColor: "&H00FFFFFF",
            highlightColor: input.subtitleStyle === "tiktok" ? "&H005555FF" : "&H00FFFFFF",
            position: "bottom",
          },
        });

        if (!result.success || !result.outputPath) {
          throw new Error(result.error || "Falha ao compor vídeo");
        }

        // Read the output file and upload to S3
        const fs = await import("fs");
        const videoBuffer = await fs.promises.readFile(result.outputPath);
        
        const { storagePut } = await import("./storage");
        const fileKey = `reels/${script.projectId}/${script.id}-${Date.now()}.mp4`;
        const { url } = await storagePut(fileKey, videoBuffer, "video/mp4");

        // Clean up temp files
        const path = await import("path");
        await cleanupTempFiles(path.dirname(result.outputPath));

        // Save to database
        const reelId = await db.createGeneratedReel({
          projectId: script.projectId,
          scriptId: script.id,
          title: script.title,
          videoUrl: url,
          videoFileKey: fileKey,
          duration: result.duration || script.totalDuration,
          fileSize: result.fileSize || null,
          downloadCount: 0,
        });

        return {
          success: true,
          reelId,
          videoUrl: url,
          duration: result.duration,
          fileSize: result.fileSize,
        };
      }),
  }),

  // ============ AI VIDEO GENERATION ROUTES ============
  videoGen: router({
    // Get status of all video providers
    getProvidersStatus: protectedProcedure.query(async () => {
      const { getProvidersStatus } = await import("./_core/videoGeneration");
      return getProvidersStatus();
    }),

    // Check if video generation is available
    isAvailable: protectedProcedure.query(async () => {
      const { isVideoGenerationAvailable } = await import("./_core/videoGeneration");
      return { available: isVideoGenerationAvailable() };
    }),

    // Generate video for a slide
    generateForSlide: protectedProcedure
      .input(z.object({
        scriptId: z.number(),
        slideType: z.enum(["hook", "slide1", "slide2", "slide3", "cta"]),
        prompt: z.string(),
        imageUrl: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { generateVideo } = await import("./_core/videoGeneration");
        const { storagePut } = await import("./storage");

        // Generate video
        const result = await generateVideo({
          prompt: input.prompt,
          imageUrl: input.imageUrl,
          duration: input.slideType === "hook" || input.slideType === "cta" ? 3 : 4,
          aspectRatio: "9:16",
        });

        // Download video and upload to our S3
        const videoResponse = await fetch(result.videoUrl);
        if (!videoResponse.ok) {
          throw new Error("Failed to download generated video");
        }
        const videoBuffer = Buffer.from(await videoResponse.arrayBuffer());

        // Upload to S3
        const fileKey = `reels/videos/${input.scriptId}/${input.slideType}/${Date.now()}.mp4`;
        const { url } = await storagePut(fileKey, videoBuffer, "video/mp4");

        // Save to database
        const slideNumber = {
          hook: 1,
          slide1: 2,
          slide2: 3,
          slide3: 4,
          cta: 5,
        }[input.slideType];

        // Check if slide exists
        const existingSlides = await db.getReelSlidesByScript(input.scriptId);
        const existingSlide = existingSlides.find(s => s.slideType === input.slideType);

        if (existingSlide) {
          await db.updateReelSlide(existingSlide.id, {
            videoUrl: url,
            videoFileKey: fileKey,
          });
        } else {
          await db.createReelSlides([{
            scriptId: input.scriptId,
            slideType: input.slideType,
            slideNumber,
            text: input.prompt,
            duration: result.duration,
            videoUrl: url,
            videoFileKey: fileKey,
          }]);
        }

        return {
          success: true,
          videoUrl: url,
          duration: result.duration,
          provider: result.provider,
          cost: result.cost,
        };
      }),

    // Generate all videos for a script
    generateAllForScript: protectedProcedure
      .input(z.object({
        scriptId: z.number(),
      }))
      .mutation(async ({ input }) => {
        const script = await db.getReelScriptById(input.scriptId);
        if (!script) throw new Error("Roteiro não encontrado");

        const { generateVideo } = await import("./_core/videoGeneration");
        const { storagePut } = await import("./storage");

        const slides = [
          { type: "hook" as const, text: script.hookText, number: 1, duration: 3 },
          { type: "slide1" as const, text: script.slide1Text, number: 2, duration: 4 },
          { type: "slide2" as const, text: script.slide2Text, number: 3, duration: 4 },
          { type: "slide3" as const, text: script.slide3Text, number: 4, duration: 4 },
          { type: "cta" as const, text: script.ctaText, number: 5, duration: 3 },
        ];

        const results = [];
        let totalCost = 0;

        for (const slide of slides) {
          if (!slide.text) continue;

          try {
            // Generate video
            const result = await generateVideo({
              prompt: slide.text,
              duration: slide.duration,
              aspectRatio: "9:16",
            });

            // Download and upload to S3
            const videoResponse = await fetch(result.videoUrl);
            const videoBuffer = Buffer.from(await videoResponse.arrayBuffer());
            const fileKey = `reels/videos/${input.scriptId}/${slide.type}/${Date.now()}.mp4`;
            const { url } = await storagePut(fileKey, videoBuffer, "video/mp4");

            // Save to database
            const existingSlides = await db.getReelSlidesByScript(input.scriptId);
            const existingSlide = existingSlides.find(s => s.slideType === slide.type);

            if (existingSlide) {
              await db.updateReelSlide(existingSlide.id, {
                videoUrl: url,
                videoFileKey: fileKey,
              });
            } else {
              await db.createReelSlides([{
                scriptId: input.scriptId,
                slideType: slide.type,
                slideNumber: slide.number,
                text: slide.text,
                duration: result.duration,
                videoUrl: url,
                videoFileKey: fileKey,
              }]);
            }

            results.push({
              slideType: slide.type,
              success: true,
              videoUrl: url,
              provider: result.provider,
              cost: result.cost,
            });

            totalCost += result.cost;

          } catch (error: any) {
            results.push({
              slideType: slide.type,
              success: false,
              error: error.message,
            });
          }
        }

        return {
          results,
          totalCost,
          successCount: results.filter(r => r.success).length,
          failCount: results.filter(r => !r.success).length,
        };
      }),

    // Generate slideshow (multiple images with effects) - FREE alternative
    generateSlideshow: protectedProcedure
      .input(z.object({
        scriptId: z.number(),
        slideType: z.enum(["hook", "slide1", "slide2", "slide3", "cta"]),
        text: z.string(),
        niche: z.string(),
        imageCount: z.number().min(2).max(4).default(3),
      }))
      .mutation(async ({ input }) => {
        const { generateSlideshow } = await import("./_core/slideshowGeneration");
        const { storagePut } = await import("./storage");

        const slideDuration = input.slideType === "hook" || input.slideType === "cta" ? 3 : 4;

        // Generate slideshow images
        const result = await generateSlideshow(
          input.text,
          input.slideType,
          input.niche,
          slideDuration,
          input.imageCount
        );

        // Save slideshow data to database
        const slideNumber = {
          hook: 1,
          slide1: 2,
          slide2: 3,
          slide3: 4,
          cta: 5,
        }[input.slideType];

        // Check if slide exists
        const existingSlides = await db.getReelSlidesByScript(input.scriptId);
        const existingSlide = existingSlides.find(s => s.slideType === input.slideType);

        // Store slideshow data as JSON
        const slideshowData = JSON.stringify(result.images);

        if (existingSlide) {
          await db.updateReelSlide(existingSlide.id, {
            text: input.text,
            duration: result.totalDuration,
            videoSource: "ai_generated" as const,
            subtitlesJson: slideshowData, // Reusing this field to store slideshow data
          });
        } else {
          await db.createReelSlides([{
            scriptId: input.scriptId,
            slideType: input.slideType,
            slideNumber,
            text: input.text,
            duration: result.totalDuration,
            videoSource: "ai_generated",
            subtitlesJson: slideshowData,
          }]);
        }

        return {
          success: true,
          images: result.images,
          totalDuration: result.totalDuration,
          cost: 0, // Free!
        };
      }),

    // Generate all slideshows for a script - FREE alternative
    generateAllSlideshows: protectedProcedure
      .input(z.object({
        scriptId: z.number(),
        niche: z.string(),
        imageCount: z.number().min(2).max(4).default(3),
      }))
      .mutation(async ({ input }) => {
        const script = await db.getReelScriptById(input.scriptId);
        if (!script) throw new Error("Roteiro não encontrado");

        const { generateSlideshow } = await import("./_core/slideshowGeneration");

        const slides = [
          { type: "hook" as const, text: script.hookText, number: 1, duration: 3 },
          { type: "slide1" as const, text: script.slide1Text, number: 2, duration: 4 },
          { type: "slide2" as const, text: script.slide2Text, number: 3, duration: 4 },
          { type: "slide3" as const, text: script.slide3Text, number: 4, duration: 4 },
          { type: "cta" as const, text: script.ctaText, number: 5, duration: 3 },
        ];

        const results = [];

        for (const slide of slides) {
          if (!slide.text) continue;

          try {
            const result = await generateSlideshow(
              slide.text,
              slide.type,
              input.niche,
              slide.duration,
              input.imageCount
            );

            // Save to database
            const existingSlides = await db.getReelSlidesByScript(input.scriptId);
            const existingSlide = existingSlides.find(s => s.slideType === slide.type);
            const slideshowData = JSON.stringify(result.images);

            if (existingSlide) {
              await db.updateReelSlide(existingSlide.id, {
                text: slide.text,
                duration: result.totalDuration,
                videoSource: "ai_generated" as const,
                subtitlesJson: slideshowData,
              });
            } else {
              await db.createReelSlides([{
                scriptId: input.scriptId,
                slideType: slide.type,
                slideNumber: slide.number,
                text: slide.text,
                duration: result.totalDuration,
                videoSource: "ai_generated",
                subtitlesJson: slideshowData,
              }]);
            }

            results.push({
              slideType: slide.type,
              success: true,
              images: result.images,
              totalDuration: result.totalDuration,
            });

          } catch (error: any) {
            results.push({
              slideType: slide.type,
              success: false,
              error: error.message,
            });
          }
        }

        return {
          results,
          successCount: results.filter(r => r.success).length,
          failCount: results.filter(r => !r.success).length,
          totalCost: 0, // Free!
        };
      }),
  }),

  // ============ CONTENT GENERATION ROUTES ============
  content: router({
    suggestTemplates: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        niche: z.string(),
        solution: z.string().optional(),
        pains: z.array(z.object({
          id: z.number(),
          name: z.string(),
          description: z.string(),
          category: z.enum(["common", "secondary", "unexplored"]),
          carousels: z.number(),
          reels: z.number(),
        })),
      }))
      .mutation(async ({ input }) => {
        const items: Array<{
          id: string;
          painId: number;
          painName: string;
          type: "carousel" | "reel";
          suggestedTemplate: string;
          selectedTemplate: string;
          index: number;
        }> = [];
        
        let index = 0;
        
        // Templates de carrossel por categoria de dor
        const carouselTemplatesByCategory = {
          common: ["problem_solution", "educational", "list"],
          secondary: ["before_after", "storytelling", "myths"],
          unexplored: ["comparative", "storytelling", "myths"],
        };
        
        // Templates de reel por categoria de dor
        const reelTemplatesByCategory = {
          common: ["problem_solution", "tutorial", "list"],
          secondary: ["before_after", "storytelling", "day_in_life"],
          unexplored: ["myths", "storytelling", "problem_solution"],
        };
        
        for (const pain of input.pains) {
          const carouselTemplates = carouselTemplatesByCategory[pain.category];
          const reelTemplates = reelTemplatesByCategory[pain.category];
          
          // Add carousels
          for (let i = 0; i < pain.carousels; i++) {
            const template = carouselTemplates[i % carouselTemplates.length];
            items.push({
              id: `carousel-${pain.id}-${i}`,
              painId: pain.id,
              painName: pain.name,
              type: "carousel",
              suggestedTemplate: template,
              selectedTemplate: template,
              index: index++,
            });
          }
          
          // Add reels
          for (let i = 0; i < pain.reels; i++) {
            const template = reelTemplates[i % reelTemplates.length];
            items.push({
              id: `reel-${pain.id}-${i}`,
              painId: pain.id,
              painName: pain.name,
              type: "reel",
              suggestedTemplate: template,
              selectedTemplate: template,
              index: index++,
            });
          }
        }
        
        return { items };
      }),

    generateFromTemplates: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        items: z.array(z.object({
          painId: z.number(),
          type: z.enum(["carousel", "reel"]),
          templateType: z.string(),
        })),
      }))
      .mutation(async ({ input }) => {
        // Get project and pains
        const project = await db.getProjectById(input.projectId);
        if (!project) throw new Error("Projeto não encontrado");
        
        const pains = await db.getPainsByProject(input.projectId);
        const painsMap = new Map(pains.map(p => [p.id, p]));
        
        // Group items by type
        const carouselItems = input.items.filter(i => i.type === "carousel");
        const reelItems = input.items.filter(i => i.type === "reel");
        
        // Generate carousels
        let carouselNumber = 1;
        for (const item of carouselItems) {
          const pain = painsMap.get(item.painId);
          if (!pain) continue;
          
          // Get template to determine slide count
          const template = CAROUSEL_TEMPLATES.find(t => t.id === item.templateType);
          const slideCount = template?.slideCount || 5;
          
          await db.createCarousels([{
            projectId: input.projectId,
            painId: item.painId,
            number: `C${String(carouselNumber++).padStart(3, "0")}`,
            templateType: item.templateType,
            slideCount: slideCount,
            status: "pending",
            isFinalized: 0,
            downloadCount: 0,
          }]);
        }
        
        // Generate reels
        let reelNumber = 1;
        for (const item of reelItems) {
          const pain = painsMap.get(item.painId);
          if (!pain) continue;
          
          await db.createReelScript({
            projectId: input.projectId,
            title: `Reel ${reelNumber} - ${pain.name}`,
            hookText: "",
            hookDuration: 3,
            slide1Text: "",
            slide1Duration: 4,
            slide2Text: "",
            slide2Duration: 4,
            slide3Text: "",
            slide3Duration: 4,
            ctaText: "",
            ctaDuration: 3,
            status: "draft",
          });
          reelNumber++;
        }
        
        // Update project status and totals
        await db.updateProject(input.projectId, {
          status: "texts",
          totalCarousels: carouselItems.length,
          totalReels: reelItems.length,
        });
        
        return { 
          success: true,
          carouselsCreated: carouselItems.length,
          reelsCreated: reelItems.length,
        };
      }),
  }),
  
  // Endpoint para análise de prompts necessários
  imageAnalysis: router({
    analyzePrompts: protectedProcedure
      .input(z.object({
        projectId: z.number(),
      }))
      .mutation(async ({ input }) => {
        // Get project, carousels and reels
        const project = await db.getProjectById(input.projectId);
        if (!project) throw new Error("Projeto não encontrado");
        
        const carousels = await db.getCarouselsByProject(input.projectId);
        const pains = await db.getPainsByProject(input.projectId);
        const painsMap = new Map(pains.map(p => [p.id, p]));
        
        // Collect all texts from carousels
        const carouselTexts = carousels.map(c => ({
          id: c.id,
          type: 'carousel' as const,
          pain: painsMap.get(c.painId || 0)?.name || '',
          templateType: c.templateType || 'educativo',
          texts: {
            gancho: c.hookText || '',
            slide1: c.slide1Text || '',
            slide2: c.slide2Text || '',
            msgSub: c.msgSubText || '',
            cta: c.ctaText || '',
          }
        }));
        
        // Use AI to analyze and suggest image prompts
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `Você é um especialista em criar prompts de imagem para conteúdo de redes sociais.
Analise os textos de carrosséis e sugira os tipos de imagens necessárias.

Agrupe imagens similares para otimizar a geração.
Para cada grupo, forneça:
- category: categoria da imagem (ex: "pessoa_frustrada", "pessoa_feliz", "produto", "antes_depois", "mockup_celular")
- prompt: prompt detalhado para gerar a imagem
- count: quantas imagens desse tipo são necessárias
- slideTypes: quais tipos de slide usarão essa imagem (GANCHO, SLIDE_1, SLIDE_2, MSG_SUB, CTA)
- description: descrição curta para o usuário entender o que é essa imagem`
            },
            {
              role: "user",
              content: `Nicho: ${project.niche}\nSolução: ${project.solution || 'Não especificada'}\n\nTextos dos carrosséis:\n${JSON.stringify(carouselTexts, null, 2)}\n\nAnalise e sugira os tipos de imagens necessárias, agrupando por similaridade.`
            }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "image_prompts_analysis",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  carouselPrompts: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        category: { type: "string" },
                        prompt: { type: "string" },
                        count: { type: "integer" },
                        slideTypes: { type: "array", items: { type: "string" } },
                        description: { type: "string" }
                      },
                      required: ["category", "prompt", "count", "slideTypes", "description"],
                      additionalProperties: false
                    }
                  },
                  reelPrompts: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        category: { type: "string" },
                        prompt: { type: "string" },
                        count: { type: "integer" },
                        slideTypes: { type: "array", items: { type: "string" } },
                        description: { type: "string" }
                      },
                      required: ["category", "prompt", "count", "slideTypes", "description"],
                      additionalProperties: false
                    }
                  },
                  totalCarouselImages: { type: "integer" },
                  totalReelImages: { type: "integer" }
                },
                required: ["carouselPrompts", "reelPrompts", "totalCarouselImages", "totalReelImages"],
                additionalProperties: false
              }
            }
          }
        });
        
        if (!response || !response.choices || response.choices.length === 0) {
          throw new Error("Resposta da IA vazia - tente novamente");
        }
        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error("Falha ao analisar prompts - conteúdo inválido");
        
        const analysis = JSON.parse(content) as {
          carouselPrompts: Array<{
            category: string;
            prompt: string;
            count: number;
            slideTypes: string[];
            description: string;
          }>;
          reelPrompts: Array<{
            category: string;
            prompt: string;
            count: number;
            slideTypes: string[];
            description: string;
          }>;
          totalCarouselImages: number;
          totalReelImages: number;
        };
        
        return {
          projectId: input.projectId,
          niche: project.niche,
          solution: project.solution,
          carouselCount: carousels.length,
          ...analysis
        };
      }),
  }),

  // ============ TEMPLATE ROUTES ============
  template: router({
    // List all carousel templates
    listCarouselTemplates: protectedProcedure.query(async () => {
      // Seed default templates if needed
      await db.seedDefaultCarouselTemplates();
      return db.getCarouselTemplates();
    }),

    // Get carousel template by ID
    getCarouselTemplate: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getCarouselTemplateById(input.id);
      }),

    // Get carousel template by slug
    getCarouselTemplateBySlug: protectedProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        return db.getCarouselTemplateBySlug(input.slug);
      }),

    // List all reel templates
    listReelTemplates: protectedProcedure.query(async () => {
      await db.seedDefaultReelTemplates();
      return db.getReelTemplates();
    }),

    // Get reel template by ID
    getReelTemplate: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getReelTemplateById(input.id);
      }),

    // Get project image types
    getProjectImageTypes: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return db.getProjectImageTypes(input.projectId);
      }),

    // Save project image types (from AI analysis)
    saveProjectImageTypes: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        types: z.array(z.object({
          category: z.string(),
          description: z.string().optional(),
          prompt: z.string().optional(),
          minQuantity: z.number().default(5),
          forSlideTypes: z.array(z.string()).optional(),
          isAiGenerated: z.number().default(1),
        })),
      }))
      .mutation(async ({ input }) => {
        const typesToSave = input.types.map(t => ({
          projectId: input.projectId,
          category: t.category,
          description: t.description || null,
          prompt: t.prompt || null,
          minQuantity: t.minQuantity,
          forSlideTypes: t.forSlideTypes ? JSON.stringify(t.forSlideTypes) : null,
          isAiGenerated: t.isAiGenerated,
        }));
        
        await db.saveProjectImageTypes(input.projectId, typesToSave as any);
        return { success: true, count: typesToSave.length };
      }),

    // Add custom image type
    addProjectImageType: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        category: z.string(),
        description: z.string().optional(),
        prompt: z.string().optional(),
        minQuantity: z.number().default(5),
        forSlideTypes: z.array(z.string()).optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createProjectImageType({
          projectId: input.projectId,
          category: input.category,
          description: input.description || null,
          prompt: input.prompt || null,
          minQuantity: input.minQuantity,
          forSlideTypes: input.forSlideTypes ? JSON.stringify(input.forSlideTypes) : null,
          isAiGenerated: 0,
        });
        return { success: true, id };
      }),

    // Get template prompts for a project/template
    getTemplatePrompts: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        templateType: z.string(),
      }))
      .query(async ({ input }) => {
        return db.getTemplatePrompts(input.projectId, input.templateType);
      }),

    // Get single template prompt
    getTemplatePrompt: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        templateType: z.string(),
        slideType: z.string(),
      }))
      .query(async ({ input }) => {
        return db.getTemplatePrompt(input.projectId, input.templateType, input.slideType);
      }),

    // Save template prompt
    saveTemplatePrompt: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        templateType: z.string(),
        slideType: z.string(),
        prompt: z.string(),
      }))
      .mutation(async ({ input }) => {
        await db.saveTemplatePrompt(input.projectId, input.templateType, input.slideType, input.prompt);
        return { success: true };
      }),
  }),

  // ============ IMAGE DELETE ROUTE ============
  imageDelete: router({
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteImage(input.id);
        return { success: true };
      }),
  }),

  // ============ STYLE PRESETS ROUTE ============
  stylePreset: router({
    // List all presets for the current user
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getStylePresetsByUser(ctx.user.id);
    }),

    // Get a single preset by ID
    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getStylePresetById(input.id);
      }),

    // Create a new preset
    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        styleConfig: z.any(),
        isDefault: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // If setting as default, unset other defaults first
        if (input.isDefault) {
          await db.unsetDefaultStylePresets(ctx.user.id);
        }
        const id = await db.createStylePreset({
          userId: ctx.user.id,
          name: input.name,
          description: input.description || null,
          styleConfig: input.styleConfig,
          isDefault: input.isDefault || 0,
          usageCount: 0,
        });
        return { id };
      }),

    // Update a preset
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        styleConfig: z.any().optional(),
        isDefault: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // If setting as default, unset other defaults first
        if (input.isDefault) {
          await db.unsetDefaultStylePresets(ctx.user.id);
        }
        await db.updateStylePreset(input.id, {
          name: input.name,
          description: input.description,
          styleConfig: input.styleConfig,
          isDefault: input.isDefault,
        });
        return { success: true };
      }),

    // Delete a preset
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteStylePreset(input.id);
        return { success: true };
      }),

    // Increment usage count
    incrementUsage: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.incrementStylePresetUsage(input.id);
        return { success: true };
      }),

    // Get default preset for user
    getDefault: protectedProcedure.query(async ({ ctx }) => {
      return db.getDefaultStylePreset(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;