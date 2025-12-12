import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, ArrowLeft, Sparkles, Search, FileText, Layers, Download, Check, ChevronRight, ChevronLeft, Plus, FolderOpen, Calendar, Package, Image as ImageIcon, Video, Trash2, Pencil, MoreVertical } from "lucide-react";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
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
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [editingBatchName, setEditingBatchName] = useState("");
  const [deletingBatchId, setDeletingBatchId] = useState<string | null>(null);
  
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

  // Mutation para excluir lote
  const deleteBatch = trpc.project.deleteBatch.useMutation({
    onSuccess: () => {
      refetch();
      refetchBatches();
      setDeletingBatchId(null);
      toast.success("Lote excluído com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao excluir lote: " + error.message);
    }
  });

  // Mutation para renomear lote
  const renameBatch = trpc.project.renameBatch.useMutation({
    onSuccess: () => {
      refetch();
      refetchBatches();
      setEditingBatchId(null);
      setEditingBatchName("");
      toast.success("Lote renomeado com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao renomear lote: " + error.message);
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

  // Auto-selecionar o primeiro lote com carrosséis se o lote atual estiver vazio
  // Usar useRef para evitar loop infinito
  const hasAutoSelected = useRef(false);
  
  useEffect(() => {
    // Só executar uma vez e apenas se ainda não selecionou automaticamente
    if (hasAutoSelected.current) return;
    if (!batches || batches.length === 0 || !project) return;
    
    // Se não tem lote selecionado ou o lote atual não tem carrosséis
    const currentBatchData = batches.find(b => b.batchId === project.currentBatchId);
    if (!currentBatchData || currentBatchData.carouselCount === 0) {
      // Procurar o primeiro lote com carrosséis
      const batchWithCarousels = batches.find(b => b.carouselCount > 0);
      if (batchWithCarousels && batchWithCarousels.batchId !== project.currentBatchId) {
        // Marcar como já selecionado para evitar loop
        hasAutoSelected.current = true;
        // Selecionar automaticamente o lote com carrosséis
        selectBatch.mutate({ id: projectId, batchId: batchWithCarousels.batchId });
      }
    }
  }, [batches, project?.currentBatchId, projectId]);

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

  // Verifica se tem lote selecionado
  const currentBatch = batches?.find(b => b.batchId === project.currentBatchId);
  const hasSelectedBatch = project.currentBatchId && currentBatch;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
      {/* Header Simples */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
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
        </div>
      </header>

      {/* Seletor de Lotes - Elemento Principal */}
      {!hasSelectedBatch || showBatchSelector ? (
        <main className="container mx-auto px-4 py-8">
          <Card className="bg-white/10 border-white/20 text-white max-w-2xl mx-auto">
            <CardHeader className="text-center pb-2">
              <CardTitle className="text-2xl flex items-center justify-center gap-2">
                <FolderOpen className="h-6 w-6 text-yellow-400" />
                Lotes de Conteúdo
              </CardTitle>
              <CardDescription className="text-purple-200">
                Selecione um lote existente para continuar ou crie um novo
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Botões Criar Novo - Destaque */}
              <div className="space-y-3">
                <p className="text-sm text-purple-300 font-medium text-center">Criar novo lote:</p>
                <div className="grid grid-cols-2 gap-4">
                  <Link href={`/project/${projectId}/select-mode`}>
                    <Button className="w-full h-20 bg-yellow-500 hover:bg-yellow-600 text-black gap-3 text-lg font-bold flex-col">
                      <ImageIcon className="h-6 w-6" />
                      Carrossel
                    </Button>
                  </Link>
                  <Link href={`/reel/new?projectId=${projectId}`}>
                    <Button className="w-full h-20 bg-pink-500 hover:bg-pink-600 text-white gap-3 text-lg font-bold flex-col">
                      <Video className="h-6 w-6" />
                      Reels
                    </Button>
                  </Link>
                </div>
              </div>
              
              {/* Divisor */}
              {batches && batches.length > 0 && (
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-px bg-purple-500/30" />
                  <span className="text-purple-400 text-sm">ou selecione um lote existente</span>
                  <div className="flex-1 h-px bg-purple-500/30" />
                </div>
              )}
              
              {/* Lista de Lotes */}
              {loadingBatches ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-purple-400" />
                </div>
              ) : batches && batches.length > 0 ? (
                <div className="space-y-3">
                  {batches.map((batch) => (
                    <div
                      key={batch.batchId}
                      className={`relative p-4 rounded-xl border transition-all ${
                        project.currentBatchId === batch.batchId
                          ? 'bg-purple-600/40 border-purple-400 ring-2 ring-purple-400'
                          : 'bg-purple-900/30 border-purple-700 hover:border-purple-500 hover:bg-purple-800/30'
                      }`}
                    >
                      {/* Modo de edição do nome */}
                      {editingBatchId === batch.batchId ? (
                        <div className="flex items-center gap-2">
                          <Input
                            value={editingBatchName}
                            onChange={(e) => setEditingBatchName(e.target.value)}
                            placeholder="Nome do lote"
                            className="flex-1 bg-purple-900/50 border-purple-500 text-white"
                            autoFocus
                          />
                          <Button
                            size="sm"
                            onClick={() => {
                              if (editingBatchName.trim()) {
                                renameBatch.mutate({ id: projectId, batchId: batch.batchId, batchName: editingBatchName.trim() });
                              }
                            }}
                            disabled={renameBatch.isPending || !editingBatchName.trim()}
                            className="bg-green-500 hover:bg-green-600"
                          >
                            {renameBatch.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => { setEditingBatchId(null); setEditingBatchName(""); }}
                            className="text-purple-300 hover:bg-purple-800/50"
                          >
                            Cancelar
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <button
                            onClick={() => {
                              selectBatch.mutate({ id: projectId, batchId: batch.batchId });
                              setShowBatchSelector(false);
                            }}
                            disabled={selectBatch.isPending}
                            className="flex-1 flex items-center gap-3 text-left"
                          >
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                              project.currentBatchId === batch.batchId ? 'bg-purple-500' : 'bg-purple-800'
                            }`}>
                              <Package className="h-5 w-5 text-white" />
                            </div>
                            <div>
                              <span className="font-semibold text-white text-lg">
                                {batch.batchName || `Lote ${batch.batchId.slice(0, 8)}`}
                              </span>
                              <div className="flex items-center gap-3 text-sm text-purple-300">
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {new Date(batch.createdAt).toLocaleDateString('pt-BR')}
                                </span>
                                {batch.templateType && (
                                  <span className="text-purple-400">
                                    {batch.templateType === 'before_after' ? 'Antes e Depois' : 'Padrão'}
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center gap-2">
                            <Badge className="bg-purple-600 text-white">
                              {batch.carouselCount} carrosséis
                            </Badge>
                            {project.currentBatchId === batch.batchId && (
                              <Badge className="bg-green-500 text-white">Atual</Badge>
                            )}
                            {/* Menu de opções */}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-purple-300 hover:bg-purple-800/50">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="bg-purple-900 border-purple-700">
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingBatchId(batch.batchId);
                                    setEditingBatchName(batch.batchName || `Lote ${batch.batchId.slice(0, 8)}`);
                                  }}
                                  className="text-white hover:bg-purple-800 cursor-pointer"
                                >
                                  <Pencil className="h-4 w-4 mr-2" />
                                  Renomear
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeletingBatchId(batch.batchId);
                                  }}
                                  className="text-red-400 hover:bg-red-900/50 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Excluir
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                            <ChevronRight className="h-5 w-5 text-purple-400" />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-purple-300">
                  <Package className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">Nenhum lote criado ainda</p>
                  <p className="text-sm text-purple-400">Clique em um dos botões acima para começar</p>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      ) : (
        /* Conteúdo do Lote Selecionado */
        <>
          {/* Header do Lote */}
          <div className="bg-purple-900/50 border-b border-white/10">
            <div className="container mx-auto px-4 py-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setShowBatchSelector(true)}
                    className="text-purple-200 hover:bg-purple-800/50 gap-2"
                  >
                    <FolderOpen className="h-4 w-4" />
                    Trocar Lote
                  </Button>
                  <div className="h-4 w-px bg-purple-500/30" />
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-purple-400" />
                    <span className="text-white font-medium">
                      {currentBatch?.batchName || `Lote ${project.currentBatchId?.slice(0, 8)}`}
                    </span>
                    <Badge className="bg-purple-600 text-white text-xs">
                      {currentBatch?.carouselCount || 0} carrosséis
                    </Badge>
                  </div>
                </div>
                <Link href={`/project/${projectId}/select-mode`}>
                  <Button size="sm" className="bg-green-500 hover:bg-green-600 text-white gap-2">
                    <Plus className="h-4 w-4" />
                    Novo Lote
                  </Button>
                </Link>
              </div>
              
              {/* Progress Steps */}
              <div className="mt-4 space-y-2">
                <Progress value={progressPercent} className="h-2 bg-white/20" />
                <div className="flex justify-between">
                  {STEPS.map((step, index) => {
                    const isComplete = index < currentStepIndex;
                    const isCurrent = index === currentStepIndex;
                    const isClickable = index <= currentStepIndex;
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
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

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
        </>
      )}

      {/* Dialog de confirmação de exclusão */}
      <AlertDialog open={!!deletingBatchId} onOpenChange={(open) => !open && setDeletingBatchId(null)}>
        <AlertDialogContent className="bg-purple-900 border-purple-700 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Lote</AlertDialogTitle>
            <AlertDialogDescription className="text-purple-300">
              Tem certeza que deseja excluir este lote? Esta ação irá remover permanentemente todos os carrosséis e imagens associados a este lote.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-purple-800 border-purple-600 text-white hover:bg-purple-700">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingBatchId) {
                  deleteBatch.mutate({ id: projectId, batchId: deletingBatchId });
                }
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleteBatch.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
