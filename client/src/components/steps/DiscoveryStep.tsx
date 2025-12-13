import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Sparkles, Search, ChevronRight, Package, BookOpen, Smartphone, GraduationCap, Briefcase, ShoppingBag, Users, Lightbulb, Target, MessageSquare, Hash, Check, ArrowRight, History, Plus, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface DiscoveryStepProps {
  projectId: number;
  niche: string;
  generationMode: "fast" | "assertive";
  batchId?: string;
  onComplete: () => void;
}

const SOLUTION_TYPES = [
  { id: "ebook", label: "E-book", icon: BookOpen, description: "Livro digital com conteúdo educativo" },
  { id: "app", label: "Aplicativo", icon: Smartphone, description: "App mobile ou web" },
  { id: "curso", label: "Curso", icon: GraduationCap, description: "Curso online ou presencial" },
  { id: "servico", label: "Serviço", icon: Briefcase, description: "Prestação de serviço" },
  { id: "produto", label: "Produto Físico", icon: ShoppingBag, description: "Produto tangível" },
  { id: "consultoria", label: "Consultoria", icon: Users, description: "Consultoria ou mentoria" },
  { id: "outro", label: "Outro", icon: Package, description: "Solução personalizada" },
];

interface SolutionInsights {
  benefits: string[];
  targetAudience: string;
  toneOfVoice: string;
  keywords: string[];
}

export function DiscoveryStep({ projectId, niche, generationMode, batchId, onComplete }: DiscoveryStepProps) {
  const [selectedPains, setSelectedPains] = useState<Record<number, number>>({});
  
  // Modal de solução
  const [showSolutionModal, setShowSolutionModal] = useState(false);
  const [solutionType, setSolutionType] = useState<string>("");
  const [solutionName, setSolutionName] = useState("");
  const [solutionDescription, setSolutionDescription] = useState("");
  
  // Insights da IA
  const [insights, setInsights] = useState<SolutionInsights | null>(null);
  const [showInsightsStep, setShowInsightsStep] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Histórico de textos aprovados
  const [showApprovedTexts, setShowApprovedTexts] = useState(false);
  
  // Dialog de cliente ideal para redescobrir dores
  const [showIdealClientDialog, setShowIdealClientDialog] = useState(false);
  const [idealClient, setIdealClient] = useState("");
  
  // Estados para adicionar dores manuais
  const [showAddPainDialog, setShowAddPainDialog] = useState(false);
  const [newPainName, setNewPainName] = useState("");
  const [newPainDescription, setNewPainDescription] = useState("");
  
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
  const [isAnalyzingRelated, setIsAnalyzingRelated] = useState(false);
  
  const { data: pains, isLoading: painsLoading, refetch } = trpc.pain.list.useQuery({ projectId });
  const { data: approvedTexts } = trpc.carousel.listApprovedTexts.useQuery({ projectId });
  
  const discoverPains = trpc.pain.discover.useMutation({
    onSuccess: () => {
      toast.success("Dores descobertas com sucesso!");
      refetch();
    },
    onError: (error) => {
      toast.error("Erro ao descobrir dores: " + error.message);
    },
  });

  const analyzeSolution = trpc.carousel.analyzeSolution.useMutation({
    onSuccess: (data) => {
      setInsights(data);
      setShowInsightsStep(true);
      setIsAnalyzing(false);
    },
    onError: (error) => {
      toast.error("Erro ao analisar solução: " + error.message);
      setIsAnalyzing(false);
    },
  });
  
  const generateCarousels = trpc.carousel.generate.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.count} carrosséis gerados com sucesso!`);
      setShowSolutionModal(false);
      setShowInsightsStep(false);
      setInsights(null);
      onComplete();
    },
    onError: (error) => {
      toast.error("Erro ao gerar carrosséis: " + error.message);
    },
  });

  // Mutation para criar dor manual
  const createManualPain = trpc.pain.createManual.useMutation({
    onSuccess: () => {
      toast.success("Dor adicionada com sucesso!");
      refetch();
      setShowAddPainDialog(false);
      setNewPainName("");
      setNewPainDescription("");
    },
    onError: (error) => {
      toast.error("Erro ao adicionar dor: " + error.message);
    },
  });

  // Mutation para analisar dores relacionadas
  const analyzeRelated = trpc.pain.analyzeRelated.useMutation({
    onSuccess: (data) => {
      setRelatedPains(data.relatedPains);
      setShowSuggestionsDialog(true);
      setIsAnalyzingRelated(false);
    },
    onError: (error) => {
      toast.error("Erro ao analisar dor: " + error.message);
      setIsAnalyzingRelated(false);
    },
  });

  const handleDiscover = () => {
    setShowIdealClientDialog(true);
  };
  
  const handleConfirmDiscover = () => {
    setShowIdealClientDialog(false);
    discoverPains.mutate({ 
      projectId, 
      niche,
      idealClient: idealClient || undefined
    });
  };

  const handleTogglePain = (painId: number, recommendedCount: number) => {
    setSelectedPains(prev => {
      if (prev[painId] !== undefined) {
        const newState = { ...prev };
        delete newState[painId];
        return newState;
      }
      return { ...prev, [painId]: recommendedCount };
    });
  };

  const handleCountChange = (painId: number, count: number) => {
    setSelectedPains(prev => ({ ...prev, [painId]: count }));
  };

  // Handlers para dores manuais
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
        setIsAnalyzingRelated(true);
        analyzeRelated.mutate({
          projectId,
          painName,
          painDescription: painDescription || undefined,
          niche,
        });
      }
    });
  };

  const handleAddSuggestedPain = (pain: typeof relatedPains[0]) => {
    createManualPain.mutate({
      projectId,
      name: pain.name,
      description: pain.description,
    });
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

  const handleOpenSolutionModal = () => {
    const painsToGenerate = Object.entries(selectedPains).filter(([_, count]) => count > 0);
    if (painsToGenerate.length === 0) {
      toast.error("Selecione pelo menos uma dor");
      return;
    }
    setShowSolutionModal(true);
  };

  const handleAnalyzeSolution = () => {
    if (!solutionType) {
      toast.error("Selecione o tipo de solução");
      return;
    }
    if (!solutionName.trim()) {
      toast.error("Digite o nome da solução");
      return;
    }

    setIsAnalyzing(true);
    analyzeSolution.mutate({
      projectId,
      niche,
      solutionType,
      solutionName: solutionName.trim(),
      solutionDescription: solutionDescription.trim(),
    });
  };

  const handleGenerateWithInsights = () => {
    const painsToGenerate = Object.entries(selectedPains).map(([painId, count]) => {
      const pain = pains?.find(p => p.id === parseInt(painId));
      return {
        painId: parseInt(painId),
        painName: pain?.name || "",
        count,
      };
    }).filter(p => p.count > 0);

    generateCarousels.mutate({ 
      projectId, 
      batchId,
      pains: painsToGenerate,
      solutionType,
      solutionName: solutionName.trim(),
      solutionDescription: solutionDescription.trim(),
      insights: insights || undefined,
    });
  };

  const totalCarousels = Object.values(selectedPains).reduce((sum, count) => sum + count, 0);

  return (
    <div className="space-y-4">
      <Card className="bg-white/10 border-white/20 text-white">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Search className="h-4 w-4 text-yellow-400" />
            Descoberta de Dores
          </CardTitle>
          <CardDescription className="text-purple-200 text-xs">
            IA identifica as dores do nicho "{niche}"
          </CardDescription>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          {!pains || pains.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-purple-200 text-sm mb-3">
                Clique para descobrir as dores do seu nicho
              </p>
              <Button 
                onClick={handleDiscover}
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-sm h-9"
                disabled={discoverPains.isPending}
              >
                {discoverPains.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    Descobrindo...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-1" />
                    Descobrir Dores
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-purple-200 text-xs">
                  {pains.length} dores encontradas
                </p>
                <div className="flex gap-1 flex-wrap">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setShowAddPainDialog(true)}
                    className="border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10 h-7 px-2 text-xs"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Adicionar
                  </Button>
                  {approvedTexts && approvedTexts.length > 0 && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setShowApprovedTexts(true)}
                      className="border-green-500/50 text-green-400 hover:bg-green-500/10 h-7 px-2 text-xs"
                    >
                      <History className="h-3 w-3 mr-1" />
                      {approvedTexts.length}
                    </Button>
                  )}
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={handleDiscover}
                    className="border-white/20 text-white hover:bg-white/10 h-7 px-2 text-xs"
                    disabled={discoverPains.isPending}
                  >
                    {discoverPains.isPending ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      "Redescobrir"
                    )}
                  </Button>
                </div>
              </div>

              <div className="grid gap-2">
                {pains.map((pain) => (
                  <Card 
                    key={pain.id} 
                    className={`bg-white/5 border-white/10 transition-colors ${
                      selectedPains[pain.id] !== undefined ? 'border-yellow-500/50 bg-yellow-500/10' : ''
                    }`}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start gap-2">
                        <Checkbox
                          id={`pain-${pain.id}`}
                          checked={selectedPains[pain.id] !== undefined}
                          onCheckedChange={() => handleTogglePain(pain.id, pain.recommendedCount)}
                          className="mt-0.5 border-white/40 data-[state=checked]:bg-yellow-500 data-[state=checked]:border-yellow-500"
                        />
                        <div className="flex-1 min-w-0">
                          <Label 
                            htmlFor={`pain-${pain.id}`}
                            className="text-white font-semibold cursor-pointer text-sm"
                          >
                            {pain.name}
                          </Label>
                          <p className="text-xs text-purple-300 mt-0.5 line-clamp-2">{pain.description}</p>
                          
                          {selectedPains[pain.id] !== undefined && (
                            <div className="mt-2 flex items-center gap-2">
                              <Label className="text-xs text-purple-200">Qtd:</Label>
                              <Input
                                type="number"
                                min={1}
                                max={50}
                                value={selectedPains[pain.id]}
                                onChange={(e) => handleCountChange(pain.id, parseInt(e.target.value) || 1)}
                                className="w-16 h-7 bg-white/10 border-white/20 text-white text-center text-sm"
                              />
                              <span className="text-[10px] text-purple-400">
                                (rec: {pain.recommendedCount})
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {Object.keys(selectedPains).length > 0 && (
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <div className="text-purple-200 text-sm">
                    <span className="text-yellow-400 font-bold">{totalCarousels}</span> carrosséis
                  </div>
                  <Button 
                    onClick={handleOpenSolutionModal}
                    className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-sm h-8"
                  >
                    Gerar Textos
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de Especificação de Solução */}
      <Dialog open={showSolutionModal} onOpenChange={setShowSolutionModal}>
        <DialogContent className="bg-gray-900 border-purple-500/30 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          {!showInsightsStep ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-xl">
                  <Package className="h-6 w-6 text-yellow-400" />
                  Qual é a sua Solução?
                </DialogTitle>
                <DialogDescription className="text-purple-200">
                  Defina o produto ou serviço que será promovido nos carrosséis. A IA vai analisar e criar textos mais persuasivos.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-4">
                {/* Tipo de Solução */}
                <div className="space-y-3">
                  <Label className="text-white font-semibold">Tipo de Solução</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {SOLUTION_TYPES.map((type) => {
                      const Icon = type.icon;
                      const isSelected = solutionType === type.id;
                      return (
                        <button
                          key={type.id}
                          onClick={() => setSolutionType(type.id)}
                          className={`p-3 rounded-lg border-2 transition-all text-left ${
                            isSelected 
                              ? 'border-yellow-500 bg-yellow-500/20' 
                              : 'border-white/20 bg-white/5 hover:border-white/40'
                          }`}
                        >
                          <Icon className={`h-5 w-5 mb-2 ${isSelected ? 'text-yellow-400' : 'text-purple-300'}`} />
                          <p className={`font-semibold text-sm ${isSelected ? 'text-yellow-400' : 'text-white'}`}>
                            {type.label}
                          </p>
                          <p className="text-xs text-purple-400 mt-1">{type.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Nome da Solução */}
                <div className="space-y-2">
                  <Label className="text-white font-semibold">Nome da Solução *</Label>
                  <Input
                    value={solutionName}
                    onChange={(e) => setSolutionName(e.target.value)}
                    placeholder="Ex: App Meu Mecânico, Curso de Emagrecimento, E-book Receitas Fit..."
                    className="bg-white/10 border-white/20 text-white placeholder:text-purple-400"
                  />
                </div>

                {/* Descrição */}
                <div className="space-y-2">
                  <Label className="text-white font-semibold">
                    Descrição (opcional)
                    <span className="text-purple-400 font-normal ml-2">- Quanto mais detalhes, melhor!</span>
                  </Label>
                  <Textarea
                    value={solutionDescription}
                    onChange={(e) => setSolutionDescription(e.target.value)}
                    placeholder="Descreva as principais funcionalidades, benefícios, diferenciais, público-alvo..."
                    className="bg-white/10 border-white/20 text-white placeholder:text-purple-400 min-h-[100px]"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowSolutionModal(false)}
                  className="border-white/20"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleAnalyzeSolution}
                  disabled={isAnalyzing || !solutionType || !solutionName.trim()}
                  className="bg-gradient-to-r from-purple-500 to-pink-500"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Analisando...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Analisar com IA
                    </>
                  )}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-xl">
                  <Lightbulb className="h-6 w-6 text-yellow-400" />
                  Insights da IA
                </DialogTitle>
                <DialogDescription className="text-purple-200">
                  A IA analisou sua solução e gerou insights para criar textos mais persuasivos.
                </DialogDescription>
              </DialogHeader>

              {insights && (
                <div className="space-y-4 py-4">
                  {/* Solução Selecionada */}
                  <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                    <p className="text-yellow-400 font-semibold text-sm">Solução:</p>
                    <p className="text-white">{solutionName}</p>
                    <p className="text-purple-300 text-sm mt-1">
                      {SOLUTION_TYPES.find(t => t.id === solutionType)?.label}
                    </p>
                  </div>

                  {/* Benefícios */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-400" />
                      <Label className="text-green-400 font-semibold">Principais Benefícios</Label>
                    </div>
                    <div className="grid gap-2">
                      {insights.benefits.map((benefit, i) => (
                        <div key={i} className="flex items-start gap-2 p-2 bg-white/5 rounded">
                          <ArrowRight className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <p className="text-white text-sm">{benefit}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Público-Alvo */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-blue-400" />
                      <Label className="text-blue-400 font-semibold">Público-Alvo</Label>
                    </div>
                    <p className="text-white text-sm p-2 bg-white/5 rounded">{insights.targetAudience}</p>
                  </div>

                  {/* Tom de Voz */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-purple-400" />
                      <Label className="text-purple-400 font-semibold">Tom de Voz Recomendado</Label>
                    </div>
                    <p className="text-white text-sm p-2 bg-white/5 rounded">{insights.toneOfVoice}</p>
                  </div>

                  {/* Palavras-Chave */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Hash className="h-4 w-4 text-pink-400" />
                      <Label className="text-pink-400 font-semibold">Palavras-Chave</Label>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {insights.keywords.map((keyword, i) => (
                        <span key={i} className="px-2 py-1 bg-pink-500/20 text-pink-300 text-xs rounded-full">
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowInsightsStep(false);
                    setInsights(null);
                  }}
                  className="border-white/20"
                >
                  Voltar
                </Button>
                <Button
                  onClick={handleGenerateWithInsights}
                  disabled={generateCarousels.isPending}
                  className="bg-gradient-to-r from-green-500 to-emerald-500"
                >
                  {generateCarousels.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Gerando {totalCarousels} textos...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Gerar {totalCarousels} Carrosséis
                    </>
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal de Textos Aprovados */}
      <Dialog open={showApprovedTexts} onOpenChange={setShowApprovedTexts}>
        <DialogContent className="bg-gray-900 border-green-500/30 text-white max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5 text-green-400" />
              Textos Aprovados
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              Histórico de textos que você aprovou anteriormente. Clique para reutilizar.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-4">
            {approvedTexts && approvedTexts.length > 0 ? (
              approvedTexts.map((text) => (
                <Card key={text.id} className="bg-white/5 border-white/10">
                  <CardContent className="py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-yellow-400 font-semibold text-sm truncate">
                          {text.title || text.hookText?.substring(0, 50)}
                        </p>
                        <p className="text-purple-300 text-xs mt-1">
                          {text.painName} • {text.solutionType}
                        </p>
                        <p className="text-white/70 text-xs mt-1 line-clamp-2">
                          {text.hookText}
                        </p>
                      </div>
                      <span className="text-xs text-purple-400 whitespace-nowrap">
                        Usado {text.usageCount}x
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <p className="text-center text-purple-300 py-8">
                Nenhum texto aprovado ainda. Aprove carrosséis para criar um histórico.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Cliente Ideal */}
      <Dialog open={showIdealClientDialog} onOpenChange={setShowIdealClientDialog}>
        <DialogContent className="bg-gray-900 border-white/10 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Target className="h-5 w-5 text-yellow-400" />
              Defina seu Cliente Ideal
            </DialogTitle>
            <DialogDescription className="text-purple-300">
              Descreva o cliente perfeito para seu produto - aquele para quem sua solução é a resposta ideal.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
              <h4 className="text-yellow-400 font-semibold text-sm mb-2 flex items-center gap-2">
                <Lightbulb className="h-4 w-4" />
                Como pensar no cliente ideal?
              </h4>
              <ul className="text-sm text-purple-200 space-y-2">
                <li>• <strong>Quem mais precisa</strong> do seu produto? Quem tem a dor mais intensa?</li>
                <li>• <strong>Para quem seu produto</strong> é a solução perfeita, não apenas "uma opção"?</li>
                <li>• <strong>Quem já tentou outras soluções</strong> e não conseguiu resolver?</li>
                <li>• <strong>Qual situação de vida</strong> faz a pessoa estar pronta para comprar?</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <Label className="text-white">Descreva seu cliente ideal</Label>
              <Textarea
                placeholder="Ex: Mães de primeira viagem, entre 25-35 anos, que trabalham fora e sentem culpa por não ter tempo suficiente com o bebê. Já tentaram várias rotinas mas nenhuma funcionou. Estão exaustas e precisam de uma solução prática que funcione na correria do dia a dia."
                value={idealClient}
                onChange={(e) => setIdealClient(e.target.value)}
                className="bg-white/5 border-white/20 text-white min-h-[120px]"
              />
              <p className="text-xs text-purple-400">
                Quanto mais específico, melhores serão as dores descobertas pela IA.
              </p>
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowIdealClientDialog(false);
                // Descobrir sem cliente ideal específico
                discoverPains.mutate({ projectId, niche });
              }}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Pular
            </Button>
            <Button
              onClick={handleConfirmDiscover}
              className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
              disabled={discoverPains.isPending}
            >
              {discoverPains.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Descobrindo...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Descobrir Dores
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog para adicionar dor manualmente */}
      <Dialog open={showAddPainDialog} onOpenChange={setShowAddPainDialog}>
        <DialogContent className="bg-gradient-to-br from-purple-900 to-purple-800 border-white/20 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-yellow-400" />
              Adicionar Dor Manualmente
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              Adicione uma dor que você já conhece do seu público
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-white">Nome da Dor *</Label>
              <Input
                placeholder="Ex: Dificuldade em encontrar clientes"
                value={newPainName}
                onChange={(e) => setNewPainName(e.target.value)}
                className="bg-white/5 border-white/20 text-white"
              />
            </div>
            
            <div className="space-y-2">
              <Label className="text-white">Descrição (opcional)</Label>
              <Textarea
                placeholder="Descreva a dor em mais detalhes..."
                value={newPainDescription}
                onChange={(e) => setNewPainDescription(e.target.value)}
                className="bg-white/5 border-white/20 text-white min-h-[80px]"
              />
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowAddPainDialog(false);
                setNewPainName("");
                setNewPainDescription("");
              }}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleAddManualPain}
              className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
              disabled={createManualPain.isPending || !newPainName.trim()}
            >
              {createManualPain.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Adicionando...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de sugestões de dores relacionadas */}
      <Dialog open={showSuggestionsDialog} onOpenChange={setShowSuggestionsDialog}>
        <DialogContent className="bg-gradient-to-br from-purple-900 to-purple-800 border-white/20 text-white max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-yellow-400" />
              Dores Relacionadas Sugeridas pela IA
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              A IA identificou estas dores relacionadas. Clique para adicionar.
            </DialogDescription>
          </DialogHeader>
          
          {isAnalyzingRelated ? (
            <div className="flex flex-col items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-yellow-400 mb-4" />
              <p className="text-purple-200">Analisando dores relacionadas...</p>
            </div>
          ) : (
            <div className="space-y-3 py-4">
              {relatedPains.map((pain, index) => (
                <Card key={index} className="bg-white/5 border-white/10">
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-white font-semibold text-sm">{pain.name}</h4>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              pain.relationType === 'causa' ? 'border-red-500/50 text-red-400' :
                              pain.relationType === 'consequencia' ? 'border-orange-500/50 text-orange-400' :
                              pain.relationType === 'emocional' ? 'border-purple-500/50 text-purple-400' :
                              'border-green-500/50 text-green-400'
                            }`}
                          >
                            {pain.relationType === 'causa' ? 'Causa' :
                             pain.relationType === 'consequencia' ? 'Consequência' :
                             pain.relationType === 'emocional' ? 'Emocional' : 'Prática'}
                          </Badge>
                        </div>
                        <p className="text-xs text-purple-300 line-clamp-2">{pain.description}</p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleAddSuggestedPain(pain)}
                        className="bg-yellow-500 hover:bg-yellow-400 text-black h-7 px-2 text-xs"
                        disabled={createManualPain.isPending}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Adicionar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {relatedPains.length === 0 && (
                <p className="text-center text-purple-300 py-4">Nenhuma sugestão disponível</p>
              )}
            </div>
          )}
          
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowSuggestionsDialog(false)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Fechar
            </Button>
            {relatedPains.length > 0 && (
              <Button
                onClick={handleAddAllSuggestions}
                className="bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold"
                disabled={createManualPain.isPending}
              >
                <Check className="h-4 w-4 mr-2" />
                Adicionar Todas ({relatedPains.length})
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
