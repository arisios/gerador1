/**
 * Reel Templates - Pre-defined structures for different types of content
 * 
 * Each template defines the structure, timing, and prompts for generating
 * scripts tailored to specific content formats.
 */

export interface ReelTemplate {
  id: string;
  name: string;
  description: string;
  icon: string; // Lucide icon name
  category: "educational" | "entertainment" | "marketing" | "storytelling";
  structure: {
    hook: {
      duration: number;
      prompt: string;
      tips: string[];
    };
    slides: Array<{
      name: string;
      duration: number;
      prompt: string;
      tips: string[];
    }>;
    cta: {
      duration: number;
      prompt: string;
      tips: string[];
    };
  };
  totalDuration: number;
  exampleNiches: string[];
}

export const REEL_TEMPLATES: ReelTemplate[] = [
  {
    id: "tutorial",
    name: "Tutorial Rápido",
    description: "Ensine algo em passos simples e diretos",
    icon: "GraduationCap",
    category: "educational",
    structure: {
      hook: {
        duration: 3,
        prompt: "Crie um gancho que prometa ensinar algo valioso em segundos. Use 'Aprenda a...' ou 'Como fazer...'",
        tips: [
          "Prometa um resultado específico",
          "Use números quando possível",
          "Crie urgência ou curiosidade",
        ],
      },
      slides: [
        {
          name: "Passo 1",
          duration: 4,
          prompt: "Explique o primeiro passo de forma clara e visual",
          tips: ["Use verbos de ação", "Seja específico", "Mostre o que fazer"],
        },
        {
          name: "Passo 2",
          duration: 4,
          prompt: "Explique o segundo passo, conectando com o anterior",
          tips: ["Faça transição suave", "Mantenha o ritmo", "Adicione uma dica extra"],
        },
        {
          name: "Resultado",
          duration: 4,
          prompt: "Mostre o resultado final ou benefício de seguir os passos",
          tips: ["Destaque a transformação", "Reforce o valor", "Crie satisfação"],
        },
      ],
      cta: {
        duration: 3,
        prompt: "Convide a seguir para mais tutoriais ou salvar o post",
        tips: ["Seja direto", "Ofereça mais valor", "Use urgência leve"],
      },
    },
    totalDuration: 18,
    exampleNiches: ["Culinária", "Maquiagem", "Fitness", "Tecnologia", "DIY"],
  },
  {
    id: "before_after",
    name: "Antes e Depois",
    description: "Mostre uma transformação impactante",
    icon: "ArrowRightLeft",
    category: "marketing",
    structure: {
      hook: {
        duration: 3,
        prompt: "Crie um gancho que gere curiosidade sobre a transformação. Use 'Olha o que aconteceu...' ou 'De X para Y'",
        tips: [
          "Mostre o contraste",
          "Crie expectativa",
          "Use emoção",
        ],
      },
      slides: [
        {
          name: "Antes (Problema)",
          duration: 4,
          prompt: "Descreva a situação inicial, o problema ou dor",
          tips: ["Seja relatable", "Mostre a frustração", "Conecte com a audiência"],
        },
        {
          name: "A Mudança",
          duration: 4,
          prompt: "Explique o que foi feito para mudar, a solução aplicada",
          tips: ["Seja específico", "Mostre o processo", "Crie credibilidade"],
        },
        {
          name: "Depois (Resultado)",
          duration: 4,
          prompt: "Mostre o resultado final, a transformação completa",
          tips: ["Destaque o impacto", "Use números se possível", "Crie desejo"],
        },
      ],
      cta: {
        duration: 3,
        prompt: "Convide a experimentar a mesma transformação",
        tips: ["Ofereça o caminho", "Crie urgência", "Seja inspirador"],
      },
    },
    totalDuration: 18,
    exampleNiches: ["Emagrecimento", "Skincare", "Decoração", "Finanças", "Carreira"],
  },
  {
    id: "list",
    name: "Top 3 / Lista",
    description: "Apresente uma lista de dicas, erros ou segredos",
    icon: "ListOrdered",
    category: "educational",
    structure: {
      hook: {
        duration: 3,
        prompt: "Crie um gancho que prometa revelar uma lista valiosa. Use 'Os 3 erros que...' ou '3 segredos para...'",
        tips: [
          "Use números ímpares (3, 5, 7)",
          "Prometa valor específico",
          "Crie curiosidade",
        ],
      },
      slides: [
        {
          name: "Item 1",
          duration: 4,
          prompt: "Apresente o primeiro item da lista com explicação breve",
          tips: ["Comece com o mais impactante", "Seja conciso", "Dê exemplo prático"],
        },
        {
          name: "Item 2",
          duration: 4,
          prompt: "Apresente o segundo item, mantendo o ritmo",
          tips: ["Varie o formato", "Conecte com o anterior", "Mantenha engajamento"],
        },
        {
          name: "Item 3",
          duration: 4,
          prompt: "Apresente o terceiro item, o mais valioso ou surpreendente",
          tips: ["Guarde o melhor pro final", "Crie 'aha moment'", "Seja memorável"],
        },
      ],
      cta: {
        duration: 3,
        prompt: "Convide a salvar o post ou seguir para mais listas",
        tips: ["Reforce o valor", "Crie FOMO", "Seja direto"],
      },
    },
    totalDuration: 18,
    exampleNiches: ["Produtividade", "Marketing", "Relacionamentos", "Saúde", "Negócios"],
  },
  {
    id: "storytelling",
    name: "Mini História",
    description: "Conte uma história envolvente com começo, meio e fim",
    icon: "BookOpen",
    category: "storytelling",
    structure: {
      hook: {
        duration: 3,
        prompt: "Crie um gancho que inicie a história de forma intrigante. Use 'Isso aconteceu quando...' ou 'Eu nunca imaginei que...'",
        tips: [
          "Comece no meio da ação",
          "Crie mistério",
          "Use emoção forte",
        ],
      },
      slides: [
        {
          name: "Contexto",
          duration: 4,
          prompt: "Estabeleça o cenário e apresente o personagem/situação",
          tips: ["Seja visual", "Crie empatia", "Mantenha ritmo"],
        },
        {
          name: "Conflito",
          duration: 4,
          prompt: "Apresente o problema, desafio ou virada da história",
          tips: ["Aumente a tensão", "Mostre vulnerabilidade", "Crie suspense"],
        },
        {
          name: "Resolução",
          duration: 4,
          prompt: "Mostre como a história se resolveu e a lição aprendida",
          tips: ["Entregue satisfação", "Compartilhe aprendizado", "Seja autêntico"],
        },
      ],
      cta: {
        duration: 3,
        prompt: "Convide a compartilhar histórias semelhantes ou seguir para mais",
        tips: ["Crie conexão", "Peça interação", "Seja genuíno"],
      },
    },
    totalDuration: 18,
    exampleNiches: ["Desenvolvimento Pessoal", "Empreendedorismo", "Viagens", "Lifestyle", "Motivação"],
  },
  {
    id: "problem_solution",
    name: "Problema e Solução",
    description: "Apresente um problema comum e sua solução",
    icon: "Lightbulb",
    category: "marketing",
    structure: {
      hook: {
        duration: 3,
        prompt: "Crie um gancho que identifique um problema comum. Use 'Você também sofre com...' ou 'Cansado de...'",
        tips: [
          "Toque na dor",
          "Seja específico",
          "Crie identificação",
        ],
      },
      slides: [
        {
          name: "O Problema",
          duration: 4,
          prompt: "Aprofunde o problema, mostrando suas consequências",
          tips: ["Agite a dor", "Mostre impacto", "Crie urgência"],
        },
        {
          name: "Por que acontece",
          duration: 4,
          prompt: "Explique a causa raiz do problema",
          tips: ["Eduque", "Mostre expertise", "Crie confiança"],
        },
        {
          name: "A Solução",
          duration: 4,
          prompt: "Apresente a solução de forma clara e acessível",
          tips: ["Seja prático", "Mostre benefícios", "Crie desejo"],
        },
      ],
      cta: {
        duration: 3,
        prompt: "Convide a experimentar a solução ou saber mais",
        tips: ["Ofereça próximo passo", "Crie urgência", "Seja direto"],
      },
    },
    totalDuration: 18,
    exampleNiches: ["SaaS", "Consultoria", "Coaching", "Produtos", "Serviços"],
  },
  {
    id: "myth_buster",
    name: "Derrubando Mitos",
    description: "Desminta crenças populares erradas",
    icon: "ShieldX",
    category: "educational",
    structure: {
      hook: {
        duration: 3,
        prompt: "Crie um gancho que desafie uma crença comum. Use 'Isso que te contaram é mentira' ou 'Pare de acreditar nisso'",
        tips: [
          "Seja polêmico (com cuidado)",
          "Desafie o senso comum",
          "Crie curiosidade",
        ],
      },
      slides: [
        {
          name: "O Mito",
          duration: 4,
          prompt: "Apresente a crença popular que será desmentida",
          tips: ["Cite a fonte comum", "Mostre como é difundido", "Crie tensão"],
        },
        {
          name: "A Verdade",
          duration: 4,
          prompt: "Revele a verdade com evidências ou lógica",
          tips: ["Use dados se possível", "Seja convincente", "Mostre expertise"],
        },
        {
          name: "O que fazer",
          duration: 4,
          prompt: "Explique o que a pessoa deve fazer com essa nova informação",
          tips: ["Dê ação prática", "Mostre benefício", "Crie valor"],
        },
      ],
      cta: {
        duration: 3,
        prompt: "Convide a compartilhar com quem ainda acredita no mito",
        tips: ["Crie missão", "Peça compartilhamento", "Seja provocador"],
      },
    },
    totalDuration: 18,
    exampleNiches: ["Nutrição", "Fitness", "Finanças", "Psicologia", "Ciência"],
  },
  {
    id: "day_in_life",
    name: "Um Dia na Vida",
    description: "Mostre sua rotina ou processo de trabalho",
    icon: "Clock",
    category: "entertainment",
    structure: {
      hook: {
        duration: 3,
        prompt: "Crie um gancho que convide a acompanhar sua rotina. Use 'Vem ver como é meu dia' ou 'Um dia típico de...'",
        tips: [
          "Crie curiosidade",
          "Mostre algo único",
          "Seja autêntico",
        ],
      },
      slides: [
        {
          name: "Manhã",
          duration: 4,
          prompt: "Mostre como começa seu dia, rituais matinais",
          tips: ["Seja relatable", "Mostre bastidores", "Crie conexão"],
        },
        {
          name: "Trabalho",
          duration: 4,
          prompt: "Mostre o que você faz, seu processo de trabalho",
          tips: ["Mostre expertise", "Seja interessante", "Dê valor"],
        },
        {
          name: "Fim do dia",
          duration: 4,
          prompt: "Mostre como encerra o dia, reflexões ou resultados",
          tips: ["Feche o ciclo", "Mostre satisfação", "Inspire"],
        },
      ],
      cta: {
        duration: 3,
        prompt: "Convide a seguir para mais conteúdo de bastidores",
        tips: ["Crie comunidade", "Peça interação", "Seja genuíno"],
      },
    },
    totalDuration: 18,
    exampleNiches: ["Criadores de Conteúdo", "Empreendedores", "Artistas", "Profissionais", "Estudantes"],
  },
];

// Get template by ID
export function getTemplateById(id: string): ReelTemplate | undefined {
  return REEL_TEMPLATES.find(t => t.id === id);
}

// Get templates by category
export function getTemplatesByCategory(category: ReelTemplate["category"]): ReelTemplate[] {
  return REEL_TEMPLATES.filter(t => t.category === category);
}

// Generate script prompt from template
export function generateScriptPrompt(template: ReelTemplate, niche: string, solution: string): string {
  const slidesPrompts = template.structure.slides
    .map((s, i) => `Slide ${i + 1} (${s.name}, ${s.duration}s): ${s.prompt}`)
    .join("\n");

  return `
Crie um roteiro de Reel para o nicho "${niche}" sobre "${solution}" usando a estrutura "${template.name}":

GANCHO (${template.structure.hook.duration}s):
${template.structure.hook.prompt}
Dicas: ${template.structure.hook.tips.join(", ")}

${slidesPrompts}

CTA (${template.structure.cta.duration}s):
${template.structure.cta.prompt}
Dicas: ${template.structure.cta.tips.join(", ")}

Duração total: ${template.totalDuration} segundos

Retorne o roteiro em formato JSON com os campos:
- title: título viral para o Reel
- hookText: texto do gancho
- hookDuration: ${template.structure.hook.duration}
- slide1Text: texto do primeiro slide
- slide1Duration: ${template.structure.slides[0]?.duration || 4}
- slide2Text: texto do segundo slide
- slide2Duration: ${template.structure.slides[1]?.duration || 4}
- slide3Text: texto do terceiro slide
- slide3Duration: ${template.structure.slides[2]?.duration || 4}
- ctaText: texto do CTA
- ctaDuration: ${template.structure.cta.duration}
- totalDuration: ${template.totalDuration}
`.trim();
}
