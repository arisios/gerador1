import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Image as ImageIcon, Upload, Trash2, ChevronRight, Check } from "lucide-react";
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

export function ImagesStep({ projectId, onComplete }: ImagesStepProps) {
  const [activeTab, setActiveTab] = useState<string>("hook");
  const [uploading, setUploading] = useState(false);

  const { data: images, refetch } = trpc.image.list.useQuery({ projectId });
  const { data: carousels } = trpc.carousel.list.useQuery({ projectId });
  
  const createImage = trpc.image.create.useMutation({
    onSuccess: () => {
      refetch();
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    
    for (const file of Array.from(files)) {
      try {
        // Validate file type
        const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "video/mp4", "video/webm"];
        if (!validTypes.includes(file.type)) {
          toast.error(`Formato inválido: ${file.name}`);
          continue;
        }

        // Convert to base64 for upload
        const reader = new FileReader();
        reader.onload = async () => {
          const base64 = reader.result as string;
          
          // For now, store as data URL (in production, upload to S3)
          await createImage.mutateAsync({
            projectId,
            type: type as "hook" | "slide1" | "slide2" | "msgSub" | "cta",
            filename: file.name,
            url: base64,
            fileKey: `${projectId}/${type}/${Date.now()}-${file.name}`,
            mimeType: file.type,
          });
        };
        reader.readAsDataURL(file);
      } catch (error) {
        toast.error(`Erro ao enviar: ${file.name}`);
      }
    }

    setUploading(false);
    toast.success("Imagens enviadas!");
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
                        accept="image/png,image/jpeg,image/jpg,image/webp,video/mp4,video/webm"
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
                        {image.mimeType.startsWith("video/") ? (
                          <video
                            src={image.url}
                            className="w-full h-full object-cover"
                            muted
                          />
                        ) : (
                          <img
                            src={image.url}
                            alt={image.filename}
                            className="w-full h-full object-cover"
                          />
                        )}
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
                        accept="image/png,image/jpeg,image/jpg,image/webp,video/mp4,video/webm"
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
                      <p className="text-sm">Arraste ou clique para enviar</p>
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
