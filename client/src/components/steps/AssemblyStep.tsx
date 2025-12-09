import { useState, useEffect, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  Loader2, Layers, Download, ChevronLeft, ChevronRight, Play, Pause, 
  Image as ImageIcon, Type, Palette, Upload, Sparkles, Wand2, Check, 
  CheckCircle, Archive, RefreshCw, UserCircle, Trash2
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface AssemblyStepProps {
  projectId: number;
  onComplete: () => void;
}

const SLIDE_TYPES = ["hook", "slide1", "slide2", "msgSub", "cta"] as const;
const SLIDE_LABELS = {
  hook: "GANCHO",
  slide1: "SLIDE 1",
  slide2: "SLIDE 2",
  msgSub: "MSG SUB",
  cta: "CTA",
};

const DEFAULT_TEXT_STYLE = {
  color: "#FFFFFF",
  fontSize: 48,
  fontWeight: "bold",
  textAlign: "center" as const,
  backgroundColor: "rgba(0,0,0,0.5)",
  padding: 20,
  position: "center" as "top" | "center" | "bottom",
};

export function AssemblyStep({ projectId, onComplete }: AssemblyStepProps) {
  const [currentCarouselIndex, setCurrentCarouselIndex] = useState(0);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [textStyle, setTextStyle] = useState(DEFAULT_TEXT_STYLE);
  const [selectedImageId, setSelectedImageId] = useState<Record<string, number>>({});
  const [activeTab, setActiveTab] = useState<"pending" | "finalized">("pending");
  const [showImageUploadDialog, setShowImageUploadDialog] = useState(false);
  const [uploadingType, setUploadingType] = useState<string>("hook");
  const [selectedReferenceId, setSelectedReferenceId] = useState<number | null>(null);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Queries
  const { data: pendingCarousels, refetch: refetchPending } = trpc.assembly.listPending.useQuery({ projectId });
  const { data: finalizedCarousels, refetch: refetchFinalized } = trpc.assembly.listFinalized.useQuery({ projectId });
  const { data: images, refetch: refetchImages } = trpc.image.list.useQuery({ projectId });
  const { data: pains } = trpc.pain.list.useQuery({ projectId });
  const { data: referenceImages } = trpc.referenceImage.list.useQuery();
  const { data: geminiConfig } = trpc.gemini.isConfigured.useQuery();

  // Mutations
  const autoAssign = trpc.assembly.autoAssign.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.assigned} carrosséis montados automaticamente!`);
      refetchPending();
    },
    onError: (error) => {
      toast.error("Erro ao montar: " + error.message);
    },
  });

  const finalizeCarousel = trpc.assembly.finalize.useMutation({
    onSuccess: () => {
      toast.success("Carrossel finalizado!");
      refetchPending();
      refetchFinalized();
    },
  });

  const incrementDownload = trpc.assembly.incrementDownload.useMutation({
    onSuccess: () => {
      refetchFinalized();
    },
  });

  const updateCarousel = trpc.carousel.update.useMutation({
    onSuccess: () => {
      refetchPending();
    },
  });

  const uploadImage = trpc.image.upload.useMutation({
    onSuccess: () => {
      refetchImages();
      setShowImageUploadDialog(false);
      toast.success("Imagem enviada!");
    },
    onError: (error) => {
      toast.error("Erro no upload: " + error.message);
    },
  });

  const deleteImage = trpc.image.delete.useMutation({
    onSuccess: () => {
      refetchImages();
      toast.success("Imagem removida!");
    },
  });

  const geminiGenerateBatch = trpc.gemini.generateBatch.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.generated} imagens geradas com Gemini!`);
      refetchImages();
      setGeneratingAI(false);
      setGenerationProgress(0);
    },
    onError: (error) => {
      toast.error("Erro ao gerar: " + error.message);
      setGeneratingAI(false);
      setGenerationProgress(0);
    },
  });

  const updateProject = trpc.project.update.useMutation({
    onSuccess: () => {
      toast.success("Projeto finalizado!");
      onComplete();
    },
  });

  const currentCarousels = activeTab === "pending" ? pendingCarousels : finalizedCarousels;
  const currentCarousel = currentCarousels?.[currentCarouselIndex];
  const currentSlideType = SLIDE_TYPES[currentSlideIndex];

  const getImagesForType = (type: string) => {
    return images?.filter(img => img.type === type) || [];
  };

  const getCurrentText = () => {
    if (!currentCarousel) return "";
    switch (currentSlideType) {
      case "hook": return currentCarousel.hookText || "";
      case "slide1": return currentCarousel.slide1Text || "";
      case "slide2": return currentCarousel.slide2Text || "";
      case "msgSub": return currentCarousel.msgSubText || "";
      case "cta": return currentCarousel.ctaText || "";
      default: return "";
    }
  };

  const getCurrentImage = () => {
    if (!currentCarousel) return null;
    
    // First check if carousel has assigned image
    const assignedUrl = (() => {
      switch (currentSlideType) {
        case "hook": return currentCarousel.hookImageUrl;
        case "slide1": return currentCarousel.slide1ImageUrl;
        case "slide2": return currentCarousel.slide2ImageUrl;
        case "msgSub": return currentCarousel.msgSubImageUrl;
        case "cta": return currentCarousel.ctaImageUrl;
        default: return null;
      }
    })();

    if (assignedUrl) {
      return { url: assignedUrl, mimeType: "image/png" };
    }

    // Otherwise use round-robin from available images
    const typeImages = getImagesForType(currentSlideType);
    if (typeImages.length === 0) return null;
    
    const selectedId = selectedImageId[`${currentCarousel?.id}-${currentSlideType}`];
    if (selectedId) {
      return typeImages.find(img => img.id === selectedId) || typeImages[0];
    }
    
    return typeImages[currentCarouselIndex % typeImages.length];
  };

  // Auto-play slides
  useEffect(() => {
    if (!isPlaying) return;
    
    const interval = setInterval(() => {
      setCurrentSlideIndex(prev => {
        if (prev >= SLIDE_TYPES.length - 1) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [isPlaying]);

  const handlePrevCarousel = () => {
    setCurrentCarouselIndex(prev => Math.max(0, prev - 1));
    setCurrentSlideIndex(0);
  };

  const handleNextCarousel = () => {
    if (!currentCarousels) return;
    setCurrentCarouselIndex(prev => Math.min(currentCarousels.length - 1, prev + 1));
    setCurrentSlideIndex(0);
  };

  const handleSelectImage = (imageId: number) => {
    if (!currentCarousel) return;
    setSelectedImageId(prev => ({
      ...prev,
      [`${currentCarousel.id}-${currentSlideType}`]: imageId,
    }));

    // Also update the carousel with this image
    const image = images?.find(img => img.id === imageId);
    if (image) {
      const updateData: any = {};
      switch (currentSlideType) {
        case "hook": updateData.hookImageUrl = image.url; break;
        case "slide1": updateData.slide1ImageUrl = image.url; break;
        case "slide2": updateData.slide2ImageUrl = image.url; break;
        case "msgSub": updateData.msgSubImageUrl = image.url; break;
        case "cta": updateData.ctaImageUrl = image.url; break;
      }
      updateCarousel.mutate({ id: currentCarousel.id, ...updateData });
    }
  };

  const handleAutoGenerate = () => {
    autoAssign.mutate({ projectId });
  };

  const handleFinalizeCarousel = () => {
    if (!currentCarousel) return;
    finalizeCarousel.mutate({ id: currentCarousel.id });
    
    // Move to next carousel
    if (pendingCarousels && currentCarouselIndex < pendingCarousels.length - 1) {
      setCurrentCarouselIndex(prev => prev);
    } else if (currentCarouselIndex > 0) {
      setCurrentCarouselIndex(prev => prev - 1);
    }
  };

  const handleDownload = async (carouselId: number) => {
    incrementDownload.mutate({ id: carouselId });
    toast.info("Gerando download... (funcionalidade em desenvolvimento)");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (const file of Array.from(files)) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} é muito grande (máx 5MB)`);
        continue;
      }

      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64Data = event.target?.result as string;
        await uploadImage.mutateAsync({
          projectId,
          type: uploadingType as any,
          filename: file.name,
          base64Data,
          mimeType: file.type,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateWithGemini = async (type: string) => {
    if (!geminiConfig?.configured) {
      toast.error("API do Gemini não configurada");
      return;
    }

    setGeneratingAI(true);
    setGenerationProgress(10);

    const progressInterval = setInterval(() => {
      setGenerationProgress(prev => Math.min(prev + 5, 90));
    }, 2000);

    try {
      await geminiGenerateBatch.mutateAsync({
        projectId,
        type: type as any,
        count: 3,
        referenceImageIds: selectedReferenceId ? [selectedReferenceId] : [],
      });
      setGenerationProgress(100);
    } finally {
      clearInterval(progressInterval);
    }
  };

  const getPainName = (painId: number) => {
    return pains?.find(p => p.id === painId)?.name || "Dor";
  };

  const currentImage = getCurrentImage();
  const pendingCount = pendingCarousels?.length || 0;
  const finalizedCount = finalizedCarousels?.length || 0;

  // Check if we have enough images for all types
  const hasEnoughImages = SLIDE_TYPES.every(type => getImagesForType(type).length > 0);

  return (
    <div className="space-y-6">
      {/* Image Management Section */}
      <Card className="bg-white/10 border-white/20 text-white">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-yellow-400" />
                Banco de Imagens
              </CardTitle>
              <CardDescription className="text-purple-200">
                Adicione ou gere imagens para cada tipo de slide
              </CardDescription>
            </div>
            {referenceImages && referenceImages.length > 0 && (
              <div className="flex items-center gap-2">
                <Label className="text-purple-200 text-sm">Referência:</Label>
                <Select
                  value={selectedReferenceId?.toString() || "none"}
                  onValueChange={(v) => setSelectedReferenceId(v === "none" ? null : parseInt(v))}
                >
                  <SelectTrigger className="w-[180px] bg-white/10 border-white/20 text-white">
                    <SelectValue placeholder="Selecionar pessoa" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhuma</SelectItem>
                    {referenceImages.map((ref) => (
                      <SelectItem key={ref.id} value={ref.id.toString()}>
                        <div className="flex items-center gap-2">
                          <UserCircle className="h-4 w-4" />
                          {ref.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 gap-4">
            {SLIDE_TYPES.map((type) => {
              const typeImages = getImagesForType(type);
              return (
                <div key={type} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-purple-200">{SLIDE_LABELS[type]}</span>
                    <Badge variant="outline" className="text-xs">
                      {typeImages.length}
                    </Badge>
                  </div>
                  
                  {/* Image thumbnails */}
                  <div className="grid grid-cols-2 gap-1 max-h-[120px] overflow-y-auto">
                    {typeImages.slice(0, 4).map((img) => (
                      <div key={img.id} className="relative aspect-[9/16] rounded overflow-hidden group">
                        <img src={img.url} alt="" className="w-full h-full object-cover" />
                        <button
                          onClick={() => deleteImage.mutate({ id: img.id })}
                          className="absolute top-0 right-0 p-1 bg-red-500/80 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Action buttons */}
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs border-white/20 text-white hover:bg-white/10"
                      onClick={() => {
                        setUploadingType(type);
                        setShowImageUploadDialog(true);
                      }}
                    >
                      <Upload className="h-3 w-3 mr-1" />
                      Upload
                    </Button>
                    {geminiConfig?.configured && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 text-xs border-purple-500/50 text-purple-300 hover:bg-purple-500/20"
                        onClick={() => handleGenerateWithGemini(type)}
                        disabled={generatingAI}
                      >
                        {generatingAI ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <>
                            <Sparkles className="h-3 w-3 mr-1" />
                            Gemini
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {generatingAI && (
            <div className="mt-4">
              <Progress value={generationProgress} className="h-2" />
              <p className="text-xs text-purple-300 mt-1 text-center">
                Gerando imagens com IA...
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assembly Section */}
      <Card className="bg-white/10 border-white/20 text-white">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-yellow-400" />
                Montagem de Carrosséis
              </CardTitle>
              <CardDescription className="text-purple-200">
                Monte e finalize seus carrosséis
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleAutoGenerate}
                disabled={autoAssign.isPending || !hasEnoughImages}
                className="border-green-500/50 text-green-400 hover:bg-green-500/20"
              >
                {autoAssign.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Wand2 className="h-4 w-4 mr-2" />
                )}
                Gerar Automático
              </Button>
              <Button
                onClick={() => updateProject.mutate({ id: projectId, status: "complete" })}
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
                disabled={updateProject.isPending}
              >
                {updateProject.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Finalizar Projeto"
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Tabs for pending/finalized */}
          <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as any); setCurrentCarouselIndex(0); }}>
            <TabsList className="grid grid-cols-2 bg-white/10 mb-4">
              <TabsTrigger value="pending" className="data-[state=active]:bg-yellow-500 data-[state=active]:text-black">
                <RefreshCw className="h-4 w-4 mr-2" />
                Pendentes ({pendingCount})
              </TabsTrigger>
              <TabsTrigger value="finalized" className="data-[state=active]:bg-green-500 data-[state=active]:text-black">
                <CheckCircle className="h-4 w-4 mr-2" />
                Finalizados ({finalizedCount})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending">
              {pendingCount === 0 ? (
                <div className="text-center py-8 text-purple-300">
                  <Archive className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum carrossel pendente</p>
                  <p className="text-sm">Todos os carrosséis foram finalizados!</p>
                </div>
              ) : (
                <CarouselEditor
                  carousel={currentCarousel}
                  carouselIndex={currentCarouselIndex}
                  totalCarousels={pendingCount}
                  currentSlideIndex={currentSlideIndex}
                  currentSlideType={currentSlideType}
                  currentImage={currentImage}
                  textStyle={textStyle}
                  isPlaying={isPlaying}
                  images={images || []}
                  onPrevCarousel={handlePrevCarousel}
                  onNextCarousel={handleNextCarousel}
                  onSlideChange={setCurrentSlideIndex}
                  onPlayToggle={() => setIsPlaying(!isPlaying)}
                  onSelectImage={handleSelectImage}
                  onStyleChange={setTextStyle}
                  getCurrentText={getCurrentText}
                  getPainName={getPainName}
                  actionButton={
                    <Button
                      onClick={handleFinalizeCarousel}
                      disabled={finalizeCarousel.isPending}
                      className="bg-green-500 hover:bg-green-400 text-black font-bold"
                    >
                      {finalizeCarousel.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Check className="h-4 w-4 mr-2" />
                      )}
                      Finalizar Este
                    </Button>
                  }
                />
              )}
            </TabsContent>

            <TabsContent value="finalized">
              {finalizedCount === 0 ? (
                <div className="text-center py-8 text-purple-300">
                  <Archive className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum carrossel finalizado ainda</p>
                  <p className="text-sm">Finalize carrosséis na aba "Pendentes"</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Finalized carousel list */}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {finalizedCarousels?.map((carousel, index) => (
                      <Card key={carousel.id} className="bg-white/5 border-white/10">
                        <CardContent className="p-4">
                          <div className="aspect-[9/16] bg-gray-800 rounded-lg overflow-hidden mb-3">
                            {carousel.hookImageUrl ? (
                              <img 
                                src={carousel.hookImageUrl} 
                                alt="" 
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-500">
                                <ImageIcon className="h-8 w-8" />
                              </div>
                            )}
                          </div>
                          <div className="space-y-2">
                            <p className="text-sm font-medium truncate">
                              {carousel.hookText?.substring(0, 30)}...
                            </p>
                            <div className="flex items-center justify-between">
                              <Badge variant="outline" className="text-xs">
                                <Download className="h-3 w-3 mr-1" />
                                {carousel.downloadCount}x
                              </Badge>
                              <Button
                                size="sm"
                                onClick={() => handleDownload(carousel.id)}
                                className="bg-green-500 hover:bg-green-400 text-black text-xs"
                              >
                                <Download className="h-3 w-3 mr-1" />
                                Baixar
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Upload Dialog */}
      <Dialog open={showImageUploadDialog} onOpenChange={setShowImageUploadDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Upload de Imagem - {SLIDE_LABELS[uploadingType as keyof typeof SLIDE_LABELS]}</DialogTitle>
            <DialogDescription className="text-purple-200">
              Selecione imagens para este tipo de slide (máx 5MB cada)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadImage.isPending}
              className="w-full bg-purple-600 hover:bg-purple-500"
            >
              {uploadImage.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Upload className="h-4 w-4 mr-2" />
              )}
              Selecionar Arquivos
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Carousel Editor Component
function CarouselEditor({
  carousel,
  carouselIndex,
  totalCarousels,
  currentSlideIndex,
  currentSlideType,
  currentImage,
  textStyle,
  isPlaying,
  images,
  onPrevCarousel,
  onNextCarousel,
  onSlideChange,
  onPlayToggle,
  onSelectImage,
  onStyleChange,
  getCurrentText,
  getPainName,
  actionButton,
}: {
  carousel: any;
  carouselIndex: number;
  totalCarousels: number;
  currentSlideIndex: number;
  currentSlideType: string;
  currentImage: any;
  textStyle: typeof DEFAULT_TEXT_STYLE;
  isPlaying: boolean;
  images: any[];
  onPrevCarousel: () => void;
  onNextCarousel: () => void;
  onSlideChange: (index: number) => void;
  onPlayToggle: () => void;
  onSelectImage: (id: number) => void;
  onStyleChange: (style: typeof DEFAULT_TEXT_STYLE) => void;
  getCurrentText: () => string;
  getPainName: (id: number) => string;
  actionButton: React.ReactNode;
}) {
  const getImagesForType = (type: string) => {
    return images.filter(img => img.type === type);
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* Preview Panel */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="outline"
              onClick={onPrevCarousel}
              disabled={carouselIndex === 0}
              className="border-white/20 text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-purple-200">
              Carrossel {carouselIndex + 1} de {totalCarousels}
            </span>
            <Button
              size="icon"
              variant="outline"
              onClick={onNextCarousel}
              disabled={carouselIndex === totalCarousels - 1}
              className="border-white/20 text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-purple-400">
              {carousel && getPainName(carousel.painId)}
            </span>
            {actionButton}
          </div>
        </div>

        {/* Phone Preview */}
        <div className="relative mx-auto w-[280px] h-[500px] bg-black rounded-[40px] p-2 shadow-2xl">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 bg-black rounded-b-2xl z-10" />
          <div className="relative w-full h-full bg-gray-900 rounded-[32px] overflow-hidden">
            {currentImage ? (
              <div className="relative w-full h-full">
                {currentImage.mimeType?.startsWith("video/") ? (
                  <video
                    src={currentImage.url}
                    className="w-full h-full object-cover"
                    autoPlay
                    muted
                    loop
                  />
                ) : (
                  <img
                    src={currentImage.url}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                )}
                {/* Text Overlay */}
                <div 
                  className="absolute inset-0 flex items-center justify-center p-4"
                  style={{
                    alignItems: textStyle.position === "top" ? "flex-start" :
                               textStyle.position === "bottom" ? "flex-end" : "center",
                    paddingTop: textStyle.position === "top" ? "60px" : "16px",
                    paddingBottom: textStyle.position === "bottom" ? "60px" : "16px",
                  }}
                >
                  <div 
                    style={{
                      backgroundColor: textStyle.backgroundColor,
                      padding: `${textStyle.padding * 0.3}px`,
                      borderRadius: "8px",
                    }}
                  >
                    <p
                      style={{
                        color: textStyle.color,
                        fontSize: `${textStyle.fontSize * 0.4}px`,
                        fontWeight: textStyle.fontWeight,
                        textAlign: textStyle.textAlign,
                        lineHeight: 1.3,
                      }}
                    >
                      {getCurrentText()}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-500">
                <ImageIcon className="h-12 w-12" />
              </div>
            )}

            {/* Slide indicator */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1">
              {SLIDE_TYPES.map((_, index) => (
                <button
                  key={index}
                  onClick={() => onSlideChange(index)}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentSlideIndex ? "bg-yellow-400" : "bg-white/30"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Playback controls */}
        <div className="flex items-center justify-center gap-4">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onSlideChange(Math.max(0, currentSlideIndex - 1))}
            disabled={currentSlideIndex === 0}
            className="border-white/20 text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            onClick={onPlayToggle}
            className="bg-yellow-500 hover:bg-yellow-400 text-black"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onSlideChange(Math.min(SLIDE_TYPES.length - 1, currentSlideIndex + 1))}
            disabled={currentSlideIndex === SLIDE_TYPES.length - 1}
            className="border-white/20 text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <p className="text-center text-sm text-purple-300">
          {SLIDE_LABELS[currentSlideType as keyof typeof SLIDE_LABELS]}
        </p>
      </div>

      {/* Editor Panel */}
      <div className="space-y-4">
        <Tabs defaultValue="image">
          <TabsList className="grid grid-cols-3 bg-white/10">
            <TabsTrigger value="image" className="data-[state=active]:bg-yellow-500 data-[state=active]:text-black">
              <ImageIcon className="h-4 w-4 mr-1" />
              Imagem
            </TabsTrigger>
            <TabsTrigger value="text" className="data-[state=active]:bg-yellow-500 data-[state=active]:text-black">
              <Type className="h-4 w-4 mr-1" />
              Texto
            </TabsTrigger>
            <TabsTrigger value="style" className="data-[state=active]:bg-yellow-500 data-[state=active]:text-black">
              <Palette className="h-4 w-4 mr-1" />
              Estilo
            </TabsTrigger>
          </TabsList>

          <TabsContent value="image" className="mt-4">
            <div className="space-y-4">
              <Label className="text-purple-200">Selecione uma imagem para {SLIDE_LABELS[currentSlideType as keyof typeof SLIDE_LABELS]}</Label>
              <div className="grid grid-cols-4 gap-2 max-h-[300px] overflow-y-auto">
                {getImagesForType(currentSlideType).map((image) => (
                  <button
                    key={image.id}
                    onClick={() => onSelectImage(image.id)}
                    className={`aspect-[9/16] rounded-lg overflow-hidden border-2 transition-colors ${
                      currentImage?.id === image.id ? "border-yellow-500" : "border-transparent"
                    }`}
                  >
                    {image.mimeType?.startsWith("video/") ? (
                      <video src={image.url} className="w-full h-full object-cover" muted />
                    ) : (
                      <img src={image.url} alt="" className="w-full h-full object-cover" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="text" className="mt-4">
            <div className="space-y-4">
              <div>
                <Label className="text-purple-200">Texto do {SLIDE_LABELS[currentSlideType as keyof typeof SLIDE_LABELS]}</Label>
                <p className="text-white mt-2 p-3 bg-white/5 rounded-lg text-sm">
                  {getCurrentText()}
                </p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="style" className="mt-4">
            <div className="space-y-4">
              <div>
                <Label className="text-purple-200">Cor do Texto</Label>
                <div className="flex gap-2 mt-2">
                  {["#FFFFFF", "#FFFF00", "#FF6B6B", "#4ECDC4", "#000000"].map((color) => (
                    <button
                      key={color}
                      onClick={() => onStyleChange({ ...textStyle, color })}
                      className={`w-8 h-8 rounded-full border-2 ${
                        textStyle.color === color ? "border-yellow-400" : "border-transparent"
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <Input
                    type="color"
                    value={textStyle.color}
                    onChange={(e) => onStyleChange({ ...textStyle, color: e.target.value })}
                    className="w-8 h-8 p-0 border-0"
                  />
                </div>
              </div>

              <div>
                <Label className="text-purple-200">Tamanho: {textStyle.fontSize}px</Label>
                <Slider
                  value={[textStyle.fontSize]}
                  onValueChange={([value]) => onStyleChange({ ...textStyle, fontSize: value })}
                  min={24}
                  max={72}
                  step={2}
                  className="mt-2"
                />
              </div>

              <div>
                <Label className="text-purple-200">Posição</Label>
                <Select
                  value={textStyle.position}
                  onValueChange={(value: "top" | "center" | "bottom") => 
                    onStyleChange({ ...textStyle, position: value })
                  }
                >
                  <SelectTrigger className="bg-white/10 border-white/20 text-white mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="top">Topo</SelectItem>
                    <SelectItem value="center">Centro</SelectItem>
                    <SelectItem value="bottom">Baixo</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-purple-200">Fundo do Texto</Label>
                <div className="flex gap-2 mt-2">
                  {[
                    "rgba(0,0,0,0.5)",
                    "rgba(0,0,0,0.8)",
                    "rgba(255,255,255,0.3)",
                    "transparent"
                  ].map((bg) => (
                    <button
                      key={bg}
                      onClick={() => onStyleChange({ ...textStyle, backgroundColor: bg })}
                      className={`w-8 h-8 rounded border-2 ${
                        textStyle.backgroundColor === bg ? "border-yellow-400" : "border-white/20"
                      }`}
                      style={{ backgroundColor: bg === "transparent" ? "transparent" : bg }}
                    >
                      {bg === "transparent" && <span className="text-xs text-white">∅</span>}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
