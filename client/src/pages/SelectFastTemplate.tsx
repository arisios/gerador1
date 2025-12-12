import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Sparkles, Zap, ArrowRight, Home, Layers, RefreshCw } from "lucide-react";
import { getLoginUrl } from "@/const";
import { Link, useLocation, useSearch } from "wouter";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

// Templates disponíveis no modo rápido
const FAST_TEMPLATES: Array<{
  id: "standard" | "before_after";
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  slideCount: number;
  structure: Array<{ name: string; description: string }>;
  benefits: string[];
}> = [
  {
    id: "standard",
    name: "Template Padrão",
    description: "5 slides com estrutura completa",
    icon: <Layers className="h-10 w-10 text-yellow-400" />,
    color: "yellow",
    slideCount: 5,
    structure: [
      { name: "Gancho", description: "Captura atenção" },
      { name: "Slide 1", description: "Desenvolve a dor" },
      { name: "Slide 2", description: "Apresenta solução" },
      { name: "Msg Sub", description: "Mensagem subliminar" },
      { name: "CTA", description: "Chamada para ação" },
    ],
    benefits: [
      "Estrutura completa e testada",
      "Ideal para conteúdo educativo",
      "Máximo engajamento",
    ],
  },
  {
    id: "before_after",
    name: "Antes e Depois",
    description: "3 slides de transformação",
    icon: <RefreshCw className="h-10 w-10 text-green-400" />,
    color: "green",
    slideCount: 3,
    structure: [
      { name: "Gancho (Antes)", description: "Situação inicial" },
      { name: "Transformação", description: "O processo de mudança" },
      { name: "Resultado (Depois)", description: "O resultado final" },
    ],
    benefits: [
      "Formato compacto e direto",
      "Ideal para mostrar resultados",
      "Alto impacto visual",
    ],
  },
];

export default function SelectFastTemplate() {
  const { loading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const urlParams = new URLSearchParams(searchString);
  
  // Parâmetros da URL para projetos existentes
  const projectIdFromUrl = urlParams.get('projectId');
  const batchIdFromUrl = urlParams.get('batchId');
  const batchNameFromUrl = urlParams.get('batchName');
  const isExistingProject = !!projectIdFromUrl;
  
  const [isUpdating, setIsUpdating] = useState(false);

  // Mutation para atualizar o template do projeto existente
  const updateProjectTemplate = trpc.project.updateTemplate.useMutation({
    onSuccess: () => {
      toast.success("Template selecionado! Vamos descobrir as dores...");
      navigate(`/project/${projectIdFromUrl}`);
    },
    onError: (error: { message: string }) => {
      toast.error("Erro ao atualizar template: " + error.message);
      setIsUpdating(false);
    },
  });

  const handleSelectTemplate = (templateId: "standard" | "before_after") => {
    if (isExistingProject) {
      // Projeto existente - atualizar template e ir para descoberta
      setIsUpdating(true);
      updateProjectTemplate.mutate({
        id: parseInt(projectIdFromUrl!),
        templateType: templateId,
        batchId: batchIdFromUrl || undefined,
      });
    } else {
      // Novo projeto - ir para criação
      navigate(`/project/new?mode=fast&template=${templateId}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900 p-4">
        <div className="text-center max-w-2xl">
          <div className="mb-8">
            <Sparkles className="h-16 w-16 text-yellow-400 mx-auto mb-4" />
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Gerador de Conteúdo
            </h1>
            <p className="text-xl text-purple-200 mb-8">
              Faça login para continuar
            </p>
          </div>
          
          <Button 
            size="lg" 
            className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-8 py-6 text-lg"
            onClick={() => window.location.href = getLoginUrl()}
          >
            Fazer Login / Cadastrar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-6 w-6 text-yellow-400" />
            <span className="text-xl font-bold text-white">Modo Rápido</span>
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-yellow-500/20 text-yellow-400 border border-yellow-500/50">
              Escolher Template
            </span>
          </div>
          <Link href={isExistingProject ? `/project/${projectIdFromUrl}` : "/"}>
            <Button variant="ghost" className="text-white hover:bg-white/10">
              <Home className="h-4 w-4 mr-2" />
              {isExistingProject ? "Voltar ao Projeto" : "Meus Projetos"}
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 max-w-5xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Escolha o Template
          </h1>
          <p className="text-xl text-purple-200">
            Qual estrutura de carrossel você quer usar?
          </p>
          {isExistingProject && batchIdFromUrl && (
            <p className="text-sm text-yellow-400 mt-2">
              Criando novo lote: <span className="font-semibold">{batchNameFromUrl ? decodeURIComponent(batchNameFromUrl) : batchIdFromUrl}</span>
            </p>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {FAST_TEMPLATES.map((template) => (
            <Card 
              key={template.id}
              className={cn(
                "bg-white/10 border-2 text-white cursor-pointer transition-all hover:scale-105",
                template.color === "yellow" 
                  ? "border-yellow-500/50 hover:border-yellow-500"
                  : "border-green-500/50 hover:border-green-500",
                "group",
                isUpdating && "opacity-50 pointer-events-none"
              )}
              onClick={() => handleSelectTemplate(template.id)}
            >
              <CardHeader className="text-center pb-4">
                <div className={cn(
                  "w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors",
                  template.color === "yellow" 
                    ? "bg-yellow-500/20 group-hover:bg-yellow-500/30"
                    : "bg-green-500/20 group-hover:bg-green-500/30"
                )}>
                  {template.icon}
                </div>
                <CardTitle className={cn(
                  "text-3xl",
                  template.color === "yellow" ? "text-yellow-400" : "text-green-400"
                )}>
                  {template.name}
                </CardTitle>
                <CardDescription className="text-purple-200 text-lg">
                  {template.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Estrutura dos slides */}
                <div className="bg-white/5 rounded-lg p-4">
                  <h4 className="font-semibold text-white mb-3">Estrutura ({template.slideCount} slides):</h4>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {template.structure.map((slide, index) => (
                      <div key={index} className="flex items-center gap-1">
                        <span className={cn(
                          "px-3 py-1 rounded-full text-sm",
                          template.color === "yellow"
                            ? "bg-yellow-500/20 text-yellow-300"
                            : "bg-green-500/20 text-green-300"
                        )}>
                          {slide.name}
                        </span>
                        {index < template.structure.length - 1 && (
                          <span className="text-white/40">→</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Benefícios */}
                <ul className="space-y-2 text-purple-200">
                  {template.benefits.map((benefit, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <span className="text-green-400">✓</span>
                      {benefit}
                    </li>
                  ))}
                </ul>

                <Button 
                  className={cn(
                    "w-full font-bold mt-4 group-hover:scale-105 transition-transform",
                    template.color === "yellow"
                      ? "bg-yellow-500 hover:bg-yellow-400 text-black"
                      : "bg-green-500 hover:bg-green-400 text-black"
                  )}
                  disabled={isUpdating}
                >
                  {isUpdating ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : null}
                  Usar {template.name}
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <p className="text-center text-purple-300 mt-8 text-sm">
          Ambos os templates seguem o mesmo fluxo: descoberta de dores → geração de textos → banco de imagens → montagem
        </p>
      </main>
    </div>
  );
}
