import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Film, Loader2, Sparkles, GraduationCap, ArrowRightLeft, ListOrdered, BookOpen, Lightbulb, ShieldX, Clock, Check } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { REEL_TEMPLATES, type ReelTemplate } from "../../../shared/reelTemplates";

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

// Icon mapping for templates
const TEMPLATE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  GraduationCap,
  ArrowRightLeft,
  ListOrdered,
  BookOpen,
  Lightbulb,
  ShieldX,
  Clock,
};

const CATEGORY_LABELS: Record<ReelTemplate["category"], string> = {
  educational: "Educacional",
  entertainment: "Entretenimento",
  marketing: "Marketing",
  storytelling: "Storytelling",
};

const CATEGORY_COLORS: Record<ReelTemplate["category"], string> = {
  educational: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  entertainment: "bg-green-500/20 text-green-300 border-green-500/30",
  marketing: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  storytelling: "bg-purple-500/20 text-purple-300 border-purple-500/30",
};

export default function NewReelProject() {
  const [, setLocation] = useLocation();
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("");
  const [solution, setSolution] = useState("");
  const [solutionDescription, setSolutionDescription] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("tutorial");
  const [step, setStep] = useState<1 | 2>(1);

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

  const selectedTemplateData = REEL_TEMPLATES.find(t => t.id === selectedTemplate);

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

      {/* Progress Steps */}
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="flex items-center justify-center gap-4 mb-8">
          <div className={`flex items-center gap-2 ${step >= 1 ? "text-pink-400" : "text-purple-400"}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 1 ? "bg-pink-500" : "bg-purple-700"}`}>
              {step > 1 ? <Check className="h-5 w-5 text-white" /> : <span className="text-white font-bold">1</span>}
            </div>
            <span className="font-medium">Escolher Template</span>
          </div>
          <div className="w-16 h-0.5 bg-purple-700" />
          <div className={`flex items-center gap-2 ${step >= 2 ? "text-pink-400" : "text-purple-400"}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 2 ? "bg-pink-500" : "bg-purple-700"}`}>
              <span className="text-white font-bold">2</span>
            </div>
            <span className="font-medium">Configurar Projeto</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 pb-8 max-w-4xl">
        {step === 1 ? (
          /* Step 1: Choose Template */
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Escolha o Tipo de Reel</h2>
              <p className="text-purple-200">Cada template tem uma estrutura otimizada para diferentes objetivos</p>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {REEL_TEMPLATES.map((template) => {
                const IconComponent = TEMPLATE_ICONS[template.icon] || Film;
                const isSelected = selectedTemplate === template.id;

                return (
                  <Card
                    key={template.id}
                    className={`cursor-pointer transition-all duration-200 ${
                      isSelected
                        ? "bg-pink-500/20 border-pink-500 ring-2 ring-pink-500"
                        : "bg-white/10 border-white/20 hover:bg-white/15 hover:border-white/30"
                    }`}
                    onClick={() => setSelectedTemplate(template.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className={`p-3 rounded-lg ${isSelected ? "bg-pink-500" : "bg-purple-700"}`}>
                          <IconComponent className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-white">{template.name}</h3>
                            <span className={`text-xs px-2 py-0.5 rounded-full border ${CATEGORY_COLORS[template.category]}`}>
                              {CATEGORY_LABELS[template.category]}
                            </span>
                          </div>
                          <p className="text-sm text-purple-200 mb-2">{template.description}</p>
                          <div className="flex items-center gap-4 text-xs text-purple-300">
                            <span>{template.totalDuration}s total</span>
                            <span>{template.structure.slides.length + 2} cenas</span>
                          </div>
                        </div>
                        {isSelected && (
                          <div className="text-pink-400">
                            <Check className="h-6 w-6" />
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Template Preview */}
            {selectedTemplateData && (
              <Card className="bg-white/10 border-white/20 text-white mt-6">
                <CardHeader>
                  <CardTitle className="text-lg">Estrutura: {selectedTemplateData.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-red-500/20 rounded-lg">
                      <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center text-white font-bold">
                        {selectedTemplateData.structure.hook.duration}s
                      </div>
                      <div>
                        <p className="font-semibold text-red-300">Gancho</p>
                        <p className="text-sm text-purple-200">{selectedTemplateData.structure.hook.tips[0]}</p>
                      </div>
                    </div>

                    {selectedTemplateData.structure.slides.map((slide, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 bg-blue-500/20 rounded-lg">
                        <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold">
                          {slide.duration}s
                        </div>
                        <div>
                          <p className="font-semibold text-blue-300">{slide.name}</p>
                          <p className="text-sm text-purple-200">{slide.tips[0]}</p>
                        </div>
                      </div>
                    ))}

                    <div className="flex items-center gap-3 p-3 bg-green-500/20 rounded-lg">
                      <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center text-white font-bold">
                        {selectedTemplateData.structure.cta.duration}s
                      </div>
                      <div>
                        <p className="font-semibold text-green-300">CTA</p>
                        <p className="text-sm text-purple-200">{selectedTemplateData.structure.cta.tips[0]}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/10">
                    <p className="text-sm text-purple-300">
                      <strong>Nichos recomendados:</strong> {selectedTemplateData.exampleNiches.join(", ")}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="flex justify-end">
              <Button
                onClick={() => setStep(2)}
                className="bg-pink-500 hover:bg-pink-400 text-white px-8"
              >
                Continuar
                <ArrowRightLeft className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        ) : (
          /* Step 2: Configure Project */
          <Card className="bg-white/10 border-white/20 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Film className="h-6 w-6 text-pink-400" />
                Configurar Projeto
              </CardTitle>
              <CardDescription className="text-purple-200">
                Template selecionado: <strong>{selectedTemplateData?.name}</strong>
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

                {/* Buttons */}
                <div className="flex gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(1)}
                    className="border-white/20 text-white hover:bg-white/10"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Voltar
                  </Button>
                  <Button
                    type="submit"
                    disabled={createProject.isPending}
                    className="flex-1 bg-pink-500 hover:bg-pink-400 text-white"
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
