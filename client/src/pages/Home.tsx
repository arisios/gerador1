import { useAuth } from "@/_core/hooks/useAuth";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Plus, FolderOpen, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [hasCheckedProjects, setHasCheckedProjects] = useState(false);
  
  // Carrossel projects
  const { data: projects, isLoading: projectsLoading, refetch } = trpc.project.list.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );
  
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<{ id: number; name: string } | null>(null);
  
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
  
  const handleDeleteClick = (e: React.MouseEvent, project: { id: number; name: string }) => {
    e.preventDefault();
    e.stopPropagation();
    setProjectToDelete(project);
    setDeleteDialogOpen(true);
  };
  
  const confirmDelete = () => {
    if (projectToDelete) {
      deleteCarouselProject.mutate({ id: projectToDelete.id });
    }
  };

  // Redirecionar para criar projeto se usuário logado não tem projetos
  useEffect(() => {
    if (isAuthenticated && !projectsLoading && !hasCheckedProjects) {
      setHasCheckedProjects(true);
      const hasProjects = projects && projects.length > 0;
      if (!hasProjects) {
        // Usuário novo sem projetos - redireciona para selecionar modo
        setLocation('/project/select-mode');
      }
    }
  }, [isAuthenticated, projectsLoading, projects, hasCheckedProjects, setLocation]);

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
              Gerador de Conteúdo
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
      {/* Header - Mobile Otimizado */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-3 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="Logo" className="h-8 w-8 object-contain" />
            <span className="text-lg font-bold text-white">Gerador de Conteúdo</span>
          </div>
          <div className="flex items-center">
            <span className="text-purple-200 text-sm truncate max-w-[120px]">Olá, {user?.name || 'Usuário'}</span>
          </div>
        </div>
      </header>

      {/* Main Content - Mobile Otimizado */}
      <main className="container mx-auto px-3 py-4">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-white mb-1">Seus Projetos</h1>
            <p className="text-purple-200 text-sm">Gerencie seus conteúdos para TikTok e Instagram</p>
          </div>
          <Link href="/project/quiz">
            <Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-sm px-3 h-9 flex-shrink-0">
              <Plus className="h-4 w-4 mr-1" />
              Criar Projeto
            </Button>
          </Link>
        </div>

        {/* Lista de Projetos - Mobile Otimizado */}
        {projectsLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </div>
        ) : projects && projects.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <Link key={project.id} href={`/project/${project.id}`}>
                <Card className="bg-white/10 border-white/20 text-white hover:bg-white/20 transition-colors cursor-pointer relative group">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={(e) => handleDeleteClick(e, { id: project.id, name: project.name })}
                    className="absolute top-2 right-2 h-7 w-7 text-red-400 hover:text-red-300 hover:bg-red-500/20 z-10"
                    title="Excluir projeto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                  <CardHeader className="p-3 pb-2">
                    <CardTitle className="flex items-center gap-2 pr-6 text-base">
                      <FolderOpen className="h-4 w-4 text-yellow-400 flex-shrink-0" />
                      <span className="truncate">{project.name}</span>
                    </CardTitle>
                    <CardDescription className="text-purple-200 text-xs line-clamp-2">
                      Nicho: {project.niche}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-3 pt-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-purple-300">
                        {project.totalCarousels} carrosséis
                      </span>
                      <Link href={`/project/${project.id}/images`}>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => e.stopPropagation()}
                          className="border-purple-400 text-purple-300 hover:bg-purple-800/50 text-xs h-7 px-2"
                        >
                          Imagens
                        </Button>
                      </Link>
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
              <p className="text-purple-200 mb-4">Crie seu primeiro projeto</p>
              <Link href="/project/quiz">
                <Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold">
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Projeto
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="bg-gray-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <Trash2 className="h-5 w-5" />
              Excluir Projeto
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
              disabled={deleteCarouselProject.isPending}
              className="bg-red-500 hover:bg-red-400 text-white"
            >
              {deleteCarouselProject.isPending ? (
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
