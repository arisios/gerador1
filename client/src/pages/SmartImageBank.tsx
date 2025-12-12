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
import { ArrowLeft, ArrowRight, Upload, Sparkles, Image as ImageIcon, Video, Loader2, Check, Edit2, RefreshCw, Wand2, User, X, Plus, Minus, Layers } from "lucide-react";
import { toast } from "sonner";

// Tipos de templates de carrossel
const CAROUSEL_TEMPLATES = [
  { id: "educativo", name: "Educativo", slides: 5, description: "Gancho → Problema → Solução → Benefício → CTA" },
  { id: "lista", name: "Lista", slides: 7, description: "Gancho → 5 itens da lista → CTA" },
  { id: "antes_depois", name: "Antes e Depois", slides: 4, description: "Gancho → Antes → Depois → CTA" },
  { id: "dor_solucao", name: "Dor → Solução", slides: 3, description: "Gancho (dor) → Solução → CTA" },
  { id: "storytelling", name: "Storytelling", slides: 6, description: "Gancho → História (3 slides) → Revelação → CTA" },
  { id: "tutorial", name: "Tutorial", slides: 5, description: "Gancho → Passo 1 → Passo 2 → Passo 3 → CTA" },
  { id: "mito_verdade", name: "Mito vs Verdade", slides: 5, description: "Gancho → Mito 1 → Verdade 1 → Mito 2 → Verdade 2" },
  { id: "comparativo", name: "Comparativo", slides: 4, description: "Gancho → Opção A → Opção B → Conclusão" },
  // Templates do Modo Rápido
  { id: "standard", name: "Padrão (Modo Rápido)", slides: 5, description: "Gancho → Slide 1 → Slide 2 → Msg Sub → CTA" },
  { id: "before_after", name: "Antes e Depois (Modo Rápido)", slides: 3, description: "Gancho (Antes) → Transformação → Resultado (Depois)" },
];

// Configuração de slides por template
const TEMPLATE_SLIDE_CONFIG: Record<string, Array<{ id: string; label: string; description: string }>> = {
  // Template before_after (3 slides)
  before_after: [
    { id: "hook", label: "GANCHO (ANTES)", description: "Imagem que mostra a situação ANTES - a dor, o problema" },
    { id: "slide1", label: "TRANSFORMAÇÃO", description: "Imagem que mostra o processo de mudança" },
    { id: "slide2", label: "RESULTADO (DEPOIS)", description: "Imagem que mostra o resultado final - a transformação" },
  ],
  // Template standard (5 slides)
  standard: [
    { id: "hook", label: "GANCHO", description: "Imagem de impacto visual para capturar atenção" },
    { id: "slide1", label: "SLIDE 1", description: "Imagem que ilustra o problema ou contexto" },
    { id: "slide2", label: "SLIDE 2", description: "Imagem que mostra a solução ou benefício" },
    { id: "msgSub", label: "MSG SUB", description: "Mockup de celular ou screenshot do produto" },
    { id: "cta", label: "CTA", description: "Imagem de resultado positivo ou chamada para ação" },
  ],
  // Template educativo (5 slides)
  educativo: [
    { id: "hook", label: "GANCHO", description: "Imagem de impacto visual para capturar atenção" },
    { id: "slide1", label: "PROBLEMA", description: "Imagem que ilustra o problema" },
    { id: "slide2", label: "SOLUÇÃO", description: "Imagem que mostra a solução" },
    { id: "slide3", label: "BENEFÍCIO", description: "Imagem que mostra o benefício" },
    { id: "cta", label: "CTA", description: "Imagem de chamada para ação" },
  ],
};

// Tipos de imagem por posição no slide (fallback)
const SLIDE_IMAGE_TYPES: Record<string, { label: string; description: string }> = {
  hook: { label: "GANCHO", description: "Imagem de impacto visual para capturar atenção" },
  slide1: { label: "SLIDE 1", description: "Imagem que ilustra o problema ou contexto" },
  slide2: { label: "SLIDE 2", description: "Imagem que mostra a solução ou benefício" },
  slide3: { label: "SLIDE 3", description: "Imagem de apoio ou continuação" },
  slide4: { label: "SLIDE 4", description: "Imagem de apoio ou continuação" },
  slide5: { label: "SLIDE 5", description: "Imagem de apoio ou continuação" },
  msgSub: { label: "MSG SUB", description: "Mockup de celular ou screenshot do produto" },
  cta: { label: "CTA", description: "Imagem de resultado positivo ou chamada para ação" },
};

interface TemplateStats {
  templateId: string;
  templateName: string;
  carouselCount: number;
  slideCount: number;
  totalImagesNeeded: number;
  imagesPerSlide: Record<string, number>;
  existingImages: Record<string, number>;
}

export default function SmartImageBank() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const projectId = parseInt(id || "0");
  
  const [activeTab, setActiveTab] = useState<"carousels" | "reels">("carousels");
  const [isLoading, setIsLoading] = useState(true);
  const [templateStats, setTemplateStats] = useState<TemplateStats[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [generateCount, setGenerateCount] = useState<Record<string, number>>({});
  const [generatingTemplate, setGeneratingTemplate] = useState<string | null>(null);
  const [showPromptDialog, setShowPromptDialog] = useState(false);
  const [currentPrompt, setCurrentPrompt] = useState("");
  const [currentSlideType, setCurrentSlideType] = useState("");
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [showImagesDialog, setShowImagesDialog] = useState(false);
  const [uploadingSlideType, setUploadingSlideType] = useState<string | null>(null);
  const [selectedSlideImages, setSelectedSlideImages] = useState<any[]>([]);
  
  const { data: project } = trpc.project.getById.useQuery({ id: projectId });
  const { data: carousels } = trpc.carousel.list.useQuery({ projectId });
  // Filtrar imagens pelo batchId atual do projeto (se existir)
  const { data: existingImages, refetch: refetchImages } = trpc.image.list.useQuery({ 
    projectId,
    batchId: project?.currentBatchId || undefined
  }, { enabled: !!project });
  
  const uploadImageMutation = trpc.image.upload.useMutation({
    onSuccess: () => {
      toast.success("Imagem enviada com sucesso!");
      refetchImages();
      setShowUploadDialog(false);
      setUploadingSlideType(null);
    },
    onError: (error) => {
      toast.error("Erro ao enviar imagem: " + error.message);
    }
  });
  
  const deleteImageMutation = trpc.imageDelete.delete.useMutation({
    onSuccess: () => {
      toast.success("Imagem excluída com sucesso!");
      refetchImages();
    },
    onError: (error) => {
      toast.error("Erro ao excluir imagem: " + error.message);
    }
  });
  
  const savePromptMutation = trpc.template.saveTemplatePrompt.useMutation({
    onSuccess: () => {
      toast.success("Prompt salvo com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao salvar prompt: " + error.message);
    }
  });
  
  const { data: savedPrompts } = trpc.template.getTemplatePrompts.useQuery(
    { projectId, templateType: selectedTemplate || "educativo" },
    { enabled: !!selectedTemplate }
  );
  
  const generateImageMutation = trpc.aiImage.generateBatch.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.generated} imagens geradas com sucesso!`);
      refetchImages();
      setGeneratingTemplate(null);
    },
    onError: (error) => {
      toast.error("Erro ao gerar imagens: " + error.message);
      setGeneratingTemplate(null);
    }
  });
  
  // Calcular estatísticas por template
  useEffect(() => {
    if (carousels && existingImages) {
      const stats: TemplateStats[] = [];
      
      // Agrupar carrosséis por templateType
      const carouselsByTemplate = new Map<string, typeof carousels>();
      carousels.forEach(c => {
        const templateType = c.templateType || "educativo";
        if (!carouselsByTemplate.has(templateType)) {
          carouselsByTemplate.set(templateType, []);
        }
        carouselsByTemplate.get(templateType)!.push(c);
      });
      
      // Calcular estatísticas para cada template
      carouselsByTemplate.forEach((templateCarousels, templateType) => {
        const template = CAROUSEL_TEMPLATES.find(t => t.id === templateType) || CAROUSEL_TEMPLATES[0];
        const carouselCount = templateCarousels.length;
        const slideCount = template.slides;
        
        // Calcular imagens necessárias por tipo de slide
        const imagesPerSlide: Record<string, number> = {};
        const existingPerSlide: Record<string, number> = {};
        
        // Para cada tipo de slide, precisamos de (carouselCount / 3) imagens (reutilização)
        const imagesNeededPerType = Math.ceil(carouselCount / 3);
        
        // Definir quais tipos de slide este template usa
        let slideTypes: string[] = [];
        if (templateType === "before_after") {
          // Template before_after usa: hook (antes), transformation, result (depois)
          slideTypes = ["hook", "transformation", "result"];
        } else if (templateType === "standard") {
          // Template standard usa: hook, slide1, slide2, msgSub, cta
          slideTypes = ["hook", "slide1", "slide2", "msgSub", "cta"];
        } else {
          // Outros templates
          slideTypes = ["hook"];
          for (let i = 1; i < slideCount - 1; i++) {
            slideTypes.push(`slide${i}`);
          }
          slideTypes.push("msgSub", "cta");
        }
        
        slideTypes.forEach(type => {
          imagesPerSlide[type] = imagesNeededPerType;
          existingPerSlide[type] = existingImages.filter(img => img.type === type).length;
        });
        
        const totalImagesNeeded = Object.values(imagesPerSlide).reduce((a, b) => a + b, 0);
        
        stats.push({
          templateId: templateType,
          templateName: template.name,
          carouselCount,
          slideCount,
          totalImagesNeeded,
          imagesPerSlide,
          existingImages: existingPerSlide,
        });
      });
      
      // Ordenar por quantidade de carrosséis (maior primeiro)
      stats.sort((a, b) => b.carouselCount - a.carouselCount);
      
      setTemplateStats(stats);
      setIsLoading(false);
    }
  }, [carousels, existingImages]);
  
  // Calcular progresso total
  const totalNeeded = templateStats.reduce((sum, t) => sum + t.totalImagesNeeded, 0);
  const totalExisting = existingImages?.length || 0;
  const progressPercent = totalNeeded > 0 ? Math.min(100, Math.round((totalExisting / totalNeeded) * 100)) : 0;
  
  const handleGenerateForTemplate = (templateId: string, slideType: string) => {
    const template = templateStats.find(t => t.templateId === templateId);
    if (!template) return;
    
    const count = generateCount[`${templateId}-${slideType}`] || 3;
    const slideInfo = SLIDE_IMAGE_TYPES[slideType as keyof typeof SLIDE_IMAGE_TYPES];
    
    // Verificar se existe prompt salvo para este template/slide
    const savedPrompt = savedPrompts?.find(p => p.slideType === slideType);
    
    // Usar prompt salvo ou gerar novo baseado no template e tipo de slide
    const prompt = savedPrompt?.prompt || `${slideInfo.description}. Nicho: ${project?.niche || 'geral'}. Estilo profissional para TikTok/Instagram.`;
    
    setCurrentPrompt(prompt);
    setCurrentSlideType(slideType);
    setSelectedTemplate(templateId);
    setShowPromptDialog(true);
  };
  
  const handleConfirmGenerate = () => {
    if (!selectedTemplate || !currentSlideType) return;
    
    const count = generateCount[`${selectedTemplate}-${currentSlideType}`] || 3;
    
    setGeneratingTemplate(`${selectedTemplate}-${currentSlideType}`);
    setShowPromptDialog(false);
    
    // Salvar o prompt para reutilização futura
    savePromptMutation.mutate({
      projectId,
      templateType: selectedTemplate,
      slideType: currentSlideType,
      prompt: currentPrompt,
    });
    
    generateImageMutation.mutate({
      projectId,
      type: currentSlideType as any,
      customPrompt: currentPrompt,
      count,
    });
  };
  
  const handleUploadForSlide = (slideType: string) => {
    const slideInfo = SLIDE_IMAGE_TYPES[slideType as keyof typeof SLIDE_IMAGE_TYPES];
    const prompt = `${slideInfo?.description || 'Imagem para o slide'}. Nicho: ${project?.niche || 'geral'}. Estilo profissional para TikTok/Instagram.`;
    setCurrentPrompt(prompt);
    setCurrentSlideType(slideType);
    setShowUploadDialog(true);
  };
  
  const handleViewImages = (slideType: string) => {
    const images = existingImages?.filter(img => img.type === slideType) || [];
    setSelectedSlideImages(images);
    setCurrentSlideType(slideType);
    setShowImagesDialog(true);
  };
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploadingSlideType(currentSlideType);
    
    // Converter para base64
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      uploadImageMutation.mutate({
        projectId,
        type: currentSlideType as any,
        filename: file.name,
        base64Data: base64,
        mimeType: file.type || 'image/jpeg',
      });
    };
    reader.readAsDataURL(file);
  };
  
  const updateGenerateCount = (templateId: string, slideType: string, delta: number) => {
    const key = `${templateId}-${slideType}`;
    const current = generateCount[key] || 3;
    const newCount = Math.max(1, Math.min(20, current + delta));
    setGenerateCount({ ...generateCount, [key]: newCount });
  };
  
  if (!project) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-white" />
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate(`/project/${projectId}`)}>
              <ArrowLeft className="w-5 h-5 text-white" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-white">{project.name}</h1>
              <p className="text-purple-300">
                {project.generationMode === 'fast' ? 'Banco de Imagens' : 'Banco de Imagens por Template'}
              </p>
            </div>
          </div>
          <Button onClick={() => navigate(`/project/${projectId}`)} className="bg-green-600 hover:bg-green-700">
            Continuar <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
        
        {/* Progresso Total */}
        <Card className="bg-purple-800/50 border-purple-600 mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-purple-200">Progresso Total:</span>
              <Badge variant="outline" className="text-white border-purple-400">
                {totalExisting}/{totalNeeded} imagens
              </Badge>
            </div>
            <Progress value={progressPercent} className="h-2" />
            <p className="text-xs text-purple-400 mt-1">{progressPercent}% completo</p>
          </CardContent>
        </Card>
        
        {/* Modo Rápido - Interface Simplificada */}
        {project.generationMode === 'fast' ? (
          <Card className="bg-gray-900/80 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-yellow-400" />
                Imagens por Tipo de Slide
              </CardTitle>
              <CardDescription className="text-purple-300">
                Gere ou faça upload de imagens para cada posição do carrossel
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Usar configuração dinâmica baseada no template do projeto */}
              {(() => {
                const templateType = project.templateType || 'standard';
                const slideConfig = TEMPLATE_SLIDE_CONFIG[templateType] || TEMPLATE_SLIDE_CONFIG.standard;
                const gridCols = slideConfig.length <= 3 ? 'md:grid-cols-3' : 'md:grid-cols-5';
                
                return (
                  <div className={`grid grid-cols-2 ${gridCols} gap-4`}>
                    {slideConfig.map((slide) => {
                      const slideType = slide.id;
                      const slideInfo = { label: slide.label, description: slide.description };
                      const slideImages = existingImages?.filter(img => img.type === slideType) || [];
                      const count = generateCount[slideType] || 3;
                      const isGenerating = generatingTemplate === slideType;
                      const hasImages = slideImages.length > 0;
                  
                  return (
                    <div key={slideType} className={`p-4 rounded-lg border ${
                      hasImages ? 'bg-green-900/30 border-green-700' : 'bg-purple-900/30 border-purple-700'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-white">{slideInfo.label}</span>
                        <Badge variant={hasImages ? "default" : "outline"} className={hasImages ? "bg-green-600" : "text-yellow-400 border-yellow-600"}>
                          {slideImages.length}
                        </Badge>
                      </div>
                      <p className="text-xs text-purple-400 mb-3 line-clamp-2">{slideInfo.description}</p>
                      
                      {/* Quantidade */}
                      <div className="flex items-center justify-center gap-2 mb-3">
                        <span className="text-xs text-purple-300">Quantidade:</span>
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-6 w-6 border-purple-600"
                          onClick={() => {
                            const key = slideType;
                            const current = generateCount[key] || 3;
                            setGenerateCount({ ...generateCount, [key]: Math.max(1, current - 1) });
                          }}
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="text-white font-bold w-6 text-center">{count}</span>
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-6 w-6 border-purple-600"
                          onClick={() => {
                            const key = slideType;
                            const current = generateCount[key] || 3;
                            setGenerateCount({ ...generateCount, [key]: Math.min(20, current + 1) });
                          }}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>
                      
                      {/* Botões */}
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-black"
                          disabled={isGenerating}
                          onClick={() => {
                            const prompt = `${slideInfo.description}. Nicho: ${project?.niche || 'geral'}. Estilo profissional para TikTok/Instagram.`;
                            setCurrentPrompt(prompt);
                            setCurrentSlideType(slideType);
                            setSelectedTemplate('fast');
                            setShowPromptDialog(true);
                          }}
                        >
                          {isGenerating ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <><Sparkles className="w-4 h-4 mr-1" /> Gerar</>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-purple-600"
                          onClick={() => handleUploadForSlide(slideType)}
                        >
                          <Upload className="w-4 h-4" />
                        </Button>
                      </div>
                      
                      {/* Preview de imagens */}
                      {hasImages && (
                        <div className="mt-3 flex gap-1 overflow-x-auto">
                          {slideImages.slice(0, 3).map((img, idx) => (
                            <img
                              key={idx}
                              src={img.url}
                              alt=""
                              className="w-12 h-16 object-cover rounded cursor-pointer hover:opacity-80"
                              onClick={() => handleViewImages(slideType)}
                            />
                          ))}
                          {slideImages.length > 3 && (
                            <div
                              className="w-12 h-16 bg-purple-800/50 rounded flex items-center justify-center cursor-pointer hover:bg-purple-700/50"
                              onClick={() => handleViewImages(slideType)}
                            >
                              <span className="text-xs text-white">+{slideImages.length - 3}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                    })}
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        ) : (
          /* Modo Assertivo - Interface com Templates */
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
            <TabsList className="bg-purple-800/50 border-purple-600 mb-4">
              <TabsTrigger value="carousels" className="data-[state=active]:bg-purple-600">
                <ImageIcon className="w-4 h-4 mr-2" />
                Templates de Carrossel ({templateStats.length})
              </TabsTrigger>
              <TabsTrigger value="reels" className="data-[state=active]:bg-purple-600">
                <Video className="w-4 h-4 mr-2" />
                Templates de Vídeo (0)
              </TabsTrigger>
            </TabsList>
          
          <TabsContent value="carousels">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
                <span className="ml-2 text-purple-300">Analisando templates...</span>
              </div>
            ) : templateStats.length === 0 ? (
              <Card className="bg-gray-900/80 border-gray-700">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Layers className="w-12 h-12 text-purple-400 mb-4" />
                  <p className="text-lg text-purple-300 mb-2">Nenhum carrossel encontrado</p>
                  <p className="text-sm text-purple-400 mb-4">Gere textos primeiro para ver os templates</p>
                  <Button onClick={() => navigate(`/project/${projectId}`)}>
                    Voltar ao Projeto
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {templateStats.map((template) => (
                  <Card key={template.templateId} className="bg-gray-900/80 border-gray-700">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-white flex items-center gap-2">
                            <Layers className="w-5 h-5 text-purple-400" />
                            {template.templateName}
                            <Badge className="bg-purple-600 ml-2">
                              {template.carouselCount} carrosséis
                            </Badge>
                          </CardTitle>
                          <CardDescription className="text-purple-300">
                            {CAROUSEL_TEMPLATES.find(t => t.id === template.templateId)?.description}
                          </CardDescription>
                        </div>
                        <Badge variant="outline" className="text-green-400 border-green-600">
                          {template.slideCount} slides
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {Object.entries(template.imagesPerSlide).map(([slideType, needed]) => {
                          const existing = template.existingImages[slideType] || 0;
                          const isComplete = existing >= needed;
                          const slideInfo = SLIDE_IMAGE_TYPES[slideType as keyof typeof SLIDE_IMAGE_TYPES];
                          const count = generateCount[`${template.templateId}-${slideType}`] || 3;
                          const isGenerating = generatingTemplate === `${template.templateId}-${slideType}`;
                          
                          // Pegar imagens deste tipo
                          const slideImages = existingImages?.filter(img => img.type === slideType) || [];
                          
                          return (
                            <div key={slideType} className={`p-3 rounded-lg border ${isComplete ? 'bg-green-900/30 border-green-700' : 'bg-purple-900/30 border-purple-700'}`}>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-white">{slideInfo?.label || slideType}</span>
                                <div className="flex items-center gap-1">
                                  <Badge variant={isComplete ? "default" : "outline"} className={isComplete ? "bg-green-600" : "text-yellow-400 border-yellow-600"}>
                                    {existing}/{needed}
                                  </Badge>
                                  {existing > 0 && (
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-6 w-6 text-purple-300 hover:text-white"
                                      onClick={() => handleViewImages(slideType)}
                                      title="Ver imagens"
                                    >
                                      <ImageIcon className="w-4 h-4" />
                                    </Button>
                                  )}
                                </div>
                              </div>
                              
                              {/* Prompt como orientação */}
                              <p className="text-xs text-purple-400 mb-2 line-clamp-2">
                                {slideInfo?.description}
                              </p>
                              
                              {/* Miniaturas das imagens existentes */}
                              {slideImages.length > 0 && (
                                <div className="flex gap-1 mb-2 overflow-x-auto pb-1">
                                  {slideImages.slice(0, 4).map((img, idx) => (
                                    <img
                                      key={img.id}
                                      src={img.url}
                                      alt={`Imagem ${idx + 1}`}
                                      className="w-10 h-10 rounded object-cover flex-shrink-0 cursor-pointer hover:ring-2 ring-purple-400"
                                      onClick={() => handleViewImages(slideType)}
                                    />
                                  ))}
                                  {slideImages.length > 4 && (
                                    <div
                                      className="w-10 h-10 rounded bg-purple-800 flex items-center justify-center text-xs text-white cursor-pointer hover:bg-purple-700"
                                      onClick={() => handleViewImages(slideType)}
                                    >
                                      +{slideImages.length - 4}
                                    </div>
                                  )}
                                </div>
                              )}
                              
                              {!isComplete && (
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs text-purple-300">Quantidade:</span>
                                    <div className="flex items-center gap-1">
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-6 w-6"
                                        onClick={() => updateGenerateCount(template.templateId, slideType, -1)}
                                      >
                                        <Minus className="w-3 h-3" />
                                      </Button>
                                      <span className="text-white w-6 text-center">{count}</span>
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-6 w-6"
                                        onClick={() => updateGenerateCount(template.templateId, slideType, 1)}
                                      >
                                        <Plus className="w-3 h-3" />
                                      </Button>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      className="flex-1 bg-purple-600 hover:bg-purple-700"
                                      onClick={() => handleGenerateForTemplate(template.templateId, slideType)}
                                      disabled={isGenerating}
                                    >
                                      {isGenerating ? (
                                        <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                                      ) : (
                                        <Sparkles className="w-4 h-4 mr-1" />
                                      )}
                                      Gerar
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="border-purple-600 text-purple-300 hover:bg-purple-800"
                                      onClick={() => handleUploadForSlide(slideType)}
                                    >
                                      <Upload className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                              )}
                              
                              {isComplete && (
                                <div className="space-y-2">
                                  <div className="flex items-center justify-center text-green-400 text-xs">
                                    <Check className="w-4 h-4 mr-1" />
                                    Completo
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="w-full border-purple-600 text-purple-300 hover:bg-purple-800"
                                    onClick={() => handleUploadForSlide(slideType)}
                                  >
                                    <Upload className="w-4 h-4 mr-1" />
                                    Adicionar mais
                                  </Button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="reels">
            <Card className="bg-gray-900/80 border-gray-700">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Video className="w-12 h-12 text-purple-400 mb-4" />
                <p className="text-lg text-purple-300 mb-2">Templates de Vídeo</p>
                <p className="text-sm text-purple-400">Em breve: geração de vídeos para Reels</p>
              </CardContent>
            </Card>
          </TabsContent>
          </Tabs>
        )}
        
        {/* Dialog de Prompt */}
        <Dialog open={showPromptDialog} onOpenChange={setShowPromptDialog}>
          <DialogContent className="bg-gray-900 border-gray-700">
            <DialogHeader>
              <DialogTitle className="text-white">Gerar Imagens com IA</DialogTitle>
              <DialogDescription className="text-purple-300">
                Edite o prompt se necessário e clique em Gerar
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-purple-200">Prompt</Label>
                <Textarea
                  value={currentPrompt}
                  onChange={(e) => setCurrentPrompt(e.target.value)}
                  className="bg-gray-800 border-gray-600 text-white min-h-[100px]"
                  placeholder="Descreva a imagem que deseja gerar..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPromptDialog(false)}>
                Cancelar
              </Button>
              <Button onClick={handleConfirmGenerate} className="bg-purple-600 hover:bg-purple-700">
                <Sparkles className="w-4 h-4 mr-2" />
                Gerar Imagens
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        {/* Dialog de Upload */}
        <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
          <DialogContent className="bg-gray-900 border-gray-700">
            <DialogHeader>
              <DialogTitle className="text-white">Enviar Imagem</DialogTitle>
              <DialogDescription className="text-purple-300">
                Envie uma imagem para {SLIDE_IMAGE_TYPES[currentSlideType as keyof typeof SLIDE_IMAGE_TYPES]?.label || currentSlideType}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-purple-200">Orientação para a imagem:</Label>
                <p className="text-sm text-purple-400 mt-1 p-3 bg-purple-900/30 rounded-lg">
                  {currentPrompt}
                </p>
              </div>
              <div>
                <Label className="text-purple-200">Selecione a imagem</Label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  disabled={uploadingSlideType !== null}
                />
              </div>
              {uploadingSlideType && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-6 h-6 animate-spin text-purple-400 mr-2" />
                  <span className="text-purple-300">Enviando imagem...</span>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowUploadDialog(false)} disabled={uploadingSlideType !== null}>
                Cancelar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        {/* Dialog de Visualização de Imagens */}
        <Dialog open={showImagesDialog} onOpenChange={setShowImagesDialog}>
          <DialogContent className="bg-gray-900 border-gray-700 max-w-4xl">
            <DialogHeader>
              <DialogTitle className="text-white">
                Imagens de {SLIDE_IMAGE_TYPES[currentSlideType as keyof typeof SLIDE_IMAGE_TYPES]?.label || currentSlideType}
              </DialogTitle>
              <DialogDescription className="text-purple-300">
                {selectedSlideImages.length} imagens disponíveis
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-3 md:grid-cols-4 gap-3 max-h-[60vh] overflow-y-auto p-2">
              {selectedSlideImages.map((img) => (
                <div key={img.id} className="relative group">
                  <img
                    src={img.url}
                    alt={`Imagem ${img.id}`}
                    className="w-full aspect-square rounded-lg object-cover"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex flex-col items-center justify-center gap-2">
                    <a
                      href={img.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white text-xs bg-purple-600 px-3 py-1 rounded hover:bg-purple-700"
                    >
                      Abrir
                    </a>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm("Tem certeza que deseja excluir esta imagem?")) {
                          deleteImageMutation.mutate({ id: img.id });
                        }
                      }}
                      className="text-white text-xs bg-red-600 px-3 py-1 rounded hover:bg-red-700 flex items-center gap-1"
                      disabled={deleteImageMutation.isPending}
                    >
                      {deleteImageMutation.isPending ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <X className="w-3 h-3" />
                      )}
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowImagesDialog(false)}>
                Fechar
              </Button>
              <Button onClick={() => { setShowImagesDialog(false); handleUploadForSlide(currentSlideType); }} className="bg-purple-600 hover:bg-purple-700">
                <Upload className="w-4 h-4 mr-2" />
                Adicionar mais
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
