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
      {/* Header - Mobile Otimizado */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-yellow-400" />
            <span className="text-base font-bold text-white">Modo Rápido</span>
          </div>
          <Link href={isExistingProject ? `/project/${projectIdFromUrl}` : "/"}>
            <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 h-8 px-2 text-xs">
              <Home className="h-4 w-4 mr-1" />
              Voltar
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Content - Mobile Otimizado */}
      <main className="container mx-auto px-3 py-4 max-w-5xl">
        <div className="text-center mb-4">
          <h1 className="text-xl font-bold text-white mb-2">
            Escolha o Template
          </h1>
          <p className="text-sm text-purple-200">
            Qual estrutura de carrossel você quer usar?
          </p>
          {isExistingProject && batchIdFromUrl && (
            <p className="text-xs text-yellow-400 mt-1">
              Lote: <span className="font-semibold">{batchNameFromUrl ? decodeURIComponent(batchNameFromUrl) : batchIdFromUrl}</span>
            </p>
          )}
        </div>

        <div className="grid gap-3">
          {FAST_TEMPLATES.map((template) => (
            <Card 
              key={template.id}
              className={cn(
                "bg-white/10 border-2 text-white cursor-pointer transition-all active:scale-[0.98]",
                template.color === "yellow" 
                  ? "border-yellow-500/50"
                  : "border-green-500/50",
                isUpdating && "opacity-50 pointer-events-none"
              )}
              onClick={() => handleSelectTemplate(template.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0",
                    template.color === "yellow" 
                      ? "bg-yellow-500/20"
                      : "bg-green-500/20"
                  )}>
                    {template.color === "yellow" 
                      ? <Layers className="h-6 w-6 text-yellow-400" />
                      : <RefreshCw className="h-6 w-6 text-green-400" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={cn(
                      "text-lg font-bold",
                      template.color === "yellow" ? "text-yellow-400" : "text-green-400"
                    )}>
                      {template.name}
                    </h3>
                    <p className="text-xs text-purple-200">{template.description}</p>
                  </div>
                  <ArrowRight className={cn(
                    "h-5 w-5 flex-shrink-0",
                    template.color === "yellow" ? "text-yellow-400" : "text-green-400"
                  )} />
                </div>
                
                {/* Estrutura dos slides - Compacta */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {template.structure.map((slide, index) => (
                    <span key={index} className={cn(
                      "px-2 py-0.5 rounded-full text-xs",
                      template.color === "yellow"
                        ? "bg-yellow-500/20 text-yellow-300"
                        : "bg-green-500/20 text-green-300"
                    )}>
                      {slide.name}
                    </span>
                  ))}
                </div>
                
                {/* Benefícios - Compactos */}
                <div className="mt-3 text-xs text-purple-200">
                  <p>{template.benefits.map(b => `✓ ${b}`).join(' ')}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {isUpdating && (
          <div className="flex items-center justify-center gap-2 mt-4 text-purple-200">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Selecionando template...</span>
          </div>
        )}
      </main>
    </div>
  );
}
