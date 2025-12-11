import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ArrowLeft, ArrowRight, Sparkles, Image, Video, Check, RefreshCw } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation, useParams } from "wouter";
import { Link } from "wouter";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { CAROUSEL_TEMPLATES } from "../../../shared/carouselTemplates";
import { REEL_TEMPLATES } from "../../../shared/reelTemplates";

type ContentItem = {
  id: string;
  painId: number;
  painName: string;
  type: "carousel" | "reel";
  suggestedTemplate: string;
  selectedTemplate: string;
  index: number;
};

export default function ProjectTemplates() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id || "0");
  
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const { data: project, isLoading: projectLoading } = trpc.project.getById.useQuery(
    { id: projectId },
    { enabled: projectId > 0 }
  );

  const { data: pains, isLoading: painsLoading } = trpc.pain.list.useQuery(
    { projectId },
    { enabled: projectId > 0 }
  );

  const suggestTemplates = trpc.content.suggestTemplates.useMutation({
    onSuccess: (data) => {
      setContentItems(data.items);
      setIsSuggesting(false);
      toast.success("Templates sugeridos pela IA!");
    },
    onError: (error) => {
      toast.error("Erro ao sugerir templates: " + error.message);
      setIsSuggesting(false);
    },
  });

  const generateContent = trpc.content.generateFromTemplates.useMutation({
    onSuccess: () => {
      toast.success("Textos gerados! Agora vamos preparar as imagens.");
      navigate(`/project/${projectId}/images`);
    },
    onError: (error) => {
      toast.error("Erro ao gerar conteúdos: " + error.message);
      setIsGenerating(false);
    },
  });

  // Generate content items from selected pains
  useEffect(() => {
    if (pains && pains.length > 0 && contentItems.length === 0) {
      const items: ContentItem[] = [];
      let index = 0;

      pains.forEach((pain) => {
        if (pain.isSelected) {
          // Add carousels
          for (let i = 0; i < (pain.selectedCarousels || 0); i++) {
            items.push({
              id: `carousel-${pain.id}-${i}`,
              painId: pain.id,
              painName: pain.name,
              type: "carousel",
              suggestedTemplate: "",
              selectedTemplate: "educational",
              index: index++,
            });
          }
          // Add reels
          for (let i = 0; i < (pain.selectedReels || 0); i++) {
            items.push({
              id: `reel-${pain.id}-${i}`,
              painId: pain.id,
              painName: pain.name,
              type: "reel",
              suggestedTemplate: "",
              selectedTemplate: "tutorial",
              index: index++,
            });
          }
        }
      });

      setContentItems(items);
    }
  }, [pains, contentItems.length]);

  const handleSuggestTemplates = () => {
    if (!project || !pains) return;
    setIsSuggesting(true);
    
    const selectedPains = pains.filter(p => p.isSelected);
    suggestTemplates.mutate({
      projectId,
      niche: project.niche,
      solution: project.solution || undefined,
      pains: selectedPains.map(p => ({
        id: p.id,
        name: p.name,
        description: p.description || "",
        category: p.category as "common" | "secondary" | "unexplored",
        carousels: p.selectedCarousels || 0,
        reels: p.selectedReels || 0,
      })),
    });
  };

  const handleTemplateChange = (itemId: string, template: string) => {
    setContentItems(prev =>
      prev.map(item =>
        item.id === itemId ? { ...item, selectedTemplate: template } : item
      )
    );
  };

  const handleGenerate = () => {
    setIsGenerating(true);
    generateContent.mutate({
      projectId,
      items: contentItems.map(item => ({
        painId: item.painId,
        type: item.type,
        templateType: item.selectedTemplate,
      })),
    });
  };

  const carouselItems = contentItems.filter(i => i.type === "carousel");
  const reelItems = contentItems.filter(i => i.type === "reel");

  if (!isAuthenticated) return null;
  if (projectLoading || painsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href={`/project/${projectId}/discovery`}>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-white">{project?.name}</h1>
              <p className="text-sm text-purple-200">Tipos de Conteúdo</p>
            </div>
          </div>
          
          <Button
            onClick={handleGenerate}
            disabled={isGenerating || contentItems.length === 0}
            className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Gerando...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Gerar Conteúdos
              </>
            )}
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* AI Suggestion Button */}
        <Card className="bg-white/10 border-white/20 text-white mb-8">
          <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-yellow-400" />
                Sugestão Inteligente
              </h3>
              <p className="text-purple-200 text-sm">
                A IA pode sugerir o melhor tipo de template para cada conteúdo baseado na dor
              </p>
            </div>
            <Button
              onClick={handleSuggestTemplates}
              disabled={isSuggesting}
              variant="outline"
              className="border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10"
            >
              {isSuggesting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analisando...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Sugerir Templates
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Summary */}
        <div className="flex gap-4 mb-8">
          <Badge variant="secondary" className="bg-blue-500/20 text-blue-300 px-4 py-2">
            <Image className="h-4 w-4 mr-2" />
            {carouselItems.length} Carrosséis
          </Badge>
          <Badge variant="secondary" className="bg-pink-500/20 text-pink-300 px-4 py-2">
            <Video className="h-4 w-4 mr-2" />
            {reelItems.length} Reels
          </Badge>
        </div>

        {/* Carousels Section */}
        {carouselItems.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Image className="h-5 w-5 text-blue-400" />
              Carrosséis
            </h2>
            <div className="grid gap-3">
              {carouselItems.map((item, idx) => (
                <Card key={item.id} className="bg-white/5 border-white/10 text-white">
                  <CardContent className="p-4 flex flex-col md:flex-row md:items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">#{idx + 1}</Badge>
                        <span className="font-medium">{item.painName}</span>
                      </div>
                      {item.suggestedTemplate && (
                        <p className="text-xs text-yellow-400 mt-1">
                          <Sparkles className="h-3 w-3 inline mr-1" />
                          IA sugeriu: {CAROUSEL_TEMPLATES.find(t => t.id === item.suggestedTemplate)?.name || item.suggestedTemplate}
                        </p>
                      )}
                    </div>
                    <Select
                      value={item.selectedTemplate}
                      onValueChange={(value) => handleTemplateChange(item.id, value)}
                    >
                      <SelectTrigger className="w-[200px] bg-white/10 border-white/20 text-white">
                        <SelectValue placeholder="Tipo de carrossel" />
                      </SelectTrigger>
                      <SelectContent>
                        {CAROUSEL_TEMPLATES.map((template) => (
                          <SelectItem key={template.id} value={template.id}>
                            <span className="mr-2">{template.icon}</span>
                            {template.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Reels Section */}
        {reelItems.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Video className="h-5 w-5 text-pink-400" />
              Reels
            </h2>
            <div className="grid gap-3">
              {reelItems.map((item, idx) => (
                <Card key={item.id} className="bg-white/5 border-white/10 text-white">
                  <CardContent className="p-4 flex flex-col md:flex-row md:items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">#{idx + 1}</Badge>
                        <span className="font-medium">{item.painName}</span>
                      </div>
                      {item.suggestedTemplate && (
                        <p className="text-xs text-yellow-400 mt-1">
                          <Sparkles className="h-3 w-3 inline mr-1" />
                          IA sugeriu: {REEL_TEMPLATES.find(t => t.id === item.suggestedTemplate)?.name || item.suggestedTemplate}
                        </p>
                      )}
                    </div>
                    <Select
                      value={item.selectedTemplate}
                      onValueChange={(value) => handleTemplateChange(item.id, value)}
                    >
                      <SelectTrigger className="w-[200px] bg-white/10 border-white/20 text-white">
                        <SelectValue placeholder="Tipo de reel" />
                      </SelectTrigger>
                      <SelectContent>
                        {REEL_TEMPLATES.map((template) => (
                          <SelectItem key={template.id} value={template.id}>
                            <span className="mr-2">{template.icon}</span>
                            {template.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {contentItems.length === 0 && (
          <Card className="bg-white/10 border-white/20 text-white">
            <CardContent className="p-8 text-center">
              <p className="text-purple-200">
                Nenhum conteúdo selecionado. Volte para a etapa anterior e selecione as dores.
              </p>
              <Link href={`/project/${projectId}/discovery`}>
                <Button variant="outline" className="mt-4 border-white/20 text-white hover:bg-white/10">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar para Seleção
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Fixed Bottom Bar */}
      {contentItems.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-black/80 backdrop-blur-sm border-t border-white/10 p-4 md:hidden">
          <Button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Gerando...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Gerar {contentItems.length} Conteúdos
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
