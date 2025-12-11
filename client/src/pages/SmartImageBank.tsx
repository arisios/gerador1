import { useState, useEffect } from "react";
import { useParams, useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, ArrowRight, Upload, Sparkles, Image as ImageIcon, Video, Loader2, Check, Edit2, RefreshCw, Wand2, User, X, Plus, Minus } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

interface PromptSuggestion {
  category: string;
  prompt: string;
  count: number;
  slideTypes: string[];
  description: string;
  generatedImages?: string[];
}

export default function SmartImageBank() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const projectId = parseInt(id || "0");
  
  const [activeTab, setActiveTab] = useState<"carousels" | "reels">("carousels");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [carouselPrompts, setCarouselPrompts] = useState<PromptSuggestion[]>([]);
  const [reelPrompts, setReelPrompts] = useState<PromptSuggestion[]>([]);
  const [editingPrompt, setEditingPrompt] = useState<{ index: number; type: "carousel" | "reel" } | null>(null);
  const [editedPromptText, setEditedPromptText] = useState("");
  const [generatingIndex, setGeneratingIndex] = useState<number | null>(null);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [showReferenceDialog, setShowReferenceDialog] = useState(false);
  const [generateCount, setGenerateCount] = useState<Record<string, number>>({});
  const [showAddTypeDialog, setShowAddTypeDialog] = useState(false);
  const [newTypeData, setNewTypeData] = useState({ category: '', description: '', prompt: '', count: 5, slideTypes: ['GANCHO'] });
  
  const { data: project } = trpc.project.getById.useQuery({ id: projectId });
  const { data: existingImages, refetch: refetchImages } = trpc.image.list.useQuery({ projectId });
  const { data: referenceImages } = trpc.referenceImage.list.useQuery();
  
  const analyzePromptsMutation = trpc.imageAnalysis.analyzePrompts.useMutation({
    onSuccess: (data) => {
      setCarouselPrompts(data.carouselPrompts);
      setReelPrompts(data.reelPrompts);
      setIsAnalyzing(false);
      toast.success(`Análise concluída! ${data.totalCarouselImages} imagens para carrosséis, ${data.totalReelImages} para reels`);
    },
    onError: (error: { message: string }) => {
      setIsAnalyzing(false);
      toast.error("Erro ao analisar: " + error.message);
    }
  });
  
  const generateImageMutation = trpc.aiImage.generateBatch.useMutation({
    onSuccess: () => {
      refetchImages();
    },
    onError: (error: { message: string }) => {
      toast.error("Erro ao gerar: " + error.message);
    }
  });
  
  const uploadImageMutation = trpc.image.upload.useMutation({
    onSuccess: () => {
      toast.success("Imagem enviada com sucesso!");
      setUploadingIndex(null);
      refetchImages();
    },
    onError: (error) => {
      toast.error("Erro ao enviar: " + error.message);
      setUploadingIndex(null);
    }
  });
  
  // Auto-analyze on mount if no prompts
  useEffect(() => {
    if (projectId && carouselPrompts.length === 0 && !isAnalyzing) {
      handleAnalyze();
    }
  }, [projectId]);
  
  const handleAnalyze = () => {
    setIsAnalyzing(true);
    analyzePromptsMutation.mutate({ projectId });
  };
  
  const handleEditPrompt = (index: number, type: "carousel" | "reel") => {
    const prompts = type === "carousel" ? carouselPrompts : reelPrompts;
    setEditingPrompt({ index, type });
    setEditedPromptText(prompts[index].prompt);
  };
  
  const handleSavePrompt = () => {
    if (!editingPrompt) return;
    
    if (editingPrompt.type === "carousel") {
      const updated = [...carouselPrompts];
      updated[editingPrompt.index].prompt = editedPromptText;
      setCarouselPrompts(updated);
    } else {
      const updated = [...reelPrompts];
      updated[editingPrompt.index].prompt = editedPromptText;
      setReelPrompts(updated);
    }
    
    setEditingPrompt(null);
    toast.success("Prompt atualizado!");
  };
  
  const handleGenerate = async (index: number, type: "carousel" | "reel", customCount?: number) => {
    const prompts = type === "carousel" ? carouselPrompts : reelPrompts;
    const prompt = prompts[index];
    const countKey = `${type}-${index}`;
    const count = customCount || generateCount[countKey] || prompt.count;
    
    setGeneratingIndex(index);
    
    // Generate images for this prompt
    const slideType = prompt.slideTypes[0]?.toLowerCase().replace('_', '') || "hook";
    const validType = ["hook", "slide1", "slide2", "msgSub", "cta"].includes(slideType) 
      ? slideType as "hook" | "slide1" | "slide2" | "msgSub" | "cta"
      : "hook";
    
    try {
      await generateImageMutation.mutateAsync({
        projectId,
        type: validType,
        count: count,
        customPrompt: prompt.prompt,
      });
      toast.success(`${count} imagem(ns) gerada(s) com sucesso!`);
    } catch (error) {
      console.error("Error generating images:", error);
    }
    
    setGeneratingIndex(null);
  };
  
  // Generate all images in batch
  const handleGenerateAll = async () => {
    const prompts = activeTab === "carousels" ? carouselPrompts : reelPrompts;
    const incompletePrompts = prompts.filter((p) => {
      const images = getImagesForCategory(p.category, p.slideTypes);
      return images.length < p.count;
    });
    
    if (incompletePrompts.length === 0) {
      toast.info("Todas as imagens já foram geradas!");
      return;
    }
    
    setIsGeneratingAll(true);
    setGenerationProgress(0);
    
    let completed = 0;
    const total = incompletePrompts.length;
    
    for (const prompt of incompletePrompts) {
      const slideType = prompt.slideTypes[0]?.toLowerCase().replace('_', '') || "hook";
      const validType = ["hook", "slide1", "slide2", "msgSub", "cta"].includes(slideType) 
        ? slideType as "hook" | "slide1" | "slide2" | "msgSub" | "cta"
        : "hook";
      
      const images = getImagesForCategory(prompt.category, prompt.slideTypes);
      const needed = Math.max(0, prompt.count - images.length);
      
      if (needed > 0) {
        try {
          await generateImageMutation.mutateAsync({
            projectId,
            type: validType,
            count: needed,
            customPrompt: prompt.prompt,
          });
        } catch (error) {
          console.error("Error generating images:", error);
        }
      }
      
      completed++;
      setGenerationProgress(Math.round((completed / total) * 100));
    }
    
    setIsGeneratingAll(false);
    setGenerationProgress(0);
    toast.success("Geração em lote concluída!");
    refetchImages();
  };
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number, type: "carousel" | "reel") => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const prompts = type === "carousel" ? carouselPrompts : reelPrompts;
    const prompt = prompts[index];
    
    setUploadingIndex(index);
    
    for (const file of Array.from(files)) {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(",")[1];
        try {
          await uploadImageMutation.mutateAsync({
            projectId,
            type: (prompt.slideTypes[0]?.toLowerCase().replace('_', '') || "hook") as "hook" | "slide1" | "slide2" | "msgSub" | "cta",
            filename: file.name,
            base64Data: base64,
            mimeType: file.type,
          });
        } catch (error) {
          console.error("Error uploading:", error);
        }
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleReferenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = () => {
      setReferenceImage(reader.result as string);
      setShowReferenceDialog(false);
      toast.success("Imagem de referência selecionada!");
    };
    reader.readAsDataURL(file);
  };
  
  const getImagesForCategory = (category: string, slideTypes: string[]) => {
    if (!existingImages) return [];
    // Map slideTypes to database enum values
    const typeMapping: Record<string, string> = {
      'gancho': 'hook',
      'slide_1': 'slide1',
      'slide_2': 'slide2',
      'msg_sub': 'msgSub',
      'cta': 'cta',
      'hook': 'hook',
      'slide1': 'slide1',
      'slide2': 'slide2',
      'msgsub': 'msgSub',
    };
    
    const mappedTypes = slideTypes.map(st => {
      const normalized = st.toLowerCase().replace(' ', '_');
      return typeMapping[normalized] || normalized;
    });
    
    return existingImages.filter((img) => 
      mappedTypes.includes(img.type?.toLowerCase() || '')
    );
  };
  
  // Calculate total progress
  const calculateTotalProgress = () => {
    const prompts = activeTab === "carousels" ? carouselPrompts : reelPrompts;
    if (prompts.length === 0) return { total: 0, completed: 0, percentage: 0 };
    
    let total = 0;
    let completed = 0;
    
    for (const prompt of prompts) {
      total += prompt.count;
      const images = getImagesForCategory(prompt.category, prompt.slideTypes);
      completed += Math.min(images.length, prompt.count);
    }
    
    return {
      total,
      completed,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  };
  
  const progress = calculateTotalProgress();
  const isAllComplete = progress.percentage === 100;
  
  const renderPromptCard = (prompt: PromptSuggestion, index: number, type: "carousel" | "reel") => {
    const images = getImagesForCategory(prompt.category, prompt.slideTypes);
    const isGenerating = generatingIndex === index;
    const isUploading = uploadingIndex === index;
    const cardProgress = Math.min((images.length / prompt.count) * 100, 100);
    const isComplete = images.length >= prompt.count;
    
    return (
      <Card key={`${type}-${index}`} className={`border-2 ${isComplete ? 'border-green-500/50 bg-green-500/5' : 'border-purple-500/30'}`}>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant={isComplete ? "default" : "secondary"} className={isComplete ? "bg-green-500" : ""}>
                {isComplete ? <Check className="w-3 h-3 mr-1" /> : null}
                {images.length}/{prompt.count}
              </Badge>
              <Badge variant="outline">{prompt.category}</Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleEditPrompt(index, type)}
            >
              <Edit2 className="w-4 h-4" />
            </Button>
          </div>
          <CardTitle className="text-base">{prompt.description}</CardTitle>
          <CardDescription className="text-xs">
            Para: {prompt.slideTypes.join(", ")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Prompt Preview */}
          <div className="bg-black/20 rounded-lg p-3 text-sm text-gray-300 line-clamp-3">
            {prompt.prompt}
          </div>
          
          {/* Progress */}
          <div className="space-y-1">
            <Progress value={cardProgress} className="h-2" />
            <p className="text-xs text-gray-400">
              {images.length} de {prompt.count} imagens
            </p>
          </div>
          
          {/* Generated Images Preview */}
          {images.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {images.slice(0, 4).map((img: { url: string }, i: number) => (
                <img
                  key={i}
                  src={img.url}
                  alt=""
                  className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                />
              ))}
              {images.length > 4 && (
                <div className="w-16 h-16 bg-black/30 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-sm text-gray-400">+{images.length - 4}</span>
                </div>
              )}
            </div>
          )}
          
          {/* Actions */}
          <div className="space-y-2">
            {/* Quantity Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">Quantidade:</span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => {
                    const key = `${type}-${index}`;
                    const current = generateCount[key] || prompt.count;
                    if (current > 1) {
                      setGenerateCount({ ...generateCount, [key]: current - 1 });
                    }
                  }}
                >
                  <Minus className="w-3 h-3" />
                </Button>
                <span className="w-8 text-center text-sm font-medium">
                  {generateCount[`${type}-${index}`] || prompt.count}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => {
                    const key = `${type}-${index}`;
                    const current = generateCount[key] || prompt.count;
                    if (current < 20) {
                      setGenerateCount({ ...generateCount, [key]: current + 1 });
                    }
                  }}
                >
                  <Plus className="w-3 h-3" />
                </Button>
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button
                variant="default"
                size="sm"
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500"
                onClick={() => handleGenerate(index, type)}
                disabled={isGenerating || isGeneratingAll}
              >
                {isGenerating ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4 mr-2" />
                )}
                Gerar com IA
              </Button>
              
              <Label className="flex-1">
              <Input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleFileUpload(e, index, type)}
                disabled={isUploading}
              />
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                asChild
                disabled={isUploading}
              >
                <span>
                  {isUploading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4 mr-2" />
                  )}
                  Upload
                </span>
              </Button>
            </Label>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 text-white">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-purple-900/80 backdrop-blur-sm border-b border-purple-700/50">
        <div className="container py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate(`/project/${projectId}`)}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold">{project?.name || "Projeto"}</h1>
                <p className="text-sm text-purple-300">Banco de Imagens Inteligente</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleAnalyze}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                Reanalisar
              </Button>
              <Button
                variant="default"
                size="sm"
                className="bg-green-600 hover:bg-green-700"
                onClick={() => navigate(`/project/${projectId}`)}
              >
                Continuar
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Progress Bar */}
      <div className="container py-4">
        <Card className="bg-purple-800/50 border-purple-700">
          <CardContent className="py-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium">Progresso Total:</span>
                <Badge variant={isAllComplete ? "default" : "secondary"} className={isAllComplete ? "bg-green-500" : ""}>
                  {progress.completed}/{progress.total} imagens
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                {/* Reference Image Selector */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowReferenceDialog(true)}
                  className={referenceImage ? "border-green-500 text-green-400" : ""}
                >
                  <User className="w-4 h-4 mr-2" />
                  {referenceImage ? "Referência ✓" : "Selecionar Referência"}
                </Button>
                
                {/* Generate All Button */}
                <Button
                  variant="default"
                  size="sm"
                  className="bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600"
                  onClick={handleGenerateAll}
                  disabled={isGeneratingAll || isAllComplete}
                >
                  {isGeneratingAll ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Gerando... {generationProgress}%
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Gerar Todas
                    </>
                  )}
                </Button>
              </div>
            </div>
            <Progress value={progress.percentage} className="h-3" />
            {isGeneratingAll && (
              <p className="text-xs text-purple-300 mt-2 text-center">
                Gerando imagens em lote... Por favor, aguarde.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* Content */}
      <div className="container py-2 pb-8">
        {isAnalyzing ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-12 h-12 animate-spin text-purple-400 mb-4" />
            <p className="text-lg text-purple-300">Analisando textos e sugerindo imagens...</p>
            <p className="text-sm text-purple-400 mt-2">A IA está identificando os tipos de imagens necessárias</p>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "carousels" | "reels")}>
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="carousels" className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                Tipos de Imagem ({carouselPrompts.length})
              </TabsTrigger>
              <TabsTrigger value="reels" className="flex items-center gap-2">
                <Video className="w-4 h-4" />
                Tipos de Vídeo ({reelPrompts.length})
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="carousels">
              {carouselPrompts.length === 0 ? (
                <Card className="border-dashed border-2 border-purple-500/30">
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <ImageIcon className="w-12 h-12 text-purple-400 mb-4" />
                    <p className="text-lg text-purple-300 mb-2">Nenhum prompt analisado</p>
                    <p className="text-sm text-purple-400 mb-4">Clique em "Reanalisar" para gerar sugestões de imagens</p>
                    <Button onClick={handleAnalyze} disabled={isAnalyzing}>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Analisar Textos
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {carouselPrompts.map((prompt, index) => renderPromptCard(prompt, index, "carousel"))}
                  </div>
                  {/* Add New Type Button */}
                  <Card 
                    className="border-dashed border-2 border-purple-500/30 cursor-pointer hover:border-purple-400/50 transition-colors"
                    onClick={() => {
                      setNewTypeData({ category: '', description: '', prompt: '', count: 5, slideTypes: ['GANCHO'] });
                      setShowAddTypeDialog(true);
                    }}
                  >
                    <CardContent className="flex items-center justify-center py-8">
                      <Plus className="w-6 h-6 mr-2 text-purple-400" />
                      <span className="text-purple-300">Adicionar Novo Tipo de Imagem</span>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="reels">
              {reelPrompts.length === 0 ? (
                <Card className="border-dashed border-2 border-purple-500/30">
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Video className="w-12 h-12 text-purple-400 mb-4" />
                    <p className="text-lg text-purple-300 mb-2">Nenhum prompt de Reel</p>
                    <p className="text-sm text-purple-400">Os prompts de Reels aparecerão aqui após a análise</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {reelPrompts.map((prompt, index) => renderPromptCard(prompt, index, "reel"))}
                  </div>
                  {/* Add New Type Button */}
                  <Card 
                    className="border-dashed border-2 border-purple-500/30 cursor-pointer hover:border-purple-400/50 transition-colors"
                    onClick={() => {
                      setNewTypeData({ category: '', description: '', prompt: '', count: 5, slideTypes: ['GANCHO'] });
                      setShowAddTypeDialog(true);
                    }}
                  >
                    <CardContent className="flex items-center justify-center py-8">
                      <Plus className="w-6 h-6 mr-2 text-purple-400" />
                      <span className="text-purple-300">Adicionar Novo Tipo de Vídeo</span>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
      
      {/* Edit Prompt Dialog */}
      <Dialog open={editingPrompt !== null} onOpenChange={() => setEditingPrompt(null)}>
        <DialogContent className="bg-purple-900 border-purple-700">
          <DialogHeader>
            <DialogTitle>Editar Prompt</DialogTitle>
            <DialogDescription>
              Ajuste o prompt para gerar imagens mais adequadas ao seu conteúdo
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={editedPromptText}
            onChange={(e) => setEditedPromptText(e.target.value)}
            rows={6}
            className="bg-black/20 border-purple-700"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingPrompt(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSavePrompt}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Reference Image Dialog */}
      <Dialog open={showReferenceDialog} onOpenChange={setShowReferenceDialog}>
        <DialogContent className="bg-purple-900 border-purple-700">
          <DialogHeader>
            <DialogTitle>Imagem de Referência</DialogTitle>
            <DialogDescription>
              Selecione uma imagem de referência para manter consistência visual nas imagens geradas (mesma pessoa, estilo, etc.)
            </DialogDescription>
          </DialogHeader>
          
          {referenceImage && (
            <div className="relative">
              <img src={referenceImage} alt="Referência" className="w-full h-48 object-cover rounded-lg" />
              <Button
                variant="destructive"
                size="icon"
                className="absolute top-2 right-2"
                onClick={() => setReferenceImage(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}
          
          {/* Existing Reference Images */}
          {referenceImages && referenceImages.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-purple-300">Imagens de referência salvas:</p>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {referenceImages.map((img: { id: number; url: string }) => (
                  <img
                    key={img.id}
                    src={img.url}
                    alt="Referência"
                    className={`w-16 h-16 object-cover rounded-lg cursor-pointer border-2 ${
                      referenceImage === img.url ? 'border-green-500' : 'border-transparent'
                    }`}
                    onClick={() => {
                      setReferenceImage(img.url);
                      setShowReferenceDialog(false);
                      toast.success("Imagem de referência selecionada!");
                    }}
                  />
                ))}
              </div>
            </div>
          )}
          
          <Label className="cursor-pointer">
            <Input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleReferenceUpload}
            />
            <Button variant="outline" className="w-full" asChild>
              <span>
                <Upload className="w-4 h-4 mr-2" />
                Fazer Upload de Nova Referência
              </span>
            </Button>
          </Label>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReferenceDialog(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Add New Type Dialog */}
      <Dialog open={showAddTypeDialog} onOpenChange={setShowAddTypeDialog}>
        <DialogContent className="bg-purple-900 border-purple-700 max-w-lg">
          <DialogHeader>
            <DialogTitle>Adicionar Novo Tipo de {activeTab === "carousels" ? "Imagem" : "Vídeo"}</DialogTitle>
            <DialogDescription>
              Crie uma nova categoria personalizada para gerar imagens específicas
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome da Categoria</Label>
              <Input
                placeholder="Ex: pessoa_sorrindo_celular"
                value={newTypeData.category}
                onChange={(e) => setNewTypeData({ ...newTypeData, category: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                className="bg-black/20 border-purple-700"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Input
                placeholder="Ex: Pessoa feliz usando o aplicativo"
                value={newTypeData.description}
                onChange={(e) => setNewTypeData({ ...newTypeData, description: e.target.value })}
                className="bg-black/20 border-purple-700"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Prompt para Geração</Label>
              <Textarea
                placeholder="Descreva em detalhes a imagem que deseja gerar..."
                value={newTypeData.prompt}
                onChange={(e) => setNewTypeData({ ...newTypeData, prompt: e.target.value })}
                rows={4}
                className="bg-black/20 border-purple-700"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Quantidade Mínima</Label>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setNewTypeData({ ...newTypeData, count: Math.max(1, newTypeData.count - 1) })}
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <span className="w-12 text-center font-medium">{newTypeData.count}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setNewTypeData({ ...newTypeData, count: Math.min(20, newTypeData.count + 1) })}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddTypeDialog(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (!newTypeData.category || !newTypeData.description || !newTypeData.prompt) {
                  toast.error("Preencha todos os campos");
                  return;
                }
                
                const newPrompt: PromptSuggestion = {
                  category: newTypeData.category,
                  description: newTypeData.description,
                  prompt: newTypeData.prompt,
                  count: newTypeData.count,
                  slideTypes: newTypeData.slideTypes,
                };
                
                if (activeTab === "carousels") {
                  setCarouselPrompts([...carouselPrompts, newPrompt]);
                } else {
                  setReelPrompts([...reelPrompts, newPrompt]);
                }
                
                setShowAddTypeDialog(false);
                toast.success("Novo tipo adicionado!");
              }}
            >
              Adicionar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
