import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, Search, ChevronRight } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface DiscoveryStepProps {
  projectId: number;
  niche: string;
  onComplete: () => void;
}

export function DiscoveryStep({ projectId, niche, onComplete }: DiscoveryStepProps) {
  const [selectedPains, setSelectedPains] = useState<Record<number, number>>({});
  
  const { data: pains, isLoading: painsLoading, refetch } = trpc.pain.list.useQuery({ projectId });
  
  const discoverPains = trpc.pain.discover.useMutation({
    onSuccess: () => {
      toast.success("Dores descobertas com sucesso!");
      refetch();
    },
    onError: (error) => {
      toast.error("Erro ao descobrir dores: " + error.message);
    },
  });

  const updatePain = trpc.pain.update.useMutation();
  
  const generateCarousels = trpc.carousel.generate.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.count} carrosséis gerados com sucesso!`);
      onComplete();
    },
    onError: (error) => {
      toast.error("Erro ao gerar carrosséis: " + error.message);
    },
  });

  const handleDiscover = () => {
    discoverPains.mutate({ projectId, niche });
  };

  const handleTogglePain = (painId: number, recommendedCount: number) => {
    setSelectedPains(prev => {
      if (prev[painId] !== undefined) {
        const newState = { ...prev };
        delete newState[painId];
        return newState;
      }
      return { ...prev, [painId]: recommendedCount };
    });
  };

  const handleCountChange = (painId: number, count: number) => {
    setSelectedPains(prev => ({ ...prev, [painId]: count }));
  };

  const handleGenerate = () => {
    const painsToGenerate = Object.entries(selectedPains).map(([painId, count]) => {
      const pain = pains?.find(p => p.id === parseInt(painId));
      return {
        painId: parseInt(painId),
        painName: pain?.name || "",
        count,
      };
    }).filter(p => p.count > 0);

    if (painsToGenerate.length === 0) {
      toast.error("Selecione pelo menos uma dor");
      return;
    }

    generateCarousels.mutate({ projectId, pains: painsToGenerate });
  };

  const totalCarousels = Object.values(selectedPains).reduce((sum, count) => sum + count, 0);

  return (
    <div className="space-y-6">
      <Card className="bg-white/10 border-white/20 text-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5 text-yellow-400" />
            Etapa 1: Descoberta de Dores
          </CardTitle>
          <CardDescription className="text-purple-200">
            A IA vai identificar as principais dores do nicho "{niche}" para criar carrosséis
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!pains || pains.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-purple-200 mb-4">
                Clique no botão abaixo para descobrir as dores do seu nicho
              </p>
              <Button 
                onClick={handleDiscover}
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
                disabled={discoverPains.isPending}
              >
                {discoverPains.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Descobrindo dores...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Descobrir Dores com IA
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <p className="text-purple-200">
                  {pains.length} dores encontradas. Selecione as que deseja explorar:
                </p>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleDiscover}
                  className="border-white/20 text-white hover:bg-white/10"
                  disabled={discoverPains.isPending}
                >
                  {discoverPains.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Redescobrir"
                  )}
                </Button>
              </div>

              <div className="grid gap-4">
                {pains.map((pain) => (
                  <Card 
                    key={pain.id} 
                    className={`bg-white/5 border-white/10 transition-colors ${
                      selectedPains[pain.id] !== undefined ? 'border-yellow-500/50 bg-yellow-500/10' : ''
                    }`}
                  >
                    <CardContent className="py-4">
                      <div className="flex items-start gap-4">
                        <Checkbox
                          id={`pain-${pain.id}`}
                          checked={selectedPains[pain.id] !== undefined}
                          onCheckedChange={() => handleTogglePain(pain.id, pain.recommendedCount)}
                          className="mt-1 border-white/40 data-[state=checked]:bg-yellow-500 data-[state=checked]:border-yellow-500"
                        />
                        <div className="flex-1">
                          <Label 
                            htmlFor={`pain-${pain.id}`}
                            className="text-white font-semibold cursor-pointer"
                          >
                            {pain.name}
                          </Label>
                          <p className="text-sm text-purple-300 mt-1">{pain.description}</p>
                          
                          {selectedPains[pain.id] !== undefined && (
                            <div className="mt-3 flex items-center gap-2">
                              <Label className="text-sm text-purple-200">Carrosséis:</Label>
                              <Input
                                type="number"
                                min={1}
                                max={50}
                                value={selectedPains[pain.id]}
                                onChange={(e) => handleCountChange(pain.id, parseInt(e.target.value) || 1)}
                                className="w-20 h-8 bg-white/10 border-white/20 text-white text-center"
                              />
                              <span className="text-xs text-purple-400">
                                (recomendado: {pain.recommendedCount})
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {Object.keys(selectedPains).length > 0 && (
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <div className="text-purple-200">
                    <span className="text-yellow-400 font-bold">{totalCarousels}</span> carrosséis serão gerados
                  </div>
                  <Button 
                    onClick={handleGenerate}
                    className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
                    disabled={generateCarousels.isPending}
                  >
                    {generateCarousels.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Gerando textos...
                      </>
                    ) : (
                      <>
                        Gerar Textos
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
