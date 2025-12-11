import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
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
import { ArrowLeft, Upload, Sparkles, Image as ImageIcon, Video, Loader2, Check, Edit2, RefreshCw, Wand2 } from "lucide-react";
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
  
  const { data: project } = trpc.project.getById.useQuery({ id: projectId });
  const { data: existingImages, refetch: refetchImages } = trpc.image.list.useQuery({ projectId });
  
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
      toast.success("Imagens geradas com sucesso!");
      setGeneratingIndex(null);
      refetchImages();
    },
    onError: (error: { message: string }) => {
      toast.error("Erro ao gerar: " + error.message);
      setGeneratingIndex(null);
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
  
  const handleGenerate = async (index: number, type: "carousel" | "reel") => {
    const prompts = type === "carousel" ? carouselPrompts : reelPrompts;
    const prompt = prompts[index];
    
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
        count: prompt.count,
        customPrompt: prompt.prompt,
      });
    } catch (error) {
      console.error("Error generating images:", error);
    }
    
    setGeneratingIndex(null);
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
    
    setUploadingIndex(null);
  };
  
  const getImagesForCategory = (category: string, slideTypes: string[]) => {
    if (!existingImages) return [];
    return existingImages.filter((img) => 
      slideTypes.some(st => img.type?.toLowerCase() === st.toLowerCase().replace('_', ''))
    );
  };
  
  const renderPromptCard = (prompt: PromptSuggestion, index: number, type: "carousel" | "reel") => {
    const images = getImagesForCategory(prompt.category, prompt.slideTypes);
    const isGenerating = generatingIndex === index;
    const isUploading = uploadingIndex === index;
    const progress = Math.min((images.length / prompt.count) * 100, 100);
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
            <Progress value={progress} className="h-2" />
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
          <div className="flex gap-2">
            <Button
              variant="default"
              size="sm"
              className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500"
              onClick={() => handleGenerate(index, type)}
              disabled={isGenerating || isComplete}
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
        </CardContent>
      </Card>
    );
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 text-white">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-purple-900/80 backdrop-blur-sm border-b border-purple-700/50">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate(`/project/${projectId}`)}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold">{project?.name || "Projeto"}</h1>
                <p className="text-sm text-purple-300">Banco de Imagens Inteligente</p>
              </div>
            </div>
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
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="container py-6">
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
                Carrosséis ({carouselPrompts.length} tipos)
              </TabsTrigger>
              <TabsTrigger value="reels" className="flex items-center gap-2">
                <Video className="w-4 h-4" />
                Reels ({reelPrompts.length} tipos)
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
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {carouselPrompts.map((prompt, index) => renderPromptCard(prompt, index, "carousel"))}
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
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {reelPrompts.map((prompt, index) => renderPromptCard(prompt, index, "reel"))}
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
    </div>
  );
}
