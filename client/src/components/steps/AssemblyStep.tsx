import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Loader2, Layers, Download, ChevronLeft, ChevronRight, 
  Image as ImageIcon, Upload, Sparkles, Wand2, Check, 
  CheckCircle, RefreshCw, UserCircle, Trash2, Plus, FolderOpen, X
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

export function AssemblyStep({ projectId, onComplete }: AssemblyStepProps) {
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<"pending" | "finalized">("pending");
  const [currentCarouselIndex, setCurrentCarouselIndex] = useState(0);
  const [selectedReferenceId, setSelectedReferenceId] = useState<number | null>(null);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const updateCarousel = trpc.carousel.update.useMutation({
    onSuccess: () => refetchPending(),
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
        count: 3,
        referenceImageIds: selectedReferenceId ? [selectedReferenceId] : [],
      });
      setGenerationProgress(100);
    } finally {
      clearInterval(progressInterval);
    }
  };

  const handleAutoGenerate = () => {
    autoAssign.mutate({ projectId });
  };

  const handleFinalizeCarousel = () => {
    if (!currentCarousel) return;
    finalizeCarousel.mutate({ id: currentCarousel.id });
    if (currentCarouselIndex > 0) {
      setCurrentCarouselIndex(prev => prev - 1);
    }
  };

  // Download carousel as image - saves to device album
  const handleDownload = async (carousel: any) => {
    setDownloadingId(carousel.id);
    
    try {
      // Create canvas to render the carousel slide
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");
      
      if (!ctx) {
        toast.error("Erro ao criar canvas");
        return;
      }

      // Load and draw background image
      const bgImage = new Image();
      bgImage.crossOrigin = "anonymous";
      
      await new Promise<void>((resolve, reject) => {
        bgImage.onload = () => {
          ctx.drawImage(bgImage, 0, 0, 1080, 1920);
          resolve();
        };
        bgImage.onerror = reject;
        bgImage.src = carousel.hookImageUrl || "";
      });

      // Draw text overlay
      const text = carousel.hookText || "";
      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(0, 1920 / 2 - 150, 1080, 300);
      
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 64px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      
      // Word wrap
      const words = text.split(" ");
      let line = "";
      let y = 1920 / 2 - 50;
      const maxWidth = 1000;
      const lineHeight = 80;

      for (const word of words) {
        const testLine = line + word + " ";
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && line !== "") {
          ctx.fillText(line, 1080 / 2, y);
          line = word + " ";
          y += lineHeight;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, 1080 / 2, y);

      // Convert to blob and download
      canvas.toBlob(async (blob) => {
        if (!blob) {
          toast.error("Erro ao gerar imagem");
          return;
        }

        const projectName = project?.name?.replace(/[^a-zA-Z0-9]/g, "_") || "carrossel";
        const fileName = `${projectName}_${carousel.id}_gancho.png`;

        // Try to use Web Share API for mobile (saves to album)
        if (navigator.share && navigator.canShare) {
          const file = new File([blob], fileName, { type: "image/png" });
          const shareData = { files: [file] };
          
          if (navigator.canShare(shareData)) {
            try {
              await navigator.share(shareData);
              incrementDownload.mutate({ id: carousel.id });
              toast.success("Imagem salva!");
              return;
            } catch (err) {
              // User cancelled or share failed, fall through to download
            }
          }
        }

        // Fallback: regular download
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        incrementDownload.mutate({ id: carousel.id });
        toast.success(`Baixado: ${fileName}`);
      }, "image/png");

    } catch (error) {
      console.error("Download error:", error);
      toast.error("Erro ao baixar imagem");
    } finally {
      setDownloadingId(null);
    }
  };

  const getPainName = (painId: number) => pains?.find(p => p.id === painId)?.name || "";

  return (
    <div className="space-y-4">
      {/* Banco de Imagens - Cards clicáveis */}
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

          {/* Image type cards - horizontal scroll on mobile */}
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-2 px-2 snap-x">
            {SLIDE_TYPES.map((type) => {
              const typeImages = getImagesForType(type);
              const count = typeImages.length;
              const previewImage = typeImages[0]?.url;

              return (
                <button
                  key={type}
                  onClick={() => handleTypeClick(type)}
                  className="flex-shrink-0 w-[140px] bg-white/5 hover:bg-white/10 rounded-xl p-3 transition-all border border-transparent hover:border-yellow-500/50 snap-start"
                >
                  {/* Preview or placeholder */}
                  <div className="aspect-[9/16] rounded-lg overflow-hidden bg-gray-800 mb-2 relative">
                    {previewImage ? (
                      <img src={previewImage} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Plus className="h-8 w-8 text-gray-600" />
                      </div>
                    )}
                    {count > 0 && (
                      <Badge className="absolute top-1 right-1 bg-yellow-500 text-black text-xs px-1.5">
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

      {/* Montagem de Carrosséis */}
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
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handleAutoGenerate}
                disabled={autoAssign.isPending}
                className="border-green-500/50 text-green-400 hover:bg-green-500/20"
              >
                {autoAssign.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as any); setCurrentCarouselIndex(0); }}>
            <TabsList className="grid grid-cols-2 bg-white/10 mb-4">
              <TabsTrigger value="pending" className="text-sm data-[state=active]:bg-yellow-500 data-[state=active]:text-black">
                <RefreshCw className="h-3 w-3 mr-1" />
                Pendentes ({pendingCount})
              </TabsTrigger>
              <TabsTrigger value="finalized" className="text-sm data-[state=active]:bg-green-500 data-[state=active]:text-black">
                <CheckCircle className="h-3 w-3 mr-1" />
                Prontos ({finalizedCount})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="mt-0">
              {pendingCount === 0 ? (
                <div className="text-center py-8 text-purple-300">
                  <CheckCircle className="h-10 w-10 mx-auto mb-2 text-green-400" />
                  <p className="text-sm">Todos finalizados!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Navigation */}
                  <div className="flex items-center justify-between">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setCurrentCarouselIndex(prev => Math.max(0, prev - 1))}
                      disabled={currentCarouselIndex === 0}
                      className="text-white"
                    >
                      <ChevronLeft className="h-5 w-5" />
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
                      className="text-white"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Button>
                  </div>

                  {/* Preview */}
                  {currentCarousel && (
                    <div className="relative mx-auto w-full max-w-[200px] aspect-[9/16] bg-gray-800 rounded-2xl overflow-hidden">
                      {currentCarousel.hookImageUrl ? (
                        <img src={currentCarousel.hookImageUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-500">
                          <ImageIcon className="h-8 w-8" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center p-3">
                        <div className="bg-black/60 rounded-lg p-2">
                          <p className="text-xs text-white text-center leading-tight">
                            {currentCarousel.hookText?.substring(0, 80)}...
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Finalize button */}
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
                    Finalizar Este Carrossel
                  </Button>
                </div>
              )}
            </TabsContent>

            <TabsContent value="finalized" className="mt-0">
              {finalizedCount === 0 ? (
                <div className="text-center py-8 text-purple-300">
                  <FolderOpen className="h-10 w-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Nenhum carrossel pronto</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {finalizedCarousels?.map((carousel) => (
                    <div key={carousel.id} className="bg-white/5 rounded-xl p-2">
                      <div className="aspect-[9/16] bg-gray-800 rounded-lg overflow-hidden mb-2 relative">
                        {carousel.hookImageUrl ? (
                          <img src={carousel.hookImageUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-500">
                            <ImageIcon className="h-6 w-6" />
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-xs">
                          <Download className="h-3 w-3 mr-1" />
                          {carousel.downloadCount}
                        </Badge>
                        <Button
                          size="sm"
                          onClick={() => handleDownload(carousel)}
                          disabled={downloadingId === carousel.id}
                          className="bg-green-500 hover:bg-green-400 text-black text-xs h-7 px-2"
                        >
                          {downloadingId === carousel.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Download className="h-3 w-3" />
                          )}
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
        className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-6"
        disabled={updateProject.isPending}
      >
        {updateProject.isPending ? (
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
        ) : (
          <CheckCircle className="h-5 w-5 mr-2" />
        )}
        Finalizar Projeto
      </Button>

      {/* Image Dialog */}
      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{selectedType && SLIDE_LABELS[selectedType]}</span>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setShowImageDialog(false)}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              Adicione ou gere imagens para este slide
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Existing images */}
            {selectedType && getImagesForType(selectedType).length > 0 && (
              <div className="grid grid-cols-3 gap-2 max-h-[200px] overflow-y-auto">
                {getImagesForType(selectedType).map((img) => (
                  <div key={img.id} className="relative aspect-[9/16] rounded-lg overflow-hidden group">
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                    <button
                      onClick={() => deleteImage.mutate({ id: img.id })}
                      className="absolute top-1 right-1 p-1 bg-red-500 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="grid grid-cols-2 gap-3">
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
                className="bg-purple-600 hover:bg-purple-500"
              >
                {uploadImage.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Upload className="h-4 w-4 mr-2" />
                )}
                Upload
              </Button>
              
              {geminiConfig?.configured && (
                <Button
                  onClick={handleGenerateWithGemini}
                  disabled={generatingAI}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-400 hover:to-purple-400"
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

            {generatingAI && (
              <div>
                <Progress value={generationProgress} className="h-2" />
                <p className="text-xs text-center text-purple-300 mt-1">Gerando com IA...</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
