import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, ArrowLeft, Sparkles } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { Link } from "wouter";
import { toast } from "sonner";

export default function NewProject() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("");
  const [solution, setSolution] = useState("");
  const [solutionDescription, setSolutionDescription] = useState("");

  const createProject = trpc.project.create.useMutation({
    onSuccess: (data) => {
      toast.success("Projeto criado com sucesso!");
      navigate(`/project/${data.id}`);
    },
    onError: (error) => {
      toast.error("Erro ao criar projeto: " + error.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !niche.trim()) {
      toast.error("Preencha todos os campos");
      return;
    }
    createProject.mutate({ name, niche, solution: solution || undefined, solutionDescription: solutionDescription || undefined });
  };

  if (!isAuthenticated) {
    return null;
  }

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
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-yellow-400" />
            <span className="text-xl font-bold text-white">Novo Projeto</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <Card className="bg-white/10 border-white/20 text-white">
          <CardHeader>
            <CardTitle className="text-2xl">Criar Novo Projeto</CardTitle>
            <CardDescription className="text-purple-200">
              Defina o nome e o nicho do seu projeto de carrosséis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-white">Nome do Projeto</Label>
                <Input
                  id="name"
                  placeholder="Ex: Campanha Emagrecimento Janeiro"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-purple-300"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="niche" className="text-white">Nicho/Tema</Label>
                <Input
                  id="niche"
                  placeholder="Ex: Emagrecimento, Fitness, Saúde Mental..."
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-purple-300"
                />
                <p className="text-sm text-purple-300">
                  A IA vai descobrir as principais dores desse nicho para criar carrosséis
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="solution" className="text-white">Solução/Produto (opcional)</Label>
                <Input
                  id="solution"
                  placeholder="Ex: App Meu Mecânico, Curso de Emagrecimento, Consultoria..."
                  value={solution}
                  onChange={(e) => setSolution(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-purple-300"
                />
                <p className="text-sm text-purple-300">
                  O produto ou serviço que será promovido como solução para as dores
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="solutionDescription" className="text-white">Descrição da Solução (opcional)</Label>
                <Textarea
                  id="solutionDescription"
                  placeholder="Descreva as funcionalidades e benefícios do seu produto/serviço..."
                  value={solutionDescription}
                  onChange={(e) => setSolutionDescription(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-purple-300 resize-none"
                  rows={3}
                />
                <p className="text-sm text-purple-300">
                  A IA usará essa descrição para criar textos mais persuasivos
                </p>
              </div>

              <div className="flex gap-4">
                <Link href="/">
                  <Button type="button" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                    Cancelar
                  </Button>
                </Link>
                <Button 
                  type="submit" 
                  className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold flex-1"
                  disabled={createProject.isPending}
                >
                  {createProject.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Criando...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Criar Projeto
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
