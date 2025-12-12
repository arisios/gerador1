import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, ArrowLeft, Sparkles, ArrowRight, Check, Zap } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation, useSearch } from "wouter";
import { Link } from "wouter";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Templates de carrossel
const CAROUSEL_TEMPLATES = [
  {
    id: "educational",
    name: "Carrossel Educativo",
    description: "Ensina algo em passos claros e práticos",
    icon: "📚",
    example: "Como fazer X em 3 passos",
  },
  {
    id: "list",
    name: "Carrossel Lista",
    description: "Top X, erros comuns, dicas essenciais",
    icon: "📝",
    example: "5 erros que estão sabotando seu...",
  },
  {
    id: "storytelling",
    name: "Carrossel Storytelling",
    description: "Conta uma história envolvente",
    icon: "📖",
    example: "Eu estava no fundo do poço até que...",
  },
  {
    id: "before_after",
    name: "Carrossel Antes/Depois",
    description: "Mostra transformação ou evolução",
    icon: "🔄",
    example: "De X para Y em 30 dias",
  },
  {
    id: "myths",
    name: "Mitos vs Verdades",
    description: "Desmistifica crenças populares",
    icon: "🔍",
    example: "Você acredita nesse mito sobre...",
  },
  {
    id: "problem_solution",
    name: "Problema/Solução",
    description: "Apresenta uma dor e oferece a solução",
    icon: "💡",
    example: "Cansado de X? Descubra como...",
  },
  {
    id: "comparative",
    name: "Carrossel Comparativo",
    description: "Compara duas opções ou métodos",
    icon: "⚖️",
    example: "X vs Y: qual é melhor para você?",
  },
];

export default function NewProject() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const urlParams = new URLSearchParams(searchString);
  const modeFromUrl = urlParams.get('mode') as "fast" | "assertive" | null;
  const templateFromUrl = urlParams.get('template');
  
  // No modo rápido com template definido, pula direto para detalhes
  const [step, setStep] = useState<"template" | "details">(modeFromUrl === "fast" && templateFromUrl ? "details" : "template");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(templateFromUrl || null);
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("");
  const [solution, setSolution] = useState("");
  const [solutionDescription, setSolutionDescription] = useState("");
  const generationMode = modeFromUrl || "fast";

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
    createProject.mutate({ 
      name, 
      niche, 
      solution: solution || undefined, 
      solutionDescription: solutionDescription || undefined,
      templateType: selectedTemplate || templateFromUrl || "educational",
      fastTemplate: (templateFromUrl === "standard" || templateFromUrl === "before_after") ? templateFromUrl : undefined,
      generationMode: generationMode,
    });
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
            <span className={cn(
              "px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1",
              generationMode === "fast" 
                ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/50"
                : "bg-green-500/20 text-green-400 border border-green-500/50"
            )}>
              <Zap className="h-3 w-3" />
              {generationMode === "fast" ? "Modo Rápido" : "Modo Assertivo"}
            </span>
          </div>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="container mx-auto px-4 py-4 max-w-4xl">
        <div className="flex items-center justify-center gap-4 mb-6">
          <div className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-full",
            step === "template" ? "bg-yellow-500 text-black" : "bg-white/20 text-white"
          )}>
            <span className="w-6 h-6 rounded-full bg-black/20 flex items-center justify-center text-sm font-bold">1</span>
            <span className="font-medium">Tipo de Carrossel</span>
          </div>
          <ArrowRight className="h-4 w-4 text-white/50" />
          <div className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-full",
            step === "details" ? "bg-yellow-500 text-black" : "bg-white/20 text-white"
          )}>
            <span className="w-6 h-6 rounded-full bg-black/20 flex items-center justify-center text-sm font-bold">2</span>
            <span className="font-medium">Detalhes do Projeto</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 pb-8 max-w-4xl">
        {step === "template" ? (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Escolha o Tipo de Carrossel</h2>
              <p className="text-purple-200">Cada tipo tem uma estrutura otimizada para diferentes objetivos</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {CAROUSEL_TEMPLATES.map((template) => (
                <Card
                  key={template.id}
                  className={cn(
                    "cursor-pointer transition-all duration-200 hover:scale-105",
                    selectedTemplate === template.id
                      ? "bg-yellow-500/20 border-yellow-500 ring-2 ring-yellow-500"
                      : "bg-white/10 border-white/20 hover:bg-white/20"
                  )}
                  onClick={() => setSelectedTemplate(template.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <span className="text-3xl">{template.icon}</span>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-white">{template.name}</h3>
                          {selectedTemplate === template.id && (
                            <Check className="h-4 w-4 text-yellow-500" />
                          )}
                        </div>
                        <p className="text-sm text-purple-200 mt-1">{template.description}</p>
                        <p className="text-xs text-purple-300 mt-2 italic">"{template.example}"</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="flex justify-center mt-8">
              <Button
                onClick={() => setStep("details")}
                disabled={!selectedTemplate}
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-8"
              >
                Continuar
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        ) : (
          <Card className="bg-white/10 border-white/20 text-white max-w-2xl mx-auto">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-2xl">
                  {CAROUSEL_TEMPLATES.find(t => t.id === selectedTemplate)?.icon}
                </span>
                <div>
                  <CardTitle className="text-xl">
                    {CAROUSEL_TEMPLATES.find(t => t.id === selectedTemplate)?.name}
                  </CardTitle>
                  <CardDescription className="text-purple-200">
                    {CAROUSEL_TEMPLATES.find(t => t.id === selectedTemplate)?.description}
                  </CardDescription>
                </div>
              </div>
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
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="border-white/20 text-white hover:bg-white/10"
                    onClick={() => setStep("template")}
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Voltar
                  </Button>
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
        )}
      </main>
    </div>
  );
}
