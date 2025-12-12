import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, Zap, Target, ArrowRight, ArrowLeft, Layers, RefreshCw } from "lucide-react";
import { Link, useLocation, useParams } from "wouter";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useState } from "react";

export default function ProjectSelectMode() {
  const { loading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id || "0");
  const [batchName, setBatchName] = useState("");
  const [selectedMode, setSelectedMode] = useState<"fast" | "assertive" | null>(null);

  // Buscar dados do projeto
  const { data: project, isLoading: projectLoading } = trpc.project.get.useQuery(
    { id: projectId },
    { enabled: projectId > 0 && isAuthenticated }
  );

  // Mutation para iniciar novo lote de conteúdo
  const startNewBatch = trpc.project.startNewBatch.useMutation({
    onSuccess: (data: { batchId: string; batchName: string }, variables: { id: number; mode: "fast" | "assertive"; batchName?: string }) => {
      const encodedName = encodeURIComponent(data.batchName);
      if (variables.mode === "fast") {
        toast.success("Novo lote criado! Escolha o template...");
        navigate(`/project/fast-template?projectId=${projectId}&batchId=${data.batchId}&batchName=${encodedName}`);
      } else {
        toast.success("Novo lote criado! Vamos descobrir novas dores...");
        navigate(`/project/${projectId}/discovery?batchId=${data.batchId}&batchName=${encodedName}`);
      }
    },
    onError: (error: { message: string }) => {
      toast.error("Erro ao criar novo lote: " + error.message);
    },
  });

  const handleSelectMode = (mode: "fast" | "assertive") => {
    const name = batchName.trim() || `Lote ${new Date().toLocaleDateString('pt-BR')}`;
    startNewBatch.mutate({ id: projectId, mode, batchName: name });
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
            <Link href={`/project/${projectId}`}>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-yellow-400" />
              <span className="text-xl font-bold text-white">
                {project?.name || "Projeto"}
              </span>
              <span className="px-2 py-1 bg-green-500/20 text-green-300 text-xs rounded-full">
                Novo Conteúdo
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
            <RefreshCw className="h-8 w-8 text-green-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Criar Novo Conteúdo
          </h1>
          <p className="text-xl text-purple-200">
            Adicione mais carrosséis ao projeto <span className="text-yellow-400 font-semibold">{project?.name}</span>
          </p>
          <p className="text-sm text-purple-300 mt-2">
            O banco de imagens existente será reutilizado automaticamente
          </p>
        </div>

        {/* Nome do Lote */}
        <div className="max-w-md mx-auto mb-8">
          <Card className="bg-white/10 border-white/20">
            <CardContent className="pt-6">
              <Label htmlFor="batchName" className="text-white mb-2 block">
                Nome do Lote (opcional)
              </Label>
              <Input
                id="batchName"
                placeholder={`Ex: Campanha ${new Date().toLocaleDateString('pt-BR', { month: 'long' })}`}
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-purple-300"
              />
              <p className="text-xs text-purple-300 mt-2">
                Ajuda a organizar seus conteúdos por campanha ou período
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Modo Rápido */}
          <Card 
            className={cn(
              "bg-white/10 border-2 border-yellow-500/50 text-white cursor-pointer transition-all hover:scale-105 hover:border-yellow-500",
              "group",
              startNewBatch.isPending && "opacity-50 pointer-events-none"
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
                <h4 className="font-semibold text-white mb-2">Templates Disponíveis:</h4>
                <div className="flex flex-wrap gap-2 justify-center">
                  <span className="px-3 py-1 bg-yellow-500/20 rounded-full text-yellow-300 text-sm">Padrão (5 slides)</span>
                  <span className="px-3 py-1 bg-yellow-500/20 rounded-full text-yellow-300 text-sm">Antes/Depois (3 slides)</span>
                </div>
              </div>
              
              <ul className="space-y-2 text-purple-200">
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Geração rápida e direta
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Reutiliza dores existentes
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Ideal para produção em escala
                </li>
              </ul>

              <Button 
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold mt-4 group-hover:scale-105 transition-transform"
                disabled={startNewBatch.isPending}
              >
                {startNewBatch.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Criar com Modo Rápido
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>

          {/* Modo Assertivo */}
          <Card 
            className={cn(
              "bg-white/10 border-2 border-green-500/50 text-white cursor-pointer transition-all hover:scale-105 hover:border-green-500",
              "group",
              startNewBatch.isPending && "opacity-50 pointer-events-none"
            )}
            onClick={() => handleSelectMode("assertive")}
          >
            <CardHeader className="text-center pb-4">
              <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4 group-hover:bg-green-500/30 transition-colors">
                <Target className="h-10 w-10 text-green-400" />
              </div>
              <CardTitle className="text-3xl text-green-400">Modo Assertivo</CardTitle>
              <CardDescription className="text-purple-200 text-lg">
                Descobrir novas dores e templates
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-white/5 rounded-lg p-4">
                <h4 className="font-semibold text-white mb-2">Templates Disponíveis:</h4>
                <div className="flex flex-wrap gap-2 justify-center">
                  <span className="px-3 py-1 bg-green-500/20 rounded-full text-green-300 text-sm">Educativo</span>
                  <span className="px-3 py-1 bg-green-500/20 rounded-full text-green-300 text-sm">Lista</span>
                  <span className="px-3 py-1 bg-green-500/20 rounded-full text-green-300 text-sm">Storytelling</span>
                  <span className="px-3 py-1 bg-green-500/20 rounded-full text-green-300 text-sm">+4 mais</span>
                </div>
              </div>
              
              <ul className="space-y-2 text-purple-200">
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Descobre novas dores do nicho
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
                disabled={startNewBatch.isPending}
              >
                {startNewBatch.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Criar com Modo Assertivo
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>

        <p className="text-center text-purple-300 mt-8 text-sm">
          Os novos carrosséis serão adicionados ao projeto existente e organizados por data de criação
        </p>
      </main>
    </div>
  );
}
