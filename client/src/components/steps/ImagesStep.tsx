import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Image as ImageIcon, Upload, Trash2, ChevronRight, Check, AlertCircle, Sparkles, Library, UserCircle, Wand2, RefreshCw, Smartphone, Globe } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface ImagesStepProps {
  projectId: number;
  onComplete: () => void;
}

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

// Max file size: 5MB (to avoid payload too large errors)
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function ImagesStep({ projectId, onComplete }: ImagesStepProps) {
  const [activeTab, setActiveTab] = useState<string>("hook");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");
  const [showAIDialog, setShowAIDialog] = useState(false);
  const [showLibraryDialog, setShowLibraryDialog] = useState(false);
  const [showReferenceDialog, setShowReferenceDialog] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [selectedReferenceId, setSelectedReferenceId] = useState<number | null>(null);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [newReferenceName, setNewReferenceName] = useState("");
  const [newReferenceDescription, setNewReferenceDescription] = useState("");
  const [showMockupDialog, setShowMockupDialog] = useState(false);
  const [mockupUrl, setMockupUrl] = useState("");
  const [mockupDescription, setMockupDescription] = useState("");
  const [generatingMockup, setGeneratingMockup] = useState(false);

  const { data: images, refetch } = trpc.image.list.useQuery({ projectId });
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

  const generateAIImage = trpc.aiImage.generate.useMutation({
    onSuccess: () => {
      toast.success("Imagem gerada com sucesso!");
      refetch();
      refetchLibrary();
      setShowAIDialog(false);
      setAiPrompt("");
      setSelectedReferenceId(null);
    },
    onError: (error) => {
      toast.error("Erro ao gerar imagem: " + error.message);
    },
  });

  const generatePrompt = trpc.aiImage.generatePrompt.useMutation({
    onSuccess: (data) => {
      setAiPrompt(data.prompt || "");
      toast.success("Prompt gerado!");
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
    return IMAGE_TYPES.every((type) => getImagesByType(type.id).length > 0);
  };

  // Compress image before upload
  const compressImage = (file: File, maxWidth: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;
          
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
          
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Compress to JPEG with 0.8 quality
          const compressedBase64 = canvas.toDataURL("image/jpeg", 0.8);
          resolve(compressedBase64);
        };
        img.onerror = reject;
        img.src = e.target?.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const fileArray = Array.from(files);
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < fileArray.length; i++) {
      const file = fileArray[i];
      setUploadProgress(`Enviando ${i + 1} de ${fileArray.length}: ${file.name}`);
      
      try {
        // Validate file type
        const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
        if (!validTypes.includes(file.type)) {
          toast.error(`Formato inválido: ${file.name}. Use PNG, JPG ou WebP.`);
          errorCount++;
          continue;
        }

        // Check file size and compress if needed
        let base64Data: string;
        
        if (file.size > MAX_FILE_SIZE) {
          toast.info(`Comprimindo ${file.name}...`);
          base64Data = await compressImage(file, 1080);
        } else {
          // Read file as base64
          base64Data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => reject(new Error("Failed to read file"));
            reader.readAsDataURL(file);
          });
        }

        // Upload to S3 via backend
        await uploadImage.mutateAsync({
          projectId,
          type: type as "hook" | "slide1" | "slide2" | "msgSub" | "cta",
          filename: file.name,
          base64Data,
          mimeType: file.type,
        });
        
        successCount++;
      } catch (error) {
        console.error(`Error uploading ${file.name}:`, error);
        toast.error(`Erro ao enviar: ${file.name}`);
        errorCount++;
      }
    }

    setUploading(false);
    setUploadProgress("");
    
    if (successCount > 0) {
      toast.success(`${successCount} imagem(ns) enviada(s) com sucesso!`);
    }
    if (errorCount > 0) {
      toast.error(`${errorCount} imagem(ns) falharam no upload.`);
    }
    
    e.target.value = "";
  };

  const handleReferenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      let base64Data: string;
      if (file.size > MAX_FILE_SIZE) {
        base64Data = await compressImage(file, 1080);
      } else {
        base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsDataURL(file);
        });
      }

      await createReference.mutateAsync({
        name: newReferenceName || file.name,
        description: newReferenceDescription || undefined,
        base64Data,
        mimeType: file.type,
      });
    } catch (error) {
      console.error("Error uploading reference:", error);
      toast.error("Erro ao enviar imagem de referência");
    }
    
    e.target.value = "";
  };

  const handleGenerateAI = async () => {
    setGeneratingAI(true);
    try {
      await generateAIImage.mutateAsync({
        projectId,
        type: activeTab as "hook" | "slide1" | "slide2" | "msgSub" | "cta",
        prompt: aiPrompt || undefined,
        referenceImageId: selectedReferenceId || undefined,
        saveToLibrary: true,
      });
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleProceed = () => {
    updateProject.mutate({ id: projectId, status: "assembly" });
  };

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-yellow-400" />
              Etapa 3: Upload de Imagens
            </CardTitle>
            <CardDescription className="text-purple-200">
              Envie imagens para cada tipo de slide ou gere com IA
            </CardDescription>
          </div>
          <Button
            onClick={handleProceed}
            disabled={!hasMinimumImages() || updateProject.isPending}
            className="bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold"
          >
            {updateProject.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <>
                Montar Carrosséis
                <ChevronRight className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Upload Progress */}
        {uploading && (
          <div className="mb-4 p-3 bg-yellow-500/20 border border-yellow-500/30 rounded-lg flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-yellow-400" />
            <span className="text-yellow-200">{uploadProgress || "Enviando..."}</span>
          </div>
        )}

        {/* File size warning */}
        <div className="mb-4 p-3 bg-blue-500/20 border border-blue-500/30 rounded-lg flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-blue-400" />
          <span className="text-blue-200 text-sm">
            Imagens maiores que 5MB serão automaticamente comprimidas. Formatos aceitos: PNG, JPG, WebP.
          </span>
        </div>

        {/* Reference Images Section */}
        <div className="mb-6 p-4 bg-gradient-to-r from-indigo-900/30 to-purple-900/30 rounded-lg border border-indigo-500/20">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <UserCircle className="h-5 w-5 text-indigo-400" />
              <h3 className="text-white font-semibold">Imagens de Referência</h3>
            </div>
            <Dialog open={showReferenceDialog} onOpenChange={setShowReferenceDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="border-indigo-500/50 text-indigo-400 hover:bg-indigo-500/20">
                  <Upload className="h-4 w-4 mr-2" />
                  Adicionar Referência
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-gray-900 border-gray-700">
                <DialogHeader>
                  <DialogTitle className="text-white">Nova Imagem de Referência</DialogTitle>
                  <DialogDescription className="text-gray-400">
                    Adicione uma imagem de referência para manter consistência na geração com IA (ex: mesma pessoa em diferentes situações)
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
                    <Textarea
                      value={newReferenceDescription}
                      onChange={(e) => setNewReferenceDescription(e.target.value)}
                      placeholder="Ex: Mulher de 30 anos, cabelo castanho"
                      className="bg-gray-800 border-gray-700 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-white">Imagem</Label>
                    <label className="cursor-pointer block">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleReferenceUpload}
                        className="hidden"
                      />
                      <div className="border-2 border-dashed border-gray-600 rounded-lg p-8 text-center hover:border-indigo-500 transition-colors">
                        <Upload className="h-8 w-8 mx-auto text-gray-500 mb-2" />
                        <p className="text-gray-400">Clique para selecionar</p>
                      </div>
                    </label>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <p className="text-indigo-200 text-sm mb-3">
            Use imagens de referência para gerar variações consistentes com IA (mesma pessoa em diferentes situações)
          </p>
          {referenceImages && referenceImages.length > 0 ? (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {referenceImages.map((ref) => (
                <div
                  key={ref.id}
                  className={`relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
                    selectedReferenceId === ref.id
                      ? "border-indigo-500 ring-2 ring-indigo-500/50"
                      : "border-gray-600 hover:border-indigo-400"
                  }`}
                  onClick={() => setSelectedReferenceId(selectedReferenceId === ref.id ? null : ref.id)}
                >
                  <img src={ref.url} alt={ref.name} className="w-full h-full object-cover" />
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
                    className="absolute top-1 right-1 p-1 bg-red-500 rounded-full opacity-0 group-hover:opacity-100 hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="h-3 w-3 text-white" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">Nenhuma imagem de referência adicionada</p>
          )}
          {selectedReferenceId && (
            <p className="text-indigo-400 text-sm mt-2">
              ✓ Referência selecionada - será usada na próxima geração com IA
            </p>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-5 bg-white/10">
            {IMAGE_TYPES.map((type) => {
              const count = getImagesByType(type.id).length;
              return (
                <TabsTrigger 
                  key={type.id} 
                  value={type.id}
                  className="data-[state=active]:bg-yellow-500 data-[state=active]:text-black relative"
                >
                  {type.label}
                  {count > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full text-xs flex items-center justify-center text-white">
                      {count}
                    </span>
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {IMAGE_TYPES.map((type) => (
            <TabsContent key={type.id} value={type.id} className="mt-4">
              <div className="space-y-4">
                {/* Descrição e Dicas */}
                <div className="bg-gradient-to-r from-purple-900/50 to-indigo-900/50 rounded-lg p-4 border border-purple-500/20">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="text-white font-semibold text-lg mb-1">{type.description}</h3>
                      <p className="text-purple-300 text-sm italic">"💡 {type.examples}"</p>
                    </div>
                    <div className="flex gap-2">
                      {/* Botão Gerar com IA */}
                      <Dialog open={showAIDialog && activeTab === type.id} onOpenChange={(open) => {
                        setShowAIDialog(open);
                        if (!open) {
                          setAiPrompt("");
                        }
                      }}>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            className="border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
                            disabled={generatingAI}
                          >
                            <Sparkles className="h-4 w-4 mr-2" />
                            Gerar com IA
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-gray-900 border-gray-700 max-w-lg">
                          <DialogHeader>
                            <DialogTitle className="text-white flex items-center gap-2">
                              <Sparkles className="h-5 w-5 text-purple-400" />
                              Gerar Imagem com IA
                            </DialogTitle>
                            <DialogDescription className="text-gray-400">
                              Descreva a imagem que você quer gerar ou use o prompt automático
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <Label className="text-white">Prompt</Label>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => generatePrompt.mutate({ type: type.id as any })}
                                  disabled={generatePrompt.isPending}
                                  className="text-purple-400 hover:text-purple-300"
                                >
                                  {generatePrompt.isPending ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <>
                                      <Wand2 className="h-4 w-4 mr-1" />
                                      Gerar Prompt
                                    </>
                                  )}
                                </Button>
                              </div>
                              <Textarea
                                value={aiPrompt}
                                onChange={(e) => setAiPrompt(e.target.value)}
                                placeholder={`Descreva a imagem para ${type.label}...`}
                                className="bg-gray-800 border-gray-700 text-white min-h-[100px]"
                              />
                            </div>
                            {selectedReferenceId && (
                              <div className="p-3 bg-indigo-900/30 rounded-lg border border-indigo-500/30">
                                <p className="text-indigo-300 text-sm flex items-center gap-2">
                                  <UserCircle className="h-4 w-4" />
                                  Usando imagem de referência selecionada
                                </p>
                              </div>
                            )}
                          </div>
                          <DialogFooter>
                            <Button
                              onClick={handleGenerateAI}
                              disabled={generatingAI}
                              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white"
                            >
                              {generatingAI ? (
                                <>
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  Gerando...
                                </>
                              ) : (
                                <>
                                  <Sparkles className="h-4 w-4 mr-2" />
                                  Gerar Imagem
                                </>
                              )}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>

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
                  <div className="grid grid-cols-2 gap-2">
                    {type.tips.map((tip, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm">
                        <Check className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                        <span className="text-purple-200">{tip}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Grid de Imagens */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {getImagesByType(type.id).map((image) => (
                    <div 
                      key={image.id}
                      className="relative group aspect-[9/16] bg-white/5 rounded-lg overflow-hidden border border-white/10"
                    >
                      <img
                        src={image.url}
                        alt={image.filename}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Button
                          size="icon"
                          variant="destructive"
                          onClick={() => deleteImage.mutate({ id: image.id })}
                          className="h-8 w-8"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-1">
                        <p className="text-xs text-white truncate">{image.filename}</p>
                      </div>
                    </div>
                  ))}

                  {/* Upload placeholder */}
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/jpg,image/webp"
                      onChange={(e) => handleFileUpload(e, type.id)}
                      className="hidden"
                      disabled={uploading}
                    />
                    <div className="aspect-[9/16] bg-white/5 rounded-lg border-2 border-dashed border-white/20 flex flex-col items-center justify-center hover:border-yellow-500/50 hover:bg-yellow-500/5 transition-colors">
                      <Upload className="h-8 w-8 text-purple-400 mb-2" />
                      <span className="text-purple-300 text-sm">Upload</span>
                    </div>
                  </label>
                </div>

                {/* Library Images for this type */}
                {libraryImages && libraryImages.filter(img => img.type === type.id).length > 0 && (
                  <div className="mt-4 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                    <div className="flex items-center gap-2 mb-3">
                      <Library className="h-4 w-4 text-green-400" />
                      <h4 className="text-white font-medium">Biblioteca de Imagens Geradas</h4>
                    </div>
                    <div className="flex gap-3 overflow-x-auto pb-2">
                      {libraryImages.filter(img => img.type === type.id).map((libImg) => (
                        <div
                          key={libImg.id}
                          className="relative flex-shrink-0 w-24 h-40 rounded-lg overflow-hidden border border-gray-600 hover:border-green-500 transition-colors cursor-pointer group"
                          onClick={async () => {
                            // Copy to project images
                            await uploadImage.mutateAsync({
                              projectId,
                              type: type.id as any,
                              filename: `library-${libImg.id}.png`,
                              base64Data: libImg.url, // URL will be handled by backend
                              mimeType: "image/png",
                            });
                            toast.success("Imagem adicionada da biblioteca!");
                          }}
                        >
                          <img src={libImg.url} alt="Library" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-green-500/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="text-white text-xs font-medium">Usar</span>
                          </div>
                          <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-1">
                            <p className="text-xs text-gray-300">Usado {libImg.usageCount}x</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>

        {/* Summary */}
        <div className="mt-6 p-4 bg-white/5 rounded-lg">
          <h4 className="text-white font-medium mb-2">Resumo</h4>
          <div className="grid grid-cols-5 gap-2">
            {IMAGE_TYPES.map((type) => {
              const count = getImagesByType(type.id).length;
              return (
                <div
                  key={type.id}
                  className={`p-2 rounded text-center ${
                    count > 0 ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
                  }`}
                >
                  <div className="text-lg font-bold">{count}</div>
                  <div className="text-xs">{type.label}</div>
                </div>
              );
            })}
          </div>
          {!hasMinimumImages() && (
            <p className="text-yellow-400 text-sm mt-3">
              ⚠️ Envie pelo menos 1 imagem em cada categoria para continuar
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
