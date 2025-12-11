import { useState, useRef, useEffect } from "react";
import SubtitleOverlay from "@/components/SubtitleOverlay";
import ReelPreview from "@/components/ReelPreview";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowLeft, Check, Download, Film, Loader2, Mic, MicOff, 
  Pause, Play, Plus, RefreshCw, Trash2, Upload, Video, 
  Volume2, VolumeX, Wand2, X, AlertCircle, Settings, Sparkles, Zap
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Link, useParams } from "wouter";

type SlideType = "hook" | "slide1" | "slide2" | "slide3" | "cta";

interface SlideData {
  type: SlideType;
  label: string;
  text: string | null;
  duration: number;
  videoUrl: string | null;
  color: string;
}

interface WordTimestamp {
  word: string;
  startTime: number;
  endTime: number;
}

export default function ReelEditor() {
  const { scriptId } = useParams<{ scriptId: string }>();
  const id = parseInt(scriptId || "0");
  
  const [selectedVoice, setSelectedVoice] = useState<string>("");
  const [isGeneratingTTS, setIsGeneratingTTS] = useState(false);
  const [uploadingSlide, setUploadingSlide] = useState<SlideType | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showVoiceDialog, setShowVoiceDialog] = useState(false);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [subtitleStyle, setSubtitleStyle] = useState<"tiktok" | "youtube" | "minimal">("tiktok");
  const [generatingVideoSlide, setGeneratingVideoSlide] = useState<SlideType | null>(null);
  const [isGeneratingAllVideos, setIsGeneratingAllVideos] = useState(false);
  const [showAIVideoDialog, setShowAIVideoDialog] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRefs = useRef<{ [key: string]: HTMLVideoElement | null }>({});
  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  
  // Queries
  const { data: script, isLoading: scriptLoading, refetch: refetchScript } = trpc.reelScript.get.useQuery(
    { id },
    { enabled: id > 0 }
  );
  
  const { data: slides, refetch: refetchSlides } = trpc.reelVideo.getSlides.useQuery(
    { scriptId: id },
    { enabled: id > 0 }
  );
  
  const { data: presetVoices } = trpc.tts.getPresetVoices.useQuery();
  const { data: userVoices } = trpc.userVoice.list.useQuery();
  const { data: ttsConfig } = trpc.tts.isConfigured.useQuery();
  
  // Mutations
  const generateTTS = trpc.tts.generateForScript.useMutation({
    onSuccess: (data) => {
      toast.success(`Áudio gerado! Duração: ${data.duration.toFixed(1)}s`);
      refetchScript();
      setIsGeneratingTTS(false);
      setShowVoiceDialog(false);
    },
    onError: (error) => {
      toast.error("Erro ao gerar áudio: " + error.message);
      setIsGeneratingTTS(false);
    },
  });
  
  const uploadVideo = trpc.reelVideo.upload.useMutation({
    onSuccess: () => {
      toast.success("Vídeo enviado!");
      refetchSlides();
      setUploadingSlide(null);
    },
    onError: (error) => {
      toast.error("Erro ao enviar vídeo: " + error.message);
      setUploadingSlide(null);
    },
  });

  // AI Video Generation
  const { data: videoGenStatus } = trpc.videoGen.isAvailable.useQuery();
  const { data: providersStatus } = trpc.videoGen.getProvidersStatus.useQuery();

  const generateVideoForSlide = trpc.videoGen.generateForSlide.useMutation({
    onSuccess: (data) => {
      toast.success(`Vídeo gerado com ${data.provider}!`);
      refetchSlides();
      setGeneratingVideoSlide(null);
    },
    onError: (error) => {
      toast.error("Erro ao gerar vídeo: " + error.message);
      setGeneratingVideoSlide(null);
    },
  });

  const generateAllVideos = trpc.videoGen.generateAllForScript.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.successCount} vídeos gerados! Custo: $${data.totalCost.toFixed(2)}`);
      refetchSlides();
      setIsGeneratingAllVideos(false);
      setShowAIVideoDialog(false);
    },
    onError: (error) => {
      toast.error("Erro ao gerar vídeos: " + error.message);
      setIsGeneratingAllVideos(false);
    },
  });

  // Slideshow generation (FREE alternative)
  const [generatingSlideshowSlide, setGeneratingSlideshowSlide] = useState<SlideType | null>(null);
  const [isGeneratingAllSlideshows, setIsGeneratingAllSlideshows] = useState(false);

  const generateSlideshow = trpc.videoGen.generateSlideshow.useMutation({
    onSuccess: (data) => {
      toast.success(`Slideshow gerado com ${data.images.length} imagens! (Grátis)`);
      refetchSlides();
      setGeneratingSlideshowSlide(null);
    },
    onError: (error) => {
      toast.error("Erro ao gerar slideshow: " + error.message);
      setGeneratingSlideshowSlide(null);
    },
  });

  const generateAllSlideshows = trpc.videoGen.generateAllSlideshows.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.successCount} slideshows gerados! (Grátis)`);
      refetchSlides();
      setIsGeneratingAllSlideshows(false);
      setShowAIVideoDialog(false);
    },
    onError: (error) => {
      toast.error("Erro ao gerar slideshows: " + error.message);
      setIsGeneratingAllSlideshows(false);
    },
  });

  const exportReel = trpc.composition.exportReel.useMutation({
    onSuccess: (data) => {
      toast.success("Reel exportado com sucesso!");
      setIsExporting(false);
      // Open download link
      if (data.videoUrl) {
        window.open(data.videoUrl, "_blank");
      }
    },
    onError: (error) => {
      toast.error("Erro ao exportar: " + error.message);
      setIsExporting(false);
    },
  });
  
  // Build slides data from script
  const slidesData: SlideData[] = script ? ([
    { type: "hook" as const, label: "Gancho", text: script.hookText, duration: script.hookDuration, videoUrl: null, color: "red" },
    { type: "slide1" as const, label: "Slide 1", text: script.slide1Text, duration: script.slide1Duration, videoUrl: null, color: "blue" },
    { type: "slide2" as const, label: "Slide 2", text: script.slide2Text, duration: script.slide2Duration, videoUrl: null, color: "purple" },
    { type: "slide3" as const, label: "Slide 3", text: script.slide3Text, duration: script.slide3Duration, videoUrl: null, color: "green" },
    { type: "cta" as const, label: "CTA", text: script.ctaText, duration: script.ctaDuration, videoUrl: null, color: "yellow" },
  ] as SlideData[]).map(slide => {
    const uploadedSlide = slides?.find(s => s.slideType === slide.type);
    return {
      ...slide,
      videoUrl: uploadedSlide?.videoUrl || null,
    };
  }) : [];
  
  // Parse subtitles
  const subtitles: WordTimestamp[] = script?.subtitlesJson 
    ? (typeof script.subtitlesJson === 'string' 
        ? JSON.parse(script.subtitlesJson) 
        : script.subtitlesJson as WordTimestamp[])
    : [];
  
  // Get current word based on audio time
  const getCurrentWord = (): string => {
    if (!subtitles.length) return "";
    const current = subtitles.find(w => currentTime >= w.startTime && currentTime <= w.endTime);
    return current?.word || "";
  };
  
  // Handle file upload
  const handleFileUpload = async (slideType: SlideType, file: File) => {
    if (!file.type.startsWith("video/")) {
      toast.error("Por favor, selecione um arquivo de vídeo");
      return;
    }
    
    if (file.size > 50 * 1024 * 1024) {
      toast.error("Vídeo muito grande. Máximo: 50MB");
      return;
    }
    
    setUploadingSlide(slideType);
    
    // Convert to base64
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = (e.target?.result as string).split(",")[1];
      uploadVideo.mutate({
        scriptId: id,
        slideType,
        videoBase64: base64,
        mimeType: file.type,
      });
    };
    reader.readAsDataURL(file);
  };
  
  // Handle TTS generation
  const handleGenerateTTS = () => {
    if (!selectedVoice) {
      toast.error("Selecione uma voz primeiro");
      return;
    }
    setIsGeneratingTTS(true);
    generateTTS.mutate({ scriptId: id, voiceId: selectedVoice });
  };
  
  // Audio time update
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };
    
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    
    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [script?.audioUrl]);
  
  // Play/pause audio
  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play();
    }
    setIsPlaying(!isPlaying);
  };
  
  // Calculate progress
  const totalDuration = script?.totalDuration || 18;
  const progress = (currentTime / totalDuration) * 100;
  
  if (scriptLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }
  
  if (!script) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
        <p className="text-white mb-4">Roteiro não encontrado</p>
        <Link href="/">
          <Button variant="outline" className="text-white border-white/20">
            Voltar
          </Button>
        </Link>
      </div>
    );
  }
  
  const allVoices = [
    ...(presetVoices || []).map(v => ({ ...v, type: "preset" as const })),
    ...(userVoices || []).map(v => ({ id: v.voiceId, name: v.name, type: "user" as const, gender: "custom", description: "Voz clonada" })),
  ];
  
  const hasAllVideos = slidesData.every(s => s.videoUrl);
  const hasAudio = !!script.audioUrl;
  const canPreview = hasAllVideos && hasAudio;
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
      {/* Hidden audio element */}
      {script.audioUrl && (
        <audio ref={audioRef} src={script.audioUrl} muted={isMuted} />
      )}
      
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Link href={`/reels/${script.projectId}`}>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-2 flex-1">
            <Film className="h-6 w-6 text-pink-400" />
            <div>
              <h1 className="text-xl font-bold text-white line-clamp-1">{script.title}</h1>
              <p className="text-sm text-purple-200">Editor de Reel</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPreviewDialog(true)}
              disabled={!canPreview}
              className="border-white/20 text-white hover:bg-white/10"
            >
              <Play className="h-4 w-4 mr-2" />
              Preview
            </Button>
            <Button
              size="sm"
              disabled={!hasAllVideos || isExporting}
              onClick={() => {
                setIsExporting(true);
                exportReel.mutate({ scriptId: id, subtitleStyle });
              }}
              className="bg-pink-500 hover:bg-pink-400 text-white"
            >
              {isExporting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Exportando...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 mr-2" />
                  Exportar MP4
                </>
              )}
            </Button>
          </div>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Video Slides */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-white/10 border-white/20 text-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Video className="h-5 w-5 text-pink-400" />
                  Vídeos dos Slides
                </CardTitle>
                <CardDescription className="text-purple-200">
                  Faça upload de vídeos curtos (máx 5s cada) para cada parte do Reel
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {slidesData.map((slide) => (
                    <div key={slide.type} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-medium text-${slide.color}-300`}>
                          {slide.label} ({slide.duration}s)
                        </span>
                        {slide.videoUrl && (
                          <Check className="h-4 w-4 text-green-400" />
                        )}
                      </div>
                      
                      <div 
                        className={`relative aspect-[9/16] rounded-lg border-2 border-dashed overflow-hidden
                          ${slide.videoUrl 
                            ? `border-${slide.color}-500/50 bg-${slide.color}-500/10` 
                            : "border-white/20 bg-white/5"
                          }`}
                      >
                        {slide.videoUrl ? (
                          <>
                            <video
                              ref={(el) => { videoRefs.current[slide.type] = el; }}
                              src={slide.videoUrl}
                              className="w-full h-full object-cover"
                              muted
                              loop
                              playsInline
                              onMouseEnter={(e) => e.currentTarget.play()}
                              onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0; }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 hover:opacity-100 transition-opacity flex items-end justify-center pb-4">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => fileInputRefs.current[slide.type]?.click()}
                                className="border-white/50 text-white hover:bg-white/20"
                              >
                                <RefreshCw className="h-3 w-3 mr-1" />
                                Trocar
                              </Button>
                            </div>
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-2">
                            {uploadingSlide === slide.type || generatingVideoSlide === slide.type ? (
                              <div className="flex flex-col items-center gap-2">
                                <Loader2 className="h-8 w-8 animate-spin text-pink-400" />
                                <span className="text-xs text-white/50">
                                  {generatingVideoSlide === slide.type ? "Gerando com IA..." : "Enviando..."}
                                </span>
                              </div>
                            ) : (
                              <>
                                <button
                                  onClick={() => fileInputRefs.current[slide.type]?.click()}
                                  className="flex flex-col items-center gap-1 hover:text-pink-300 transition-colors"
                                >
                                  <Upload className="h-6 w-6 text-white/50" />
                                  <span className="text-xs text-white/50">Upload</span>
                                </button>
                                <div className="text-xs text-white/30">ou</div>
                                <button
                                  onClick={() => {
                                    setGeneratingSlideshowSlide(slide.type);
                                    generateSlideshow.mutate({
                                      scriptId: id,
                                      slideType: slide.type,
                                      text: slide.text || `Conteúdo para ${slide.label}`,
                                      niche: script?.title || "geral",
                                      imageCount: 3,
                                    });
                                  }}
                                  disabled={generatingSlideshowSlide === slide.type}
                                  className="flex flex-col items-center gap-1 hover:text-green-300 transition-colors"
                                >
                                  {generatingSlideshowSlide === slide.type ? (
                                    <Loader2 className="h-6 w-6 text-green-400 animate-spin" />
                                  ) : (
                                    <Film className="h-6 w-6 text-green-400" />
                                  )}
                                  <span className="text-xs text-green-300">Slideshow (Grátis)</span>
                                </button>
                              </>
                            )}
                          </div>
                        )}
                        
                        <input
                          ref={(el) => { fileInputRefs.current[slide.type] = el; }}
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleFileUpload(slide.type, file);
                            e.target.value = "";
                          }}
                        />
                      </div>
                      
                      <p className="text-xs text-purple-200 line-clamp-2">{slide.text}</p>
                    </div>
                  ))}
                </div>
                
                {!hasAllVideos && (
                  <div className="mt-4 space-y-3">
                    <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30 flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-yellow-200">
                        Faça upload ou gere vídeos com IA para todos os slides
                      </p>
                    </div>
                    
                    {/* AI Video Generation Button */}
                    <div className="p-4 rounded-lg bg-gradient-to-r from-pink-500/20 to-purple-500/20 border border-pink-500/30">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-5 w-5 text-pink-400" />
                          <span className="font-medium text-white">Geração de Vídeo por IA</span>
                        </div>
                        {videoGenStatus?.available ? (
                          <span className="text-xs text-green-400 flex items-center gap-1">
                            <Zap className="h-3 w-3" /> Disponível
                          </span>
                        ) : (
                          <span className="text-xs text-red-400">Não configurado</span>
                        )}
                      </div>
                      
                      <p className="text-sm text-purple-200 mb-3">
                        Gere vídeos automaticamente para todos os slides usando IA. 
                        O sistema usa rodízio entre APIs gratuitas.
                      </p>
                      
                      <div className="flex gap-2">
                        <Button
                          onClick={() => setShowAIVideoDialog(true)}
                          disabled={!videoGenStatus?.available || isGeneratingAllVideos}
                          className="flex-1 bg-pink-500 hover:bg-pink-400 text-white"
                        >
                          {isGeneratingAllVideos ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Gerando...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-4 w-4 mr-2" />
                              Vídeos IA (Pago)
                            </>
                          )}
                        </Button>
                        <Button
                          onClick={() => {
                            setIsGeneratingAllSlideshows(true);
                            generateAllSlideshows.mutate({
                              scriptId: id,
                              niche: script?.title || "geral",
                              imageCount: 3,
                            });
                          }}
                          disabled={isGeneratingAllSlideshows}
                          className="flex-1 bg-green-600 hover:bg-green-500 text-white"
                        >
                          {isGeneratingAllSlideshows ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Gerando...
                            </>
                          ) : (
                            <>
                              <Film className="h-4 w-4 mr-2" />
                              Slideshows (Grátis)
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          
          {/* Right: Audio & Subtitles */}
          <div className="space-y-6">
            {/* TTS Card */}
            <Card className="bg-white/10 border-white/20 text-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mic className="h-5 w-5 text-pink-400" />
                  Narração (TTS)
                </CardTitle>
                <CardDescription className="text-purple-200">
                  Gere a narração automática com IA
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!ttsConfig?.configured && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-red-200 font-medium">ElevenLabs não configurado</p>
                      <p className="text-xs text-red-300">Configure a API key nas configurações</p>
                    </div>
                  </div>
                )}
                
                {script.audioUrl ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={togglePlay}
                        className="border-white/20 text-white hover:bg-white/10"
                      >
                        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </Button>
                      <div className="flex-1">
                        <Progress value={progress} className="h-2" />
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setIsMuted(!isMuted)}
                        className="text-white hover:bg-white/10"
                      >
                        {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </Button>
                    </div>
                    
                    <div className="text-center text-sm text-purple-200">
                      {currentTime.toFixed(1)}s / {totalDuration}s
                    </div>
                    
                    {/* Current word display */}
                    {subtitles.length > 0 && (
                      <div className="p-4 rounded-lg bg-black/30 text-center">
                        <p className="text-2xl font-bold text-white animate-pulse">
                          {getCurrentWord() || "..."}
                        </p>
                      </div>
                    )}
                    
                    <Button
                      variant="outline"
                      onClick={() => setShowVoiceDialog(true)}
                      className="w-full border-white/20 text-white hover:bg-white/10"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Regenerar Áudio
                    </Button>
                  </div>
                ) : (
                  <Button
                    onClick={() => setShowVoiceDialog(true)}
                    disabled={!ttsConfig?.configured}
                    className="w-full bg-pink-500 hover:bg-pink-400 text-white"
                  >
                    <Wand2 className="h-4 w-4 mr-2" />
                    Gerar Narração
                  </Button>
                )}
              </CardContent>
            </Card>
            
            {/* Script Preview */}
            <Card className="bg-white/10 border-white/20 text-white">
              <CardHeader>
                <CardTitle className="text-lg">Roteiro</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {slidesData.map((slide) => (
                  <div key={slide.type} className={`p-3 rounded-lg bg-${slide.color}-500/10 border border-${slide.color}-500/30`}>
                    <p className={`text-xs font-medium text-${slide.color}-300 mb-1`}>
                      {slide.label} ({slide.duration}s)
                    </p>
                    <p className="text-sm text-white">{slide.text || "—"}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
            
            {/* Subtitle Style Selector */}
            <Card className="bg-white/10 border-white/20 text-white">
              <CardHeader>
                <CardTitle className="text-lg">Estilo de Legendas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "tiktok", name: "TikTok", desc: "Destaque pop" },
                    { id: "youtube", name: "YouTube", desc: "Fundo sólido" },
                    { id: "karaoke", name: "Karaokê", desc: "Preenchimento" },
                    { id: "bounce", name: "Bounce", desc: "Pula" },
                    { id: "glow", name: "Neon", desc: "Brilho" },
                    { id: "minimal", name: "Minimal", desc: "Só palavra" },
                  ].map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setSubtitleStyle(style.id as any)}
                      className={`p-2 rounded-lg text-left transition-all ${
                        subtitleStyle === style.id
                          ? "bg-pink-500 text-white"
                          : "bg-white/5 hover:bg-white/10 text-purple-200"
                      }`}
                    >
                      <p className="font-medium text-sm">{style.name}</p>
                      <p className="text-xs opacity-70">{style.desc}</p>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Status */}
            <Card className="bg-white/10 border-white/20 text-white">
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-purple-200">Vídeos</span>
                    <span className={`text-sm ${hasAllVideos ? "text-green-400" : "text-yellow-400"}`}>
                      {slides?.length || 0}/5
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-purple-200">Narração</span>
                    <span className={`text-sm ${hasAudio ? "text-green-400" : "text-yellow-400"}`}>
                      {hasAudio ? "Pronto" : "Pendente"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-purple-200">Legendas</span>
                    <span className={`text-sm ${subtitles.length > 0 ? "text-green-400" : "text-yellow-400"}`}>
                      {subtitles.length > 0 ? `${subtitles.length} palavras` : "Pendente"}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      
      {/* Voice Selection Dialog */}
      <Dialog open={showVoiceDialog} onOpenChange={setShowVoiceDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mic className="h-5 w-5 text-pink-400" />
              Selecionar Voz
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              Escolha uma voz para a narração do Reel
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <Select value={selectedVoice} onValueChange={setSelectedVoice}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue placeholder="Selecione uma voz" />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                {allVoices.map((voice) => (
                  <SelectItem 
                    key={voice.id} 
                    value={voice.id}
                    className="text-white hover:bg-white/10"
                  >
                    <div className="flex items-center gap-2">
                      <span>{voice.name}</span>
                      <span className="text-xs text-purple-300">
                        ({voice.type === "user" ? "Sua voz" : voice.gender})
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {selectedVoice && (
              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <p className="text-sm text-purple-200">
                  {allVoices.find(v => v.id === selectedVoice)?.description}
                </p>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowVoiceDialog(false)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleGenerateTTS}
              disabled={!selectedVoice || isGeneratingTTS}
              className="bg-pink-500 hover:bg-pink-400 text-white"
            >
              {isGeneratingTTS ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Gerando...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4 mr-2" />
                  Gerar Áudio
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* AI Video Generation Dialog */}
      <Dialog open={showAIVideoDialog} onOpenChange={setShowAIVideoDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-pink-400" />
              Gerar Vídeos com IA
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              Gere vídeos automaticamente para todos os slides usando IA
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Provider Status */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-white">Provedores Disponíveis</h4>
              <div className="space-y-1">
                {providersStatus?.filter(p => p.configured).map(provider => (
                  <div key={provider.id} className="flex items-center justify-between p-2 rounded bg-white/5">
                    <span className="text-sm text-purple-200">{provider.name}</span>
                    <span className={`text-xs ${provider.available ? "text-green-400" : "text-red-400"}`}>
                      {provider.available ? "Disponível" : "Limite atingido"}
                    </span>
                  </div>
                ))}
                {(!providersStatus || providersStatus.filter(p => p.configured).length === 0) && (
                  <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                    <p className="text-sm text-yellow-200">
                      Nenhum provedor configurado. Configure uma API key nas configurações.
                    </p>
                  </div>
                )}
              </div>
            </div>
            
            {/* Slides to Generate */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-white">Slides a Gerar</h4>
              <div className="space-y-1">
                {slidesData.filter(s => !s.videoUrl).map(slide => (
                  <div key={slide.type} className="flex items-center justify-between p-2 rounded bg-white/5">
                    <span className="text-sm text-purple-200">{slide.label}</span>
                    <span className="text-xs text-white/50 max-w-[200px] truncate">{slide.text}</span>
                  </div>
                ))}
                {slidesData.filter(s => !s.videoUrl).length === 0 && (
                  <p className="text-sm text-green-400">Todos os slides já têm vídeo!</p>
                )}
              </div>
            </div>
            
            {/* Info */}
            <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30">
              <p className="text-sm text-blue-200">
                <strong>Nota:</strong> A geração de vídeo pode levar alguns minutos por slide. 
                O sistema usará automaticamente APIs gratuitas quando disponíveis.
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowAIVideoDialog(false)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Cancelar
            </Button>
            <Button
              onClick={() => {
                setIsGeneratingAllVideos(true);
                generateAllVideos.mutate({ scriptId: id });
              }}
              disabled={isGeneratingAllVideos || slidesData.filter(s => !s.videoUrl).length === 0}
              className="bg-pink-500 hover:bg-pink-400 text-white"
            >
              {isGeneratingAllVideos ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Gerando...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Gerar {slidesData.filter(s => !s.videoUrl).length} Vídeos
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Preview Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white max-w-md max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Play className="h-5 w-5 text-pink-400" />
              Preview do Reel
            </DialogTitle>
          </DialogHeader>
          
          <div className="h-[60vh]">
            <ReelPreview
              slides={slidesData.map(s => ({
                type: s.type,
                videoUrl: s.videoUrl,
                duration: s.duration,
                text: s.text,
              }))}
              audioUrl={script?.audioUrl || null}
              subtitles={subtitles}
              subtitleStyle="tiktok"
            />
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowPreviewDialog(false)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Fechar
            </Button>
            <Button
              disabled={!canPreview}
              className="bg-pink-500 hover:bg-pink-400 text-white"
              onClick={() => {
                toast.info("Exportação de vídeo em desenvolvimento. Por enquanto, use os vídeos individuais.");
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Exportar Reel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
