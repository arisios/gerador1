import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Sparkles, Zap, Target, ArrowRight, Home } from "lucide-react";
import { getLoginUrl } from "@/const";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";

export default function SelectMode() {
  const { loading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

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
            Fazer Login / Cadastrar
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
            <span className="text-xl font-bold text-white">Criar Projeto</span>
          </div>
          <Link href="/">
            <Button variant="ghost" className="text-white hover:bg-white/10">
              <Home className="h-4 w-4 mr-2" />
              Meus Projetos
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Escolha o Modo de Geração
          </h1>
          <p className="text-xl text-purple-200">
            Como você quer criar seus carrosséis?
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Modo Rápido */}
          <Card 
            className={cn(
              "bg-white/10 border-2 border-yellow-500/50 text-white cursor-pointer transition-all hover:scale-105 hover:border-yellow-500",
              "group"
            )}
            onClick={() => navigate("/project/new?mode=fast")}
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

              <Button className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold mt-4 group-hover:scale-105 transition-transform">
                Começar no Modo Rápido
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>

          {/* Modo Assertivo */}
          <Card 
            className={cn(
              "bg-white/10 border-2 border-green-500/50 text-white cursor-pointer transition-all hover:scale-105 hover:border-green-500",
              "group"
            )}
            onClick={() => navigate("/project/quiz?mode=assertive")}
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

              <Button className="w-full bg-green-500 hover:bg-green-400 text-black font-bold mt-4 group-hover:scale-105 transition-transform">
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
