import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Sparkles, Zap, Target, ArrowRight, ArrowLeft } from "lucide-react";
import { Link, useLocation, useParams } from "wouter";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function ProjectSelectMode() {
  const { loading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id || "0");

  // Buscar dados do projeto
  const { data: project, isLoading: projectLoading } = trpc.project.get.useQuery(
    { id: projectId },
    { enabled: projectId > 0 && isAuthenticated }
  );

  // Mutation para atualizar o modo de geração
  const updateMode = trpc.project.updateMode.useMutation({
    onSuccess: (_: unknown, variables: { id: number; mode: "fast" | "assertive" }) => {
      if (variables.mode === "fast") {
        toast.success("Modo Rápido selecionado! Vamos criar seus carrosséis...");
        navigate(`/project/${projectId}`);
      } else {
        toast.success("Modo Assertivo selecionado! Vamos descobrir as dores do seu público...");
        navigate(`/project/${projectId}/discovery`);
      }
    },
    onError: (error: { message: string }) => {
      toast.error("Erro ao atualizar modo: " + error.message);
    },
  });

  const handleSelectMode = (mode: "fast" | "assertive") => {
    updateMode.mutate({ id: projectId, mode });
  };

  if (loading || projectLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-violet-800 to-fuchsia-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-yellow-400" />
              <span className="text-xl font-bold text-white">
                {project?.name || "Projeto"}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Escolha o Modo de Geração
          </h1>
          <p className="text-xl text-purple-200">
            Como você quer criar os carrosséis para <span className="text-yellow-400 font-semibold">{project?.name}</span>?
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Modo Rápido */}
          <Card 
            className={cn(
              "bg-white/10 border-2 border-yellow-500/50 text-white cursor-pointer transition-all hover:scale-105 hover:border-yellow-500",
              "group",
              updateMode.isPending && "opacity-50 pointer-events-none"
            )}
            onClick={() => handleSelectMode("fast")}
          >
            <CardHeader className="text-center pb-4">
              <div className="w-20 h-20 rounded-full bg-yellow-500/20 flex items-center justify-center mx-auto mb-4 group-hover:bg-yellow-500/30 transition-colors">
                <Zap className="h-10 w-10 text-yellow-400" />
              </div>
              <CardTitle className="text-3xl text-yellow-400">Modo Rápido</CardTitle>
              <CardDescription className="text-purple-200 text-lg">
                Produção em massa simplificada
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-white/5 rounded-lg p-4">
                <h4 className="font-semibold text-white mb-2">Estrutura Fixa:</h4>
                <div className="flex flex-wrap gap-2 justify-center">
                  <span className="px-3 py-1 bg-yellow-500/20 rounded-full text-yellow-300 text-sm">Gancho</span>
                  <span className="text-white/40">→</span>
                  <span className="px-3 py-1 bg-yellow-500/20 rounded-full text-yellow-300 text-sm">Slide 1</span>
                  <span className="text-white/40">→</span>
                  <span className="px-3 py-1 bg-yellow-500/20 rounded-full text-yellow-300 text-sm">Slide 2</span>
                  <span className="text-white/40">→</span>
                  <span className="px-3 py-1 bg-yellow-500/20 rounded-full text-yellow-300 text-sm">Msg Sub</span>
                  <span className="text-white/40">→</span>
                  <span className="px-3 py-1 bg-yellow-500/20 rounded-full text-yellow-300 text-sm">CTA</span>
                </div>
              </div>
              
              <ul className="space-y-2 text-purple-200">
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  5 slides por carrossel
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Geração rápida e direta
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Ideal para iniciantes
                </li>
              </ul>

              <Button 
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold mt-4 group-hover:scale-105 transition-transform"
                disabled={updateMode.isPending}
              >
                {updateMode.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Começar no Modo Rápido
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>

          {/* Modo Assertivo */}
          <Card 
            className={cn(
              "bg-white/10 border-2 border-green-500/50 text-white cursor-pointer transition-all hover:scale-105 hover:border-green-500",
              "group",
              updateMode.isPending && "opacity-50 pointer-events-none"
            )}
            onClick={() => handleSelectMode("assertive")}
          >
            <CardHeader className="text-center pb-4">
              <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4 group-hover:bg-green-500/30 transition-colors">
                <Target className="h-10 w-10 text-green-400" />
              </div>
              <CardTitle className="text-3xl text-green-400">Modo Assertivo</CardTitle>
              <CardDescription className="text-purple-200 text-lg">
                Templates variados e personalizados
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-white/5 rounded-lg p-4">
                <h4 className="font-semibold text-white mb-2">Templates Disponíveis:</h4>
                <div className="flex flex-wrap gap-2 justify-center">
                  <span className="px-3 py-1 bg-green-500/20 rounded-full text-green-300 text-sm">Educativo</span>
                  <span className="px-3 py-1 bg-green-500/20 rounded-full text-green-300 text-sm">Lista</span>
                  <span className="px-3 py-1 bg-green-500/20 rounded-full text-green-300 text-sm">Storytelling</span>
                  <span className="px-3 py-1 bg-green-500/20 rounded-full text-green-300 text-sm">Antes/Depois</span>
                  <span className="px-3 py-1 bg-green-500/20 rounded-full text-green-300 text-sm">+3 mais</span>
                </div>
              </div>
              
              <ul className="space-y-2 text-purple-200">
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  3 a 8 slides por carrossel
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  IA sugere templates ideais
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Mais controle e personalização
                </li>
              </ul>

              <Button 
                className="w-full bg-green-500 hover:bg-green-400 text-black font-bold mt-4 group-hover:scale-105 transition-transform"
                disabled={updateMode.isPending}
              >
                {updateMode.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Começar no Modo Assertivo
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>

        <p className="text-center text-purple-300 mt-8 text-sm">
          Você pode mudar o modo a qualquer momento nas configurações do projeto
        </p>
      </main>
    </div>
  );
}
