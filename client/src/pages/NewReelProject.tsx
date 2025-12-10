import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Film, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";

const NICHE_SUGGESTIONS = [
  "Emagrecimento",
  "Fitness",
  "Finanças Pessoais",
  "Desenvolvimento Pessoal",
  "Culinária Saudável",
  "Maternidade",
  "Pets",
  "Beleza e Skincare",
  "Produtividade",
  "Relacionamentos",
];

export default function NewReelProject() {
  const [, setLocation] = useLocation();
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("");
  const [solution, setSolution] = useState("");
  const [solutionDescription, setSolutionDescription] = useState("");

  const createProject = trpc.reelProject.create.useMutation({
    onSuccess: (data) => {
      toast.success("Projeto de Reels criado!");
      setLocation(`/reel/${data.id}`);
    },
    onError: (error) => {
      toast.error("Erro ao criar projeto: " + error.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !niche.trim()) {
      toast.error("Preencha o nome e o nicho do projeto");
      return;
    }
    createProject.mutate({
      name: name.trim(),
      niche: niche.trim(),
      solution: solution.trim() || undefined,
      solutionDescription: solutionDescription.trim() || undefined,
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
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-yellow-400" />
            <span className="text-xl font-bold text-white">Novo Projeto de Reels</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <Card className="bg-white/10 border-white/20 text-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Film className="h-6 w-6 text-pink-400" />
              Criar Projeto de Reels
            </CardTitle>
            <CardDescription className="text-purple-200">
              Configure seu projeto para gerar vídeos curtos virais com IA
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Nome do Projeto */}
              <div className="space-y-2">
                <Label htmlFor="name" className="text-white">
                  Nome do Projeto *
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Reels de Emagrecimento"
                  className="bg-white/10 border-white/20 text-white placeholder:text-purple-300"
                />
              </div>

              {/* Nicho */}
              <div className="space-y-2">
                <Label htmlFor="niche" className="text-white">
                  Nicho *
                </Label>
                <Input
                  id="niche"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  placeholder="Ex: Emagrecimento saudável"
                  className="bg-white/10 border-white/20 text-white placeholder:text-purple-300"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {NICHE_SUGGESTIONS.map((suggestion) => (
                    <Button
                      key={suggestion}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setNiche(suggestion)}
                      className={`text-xs border-white/20 ${
                        niche === suggestion
                          ? "bg-pink-500 text-white border-pink-500"
                          : "text-purple-200 hover:bg-white/10"
                      }`}
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Solução/Produto (Opcional) */}
              <div className="space-y-2">
                <Label htmlFor="solution" className="text-white">
                  Produto/Solução a Promover (Opcional)
                </Label>
                <Input
                  id="solution"
                  value={solution}
                  onChange={(e) => setSolution(e.target.value)}
                  placeholder="Ex: E-book de Receitas Fit"
                  className="bg-white/10 border-white/20 text-white placeholder:text-purple-300"
                />
                <p className="text-xs text-purple-300">
                  Se você tem um produto para promover, a IA vai integrá-lo sutilmente nos roteiros
                </p>
              </div>

              {/* Descrição da Solução (Opcional) */}
              {solution && (
                <div className="space-y-2">
                  <Label htmlFor="solutionDescription" className="text-white">
                    Descrição do Produto
                  </Label>
                  <Textarea
                    id="solutionDescription"
                    value={solutionDescription}
                    onChange={(e) => setSolutionDescription(e.target.value)}
                    placeholder="Descreva brevemente o produto, seus benefícios e diferenciais..."
                    className="bg-white/10 border-white/20 text-white placeholder:text-purple-300 min-h-[100px]"
                  />
                </div>
              )}

              {/* Info Box */}
              <div className="bg-pink-500/20 border border-pink-500/30 rounded-lg p-4">
                <h4 className="font-semibold text-pink-300 mb-2">Como funciona o Gerador de Reels:</h4>
                <ol className="text-sm text-purple-200 space-y-1 list-decimal list-inside">
                  <li><strong>Roteiros:</strong> IA gera roteiros virais com gancho, desenvolvimento e CTA</li>
                  <li><strong>Vídeos:</strong> Faça upload de vídeos ou gere com IA (3-5s cada)</li>
                  <li><strong>Narração:</strong> Escolha uma voz ou clone a sua para narrar</li>
                  <li><strong>Legendas:</strong> Legendas sincronizadas estilo TikTok</li>
                  <li><strong>Download:</strong> Baixe o vídeo final pronto para postar</li>
                </ol>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={createProject.isPending}
                className="w-full bg-pink-500 hover:bg-pink-400 text-white font-bold py-6 text-lg"
              >
                {createProject.isPending ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    Criando...
                  </>
                ) : (
                  <>
                    <Film className="h-5 w-5 mr-2" />
                    Criar Projeto de Reels
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
