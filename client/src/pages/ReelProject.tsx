import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  ArrowLeft, Check, ChevronLeft, ChevronRight, Edit2, Film, Loader2, 
  Mic, Play, Plus, RefreshCw, Sparkles, Trash2, Video, X, Wand2,
  CheckCircle, XCircle
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Link, useParams } from "wouter";

type ReelScript = {
  id: number;
  projectId: number;
  title: string;
  hookText: string | null;
  hookDuration: number;
  slide1Text: string | null;
  slide1Duration: number;
  slide2Text: string | null;
  slide2Duration: number;
  slide3Text: string | null;
  slide3Duration: number;
  ctaText: string | null;
  ctaDuration: number;
  totalDuration: number;
  status: "draft" | "approved" | "rejected";
  createdAt: Date;
  updatedAt: Date;
};

export default function ReelProject() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id || "0");
  
  const [currentScriptIndex, setCurrentScriptIndex] = useState(0);
  const [editingScript, setEditingScript] = useState<ReelScript | null>(null);
  const [generateCount, setGenerateCount] = useState(3);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  
  // Queries
  const { data: project, isLoading: projectLoading } = trpc.reelProject.get.useQuery(
    { id: projectId },
    { enabled: projectId > 0 }
  );
  
  const { data: scripts, isLoading: scriptsLoading, refetch: refetchScripts } = trpc.reelScript.list.useQuery(
    { projectId },
    { enabled: projectId > 0 }
  );
  
  // Mutations
  const generateScripts = trpc.reelScript.generate.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.count} roteiros gerados!`);
      refetchScripts();
      setShowGenerateDialog(false);
    },
    onError: (error) => {
      toast.error("Erro ao gerar roteiros: " + error.message);
    },
  });
  
  const updateScript = trpc.reelScript.update.useMutation({
    onSuccess: () => {
      toast.success("Roteiro atualizado!");
      refetchScripts();
      setEditingScript(null);
    },
    onError: (error) => {
      toast.error("Erro ao atualizar: " + error.message);
    },
  });
  
  const approveScript = trpc.reelScript.approve.useMutation({
    onSuccess: () => {
      toast.success("Roteiro aprovado!");
      refetchScripts();
    },
    onError: (error) => {
      toast.error("Erro ao aprovar: " + error.message);
    },
  });
  
  const rejectScript = trpc.reelScript.reject.useMutation({
    onSuccess: () => {
      toast.success("Roteiro rejeitado!");
      refetchScripts();
    },
    onError: (error) => {
      toast.error("Erro ao rejeitar: " + error.message);
    },
  });
  
  const deleteScript = trpc.reelScript.delete.useMutation({
    onSuccess: () => {
      toast.success("Roteiro excluído!");
      refetchScripts();
      if (currentScriptIndex > 0) {
        setCurrentScriptIndex(currentScriptIndex - 1);
      }
    },
    onError: (error) => {
      toast.error("Erro ao excluir: " + error.message);
    },
  });
  
  const approveAllScripts = trpc.reelScript.approveAll.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.count} roteiros aprovados!`);
      refetchScripts();
    },
    onError: (error) => {
      toast.error("Erro ao aprovar: " + error.message);
    },
  });
  
  const deleteAllScripts = trpc.reelScript.deleteAll.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.count} roteiros excluídos!`);
      refetchScripts();
      setCurrentScriptIndex(0);
    },
    onError: (error) => {
      toast.error("Erro ao excluir: " + error.message);
    },
  });

  if (projectLoading || scriptsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
        <p className="text-white mb-4">Projeto não encontrado</p>
        <Link href="/">
          <Button variant="outline" className="text-white border-white/20">
            Voltar
          </Button>
        </Link>
      </div>
    );
  }

  const draftScripts = scripts?.filter(s => s.status === "draft") || [];
  const approvedScripts = scripts?.filter(s => s.status === "approved") || [];
  const currentScript = draftScripts[currentScriptIndex];

  const handleSaveEdit = () => {
    if (!editingScript) return;
    updateScript.mutate({
      id: editingScript.id,
      title: editingScript.title,
      hookText: editingScript.hookText || undefined,
      slide1Text: editingScript.slide1Text || undefined,
      slide2Text: editingScript.slide2Text || undefined,
      slide3Text: editingScript.slide3Text || undefined,
      ctaText: editingScript.ctaText || undefined,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-2 flex-1">
            <Film className="h-6 w-6 text-pink-400" />
            <div>
              <h1 className="text-xl font-bold text-white">{project.name}</h1>
              <p className="text-sm text-purple-200">Nicho: {project.niche}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs ${
              project.status === 'complete' ? 'bg-green-500/20 text-green-300' :
              project.status === 'preview' ? 'bg-blue-500/20 text-blue-300' :
              project.status === 'voice' ? 'bg-orange-500/20 text-orange-300' :
              project.status === 'videos' ? 'bg-yellow-500/20 text-yellow-300' :
              'bg-pink-500/20 text-pink-300'
            }`}>
              {project.status === 'script' ? 'Roteiros' :
               project.status === 'videos' ? 'Vídeos' :
               project.status === 'voice' ? 'Narração' :
               project.status === 'preview' ? 'Preview' :
               'Completo'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-white/10 border-white/20 text-white">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-pink-400">{scripts?.length || 0}</p>
              <p className="text-sm text-purple-200">Total de Roteiros</p>
            </CardContent>
          </Card>
          <Card className="bg-white/10 border-white/20 text-white">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-yellow-400">{draftScripts.length}</p>
              <p className="text-sm text-purple-200">Pendentes</p>
            </CardContent>
          </Card>
          <Card className="bg-white/10 border-white/20 text-white">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-green-400">{approvedScripts.length}</p>
              <p className="text-sm text-purple-200">Aprovados</p>
            </CardContent>
          </Card>
          <Card className="bg-white/10 border-white/20 text-white">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-blue-400">0</p>
              <p className="text-sm text-purple-200">Finalizados</p>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4 mb-8">
          <Button
            onClick={() => setShowGenerateDialog(true)}
            className="bg-pink-500 hover:bg-pink-400 text-white"
          >
            <Wand2 className="h-4 w-4 mr-2" />
            Gerar Roteiros com IA
          </Button>
          
          {draftScripts.length > 0 && (
            <>
              <Button
                onClick={() => approveAllScripts.mutate({ projectId })}
                disabled={approveAllScripts.isPending}
                className="bg-green-500 hover:bg-green-400 text-white"
              >
                {approveAllScripts.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <CheckCircle className="h-4 w-4 mr-2" />
                )}
                Aprovar Todos ({draftScripts.length})
              </Button>
              
              <Button
                onClick={() => deleteAllScripts.mutate({ projectId })}
                disabled={deleteAllScripts.isPending}
                variant="outline"
                className="border-red-500/50 text-red-400 hover:bg-red-500/20"
              >
                {deleteAllScripts.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                Excluir Todos
              </Button>
            </>
          )}
        </div>

        {/* Scripts Section */}
        {draftScripts.length > 0 ? (
          <Card className="bg-white/10 border-white/20 text-white mb-8">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-yellow-400" />
                  Roteiros Pendentes
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setCurrentScriptIndex(Math.max(0, currentScriptIndex - 1))}
                    disabled={currentScriptIndex === 0}
                    className="text-white hover:bg-white/10"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <span className="text-sm text-purple-200">
                    {currentScriptIndex + 1} / {draftScripts.length}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setCurrentScriptIndex(Math.min(draftScripts.length - 1, currentScriptIndex + 1))}
                    disabled={currentScriptIndex === draftScripts.length - 1}
                    className="text-white hover:bg-white/10"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {currentScript && (
                <div className="space-y-6">
                  {/* Title */}
                  <div className="text-center">
                    <h3 className="text-2xl font-bold text-pink-300">{currentScript.title}</h3>
                    <p className="text-sm text-purple-300">Duração total: ~{currentScript.totalDuration}s</p>
                  </div>

                  {/* Script Slides */}
                  <div className="grid gap-4">
                    {/* Hook */}
                    <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="bg-red-500 text-white text-xs px-2 py-1 rounded">GANCHO</span>
                        <span className="text-xs text-red-300">{currentScript.hookDuration}s</span>
                      </div>
                      <p className="text-white">{currentScript.hookText || "Sem texto"}</p>
                    </div>

                    {/* Slide 1 */}
                    <div className="bg-blue-500/20 border border-blue-500/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded">SLIDE 1</span>
                        <span className="text-xs text-blue-300">{currentScript.slide1Duration}s</span>
                      </div>
                      <p className="text-white">{currentScript.slide1Text || "Sem texto"}</p>
                    </div>

                    {/* Slide 2 */}
                    <div className="bg-purple-500/20 border border-purple-500/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="bg-purple-500 text-white text-xs px-2 py-1 rounded">SLIDE 2</span>
                        <span className="text-xs text-purple-300">{currentScript.slide2Duration}s</span>
                      </div>
                      <p className="text-white">{currentScript.slide2Text || "Sem texto"}</p>
                    </div>

                    {/* Slide 3 */}
                    <div className="bg-green-500/20 border border-green-500/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="bg-green-500 text-white text-xs px-2 py-1 rounded">SLIDE 3</span>
                        <span className="text-xs text-green-300">{currentScript.slide3Duration}s</span>
                      </div>
                      <p className="text-white">{currentScript.slide3Text || "Sem texto"}</p>
                    </div>

                    {/* CTA */}
                    <div className="bg-yellow-500/20 border border-yellow-500/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="bg-yellow-500 text-black text-xs px-2 py-1 rounded">CTA</span>
                        <span className="text-xs text-yellow-300">{currentScript.ctaDuration}s</span>
                      </div>
                      <p className="text-white">{currentScript.ctaText || "Sem texto"}</p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2 justify-center">
                    <Button
                      onClick={() => approveScript.mutate({ id: currentScript.id })}
                      disabled={approveScript.isPending}
                      className="bg-green-500 hover:bg-green-400 text-white"
                    >
                      {approveScript.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Check className="h-4 w-4 mr-2" />
                      )}
                      Aprovar
                    </Button>
                    
                    <Button
                      onClick={() => setEditingScript(currentScript)}
                      variant="outline"
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      <Edit2 className="h-4 w-4 mr-2" />
                      Editar
                    </Button>
                    
                    <Button
                      onClick={() => deleteScript.mutate({ id: currentScript.id })}
                      disabled={deleteScript.isPending}
                      variant="outline"
                      className="border-red-500/50 text-red-400 hover:bg-red-500/20"
                    >
                      {deleteScript.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Trash2 className="h-4 w-4 mr-2" />
                      )}
                      Excluir
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ) : scripts && scripts.length === 0 ? (
          <Card className="bg-white/10 border-white/20 text-white mb-8">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Film className="h-12 w-12 text-pink-400 mb-4" />
              <h3 className="text-xl font-semibold mb-2">Nenhum roteiro ainda</h3>
              <p className="text-purple-200 mb-4 text-center">
                Clique em "Gerar Roteiros com IA" para criar roteiros virais automaticamente
              </p>
              <Button
                onClick={() => setShowGenerateDialog(true)}
                className="bg-pink-500 hover:bg-pink-400 text-white"
              >
                <Wand2 className="h-4 w-4 mr-2" />
                Gerar Roteiros
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {/* Approved Scripts */}
        {approvedScripts.length > 0 && (
          <Card className="bg-white/10 border-white/20 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-400" />
                Roteiros Aprovados ({approvedScripts.length})
              </CardTitle>
              <CardDescription className="text-purple-200">
                Próximo passo: adicionar vídeos e narração
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {approvedScripts.map((script) => (
                  <Card key={script.id} className="bg-green-500/10 border-green-500/30">
                    <CardContent className="p-4">
                      <h4 className="font-semibold text-white mb-2 line-clamp-1">{script.title}</h4>
                      <p className="text-sm text-purple-200 line-clamp-2 mb-3">{script.hookText}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-green-300">~{script.totalDuration}s</span>
                        <Link href={`/reel/edit/${script.id}`}>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-green-500/50 text-green-300 hover:bg-green-500/20"
                          >
                            <Video className="h-3 w-3 mr-1" />
                            Editar
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Generate Dialog */}
      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-pink-400" />
              Gerar Roteiros com IA
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              A IA vai criar roteiros virais baseados no nicho "{project.niche}"
              {project.solution && ` promovendo "${project.solution}"`}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-white">Quantidade de roteiros</Label>
              <div className="flex gap-2">
                {[1, 3, 5, 10].map((count) => (
                  <Button
                    key={count}
                    type="button"
                    variant="outline"
                    onClick={() => setGenerateCount(count)}
                    className={`flex-1 ${
                      generateCount === count
                        ? "bg-pink-500 text-white border-pink-500"
                        : "border-white/20 text-white hover:bg-white/10"
                    }`}
                  >
                    {count}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowGenerateDialog(false)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Cancelar
            </Button>
            <Button
              onClick={() => generateScripts.mutate({ projectId, count: generateCount })}
              disabled={generateScripts.isPending}
              className="bg-pink-500 hover:bg-pink-400 text-white"
            >
              {generateScripts.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Gerando...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4 mr-2" />
                  Gerar {generateCount} Roteiros
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Script Dialog */}
      <Dialog open={!!editingScript} onOpenChange={(open) => !open && setEditingScript(null)}>
        <DialogContent className="bg-gray-900 border-white/20 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit2 className="h-5 w-5 text-pink-400" />
              Editar Roteiro
            </DialogTitle>
          </DialogHeader>
          
          {editingScript && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-white">Título</Label>
                <Input
                  value={editingScript.title}
                  onChange={(e) => setEditingScript({ ...editingScript, title: e.target.value })}
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Gancho (3s)</Label>
                <Textarea
                  value={editingScript.hookText || ""}
                  onChange={(e) => setEditingScript({ ...editingScript, hookText: e.target.value })}
                  className="bg-red-500/10 border-red-500/30 text-white"
                  rows={2}
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Slide 1 (3-5s)</Label>
                <Textarea
                  value={editingScript.slide1Text || ""}
                  onChange={(e) => setEditingScript({ ...editingScript, slide1Text: e.target.value })}
                  className="bg-blue-500/10 border-blue-500/30 text-white"
                  rows={2}
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Slide 2 (3-5s)</Label>
                <Textarea
                  value={editingScript.slide2Text || ""}
                  onChange={(e) => setEditingScript({ ...editingScript, slide2Text: e.target.value })}
                  className="bg-purple-500/10 border-purple-500/30 text-white"
                  rows={2}
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Slide 3 (3-5s)</Label>
                <Textarea
                  value={editingScript.slide3Text || ""}
                  onChange={(e) => setEditingScript({ ...editingScript, slide3Text: e.target.value })}
                  className="bg-green-500/10 border-green-500/30 text-white"
                  rows={2}
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">CTA (3s)</Label>
                <Textarea
                  value={editingScript.ctaText || ""}
                  onChange={(e) => setEditingScript({ ...editingScript, ctaText: e.target.value })}
                  className="bg-yellow-500/10 border-yellow-500/30 text-white"
                  rows={2}
                />
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditingScript(null)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={updateScript.isPending}
              className="bg-pink-500 hover:bg-pink-400 text-white"
            >
              {updateScript.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Check className="h-4 w-4 mr-2" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
