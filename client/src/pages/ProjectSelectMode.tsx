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
      {/* Header - Mobile Otimizado */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-3 py-2 flex items-center gap-2">
          <Link href={`/project/${projectId}`}>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <img src="/logo.png" alt="Logo" className="h-6 w-6 object-contain flex-shrink-0" />
            <span className="text-base font-bold text-white truncate">
              {project?.name || "Projeto"}
            </span>
          </div>
          <span className="px-2 py-0.5 bg-green-500/20 text-green-300 text-xs rounded-full flex-shrink-0">
            Novo
          </span>
        </div>
      </header>

      {/* Main Content - Mobile Otimizado */}
      <main className="container mx-auto px-3 py-4 max-w-4xl">
        <div className="text-center mb-4">
          <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-3">
            <RefreshCw className="h-6 w-6 text-green-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">
            Criar Novo Conteúdo
          </h1>
          <p className="text-sm text-purple-200">
            Adicione carrosséis ao projeto <span className="text-yellow-400 font-semibold">{project?.name}</span>
          </p>
        </div>

        {/* Nome do Lote */}
        <div className="mb-4">
          <Card className="bg-white/10 border-white/20">
            <CardContent className="p-3">
              <Label htmlFor="batchName" className="text-white text-sm mb-1.5 block">
                Nome do Lote (opcional)
              </Label>
              <Input
                id="batchName"
                placeholder={`Ex: Campanha ${new Date().toLocaleDateString('pt-BR', { month: 'long' })}`}
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-purple-300 h-9 text-sm"
              />
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-3">
          {/* Modo Rápido */}
          <Card 
            className={cn(
              "bg-white/10 border-2 border-yellow-500/50 text-white cursor-pointer transition-all active:scale-[0.98]",
              startNewBatch.isPending && "opacity-50 pointer-events-none"
            )}
            onClick={() => handleSelectMode("fast")}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
                  <Zap className="h-6 w-6 text-yellow-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-bold text-yellow-400">Modo Rápido</h3>
                  <p className="text-xs text-purple-200">Produção em massa simplificada</p>
                </div>
                <ArrowRight className="h-5 w-5 text-yellow-400 flex-shrink-0" />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="px-2 py-0.5 bg-yellow-500/20 rounded-full text-yellow-300 text-xs">Padrão</span>
                <span className="px-2 py-0.5 bg-yellow-500/20 rounded-full text-yellow-300 text-xs">Antes/Depois</span>
              </div>
              <div className="mt-3 text-xs text-purple-200 space-y-1">
                <p>✓ Geração rápida ✓ Reutiliza dores ✓ Produção em escala</p>
              </div>
            </CardContent>
          </Card>

          {/* Modo Assertivo */}
          <Card 
            className={cn(
              "bg-white/10 border-2 border-green-500/50 text-white cursor-pointer transition-all active:scale-[0.98]",
              startNewBatch.isPending && "opacity-50 pointer-events-none"
            )}
            onClick={() => handleSelectMode("assertive")}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                  <Target className="h-6 w-6 text-green-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-bold text-green-400">Modo Assertivo</h3>
                  <p className="text-xs text-purple-200">Descobrir novas dores e templates</p>
                </div>
                <ArrowRight className="h-5 w-5 text-green-400 flex-shrink-0" />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="px-2 py-0.5 bg-green-500/20 rounded-full text-green-300 text-xs">Educativo</span>
                <span className="px-2 py-0.5 bg-green-500/20 rounded-full text-green-300 text-xs">Lista</span>
                <span className="px-2 py-0.5 bg-green-500/20 rounded-full text-green-300 text-xs">Storytelling</span>
                <span className="px-2 py-0.5 bg-green-500/20 rounded-full text-green-300 text-xs">+4</span>
              </div>
              <div className="mt-3 text-xs text-purple-200 space-y-1">
                <p>✓ Novas dores ✓ IA sugere templates ✓ Mais controle</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {startNewBatch.isPending && (
          <div className="flex items-center justify-center gap-2 mt-4 text-purple-200">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Criando lote...</span>
          </div>
        )}
      </main>
    </div>
  );
}
