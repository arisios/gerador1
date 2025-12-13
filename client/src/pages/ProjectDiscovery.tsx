import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Loader2, ArrowLeft, ArrowRight, Sparkles, Flame, Target, Lightbulb, Plus, Minus, Image, Video, Check, PlusCircle, Pencil, Trash2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation, useParams } from "wouter";
import { Link } from "wouter";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Pain = {
  id: number;
  name: string;
  description: string | null;
  category: "common" | "secondary" | "unexplored";
  intensity: number;
  recommendedCount: number;
  selectedCarousels: number;
  selectedReels: number;
  isSelected: number;
};

const CATEGORY_INFO = {
  common: {
    title: "Dores Comuns",
    description: "As dores mais óbvias e frequentemente discutidas",
    icon: <Flame className="h-5 w-5" />,
    color: "text-red-400",
    bgColor: "bg-red-500/10",
    borderColor: "border-red-500/30",
  },
  secondary: {
    title: "Dores Secundárias",
    description: "Consequências das dores principais, menos óbvias",
    icon: <Target className="h-5 w-5" />,
    color: "text-orange-400",
    bgColor: "bg-orange-500/10",
    borderColor: "border-orange-500/30",
  },
  unexplored: {
    title: "Dores Inexploradas",
    description: "Oportunidade de diferenciação - pouco discutidas",
    icon: <Lightbulb className="h-5 w-5" />,
    color: "text-yellow-400",
    bgColor: "bg-yellow-500/10",
    borderColor: "border-yellow-500/30",
  },
};

export default function ProjectDiscovery() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id || "0");
  
  const [selectedPains, setSelectedPains] = useState<Record<number, { carousels: number; reels: number }>>({});
  const [isDiscovering, setIsDiscovering] = useState(false);
  
  // Estados para adicionar/editar dores manuais
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newPainName, setNewPainName] = useState("");
  const [newPainDescription, setNewPainDescription] = useState("");
  const [editingPain, setEditingPain] = useState<Pain | null>(null);
  
  // Estados para sugestões de dores relacionadas
  const [showSuggestionsDialog, setShowSuggestionsDialog] = useState(false);
  const [relatedPains, setRelatedPains] = useState<Array<{
    name: string;
    description: string;
    relationType: string;
    intensity: number;
    category: string;
    recommendedCount: number;
  }>>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const { data: project, isLoading: projectLoading } = trpc.project.getById.useQuery(
    { id: projectId },
    { enabled: projectId > 0 }
  );

  const { data: pains, isLoading: painsLoading, refetch: refetchPains } = trpc.pain.list.useQuery(
    { projectId },
    { enabled: projectId > 0 }
  );

  const discoverPains = trpc.pain.discover.useMutation({
    onSuccess: () => {
      toast.success("Dores descobertas com sucesso!");
      refetchPains();
      setIsDiscovering(false);
    },
    onError: (error) => {
      toast.error("Erro ao descobrir dores: " + error.message);
      setIsDiscovering(false);
    },
  });

  const updatePainSelection = trpc.pain.updateSelection.useMutation();

  // Mutations para dores manuais
  const createManualPain = trpc.pain.createManual.useMutation({
    onSuccess: () => {
      toast.success("Dor adicionada com sucesso!");
      refetchPains();
      setShowAddDialog(false);
      setNewPainName("");
      setNewPainDescription("");
    },
    onError: (error) => {
      toast.error("Erro ao adicionar dor: " + error.message);
    },
  });

  const updatePainDetails = trpc.pain.updateDetails.useMutation({
    onSuccess: () => {
      toast.success("Dor atualizada com sucesso!");
      refetchPains();
      setEditingPain(null);
    },
    onError: (error) => {
      toast.error("Erro ao atualizar dor: " + error.message);
    },
  });

  const deletePain = trpc.pain.delete.useMutation({
    onSuccess: () => {
      toast.success("Dor removida com sucesso!");
      refetchPains();
    },
    onError: (error) => {
      toast.error("Erro ao remover dor: " + error.message);
    },
  });

  const analyzeRelated = trpc.pain.analyzeRelated.useMutation({
    onSuccess: (data) => {
      setRelatedPains(data.relatedPains);
      setShowSuggestionsDialog(true);
      setIsAnalyzing(false);
    },
    onError: (error) => {
      toast.error("Erro ao analisar dor: " + error.message);
      setIsAnalyzing(false);
    },
  });

  const proceedToGeneration = trpc.project.update.useMutation({
    onSuccess: () => {
      toast.success("Seleção salva! Vamos sugerir os tipos de conteúdo...");
      navigate(`/project/${projectId}/templates`);
    },
    onError: (error) => {
      toast.error("Erro ao salvar seleção: " + error.message);
    },
  });

  const handleDiscover = () => {
    if (!project) return;
    setIsDiscovering(true);
    discoverPains.mutate({
      projectId,
      niche: project.niche,
      nicheDescription: project.nicheDescription || undefined,
      solution: project.solution || undefined,
      solutionDescription: project.solutionDescription || undefined,
    });
  };

  const handlePainSelection = (painId: number, type: "carousels" | "reels", delta: number) => {
    setSelectedPains(prev => {
      const current = prev[painId] || { carousels: 0, reels: 0 };
      const newValue = Math.max(0, Math.min(20, current[type] + delta));
      return {
        ...prev,
        [painId]: { ...current, [type]: newValue },
      };
    });
  };

  const handleAddManualPain = () => {
    if (!newPainName.trim()) {
      toast.error("Digite o nome da dor");
      return;
    }
    
    const painName = newPainName.trim();
    const painDescription = newPainDescription.trim();
    
    createManualPain.mutate({
      projectId,
      name: painName,
      description: painDescription || undefined,
    }, {
      onSuccess: () => {
        // Após adicionar, analisar dores relacionadas
        if (project) {
          setIsAnalyzing(true);
          analyzeRelated.mutate({
            projectId,
            painName,
            painDescription: painDescription || undefined,
            niche: project.niche,
          });
        }
      }
    });
  };

  const handleAddSuggestedPain = (pain: typeof relatedPains[0]) => {
    createManualPain.mutate({
      projectId,
      name: pain.name,
      description: pain.description,
    });
    // Remover da lista de sugestões
    setRelatedPains(prev => prev.filter(p => p.name !== pain.name));
  };

  const handleAddAllSuggestions = () => {
    relatedPains.forEach(pain => {
      createManualPain.mutate({
        projectId,
        name: pain.name,
        description: pain.description,
      });
    });
    setRelatedPains([]);
    setShowSuggestionsDialog(false);
    toast.success("Todas as sugestões foram adicionadas!");
  };

  const handleEditPain = () => {
    if (!editingPain) return;
    if (!editingPain.name.trim()) {
      toast.error("Digite o nome da dor");
      return;
    }
    updatePainDetails.mutate({
      id: editingPain.id,
      name: editingPain.name.trim(),
      description: editingPain.description || undefined,
    });
  };

  const handleDeletePain = (painId: number) => {
    if (confirm("Tem certeza que deseja remover esta dor?")) {
      deletePain.mutate({ id: painId });
    }
  };

  const handleProceed = async () => {
    // Save selections to database
    const selectedEntries = Object.entries(selectedPains).filter(
      ([, value]) => value.carousels > 0 || value.reels > 0
    );

    if (selectedEntries.length === 0) {
      toast.error("Selecione pelo menos uma dor com conteúdos");
      return;
    }

    // Update each pain's selection
    for (const [painId, selection] of selectedEntries) {
      await updatePainSelection.mutateAsync({
        painId: parseInt(painId),
        selectedCarousels: selection.carousels,
        selectedReels: selection.reels,
        isSelected: 1,
      });
    }

    // Calculate totals
    const totalCarousels = selectedEntries.reduce((sum, [, v]) => sum + v.carousels, 0);
    const totalReels = selectedEntries.reduce((sum, [, v]) => sum + v.reels, 0);

    // Update project
    proceedToGeneration.mutate({
      id: projectId,
      status: "selection",
      totalCarousels,
      totalReels,
    });
  };

  const groupedPains = pains?.reduce((acc, pain) => {
    const category = pain.category as "common" | "secondary" | "unexplored";
    if (!acc[category]) acc[category] = [];
    acc[category].push(pain as Pain);
    return acc;
  }, {} as Record<string, Pain[]>) || {};

  const totalSelected = Object.values(selectedPains).reduce(
    (sum, v) => sum + v.carousels + v.reels,
    0
  );

  if (!isAuthenticated) return null;
  if (projectLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-white">{project?.name}</h1>
              <p className="text-sm text-purple-200">Descoberta de Dores</p>
            </div>
          </div>
          
          {totalSelected > 0 && (
            <div className="flex items-center gap-4">
              <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-300">
                {totalSelected} conteúdos selecionados
              </Badge>
              <Button
                onClick={handleProceed}
                disabled={proceedToGeneration.isPending}
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
              >
                {proceedToGeneration.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    Continuar
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Discover Button */}
        {(!pains || pains.length === 0) && (
          <Card className="bg-white/10 border-white/20 text-white mb-8">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl flex items-center justify-center gap-3">
                <Sparkles className="h-6 w-6 text-yellow-400" />
                Descobrir Dores do Público
              </CardTitle>
              <CardDescription className="text-purple-200">
                A IA vai analisar o nicho "{project?.niche}" e descobrir as principais dores divididas em 3 categorias
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Button
                onClick={handleDiscover}
                disabled={isDiscovering}
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-8 py-6 text-lg"
              >
                {isDiscovering ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Analisando público...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5 mr-2" />
                    Descobrir Dores
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Pains by Category */}
        {pains && pains.length > 0 && (
          <div className="space-y-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Dores Descobertas</h2>
              <p className="text-purple-200">
                Selecione quantos Carrosséis e Reels quer criar para cada dor
              </p>
              
              {/* Botão Adicionar Dor Manual */}
              <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="mt-4 border-green-500/50 text-green-400 hover:bg-green-500/10"
                  >
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Adicionar Dor Manualmente
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-gray-900 border-white/20 text-white">
                  <DialogHeader>
                    <DialogTitle>Adicionar Dor Manualmente</DialogTitle>
                    <DialogDescription className="text-purple-200">
                      Adicione uma dor que você já conhece do seu público
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="pain-name">Nome da Dor *</Label>
                      <Input
                        id="pain-name"
                        placeholder="Ex: Dificuldade em encontrar clientes"
                        value={newPainName}
                        onChange={(e) => setNewPainName(e.target.value)}
                        className="bg-white/10 border-white/20 text-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pain-description">Descrição (opcional)</Label>
                      <Textarea
                        id="pain-description"
                        placeholder="Descreva a dor em mais detalhes..."
                        value={newPainDescription}
                        onChange={(e) => setNewPainDescription(e.target.value)}
                        className="bg-white/10 border-white/20 text-white min-h-[100px]"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setShowAddDialog(false)}
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      Cancelar
                    </Button>
                    <Button
                      onClick={handleAddManualPain}
                      disabled={createManualPain.isPending}
                      className="bg-green-500 hover:bg-green-400 text-black"
                    >
                      {createManualPain.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Adicionar"
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {(["common", "secondary", "unexplored"] as const).map((category) => {
              const categoryPains = groupedPains[category] || [];
              if (categoryPains.length === 0) return null;
              
              const info = CATEGORY_INFO[category];
              
              return (
                <div key={category} className="space-y-4">
                  <div className={cn("flex items-center gap-3 p-4 rounded-lg", info.bgColor, info.borderColor, "border")}>
                    <span className={info.color}>{info.icon}</span>
                    <div>
                      <h3 className={cn("font-bold", info.color)}>{info.title}</h3>
                      <p className="text-sm text-purple-200">{info.description}</p>
                    </div>
                    <Badge variant="outline" className={cn("ml-auto", info.color, info.borderColor)}>
                      {categoryPains.length} dores
                    </Badge>
                  </div>

                  <div className="grid gap-4">
                    {categoryPains.map((pain) => {
                      const selection = selectedPains[pain.id] || { carousels: 0, reels: 0 };
                      const isSelected = selection.carousels > 0 || selection.reels > 0;
                      
                      return (
                        <Card
                          key={pain.id}
                          className={cn(
                            "bg-white/5 border-white/10 text-white transition-all",
                            isSelected && "ring-2 ring-yellow-500/50 bg-yellow-500/5"
                          )}
                        >
                          <CardContent className="p-4">
                            <div className="flex flex-col md:flex-row md:items-center gap-4">
                              {/* Pain Info */}
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-semibold text-white">{pain.name}</h4>
                                  <Badge variant="outline" className="text-xs">
                                    Intensidade: {pain.intensity}/10
                                  </Badge>
                                  {/* Botões de editar e deletar */}
                                  <div className="flex gap-1 ml-auto">
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-6 w-6 text-purple-300 hover:text-white hover:bg-white/10"
                                      onClick={() => setEditingPain(pain)}
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-6 w-6 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                      onClick={() => handleDeletePain(pain.id)}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>
                                <p className="text-sm text-purple-200">{pain.description}</p>
                                <p className="text-xs text-purple-300 mt-1">
                                  Recomendado: {pain.recommendedCount} conteúdos
                                </p>
                              </div>

                              {/* Selection Controls */}
                              <div className="flex items-center gap-6">
                                {/* Carousels */}
                                <div className="flex flex-col items-center gap-1">
                                  <Label className="text-xs text-purple-300 flex items-center gap-1">
                                    <Image className="h-3 w-3" /> Carrosséis
                                  </Label>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      size="icon"
                                      variant="outline"
                                      className="h-8 w-8 border-white/20 text-white hover:bg-white/10"
                                      onClick={() => handlePainSelection(pain.id, "carousels", -1)}
                                      disabled={selection.carousels === 0}
                                    >
                                      <Minus className="h-4 w-4" />
                                    </Button>
                                    <span className="w-8 text-center font-bold text-lg">
                                      {selection.carousels}
                                    </span>
                                    <Button
                                      size="icon"
                                      variant="outline"
                                      className="h-8 w-8 border-white/20 text-white hover:bg-white/10"
                                      onClick={() => handlePainSelection(pain.id, "carousels", 1)}
                                      disabled={selection.carousels >= 20}
                                    >
                                      <Plus className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>

                                {/* Reels */}
                                <div className="flex flex-col items-center gap-1">
                                  <Label className="text-xs text-purple-300 flex items-center gap-1">
                                    <Video className="h-3 w-3" /> Reels
                                  </Label>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      size="icon"
                                      variant="outline"
                                      className="h-8 w-8 border-white/20 text-white hover:bg-white/10"
                                      onClick={() => handlePainSelection(pain.id, "reels", -1)}
                                      disabled={selection.reels === 0}
                                    >
                                      <Minus className="h-4 w-4" />
                                    </Button>
                                    <span className="w-8 text-center font-bold text-lg">
                                      {selection.reels}
                                    </span>
                                    <Button
                                      size="icon"
                                      variant="outline"
                                      className="h-8 w-8 border-white/20 text-white hover:bg-white/10"
                                      onClick={() => handlePainSelection(pain.id, "reels", 1)}
                                      disabled={selection.reels >= 20}
                                    >
                                      <Plus className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>

                                {/* Selected Indicator */}
                                {isSelected && (
                                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-yellow-500 text-black">
                                    <Check className="h-5 w-5" />
                                  </div>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Rediscover Button */}
            <div className="flex justify-center pt-4">
              <Button
                variant="outline"
                onClick={handleDiscover}
                disabled={isDiscovering}
                className="border-white/20 text-white hover:bg-white/10"
              >
                {isDiscovering ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 mr-2" />
                )}
                Redescobrir Dores
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Fixed Bottom Bar */}
      {totalSelected > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-black/80 backdrop-blur-sm border-t border-white/10 p-4 md:hidden">
          <div className="container mx-auto flex items-center justify-between">
            <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-300">
              {totalSelected} conteúdos
            </Badge>
            <Button
              onClick={handleProceed}
              disabled={proceedToGeneration.isPending}
              className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
            >
              {proceedToGeneration.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Continuar
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Dialog de Edição de Dor */}
      <Dialog open={!!editingPain} onOpenChange={(open) => !open && setEditingPain(null)}>
        <DialogContent className="bg-gray-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Editar Dor</DialogTitle>
            <DialogDescription className="text-purple-200">
              Edite o nome e descrição da dor
            </DialogDescription>
          </DialogHeader>
          {editingPain && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-pain-name">Nome da Dor *</Label>
                <Input
                  id="edit-pain-name"
                  value={editingPain.name}
                  onChange={(e) => setEditingPain({ ...editingPain, name: e.target.value })}
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-pain-description">Descrição</Label>
                <Textarea
                  id="edit-pain-description"
                  value={editingPain.description || ""}
                  onChange={(e) => setEditingPain({ ...editingPain, description: e.target.value })}
                  className="bg-white/10 border-white/20 text-white min-h-[100px]"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditingPain(null)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleEditPain}
              disabled={updatePainDetails.isPending}
              className="bg-yellow-500 hover:bg-yellow-400 text-black"
            >
              {updatePainDetails.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Salvar"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de Sugestões de Dores Relacionadas */}
      <Dialog open={showSuggestionsDialog || isAnalyzing} onOpenChange={(open) => !open && !isAnalyzing && setShowSuggestionsDialog(false)}>
        <DialogContent className="bg-gray-900 border-white/20 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-yellow-400" />
              Dores Relacionadas Sugeridas pela IA
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              {isAnalyzing 
                ? "Analisando a dor e buscando dores relacionadas..."
                : "A IA identificou estas dores relacionadas. Clique para adicionar."}
            </DialogDescription>
          </DialogHeader>
          
          {isAnalyzing ? (
            <div className="flex flex-col items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-yellow-400 mb-4" />
              <p className="text-purple-200">Analisando dor com IA...</p>
            </div>
          ) : (
            <div className="space-y-3 py-4 max-h-[400px] overflow-y-auto">
              {relatedPains.map((pain, index) => (
                <Card key={index} className="bg-white/5 border-white/10 text-white">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-white">{pain.name}</h4>
                          <Badge variant="outline" className="text-xs capitalize">
                            {pain.relationType === "causa" ? "🔴 Causa" :
                             pain.relationType === "consequencia" ? "🟠 Consequência" :
                             pain.relationType === "emocional" ? "🟣 Emocional" : "🟢 Prática"}
                          </Badge>
                        </div>
                        <p className="text-sm text-purple-200">{pain.description}</p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleAddSuggestedPain(pain)}
                        className="bg-green-500 hover:bg-green-400 text-black"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Adicionar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {relatedPains.length === 0 && (
                <p className="text-center text-purple-300 py-4">
                  Todas as sugestões já foram adicionadas!
                </p>
              )}
            </div>
          )}
          
          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowSuggestionsDialog(false)}
              className="border-white/20 text-white hover:bg-white/10"
              disabled={isAnalyzing}
            >
              Fechar
            </Button>
            {relatedPains.length > 0 && (
              <Button
                onClick={handleAddAllSuggestions}
                className="bg-yellow-500 hover:bg-yellow-400 text-black"
              >
                Adicionar Todas ({relatedPains.length})
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
