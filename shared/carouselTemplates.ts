/**
 * Templates de Carrossel - Diferentes estruturas para diversos tipos de conteúdo
 * Cada template tem número de slides específico e estrutura própria
 */

export interface SlideDefinition {
  type: string; // ex: "hook", "slide", "cta", "before", "after", etc.
  label: string; // ex: "Gancho", "Slide 1", "CTA"
  description: string; // Descrição do que deve conter
  imageType: string; // Tipo de imagem necessária (para upload)
}

export interface CarouselTemplate {
  id: string;
  name: string;
  description: string;
  icon: string; // emoji
  slideCount: number;
  slides: SlideDefinition[];
  promptInstructions: string;
  exampleNiches: string[];
}

// Templates específicos do Modo Rápido
export const FAST_MODE_TEMPLATES: CarouselTemplate[] = [
  {
    id: "standard",
    name: "Template Padrão",
    description: "5 slides com estrutura completa para máximo engajamento",
    icon: "📱",
    slideCount: 5,
    slides: [
      { type: "hook", label: "Gancho", description: "Frase de impacto que mostra a dor vivida", imageType: "impacto" },
      { type: "slide1", label: "Slide 1", description: "O problema/erro que a pessoa comete", imageType: "problema" },
      { type: "slide2", label: "Slide 2", description: "A solução/virada descoberta", imageType: "solucao" },
      { type: "msgSub", label: "Msg Sub", description: "Mensagem subliminar sobre o produto", imageType: "subliminar" },
      { type: "cta", label: "CTA", description: "Pergunta de engajamento", imageType: "cta" },
    ],
    promptInstructions: `Crie um carrossel de 5 slides no formato padrão:
- GANCHO: Frase de impacto mostrando a dor (1ª pessoa)
- SLIDE 1: O problema/erro que a pessoa comete
- SLIDE 2: A solução/virada descoberta
- MSG SUB: Mensagem subliminar sobre o produto/solução
- CTA: Pergunta de engajamento para gerar comentários`,
    exampleNiches: ["Emagrecimento", "Finanças", "Saúde", "Produtividade"],
  },
  {
    id: "before_after",
    name: "Antes e Depois",
    description: "3 slides de transformação com alto impacto visual",
    icon: "🔄",
    slideCount: 3,
    slides: [
      { type: "hook", label: "Gancho (Antes)", description: "Situação inicial, a dor vivida", imageType: "antes" },
      { type: "transformation", label: "Transformação", description: "O processo de mudança, o que fez a diferença", imageType: "transformacao" },
      { type: "result", label: "Resultado (Depois)", description: "O resultado final, a nova realidade", imageType: "depois" },
    ],
    promptInstructions: `Crie um carrossel de 3 slides no formato Antes e Depois:
- GANCHO (ANTES): Mostre a situação inicial, a dor vivida (1ª pessoa)
- TRANSFORMAÇÃO: O que mudou, o processo, a descoberta
- RESULTADO (DEPOIS): O resultado alcançado, a nova realidade

IMPORTANTE: Use linguagem emocional e de transformação.`,
    exampleNiches: ["Emagrecimento", "Estética", "Finanças", "Carreira"],
  },
];

export const CAROUSEL_TEMPLATES: CarouselTemplate[] = [
  {
    id: "educational",
    name: "Carrossel Educativo",
    description: "Ensina algo em passos claros e práticos",
    icon: "📚",
    slideCount: 5,
    slides: [
      { type: "hook", label: "Gancho", description: "Pergunta ou afirmação que desperta curiosidade", imageType: "impacto" },
      { type: "step1", label: "Passo 1", description: "Primeiro passo ou conceito inicial", imageType: "tutorial" },
      { type: "step2", label: "Passo 2", description: "Segundo passo ou desenvolvimento", imageType: "tutorial" },
      { type: "step3", label: "Passo 3", description: "Terceiro passo ou aprofundamento", imageType: "tutorial" },
      { type: "cta", label: "CTA", description: "Chamada para ação + benefício", imageType: "cta" },
    ],
    promptInstructions: `Crie um carrossel educativo que ensine algo valioso.
- GANCHO: Pergunta intrigante ou promessa de aprendizado
- PASSOS: Cada slide = 1 passo numerado (use emojis de números)
- CTA: Incentive a aplicar o conhecimento e seguir para mais`,
    exampleNiches: ["Finanças", "Saúde", "Produtividade", "Marketing"],
  },
  {
    id: "list",
    name: "Carrossel Lista (Top 5)",
    description: "Top 5 erros, dicas, ou itens essenciais",
    icon: "📝",
    slideCount: 7,
    slides: [
      { type: "hook", label: "Capa", description: "Título impactante: '5 erros que...' ou 'Top 5...'", imageType: "impacto" },
      { type: "item1", label: "Item 1", description: "Primeiro item da lista com explicação", imageType: "lista" },
      { type: "item2", label: "Item 2", description: "Segundo item da lista com explicação", imageType: "lista" },
      { type: "item3", label: "Item 3", description: "Terceiro item da lista com explicação", imageType: "lista" },
      { type: "item4", label: "Item 4", description: "Quarto item da lista com explicação", imageType: "lista" },
      { type: "item5", label: "Item 5", description: "Quinto item da lista com explicação", imageType: "lista" },
      { type: "cta", label: "CTA", description: "Qual item mais te surpreendeu? + CTA", imageType: "cta" },
    ],
    promptInstructions: `Crie um carrossel de lista com 5 itens.
- CAPA: Use número específico (5) + tema impactante
- ITENS: Cada slide = 1 item numerado (1️⃣, 2️⃣, etc.)
- CTA: Pergunte qual item mais impactou + incentive engajamento`,
    exampleNiches: ["Lifestyle", "Negócios", "Relacionamentos", "Fitness"],
  },
  {
    id: "storytelling",
    name: "Carrossel Storytelling",
    description: "Conta uma história envolvente com começo, meio e fim",
    icon: "📖",
    slideCount: 6,
    slides: [
      { type: "hook", label: "Início", description: "Começo da história que prende atenção", imageType: "storytelling" },
      { type: "dev1", label: "Desenvolvimento 1", description: "Contexto e apresentação do conflito", imageType: "storytelling" },
      { type: "dev2", label: "Desenvolvimento 2", description: "Aprofundamento do desafio", imageType: "storytelling" },
      { type: "turning", label: "Virada", description: "Ponto de virada ou descoberta", imageType: "storytelling" },
      { type: "climax", label: "Clímax", description: "Resolução ou transformação", imageType: "storytelling" },
      { type: "cta", label: "Lição", description: "Lição aprendida + conexão com o público", imageType: "cta" },
    ],
    promptInstructions: `Crie um carrossel narrativo que conte uma história.
- INÍCIO: Comece no meio da ação ou com frase impactante
- DESENVOLVIMENTO: Construa tensão e emoção progressivamente
- VIRADA: Mostre o momento de mudança
- LIÇÃO: Conecte a história com a vida do leitor`,
    exampleNiches: ["Empreendedorismo", "Superação", "Carreira", "Vida pessoal"],
  },
  {
    id: "before_after",
    name: "Carrossel Antes/Depois",
    description: "Mostra transformação ou evolução",
    icon: "🔄",
    slideCount: 4,
    slides: [
      { type: "hook", label: "Gancho", description: "Apresenta a transformação de forma impactante", imageType: "impacto" },
      { type: "before", label: "Antes", description: "Situação inicial, problemas, dores", imageType: "antes" },
      { type: "after", label: "Depois", description: "Resultados, benefícios, nova realidade", imageType: "depois" },
      { type: "cta", label: "CTA", description: "Você também pode ter essa transformação", imageType: "cta" },
    ],
    promptInstructions: `Crie um carrossel de transformação antes/depois.
- GANCHO: Mostre o contraste de forma impactante
- ANTES: Detalhe a situação problemática
- DEPOIS: Mostre os resultados alcançados
- CTA: Mostre que o leitor também pode conseguir`,
    exampleNiches: ["Emagrecimento", "Finanças", "Carreira", "Estética"],
  },
  {
    id: "myths",
    name: "Carrossel Mitos vs Verdades",
    description: "Desmistifica crenças populares",
    icon: "🔍",
    slideCount: 5,
    slides: [
      { type: "hook", label: "Gancho", description: "Revela que algo que todos acreditam está errado", imageType: "impacto" },
      { type: "myth1", label: "Mito 1", description: "❌ Mito comum vs ✅ Verdade", imageType: "mito" },
      { type: "myth2", label: "Mito 2", description: "❌ Mito comum vs ✅ Verdade", imageType: "mito" },
      { type: "myth3", label: "Mito 3", description: "❌ Mito comum vs ✅ Verdade", imageType: "mito" },
      { type: "cta", label: "CTA", description: "Qual mito mais te surpreendeu? + CTA", imageType: "cta" },
    ],
    promptInstructions: `Crie um carrossel que derrube mitos.
- GANCHO: Afirme que algo popular está errado
- MITOS: Cada slide = 1 mito ❌ derrubado com a verdade ✅
- CTA: Engaje perguntando qual mito mais surpreendeu`,
    exampleNiches: ["Nutrição", "Investimentos", "Skincare", "Treino"],
  },
  {
    id: "problem_solution",
    name: "Carrossel Problema/Solução",
    description: "Apresenta uma dor e oferece a solução",
    icon: "💡",
    slideCount: 5,
    slides: [
      { type: "hook", label: "Problema", description: "Identifica uma dor comum do público", imageType: "problema" },
      { type: "pain", label: "Agravamento", description: "Aprofunda o problema e suas consequências", imageType: "problema" },
      { type: "solution", label: "Solução", description: "Apresenta a solução ou método", imageType: "solucao" },
      { type: "benefit", label: "Benefício", description: "Mostra os benefícios de aplicar a solução", imageType: "beneficio" },
      { type: "cta", label: "CTA", description: "Comece agora + oferta ou próximo passo", imageType: "cta" },
    ],
    promptInstructions: `Crie um carrossel que resolve um problema.
- PROBLEMA: Toque na dor do público de forma empática
- AGRAVAMENTO: Mostre as consequências de não resolver
- SOLUÇÃO: Apresente a solução de forma clara
- BENEFÍCIO: Mostre os resultados de aplicar
- CTA: Ofereça o próximo passo claro`,
    exampleNiches: ["Saúde", "Produtividade", "Relacionamentos", "Negócios"],
  },
  {
    id: "comparative",
    name: "Carrossel Comparativo",
    description: "Compara duas opções, métodos ou abordagens",
    icon: "⚖️",
    slideCount: 5,
    slides: [
      { type: "hook", label: "Introdução", description: "Apresenta as duas opções a serem comparadas", imageType: "impacto" },
      { type: "optionA", label: "Opção A", description: "Características, prós e contras da opção A", imageType: "comparativo" },
      { type: "optionB", label: "Opção B", description: "Características, prós e contras da opção B", imageType: "comparativo" },
      { type: "winner", label: "Veredito", description: "Comparação direta: qual escolher e quando", imageType: "comparativo" },
      { type: "cta", label: "CTA", description: "Qual você prefere? Comente! + CTA", imageType: "cta" },
    ],
    promptInstructions: `Crie um carrossel comparativo.
- INTRODUÇÃO: Apresente o dilema entre duas opções
- OPÇÕES: Compare de forma justa e informativa
- VEREDITO: Dê sua recomendação baseada em contexto
- CTA: Pergunte a preferência do público`,
    exampleNiches: ["Tecnologia", "Investimentos", "Dietas", "Ferramentas"],
  },
];

export function getCarouselTemplate(templateId: string): CarouselTemplate | undefined {
  // Primeiro busca nos templates do modo rápido
  const fastTemplate = FAST_MODE_TEMPLATES.find(t => t.id === templateId);
  if (fastTemplate) return fastTemplate;
  // Depois busca nos templates gerais
  return CAROUSEL_TEMPLATES.find(t => t.id === templateId);
}

export function getFastModeTemplate(templateId: string): CarouselTemplate | undefined {
  return FAST_MODE_TEMPLATES.find(t => t.id === templateId);
}

export function isFastModeTemplate(templateId: string): boolean {
  return FAST_MODE_TEMPLATES.some(t => t.id === templateId);
}

export function getCarouselTemplateIds(): string[] {
  return CAROUSEL_TEMPLATES.map(t => t.id);
}

export function getSlideLabels(templateId: string): string[] {
  const template = getCarouselTemplate(templateId);
  if (!template) return ["Gancho", "Slide 1", "Slide 2", "Msg Sub", "CTA"];
  return template.slides.map(s => s.label);
}

export function getSlideCount(templateId: string): number {
  const template = getCarouselTemplate(templateId);
  return template?.slideCount || 5;
}
