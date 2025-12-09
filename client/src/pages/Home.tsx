import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Plus, FolderOpen, Sparkles } from "lucide-react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const { data: projects, isLoading: projectsLoading } = trpc.project.list.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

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
              Crie carrosséis virais para TikTok automaticamente com IA
            </p>
          </div>
          
          <div className="grid gap-4 md:grid-cols-3 mb-8">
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
                <p className="text-sm text-purple-200">Preview em tempo real e download em MP4</p>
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
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Seus Projetos</h1>
            <p className="text-purple-200">Gerencie seus carrosséis para TikTok</p>
          </div>
          <Link href="/project/new">
            <Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold">
              <Plus className="h-4 w-4 mr-2" />
              Novo Projeto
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
                <Card className="bg-white/10 border-white/20 text-white hover:bg-white/20 transition-colors cursor-pointer">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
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
      </main>
    </div>
  );
}
