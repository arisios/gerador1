import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Loader2, ArrowLeft, ArrowRight, Sparkles, Building2, Users, Package, Check, Zap, Target } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation, useSearch } from "wouter";
import { Link } from "wouter";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type QuizStep = "brand" | "audience" | "solution" | "review";

const STEPS: { id: QuizStep; title: string; icon: React.ReactNode }[] = [
  { id: "brand", title: "Sua Marca", icon: <Building2 className="h-5 w-5" /> },
  { id: "audience", title: "Cliente Ideal", icon: <Users className="h-5 w-5" /> },
  { id: "solution", title: "Sua Solução", icon: <Package className="h-5 w-5" /> },
  { id: "review", title: "Revisar", icon: <Check className="h-5 w-5" /> },
];

export default function ProjectQuiz() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const urlParams = new URLSearchParams(searchString);
  const modeFromUrl = urlParams.get('mode') as "fast" | "assertive" | null;
  
  const [currentStep, setCurrentStep] = useState<QuizStep>("brand");
  
  // Form data
  const [brandName, setBrandName] = useState("");
  const [audienceNiche, setAudienceNiche] = useState("");
  const [audienceDescription, setAudienceDescription] = useState("");
  const [solutionName, setSolutionName] = useState("");
  const [solutionDescription, setSolutionDescription] = useState("");
  const [generationMode, setGenerationMode] = useState<"fast" | "assertive">(modeFromUrl || "assertive");

  const createProject = trpc.project.create.useMutation({
    onSuccess: (data) => {
      toast.success("Projeto criado! Vamos descobrir as dores do seu público...");
      navigate(`/project/${data.id}/discovery`);
    },
    onError: (error) => {
      toast.error("Erro ao criar projeto: " + error.message);
    },
  });

  const currentStepIndex = STEPS.findIndex(s => s.id === currentStep);
  const progress = ((currentStepIndex + 1) / STEPS.length) * 100;

  const canProceed = () => {
    switch (currentStep) {
      case "brand":
        return brandName.trim().length >= 2;
      case "audience":
        return audienceNiche.trim().length >= 3;
      case "solution":
        return true; // Solução é opcional
      case "review":
        return true;
      default:
        return false;
    }
  };

  const handleNext = () => {
    const stepOrder: QuizStep[] = ["brand", "audience", "solution", "review"];
    const currentIndex = stepOrder.indexOf(currentStep);
    if (currentIndex < stepOrder.length - 1) {
      setCurrentStep(stepOrder[currentIndex + 1]);
    }
  };

  const handleBack = () => {
    const stepOrder: QuizStep[] = ["brand", "audience", "solution", "review"];
    const currentIndex = stepOrder.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(stepOrder[currentIndex - 1]);
    }
  };

  const handleSubmit = () => {
    if (!brandName.trim() || !audienceNiche.trim()) {
      toast.error("Preencha os campos obrigatórios");
      return;
    }
    createProject.mutate({
      name: brandName,
      niche: audienceNiche,
      nicheDescription: audienceDescription || undefined,
      solution: solutionName || undefined,
      solutionDescription: solutionDescription || undefined,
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
              {generationMode === "fast" ? <Zap className="h-3 w-3" /> : <Target className="h-3 w-3" />}
              {generationMode === "fast" ? "Modo Rápido" : "Modo Assertivo"}
            </span>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="container mx-auto px-4 py-6 max-w-3xl">
        <Progress value={progress} className="h-2 bg-white/20" />
        
        {/* Step Indicators */}
        <div className="flex justify-between mt-4">
          {STEPS.map((step, index) => (
            <div
              key={step.id}
              className={cn(
                "flex flex-col items-center gap-1 transition-all",
                index <= currentStepIndex ? "text-yellow-400" : "text-white/40"
              )}
            >
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all",
                index < currentStepIndex ? "bg-yellow-500 border-yellow-500 text-black" :
                index === currentStepIndex ? "border-yellow-500 text-yellow-500" :
                "border-white/40"
              )}>
                {index < currentStepIndex ? <Check className="h-5 w-5" /> : step.icon}
              </div>
              <span className="text-xs font-medium hidden sm:block">{step.title}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 pb-8 max-w-2xl">
        <Card className="bg-white/10 border-white/20 text-white">
          {currentStep === "brand" && (
            <>
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-3">
                  <Building2 className="h-6 w-6 text-yellow-400" />
                  Sua Marca
                </CardTitle>
                <CardDescription className="text-purple-200">
                  Como você quer que seu projeto seja identificado?
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="brandName" className="text-white text-lg">Nome da Marca ou Projeto</Label>
                  <Input
                    id="brandName"
                    placeholder="Ex: Minha Clínica, Loja XYZ, Projeto Fitness..."
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-purple-300 text-lg py-6"
                    autoFocus
                  />
                  <p className="text-sm text-purple-300">
                    Este nome será usado para organizar seus conteúdos
                  </p>
                </div>
              </CardContent>
            </>
          )}

          {currentStep === "audience" && (
            <>
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-3">
                  <Users className="h-6 w-6 text-yellow-400" />
                  Seu Cliente Ideal
                </CardTitle>
                <CardDescription className="text-purple-200">
                  Quem é o público que você quer alcançar? A IA vai descobrir as dores desse público.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="audienceNiche" className="text-white text-lg">Nicho / Público-Alvo</Label>
                  <Input
                    id="audienceNiche"
                    placeholder="Ex: Mulheres que querem emagrecer, Donos de pets, Empreendedores..."
                    value={audienceNiche}
                    onChange={(e) => setAudienceNiche(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-purple-300 text-lg py-6"
                    autoFocus
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="audienceDescription" className="text-white">Detalhes do Cliente Ideal (opcional)</Label>
                  <Textarea
                    id="audienceDescription"
                    placeholder="Descreva mais sobre seu público: idade, situação, desafios, objetivos..."
                    value={audienceDescription}
                    onChange={(e) => setAudienceDescription(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-purple-300 resize-none"
                    rows={4}
                  />
                  <p className="text-sm text-purple-300">
                    Quanto mais detalhes, mais precisas serão as dores descobertas
                  </p>
                </div>
              </CardContent>
            </>
          )}

          {currentStep === "solution" && (
            <>
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-3">
                  <Package className="h-6 w-6 text-yellow-400" />
                  Sua Solução
                </CardTitle>
                <CardDescription className="text-purple-200">
                  Qual produto ou serviço você quer promover como solução para as dores?
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="solutionName" className="text-white text-lg">Nome do Produto/Serviço</Label>
                  <Input
                    id="solutionName"
                    placeholder="Ex: Curso de Emagrecimento, App Meu Pet, Consultoria..."
                    value={solutionName}
                    onChange={(e) => setSolutionName(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-purple-300 text-lg py-6"
                    autoFocus
                  />
                  <p className="text-sm text-purple-300">
                    Deixe em branco se ainda não tem um produto definido
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="solutionDescription" className="text-white">Características da Solução</Label>
                  <Textarea
                    id="solutionDescription"
                    placeholder="O que torna seu produto a solução ideal? Funcionalidades, benefícios, diferenciais..."
                    value={solutionDescription}
                    onChange={(e) => setSolutionDescription(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-purple-300 resize-none"
                    rows={4}
                  />
                  <p className="text-sm text-purple-300">
                    A IA usará essas informações para criar conteúdos mais persuasivos
                  </p>
                </div>
              </CardContent>
            </>
          )}

          {currentStep === "review" && (
            <>
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-3">
                  <Check className="h-6 w-6 text-yellow-400" />
                  Revisar e Criar
                </CardTitle>
                <CardDescription className="text-purple-200">
                  Confira as informações antes de criar o projeto
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 text-yellow-400 mb-2">
                      <Building2 className="h-4 w-4" />
                      <span className="font-medium">Marca</span>
                    </div>
                    <p className="text-white text-lg">{brandName || "-"}</p>
                  </div>

                  <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 text-yellow-400 mb-2">
                      <Users className="h-4 w-4" />
                      <span className="font-medium">Cliente Ideal</span>
                    </div>
                    <p className="text-white text-lg">{audienceNiche || "-"}</p>
                    {audienceDescription && (
                      <p className="text-purple-200 text-sm mt-2">{audienceDescription}</p>
                    )}
                  </div>

                  <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 text-yellow-400 mb-2">
                      <Package className="h-4 w-4" />
                      <span className="font-medium">Solução</span>
                    </div>
                    <p className="text-white text-lg">{solutionName || "Não definido"}</p>
                    {solutionDescription && (
                      <p className="text-purple-200 text-sm mt-2">{solutionDescription}</p>
                    )}
                  </div>
                </div>

                {/* Seleção de Modo de Geração */}
                <div className="space-y-3">
                  <Label className="text-white text-lg">Modo de Geração</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setGenerationMode("fast")}
                      className={cn(
                        "p-4 rounded-lg border-2 text-left transition-all",
                        generationMode === "fast"
                          ? "border-yellow-500 bg-yellow-500/20"
                          : "border-white/20 bg-white/5 hover:border-white/40"
                      )}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <Zap className={cn("h-6 w-6", generationMode === "fast" ? "text-yellow-400" : "text-white/60")} />
                        <span className={cn("font-bold text-lg", generationMode === "fast" ? "text-yellow-400" : "text-white")}>
                          Modo Rápido
                        </span>
                      </div>
                      <p className="text-sm text-purple-200">
                        5 slides fixos: Gancho → Slide 1 → Slide 2 → Msg Sub → CTA
                      </p>
                      <p className="text-xs text-purple-300 mt-2">
                        Ideal para produção em massa rápida
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setGenerationMode("assertive")}
                      className={cn(
                        "p-4 rounded-lg border-2 text-left transition-all",
                        generationMode === "assertive"
                          ? "border-green-500 bg-green-500/20"
                          : "border-white/20 bg-white/5 hover:border-white/40"
                      )}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <Target className={cn("h-6 w-6", generationMode === "assertive" ? "text-green-400" : "text-white/60")} />
                        <span className={cn("font-bold text-lg", generationMode === "assertive" ? "text-green-400" : "text-white")}>
                          Modo Assertivo
                        </span>
                      </div>
                      <p className="text-sm text-purple-200">
                        Templates variados com número flexível de slides
                      </p>
                      <p className="text-xs text-purple-300 mt-2">
                        Mais controle e personalização por template
                      </p>
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                  <p className="text-yellow-200 text-sm">
                    <Sparkles className="h-4 w-4 inline mr-2" />
                    Após criar o projeto, a IA vai analisar seu público e descobrir as principais dores divididas em: <strong>Dores Comuns</strong>, <strong>Dores Secundárias</strong> e <strong>Dores Inexploradas</strong>.
                  </p>
                </div>
              </CardContent>
            </>
          )}

          {/* Navigation Buttons */}
          <div className="p-6 pt-0 flex gap-4">
            {currentStep !== "brand" && (
              <Button
                type="button"
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
                onClick={handleBack}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
            )}
            
            {currentStep !== "review" ? (
              <Button
                onClick={handleNext}
                disabled={!canProceed()}
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold flex-1"
              >
                Continuar
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={createProject.isPending}
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold flex-1"
              >
                {createProject.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Criando...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Criar Projeto e Descobrir Dores
                  </>
                )}
              </Button>
            )}
          </div>
        </Card>
      </main>
    </div>
  );
}
