import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Loader2, Layers, Download, ChevronLeft, ChevronRight, 
  Image as ImageIcon, Upload, Sparkles, Wand2, Check, 
  CheckCircle, RefreshCw, UserCircle, Trash2, Plus, FolderOpen, X,
  Type, Palette, AlignCenter, AlignLeft, AlignRight, MoveVertical
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface AssemblyStepProps {
  projectId: number;
  onComplete: () => void;
}

const SLIDE_TYPES = ["hook", "slide1", "slide2", "msgSub", "cta"] as const;
const SLIDE_LABELS: Record<string, string> = {
  hook: "GANCHO",
  slide1: "SLIDE 1",
  slide2: "SLIDE 2",
  msgSub: "MSG SUB",
  cta: "CTA",
};

interface TextStyle {
  color: string;
  fontSize: number;
  fontWeight: string;
  textAlign: "left" | "center" | "right";
  backgroundColor: string;
  position: "top" | "center" | "bottom";
  padding: number;
}

const DEFAULT_TEXT_STYLE: TextStyle = {
  color: "#FFFFFF",
  fontSize: 48,
  fontWeight: "bold",
  textAlign: "center",
  backgroundColor: "rgba(0,0,0,0.6)",
  position: "center",
  padding: 20,
};

export function AssemblyStep({ projectId, onComplete }: AssemblyStepProps) {
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [showDownloadDialog, setShowDownloadDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<"pending" | "finalized">("pending");
  const [currentCarouselIndex, setCurrentCarouselIndex] = useState(0);
  const [selectedReferenceId, setSelectedReferenceId] = useState<number | null>(null);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [generatingDefault, setGeneratingDefault] = useState(false);
  const [imageCount, setImageCount] = useState(3);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  
  // Text editing state
  const [editingCarousel, setEditingCarousel] = useState<any>(null);
  const [editedTexts, setEditedTexts] = useState<Record<string, string>>({});
  const [textStyle, setTextStyle] = useState<TextStyle>(DEFAULT_TEXT_STYLE);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Queries
  const { data: project } = trpc.project.get.useQuery({ id: projectId });
  const { data: pendingCarousels, refetch: refetchPending } = trpc.assembly.listPending.useQuery({ projectId });
  const { data: finalizedCarousels, refetch: refetchFinalized } = trpc.assembly.listFinalized.useQuery({ projectId });
  const { data: images, refetch: refetchImages } = trpc.image.list.useQuery({ projectId });
  const { data: pains } = trpc.pain.list.useQuery({ projectId });
  const { data: referenceImages } = trpc.referenceImage.list.useQuery();
  const { data: geminiConfig } = trpc.gemini.isConfigured.useQuery();

  // Mutations
  const autoAssign = trpc.assembly.autoAssign.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.assigned} carrosséis montados!`);
      refetchPending();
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
    onSuccess: () => refetchFinalized(),
  });

  const uploadImage = trpc.image.upload.useMutation({
    onSuccess: () => {
      refetchImages();
      toast.success("Imagem enviada!");
    },
  });

  const deleteImage = trpc.image.delete.useMutation({
    onSuccess: () => {
      refetchImages();
      toast.success("Imagem removida!");
    },
  });

  // Default AI generation (using aiImage router)
  const generateDefaultAI = trpc.aiImage.generateBatch.useMutation({
    onSuccess: () => {
      refetchImages();
      toast.success("Imagem gerada!");
      setGeneratingDefault(false);
    },
    onError: (error: any) => {
      toast.error("Erro: " + error.message);
      setGeneratingDefault(false);
    },
  });

  // Gemini generation
  const geminiGenerateBatch = trpc.gemini.generateBatch.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.generated} imagens geradas!`);
      refetchImages();
      setGeneratingAI(false);
      setGenerationProgress(0);
    },
    onError: (error) => {
      toast.error("Erro: " + error.message);
      setGeneratingAI(false);
    },
  });

  const updateProject = trpc.project.update.useMutation({
    onSuccess: () => {
      toast.success("Projeto finalizado!");
      onComplete();
    },
  });

  const getImagesForType = (type: string) => images?.filter(img => img.type === type) || [];
  const pendingCount = pendingCarousels?.length || 0;
  const finalizedCount = finalizedCarousels?.length || 0;
  const currentCarousel = pendingCarousels?.[currentCarouselIndex];

  const handleTypeClick = (type: string) => {
    setSelectedType(type);
    setShowImageDialog(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !selectedType) return;

    for (const file of Array.from(files)) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} muito grande (máx 5MB)`);
        continue;
      }

      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64Data = event.target?.result as string;
        await uploadImage.mutateAsync({
          projectId,
          type: selectedType as any,
          filename: file.name,
          base64Data,
          mimeType: file.type,
        });
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  };

  const handleGenerateDefaultAI = async () => {
    if (!selectedType) return;
    setGeneratingDefault(true);
    
    await generateDefaultAI.mutateAsync({
      projectId,
      type: selectedType as any,
      count: imageCount,
      referenceImageId: selectedReferenceId || undefined,
    });
  };

  const handleGenerateWithGemini = async () => {
    if (!selectedType || !geminiConfig?.configured) return;

    setGeneratingAI(true);
    setGenerationProgress(10);

    const progressInterval = setInterval(() => {
      setGenerationProgress(prev => Math.min(prev + 5, 90));
    }, 2000);

    try {
      await geminiGenerateBatch.mutateAsync({
        projectId,
        type: selectedType as any,
        count: imageCount,
        referenceImageIds: selectedReferenceId ? [selectedReferenceId] : [],
      });
      setGenerationProgress(100);
    } finally {
      clearInterval(progressInterval);
    }
  };

  const [autoGenerating, setAutoGenerating] = useState(false);
  const [autoProgress, setAutoProgress] = useState(0);

  const handleAutoGenerate = async () => {
    if (!pendingCarousels || pendingCarousels.length === 0) {
      toast.error("Nenhum carrossel pendente!");
      return;
    }

    setAutoGenerating(true);
    setAutoProgress(0);

    try {
      // First, check if we have enough images for each type
      const neededImages: Record<string, number> = {
        hook: 0,
        slide1: 0,
        slide2: 0,
        msgSub: 0,
        cta: 0,
      };

      // Count how many images we need for each type
      for (const carousel of pendingCarousels) {
        if (!carousel.hookImageUrl) neededImages.hook++;
        if (!carousel.slide1ImageUrl) neededImages.slide1++;
        if (!carousel.slide2ImageUrl) neededImages.slide2++;
        if (!carousel.msgSubImageUrl) neededImages.msgSub++;
        if (!carousel.ctaImageUrl) neededImages.cta++;
      }

      // Check what we already have
      const existingImages = {
        hook: getImagesForType("hook").length,
        slide1: getImagesForType("slide1").length,
        slide2: getImagesForType("slide2").length,
        msgSub: getImagesForType("msgSub").length,
        cta: getImagesForType("cta").length,
      };

      // Generate missing images for each type
      const types = ["hook", "slide1", "slide2", "msgSub", "cta"] as const;
      let progressStep = 0;
      const totalSteps = types.length + 1; // +1 for auto assign

      for (const type of types) {
        const needed = Math.max(0, neededImages[type] - existingImages[type]);
        if (needed > 0) {
          toast.info(`Gerando ${needed} imagens para ${SLIDE_LABELS[type]}...`);
          
          try {
            await geminiGenerateBatch.mutateAsync({
              projectId,
              type,
              count: Math.min(needed, 10),
              referenceImageIds: selectedReferenceId ? [selectedReferenceId] : [],
            });
          } catch (error) {
            console.error(`Erro ao gerar ${type}:`, error);
            // Continue with other types
          }
        }
        progressStep++;
        setAutoProgress((progressStep / totalSteps) * 100);
      }

      // Now auto-assign images to carousels
      toast.info("Atribuindo imagens aos carrosséis...");
      await autoAssign.mutateAsync({ projectId });
      setAutoProgress(100);

      toast.success("Geração automática concluída!");
    } catch (error) {
      console.error("Erro na geração automática:", error);
      toast.error("Erro na geração automática");
    } finally {
      setAutoGenerating(false);
      setAutoProgress(0);
      refetchImages();
      refetchPending();
    }
  };

  const handleFinalizeCarousel = () => {
    if (!currentCarousel) return;
    finalizeCarousel.mutate({ id: currentCarousel.id });
    if (currentCarouselIndex > 0) {
      setCurrentCarouselIndex(prev => prev - 1);
    }
  };

  // Open download dialog with text editing
  const handleOpenDownloadDialog = (carousel: any) => {
    setEditingCarousel(carousel);
    setEditedTexts({
      hook: carousel.hookText || "",
      slide1: carousel.slide1Text || "",
      slide2: carousel.slide2Text || "",
      msgSub: carousel.msgSubText || "",
      cta: carousel.ctaText || "",
    });
    setCurrentSlideIndex(0);
    setShowDownloadDialog(true);
  };

  // Get image URL for a slide type
  const getSlideImageUrl = (carousel: any, type: string) => {
    switch (type) {
      case "hook": return carousel.hookImageUrl;
      case "slide1": return carousel.slide1ImageUrl;
      case "slide2": return carousel.slide2ImageUrl;
      case "msgSub": return carousel.msgSubImageUrl;
      case "cta": return carousel.ctaImageUrl;
      default: return null;
    }
  };

  // Render text on canvas
  const renderSlideToCanvas = async (
    imageUrl: string, 
    text: string, 
    style: TextStyle
  ): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");
      
      if (!ctx) {
        resolve(null);
        return;
      }

      const img = new Image();
      img.crossOrigin = "anonymous";
      
      img.onload = () => {
        // Draw image
        ctx.drawImage(img, 0, 0, 1080, 1920);
        
        // Calculate text position
        let yPosition = 1920 / 2;
        if (style.position === "top") yPosition = 200;
        if (style.position === "bottom") yPosition = 1720;
        
        // Draw background
        ctx.fillStyle = style.backgroundColor;
        const bgHeight = 300;
        ctx.fillRect(0, yPosition - bgHeight / 2, 1080, bgHeight);
        
        // Draw text
        ctx.fillStyle = style.color;
        ctx.font = `${style.fontWeight} ${style.fontSize}px Arial`;
        ctx.textAlign = style.textAlign;
        ctx.textBaseline = "middle";
        
        const xPosition = style.textAlign === "left" ? 50 : 
                         style.textAlign === "right" ? 1030 : 540;
        
        // Word wrap
        const words = text.split(" ");
        let line = "";
        let y = yPosition - 50;
        const maxWidth = 980;
        const lineHeight = style.fontSize * 1.3;
        const lines: string[] = [];

        for (const word of words) {
          const testLine = line + word + " ";
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth && line !== "") {
            lines.push(line.trim());
            line = word + " ";
          } else {
            line = testLine;
          }
        }
        lines.push(line.trim());

        // Center lines vertically
        const totalHeight = lines.length * lineHeight;
        y = yPosition - totalHeight / 2 + lineHeight / 2;

        for (const l of lines) {
          ctx.fillText(l, xPosition, y);
          y += lineHeight;
        }

        canvas.toBlob((blob) => resolve(blob), "image/png");
      };

      img.onerror = () => resolve(null);
      img.src = imageUrl;
    });
  };

  // Download all 5 slides
  const handleDownloadAll = async () => {
    if (!editingCarousel) return;
    
    setDownloadingId(editingCarousel.id);
    setDownloadProgress(0);

    const projectName = project?.name?.replace(/[^a-zA-Z0-9]/g, "_") || "carrossel";
    const files: { blob: Blob; name: string }[] = [];

    toast.info("Preparando imagens...");

    for (let i = 0; i < SLIDE_TYPES.length; i++) {
      const type = SLIDE_TYPES[i];
      const imageUrl = getSlideImageUrl(editingCarousel, type);
      const text = editedTexts[type] || "";

      setDownloadProgress(((i + 1) / SLIDE_TYPES.length) * 50);

      if (imageUrl) {
        try {
          const blob = await renderSlideToCanvas(imageUrl, text, textStyle);
          if (blob) {
            files.push({
              blob,
              name: `${projectName}_${editingCarousel.id}_${i + 1}_${SLIDE_LABELS[type]}.png`,
            });
          }
        } catch (error) {
          console.error(`Erro ao renderizar ${type}:`, error);
        }
      }
    }

    if (files.length === 0) {
      toast.error("Nenhuma imagem para baixar. Adicione imagens primeiro!");
      setDownloadingId(null);
      return;
    }

    setDownloadProgress(60);
    toast.info(`Baixando ${files.length} imagens...`);

    // Try to share all files at once on mobile
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    
    if (isMobile && navigator.share && navigator.canShare) {
      try {
        const shareFiles = files.map(f => new File([f.blob], f.name, { type: "image/png" }));
        const shareData = { files: shareFiles };
        
        if (navigator.canShare(shareData)) {
          setDownloadProgress(80);
          await navigator.share(shareData);
          setDownloadProgress(100);
          incrementDownload.mutate({ id: editingCarousel.id });
          toast.success(`${files.length} imagens compartilhadas!`);
          setDownloadingId(null);
          setShowDownloadDialog(false);
          return;
        }
      } catch (err: any) {
        if (err.name !== "AbortError") {
          console.error("Share failed:", err);
        }
      }
    }

    // Fallback: download each file individually
    let downloadedCount = 0;
    for (const file of files) {
      try {
        const url = URL.createObjectURL(file.blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        
        // Wait for download to start
        await new Promise(r => setTimeout(r, 500));
        
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        downloadedCount++;
        setDownloadProgress(60 + (downloadedCount / files.length) * 40);
      } catch (error) {
        console.error(`Erro ao baixar ${file.name}:`, error);
      }
    }

    setDownloadProgress(100);
    incrementDownload.mutate({ id: editingCarousel.id });
    toast.success(`${downloadedCount} imagens baixadas! Verifique sua pasta de Downloads.`);
    setDownloadingId(null);
    setShowDownloadDialog(false);
  };

  // Download single slide
  const handleDownloadSingle = async (slideIndex: number) => {
    if (!editingCarousel) return;
    
    const type = SLIDE_TYPES[slideIndex];
    const imageUrl = getSlideImageUrl(editingCarousel, type);
    const text = editedTexts[type] || "";
    const projectName = project?.name?.replace(/[^a-zA-Z0-9]/g, "_") || "carrossel";

    if (!imageUrl) {
      toast.error("Nenhuma imagem para este slide!");
      return;
    }

    toast.info("Preparando imagem...");

    try {
      const blob = await renderSlideToCanvas(imageUrl, text, textStyle);
      if (!blob) {
        toast.error("Erro ao preparar imagem");
        return;
      }

      const fileName = `${projectName}_${editingCarousel.id}_${slideIndex + 1}_${SLIDE_LABELS[type]}.png`;
      
      // Try share on mobile
      if (navigator.share && navigator.canShare) {
        const shareFile = new File([blob], fileName, { type: "image/png" });
        const shareData = { files: [shareFile] };
        
        if (navigator.canShare(shareData)) {
          try {
            await navigator.share(shareData);
            toast.success("Imagem compartilhada!");
            return;
          } catch (err: any) {
            if (err.name === "AbortError") return;
          }
        }
      }

      // Fallback download
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Imagem baixada!");
    } catch (error) {
      console.error("Erro ao baixar:", error);
      toast.error("Erro ao baixar imagem");
    }
  };

  const getPainName = (painId: number) => pains?.find(p => p.id === painId)?.name || "";

  const currentSlideType = SLIDE_TYPES[currentSlideIndex];

  return (
    <div className="space-y-4">
      {/* Banco de Imagens */}
      <Card className="bg-white/10 border-white/20 text-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-yellow-400" />
            Banco de Imagens
          </CardTitle>
          <CardDescription className="text-purple-200 text-sm">
            Toque em uma categoria para adicionar imagens
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          {/* Reference selector */}
          {referenceImages && referenceImages.length > 0 && (
            <div className="flex items-center gap-2 mb-4 p-2 bg-white/5 rounded-lg">
              <UserCircle className="h-4 w-4 text-purple-300" />
              <span className="text-xs text-purple-300">Referência:</span>
              <select
                value={selectedReferenceId?.toString() || ""}
                onChange={(e) => setSelectedReferenceId(e.target.value ? parseInt(e.target.value) : null)}
                className="flex-1 bg-transparent text-white text-sm border-0 focus:ring-0"
              >
                <option value="" className="bg-gray-800">Nenhuma</option>
                {referenceImages.map((ref) => (
                  <option key={ref.id} value={ref.id} className="bg-gray-800">
                    {ref.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Image type cards */}
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-2 px-2 snap-x">
            {SLIDE_TYPES.map((type) => {
              const typeImages = getImagesForType(type);
              const count = typeImages.length;
              const previewImage = typeImages[0]?.url;

              return (
                <button
                  key={type}
                  onClick={() => handleTypeClick(type)}
                  className="flex-shrink-0 w-[120px] bg-white/5 hover:bg-white/10 rounded-xl p-2 transition-all border border-transparent hover:border-yellow-500/50 snap-start"
                >
                  <div className="aspect-[9/16] rounded-lg overflow-hidden bg-gray-800 mb-2 relative">
                    {previewImage ? (
                      <img src={previewImage} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Plus className="h-6 w-6 text-gray-600" />
                      </div>
                    )}
                    {count > 0 && (
                      <Badge className="absolute top-1 right-1 bg-yellow-500 text-black text-xs px-1">
                        {count}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs font-medium text-center">{SLIDE_LABELS[type]}</p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Montagem */}
      <Card className="bg-white/10 border-white/20 text-white">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Layers className="h-5 w-5 text-yellow-400" />
                Montagem
              </CardTitle>
              <CardDescription className="text-purple-200 text-sm">
                {pendingCount} pendentes • {finalizedCount} prontos
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleAutoGenerate}
              disabled={autoGenerating || autoAssign.isPending}
              className="border-green-500/50 text-green-400 hover:bg-green-500/20"
            >
              {autoGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  {Math.round(autoProgress)}%
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4 mr-1" />
                  Gerar Tudo
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as any); setCurrentCarouselIndex(0); }}>
            <TabsList className="grid grid-cols-2 bg-white/10 mb-4">
              <TabsTrigger value="pending" className="text-sm data-[state=active]:bg-yellow-500 data-[state=active]:text-black">
                Pendentes ({pendingCount})
              </TabsTrigger>
              <TabsTrigger value="finalized" className="text-sm data-[state=active]:bg-green-500 data-[state=active]:text-black">
                Prontos ({finalizedCount})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="mt-0">
              {pendingCount === 0 ? (
                <div className="text-center py-6 text-purple-300">
                  <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-400" />
                  <p className="text-sm">Todos finalizados!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setCurrentCarouselIndex(prev => Math.max(0, prev - 1))}
                      disabled={currentCarouselIndex === 0}
                      className="text-white h-8 w-8"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="text-center">
                      <p className="text-sm font-medium">{currentCarouselIndex + 1} / {pendingCount}</p>
                      <p className="text-xs text-purple-300">{currentCarousel && getPainName(currentCarousel.painId)}</p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setCurrentCarouselIndex(prev => Math.min(pendingCount - 1, prev + 1))}
                      disabled={currentCarouselIndex === pendingCount - 1}
                      className="text-white h-8 w-8"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>

                  {currentCarousel && (
                    <div className="relative mx-auto w-full max-w-[180px] aspect-[9/16] bg-gray-800 rounded-xl overflow-hidden">
                      {currentCarousel.hookImageUrl ? (
                        <img src={currentCarousel.hookImageUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-500">
                          <ImageIcon className="h-6 w-6" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center p-2">
                        <div className="bg-black/60 rounded-lg p-2">
                          <p className="text-xs text-white text-center leading-tight">
                            {currentCarousel.hookText?.substring(0, 60)}...
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <Button
                    onClick={handleFinalizeCarousel}
                    disabled={finalizeCarousel.isPending}
                    className="w-full bg-green-500 hover:bg-green-400 text-black font-bold"
                  >
                    {finalizeCarousel.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Check className="h-4 w-4 mr-2" />
                    )}
                    Finalizar
                  </Button>
                </div>
              )}
            </TabsContent>

            <TabsContent value="finalized" className="mt-0">
              {finalizedCount === 0 ? (
                <div className="text-center py-6 text-purple-300">
                  <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Nenhum pronto</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {finalizedCarousels?.map((carousel) => (
                    <div key={carousel.id} className="bg-white/5 rounded-lg p-2">
                      <div className="aspect-[9/16] bg-gray-800 rounded-lg overflow-hidden mb-2">
                        {carousel.hookImageUrl ? (
                          <img src={carousel.hookImageUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-500">
                            <ImageIcon className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-xs">
                          {carousel.downloadCount}x
                        </Badge>
                        <Button
                          size="sm"
                          onClick={() => handleOpenDownloadDialog(carousel)}
                          className="bg-green-500 hover:bg-green-400 text-black text-xs h-6 px-2"
                        >
                          <Download className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Finalizar Projeto */}
      <Button
        onClick={() => updateProject.mutate({ id: projectId, status: "complete" })}
        className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-5"
        disabled={updateProject.isPending}
      >
        {updateProject.isPending ? (
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
        ) : (
          <CheckCircle className="h-5 w-5 mr-2" />
        )}
        Finalizar Projeto
      </Button>

      {/* Image Upload/Generate Dialog */}
      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle>{selectedType && SLIDE_LABELS[selectedType]}</DialogTitle>
            <DialogDescription className="text-purple-200">
              Adicione ou gere imagens
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Existing images */}
            {selectedType && getImagesForType(selectedType).length > 0 && (
              <div className="grid grid-cols-3 gap-2 max-h-[150px] overflow-y-auto">
                {getImagesForType(selectedType).map((img) => (
                  <div key={img.id} className="relative aspect-[9/16] rounded-lg overflow-hidden group">
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                    <button
                      onClick={() => deleteImage.mutate({ id: img.id })}
                      className="absolute top-1 right-1 p-1 bg-red-500 rounded opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Quantity selector */}
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
              <span className="text-sm text-purple-200">Quantidade:</span>
              <div className="flex items-center gap-2">
                {[1, 3, 5, 10].map((num) => (
                  <button
                    key={num}
                    onClick={() => setImageCount(num)}
                    className={`w-8 h-8 rounded-full text-sm font-medium transition-colors ${
                      imageCount === num 
                        ? "bg-yellow-500 text-black" 
                        : "bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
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
                Upload
              </Button>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  onClick={handleGenerateDefaultAI}
                  disabled={generatingDefault}
                  className="bg-blue-600 hover:bg-blue-500"
                >
                  {generatingDefault ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Wand2 className="h-4 w-4 mr-2" />
                  )}
                  IA
                </Button>
                
                {geminiConfig?.configured && (
                  <Button
                    onClick={handleGenerateWithGemini}
                    disabled={generatingAI}
                    className="bg-gradient-to-r from-blue-500 to-purple-500"
                  >
                    {generatingAI ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Sparkles className="h-4 w-4 mr-2" />
                    )}
                    Gemini
                  </Button>
                )}
              </div>
            </div>

            {(generatingAI || generatingDefault) && (
              <div>
                <Progress value={generatingAI ? generationProgress : 50} className="h-2" />
                <p className="text-xs text-center text-purple-300 mt-1">Gerando...</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Download/Edit Dialog */}
      <Dialog open={showDownloadDialog} onOpenChange={setShowDownloadDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5 text-green-400" />
              Editar e Baixar
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              Edite os textos e ajuste a diagramação antes de baixar
            </DialogDescription>
          </DialogHeader>

          {editingCarousel && (
            <div className="space-y-4">
              {/* Slide selector */}
              <div className="flex gap-1 overflow-x-auto pb-2">
                {SLIDE_TYPES.map((type, index) => (
                  <button
                    key={type}
                    onClick={() => setCurrentSlideIndex(index)}
                    className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      currentSlideIndex === index 
                        ? "bg-yellow-500 text-black" 
                        : "bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {SLIDE_LABELS[type]}
                  </button>
                ))}
              </div>

              {/* Preview */}
              <div className="relative mx-auto w-full max-w-[200px] aspect-[9/16] bg-gray-800 rounded-xl overflow-hidden">
                {getSlideImageUrl(editingCarousel, currentSlideType) ? (
                  <>
                    <img 
                      src={getSlideImageUrl(editingCarousel, currentSlideType)} 
                      alt="" 
                      className="w-full h-full object-cover" 
                    />
                    <div 
                      className="absolute inset-0 flex p-2"
                      style={{
                        alignItems: textStyle.position === "top" ? "flex-start" :
                                   textStyle.position === "bottom" ? "flex-end" : "center",
                        paddingTop: textStyle.position === "top" ? "20px" : "8px",
                        paddingBottom: textStyle.position === "bottom" ? "20px" : "8px",
                      }}
                    >
                      <div 
                        className="w-full rounded-lg"
                        style={{
                          backgroundColor: textStyle.backgroundColor,
                          padding: `${textStyle.padding * 0.2}px`,
                        }}
                      >
                        <p
                          style={{
                            color: textStyle.color,
                            fontSize: `${textStyle.fontSize * 0.2}px`,
                            fontWeight: textStyle.fontWeight,
                            textAlign: textStyle.textAlign,
                            lineHeight: 1.2,
                          }}
                        >
                          {editedTexts[currentSlideType] || "(sem texto)"}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-500">
                    <ImageIcon className="h-8 w-8" />
                  </div>
                )}
              </div>

              {/* Text editing */}
              <div>
                <Label className="text-purple-200 text-sm">Texto do {SLIDE_LABELS[currentSlideType]}</Label>
                <Textarea
                  value={editedTexts[currentSlideType] || ""}
                  onChange={(e) => setEditedTexts(prev => ({ ...prev, [currentSlideType]: e.target.value }))}
                  className="mt-1 bg-white/10 border-white/20 text-white resize-none"
                  rows={3}
                />
              </div>

              {/* Text style controls */}
              <div className="space-y-3">
                <Label className="text-purple-200 text-sm flex items-center gap-2">
                  <Palette className="h-4 w-4" />
                  Diagramação
                </Label>

                {/* Color */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Cor:</span>
                  <div className="flex gap-1">
                    {["#FFFFFF", "#FFFF00", "#FF6B6B", "#4ECDC4", "#000000"].map((color) => (
                      <button
                        key={color}
                        onClick={() => setTextStyle(prev => ({ ...prev, color }))}
                        className={`w-6 h-6 rounded-full border-2 ${
                          textStyle.color === color ? "border-yellow-400" : "border-transparent"
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                {/* Position */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Posição:</span>
                  <div className="flex gap-1">
                    {[
                      { value: "top", icon: "↑" },
                      { value: "center", icon: "⬌" },
                      { value: "bottom", icon: "↓" },
                    ].map((pos) => (
                      <button
                        key={pos.value}
                        onClick={() => setTextStyle(prev => ({ ...prev, position: pos.value as any }))}
                        className={`w-8 h-8 rounded flex items-center justify-center text-sm ${
                          textStyle.position === pos.value 
                            ? "bg-yellow-500 text-black" 
                            : "bg-white/10 text-white"
                        }`}
                      >
                        {pos.icon}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Alignment */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Alinhamento:</span>
                  <div className="flex gap-1">
                    {[
                      { value: "left", icon: <AlignLeft className="h-4 w-4" /> },
                      { value: "center", icon: <AlignCenter className="h-4 w-4" /> },
                      { value: "right", icon: <AlignRight className="h-4 w-4" /> },
                    ].map((align) => (
                      <button
                        key={align.value}
                        onClick={() => setTextStyle(prev => ({ ...prev, textAlign: align.value as any }))}
                        className={`w-8 h-8 rounded flex items-center justify-center ${
                          textStyle.textAlign === align.value 
                            ? "bg-yellow-500 text-black" 
                            : "bg-white/10 text-white"
                        }`}
                      >
                        {align.icon}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font size */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Tamanho:</span>
                  <Slider
                    value={[textStyle.fontSize]}
                    onValueChange={([value]) => setTextStyle(prev => ({ ...prev, fontSize: value }))}
                    min={24}
                    max={72}
                    step={2}
                    className="flex-1"
                  />
                  <span className="text-xs text-white w-8">{textStyle.fontSize}</span>
                </div>

                {/* Background */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Fundo:</span>
                  <div className="flex gap-1">
                    {[
                      { value: "rgba(0,0,0,0.6)", label: "Escuro" },
                      { value: "rgba(0,0,0,0.8)", label: "Mais escuro" },
                      { value: "rgba(255,255,255,0.3)", label: "Claro" },
                      { value: "transparent", label: "Sem" },
                    ].map((bg) => (
                      <button
                        key={bg.value}
                        onClick={() => setTextStyle(prev => ({ ...prev, backgroundColor: bg.value }))}
                        className={`px-2 py-1 rounded text-xs ${
                          textStyle.backgroundColor === bg.value 
                            ? "bg-yellow-500 text-black" 
                            : "bg-white/10 text-white"
                        }`}
                      >
                        {bg.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Download buttons */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  onClick={() => handleDownloadSingle(currentSlideIndex)}
                  disabled={downloadingId !== null}
                  variant="outline"
                  className="border-green-500/50 text-green-400 hover:bg-green-500/20"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Este Slide
                </Button>
                <Button
                  onClick={handleDownloadAll}
                  disabled={downloadingId !== null}
                  className="bg-green-500 hover:bg-green-400 text-black font-bold"
                >
                  {downloadingId !== null ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-1" />
                      {Math.round(downloadProgress)}%
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-1" />
                      Todos (5)
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
