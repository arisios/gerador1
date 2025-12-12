import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, ArrowLeft, Sparkles, Search, FileText, Layers, Download, Check, ChevronRight, ChevronLeft, Plus, FolderOpen, Calendar, Package, Image as ImageIcon, Video } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useParams, Link, useLocation } from "wouter";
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
  const [, navigate] = useLocation();
  const [showBatchSelector, setShowBatchSelector] = useState(false);
  
  const { data: project, isLoading, refetch } = trpc.project.get.useQuery(
    { id: projectId },
    { enabled: projectId > 0 }
  );

  // Query para listar lotes do projeto
  const { data: batches, isLoading: loadingBatches, refetch: refetchBatches } = trpc.project.listBatches.useQuery(
    { id: projectId },
    { enabled: projectId > 0 }
  );

  // Mutation para selecionar um lote
  const selectBatch = trpc.project.selectBatch.useMutation({
    onSuccess: () => {
      refetch();
      refetchBatches();
      setShowBatchSelector(false);
      toast.success("Lote selecionado com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao selecionar lote: " + error.message);
    }
  });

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
            <div className="flex items-center gap-2">
              {/* Seletor de Lotes */}
              <Dialog open={showBatchSelector} onOpenChange={setShowBatchSelector}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="border-purple-400 text-purple-200 hover:bg-purple-800/50 gap-2">
                    <FolderOpen className="h-4 w-4" />
                    <span className="hidden sm:inline">Lotes</span>
                    {batches && batches.length > 0 && (
                      <Badge className="bg-purple-600 text-white text-xs">{batches.length}</Badge>
                    )}
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-gray-900 border-purple-500/30 text-white max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <FolderOpen className="h-5 w-5 text-yellow-400" />
                      Lotes de Conteúdo
                    </DialogTitle>
                    <DialogDescription className="text-purple-200">
                      Selecione um lote existente para continuar ou crie um novo
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 mt-4">
                    {/* Botões Criar Novo */}
                    <div className="space-y-2">
                      <p className="text-sm text-purple-300 font-medium">Criar novo lote:</p>
                      <div className="grid grid-cols-2 gap-2">
                        <Link href={`/project/${projectId}/select-mode`}>
                          <Button className="w-full bg-yellow-500 hover:bg-yellow-600 text-black gap-2">
                            <ImageIcon className="h-4 w-4" />
                            Carrossel
                          </Button>
                        </Link>
                        <Link href={`/reel/new?projectId=${projectId}`}>
                          <Button className="w-full bg-pink-500 hover:bg-pink-600 text-white gap-2">
                            <Video className="h-4 w-4" />
                            Reels
                          </Button>
                        </Link>
                      </div>
                    </div>
                    
                    {/* Lista de Lotes */}
                    {loadingBatches ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-purple-400" />
                      </div>
                    ) : batches && batches.length > 0 ? (
                      <div className="space-y-2 max-h-[300px] overflow-y-auto">
                        <p className="text-sm text-purple-300 font-medium">Lotes existentes:</p>
                        {batches.map((batch) => (
                          <button
                            key={batch.batchId}
                            onClick={() => selectBatch.mutate({ id: projectId, batchId: batch.batchId })}
                            disabled={selectBatch.isPending}
                            className={`w-full p-3 rounded-lg border text-left transition-all ${
                              project.currentBatchId === batch.batchId
                                ? 'bg-purple-600/30 border-purple-400'
                                : 'bg-purple-900/30 border-purple-700 hover:border-purple-500 hover:bg-purple-800/30'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Package className="h-4 w-4 text-purple-400" />
                                <span className="font-medium text-white">
                                  {batch.batchName || `Lote ${batch.batchId.slice(0, 8)}`}
                                </span>
                                {project.currentBatchId === batch.batchId && (
                                  <Badge className="bg-green-500 text-white text-xs">Atual</Badge>
                                )}
                              </div>
                              <Badge variant="outline" className="border-purple-500 text-purple-300">
                                {batch.carouselCount} carrosséis
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 mt-1 text-xs text-purple-300">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(batch.createdAt).toLocaleDateString('pt-BR')}
                              </span>
                              {batch.templateType && (
                                <Badge variant="outline" className="text-xs border-purple-600 text-purple-400">
                                  {batch.templateType === 'before_after' ? 'Antes e Depois' : 'Padrão'}
                                </Badge>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-purple-300">
                        <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>Nenhum lote criado ainda</p>
                        <p className="text-sm text-purple-400">Clique em "Criar Novo Lote" para começar</p>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
              
              <Link href={`/project/${projectId}/select-mode`}>
                <Button className="bg-green-500 hover:bg-green-600 text-white gap-2">
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Criar Novo Conteúdo</span>
                  <span className="sm:hidden">Novo</span>
                </Button>
              </Link>
            </div>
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
