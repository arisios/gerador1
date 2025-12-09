import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Image as ImageIcon, Upload, Trash2, ChevronRight, Check, AlertCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface ImagesStepProps {
  projectId: number;
  onComplete: () => void;
}

const IMAGE_TYPES = [
  { id: "hook", label: "GANCHO", description: "Imagens para o gancho inicial" },
  { id: "slide1", label: "SLIDE 1", description: "Imagens para o primeiro slide" },
  { id: "slide2", label: "SLIDE 2", description: "Imagens para o segundo slide" },
  { id: "msgSub", label: "MSG SUB", description: "Imagens para mensagem subliminar" },
  { id: "cta", label: "CTA", description: "Imagens para call-to-action" },
] as const;

// Max file size: 5MB (to avoid payload too large errors)
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function ImagesStep({ projectId, onComplete }: ImagesStepProps) {
  const [activeTab, setActiveTab] = useState<string>("hook");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");

  const { data: images, refetch } = trpc.image.list.useQuery({ projectId });
  const { data: carousels } = trpc.carousel.list.useQuery({ projectId });
  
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

  const updateProject = trpc.project.update.useMutation({
    onSuccess: () => {
      onComplete();
    },
  });

  const getImagesByType = (type: string) => {
    return images?.filter(img => img.type === type) || [];
  };

  const compressImage = async (file: File, maxWidth: number = 1080): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      
      img.onload = () => {
        // Calculate new dimensions (maintain aspect ratio)
        let width = img.width;
        let height = img.height;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          // Compress to JPEG with 80% quality
          const compressedBase64 = canvas.toDataURL("image/jpeg", 0.8);
          resolve(compressedBase64);
        } else {
          reject(new Error("Canvas context not available"));
        }
      };
      
      img.onerror = () => reject(new Error("Failed to load image"));
      
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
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

  const handleProceed = () => {
    const totalImages = images?.length || 0;
    if (totalImages === 0) {
      toast.error("Envie pelo menos uma imagem para cada tipo");
      return;
    }

    // Check if all types have at least one image
    const missingTypes = IMAGE_TYPES.filter(type => getImagesByType(type.id).length === 0);
    if (missingTypes.length > 0) {
      toast.error(`Faltam imagens para: ${missingTypes.map(t => t.label).join(", ")}`);
      return;
    }

    updateProject.mutate({ id: projectId, status: "assembly" });
  };

  const approvedCarousels = carousels?.filter(c => c.status === "approved").length || 0;

  return (
    <div className="space-y-6">
      <Card className="bg-white/10 border-white/20 text-white">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-yellow-400" />
                Etapa 3: Upload de Imagens
              </CardTitle>
              <CardDescription className="text-purple-200">
                Envie imagens para cada tipo de slide. Elas serão reutilizadas entre os {approvedCarousels} carrosséis aprovados.
              </CardDescription>
            </div>
            <Button
              onClick={handleProceed}
              className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
              disabled={updateProject.isPending}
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
                  <div className="flex items-center justify-between">
                    <p className="text-purple-200 text-sm">{type.description}</p>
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
                          Enviar Imagens
                        </span>
                      </Button>
                    </label>
                  </div>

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
                        <span className="text-xs text-purple-300">Adicionar</span>
                      </div>
                    </label>
                  </div>

                  {getImagesByType(type.id).length === 0 && (
                    <div className="text-center py-8 text-purple-300">
                      <ImageIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>Nenhuma imagem enviada para {type.label}</p>
                      <p className="text-sm">Clique para enviar (máx 5MB por imagem)</p>
                    </div>
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>

          {/* Summary */}
          <div className="mt-6 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between text-sm">
              <div className="flex gap-4">
                {IMAGE_TYPES.map((type) => {
                  const count = getImagesByType(type.id).length;
                  return (
                    <div key={type.id} className="flex items-center gap-1">
                      {count > 0 ? (
                        <Check className="h-4 w-4 text-green-400" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border border-purple-400" />
                      )}
                      <span className={count > 0 ? "text-green-400" : "text-purple-400"}>
                        {type.label}: {count}
                      </span>
                    </div>
                  );
                })}
              </div>
              <span className="text-purple-200">
                Total: {images?.length || 0} imagens
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
