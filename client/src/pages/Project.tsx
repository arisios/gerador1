import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Loader2, ArrowLeft, Sparkles, Search, FileText, Layers, Download, Check, ChevronRight, ChevronLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useParams, Link } from "wouter";
import { DiscoveryStep } from "@/components/steps/DiscoveryStep";
import { TextsStep } from "@/components/steps/TextsStep";
import { AssemblyStep } from "@/components/steps/AssemblyStep";

// Simplified steps - Images are now part of Assembly
const STEPS = [
  { id: "discovery", label: "Descoberta", icon: Search, description: "Identificar dores do nicho" },
  { id: "texts", label: "Textos", icon: FileText, description: "Gerar conteúdo com IA" },
  { id: "assembly", label: "Montagem", icon: Layers, description: "Imagens e montagem" },
  { id: "complete", label: "Download", icon: Download, description: "Baixar carrosséis" },
];

export default function Project() {
  const { isAuthenticated } = useAuth();
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id || "0");
  
  const { data: project, isLoading, refetch } = trpc.project.get.useQuery(
    { id: projectId },
    { enabled: projectId > 0 }
  );

  const updateProject = trpc.project.update.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Etapa alterada com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao mudar etapa: " + error.message);
    }
  });

  // Map status to step index and vice versa
  const statusToStep: Record<string, number> = {
    "discovery": 0,
    "texts": 1,
    "images": 2,
    "assembly": 2,
    "complete": 3
  };

  const stepToStatus: Record<number, string> = {
    0: "discovery",
    1: "texts",
    2: "images",
    3: "complete"
  };

  const handleGoToStep = (stepIndex: number) => {
    const newStatus = stepToStatus[stepIndex];
    if (newStatus && project) {
      updateProject.mutate({ id: projectId, status: newStatus as any });
    }
  };

  // Map old status to new simplified steps
  const getStepIndex = (status: string) => {
    if (status === "discovery") return 0;
    if (status === "texts") return 1;
    if (status === "images" || status === "assembly") return 2;
    if (status === "complete") return 3;
    return 0;
  };

  const currentStepIndex = project ? getStepIndex(project.status) : 0;
  const progressPercent = ((currentStepIndex + 1) / STEPS.length) * 100;

  if (!isAuthenticated) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
        <Card className="bg-white/10 border-white/20 text-white">
          <CardContent className="py-8 text-center">
            <p>Projeto não encontrado</p>
            <Link href="/">
              <Button className="mt-4">Voltar</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-yellow-400" />
                  {project.name}
                </h1>
                <p className="text-sm text-purple-200">Nicho: {project.niche}</p>
              </div>
            </div>
            <Link href={`/project/${projectId}/select-mode`}>
              <Button className="bg-green-500 hover:bg-green-600 text-white gap-2">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Criar Novo Conteúdo</span>
                <span className="sm:hidden">Novo</span>
              </Button>
            </Link>
          </div>

          {/* Progress Steps - Clicáveis para navegar */}
          <div className="space-y-3">
            <Progress value={progressPercent} className="h-2 bg-white/20" />
            <div className="flex justify-between">
              {STEPS.map((step, index) => {
                const isComplete = index < currentStepIndex;
                const isCurrent = index === currentStepIndex;
                const isClickable = index <= currentStepIndex; // Pode clicar em etapas anteriores ou atual
                const Icon = step.icon;
                
                return (
                  <button 
                    key={step.id}
                    onClick={() => isClickable && handleGoToStep(index)}
                    disabled={!isClickable || updateProject.isPending}
                    className={`flex flex-col items-center text-center transition-all ${
                      isComplete ? 'text-green-400 hover:text-green-300 cursor-pointer' :
                      isCurrent ? 'text-yellow-400' :
                      'text-purple-400 opacity-50 cursor-not-allowed'
                    } ${isClickable ? 'hover:scale-110' : ''}`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1 transition-all ${
                      isComplete ? 'bg-green-500/20 hover:bg-green-500/30' :
                      isCurrent ? 'bg-yellow-500/20' :
                      'bg-purple-500/20'
                    }`}>
                      {updateProject.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isComplete ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </div>
                    <span className="text-xs hidden sm:block">{step.label}</span>
                    {isComplete && <span className="text-[10px] text-green-300 hidden sm:block">(clique para voltar)</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {project.status === "discovery" && (
          <DiscoveryStep 
            projectId={projectId} 
            niche={project.niche}
            generationMode={project.generationMode || "fast"}
            onComplete={() => refetch()}
          />
        )}
        {project.status === "texts" && (
          <TextsStep 
            projectId={projectId}
            generationMode={project.generationMode || "fast"}
            onComplete={() => refetch()}
          />
        )}
        {/* Images and Assembly are now combined */}
        {(project.status === "images" || project.status === "assembly" || project.status === "complete") && (
          <AssemblyStep 
            projectId={projectId}
            generationMode={project.generationMode || "fast"}
            onComplete={() => refetch()}
          />
        )}
      </main>
    </div>
  );
}
