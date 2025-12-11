import { useAuth } from "@/_core/hooks/useAuth";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, FolderOpen, Sparkles, Trash2, Film, Image as ImageIcon, Video } from "lucide-react";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<"carousels" | "reels">("carousels");
  const [hasCheckedProjects, setHasCheckedProjects] = useState(false);
  
  // Carrossel projects
  const { data: projects, isLoading: projectsLoading, refetch } = trpc.project.list.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );
  
  // Reel projects
  const { data: reelProjects, isLoading: reelProjectsLoading, refetch: refetchReels } = trpc.reelProject.list.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );
  
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<{ id: number; name: string; type: "carousel" | "reel" } | null>(null);
  
  const deleteCarouselProject = trpc.project.delete.useMutation({
    onSuccess: () => {
      toast.success("Projeto excluído!");
      refetch();
      setDeleteDialogOpen(false);
      setProjectToDelete(null);
    },
    onError: (error) => {
      toast.error("Erro ao excluir: " + error.message);
    },
  });
  
  const deleteReelProject = trpc.reelProject.delete.useMutation({
    onSuccess: () => {
      toast.success("Projeto de Reels excluído!");
      refetchReels();
      setDeleteDialogOpen(false);
      setProjectToDelete(null);
    },
    onError: (error) => {
      toast.error("Erro ao excluir: " + error.message);
    },
  });
  
  const handleDeleteClick = (e: React.MouseEvent, project: { id: number; name: string }, type: "carousel" | "reel") => {
    e.preventDefault();
    e.stopPropagation();
    setProjectToDelete({ ...project, type });
    setDeleteDialogOpen(true);
  };
  
  const confirmDelete = () => {
    if (projectToDelete) {
      if (projectToDelete.type === "carousel") {
        deleteCarouselProject.mutate({ id: projectToDelete.id });
      } else {
        deleteReelProject.mutate({ id: projectToDelete.id });
      }
    }
  };

  // Redirecionar para criar projeto se usuário logado não tem projetos
  useEffect(() => {
    if (isAuthenticated && !projectsLoading && !reelProjectsLoading && !hasCheckedProjects) {
      setHasCheckedProjects(true);
      const hasProjects = (projects && projects.length > 0) || (reelProjects && reelProjects.length > 0);
      if (!hasProjects) {
        // Usuário novo sem projetos - redireciona para selecionar modo
        setLocation('/project/select-mode');
      }
    }
  }, [isAuthenticated, projectsLoading, reelProjectsLoading, projects, reelProjects, hasCheckedProjects, setLocation]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900 p-4">
        <div className="text-center max-w-2xl">
          <div className="mb-8">
            <Sparkles className="h-16 w-16 text-yellow-400 mx-auto mb-4" />
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Carrossel Generator
            </h1>
            <p className="text-xl text-purple-200 mb-8">
              Crie carrosséis e Reels virais para TikTok automaticamente com IA
            </p>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
            <Card className="bg-white/10 border-white/20 text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">🎯 Descubra Dores</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-purple-200">IA identifica as principais dores do seu nicho</p>
              </CardContent>
            </Card>
            
            <Card className="bg-white/10 border-white/20 text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">✍️ Gere Textos</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-purple-200">Ganchos virais e CTAs criados automaticamente</p>
              </CardContent>
            </Card>
            
            <Card className="bg-white/10 border-white/20 text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">🎬 Monte Carrosséis</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-purple-200">Preview em tempo real e download em PNG</p>
              </CardContent>
            </Card>
            
            <Card className="bg-white/10 border-white/20 text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">🎥 Crie Reels</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-purple-200">Vídeos curtos com legendas e narração IA</p>
              </CardContent>
            </Card>
          </div>
          
          <Button 
            size="lg" 
            className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-8 py-6 text-lg"
            onClick={() => window.location.href = getLoginUrl()}
          >
            Começar Agora
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-yellow-400" />
            <span className="text-xl font-bold text-white">Carrossel Generator</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-purple-200">Olá, {user?.name || 'Usuário'}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "carousels" | "reels")} className="w-full">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Seus Projetos</h1>
              <p className="text-purple-200">Gerencie seus conteúdos para TikTok e Instagram</p>
            </div>
            <div className="flex items-center gap-4">
              <TabsList className="bg-white/10 border border-white/20">
                <TabsTrigger 
                  value="carousels" 
                  className="data-[state=active]:bg-yellow-500 data-[state=active]:text-black text-white"
                >
                  <ImageIcon className="h-4 w-4 mr-2" />
                  Carrosséis
                </TabsTrigger>
                <TabsTrigger 
                  value="reels" 
                  className="data-[state=active]:bg-pink-500 data-[state=active]:text-white text-white"
                >
                  <Video className="h-4 w-4 mr-2" />
                  Reels
                </TabsTrigger>
              </TabsList>
            </div>
          </div>

          {/* Carousels Tab */}
          <TabsContent value="carousels">
            <div className="flex justify-end gap-3 mb-4">
              <Link href="/project/quiz">
                <Button className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-400 hover:to-purple-400 text-white font-bold">
                  <Sparkles className="h-4 w-4 mr-2" />
                  Novo Projeto (Quiz)
                </Button>
              </Link>
              <Link href="/project/new">
                <Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold">
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Carrossel
                </Button>
              </Link>
            </div>
            
            {projectsLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-white" />
              </div>
            ) : projects && projects.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {projects.map((project) => (
                  <Link key={project.id} href={`/project/${project.id}`}>
                    <Card className="bg-white/10 border-white/20 text-white hover:bg-white/20 transition-colors cursor-pointer relative group">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={(e) => handleDeleteClick(e, { id: project.id, name: project.name }, "carousel")}
                        className="absolute top-2 right-2 h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-500/20 z-10"
                        title="Excluir projeto"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 pr-8">
                          <FolderOpen className="h-5 w-5 text-yellow-400" />
                          {project.name}
                        </CardTitle>
                        <CardDescription className="text-purple-200">
                          Nicho: {project.niche}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-purple-300">
                            {project.totalCarousels} carrosséis
                          </span>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            project.status === 'complete' ? 'bg-green-500/20 text-green-300' :
                            project.status === 'assembly' ? 'bg-blue-500/20 text-blue-300' :
                            project.status === 'images' ? 'bg-orange-500/20 text-orange-300' :
                            project.status === 'texts' ? 'bg-yellow-500/20 text-yellow-300' :
                            'bg-purple-500/20 text-purple-300'
                          }`}>
                            {project.status === 'discovery' ? 'Descoberta' :
                             project.status === 'texts' ? 'Textos' :
                             project.status === 'images' ? 'Imagens' :
                             project.status === 'assembly' ? 'Montagem' :
                             'Completo'}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <Card className="bg-white/10 border-white/20 text-white">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <FolderOpen className="h-12 w-12 text-purple-400 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Nenhum projeto ainda</h3>
                  <p className="text-purple-200 mb-4">Crie seu primeiro projeto de carrosséis</p>
                  <Link href="/project/new">
                    <Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold">
                      <Plus className="h-4 w-4 mr-2" />
                      Criar Projeto
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Reels Tab */}
          <TabsContent value="reels">
            <div className="flex justify-end mb-4">
              <Link href="/reel/new">
                <Button className="bg-pink-500 hover:bg-pink-400 text-white font-bold">
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Reel
                </Button>
              </Link>
            </div>
            
            {reelProjectsLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-white" />
              </div>
            ) : reelProjects && reelProjects.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {reelProjects.map((project) => (
                  <Link key={project.id} href={`/reel/${project.id}`}>
                    <Card className="bg-white/10 border-white/20 text-white hover:bg-white/20 transition-colors cursor-pointer relative group">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={(e) => handleDeleteClick(e, { id: project.id, name: project.name }, "reel")}
                        className="absolute top-2 right-2 h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-500/20 z-10"
                        title="Excluir projeto"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 pr-8">
                          <Film className="h-5 w-5 text-pink-400" />
                          {project.name}
                        </CardTitle>
                        <CardDescription className="text-purple-200">
                          Nicho: {project.niche}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-purple-300">
                            {project.totalReels} reels
                          </span>
                          <span className={`px-2 py-1 rounded-full text-xs ${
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
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <Card className="bg-white/10 border-white/20 text-white">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Film className="h-12 w-12 text-pink-400 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Nenhum Reel ainda</h3>
                  <p className="text-purple-200 mb-4 text-center max-w-md">
                    Crie vídeos curtos virais com roteiros gerados por IA, narração automática e legendas sincronizadas
                  </p>
                  <Link href="/reel/new">
                    <Button className="bg-pink-500 hover:bg-pink-400 text-white font-bold">
                      <Plus className="h-4 w-4 mr-2" />
                      Criar Reel
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="bg-gray-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <Trash2 className="h-5 w-5" />
              Excluir {projectToDelete?.type === "reel" ? "Projeto de Reels" : "Projeto"}
            </DialogTitle>
            <DialogDescription className="text-purple-200">
              Tem certeza que deseja excluir o projeto <strong className="text-white">"{projectToDelete?.name}"</strong>?
              <br /><br />
              <span className="text-red-300">Esta ação não pode ser desfeita. Todos os dados serão excluídos permanentemente.</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Cancelar
            </Button>
            <Button
              onClick={confirmDelete}
              disabled={deleteCarouselProject.isPending || deleteReelProject.isPending}
              className="bg-red-500 hover:bg-red-400 text-white"
            >
              {(deleteCarouselProject.isPending || deleteReelProject.isPending) ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
