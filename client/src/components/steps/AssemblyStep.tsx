import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Layers, Download, ChevronLeft, ChevronRight, Play, Pause, Image as ImageIcon, Type, Palette } from "lucide-react";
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

  const { data: carousels, refetch: refetchCarousels } = trpc.carousel.list.useQuery({ projectId });
  const { data: images } = trpc.image.list.useQuery({ projectId });
  const { data: pains } = trpc.pain.list.useQuery({ projectId });

  const updateCarousel = trpc.carousel.update.useMutation({
    onSuccess: () => {
      refetchCarousels();
    },
  });

  const updateProject = trpc.project.update.useMutation({
    onSuccess: () => {
      toast.success("Projeto finalizado!");
      onComplete();
    },
  });

  const approvedCarousels = useMemo(() => 
    carousels?.filter(c => c.status === "approved") || [],
    [carousels]
  );

  const currentCarousel = approvedCarousels[currentCarouselIndex];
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
    const typeImages = getImagesForType(currentSlideType);
    if (typeImages.length === 0) return null;
    
    // Get selected image or use round-robin based on carousel index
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
    setCurrentCarouselIndex(prev => Math.min(approvedCarousels.length - 1, prev + 1));
    setCurrentSlideIndex(0);
  };

  const handleSelectImage = (imageId: number) => {
    if (!currentCarousel) return;
    setSelectedImageId(prev => ({
      ...prev,
      [`${currentCarousel.id}-${currentSlideType}`]: imageId,
    }));
  };

  const handleDownloadPNG = async () => {
    toast.info("Gerando imagens PNG...");
    // In a real implementation, this would call a backend endpoint to generate the images
    // For now, we'll show a placeholder message
    toast.success("Download iniciado! (Funcionalidade em desenvolvimento)");
  };

  const handleDownloadMP4 = async () => {
    toast.info("Gerando vídeo MP4...");
    // In a real implementation, this would call a backend endpoint to generate the video
    toast.success("Download iniciado! (Funcionalidade em desenvolvimento)");
  };

  const handleFinish = () => {
    updateProject.mutate({ id: projectId, status: "complete" });
  };

  const getPainName = (painId: number) => {
    return pains?.find(p => p.id === painId)?.name || "Dor";
  };

  const currentImage = getCurrentImage();

  if (approvedCarousels.length === 0) {
    return (
      <Card className="bg-white/10 border-white/20 text-white">
        <CardContent className="py-12 text-center">
          <Layers className="h-12 w-12 mx-auto mb-4 text-purple-400" />
          <p className="text-xl mb-2">Nenhum carrossel aprovado</p>
          <p className="text-purple-300">Volte para a etapa de textos e aprove alguns carrosséis</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="bg-white/10 border-white/20 text-white">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-yellow-400" />
                Etapa 4: Montagem e Preview
              </CardTitle>
              <CardDescription className="text-purple-200">
                Visualize e customize seus carrosséis antes de baixar
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleDownloadPNG}
                className="border-green-500/50 text-green-400 hover:bg-green-500/20"
              >
                <Download className="h-4 w-4 mr-2" />
                PNG
              </Button>
              <Button
                variant="outline"
                onClick={handleDownloadMP4}
                className="border-blue-500/50 text-blue-400 hover:bg-blue-500/20"
              >
                <Download className="h-4 w-4 mr-2" />
                MP4
              </Button>
              <Button
                onClick={handleFinish}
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
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Preview Panel */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={handlePrevCarousel}
                    disabled={currentCarouselIndex === 0}
                    className="border-white/20 text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-purple-200">
                    Carrossel {currentCarouselIndex + 1} de {approvedCarousels.length}
                  </span>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={handleNextCarousel}
                    disabled={currentCarouselIndex === approvedCarousels.length - 1}
                    className="border-white/20 text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
                <span className="text-xs text-purple-400">
                  {currentCarousel && getPainName(currentCarousel.painId)}
                </span>
              </div>

              {/* Phone Preview */}
              <div className="relative mx-auto w-[280px] h-[500px] bg-black rounded-[40px] p-2 shadow-2xl">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 bg-black rounded-b-2xl z-10" />
                <div className="relative w-full h-full bg-gray-900 rounded-[32px] overflow-hidden">
                  {currentImage ? (
                    <div className="relative w-full h-full">
                      {currentImage.mimeType.startsWith("video/") ? (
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
                            padding: `${textStyle.padding}px`,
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
                        onClick={() => setCurrentSlideIndex(index)}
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
                  onClick={() => setCurrentSlideIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentSlideIndex === 0}
                  className="border-white/20 text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="bg-yellow-500 hover:bg-yellow-400 text-black"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCurrentSlideIndex(prev => Math.min(SLIDE_TYPES.length - 1, prev + 1))}
                  disabled={currentSlideIndex === SLIDE_TYPES.length - 1}
                  className="border-white/20 text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <p className="text-center text-sm text-purple-300">
                {SLIDE_LABELS[currentSlideType]}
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
                    <Label className="text-purple-200">Selecione uma imagem para {SLIDE_LABELS[currentSlideType]}</Label>
                    <div className="grid grid-cols-4 gap-2 max-h-[300px] overflow-y-auto">
                      {getImagesForType(currentSlideType).map((image) => (
                        <button
                          key={image.id}
                          onClick={() => handleSelectImage(image.id)}
                          className={`aspect-[9/16] rounded-lg overflow-hidden border-2 transition-colors ${
                            currentImage?.id === image.id ? "border-yellow-500" : "border-transparent"
                          }`}
                        >
                          {image.mimeType.startsWith("video/") ? (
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
                      <Label className="text-purple-200">Texto do {SLIDE_LABELS[currentSlideType]}</Label>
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
                            onClick={() => setTextStyle(prev => ({ ...prev, color }))}
                            className={`w-8 h-8 rounded-full border-2 ${
                              textStyle.color === color ? "border-yellow-400" : "border-transparent"
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                        <Input
                          type="color"
                          value={textStyle.color}
                          onChange={(e) => setTextStyle(prev => ({ ...prev, color: e.target.value }))}
                          className="w-8 h-8 p-0 border-0"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="text-purple-200">Tamanho: {textStyle.fontSize}px</Label>
                      <Slider
                        value={[textStyle.fontSize]}
                        onValueChange={([value]) => setTextStyle(prev => ({ ...prev, fontSize: value }))}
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
                          setTextStyle(prev => ({ ...prev, position: value }))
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
                            onClick={() => setTextStyle(prev => ({ ...prev, backgroundColor: bg }))}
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
        </CardContent>
      </Card>
    </div>
  );
}
