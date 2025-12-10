# Replicate API - Notas para Integração

## Como usar

```javascript
import Replicate from "replicate";
const replicate = new Replicate();

const output = await replicate.run(
  "model-owner/model-name",
  {
    input: {
      prompt: "...",
    },
  }
);
```

## Autenticação
- Variável de ambiente: REPLICATE_API_TOKEN
- Formato: r8_******

## Modelos de Image-to-Video recomendados
- wan-video/wan-2.5-i2v - Alibaba Wan 2.5 (113k runs, oficial)
- google/veo-3.1-fast - Google Veo 3.1 (106k runs, oficial)

## Preços (estimativa)
- Kling v1.6: $0.28 por 5 segundos de vídeo
- Modelos variam em preço

## Próximos passos
1. Criar conta no Replicate
2. Obter API token
3. Implementar helper no servidor
4. Criar interface no editor
