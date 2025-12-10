# Pesquisa: APIs de Geração de Vídeo com Planos Gratuitos

## Resumo das APIs Encontradas

### 1. Replicate (replicate.com)
- **Plano gratuito**: Sim, alguns modelos são gratuitos para testar
- **Modelos gratuitos de vídeo**:
  - `minimax/video-01` - Text/Image to video
  - `luma/reframe-video` - Reframe vídeos até 30s
  - `topazlabs/video-upscale` - Upscale de vídeos
- **Preços após free tier**:
  - Wan 2.1: $0.20 (480p) - $0.40 (720p) por vídeo
  - Kling v2.5: $0.35 por 5s + $0.07/s adicional
- **API**: Sim, fácil de usar com Node.js
- **Requer cartão**: Não para modelos gratuitos

### 2. Luma AI Dream Machine (lumalabs.ai)
- **Plano gratuito**: 8 vídeos/mês (draft mode, com watermark)
- **Limitações gratuitas**:
  - Draft resolution apenas
  - Watermarks
  - Não comercial
  - Processamento lento
- **API**: Sim, disponível
- **Preços pagos**: $7.99/mês (50 vídeos)

### 3. Kling AI (klingai.com)
- **Plano gratuito**: 166 créditos/mês (login diário)
- **Como obter mais créditos**:
  - Login diário
  - Referral: 500 créditos por amigo convidado
  - Gmail dot trick (múltiplas contas)
- **API**: Sim, disponível
- **Qualidade**: Alta, estilo cinematográfico

### 4. Pika Labs (pika.art)
- **Plano gratuito**: 80 créditos/mês
- **Custo por vídeo**: 10-60 créditos
- **API**: Via fal.ai
- **Limitações**: Watermark no plano gratuito

### 5. Haiper AI (haiper.ai)
- **Plano gratuito**: Sim, completamente gratuito para testar
- **Qualidade**: Boa para vídeos curtos
- **API**: Disponível via integrações

### 6. Fal.ai (fal.ai)
- **Agregador de APIs** - Acesso a múltiplos modelos
- **Preços**:
  - Wan 2.1: $0.20-$0.40 por vídeo
  - Kling v2.5: $0.35 por 5s
  - Veo 3: $0.20-$0.40 por segundo
- **Vantagem**: Uma API, múltiplos modelos

## Estratégia de Rodízio Recomendada

### Prioridade 1: Gratuitos
1. **Replicate (minimax/video-01)** - Gratuito para testar
2. **Luma AI Free** - 8 vídeos/mês
3. **Kling AI Free** - 166 créditos/mês

### Prioridade 2: Baixo Custo
1. **Replicate (Wan 2.1)** - $0.20/vídeo
2. **Fal.ai (Wan 2.1)** - $0.20/vídeo

### Prioridade 3: Alta Qualidade
1. **Kling v2.5** - $0.35/5s
2. **Veo 3** - $0.20-$0.40/s

## Implementação do Sistema de Rodízio

```typescript
const VIDEO_PROVIDERS = [
  { name: "replicate_free", priority: 1, dailyLimit: 5 },
  { name: "luma_free", priority: 2, monthlyLimit: 8 },
  { name: "kling_free", priority: 3, monthlyLimit: 166 },
  { name: "replicate_paid", priority: 4, costPerVideo: 0.20 },
  { name: "fal_paid", priority: 5, costPerVideo: 0.20 },
];
```

## Conclusão

A melhor estratégia é:
1. Usar Replicate como principal (tem modelos gratuitos + pagos baratos)
2. Implementar fallback para fal.ai
3. Rastrear uso de cada provider no banco de dados
4. Alternar automaticamente quando limite é atingido
