/**
 * Templates de Carrossel - Diferentes estruturas para diversos tipos de conteúdo
 */

export interface CarouselTemplate {
  id: string;
  name: string;
  description: string;
  icon: string; // emoji
  slideCount: number;
  structure: {
    hook: string;
    slides: string[];
    cta: string;
  };
  promptInstructions: string;
  exampleNiches: string[];
}

export const CAROUSEL_TEMPLATES: CarouselTemplate[] = [
  {
    id: "educational",
    name: "Carrossel Educativo",
    description: "Ensina algo em passos claros e práticos",
    icon: "📚",
    slideCount: 5,
    structure: {
      hook: "Pergunta ou afirmação que desperta curiosidade sobre o tema",
      slides: [
        "Passo 1 ou conceito inicial",
        "Passo 2 ou desenvolvimento",
        "Passo 3 ou aprofundamento",
      ],
      cta: "Chamada para ação + benefício de aplicar o conhecimento",
    },
    promptInstructions: `Crie um carrossel educativo que ensine algo valioso.
- GANCHO: Pergunta intrigante ou promessa de aprendizado
- SLIDES: Cada slide = 1 passo ou conceito (use números ou emojis)
- CTA: Incentive a aplicar o conhecimento e seguir para mais`,
    exampleNiches: ["Finanças", "Saúde", "Produtividade", "Marketing"],
  },
  {
    id: "list",
    name: "Carrossel Lista",
    description: "Top X, erros comuns, dicas essenciais",
    icon: "📝",
    slideCount: 5,
    structure: {
      hook: "Número + tema (ex: '5 erros que estão sabotando seu...')",
      slides: [
        "Item 1 da lista com explicação breve",
        "Item 2 da lista com explicação breve",
        "Item 3 da lista com explicação breve",
      ],
      cta: "Qual item mais te surpreendeu? Comente! + CTA",
    },
    promptInstructions: `Crie um carrossel de lista numerada.
- GANCHO: Use número específico (3, 5, 7) + tema impactante
- SLIDES: Cada slide = 1 item da lista (numere claramente)
- CTA: Pergunte qual item mais impactou + incentive engajamento`,
    exampleNiches: ["Lifestyle", "Negócios", "Relacionamentos", "Fitness"],
  },
  {
    id: "storytelling",
    name: "Carrossel Storytelling",
    description: "Conta uma história envolvente com começo, meio e fim",
    icon: "📖",
    slideCount: 5,
    structure: {
      hook: "Início da história que prende atenção",
      slides: [
        "Desenvolvimento da história - conflito ou desafio",
        "Ponto de virada ou descoberta",
        "Resolução ou transformação",
      ],
      cta: "Lição aprendida + conexão com o público",
    },
    promptInstructions: `Crie um carrossel narrativo que conte uma história.
- GANCHO: Comece no meio da ação ou com frase impactante
- SLIDES: Desenvolva a história com tensão e emoção
- CTA: Conecte a história com a vida do leitor`,
    exampleNiches: ["Empreendedorismo", "Superação", "Carreira", "Vida pessoal"],
  },
  {
    id: "before_after",
    name: "Carrossel Antes/Depois",
    description: "Mostra transformação ou evolução",
    icon: "🔄",
    slideCount: 5,
    structure: {
      hook: "Apresenta a transformação de forma impactante",
      slides: [
        "ANTES: Situação inicial, problemas, dores",
        "O QUE MUDOU: Ação ou método utilizado",
        "DEPOIS: Resultados, benefícios, nova realidade",
      ],
      cta: "Você também pode ter essa transformação + CTA",
    },
    promptInstructions: `Crie um carrossel de transformação.
- GANCHO: Mostre o contraste antes/depois de forma impactante
- SLIDES: Detalhe a jornada de transformação
- CTA: Mostre que o leitor também pode conseguir`,
    exampleNiches: ["Emagrecimento", "Finanças", "Carreira", "Estética"],
  },
  {
    id: "myths",
    name: "Carrossel Mitos vs Verdades",
    description: "Desmistifica crenças populares",
    icon: "🔍",
    slideCount: 5,
    structure: {
      hook: "Revela que algo que todos acreditam está errado",
      slides: [
        "MITO 1 ❌ vs VERDADE ✅",
        "MITO 2 ❌ vs VERDADE ✅",
        "MITO 3 ❌ vs VERDADE ✅",
      ],
      cta: "Qual mito mais te surpreendeu? + CTA",
    },
    promptInstructions: `Crie um carrossel que derrube mitos.
- GANCHO: Afirme que algo popular está errado
- SLIDES: Cada slide = 1 mito derrubado com a verdade
- CTA: Engaje perguntando qual mito mais surpreendeu`,
    exampleNiches: ["Nutrição", "Investimentos", "Skincare", "Treino"],
  },
  {
    id: "problem_solution",
    name: "Carrossel Problema/Solução",
    description: "Apresenta uma dor e oferece a solução",
    icon: "💡",
    slideCount: 5,
    structure: {
      hook: "Identifica uma dor comum do público",
      slides: [
        "Aprofunda o problema e suas consequências",
        "Apresenta a solução ou método",
        "Mostra como aplicar a solução",
      ],
      cta: "Comece agora + oferta ou próximo passo",
    },
    promptInstructions: `Crie um carrossel que resolve um problema.
- GANCHO: Toque na dor do público de forma empática
- SLIDES: Mostre que entende o problema e apresente a solução
- CTA: Ofereça o próximo passo claro`,
    exampleNiches: ["Saúde", "Produtividade", "Relacionamentos", "Negócios"],
  },
  {
    id: "comparative",
    name: "Carrossel Comparativo",
    description: "Compara duas opções, métodos ou abordagens",
    icon: "⚖️",
    slideCount: 5,
    structure: {
      hook: "Apresenta as duas opções a serem comparadas",
      slides: [
        "Opção A: características, prós e contras",
        "Opção B: características, prós e contras",
        "Comparação direta: qual escolher e quando",
      ],
      cta: "Qual você prefere? Comente! + CTA",
    },
    promptInstructions: `Crie um carrossel comparativo.
- GANCHO: Apresente o dilema entre duas opções
- SLIDES: Compare de forma justa e informativa
- CTA: Pergunte a preferência do público`,
    exampleNiches: ["Tecnologia", "Investimentos", "Dietas", "Ferramentas"],
  },
];

export function getCarouselTemplate(templateId: string): CarouselTemplate | undefined {
  return CAROUSEL_TEMPLATES.find(t => t.id === templateId);
}

export function getCarouselTemplateIds(): string[] {
  return CAROUSEL_TEMPLATES.map(t => t.id);
}
