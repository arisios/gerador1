import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Loader2, Image as ImageIcon, Upload, Trash2, ChevronRight, Check, AlertCircle, Sparkles, Library, UserCircle, Wand2, RefreshCw, Smartphone, Globe } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface ImagesStepProps {
  projectId: number;
  batchId?: string | null;
  templateType?: string;
  onComplete: () => void;
}

// Tipos de imagem para template padrão (5 slides)
const STANDARD_IMAGE_TYPES = [
  { 
    id: "hook", 
    label: "GANCHO", 
    description: "Imagens com expressões fortes que prendem a atenção",
    tips: [
      "Close-ups de rosto com expressões de frustração, choque ou surpresa",
      "Pessoas em situações relatáveis (na balança, comendo, estressada)",
      "Antes/Depois lado a lado (muito viral)",
      "Evite imagens perfeitas - pessoas reais funcionam melhor"
    ],
    examples: "Mulher frustrada olhando para a balança, pessoa com expressão de choque"
  },
  { 
    id: "slide1", 
    label: "SLIDE 1", 
    description: "Imagens que ilustram o problema ou situação",
    tips: [
      "Montagens visuais mostrando o problema",
      "Pessoas em ação negativa (comendo fast-food, estressada)",
      "Ciclos de restrição/compulsão",
      "Gráficos ou dados visuais simples"
    ],
    examples: "Pessoa comendo escondido, geladeira aberta à noite, ciclo de dietas"
  },
  { 
    id: "slide2", 
    label: "SLIDE 2", 
    description: "Imagens de transformação e solução",
    tips: [
      "Pessoas felizes e saudáveis",
      "Preparação de comida saudável",
      "Transformação positiva",
      "Ambiente de cozinha acolhedor"
    ],
    examples: "Mulher sorrindo preparando salada, pessoa satisfeita após refeição"
  },
  { 
    id: "msgSub", 
    label: "MSG SUB", 
    description: "Screenshots de apps ou interfaces que mostram a solução",
    tips: [
      "Screenshots de apps de receitas/dieta",
      "Mockups de celular com interface",
      "Planos alimentares ou cardápios",
      "Evite logos de outros apps"
    ],
    examples: "Tela de app com plano alimentar, interface de receitas, dashboard de progresso"
  },
  { 
    id: "cta", 
    label: "CTA", 
    description: "Imagens que geram curiosidade e engajamento",
    tips: [
      "Pessoas interagindo com celular",
      "Expressões de curiosidade ou interesse",
      "Ambiente de conversa/comunidade",
      "Pessoa sorrindo para a câmera"
    ],
    examples: "Mulher curiosa olhando celular, pessoa digitando comentário"
  },
];

// Tipos de imagem para template before_after (3 slides)
const BEFORE_AFTER_IMAGE_TYPES = [
  { 
    id: "hook", 
    label: "GANCHO (ANTES)", 
    description: "Imagem mostrando a situação ANTES da transformação",
    tips: [
      "Pessoa em situação de dificuldade ou frustração",
      "Expressões que mostram o problema",
      "Ambiente ou contexto negativo",
      "Imagem que gera identificação com a dor"
    ],
    examples: "Pessoa frustrada, situação problemática, antes da mudança"
  },
  { 
    id: "slide1", 
    label: "TRANSFORMAÇÃO", 
    description: "Imagem mostrando o processo de mudança",
    tips: [
      "Pessoa em ação de mudança",
      "Processo de transformação",
      "Momento de virada",
      "Imagem que mostra esforço ou dedicação"
    ],
    examples: "Pessoa praticando, aprendendo, se dedicando à mudança"
  },
  { 
    id: "slide2", 
    label: "RESULTADO (DEPOIS)", 
    description: "Imagem mostrando o resultado DEPOIS da transformação",
    tips: [
      "Pessoa feliz e realizada",
      "Resultado visível da transformação",
      "Expressões de satisfação",
      "Ambiente ou contexto positivo"
    ],
    examples: "Pessoa sorrindo, resultado alcançado, depois da mudança"
  },
];

// Função para obter tipos de imagem baseado no template
const getImageTypes = (templateType?: string) => {
  if (templateType === "before_after") {
    return BEFORE_AFTER_IMAGE_TYPES;
  }
  return STANDARD_IMAGE_TYPES;
};

const IMAGE_TYPES = [
  { 
    id: "hook", 
    label: "GANCHO", 
    description: "Imagens com expressões fortes que prendem a atenção",
    tips: [
      "Close-ups de rosto com expressões de frustração, choque ou surpresa",
      "Pessoas em situações relatáveis (na balança, comendo, estressada)",
      "Antes/Depois lado a lado (muito viral)",
      "Evite imagens perfeitas - pessoas reais funcionam melhor"
    ],
    examples: "Mulher frustrada olhando para a balança, pessoa com expressão de choque"
  },
  { 
    id: "slide1", 
    label: "SLIDE 1", 
    description: "Imagens que ilustram o problema ou situação",
    tips: [
      "Montagens visuais mostrando o problema",
      "Pessoas em ação negativa (comendo fast-food, estressada)",
      "Ciclos de restrição/compulsão",
      "Gráficos ou dados visuais simples"
    ],
    examples: "Pessoa comendo escondido, geladeira aberta à noite, ciclo de dietas"
  },
  { 
    id: "slide2", 
    label: "SLIDE 2", 
    description: "Imagens de transformação e solução",
    tips: [
      "Pessoas felizes e saudáveis",
      "Preparação de comida saudável",
      "Transformação positiva",
      "Ambiente de cozinha acolhedor"
    ],
    examples: "Mulher sorrindo preparando salada, pessoa satisfeita após refeição"
  },
  { 
    id: "msgSub", 
    label: "MSG SUB", 
    description: "Screenshots de apps ou interfaces que mostram a solução",
    tips: [
      "Screenshots de apps de receitas/dieta",
      "Mockups de celular com interface",
      "Planos alimentares ou cardápios",
      "Evite logos de outros apps"
    ],
    examples: "Tela de app com plano alimentar, interface de receitas, dashboard de progresso"
  },
  { 
    id: "cta", 
    label: "CTA", 
    description: "Imagens que geram curiosidade e engajamento",
    tips: [
      "Pessoas interagindo com celular",
      "Expressões de curiosidade ou interesse",
      "Ambiente de conversa/comunidade",
      "Pessoa sorrindo para a câmera"
    ],
    examples: "Mulher curiosa olhando celular, pessoa digitando comentário"
  },
] as const;

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function ImagesStep({ projectId, batchId, templateType, onComplete }: ImagesStepProps) {
  // Obter tipos de imagem baseado no template
  const imageTypes = getImageTypes(templateType);
  const [activeTab, setActiveTab] = useState<string>("hook");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");
  const [showLibraryDialog, setShowLibraryDialog] = useState(false);
  const [showReferenceDialog, setShowReferenceDialog] = useState(false);
  const [selectedReferenceId, setSelectedReferenceId] = useState<number | null>(null);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generationStatus, setGenerationStatus] = useState("");
  const [newReferenceName, setNewReferenceName] = useState("");
  const [newReferenceDescription, setNewReferenceDescription] = useState("");
  const [showMockupDialog, setShowMockupDialog] = useState(false);
  const [mockupUrl, setMockupUrl] = useState("");
  const [mockupDescription, setMockupDescription] = useState("");
  const [generatingMockup, setGeneratingMockup] = useState(false);
  const [showPromptDialog, setShowPromptDialog] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");
  const [promptType, setPromptType] = useState<string>("");
  const [useGemini, setUseGemini] = useState(false);

  const { data: images, refetch } = trpc.image.list.useQuery({ projectId, batchId: batchId || undefined });
  const { data: carousels } = trpc.carousel.list.useQuery({ projectId });
  const { data: libraryImages, refetch: refetchLibrary } = trpc.imageLibrary.list.useQuery({});
  const { data: referenceImages, refetch: refetchReferences } = trpc.referenceImage.list.useQuery();
  
  const uploadImage = trpc.image.upload.useMutation({
    onSuccess: () => {
      refetch();
    },
    onError: (error) => {
      console.error("Upload error:", error);
      toast.error("Erro no upload: " + error.message);
    },
  });

  const deleteImage = trpc.image.delete.useMutation({
    onSuccess: () => {
      toast.success("Imagem removida!");
      refetch();
    },
  });

  const generateBatch = trpc.aiImage.generateBatch.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.generated} imagens geradas com sucesso!`);
      refetch();
      refetchLibrary();
      setGeneratingAI(false);
      setGenerationProgress(0);
      setGenerationStatus("");
    },
    onError: (error) => {
      toast.error("Erro ao gerar imagens: " + error.message);
      setGeneratingAI(false);
      setGenerationProgress(0);
      setGenerationStatus("");
    },
  });

  const createReference = trpc.referenceImage.create.useMutation({
    onSuccess: () => {
      toast.success("Imagem de referência salva!");
      refetchReferences();
      setShowReferenceDialog(false);
      setNewReferenceName("");
      setNewReferenceDescription("");
    },
    onError: (error) => {
      toast.error("Erro ao salvar referência: " + error.message);
    },
  });

  const deleteReference = trpc.referenceImage.delete.useMutation({
    onSuccess: () => {
      toast.success("Referência removida!");
      refetchReferences();
    },
  });

  const captureScreenshot = trpc.screenshot.capture.useMutation({
    onSuccess: () => {
      toast.success("Screenshot capturado!");
      refetch();
      setShowMockupDialog(false);
      setMockupUrl("");
    },
    onError: (error) => {
      toast.error("Erro ao capturar screenshot: " + error.message);
    },
  });

  // Gemini API
  const { data: geminiConfig } = trpc.gemini.isConfigured.useQuery();
  const geminiGenerateBatch = trpc.gemini.generateBatch.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.generated} imagens geradas com Gemini!`);
      refetch();
      refetchLibrary();
      setGeneratingAI(false);
      setGenerationProgress(0);
      setGenerationStatus("");
    },
    onError: (error) => {
      toast.error("Erro ao gerar com Gemini: " + error.message);
      setGeneratingAI(false);
      setGenerationProgress(0);
      setGenerationStatus("");
    },
  });

  const generateMockup = trpc.screenshot.generateMockup.useMutation({
    onSuccess: () => {
      toast.success("Mockup gerado com sucesso!");
      refetch();
      setShowMockupDialog(false);
      setMockupDescription("");
    },
    onError: (error) => {
      toast.error("Erro ao gerar mockup: " + error.message);
    },
  });

  const updateProject = trpc.project.update.useMutation({
    onSuccess: () => {
      onComplete();
    },
  });

  const getImagesByType = (type: string) => {
    return images?.filter((img) => img.type === type) || [];
  };

  const hasMinimumImages = () => {
    return imageTypes.every((type) => getImagesByType(type.id).length > 0);
  };

  // Calculate how many images are needed for each type
  const calculateNeededImages = (type: string) => {
    const totalCarousels = carousels?.length || 0;
    const existingImages = getImagesByType(type).length;
    const maxUsagePerImage = 3;
    const imagesNeeded = Math.ceil(totalCarousels / maxUsagePerImage);
    const imagesToGenerate = Math.max(0, imagesNeeded - existingImages);
    
    return {
      totalCarousels,
      existingImages,
      imagesNeeded,
      imagesToGenerate,
      maxUsagePerImage,
    };
  };

  // Handle automatic batch generation with Gemini (character consistency)
  const handleGenerateWithGemini = async (type: string) => {
    const needed = calculateNeededImages(type);
    
    if (needed.imagesToGenerate === 0) {
      toast.info("Você já tem imagens suficientes para este tipo!");
      return;
    }

    if (!geminiConfig?.configured) {
      toast.error("API do Gemini não configurada. Adicione GEMINI_API_KEY nas configurações.");
      return;
    }

    // Limit to 5 images at a time (Gemini is slower)
    const count = Math.min(needed.imagesToGenerate, 5);
    
    setGeneratingAI(true);
    setGenerationStatus(`Gerando ${count} imagens com Gemini (consistência de personagem)...`);
    setGenerationProgress(10);

    // Simulate progress while generating
    const progressInterval = setInterval(() => {
      setGenerationProgress(prev => Math.min(prev + 3, 90));
    }, 3000);

    try {
      // Get selected reference image IDs
      const referenceImageIds = selectedReferenceId ? [selectedReferenceId] : [];
      
      await geminiGenerateBatch.mutateAsync({
        projectId,
        type: type as any,
        count,
        referenceImageIds,
      });
      setGenerationProgress(100);
    } finally {
      clearInterval(progressInterval);
    }
  };

  // Get default prompt suggestion for type
  const getDefaultPromptSuggestion = (type: string): string => {
    const suggestions: Record<string, string> = {
      hook: "GANCHO: Imagem de impacto emocional - pessoa com expressão de frustração, choque ou desespero relacionada ao problema do nicho",
      slide1: "PROBLEMA: Imagem mostrando o erro ou situação negativa - pessoa cometendo um erro comum ou enfrentando dificuldades",
      slide2: "SOLUÇÃO: Imagem de transformação positiva - pessoa feliz, resultado positivo, ambiente acolhedor",
      msgSub: "APP: Mockup de celular mostrando interface de app ou dashboard relacionado ao nicho",
      cta: "ENGAJAMENTO: Pessoa curiosa ou interessada, pronta para agir, olhando para celular ou câmera",
    };
    return suggestions[type] || "";
  };

  // Open prompt dialog
  const handleOpenPromptDialog = (type: string, withGemini: boolean) => {
    setPromptType(type);
    setUseGemini(withGemini);
    setCustomPrompt("");
    setShowPromptDialog(true);
  };

  // Generate with custom prompt
  const handleGenerateWithCustomPrompt = async () => {
    const needed = calculateNeededImages(promptType);
    const count = Math.min(needed.imagesToGenerate || 5, 10);
    
    setShowPromptDialog(false);
    setGeneratingAI(true);
    setGenerationStatus(`Gerando ${count} imagens para ${imageTypes.find(t => t.id === promptType)?.label}...`);
    setGenerationProgress(10);

    const progressInterval = setInterval(() => {
      setGenerationProgress(prev => Math.min(prev + 5, 90));
    }, 2000);

    try {
      if (useGemini) {
        await geminiGenerateBatch.mutateAsync({
          projectId,
          type: promptType as any,
          count,
          customPrompt: customPrompt || undefined,
        });
      } else {
        await generateBatch.mutateAsync({
          projectId,
          type: promptType as any,
          count,
          referenceImageId: selectedReferenceId || undefined,
          customPrompt: customPrompt || undefined,
        });
      }
      setGenerationProgress(100);
    } finally {
      clearInterval(progressInterval);
    }
  };

  // Handle automatic batch generation (standard)
  const handleGenerateBatch = async (type: string) => {
    const needed = calculateNeededImages(type);
    
    if (needed.imagesToGenerate === 0) {
      toast.info("Você já tem imagens suficientes para este tipo!");
      return;
    }

    // Limit to 10 images at a time
    const count = Math.min(needed.imagesToGenerate, 10);
    
    setGeneratingAI(true);
    setGenerationStatus(`Gerando ${count} imagens para ${imageTypes.find(t => t.id === type)?.label}...`);
    setGenerationProgress(10);

    // Simulate progress while generating
    const progressInterval = setInterval(() => {
      setGenerationProgress(prev => Math.min(prev + 5, 90));
    }, 2000);

    try {
      await generateBatch.mutateAsync({
        projectId,
        type: type as any,
        count,
        referenceImageId: selectedReferenceId || undefined,
      });
      setGenerationProgress(100);
    } finally {
      clearInterval(progressInterval);
    }
  };

  const compressImage = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const img = new Image();

      img.onload = () => {
        const maxWidth = 1080;
        const maxHeight = 1920;
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);

        const quality = file.size > MAX_FILE_SIZE ? 0.7 : 0.9;
        const base64 = canvas.toDataURL("image/jpeg", quality);
        resolve(base64);
      };

      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const totalFiles = files.length;
    let uploaded = 0;

    for (const file of Array.from(files)) {
      try {
        setUploadProgress(`Enviando ${uploaded + 1}/${totalFiles}: ${file.name}`);
        
        const base64 = await compressImage(file);
        
        await uploadImage.mutateAsync({
          projectId,
          type: type as "hook" | "slide1" | "slide2" | "msgSub" | "cta",
          filename: file.name,
          base64Data: base64,
          mimeType: "image/jpeg",
        });
        
        uploaded++;
      } catch (error) {
        console.error("Error uploading file:", error);
        toast.error(`Erro ao enviar ${file.name}`);
      }
    }

    setUploading(false);
    setUploadProgress("");
    toast.success(`${uploaded} imagens enviadas com sucesso!`);
    e.target.value = "";
  };

  const handleAddFromLibrary = async (libraryImage: { url: string; type: string }) => {
    try {
      await uploadImage.mutateAsync({
        projectId,
        type: activeTab as "hook" | "slide1" | "slide2" | "msgSub" | "cta",
        filename: `library-${Date.now()}.png`,
        base64Data: libraryImage.url,
        mimeType: "image/png",
      });
      toast.success("Imagem adicionada da biblioteca!");
      setShowLibraryDialog(false);
    } catch (error) {
      toast.error("Erro ao adicionar imagem da biblioteca");
    }
  };

  const handleCreateReference = async (imageUrl: string) => {
    if (!newReferenceName) {
      toast.error("Digite um nome para a referência");
      return;
    }

    await createReference.mutateAsync({
      name: newReferenceName,
      description: newReferenceDescription || undefined,
      base64Data: imageUrl,
      mimeType: "image/jpeg",
    });
  };

  const handleComplete = () => {
    updateProject.mutate({
      id: projectId,
      status: "assembly",
    });
  };

  const totalCarousels = carousels?.length || 0;

  return (
    <Card className="bg-gray-900/50 border-gray-700">
      <CardHeader className="p-3 pb-2">
        <CardTitle className="flex items-center gap-2 text-white text-base">
          <ImageIcon className="h-4 w-4 text-yellow-400" />
          Upload de Imagens
        </CardTitle>
        <CardDescription className="text-gray-400 text-xs">
          {totalCarousels} carrosséis • Cada imagem pode ser usada 3x
        </CardDescription>
      </CardHeader>
      <CardContent className="p-3 pt-0 space-y-4">
        {/* Reference Images Section */}
        <div className="bg-indigo-900/30 rounded-lg p-3 border border-indigo-500/30">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="min-w-0">
              <h3 className="text-white font-semibold flex items-center gap-1.5 text-sm">
                <UserCircle className="h-4 w-4 text-indigo-400" />
                Referências
              </h3>
              <p className="text-indigo-300 text-xs truncate">
                Manter consistência nas imagens
              </p>
            </div>
            <Dialog open={showReferenceDialog} onOpenChange={setShowReferenceDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="border-indigo-500/50 text-indigo-400 h-7 px-2 text-xs flex-shrink-0">
                  <Upload className="h-3 w-3 mr-1" />
                  Adicionar
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-gray-900 border-gray-700">
                <DialogHeader>
                  <DialogTitle className="text-white">Nova Imagem de Referência</DialogTitle>
                  <DialogDescription className="text-gray-400">
                    Envie uma imagem para usar como referência na geração de novas imagens
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label className="text-white">Nome</Label>
                    <Input
                      value={newReferenceName}
                      onChange={(e) => setNewReferenceName(e.target.value)}
                      placeholder="Ex: Modelo principal"
                      className="bg-gray-800 border-gray-700 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-white">Descrição (opcional)</Label>
                    <Input
                      value={newReferenceDescription}
                      onChange={(e) => setNewReferenceDescription(e.target.value)}
                      placeholder="Ex: Mulher brasileira, cabelo castanho"
                      className="bg-gray-800 border-gray-700 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-white">Imagem</Label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const base64 = await compressImage(file);
                          handleCreateReference(base64);
                        }
                      }}
                      className="w-full text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-purple-600 file:text-white hover:file:bg-purple-700"
                    />
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          
          {referenceImages && referenceImages.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {referenceImages.map((ref) => (
                <div
                  key={ref.id}
                  onClick={() => setSelectedReferenceId(selectedReferenceId === ref.id ? null : ref.id)}
                  className={`relative cursor-pointer rounded-lg overflow-hidden border-2 transition-all ${
                    selectedReferenceId === ref.id
                      ? "border-indigo-400 ring-2 ring-indigo-400/50"
                      : "border-gray-700 hover:border-indigo-500/50"
                  }`}
                >
                  <img src={ref.url} alt={ref.name} className="w-16 h-16 object-cover" />
                  {selectedReferenceId === ref.id && (
                    <div className="absolute inset-0 bg-indigo-500/30 flex items-center justify-center">
                      <Check className="h-6 w-6 text-white" />
                    </div>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteReference.mutate({ id: ref.id });
                    }}
                    className="absolute top-0 right-0 p-1 bg-red-500/80 rounded-bl"
                  >
                    <Trash2 className="h-3 w-3 text-white" />
                  </button>
                </div>
              ))}
            </div>
          )}
          
          {selectedReferenceId && (
            <p className="text-indigo-300 text-sm mt-2 flex items-center gap-2">
              <Check className="h-4 w-4" />
              Referência selecionada será usada na geração de imagens
            </p>
          )}
        </div>

        {/* Generation Progress */}
        {generatingAI && (
          <div className="bg-purple-900/30 rounded-lg p-4 border border-purple-500/30">
            <div className="flex items-center gap-3 mb-3">
              <Loader2 className="h-5 w-5 text-purple-400 animate-spin" />
              <span className="text-purple-300">{generationStatus}</span>
            </div>
            <Progress value={generationProgress} className="h-2" />
            <p className="text-purple-400 text-sm mt-2">
              Isso pode levar alguns minutos. Não feche a página.
            </p>
          </div>
        )}

        {/* Image Type Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className={`grid bg-gray-800 ${imageTypes.length === 3 ? 'grid-cols-3' : 'grid-cols-5'}`}>
            {imageTypes.map((type) => {
              const count = getImagesByType(type.id).length;
              const needed = calculateNeededImages(type.id);
              const hasEnough = count >= needed.imagesNeeded;
              
              return (
                <TabsTrigger
                  key={type.id}
                  value={type.id}
                  className="data-[state=active]:bg-purple-600 relative"
                >
                  {type.label}
                  <span className={`ml-1 text-xs ${hasEnough ? "text-green-400" : "text-yellow-400"}`}>
                    ({count}/{needed.imagesNeeded})
                  </span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {imageTypes.map((type) => {
            const needed = calculateNeededImages(type.id);
            const hasEnough = needed.existingImages >= needed.imagesNeeded;
            
            return (
              <TabsContent key={type.id} value={type.id} className="mt-4">
                <div className="space-y-4">
                  {/* Descrição e Dicas */}
                  <div className="bg-gradient-to-r from-purple-900/50 to-indigo-900/50 rounded-lg p-4 border border-purple-500/20">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-white font-semibold text-lg mb-1">{type.description}</h3>
                        <p className="text-purple-300 text-sm italic">💡 {type.examples}</p>
                      </div>
                      <div className="flex gap-2">
                        {/* Botão Gerar com Gemini - Consistência de Personagem */}
                        {geminiConfig?.configured && (
                          <Button
                            variant="outline"
                            className="border-indigo-500/50 text-indigo-400 hover:bg-indigo-500/20"
                            disabled={generatingAI || hasEnough}
                            onClick={() => handleOpenPromptDialog(type.id, true)}
                          >
                            {generatingAI && activeTab === type.id && useGemini ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Gerando...
                              </>
                            ) : (
                              <>
                                <Wand2 className="h-4 w-4 mr-2" />
                                {hasEnough ? "Completo ✓" : `Gemini (${needed.imagesToGenerate})`}
                              </>
                            )}
                          </Button>
                        )}

                        {/* Botão Gerar com IA Padrão */}
                        <Button
                          variant="outline"
                          className="border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
                          disabled={generatingAI || hasEnough}
                          onClick={() => handleOpenPromptDialog(type.id, false)}
                        >
                          {generatingAI && activeTab === type.id && !useGemini ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Gerando...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-4 w-4 mr-2" />
                              {hasEnough ? "Completo ✓" : `IA Padrão (${needed.imagesToGenerate})`}
                            </>
                          )}
                        </Button>

                        {/* Botão Mockup - apenas para MSG SUB */}
                        {type.id === "msgSub" && (
                          <Dialog open={showMockupDialog} onOpenChange={setShowMockupDialog}>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                className="border-green-500/50 text-green-400 hover:bg-green-500/20"
                                disabled={generatingMockup}
                              >
                                <Smartphone className="h-4 w-4 mr-2" />
                                Mockup
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="bg-gray-900 border-gray-700 max-w-lg">
                              <DialogHeader>
                                <DialogTitle className="text-white flex items-center gap-2">
                                  <Smartphone className="h-5 w-5 text-green-400" />
                                  Gerar Mockup de Celular
                                </DialogTitle>
                                <DialogDescription className="text-gray-400">
                                  Gere um mockup de celular mostrando uma interface de app ou capture um screenshot de um site
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="p-4 bg-gray-800 rounded-lg">
                                  <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                                    <Globe className="h-4 w-4 text-blue-400" />
                                    Capturar de URL
                                  </h4>
                                  <Input
                                    value={mockupUrl}
                                    onChange={(e) => setMockupUrl(e.target.value)}
                                    placeholder="https://exemplo.com"
                                    className="bg-gray-700 border-gray-600 text-white mb-2"
                                  />
                                  <Button
                                    onClick={() => {
                                      if (mockupUrl) {
                                        setGeneratingMockup(true);
                                        captureScreenshot.mutate({ url: mockupUrl, projectId }, {
                                          onSettled: () => setGeneratingMockup(false)
                                        });
                                      }
                                    }}
                                    disabled={!mockupUrl || generatingMockup}
                                    className="w-full bg-blue-600 hover:bg-blue-700"
                                  >
                                    {captureScreenshot.isPending ? (
                                      <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Capturando...</>
                                    ) : (
                                      <><Globe className="h-4 w-4 mr-2" />Capturar Screenshot</>
                                    )}
                                  </Button>
                                </div>
                                <div className="text-center text-gray-500">ou</div>
                                <div className="p-4 bg-gray-800 rounded-lg">
                                  <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                                    <Sparkles className="h-4 w-4 text-purple-400" />
                                    Gerar com IA
                                  </h4>
                                  <Textarea
                                    value={mockupDescription}
                                    onChange={(e) => setMockupDescription(e.target.value)}
                                    placeholder="Descreva o mockup que você quer (ex: App de receitas com plano alimentar semanal)"
                                    className="bg-gray-700 border-gray-600 text-white mb-2 min-h-[80px]"
                                  />
                                  <Button
                                    onClick={() => {
                                      setGeneratingMockup(true);
                                      generateMockup.mutate({ projectId, description: mockupDescription || undefined }, {
                                        onSettled: () => setGeneratingMockup(false)
                                      });
                                    }}
                                    disabled={generatingMockup}
                                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500"
                                  >
                                    {generateMockup.isPending ? (
                                      <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Gerando...</>
                                    ) : (
                                      <><Sparkles className="h-4 w-4 mr-2" />Gerar Mockup com IA</>
                                    )}
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}

                        {/* Botão Biblioteca */}
                        <Dialog open={showLibraryDialog && activeTab === type.id} onOpenChange={(open) => setShowLibraryDialog(open)}>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              className="border-indigo-500/50 text-indigo-400 hover:bg-indigo-500/20"
                            >
                              <Library className="h-4 w-4 mr-2" />
                              Biblioteca
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="bg-gray-900 border-gray-700 max-w-2xl max-h-[80vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle className="text-white flex items-center gap-2">
                                <Library className="h-5 w-5 text-indigo-400" />
                                Biblioteca de Imagens
                              </DialogTitle>
                              <DialogDescription className="text-gray-400">
                                Selecione uma imagem da sua biblioteca para usar
                              </DialogDescription>
                            </DialogHeader>
                            <div className="grid grid-cols-3 gap-3 mt-4">
                              {libraryImages?.filter(img => img.type === type.id).map((img) => (
                                <div
                                  key={img.id}
                                  onClick={() => handleAddFromLibrary(img)}
                                  className="relative cursor-pointer rounded-lg overflow-hidden border-2 border-gray-700 hover:border-indigo-500 transition-all group"
                                >
                                  <img src={img.url} alt="" className="w-full aspect-[9/16] object-cover" />
                                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <span className="text-white text-sm">Usar esta</span>
                                  </div>
                                </div>
                              ))}
                              {(!libraryImages || libraryImages.filter(img => img.type === type.id).length === 0) && (
                                <p className="text-gray-500 col-span-3 text-center py-8">
                                  Nenhuma imagem na biblioteca para este tipo
                                </p>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>

                        {/* Botão Upload */}
                        <label className="cursor-pointer">
                          <input
                            type="file"
                            multiple
                            accept="image/png,image/jpeg,image/jpg,image/webp"
                            onChange={(e) => handleFileUpload(e, type.id)}
                            className="hidden"
                            disabled={uploading}
                          />
                          <Button
                            variant="outline"
                            className="border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/20"
                            disabled={uploading}
                            asChild
                          >
                            <span>
                              {uploading ? (
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              ) : (
                                <Upload className="h-4 w-4 mr-2" />
                              )}
                              Enviar
                            </span>
                          </Button>
                        </label>
                      </div>
                    </div>
                    
                    {/* Status de imagens necessárias */}
                    <div className={`p-3 rounded-lg ${hasEnough ? "bg-green-900/30 border border-green-500/30" : "bg-yellow-900/30 border border-yellow-500/30"}`}>
                      <p className={`text-sm ${hasEnough ? "text-green-300" : "text-yellow-300"}`}>
                        {hasEnough ? (
                          <>
                            <Check className="h-4 w-4 inline mr-2" />
                            Você tem {needed.existingImages} imagens - suficiente para {totalCarousels} carrosséis!
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-4 w-4 inline mr-2" />
                            Você tem {needed.existingImages} de {needed.imagesNeeded} imagens necessárias.
                            Faltam {needed.imagesToGenerate} imagens.
                          </>
                        )}
                      </p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 mt-3">
                      {type.tips.map((tip, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-sm">
                          <Check className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span className="text-purple-200">{tip}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Upload Progress */}
                  {uploading && uploadProgress && (
                    <div className="bg-yellow-900/30 rounded-lg p-3 border border-yellow-500/30">
                      <p className="text-yellow-300 text-sm flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {uploadProgress}
                      </p>
                    </div>
                  )}

                  {/* Grid de Imagens */}
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {getImagesByType(type.id).map((image) => (
                      <div
                        key={image.id}
                        className="relative group rounded-lg overflow-hidden border border-gray-700 hover:border-purple-500 transition-all"
                      >
                        <img
                          src={image.url}
                          alt={image.filename}
                          className="w-full aspect-[9/16] object-cover"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => deleteImage.mutate({ id: image.id })}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {getImagesByType(type.id).length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      <ImageIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Nenhuma imagem para {type.label}</p>
                      <p className="text-sm mt-2">
                        Clique em "Gerar com IA" ou "Enviar" para adicionar imagens
                      </p>
                    </div>
                  )}
                </div>
              </TabsContent>
            );
          })}
        </Tabs>

        {/* Summary and Continue Button */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-700">
          <div className="text-gray-400">
            {hasMinimumImages() ? (
              <span className="text-green-400 flex items-center gap-2">
                <Check className="h-5 w-5" />
                Todas as categorias têm pelo menos uma imagem!
              </span>
            ) : (
              <span className="text-yellow-400 flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Adicione pelo menos uma imagem em cada categoria
              </span>
            )}
          </div>
          <Button
            onClick={handleComplete}
            disabled={!hasMinimumImages() || updateProject.isPending}
            className="bg-gradient-to-r from-purple-500 to-pink-500 text-white"
          >
            {updateProject.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <ChevronRight className="h-4 w-4 mr-2" />
            )}
            Continuar para Montagem
          </Button>
        </div>
      </CardContent>

      {/* Dialog para editar prompt antes de gerar */}
      <Dialog open={showPromptDialog} onOpenChange={setShowPromptDialog}>
        <DialogContent className="bg-gray-900 border-gray-700 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-purple-400" />
              Gerar Imagens com {useGemini ? "Gemini" : "IA Padrão"}
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Personalize o prompt ou use a sugestão automática baseada no seu nicho
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Sugestão de tipo de imagem */}
            <div className="bg-purple-900/30 rounded-lg p-3 border border-purple-500/30">
              <p className="text-purple-300 text-sm font-medium mb-1">
                💡 Sugestão para {imageTypes.find(t => t.id === promptType)?.label}:
              </p>
              <p className="text-purple-200 text-sm">
                {getDefaultPromptSuggestion(promptType)}
              </p>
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
              onClick={handleGenerateWithCustomPrompt}
              className="bg-gradient-to-r from-purple-500 to-pink-500"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Gerar Imagens
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
