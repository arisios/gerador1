import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, FileText, Check, X, RefreshCw, ChevronRight, ChevronDown, ChevronUp, Edit2, Save } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface TextsStepProps {
  projectId: number;
  generationMode: "fast" | "assertive";
  batchId?: string;
  onComplete: () => void;
}

export function TextsStep({ projectId, generationMode, batchId, onComplete }: TextsStepProps) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({
    hookText: "",
    slide1Text: "",
    slide2Text: "",
    slide3Text: "",
    slide4Text: "",
    slide5Text: "",
    msgSubText: "",
    ctaText: "",
  });

  const { data: carousels, isLoading, refetch } = trpc.carousel.list.useQuery({ projectId, batchId });
  const { data: pains } = trpc.pain.list.useQuery({ projectId });
  
  const updateCarousel = trpc.carousel.update.useMutation({
    onSuccess: () => {
      toast.success("Carrossel atualizado!");
      refetch();
      setEditingId(null);
    },
  });

  const updateBatch = trpc.carousel.updateBatch.useMutation({
    onSuccess: () => {
      toast.success("Carrosséis atualizados!");
      refetch();
    },
  });

  const regenerate = trpc.carousel.regenerate.useMutation({
    onSuccess: () => {
      toast.success("Carrossel regenerado!");
      refetch();
    },
  });

  const updateProject = trpc.project.update.useMutation({
    onSuccess: () => {
      onComplete();
    },
  });

  const handleApprove = (id: number) => {
    updateCarousel.mutate({ id, status: "approved" });
  };

  const handleReject = (id: number) => {
    updateCarousel.mutate({ id, status: "rejected" });
  };

  const handleRegenerate = (id: number, painName: string) => {
    regenerate.mutate({ id, painName });
  };

  const handleApproveAll = () => {
    const pendingIds = carousels?.filter(c => c.status === "pending").map(c => c.id) || [];
    if (pendingIds.length > 0) {
      updateBatch.mutate({ ids: pendingIds, status: "approved" });
    }
  };

  const handleEdit = (carousel: typeof carousels extends (infer T)[] | undefined ? T : never) => {
    if (!carousel) return;
    setEditingId(carousel.id);
    setEditForm({
      hookText: carousel.hookText || "",
      slide1Text: carousel.slide1Text || "",
      slide2Text: carousel.slide2Text || "",
      slide3Text: carousel.slide3Text || "",
      slide4Text: carousel.slide4Text || "",
      slide5Text: carousel.slide5Text || "",
      msgSubText: carousel.msgSubText || "",
      ctaText: carousel.ctaText || "",
    });
  };

  const handleSaveEdit = () => {
    if (editingId) {
      updateCarousel.mutate({ id: editingId, ...editForm });
    }
  };

  const handleProceed = () => {
    const approvedCount = carousels?.filter(c => c.status === "approved").length || 0;
    if (approvedCount === 0) {
      toast.error("Aprove pelo menos um carrossel para continuar");
      return;
    }
    updateProject.mutate({ id: projectId, status: "images" });
  };

  const getPainName = (painId: number) => {
    return pains?.find(p => p.id === painId)?.name || "Dor";
  };

  const stats = {
    total: carousels?.length || 0,
    approved: carousels?.filter(c => c.status === "approved").length || 0,
    pending: carousels?.filter(c => c.status === "pending").length || 0,
    rejected: carousels?.filter(c => c.status === "rejected").length || 0,
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="bg-white/10 border-white/20 text-white">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-yellow-400" />
                Etapa 2: Revisão de Textos
              </CardTitle>
              <CardDescription className="text-purple-200">
                Revise, edite ou regenere os textos gerados pela IA
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline" className="border-green-500 text-green-400">
                {stats.approved} aprovados
              </Badge>
              <Badge variant="outline" className="border-yellow-500 text-yellow-400">
                {stats.pending} pendentes
              </Badge>
              <Badge variant="outline" className="border-red-500 text-red-400">
                {stats.rejected} rejeitados
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between mb-4">
            <Button
              variant="outline"
              onClick={handleApproveAll}
              className="border-green-500/50 text-green-400 hover:bg-green-500/20"
              disabled={stats.pending === 0 || updateBatch.isPending}
            >
              <Check className="h-4 w-4 mr-2" />
              Aprovar Todos Pendentes
            </Button>
            <Button
              onClick={handleProceed}
              className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
              disabled={stats.approved === 0 || updateProject.isPending}
            >
              {updateProject.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <>
                  Prosseguir para Imagens
                  <ChevronRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>

          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
            {carousels?.map((carousel) => (
              <Card 
                key={carousel.id}
                className={`bg-white/5 border-white/10 ${
                  carousel.status === "approved" ? "border-green-500/30" :
                  carousel.status === "rejected" ? "border-red-500/30" :
                  "border-yellow-500/30"
                }`}
              >
                <CardContent className="py-3">
                  <div 
                    className="flex items-center justify-between cursor-pointer"
                    onClick={() => setExpandedId(expandedId === carousel.id ? null : carousel.id)}
                  >
                    <div className="flex items-center gap-3">
                      <Badge 
                        className={`${
                          carousel.status === "approved" ? "bg-green-500/20 text-green-400" :
                          carousel.status === "rejected" ? "bg-red-500/20 text-red-400" :
                          "bg-yellow-500/20 text-yellow-400"
                        }`}
                      >
                        {carousel.number}
                      </Badge>
                      <span className="text-sm text-purple-300">{getPainName(carousel.painId)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {expandedId === carousel.id ? (
                        <ChevronUp className="h-4 w-4 text-purple-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-purple-400" />
                      )}
                    </div>
                  </div>

                  <p className="text-white mt-2 text-sm line-clamp-1">
                    <span className="text-yellow-400">Gancho:</span> {carousel.hookText}
                  </p>

                  {expandedId === carousel.id && (
                    <div className="mt-4 space-y-4">
                      {editingId === carousel.id ? (
                        <div className="space-y-3">
                          <div>
                            <label className="text-xs text-yellow-400 mb-1 block">GANCHO</label>
                            <Textarea
                              value={editForm.hookText}
                              onChange={(e) => setEditForm(prev => ({ ...prev, hookText: e.target.value }))}
                              className="bg-white/10 border-white/20 text-white text-sm"
                              rows={2}
                            />
                          </div>
                          <div>
                            <label className="text-xs text-blue-400 mb-1 block">SLIDE 1</label>
                            <Textarea
                              value={editForm.slide1Text}
                              onChange={(e) => setEditForm(prev => ({ ...prev, slide1Text: e.target.value }))}
                              className="bg-white/10 border-white/20 text-white text-sm"
                              rows={2}
                            />
                          </div>
                          <div>
                            <label className="text-xs text-green-400 mb-1 block">SLIDE 2</label>
                            <Textarea
                              value={editForm.slide2Text}
                              onChange={(e) => setEditForm(prev => ({ ...prev, slide2Text: e.target.value }))}
                              className="bg-white/10 border-white/20 text-white text-sm"
                              rows={2}
                            />
                          </div>
                          {/* Slides 3-5 apenas no modo assertivo e se o carrossel tiver esses slides */}
                          {generationMode === "assertive" && carousel.slideCount > 5 && (
                            <>
                              {carousel.slide3Text && (
                                <div>
                                  <label className="text-xs text-cyan-400 mb-1 block">SLIDE 3</label>
                                  <Textarea
                                    value={editForm.slide3Text}
                                    onChange={(e) => setEditForm(prev => ({ ...prev, slide3Text: e.target.value }))}
                                    className="bg-white/10 border-white/20 text-white text-sm"
                                    rows={2}
                                  />
                                </div>
                              )}
                              {carousel.slide4Text && (
                                <div>
                                  <label className="text-xs text-pink-400 mb-1 block">SLIDE 4</label>
                                  <Textarea
                                    value={editForm.slide4Text}
                                    onChange={(e) => setEditForm(prev => ({ ...prev, slide4Text: e.target.value }))}
                                    className="bg-white/10 border-white/20 text-white text-sm"
                                    rows={2}
                                  />
                                </div>
                              )}
                              {carousel.slide5Text && (
                                <div>
                                  <label className="text-xs text-teal-400 mb-1 block">SLIDE 5</label>
                                  <Textarea
                                    value={editForm.slide5Text}
                                    onChange={(e) => setEditForm(prev => ({ ...prev, slide5Text: e.target.value }))}
                                    className="bg-white/10 border-white/20 text-white text-sm"
                                    rows={2}
                                  />
                                </div>
                              )}
                            </>
                          )}
                          <div>
                            <label className="text-xs text-purple-400 mb-1 block">MSG SUBLIMINAR</label>
                            <Textarea
                              value={editForm.msgSubText}
                              onChange={(e) => setEditForm(prev => ({ ...prev, msgSubText: e.target.value }))}
                              className="bg-white/10 border-white/20 text-white text-sm"
                              rows={2}
                            />
                          </div>
                          <div>
                            <label className="text-xs text-orange-400 mb-1 block">CTA</label>
                            <Textarea
                              value={editForm.ctaText}
                              onChange={(e) => setEditForm(prev => ({ ...prev, ctaText: e.target.value }))}
                              className="bg-white/10 border-white/20 text-white text-sm"
                              rows={2}
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={handleSaveEdit}
                              className="bg-green-500 hover:bg-green-400 text-white"
                              disabled={updateCarousel.isPending}
                            >
                              <Save className="h-3 w-3 mr-1" />
                              Salvar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingId(null)}
                              className="border-white/20 text-white"
                            >
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="grid gap-2 text-sm">
                            <p><span className="text-blue-400">Slide 1:</span> <span className="text-white">{carousel.slide1Text}</span></p>
                            <p><span className="text-green-400">Slide 2:</span> <span className="text-white">{carousel.slide2Text}</span></p>
                            {/* Slides 3-5 apenas no modo assertivo */}
                            {generationMode === "assertive" && carousel.slideCount > 5 && (
                              <>
                                {carousel.slide3Text && <p><span className="text-cyan-400">Slide 3:</span> <span className="text-white">{carousel.slide3Text}</span></p>}
                                {carousel.slide4Text && <p><span className="text-pink-400">Slide 4:</span> <span className="text-white">{carousel.slide4Text}</span></p>}
                                {carousel.slide5Text && <p><span className="text-teal-400">Slide 5:</span> <span className="text-white">{carousel.slide5Text}</span></p>}
                              </>
                            )}
                            <p><span className="text-purple-400">Msg Sub:</span> <span className="text-white">{carousel.msgSubText}</span></p>
                            <p><span className="text-orange-400">CTA:</span> <span className="text-white">{carousel.ctaText}</span></p>
                          </div>
                          <div className="flex gap-2 pt-2 border-t border-white/10">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEdit(carousel)}
                              className="border-white/20 text-white hover:bg-white/10"
                            >
                              <Edit2 className="h-3 w-3 mr-1" />
                              Editar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRegenerate(carousel.id, getPainName(carousel.painId))}
                              className="border-white/20 text-white hover:bg-white/10"
                              disabled={regenerate.isPending}
                            >
                              <RefreshCw className="h-3 w-3 mr-1" />
                              Regenerar
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleApprove(carousel.id)}
                              className="bg-green-500/20 text-green-400 hover:bg-green-500/30"
                              disabled={carousel.status === "approved"}
                            >
                              <Check className="h-3 w-3 mr-1" />
                              Aprovar
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleReject(carousel.id)}
                              className="bg-red-500/20 text-red-400 hover:bg-red-500/30"
                              disabled={carousel.status === "rejected"}
                            >
                              <X className="h-3 w-3 mr-1" />
                              Rejeitar
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
