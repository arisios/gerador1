import { useState, useRef } from "react";
import html2canvas from "html2canvas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Loader2, Layers, Download, ChevronLeft, ChevronRight, 
  Image as ImageIcon, Upload, Sparkles, Wand2, Check, 
  CheckCircle, UserCircle, Trash2, FolderOpen, X,
  Palette, Edit3, Eye, Copy, RefreshCw, Save, Star, Grid,
  FileDown, FileUp, Share2
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface AssemblyStepProps {
  projectId: number;
  generationMode?: "fast" | "assertive";
  onComplete: () => void;
}

// Tipos de slide fixos (fallback para carrosséis antigos)
const SLIDE_TYPES = ["hook", "slide1", "slide2", "msgSub", "cta"] as const;

// Tipos de slide para template before_after (3 slides) - usa slide1 e slide2 internamente
const BEFORE_AFTER_SLIDE_TYPES = ["hook", "slide1", "slide2"] as const;

// Labels padrão para todos os tipos de slide
const SLIDE_LABELS: Record<string, string> = {
  hook: "GANCHO",
  slide1: "SLIDE 1",
  slide2: "SLIDE 2",
  slide3: "SLIDE 3",
  slide4: "SLIDE 4",
  slide5: "SLIDE 5",
  msgSub: "MSG SUB",
  cta: "CTA",
};

// Labels específicos por template
const TEMPLATE_SLIDE_LABELS: Record<string, Record<string, string>> = {
  before_after: {
    hook: "GANCHO (ANTES)",
    slide1: "TRANSFORMAÇÃO",
    slide2: "RESULTADO (DEPOIS)",
  },
  standard: {
    hook: "GANCHO",
    slide1: "SLIDE 1",
    slide2: "SLIDE 2",
    msgSub: "MSG SUB",
    cta: "CTA",
  },
};

// Função para obter o label do slide baseado no template
const getSlideLabel = (slideType: string, templateType?: string): string => {
  if (templateType && TEMPLATE_SLIDE_LABELS[templateType]) {
    return TEMPLATE_SLIDE_LABELS[templateType][slideType] || SLIDE_LABELS[slideType] || slideType;
  }
  return SLIDE_LABELS[slideType] || slideType;
};

// Função para obter os tipos de slide de um carrossel baseado no conteúdo e modo
const getCarouselSlideTypes = (carousel: any, mode: "fast" | "assertive" = "fast"): string[] => {
  // Verificar se é template before_after
  const templateType = carousel?.templateType;
  if (templateType === "before_after") {
    return BEFORE_AFTER_SLIDE_TYPES as unknown as string[];
  }
  
  // No modo rápido com template standard, retorna os 5 slides fixos
  if (mode === "fast" || templateType === "standard") {
    return SLIDE_TYPES as unknown as string[];
  }
  
  if (!carousel) return SLIDE_TYPES as unknown as string[];
  
  // No modo assertivo, detectar quais slides têm conteúdo (texto ou imagem)
  const slidesWithContent: string[] = [];
  
  if (carousel.hookText || carousel.hookImageUrl) slidesWithContent.push("hook");
  if (carousel.slide1Text || carousel.slide1ImageUrl) slidesWithContent.push("slide1");
  if (carousel.slide2Text || carousel.slide2ImageUrl) slidesWithContent.push("slide2");
  if (carousel.slide3Text || carousel.slide3ImageUrl) slidesWithContent.push("slide3");
  if (carousel.slide4Text || carousel.slide4ImageUrl) slidesWithContent.push("slide4");
  if (carousel.slide5Text || carousel.slide5ImageUrl) slidesWithContent.push("slide5");
  if (carousel.msgSubText || carousel.msgSubImageUrl) slidesWithContent.push("msgSub");
  if (carousel.ctaText || carousel.ctaImageUrl) slidesWithContent.push("cta");
  
  // Se encontrou slides com conteúdo, retorna eles
  if (slidesWithContent.length > 0) {
    return slidesWithContent;
  }
  
  // Fallback: retorna os 5 tipos padrão
  return SLIDE_TYPES as unknown as string[];
};

interface TextStyle {
  color: string;
  fontSize: number;
  fontWeight: string;
  fontFamily: string;
  textAlign: "left" | "center" | "right";
  backgroundColor: string;
  position: "top" | "top-center" | "center" | "center-bottom" | "bottom";
  padding: number;
  textShadow: string;
  letterSpacing: number;
  lineHeight: number;
  // Novas opções de largura e margem
  textWidth: number; // Porcentagem da largura (50-100%)
  horizontalMargin: number; // Margem horizontal em pixels
  textStroke: string; // Contorno do texto
  textStrokeWidth: number; // Largura do contorno
}

const FONT_OPTIONS = [
  // Sans-serif modernas
  { value: "'Noto Sans', sans-serif", label: "Noto Sans" },
  { value: "'Roboto', sans-serif", label: "Roboto" },
  { value: "'Montserrat', sans-serif", label: "Montserrat" },
  { value: "'Poppins', sans-serif", label: "Poppins" },
  { value: "'Lato', sans-serif", label: "Lato" },
  { value: "'Open Sans', sans-serif", label: "Open Sans" },
  { value: "'Inter', sans-serif", label: "Inter" },
  // Display/Impacto
  { value: "'Oswald', sans-serif", label: "Oswald" },
  { value: "'Bebas Neue', cursive", label: "Bebas Neue" },
  { value: "'Impact', sans-serif", label: "Impact" },
  { value: "'Anton', sans-serif", label: "Anton" },
  { value: "'Archivo Black', sans-serif", label: "Archivo Black" },
  // Serif/Elegantes
  { value: "'Playfair Display', serif", label: "Playfair" },
  { value: "'Merriweather', serif", label: "Merriweather" },
  { value: "'Lora', serif", label: "Lora" },
  // Manuscritas/Script
  { value: "'Dancing Script', cursive", label: "Dancing Script" },
  { value: "'Pacifico', cursive", label: "Pacifico" },
  { value: "'Caveat', cursive", label: "Caveat" },
  { value: "'Satisfy', cursive", label: "Satisfy" },
  { value: "'Great Vibes', cursive", label: "Great Vibes" },
];

const SHADOW_OPTIONS = [
  { value: "none", label: "Sem" },
  { value: "2px 2px 4px rgba(0,0,0,0.8)", label: "Leve" },
  { value: "3px 3px 6px rgba(0,0,0,0.9)", label: "Médio" },
  { value: "4px 4px 8px rgba(0,0,0,1)", label: "Forte" },
  { value: "0 0 10px rgba(255,255,255,0.8)", label: "Brilho" },
];

const DEFAULT_TEXT_STYLE: TextStyle = {
  color: "#FFFFFF",
  fontSize: 48,
  fontWeight: "bold",
  fontFamily: "'Noto Sans', sans-serif",
  textAlign: "center",
  backgroundColor: "rgba(0,0,0,0.6)",
  position: "center",
  padding: 20,
  textShadow: "2px 2px 4px rgba(0,0,0,0.8)",
  letterSpacing: 0,
  lineHeight: 1.2,
  // Novos valores padrão
  textWidth: 100, // 100% da largura
  horizontalMargin: 0, // Sem margem extra
  textStroke: "#000000", // Contorno preto
  textStrokeWidth: 0, // Sem contorno por padrão
};

export function AssemblyStep({ projectId, generationMode = "fast", onComplete }: AssemblyStepProps) {
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [showDownloadDialog, setShowDownloadDialog] = useState(false);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<"pending" | "finalized">("pending");
  const [currentCarouselIndex, setCurrentCarouselIndex] = useState(0);
  const [selectedReferenceId, setSelectedReferenceId] = useState<number | null>(null);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [generatingDefault, setGeneratingDefault] = useState(false);
  const [imageCount, setImageCount] = useState(3);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [autoGenerating, setAutoGenerating] = useState(false);
  const [autoProgress, setAutoProgress] = useState(0);
  
  // Text editing state
  const [editingCarousel, setEditingCarousel] = useState<any>(null);
  const [editedTexts, setEditedTexts] = useState<Record<string, string>>({});
  const [textStyle, setTextStyle] = useState<TextStyle>(DEFAULT_TEXT_STYLE);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  
  // Estilos por slide (chave: tipo do slide, valor: estilo)
  const [slideStyles, setSlideStyles] = useState<Record<string, TextStyle>>({});
  const [useIndividualStyles, setUseIndividualStyles] = useState(false);
  
  // Presets state
  const [showPresetDialog, setShowPresetDialog] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [presetDescription, setPresetDescription] = useState("");
  const [savingPreset, setSavingPreset] = useState(false);
  const [showPresetList, setShowPresetList] = useState(false);
  
  // Preview lado a lado
  const [showSideBySidePreview, setShowSideBySidePreview] = useState(false);
  
  // Preview state
  const [previewCarousel, setPreviewCarousel] = useState<any>(null);
  const [previewSlideIndex, setPreviewSlideIndex] = useState(0);
  
  // Directory handle for saving files
  const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);
  
  // Regeneration state
  const [regeneratingTitle, setRegeneratingTitle] = useState(false);
  const [regeneratingDescription, setRegeneratingDescription] = useState(false);
  
  // Prompt dialog state
  const [showPromptDialog, setShowPromptDialog] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");
  const [promptUseGemini, setPromptUseGemini] = useState(false);
  
  // Image selection for slide
  const [showSlideImagePicker, setShowSlideImagePicker] = useState(false);
  const [pickingImageForSlide, setPickingImageForSlide] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const captureRef = useRef<HTMLDivElement>(null);
  const [showCaptureDialog, setShowCaptureDialog] = useState(false);
  const [captureSlideData, setCaptureSlideData] = useState<{ imageUrl: string; text: string; type: string; carouselId: number; textStyle: TextStyle } | null>(null);

  // Queries
  const { data: project } = trpc.project.get.useQuery({ id: projectId });
  // Filtrar carrosséis pelo batchId atual do projeto
  const currentBatchId = project?.currentBatchId || 'default';
  const { data: pendingCarousels, refetch: refetchPending } = trpc.assembly.listPending.useQuery({ 
    projectId, 
    batchId: currentBatchId 
  }, { enabled: !!project });
  const { data: finalizedCarousels, refetch: refetchFinalized } = trpc.assembly.listFinalized.useQuery({ 
    projectId, 
    batchId: currentBatchId 
  }, { enabled: !!project });
  // Filtrar imagens pelo batchId atual do projeto (se existir)
  const { data: images, refetch: refetchImages } = trpc.image.list.useQuery({ 
    projectId,
    batchId: currentBatchId
  }, { enabled: !!project });
  const { data: pains } = trpc.pain.list.useQuery({ projectId });
  const { data: referenceImages } = trpc.referenceImage.list.useQuery();
  const { data: geminiConfig } = trpc.gemini.isConfigured.useQuery();
  const { data: stylePresets, refetch: refetchPresets } = trpc.stylePreset.list.useQuery();
  const { data: defaultPreset } = trpc.stylePreset.getDefault.useQuery();

  // Mutations
  const autoAssign = trpc.assembly.autoAssign.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.assigned} carrosséis montados!`);
      refetchPending();
      refetchFinalized();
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
    onSuccess: () => refetchFinalized(),
  });

  // Mutations para gerenciamento de carrosséis pendentes
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);

  const approveAllMutation = trpc.assembly.approveAll.useMutation({
    onSuccess: (data: { approved: number }) => {
      toast.success(`${data.approved} carrosséis aprovados!`);
      refetchPending();
      refetchFinalized();
    },
    onError: (error) => {
      toast.error("Erro ao aprovar: " + error.message);
    },
  });

  const deleteCarouselMutation = trpc.assembly.deleteCarousel.useMutation({
    onSuccess: () => {
      toast.success("Carrossel excluído!");
      setCurrentCarouselIndex(prev => Math.max(0, prev - 1));
      refetchPending();
      refetchFinalized();
    },
    onError: (error) => {
      toast.error("Erro ao excluir: " + error.message);
    },
  });

  const deleteAllPendingMutation = trpc.assembly.deleteAllPending.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.deleted} carrosséis excluídos!`);
      setCurrentCarouselIndex(0);
      setShowDeleteAllConfirm(false);
      refetchPending();
      refetchFinalized();
    },
    onError: (error) => {
      toast.error("Erro ao excluir: " + error.message);
    },
  });

  const regenerateTitleMutation = trpc.carousel.regenerateTitle.useMutation({
    onSuccess: (data) => {
      setEditedTexts(prev => ({ ...prev, title: data.title }));
      toast.success("Novo título gerado!");
      setRegeneratingTitle(false);
      refetchPending();
      refetchFinalized();
    },
    onError: (error) => {
      toast.error("Erro ao gerar título: " + error.message);
      setRegeneratingTitle(false);
    },
  });

  const regenerateDescriptionMutation = trpc.carousel.regenerateDescription.useMutation({
    onSuccess: (data) => {
      setEditedTexts(prev => ({ ...prev, description: data.description }));
      toast.success("Nova descrição gerada!");
      setRegeneratingDescription(false);
      refetchPending();
      refetchFinalized();
    },
    onError: (error) => {
      toast.error("Erro ao gerar descrição: " + error.message);
      setRegeneratingDescription(false);
    },
  });

  const [savingTexts, setSavingTexts] = useState(false);
  const updateCarouselMutation = trpc.carousel.update.useMutation({
    onSuccess: () => {
      toast.success("Textos salvos com sucesso!");
      setSavingTexts(false);
      refetchPending();
      refetchFinalized();
    },
    onError: (error) => {
      toast.error("Erro ao salvar: " + error.message);
      setSavingTexts(false);
    },
  });

  // Mutation separada para troca de imagem
  const changeImageMutation = trpc.carousel.update.useMutation({
    onSuccess: () => {
      toast.success("Imagem trocada com sucesso!");
      refetchPending();
      refetchFinalized();
      // Atualizar o carrossel em edição
      if (editingCarousel) {
        refetchFinalized().then((result) => {
          const updated = result.data?.find((c: any) => c.id === editingCarousel.id);
          if (updated) setEditingCarousel(updated);
        });
      }
    },
    onError: (error) => {
      toast.error("Erro ao trocar imagem: " + error.message);
    },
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

  // Default AI generation
  const generateDefaultAI = trpc.aiImage.generateBatch.useMutation({
    onSuccess: () => {
      refetchImages();
      toast.success("Imagens geradas!");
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

  // Preset mutations
  const createPresetMutation = trpc.stylePreset.create.useMutation({
    onSuccess: () => {
      toast.success("Preset salvo com sucesso!");
      refetchPresets();
      setShowPresetDialog(false);
      setPresetName("");
      setPresetDescription("");
      setSavingPreset(false);
    },
    onError: (error) => {
      toast.error("Erro ao salvar preset: " + error.message);
      setSavingPreset(false);
    },
  });

  const deletePresetMutation = trpc.stylePreset.delete.useMutation({
    onSuccess: () => {
      toast.success("Preset excluído!");
      refetchPresets();
    },
    onError: (error) => {
      toast.error("Erro ao excluir preset: " + error.message);
    },
  });

  const incrementPresetUsageMutation = trpc.stylePreset.incrementUsage.useMutation();

  const getImagesForType = (type: string) => images?.filter(img => img.type === type) || [];
  const pendingCount = pendingCarousels?.length || 0;
  const finalizedCount = finalizedCarousels?.length || 0;
  const currentCarousel = pendingCarousels?.[currentCarouselIndex];

  // Handle file upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !selectedType) return;

    for (const file of Array.from(files)) {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(",")[1];
        await uploadImage.mutateAsync({
          projectId,
          type: selectedType as any,
          filename: file.name,
          base64Data: base64,
          mimeType: file.type,
        });
      };
      reader.readAsDataURL(file);
    }
    
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Open prompt dialog for AI generation
  const handleOpenPromptDialog = (useGemini: boolean) => {
    setPromptUseGemini(useGemini);
    setCustomPrompt("");
    setShowPromptDialog(true);
  };

  // Get prompt suggestion based on slide type
  const getPromptSuggestion = (type: string): string => {
    const suggestions: Record<string, string> = {
      hook: "GANCHO: Imagem de impacto emocional - pessoa com expressão de frustração, choque ou desespero relacionada ao problema",
      slide1: "PROBLEMA: Imagem mostrando o erro ou situação negativa - pessoa cometendo um erro comum",
      slide2: "SOLUÇÃO: Imagem de transformação positiva - pessoa feliz, resultado positivo",
      msgSub: "APP: Mockup de celular mostrando interface de app ou dashboard",
      cta: "ENGAJAMENTO: Pessoa curiosa ou interessada, pronta para agir",
    };
    return suggestions[type] || "Imagem relacionada ao nicho do projeto";
  };

  // Generate with custom prompt
  const handleGenerateWithPrompt = async () => {
    if (!selectedType) return;
    setShowPromptDialog(false);
    
    if (promptUseGemini) {
      setGeneratingAI(true);
      setGenerationProgress(0);
      
      const progressInterval = setInterval(() => {
        setGenerationProgress(prev => Math.min(prev + 5, 90));
      }, 1000);

      try {
        await geminiGenerateBatch.mutateAsync({
          projectId,
          type: selectedType as any,
          count: imageCount,
          referenceImageIds: selectedReferenceId ? [selectedReferenceId] : [],
          customPrompt: customPrompt || undefined,
        });
        setGenerationProgress(100);
      } finally {
        clearInterval(progressInterval);
      }
    } else {
      setGeneratingDefault(true);
      try {
        await generateDefaultAI.mutateAsync({
          projectId,
          type: selectedType as any,
          count: imageCount,
          referenceImageId: selectedReferenceId || undefined,
          customPrompt: customPrompt || undefined,
        });
      } catch (error) {
        console.error("Error generating:", error);
      }
    }
  };

  // Generate with default AI (legacy - now opens dialog)
  const handleGenerateDefaultAI = () => {
    handleOpenPromptDialog(false);
  };

  // Generate with Gemini (now opens dialog)
  const handleGenerateWithGemini = () => {
    handleOpenPromptDialog(true);
  };

  // Auto generate - simplified to just assign existing images
  const handleAutoGenerate = async () => {
    setAutoGenerating(true);
    setAutoProgress(10);
    
    try {
      toast.info("Atribuindo imagens aos carrosséis...");
      setAutoProgress(50);
      
      const result = await autoAssign.mutateAsync({ projectId, batchId: project?.currentBatchId || undefined });
      setAutoProgress(100);
      
      if (result.assigned === 0) {
        toast.info("Nenhum carrossel foi montado. Verifique se há imagens disponíveis para cada tipo de slide.");
      }
    } catch (error: any) {
      console.error("Erro na montagem automática:", error);
      toast.error("Erro: " + error.message);
    } finally {
      setAutoGenerating(false);
      setAutoProgress(0);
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
      title: carousel.title || "",
      description: carousel.description || "",
      hook: carousel.hookText || "",
      slide1: carousel.slide1Text || "",
      slide2: carousel.slide2Text || "",
      msgSub: carousel.msgSubText || "",
      cta: carousel.ctaText || "",
    });
    setCurrentSlideIndex(0);
    setShowDownloadDialog(true);
  };

  // Open preview dialog
  const handleOpenPreview = (carousel: any) => {
    setPreviewCarousel(carousel);
    setPreviewSlideIndex(0);
    setShowPreviewDialog(true);
  };

  // Regenerate title via AI
  const handleRegenerateTitle = () => {
    if (!editingCarousel) return;
    setRegeneratingTitle(true);
    regenerateTitleMutation.mutate({
      id: editingCarousel.id,
      hookText: editedTexts.hook || editingCarousel.hookText || "",
    });
  };

  // Regenerate description via AI
  const handleRegenerateDescription = () => {
    if (!editingCarousel) return;
    setRegeneratingDescription(true);
    regenerateDescriptionMutation.mutate({
      id: editingCarousel.id,
      hookText: editedTexts.hook || editingCarousel.hookText || "",
    });
  };

  // Get image URL for a slide type
  const getSlideImageUrl = (carousel: any, type: string): string | null => {
    if (!carousel) return null;
    switch (type) {
      case "hook": return carousel.hookImageUrl || null;
      case "slide1": return carousel.slide1ImageUrl || null;
      case "slide2": return carousel.slide2ImageUrl || null;
      case "msgSub": return carousel.msgSubImageUrl || null;
      case "cta": return carousel.ctaImageUrl || null;
      // Casos para template before_after
      case "transformation": return carousel.slide1ImageUrl || null; // Transformação usa slide1ImageUrl
      case "result": return carousel.slide2ImageUrl || null; // Resultado usa slide2ImageUrl
      default: return null;
    }
  };

  // Get text for a slide type
  const getSlideText = (carousel: any, type: string): string => {
    if (!carousel) return "";
    switch (type) {
      case "hook": return carousel.hookText || "";
      case "slide1": return carousel.slide1Text || "";
      case "slide2": return carousel.slide2Text || "";
      case "msgSub": return carousel.msgSubText || "";
      case "cta": return carousel.ctaText || "";
      // Casos para template before_after
      case "transformation": return carousel.slide1Text || ""; // Transformação está armazenada em slide1Text
      case "result": return carousel.slide2Text || ""; // Resultado está armazenado em slide2Text
      default: return "";
    }
  };

  // Count how many slides have images
  const countSlidesWithImages = (carousel: any): number => {
    if (!carousel) return 0;
    const templateType = carousel.templateType;
    let count = 0;
    
    if (templateType === "before_after") {
      // Template before_after usa 3 slides
      if (carousel.hookImageUrl) count++;
      if (carousel.slide1ImageUrl) count++; // Transformação
      if (carousel.slide2ImageUrl) count++; // Resultado
    } else {
      // Template standard ou outros usa 5 slides
      if (carousel.hookImageUrl) count++;
      if (carousel.slide1ImageUrl) count++;
      if (carousel.slide2ImageUrl) count++;
      if (carousel.msgSubImageUrl) count++;
      if (carousel.ctaImageUrl) count++;
    }
    return count;
  };

  // Proxy mutation for fetching images via server (avoids CORS)
  const proxyMutation = trpc.proxy.imageToBase64.useMutation();

  // Render text on canvas - uses server proxy to avoid CORS issues
  const renderSlideToCanvas = async (
    imageUrl: string, 
    text: string, 
    style: TextStyle
  ): Promise<Blob | null> => {
    console.log("[Download] Starting render for:", imageUrl?.substring(0, 60));
    
    try {
      // Use server proxy to fetch image as base64 (avoids CORS)
      toast.info("Baixando imagem via servidor...");
      const result = await proxyMutation.mutateAsync({ url: imageUrl });
      
      if (!result.success || !result.data) {
        console.error("[Download] Proxy failed:", result.error);
        toast.error("Erro ao baixar imagem: " + (result.error || "Falha desconhecida"));
        return null;
      }
      
      console.log("[Download] Image fetched via proxy:", result.size, "bytes");
      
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
        
        img.onload = () => {
          console.log("[Download] Image loaded:", img.width, "x", img.height);
          ctx.drawImage(img, 0, 0, 1080, 1920);
          
          // Draw text background
          let yPosition = 1920 / 2;
          if (style.position === "top") yPosition = 200;
          if (style.position === "top-center") yPosition = 1920 * 0.35;
          if (style.position === "center-bottom") yPosition = 1920 * 0.65;
          if (style.position === "bottom") yPosition = 1720;
          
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
          
          const words = text.split(" ");
          let line = "";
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

          const totalHeight = lines.length * lineHeight;
          let y = yPosition - totalHeight / 2 + lineHeight / 2;

          for (const l of lines) {
            ctx.fillText(l, xPosition, y);
            y += lineHeight;
          }

          canvas.toBlob((blob) => {
            console.log("[Download] Blob created:", blob?.size);
            resolve(blob);
          }, "image/png");
        };

        img.onerror = (e) => {
          console.error("[Download] Image load error:", e);
          toast.error("Erro ao carregar imagem no canvas");
          resolve(null);
        };
        
        // Use base64 data URL directly
        img.src = result.data;
      });
    } catch (error: any) {
      console.error("[Download] Error:", error);
      toast.error("Erro ao processar imagem: " + error.message);
      return null;
    }
  };

  // Mutation for server-side rendering
  const renderSlideMutation = trpc.download.renderSlide.useMutation();
  const renderZipMutation = trpc.download.renderCarouselZip.useMutation();

  // Download single slide - uses screenshot capture
  const handleDownloadSingle = async (slideIndex: number) => {
    if (!editingCarousel) return;
    
    const type = SLIDE_TYPES[slideIndex];
    const imageUrl = getSlideImageUrl(editingCarousel, type);
    const text = editedTexts[type] || "";

    if (!imageUrl) {
      toast.error(`Nenhuma imagem para ${getSlideLabel(type, editingCarousel?.templateType)}. Adicione uma imagem primeiro!`);
      return;
    }

    // Open capture dialog with the slide data
    setCaptureSlideData({
      imageUrl,
      text,
      type,
      carouselId: editingCarousel.id,
      textStyle, // Inclui o estilo atual do editor
    });
    setShowCaptureDialog(true);
  };

  // Capture screenshot and download
  const handleCaptureAndDownload = async () => {
    if (!captureRef.current || !captureSlideData) return;
    
    const projectName = project?.name?.replace(/[^a-zA-Z0-9]/g, "_") || "carrossel";
    const fileName = `${projectName}_${captureSlideData.carouselId}_${captureSlideData.type}.png`;

    toast.info("Capturando imagem...");

    try {
      // Wait for image to load
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Capture the element
      const canvas = await html2canvas(captureRef.current, {
        useCORS: true,
        allowTaint: true,
        scale: 2, // Higher quality
        backgroundColor: null,
        logging: false,
      });
      
      // Convert to blob
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((b) => resolve(b!), "image/png", 1.0);
      });
      
      // Try Web Share API first (best for mobile)
      if (navigator.share && navigator.canShare) {
        const shareFile = new File([blob], fileName, { type: "image/png" });
        const shareData = { files: [shareFile] };
        
        if (navigator.canShare(shareData)) {
          try {
            await navigator.share(shareData);
            toast.success("Imagem salva!");
            return;
          } catch (err: any) {
            if (err.name === "AbortError") return;
          }
        }
      }

      // Fallback: direct download
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Imagem baixada!");
      
      // Close capture dialog
      setShowCaptureDialog(false);
      setCaptureSlideData(null);
    } catch (error: any) {
      console.error("Erro ao capturar:", error);
      toast.error("Erro ao capturar imagem: " + error.message);
    }
  };

  // Download all slides - uses File System Access API to save to project folder
  const handleDownloadAll = async () => {
    if (!editingCarousel) return;
    
    setDownloadingId(editingCarousel.id);
    setDownloadProgress(0);

    const projectName = project?.name?.replace(/[^a-zA-Z0-9\s]/g, "").replace(/\s+/g, "_") || "carrossel";
    
    // Get slides with images
    const slidesToDownload = SLIDE_TYPES.map((type, index) => ({
      type,
      label: SLIDE_LABELS[type],
      imageUrl: getSlideImageUrl(editingCarousel, type),
      text: editedTexts[type] || "",
      index,
      // Usar estilo individual se configurado, senão usar estilo global
      style: useIndividualStyles && slideStyles[type] ? slideStyles[type] : textStyle,
    })).filter(s => s.imageUrl);

    if (slidesToDownload.length === 0) {
      toast.error("Nenhum slide tem imagem! Adicione imagens primeiro.");
      setDownloadingId(null);
      return;
    }

    toast.info(`Preparando ${slidesToDownload.length} imagens...`);

    try {
      const blobs: { blob: Blob; fileName: string }[] = [];
      
      for (let i = 0; i < slidesToDownload.length; i++) {
        const slide = slidesToDownload[i];
        setDownloadProgress(Math.round((i / slidesToDownload.length) * 70));
        
        // Fetch image via proxy to avoid CORS - with retry
        let proxyResult: { success: boolean; data?: string; error?: string } | null = null;
        let retries = 3;
        
        while (retries > 0 && (!proxyResult || !proxyResult.success)) {
          try {
            proxyResult = await proxyMutation.mutateAsync({ url: slide.imageUrl! });
            if (proxyResult.success && proxyResult.data) break;
          } catch (err: any) {
            console.error(`Retry ${4 - retries} failed for ${slide.label}:`, err.message);
          }
          retries--;
          if (retries > 0) await new Promise(r => setTimeout(r, 1000));
        }
        
        if (!proxyResult?.success || !proxyResult?.data) {
          console.error(`Failed to fetch image for ${slide.label} after retries`);
          toast.error(`Falha ao carregar ${slide.label}. Tentando próximo...`);
          continue;
        }

        // Create canvas and render
        const canvas = document.createElement("canvas");
        canvas.width = 1080;
        canvas.height = 1920;
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;

        // Load image
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("Image load failed"));
          img.src = proxyResult.data!;
        });

        // Draw image with cover (maintain aspect ratio, crop to fit)
        const imgAspect = img.width / img.height;
        const canvasAspect = 1080 / 1920;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        
        if (imgAspect > canvasAspect) {
          sw = img.height * canvasAspect;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / canvasAspect;
          sy = (img.height - sh) / 2;
        }
        
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 1080, 1920);

        // Usar estilo do slide (individual ou global)
        const slideStyle = slide.style;
        
        // Draw text background
        let yPosition = 1920 / 2;
        if (slideStyle.position === "top") yPosition = 300;
        if (slideStyle.position === "top-center") yPosition = 1920 * 0.35;
        if (slideStyle.position === "center-bottom") yPosition = 1920 * 0.65;
        if (slideStyle.position === "bottom") yPosition = 1620;

        // Calcular largura do texto baseada nas configurações
        const horizontalMargin = slideStyle.horizontalMargin * 1.5; // Escalar para resolução 1080
        const textWidthPercent = slideStyle.textWidth / 100;
        const availableWidth = 1080 - (horizontalMargin * 2);
        const maxWidth = availableWidth * textWidthPercent;
        const bgWidth = maxWidth + 60; // Padding do fundo
        const bgX = (1080 - bgWidth) / 2;

        const tempFont = `${slideStyle.fontWeight} ${slideStyle.fontSize * 1.5}px "Noto Sans", Arial, sans-serif`;
        ctx.font = tempFont;
        const words = (slide.text || "").split(" ");
        let tempLine = "";
        const lineHeight = slideStyle.fontSize * slideStyle.lineHeight * 1.5;
        let lineCount = 0;
        
        for (const word of words) {
          const testLine = tempLine + word + " ";
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth && tempLine !== "") {
            lineCount++;
            tempLine = word + " ";
          } else {
            tempLine = testLine;
          }
        }
        if (tempLine.trim()) lineCount++;
        
        const bgHeight = Math.max(200, lineCount * lineHeight + 60);
        const bgColor = slideStyle.backgroundColor === "transparent" ? "rgba(0,0,0,0.6)" : slideStyle.backgroundColor;
        ctx.fillStyle = bgColor;
        
        // Desenhar fundo com largura configurada (centralizado)
        ctx.fillRect(bgX, yPosition - bgHeight / 2, bgWidth, bgHeight);

        // Draw text
        if (slide.text) {
          ctx.font = `${slideStyle.fontWeight} ${slideStyle.fontSize * 1.5}px "Noto Sans", Arial, sans-serif`;
          ctx.textAlign = slideStyle.textAlign;
          ctx.textBaseline = "middle";

          // Calcular posição X baseada no alinhamento e largura
          const textAreaLeft = bgX + 30;
          const textAreaRight = bgX + bgWidth - 30;
          const textAreaCenter = 540;
          
          const xPosition = slideStyle.textAlign === "left" ? textAreaLeft :
                           slideStyle.textAlign === "right" ? textAreaRight : textAreaCenter;

          const words = slide.text.split(" ");
          let line = "";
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

          const totalHeight = lines.length * lineHeight;
          let y = yPosition - totalHeight / 2 + lineHeight / 2;

          for (const l of lines) {
            // Desenhar contorno se configurado
            if (slideStyle.textStrokeWidth > 0) {
              ctx.strokeStyle = slideStyle.textStroke;
              ctx.lineWidth = slideStyle.textStrokeWidth * 1.5;
              ctx.strokeText(l, xPosition, y);
            }
            
            // Desenhar texto
            ctx.fillStyle = slideStyle.color;
            ctx.fillText(l, xPosition, y);
            y += lineHeight;
          }
        }

        // Convert to blob
        const blob = await new Promise<Blob>((resolve) => {
          canvas.toBlob((b) => resolve(b!), "image/png", 1.0);
        });

        const fileName = `${editingCarousel.id}_${slide.index + 1}_${slide.label}.png`;
        blobs.push({ blob, fileName });
      }

      setDownloadProgress(75);

      if (blobs.length === 0) {
        toast.error("Nenhuma imagem foi gerada!");
        setDownloadingId(null);
        return;
      }

      // Try File System Access API first (allows saving to folder)
      if ('showDirectoryPicker' in window) {
        try {
          let dirHandle = directoryHandle;
          
          // If no directory selected yet, ask user to select/create project folder
          if (!dirHandle) {
            toast.info(`Selecione ou crie a pasta "${projectName}" para salvar as imagens`);
            dirHandle = await (window as any).showDirectoryPicker({
              mode: 'readwrite',
              startIn: 'pictures',
              suggestedName: projectName,
            });
            setDirectoryHandle(dirHandle);
          }
          
          setDownloadProgress(80);
          
          if (!dirHandle) {
            throw new Error("No directory selected");
          }
          
          // Save each file to the directory
          for (let i = 0; i < blobs.length; i++) {
            const { blob, fileName } = blobs[i];
            const fileHandle = await dirHandle.getFileHandle(fileName, { create: true });
            const writable = await fileHandle.createWritable();
            await writable.write(blob);
            await writable.close();
            setDownloadProgress(80 + Math.round((i / blobs.length) * 15));
          }
          
          setDownloadProgress(100);
          incrementDownload.mutate({ id: editingCarousel.id });
          toast.success(`${blobs.length} imagens salvas na pasta!`);
          setDownloadingId(null);
          setShowDownloadDialog(false);
          return;
        } catch (err: any) {
          if (err.name === "AbortError") {
            setDownloadingId(null);
            return;
          }
          console.log("File System API not available or user cancelled, trying fallback...");
        }
      }

      // Fallback: Try Web Share API for mobile
      if (navigator.share && navigator.canShare) {
        const files = blobs.map(b => new File([b.blob], b.fileName, { type: "image/png" }));
        const shareData = { files };
        
        if (navigator.canShare(shareData)) {
          try {
            toast.info("📱 Toque em 'Salvar Imagem' ou 'Salvar em Arquivos' para baixar", { duration: 5000 });
            await navigator.share(shareData);
            setDownloadProgress(100);
            incrementDownload.mutate({ id: editingCarousel.id });
            toast.success(`✅ ${blobs.length} imagens prontas para salvar!`);
            setDownloadingId(null);
            setShowDownloadDialog(false);
            return;
          } catch (err: any) {
            if (err.name === "AbortError") {
              toast.info("💡 Dica: Toque em 'Salvar Imagem' na próxima vez");
              setDownloadingId(null);
              return;
            }
          }
        }
      }

      // Use the same download method for both mobile and desktop
      // The <a download> approach works on most modern browsers
      toast.info("📱 Baixando imagens...", { duration: 5000 });
      
      for (let i = 0; i < blobs.length; i++) {
        const { blob, fileName } = blobs[i];
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${projectName}_${fileName}`;
        a.style.display = "none";
        document.body.appendChild(a);
        
        // Trigger click
        a.click();
        
        // Clean up after a short delay
        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 100);
        
        // Wait between downloads to avoid overwhelming the browser
        if (i < blobs.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        setDownloadProgress(75 + Math.round((i / blobs.length) * 20));
      }

      setDownloadProgress(100);
      incrementDownload.mutate({ id: editingCarousel.id });
      toast.success(`${blobs.length} imagens baixadas!`);
      setDownloadingId(null);
      setShowDownloadDialog(false);
    } catch (error: any) {
      console.error("Erro ao baixar imagens:", error);
      toast.error("Erro ao baixar: " + error.message);
      setDownloadingId(null);
    }
  };

  const getPainName = (painId: number) => pains?.find(p => p.id === painId)?.name || "";
  const currentSlideType = SLIDE_TYPES[currentSlideIndex];

  return (
    <div className="space-y-3">
      {/* Banco de Imagens Inteligente */}
      <Card className="bg-white/10 border-white/20 text-white">
        <CardHeader className="p-3 pb-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <ImageIcon className="h-4 w-4 text-yellow-400" />
                Banco de Imagens
              </CardTitle>
              <CardDescription className="text-purple-200 text-xs">
                {images?.length || 0} imagens
              </CardDescription>
            </div>
            <a href={`/project/${projectId}/images`}>
              <Button
                size="sm"
                variant="outline"
                className="border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/20 h-7 px-2 text-xs"
              >
                <Sparkles className="h-3 w-3 mr-1" />
                Gerenciar
              </Button>
            </a>
          </div>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          {/* Reference selector */}
          {referenceImages && referenceImages.length > 0 && (
            <div className="mb-3">
              <Label className="text-purple-200 text-[10px] mb-1 block">Referência</Label>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                <button
                  onClick={() => setSelectedReferenceId(null)}
                  className={`flex-shrink-0 w-10 h-10 rounded-full border-2 flex items-center justify-center ${
                    !selectedReferenceId ? "border-yellow-400 bg-yellow-400/20" : "border-white/20"
                  }`}
                >
                  <UserCircle className="h-5 w-5 text-purple-300" />
                </button>
                {referenceImages.map((ref) => (
                  <button
                    key={ref.id}
                    onClick={() => setSelectedReferenceId(ref.id)}
                    className={`flex-shrink-0 w-12 h-12 rounded-full border-2 overflow-hidden ${
                      selectedReferenceId === ref.id ? "border-yellow-400" : "border-white/20"
                    }`}
                  >
                    <img src={ref.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Preview dos slides - mostra os tipos de slide com suas imagens (dinâmico por template) */}
          {(() => {
            // Determinar quais slides mostrar baseado no template do projeto
            const templateType = project?.templateType || 'standard';
            const slideTypes = templateType === 'before_after' 
              ? BEFORE_AFTER_SLIDE_TYPES as unknown as string[]
              : SLIDE_TYPES as unknown as string[];
            const gridCols = slideTypes.length <= 3 ? 'grid-cols-3' : 'grid-cols-5';
            
            return (
              <div className={`grid ${gridCols} gap-2`}>
                {slideTypes.map((slideType) => {
                  // Buscar imagens deste tipo
                  const slideImages = images?.filter(img => img.type === slideType) || [];
                  const hasImages = slideImages.length > 0;
                  
                  return (
                    <a
                      key={slideType}
                      href={`/project/${projectId}/images`}
                      className="text-center"
                    >
                      <div className={`relative aspect-[9/16] rounded-lg overflow-hidden border-2 ${
                        hasImages ? 'border-green-500/50' : 'border-dashed border-white/30'
                      } hover:border-yellow-400 transition-colors`}>
                        {hasImages ? (
                          <>
                            <img src={slideImages[0].url} alt="" className="w-full h-full object-cover" />
                            <Badge className="absolute top-1 right-1 bg-green-500 text-white text-xs px-1">
                              {slideImages.length}
                            </Badge>
                          </>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-white/5">
                            <ImageIcon className="h-5 w-5 text-purple-300" />
                          </div>
                        )}
                      </div>
                      <p className="text-xs mt-1 text-purple-200 truncate">{getSlideLabel(slideType, project?.templateType || undefined)}</p>
                    </a>
                  );
                })}
              </div>
            );
          })()}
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
                {pendingCount} pendentes • {finalizedCount} aprovados
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleAutoGenerate}
              disabled={autoGenerating}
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
                  Montar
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
                Aprovados ({finalizedCount})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="mt-0">
              {pendingCount === 0 ? (
                <div className="text-center py-6 text-purple-300">
                  <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-400" />
                  <p className="text-sm">Todos aprovados!</p>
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
                    <>
                      {/* Título e Descrição */}
                      {(currentCarousel.title || currentCarousel.description) && (
                        <div className="mb-2 p-2 bg-white/5 rounded-lg border border-white/10">
                          {currentCarousel.title && (
                            <h4 className="text-sm font-semibold text-yellow-400 flex items-center gap-1">
                              <Sparkles className="h-3 w-3" />
                              {currentCarousel.title}
                            </h4>
                          )}
                          {currentCarousel.description && (
                            <p className="text-xs text-gray-300 mt-1 line-clamp-2">{currentCarousel.description}</p>
                          )}
                        </div>
                      )}
                      {/* Mini preview de slides dinâmicos */}
                      <div className="flex gap-1 overflow-x-auto pb-2">
                        {getCarouselSlideTypes(currentCarousel, generationMode).map((type, idx) => {
                          const imgUrl = getSlideImageUrl(currentCarousel, type);
                          return (
                            <div key={type} className="flex-shrink-0 w-14">
                              <div className="aspect-[9/16] rounded-lg overflow-hidden bg-gray-800 border border-white/10">
                                {imgUrl ? (
                                  <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <ImageIcon className="h-4 w-4 text-gray-500" />
                                  </div>
                                )}
                              </div>
                              <p className="text-[10px] text-center text-purple-300 mt-0.5">{idx + 1}</p>
                            </div>
                          );
                        })}
                      </div>

                      <div className="text-center text-xs text-purple-300">
                        {countSlidesWithImages(currentCarousel)}/{getCarouselSlideTypes(currentCarousel, generationMode).length} slides com imagem
                      </div>

                      {/* Botões de Gerenciamento */}
                      <div className="flex gap-2 mb-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteCarouselMutation.mutate({ id: currentCarousel.id })}
                          disabled={deleteCarouselMutation.isPending}
                          className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/20 hover:text-red-300"
                        >
                          {deleteCarouselMutation.isPending ? (
                            <Loader2 className="h-3 w-3 animate-spin mr-1" />
                          ) : (
                            <Trash2 className="h-3 w-3 mr-1" />
                          )}
                          Excluir Este
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setShowDeleteAllConfirm(true)}
                          className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/20 hover:text-red-300"
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Excluir Todos
                        </Button>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => approveAllMutation.mutate({ projectId })}
                          disabled={approveAllMutation.isPending}
                          className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
                        >
                          {approveAllMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          ) : (
                            <Check className="h-4 w-4 mr-2" />
                          )}
                          Aprovar Todos ({pendingCount})
                        </Button>
                      </div>
                      <Button
                        onClick={handleFinalizeCarousel}
                        disabled={finalizeCarousel.isPending || countSlidesWithImages(currentCarousel) === 0}
                        className="w-full bg-green-500 hover:bg-green-400 text-black font-bold"
                      >
                        {finalizeCarousel.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <Check className="h-4 w-4 mr-2" />
                        )}
                        Aprovar este
                      </Button>
                    </>
                  )}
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
                <div className="space-y-4 max-h-[400px] overflow-y-auto">
                  {/* Agrupar carrosséis por data de criação */}
                  {(() => {
                    const groupedByDate = finalizedCarousels?.reduce((acc, carousel) => {
                      const date = new Date(carousel.createdAt).toLocaleDateString('pt-BR', { 
                        day: '2-digit', 
                        month: 'long', 
                        year: 'numeric' 
                      });
                      if (!acc[date]) acc[date] = [];
                      acc[date].push(carousel);
                      return acc;
                    }, {} as Record<string, typeof finalizedCarousels>) || {};
                    
                    return Object.entries(groupedByDate).map(([date, carousels]) => (
                      <div key={date} className="space-y-2">
                        <div className="sticky top-0 bg-purple-900/90 backdrop-blur-sm py-1 px-2 rounded-lg border border-white/10">
                          <h3 className="text-xs font-semibold text-yellow-400 flex items-center gap-2">
                            <span className="w-2 h-2 bg-yellow-400 rounded-full"></span>
                            {date}
                            <Badge variant="outline" className="text-[10px] border-purple-400 text-purple-300 ml-auto">
                              {carousels?.length} carrosséis
                            </Badge>
                          </h3>
                        </div>
                        {carousels?.map((carousel) => (
                    <div key={carousel.id} className="bg-white/5 rounded-lg p-3">
                      {/* Título e Descrição */}
                      {(carousel.title || carousel.description) && (
                        <div className="mb-2 pb-2 border-b border-white/10">
                          {carousel.title && (
                            <h4 className="text-sm font-semibold text-yellow-400 flex items-center gap-1">
                              <Sparkles className="h-3 w-3" />
                              {carousel.title}
                            </h4>
                          )}
                          {carousel.description && (
                            <p className="text-xs text-gray-300 mt-1 line-clamp-2">{carousel.description}</p>
                          )}
                        </div>
                      )}
                      {/* Horizontal scroll de slides dinâmicos */}
                      <div className="flex gap-2 overflow-x-auto pb-2">
                        {getCarouselSlideTypes(carousel, generationMode).map((type, idx) => {
                          const imgUrl = getSlideImageUrl(carousel, type);
                          const text = getSlideText(carousel, type);
                          return (
                            <div key={type} className="flex-shrink-0 w-20">
                              <div className="relative aspect-[9/16] rounded-lg overflow-hidden bg-gray-800 border border-white/10">
                                {imgUrl ? (
                                  <>
                                    <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 flex items-center justify-center p-1">
                                      <div className="bg-black/60 rounded p-1 max-h-full overflow-hidden">
                                        <p className="text-[8px] text-white text-center leading-tight line-clamp-4">
                                          {text.substring(0, 50)}
                                        </p>
                                      </div>
                                    </div>
                                  </>
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <ImageIcon className="h-4 w-4 text-gray-500" />
                                  </div>
                                )}
                              </div>
                              <p className="text-[10px] text-center text-purple-300 mt-0.5">{getSlideLabel(type, carousel?.templateType || undefined) || `Slide ${idx + 1}`}</p>
                            </div>
                          );
                        })}
                      </div>
                      
                      {/* Actions */}
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs border-purple-400 text-purple-300">
                            {countSlidesWithImages(carousel)}/{getCarouselSlideTypes(carousel, generationMode).length}
                          </Badge>
                          <Badge variant="outline" className="text-xs border-green-400 text-green-300">
                            {carousel.downloadCount}x baixado
                          </Badge>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenPreview(carousel)}
                            className="h-7 px-2 text-purple-300 hover:text-white"
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleOpenDownloadDialog(carousel)}
                            className="h-7 px-2 bg-green-500 hover:bg-green-400 text-black"
                          >
                            <Edit3 className="h-3 w-3 mr-1" />
                            Editar
                          </Button>
                        </div>
                      </div>
                    </div>
                        ))}
                      </div>
                    ));
                  })()}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Image Upload/Generate Dialog */}
      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-yellow-400" />
              {selectedType && getSlideLabel(selectedType, editingCarousel?.templateType)}
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              Adicione ou gere imagens para este tipo de slide
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Existing images */}
            {selectedType && getImagesForType(selectedType).length > 0 && (
              <div>
                <Label className="text-purple-200 text-sm mb-2 block">
                  Imagens existentes ({getImagesForType(selectedType).length})
                </Label>
                <div className="grid grid-cols-3 gap-2 max-h-32 overflow-y-auto">
                  {getImagesForType(selectedType).map((img) => (
                    <div key={img.id} className="relative group">
                      <img src={img.url} alt="" className="w-full aspect-[9/16] object-cover rounded-lg" />
                      <button
                        onClick={() => deleteImage.mutate({ id: img.id })}
                        className="absolute top-1 right-1 bg-red-500 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="h-3 w-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity selector */}
            <div className="flex items-center justify-between">
              <Label className="text-purple-200 text-sm">Quantidade</Label>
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

      {/* Preview Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-yellow-400" />
              Preview
            </DialogTitle>
          </DialogHeader>

          {previewCarousel && (
            <div className="space-y-4">
              {/* Slide selector dinâmico */}
              <div className="flex gap-1 justify-center flex-wrap">
                {getCarouselSlideTypes(previewCarousel, generationMode).map((type, index) => (
                  <button
                    key={type}
                    onClick={() => setPreviewSlideIndex(index)}
                    className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                      previewSlideIndex === index 
                        ? "bg-yellow-500 text-black" 
                        : "bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>

              {/* Preview */}
              <div className="relative mx-auto w-full max-w-[200px] aspect-[9/16] bg-gray-800 rounded-xl overflow-hidden">
                {getSlideImageUrl(previewCarousel, getCarouselSlideTypes(previewCarousel, generationMode)[previewSlideIndex]) ? (
                  <>
                    <img 
                      src={getSlideImageUrl(previewCarousel, getCarouselSlideTypes(previewCarousel, generationMode)[previewSlideIndex])!} 
                      alt="" 
                      className="w-full h-full object-cover" 
                    />
                    <div className="absolute inset-0 flex items-center justify-center p-2">
                      <div className="bg-black/60 rounded-lg p-2 max-h-full overflow-hidden">
                        <p className="text-xs text-white text-center leading-tight">
                          {getSlideText(previewCarousel, getCarouselSlideTypes(previewCarousel, generationMode)[previewSlideIndex])}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <ImageIcon className="h-8 w-8 mx-auto mb-2" />
                      <p className="text-xs">Sem imagem</p>
                    </div>
                  </div>
                )}
              </div>

              <p className="text-center text-sm text-purple-300">
                {getSlideLabel(SLIDE_TYPES[previewSlideIndex], editingCarousel?.templateType)}
              </p>
            </div>
          )}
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
              {/* Título e Descrição */}
              <div className="space-y-3 p-3 bg-white/5 rounded-lg border border-white/10">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-yellow-400 text-sm font-semibold flex items-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      Título Viral
                    </Label>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const title = editedTexts.title || editingCarousel.title || "";
                          if (title) {
                            navigator.clipboard.writeText(title);
                            toast.success("Título copiado!");
                          }
                        }}
                        className="h-6 px-2 text-yellow-400 hover:text-yellow-300 hover:bg-yellow-400/10"
                        title="Copiar título"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRegenerateTitle()}
                        disabled={regeneratingTitle}
                        className="h-6 px-2 text-yellow-400 hover:text-yellow-300 hover:bg-yellow-400/10"
                        title="Gerar novo título"
                      >
                        {regeneratingTitle ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                      </Button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={editedTexts.title || editingCarousel.title || ""}
                    onChange={(e) => setEditedTexts(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm placeholder:text-gray-400"
                    placeholder="Ex: O erro que me fez engordar 5kg"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-purple-300 text-sm font-semibold flex items-center gap-1">
                      <Edit3 className="h-3 w-3" />
                      Descrição/Legenda (para TikTok)
                    </Label>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const desc = editedTexts.description || editingCarousel.description || "";
                          if (desc) {
                            navigator.clipboard.writeText(desc);
                            toast.success("Descrição copiada!");
                          }
                        }}
                        className="h-6 px-2 text-purple-300 hover:text-purple-200 hover:bg-purple-400/10"
                        title="Copiar descrição"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRegenerateDescription()}
                        disabled={regeneratingDescription}
                        className="h-6 px-2 text-purple-300 hover:text-purple-200 hover:bg-purple-400/10"
                        title="Gerar nova descrição"
                      >
                        {regeneratingDescription ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                      </Button>
                    </div>
                  </div>
                  <Textarea
                    value={editedTexts.description || editingCarousel.description || ""}
                    onChange={(e) => setEditedTexts(prev => ({ ...prev, description: e.target.value }))}
                    className="bg-white/10 border-white/20 text-white resize-none text-sm"
                    rows={2}
                    placeholder="Ex: 😱 Eu cometi esse erro por ANOS... #emagrecimento #dieta"
                  />
                  <p className="text-xs text-gray-400 mt-1">Use emojis e hashtags para melhor engajamento</p>
                </div>
              </div>

              {/* Slide selector dinâmico */}
              <div className="flex gap-1 overflow-x-auto pb-2">
                {getCarouselSlideTypes(editingCarousel, generationMode).map((type, index) => {
                  const hasImage = !!getSlideImageUrl(editingCarousel, type);
                  return (
                    <button
                      key={type}
                      onClick={() => {
                        // Salvar estilo atual do slide anterior se estiver no modo individual
                        if (useIndividualStyles && currentSlideType) {
                          setSlideStyles(prev => ({ ...prev, [currentSlideType]: textStyle }));
                        }
                        setCurrentSlideIndex(index);
                        // Carregar estilo do novo slide se existir e estiver no modo individual
                        if (useIndividualStyles && slideStyles[type]) {
                          setTextStyle(slideStyles[type]);
                        }
                      }}
                      className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        currentSlideIndex === index 
                          ? "bg-yellow-500 text-black" 
                          : hasImage 
                            ? "bg-white/10 text-white hover:bg-white/20"
                            : "bg-red-500/20 text-red-300"
                      }`}
                    >
                      {getSlideLabel(type, editingCarousel?.templateType) || `Slide ${index + 1}`}
                      {!hasImage && " ⚠"}
                      {useIndividualStyles && slideStyles[type] && " ✓"}
                    </button>
                  );
                })}
              </div>

              {/* Preview */}
              <div className="relative mx-auto w-full max-w-[200px] aspect-[9/16] bg-gray-800 rounded-xl overflow-hidden group">
                {getSlideImageUrl(editingCarousel, currentSlideType) ? (
                  <>
                    <img 
                      src={getSlideImageUrl(editingCarousel, currentSlideType)!} 
                      alt="" 
                      className="w-full h-full object-cover" 
                    />
                    {/* Botão para trocar imagem - sempre visível no mobile */}
                    <div className="absolute bottom-2 left-2 right-2 flex justify-center z-10">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPickingImageForSlide(currentSlideType);
                          setShowSlideImagePicker(true);
                        }}
                        className="bg-black/70 border-white/50 text-white hover:bg-black/90 text-xs px-2 py-1 h-7"
                      >
                        <RefreshCw className="h-3 w-3 mr-1" />
                        Trocar Imagem
                      </Button>
                    </div>
                    <div 
                      className="absolute inset-0 flex p-2"
                      style={{
                        alignItems: textStyle.position === "top" ? "flex-start" :
                                   textStyle.position === "top-center" ? "flex-start" :
                                   textStyle.position === "center-bottom" ? "flex-end" :
                                   textStyle.position === "bottom" ? "flex-end" : "center",
                        justifyContent: "center",
                        paddingTop: textStyle.position === "top" ? "20px" : 
                                   textStyle.position === "top-center" ? "35%" : "8px",
                        paddingBottom: textStyle.position === "bottom" ? "20px" : 
                                       textStyle.position === "center-bottom" ? "35%" : "8px",
                        paddingLeft: `${textStyle.horizontalMargin * 0.2}px`,
                        paddingRight: `${textStyle.horizontalMargin * 0.2}px`,
                      }}
                    >
                      <div 
                        className="rounded-lg"
                        style={{
                          width: `${textStyle.textWidth}%`,
                          backgroundColor: textStyle.backgroundColor,
                          padding: `${textStyle.padding * 0.2}px`,
                        }}
                      >
                        <p
                          style={{
                            color: textStyle.color,
                            fontSize: `${textStyle.fontSize * 0.2}px`,
                            fontWeight: textStyle.fontWeight,
                            fontFamily: textStyle.fontFamily,
                            textAlign: textStyle.textAlign,
                            lineHeight: textStyle.lineHeight,
                            textShadow: textStyle.textShadow,
                            letterSpacing: `${textStyle.letterSpacing}px`,
                            WebkitTextStroke: textStyle.textStrokeWidth > 0 
                              ? `${textStyle.textStrokeWidth * 0.2}px ${textStyle.textStroke}` 
                              : "none",
                          }}
                        >
                          {editedTexts[currentSlideType] || "(sem texto)"}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <ImageIcon className="h-8 w-8 mx-auto mb-2" />
                      <p className="text-xs">Sem imagem</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Text editing */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label className="text-purple-200 text-sm">Texto do {getSlideLabel(currentSlideType, editingCarousel?.templateType)}</Label>
                  <Button
                    size="sm"
                    onClick={() => {
                      if (!editingCarousel) return;
                      setSavingTexts(true);
                      updateCarouselMutation.mutate({
                        id: editingCarousel.id,
                        title: editedTexts.title || editingCarousel.title || "",
                        description: editedTexts.description || editingCarousel.description || "",
                        hookText: editedTexts.hook || editingCarousel.hookText || "",
                        slide1Text: editedTexts.slide1 || editingCarousel.slide1Text || "",
                        slide2Text: editedTexts.slide2 || editingCarousel.slide2Text || "",
                        msgSubText: editedTexts.msgSub || editingCarousel.msgSubText || "",
                        ctaText: editedTexts.cta || editingCarousel.ctaText || "",
                      });
                    }}
                    disabled={savingTexts}
                    className="bg-green-600 hover:bg-green-500 text-white h-7 px-3"
                  >
                    {savingTexts ? (
                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                    ) : (
                      <Check className="h-3 w-3 mr-1" />
                    )}
                    Salvar Textos
                  </Button>
                </div>
                <Textarea
                  value={editedTexts[currentSlideType] || ""}
                  onChange={(e) => setEditedTexts(prev => ({ ...prev, [currentSlideType]: e.target.value }))}
                  className="bg-white/10 border-white/20 text-white resize-none"
                  rows={3}
                />
              </div>

              {/* Text style controls */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-purple-200 text-sm flex items-center gap-2">
                    <Palette className="h-4 w-4" />
                    Diagramação
                  </Label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setUseIndividualStyles(!useIndividualStyles)}
                      className={`text-xs px-2 py-1 rounded transition-colors ${
                        useIndividualStyles 
                          ? "bg-yellow-500 text-black" 
                          : "bg-white/10 text-white hover:bg-white/20"
                      }`}
                    >
                      {useIndividualStyles ? "Por Slide" : "Todos Iguais"}
                    </button>
                    {!useIndividualStyles && (
                      <button
                        onClick={() => {
                          // Aplicar estilo atual a todos os slides
                          const slideTypes = editingCarousel ? getCarouselSlideTypes(editingCarousel, generationMode) : [];
                          const newStyles: Record<string, TextStyle> = {};
                          slideTypes.forEach(type => {
                            newStyles[type] = { ...textStyle };
                          });
                          setSlideStyles(newStyles);
                          toast.success("Estilo aplicado a todos os slides!");
                        }}
                        className="text-xs px-2 py-1 rounded bg-green-600 text-white hover:bg-green-500 transition-colors"
                      >
                        Aplicar a Todos
                      </button>
                    )}
                  </div>
                </div>
                
                {useIndividualStyles && (
                  <div className="text-xs text-yellow-400 bg-yellow-500/10 rounded p-2">
                    Modo individual: cada slide pode ter seu próprio estilo. Navegue entre os slides para configurar.
                  </div>
                )}

                {/* Presets */}
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setShowPresetDialog(true)}
                    className="text-xs px-2 py-1 rounded bg-purple-600 text-white hover:bg-purple-500 transition-colors flex items-center gap-1"
                  >
                    <Save className="h-3 w-3" />
                    Salvar Preset
                  </button>
                  <button
                    onClick={() => setShowPresetList(!showPresetList)}
                    className="text-xs px-2 py-1 rounded bg-white/10 text-white hover:bg-white/20 transition-colors flex items-center gap-1"
                  >
                    <Star className="h-3 w-3" />
                    Meus Presets ({stylePresets?.length || 0})
                  </button>
                  <button
                    onClick={() => setShowSideBySidePreview(!showSideBySidePreview)}
                    className={`text-xs px-2 py-1 rounded transition-colors flex items-center gap-1 ${
                      showSideBySidePreview ? "bg-blue-500 text-white" : "bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    <Grid className="h-3 w-3" />
                    Ver Todos
                  </button>
                </div>

                {/* Preset List */}
                {showPresetList && stylePresets && stylePresets.length > 0 && (
                  <div className="bg-white/5 rounded-lg p-2 space-y-1 max-h-32 overflow-y-auto">
                    {stylePresets.map((preset: any) => (
                      <div key={preset.id} className="flex items-center justify-between gap-2 p-1 hover:bg-white/10 rounded">
                        <button
                          onClick={() => {
                            setTextStyle(preset.styleConfig as TextStyle);
                            incrementPresetUsageMutation.mutate({ id: preset.id });
                            toast.success(`Preset "${preset.name}" aplicado!`);
                          }}
                          className="text-xs text-white flex-1 text-left truncate"
                        >
                          {preset.isDefault ? <Star className="h-3 w-3 inline mr-1 text-yellow-400" /> : null}
                          {preset.name}
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Excluir preset "${preset.name}"?`)) {
                              deletePresetMutation.mutate({ id: preset.id });
                            }
                          }}
                          className="text-red-400 hover:text-red-300 p-1"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {showPresetList && (!stylePresets || stylePresets.length === 0) && (
                  <div className="text-xs text-purple-300 bg-white/5 rounded p-2">
                    Nenhum preset salvo. Clique em "Salvar Preset" para criar um.
                  </div>
                )}

                {/* Exportar/Importar Presets */}
                {showPresetList && (
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => {
                        if (!stylePresets || stylePresets.length === 0) {
                          toast.error("Nenhum preset para exportar");
                          return;
                        }
                        const exportData = stylePresets.map((p: any) => ({
                          name: p.name,
                          styleConfig: p.styleConfig,
                          isDefault: p.isDefault
                        }));
                        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = "meus-presets.json";
                        a.click();
                        URL.revokeObjectURL(url);
                        toast.success("Presets exportados!");
                      }}
                      className="text-xs px-2 py-1 rounded bg-green-500/20 text-green-300 hover:bg-green-500/30 transition-colors flex items-center gap-1 flex-1"
                    >
                      <FileDown className="h-3 w-3" />
                      Exportar
                    </button>
                    <label className="text-xs px-2 py-1 rounded bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 transition-colors flex items-center gap-1 flex-1 cursor-pointer">
                      <FileUp className="h-3 w-3" />
                      Importar
                      <input
                        type="file"
                        accept=".json"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const text = await file.text();
                            const presets = JSON.parse(text);
                            if (!Array.isArray(presets)) {
                              toast.error("Arquivo inválido");
                              return;
                            }
                            let imported = 0;
                            for (const preset of presets) {
                              if (preset.name && preset.styleConfig) {
                                await createPresetMutation.mutateAsync({
                                  name: preset.name + " (importado)",
                                  styleConfig: preset.styleConfig,
                                });
                                imported++;
                              }
                            }
                            toast.success(`${imported} presets importados!`);
                          } catch (err) {
                            toast.error("Erro ao importar presets");
                          }
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                )}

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
                  <div className="flex flex-wrap gap-1">
                    {[
                      { value: "top", label: "Topo" },
                      { value: "top-center", label: "Alto" },
                      { value: "center", label: "Centro" },
                      { value: "center-bottom", label: "Baixo" },
                      { value: "bottom", label: "Base" },
                    ].map((pos) => (
                      <button
                        key={pos.value}
                        onClick={() => setTextStyle(prev => ({ ...prev, position: pos.value as any }))}
                        className={`px-2 py-1 rounded text-xs ${
                          textStyle.position === pos.value 
                            ? "bg-yellow-500 text-black" 
                            : "bg-white/10 text-white"
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font size */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Tamanho:</span>
                  <Slider
                    value={[textStyle.fontSize]}
                    onValueChange={([v]) => setTextStyle(prev => ({ ...prev, fontSize: v }))}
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

                {/* Font Family */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Fonte:</span>
                  <Select 
                    value={textStyle.fontFamily} 
                    onValueChange={(v) => setTextStyle(prev => ({ ...prev, fontFamily: v }))}
                  >
                    <SelectTrigger className="flex-1 h-8 bg-white/10 border-white/20 text-white text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-900 border-white/20">
                      {FONT_OPTIONS.map((font) => (
                        <SelectItem 
                          key={font.value} 
                          value={font.value}
                          className="text-white hover:bg-white/10"
                          style={{ fontFamily: font.value }}
                        >
                          {font.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Font Weight */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Peso:</span>
                  <div className="flex gap-1">
                    {[
                      { value: "normal", label: "Normal" },
                      { value: "bold", label: "Negrito" },
                      { value: "900", label: "Extra" },
                    ].map((weight) => (
                      <button
                        key={weight.value}
                        onClick={() => setTextStyle(prev => ({ ...prev, fontWeight: weight.value }))}
                        className={`px-2 py-1 rounded text-xs ${
                          textStyle.fontWeight === weight.value 
                            ? "bg-yellow-500 text-black" 
                            : "bg-white/10 text-white"
                        }`}
                        style={{ fontWeight: weight.value as any }}
                      >
                        {weight.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Text Shadow */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Sombra:</span>
                  <div className="flex flex-wrap gap-1">
                    {SHADOW_OPTIONS.map((shadow) => (
                      <button
                        key={shadow.value}
                        onClick={() => setTextStyle(prev => ({ ...prev, textShadow: shadow.value }))}
                        className={`px-2 py-1 rounded text-xs ${
                          textStyle.textShadow === shadow.value 
                            ? "bg-yellow-500 text-black" 
                            : "bg-white/10 text-white"
                        }`}
                      >
                        {shadow.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Text Align */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Alinhar:</span>
                  <div className="flex gap-1">
                    {[
                      { value: "left", label: "←" },
                      { value: "center", label: "↔" },
                      { value: "right", label: "→" },
                    ].map((align) => (
                      <button
                        key={align.value}
                        onClick={() => setTextStyle(prev => ({ ...prev, textAlign: align.value as any }))}
                        className={`px-3 py-1 rounded text-sm ${
                          textStyle.textAlign === align.value 
                            ? "bg-yellow-500 text-black" 
                            : "bg-white/10 text-white"
                        }`}
                      >
                        {align.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Line Height */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Altura:</span>
                  <Slider
                    value={[textStyle.lineHeight * 10]}
                    onValueChange={([v]) => setTextStyle(prev => ({ ...prev, lineHeight: v / 10 }))}
                    min={8}
                    max={20}
                    step={1}
                    className="flex-1"
                  />
                  <span className="text-xs text-white w-8">{textStyle.lineHeight.toFixed(1)}</span>
                </div>

                {/* Letter Spacing */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Espaço:</span>
                  <Slider
                    value={[textStyle.letterSpacing]}
                    onValueChange={([v]) => setTextStyle(prev => ({ ...prev, letterSpacing: v }))}
                    min={-2}
                    max={10}
                    step={1}
                    className="flex-1"
                  />
                  <span className="text-xs text-white w-8">{textStyle.letterSpacing}px</span>
                </div>

                {/* Separador visual */}
                <div className="border-t border-white/10 my-2 pt-2">
                  <span className="text-xs text-yellow-400 font-medium">Largura e Margens</span>
                </div>

                {/* Text Width */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Largura:</span>
                  <Slider
                    value={[textStyle.textWidth]}
                    onValueChange={([v]) => setTextStyle(prev => ({ ...prev, textWidth: v }))}
                    min={40}
                    max={100}
                    step={5}
                    className="flex-1"
                  />
                  <span className="text-xs text-white w-8">{textStyle.textWidth}%</span>
                </div>

                {/* Horizontal Margin */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Margem H:</span>
                  <Slider
                    value={[textStyle.horizontalMargin]}
                    onValueChange={([v]) => setTextStyle(prev => ({ ...prev, horizontalMargin: v }))}
                    min={0}
                    max={100}
                    step={5}
                    className="flex-1"
                  />
                  <span className="text-xs text-white w-8">{textStyle.horizontalMargin}px</span>
                </div>

                {/* Separador visual */}
                <div className="border-t border-white/10 my-2 pt-2">
                  <span className="text-xs text-yellow-400 font-medium">Contorno do Texto</span>
                </div>

                {/* Text Stroke Width */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-purple-300 w-16">Contorno:</span>
                  <Slider
                    value={[textStyle.textStrokeWidth]}
                    onValueChange={([v]) => setTextStyle(prev => ({ ...prev, textStrokeWidth: v }))}
                    min={0}
                    max={5}
                    step={0.5}
                    className="flex-1"
                  />
                  <span className="text-xs text-white w-8">{textStyle.textStrokeWidth}px</span>
                </div>

                {/* Text Stroke Color */}
                {textStyle.textStrokeWidth > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-purple-300 w-16">Cor:</span>
                    <div className="flex gap-1 flex-wrap">
                      {["#000000", "#FFFFFF", "#FF0000", "#00FF00", "#0000FF", "#FFFF00"].map(color => (
                        <button
                          key={color}
                          onClick={() => setTextStyle(prev => ({ ...prev, textStroke: color }))}
                          className={`w-6 h-6 rounded-full border-2 ${
                            textStyle.textStroke === color ? "border-yellow-400" : "border-transparent"
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Download buttons */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  onClick={() => handleDownloadSingle(currentSlideIndex)}
                  disabled={downloadingId !== null || !getSlideImageUrl(editingCarousel, currentSlideType)}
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
                      Todos ({countSlidesWithImages(editingCarousel)})
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Capture Dialog - Full screen preview for screenshot */}
      <Dialog open={showCaptureDialog} onOpenChange={setShowCaptureDialog}>
        <DialogContent className="max-w-none w-screen h-screen p-0 bg-black border-none">
          <div className="relative w-full h-full flex flex-col">
            {/* Header with close and download buttons */}
            <div className="absolute top-0 left-0 right-0 z-20 flex justify-between items-center p-4 bg-gradient-to-b from-black/80 to-transparent">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setShowCaptureDialog(false);
                  setCaptureSlideData(null);
                }}
                className="text-white hover:bg-white/20"
              >
                <X className="h-6 w-6" />
              </Button>
              <Button
                onClick={handleCaptureAndDownload}
                className="bg-green-500 hover:bg-green-400 text-black font-bold"
              >
                <Download className="h-5 w-5 mr-2" />
                Baixar PNG
              </Button>
            </div>

            {/* Full screen preview - this is what gets captured */}
            <div className="flex-1 flex items-center justify-center p-4 pt-20">
              <div
                ref={captureRef}
                className="relative bg-black"
                style={{
                  width: "min(100vw - 32px, 360px)",
                  aspectRatio: "9/16",
                  maxHeight: "calc(100vh - 120px)",
                }}
              >
                {captureSlideData && (
                  <>
                    <img
                      src={captureSlideData.imageUrl}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover"
                      crossOrigin="anonymous"
                    />
                    <div
                      className="absolute inset-0 flex p-4"
                      style={{
                        alignItems:
                          captureSlideData.textStyle.position === "top"
                            ? "flex-start"
                            : captureSlideData.textStyle.position === "top-center"
                            ? "flex-start"
                            : captureSlideData.textStyle.position === "center-bottom"
                            ? "flex-end"
                            : captureSlideData.textStyle.position === "bottom"
                            ? "flex-end"
                            : "center",
                        paddingTop: captureSlideData.textStyle.position === "top" ? "40px" : 
                                   captureSlideData.textStyle.position === "top-center" ? "35%" : "16px",
                        paddingBottom: captureSlideData.textStyle.position === "bottom" ? "40px" : 
                                       captureSlideData.textStyle.position === "center-bottom" ? "35%" : "16px",
                      }}
                    >
                      <div
                        className="w-full rounded-xl"
                        style={{
                          backgroundColor: captureSlideData.textStyle.backgroundColor,
                          padding: `${captureSlideData.textStyle.padding}px`,
                        }}
                      >
                        <p
                          style={{
                            color: captureSlideData.textStyle.color,
                            fontSize: `${captureSlideData.textStyle.fontSize}px`,
                            fontWeight: captureSlideData.textStyle.fontWeight,
                            textAlign: captureSlideData.textStyle.textAlign,
                            lineHeight: 1.3,
                            fontFamily: captureSlideData.textStyle.fontFamily || "'Noto Sans', Arial, sans-serif",
                          }}
                        >
                          {captureSlideData.text || ""}
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent text-center">
              <p className="text-white/70 text-sm">
                Clique em "Baixar PNG" para salvar a imagem
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Prompt Dialog - Edit prompt before generating */}
      <Dialog open={showPromptDialog} onOpenChange={setShowPromptDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-purple-400" />
              Gerar Imagens com {promptUseGemini ? "Gemini" : "IA Padrão"}
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Personalize o prompt ou use a sugestão automática baseada no seu nicho
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Sugestão de tipo de imagem */}
            <div className="bg-purple-900/30 rounded-lg p-3 border border-purple-500/30">
              <p className="text-purple-300 text-sm font-medium mb-1">
                💡 Sugestão para {selectedType ? getSlideLabel(selectedType, editingCarousel?.templateType) : "este slide"}:
              </p>
              <p className="text-purple-200 text-sm">
                {selectedType ? getPromptSuggestion(selectedType) : "Selecione um tipo de slide"}
              </p>
              {project?.niche && (
                <p className="text-purple-400 text-xs mt-2">
                  Nicho: {project.niche}
                </p>
              )}
            </div>
            
            {/* Campo de prompt customizado */}
            <div className="space-y-2">
              <Label className="text-white">Prompt personalizado (opcional)</Label>
              <Textarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Deixe em branco para usar prompts inteligentes baseados no seu nicho e carrosséis..."
                className="bg-gray-800 border-gray-700 text-white min-h-[100px]"
              />
              <p className="text-gray-500 text-xs">
                Se deixar em branco, a IA vai gerar prompts personalizados baseados no nicho do projeto e nos textos dos carrosséis
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowPromptDialog(false)}
              className="border-gray-600"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleGenerateWithPrompt}
              className="bg-gradient-to-r from-purple-500 to-pink-500"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Gerar {imageCount} Imagens
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Slide Image Picker Dialog */}
      <Dialog open={showSlideImagePicker} onOpenChange={setShowSlideImagePicker}>
        <DialogContent className="bg-gray-900 border-white/20 text-white max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-yellow-400" />
              Trocar Imagem do {pickingImageForSlide ? getSlideLabel(pickingImageForSlide, editingCarousel?.templateType) : "Slide"}
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              Selecione uma imagem do banco para substituir
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Imagens do tipo atual */}
            <div>
              <Label className="text-purple-200 text-sm mb-2 block">
                Imagens de {pickingImageForSlide ? getSlideLabel(pickingImageForSlide, editingCarousel?.templateType) : ""}
              </Label>
              <div className="grid grid-cols-3 gap-2 max-h-[200px] overflow-y-auto">
                {pickingImageForSlide && getImagesForType(pickingImageForSlide).map((img) => (
                  <button
                    key={img.id}
                    onClick={() => {
                      if (!editingCarousel || !pickingImageForSlide) return;
                      const updateData: any = { id: editingCarousel.id };
                      updateData[`${pickingImageForSlide}ImageUrl`] = img.url;
                      changeImageMutation.mutate(updateData);
                      setShowSlideImagePicker(false);
                      setPickingImageForSlide(null);
                    }}
                    className="aspect-[9/16] rounded-lg overflow-hidden border-2 border-transparent hover:border-yellow-400 transition-colors"
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
                {pickingImageForSlide && getImagesForType(pickingImageForSlide).length === 0 && (
                  <p className="col-span-3 text-center text-purple-300 py-4">Nenhuma imagem nesta categoria</p>
                )}
              </div>
            </div>

            {/* Todas as outras imagens */}
            <div>
              <Label className="text-purple-200 text-sm mb-2 block">Todas as Imagens do Projeto</Label>
              <div className="grid grid-cols-4 gap-2 max-h-[300px] overflow-y-auto">
                {images?.map((img) => (
                  <button
                    key={img.id}
                    onClick={() => {
                      if (!editingCarousel || !pickingImageForSlide) return;
                      const updateData: any = { id: editingCarousel.id };
                      updateData[`${pickingImageForSlide}ImageUrl`] = img.url;
                      changeImageMutation.mutate(updateData);
                      setShowSlideImagePicker(false);
                      setPickingImageForSlide(null);
                    }}
                    className="aspect-[9/16] rounded-lg overflow-hidden border-2 border-transparent hover:border-yellow-400 transition-colors"
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
                {(!images || images.length === 0) && (
                  <p className="col-span-4 text-center text-purple-300 py-4">Nenhuma imagem no banco</p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowSlideImagePicker(false);
                setPickingImageForSlide(null);
              }}
              className="border-gray-600"
            >
              Cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm      {/* Delete All Confirmation Dialog */}
      <Dialog open={showDeleteAllConfirm} onOpenChange={setShowDeleteAllConfirm}>
        <DialogContent className="bg-gray-900 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-red-500" />
              Excluir Todos os Pendentes
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              Tem certeza que deseja excluir todos os {pendingCount} carrosséis pendentes? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowDeleteAllConfirm(false)}
              className="border-gray-600"
            >
              Cancelar
            </Button>
            <Button
              onClick={() => deleteAllPendingMutation.mutate({ projectId })}
              disabled={deleteAllPendingMutation.isPending}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              {deleteAllPendingMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Excluir Todos ({pendingCount})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Save Preset Dialog */}
      <Dialog open={showPresetDialog} onOpenChange={setShowPresetDialog}>
        <DialogContent className="bg-gray-900 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Save className="h-5 w-5 text-purple-400" />
              Salvar Preset de Estilo
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              Salve as configurações atuais de estilo para reutilizar em outros carrosséis.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-white">Nome do Preset</Label>
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Ex: Estilo Moderno Amarelo"
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder:text-gray-500"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-white">Descrição (opcional)</Label>
              <input
                type="text"
                value={presetDescription}
                onChange={(e) => setPresetDescription(e.target.value)}
                placeholder="Ex: Texto amarelo com sombra forte"
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder:text-gray-500"
              />
            </div>
            <div className="bg-purple-900/30 rounded-lg p-3">
              <p className="text-xs text-purple-300 mb-2">Preview do estilo:</p>
              <div className="flex flex-wrap gap-2 text-xs text-white">
                <span className="bg-white/10 px-2 py-1 rounded">Cor: {textStyle.color}</span>
                <span className="bg-white/10 px-2 py-1 rounded">Tamanho: {textStyle.fontSize}px</span>
                <span className="bg-white/10 px-2 py-1 rounded">Fonte: {textStyle.fontFamily}</span>
                <span className="bg-white/10 px-2 py-1 rounded">Posição: {textStyle.position}</span>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowPresetDialog(false)}
              className="border-gray-600"
            >
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (!presetName.trim()) {
                  toast.error("Digite um nome para o preset");
                  return;
                }
                setSavingPreset(true);
                createPresetMutation.mutate({
                  name: presetName.trim(),
                  description: presetDescription.trim() || undefined,
                  styleConfig: textStyle,
                });
              }}
              disabled={savingPreset || !presetName.trim()}
              className="bg-purple-600 hover:bg-purple-500 text-white"
            >
              {savingPreset ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Salvar Preset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Side by Side Preview Dialog */}
      <Dialog open={showSideBySidePreview} onOpenChange={setShowSideBySidePreview}>
        <DialogContent className="bg-gray-900 border-gray-700 max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Grid className="h-5 w-5 text-blue-400" />
              Preview de Todos os Slides
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              Visualize todos os slides do carrossel lado a lado.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 py-4">
            {editingCarousel && getCarouselSlideTypes(editingCarousel, generationMode).map((type, index) => {
              const imageUrl = editingCarousel[`${type}ImageUrl`];
              const text = editedTexts[type] || editingCarousel[`${type}Text`] || "";
              const slideStyle = useIndividualStyles && slideStyles[type] ? slideStyles[type] : textStyle;
              
              return (
                <div key={type} className="relative">
                  <div className="text-xs text-purple-300 mb-1 text-center">{getSlideLabel(type, editingCarousel?.templateType) || type}</div>
                  <div 
                    className="relative bg-gray-800 rounded-lg overflow-hidden"
                    style={{ aspectRatio: "9/16" }}
                  >
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={type}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-700">
                        <ImageIcon className="h-8 w-8 text-gray-500" />
                      </div>
                    )}
                    {text && (
                      <div
                        className="absolute left-0 right-0 p-2"
                        style={{
                          [slideStyle.position === "top" ? "top" : slideStyle.position === "bottom" ? "bottom" : slideStyle.position === "top-center" ? "top" : slideStyle.position === "center-bottom" ? "bottom" : "top"]: slideStyle.position === "center" ? "50%" : slideStyle.position === "top-center" ? "15%" : slideStyle.position === "center-bottom" ? "15%" : "5%",
                          transform: slideStyle.position === "center" ? "translateY(-50%)" : "none",
                          width: `${slideStyle.textWidth || 100}%`,
                          marginLeft: `${(100 - (slideStyle.textWidth || 100)) / 2}%`,
                          paddingLeft: `${slideStyle.horizontalMargin || 0}px`,
                          paddingRight: `${slideStyle.horizontalMargin || 0}px`,
                        }}
                      >
                        <div
                          className="rounded px-1 py-0.5"
                          style={{
                            backgroundColor: slideStyle.backgroundColor,
                          }}
                        >
                          <p
                            className="text-center break-words"
                            style={{
                              color: slideStyle.color,
                              fontSize: `${Math.max(8, slideStyle.fontSize / 3)}px`,
                              fontFamily: slideStyle.fontFamily,
                              fontWeight: slideStyle.fontWeight === "normal" ? 400 : slideStyle.fontWeight === "bold" ? 700 : 800,
                              lineHeight: slideStyle.lineHeight,
                              textAlign: slideStyle.textAlign,
                              textShadow: slideStyle.textShadow,
                            }}
                          >
                            {text.length > 50 ? text.substring(0, 50) + "..." : text}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                  {useIndividualStyles && slideStyles[type] && (
                    <div className="absolute top-0 right-0 bg-yellow-500 rounded-full p-0.5">
                      <Check className="h-2 w-2 text-black" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button
              onClick={() => setShowSideBySidePreview(false)}
              className="bg-purple-600 hover:bg-purple-500 text-white"
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}