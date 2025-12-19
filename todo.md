# Carrossel Generator - TODO

## Etapa 1: Descoberta de Dores
- [x] Interface para entrada de nicho/tema
- [x] Integração com IA para descobrir 5-10 dores principais
- [x] Exibição de dores com recomendação de quantidade de carrosséis
- [x] Seleção de dores para explorar
- [x] Definição de quantidade de carrosséis por dor

## Etapa 2: Geração de Textos
- [x] Geração automática de textos com IA (gancho, slide1, slide2, msg_sub, CTA)
- [x] Interface de revisão em cards/tabela
- [x] Edição individual de carrosséis
- [x] Regeneração de carrosséis individuais
- [x] Aprovação em lote
- [ ] Salvar rascunho para continuar depois

## Etapa 3: Upload de Imagens
- [x] Sistema de upload com 5 pastas (GANCHO, SLIDE_1, SLIDE_2, MSG_SUB, CTA)
- [x] Validação de formato (PNG, JPG, MP4, WebM)
- [ ] Validação de tamanho de imagens
- [ ] Drag-and-drop para upload
- [x] Reutilização automática de imagens entre carrosséis
- [x] Preview de imagens enviadas

## Etapa 4: Montagem e Preview
- [x] Montagem automática de carrosséis (imagem + texto)
- [x] Preview em tempo real (formato TikTok 1080x1920)
- [x] Visualização de como ficará no TikTok

## Editor Visual
- [x] Customização de texto (cor, tamanho, posição, fonte)
- [x] Trocar imagens em cada slide
- [ ] Ajustar duração de cada slide
- [x] Estilo Clara Ozempro (fontes grandes, cores vibrantes)

## Download
- [ ] Download em PNG (imagens individuais por slide)
- [ ] Download em MP4 (vídeo pronto para TikTok)
- [ ] Download de todos os carrosséis em ZIP

## Banco de Dados
- [x] Schema para projetos
- [x] Schema para carrosséis
- [x] Schema para imagens
- [x] Salvar projetos para editar depois
- [x] Histórico de carrosséis criados

## Interface
- [x] Barra de progresso mostrando etapas (descoberta → textos → imagens → montagem → download)
- [x] Dashboard com projetos salvos
- [x] Design responsivo

## Processamento
- [ ] Redimensionar imagens para 1080x1920 com Pillow
- [ ] Sobrepor textos nas imagens com Pillow
- [ ] Gerar vídeo MP4 com FFmpeg
- [ ] Transições suaves entre slides

## Bugs Reportados
- [x] Erro ao enviar imagens na Etapa 3 (corrigido: upload via S3 + compressão automática)

## Melhorias de Imagens (Nova Solicitação)
- [x] Descrições genéricas nas pastas de upload (GANCHO, SLIDE 1, etc.)
- [x] Geração de imagens com IA
- [x] Banco de imagens reutilizáveis (imagens aprovadas ficam salvas)
- [x] Suporte a imagem de referência para consistência (mesma pessoa em diferentes situações)
- [x] Screenshots automáticos de sites/apps para MSG SUB
- [x] Mockups de celular para MSG SUB

## Simplificação da Geração de Imagens (Nova Solicitação)
- [x] Calcular automaticamente quantidade de imagens necessárias (total carrosséis ÷ 3)
- [x] Gerar imagens diretamente sem mostrar prompt ao usuário
- [x] Mostrar progresso da geração em lote
- [x] Remover dialog de prompt manual

- [x] BUG: Imagem de referência não está sendo usada na geração com IA - deve manter características físicas da pessoa (corrigido: prompt modificado para instruir IA a manter características)
- [x] BUG: Imagem de referência não está sendo usada corretamente pela API - precisa enviar a imagem real, não apenas modificar o prompt (corrigido: conversão para base64 + prompt melhorado)
- [ ] Integrar API especializada em consistência facial/face-swapping para manter a mesma pessoa nas imagens geradas
- [x] Implementar integração com Gemini 3 Pro para geração de imagens com consistência de personagem

- [x] BUG: Geração com Gemini retorna 0 imagens geradas (corrigido: nova API key com quota)
- [x] BUG: Gemini não mantém fidelidade das características físicas da pessoa de referência (corrigido: mudou para modelo gemini-3-pro-image-preview + prompt melhorado + ordem correta das partes)
- [x] Ajustar formato do prompt Gemini: imagem primeiro, depois instrução de manter características, depois prompt da cena

## Melhorias de Fluxo (Solicitadas pelo usuário)
- [x] Botão para gerar automaticamente os carrosséis (montagem automática)
- [x] Página de carrosséis finalizados com opção de download e contador de downloads
- [x] Unificar etapa de adicionar/gerar imagens com o dashboard de montagem dos carrosséis

## Correções de UX (Solicitadas pelo usuário)
- [x] Redesenhar layout do Banco de Imagens para mobile (seções clicáveis, layout limpo)
- [x] Implementar download funcional que salva no álbum local com nome do projeto
- [x] Tornar cada seção de upload clicável para abrir dialog

## Novas Funcionalidades (Solicitadas pelo usuário)
- [x] Adicionar botão de IA padrão ao lado do Gemini
- [x] Download funcionando para todos os 5 slides do carrossel
- [x] Edição do texto disponível antes de baixar
- [x] Diagramação do texto na página (posição, tamanho, cor, fundo)

## Melhorias de Geração de Imagens
- [x] Seletor de quantidade de imagens a gerar (1-10)
- [x] Prompts variados baseados nos ganchos/textos de cada carrossel (menos repetitivos)

## Bugs a Corrigir
- [x] BUG: Geração automática não está gerando imagens para todos os carrosséis
- [x] BUG: Download não está funcionando corretamente no dispositivo

## Bugs Críticos a Corrigir (Sessão Atual)
- [x] BUG CRÍTICO: Geração automática não está funcionando (corrigido: simplificado para atribuir imagens existentes)
- [x] BUG CRÍTICO: Download diz "nenhuma imagem disponível" (corrigido: verificação por slide + feedback claro)
- [x] MELHORIA: Dashboard de prontos deve mostrar cada slide com imagem e texto, com opção de editar

## Bugs Críticos (Sessão Atual - Imagens)
- [x] BUG CRÍTICO: Imagens ESTÃO sendo salvas no banco (104 imagens, 37 carrosséis). Problema era CORS no download - corrigido usando fetch para baixar imagem antes de renderizar no canvas

## Bugs Críticos (Sessão Atual - Montagem)
- [x] BUG: Montagem automática não está atribuindo imagens aos carrosséis - RESOLVIDO: imagens ESTÃO atribuídas (47 carrosséis finalizados com todas as 5 URLs preenchidas)
- [x] BUG: Download diz "Nenhum slide tem imagem" - RESOLVIDO: problema era CORS, adicionado proxy no servidor para baixar imagem como base64
- [ ] FEATURE: Adicionar funcionalidade de deletar imagens do banco de imagens

## Bugs (Sessão Atual - Download Mobile)
- [x] BUG: Download diz que foi feito mas não salva no dispositivo mobile (corrigido: agora abre imagem em nova aba no mobile para salvar manualmente)

## PWA (Progressive Web App)
- [x] Criar manifest.json com ícones e configurações
- [x] Adicionar Service Worker para cache
- [x] Configurar meta tags no index.html
- [ ] Testar instalação na tela inicial

## Download Direto (Solicitado pelo usuário)
- [x] Criar endpoint no servidor para gerar PNGs com texto sobreposto (usando Sharp)
- [x] Implementar download direto de imagem única (trpc.download.renderSlide)
- [x] Implementar download em ZIP de todos os slides (trpc.download.renderCarouselZip)
- [x] Atualizar frontend para usar os novos endpoints

## Bugs de Renderização (Sessão Atual)
- [x] BUG: Texto aparece como quadradinhos - CORRIGIDO: usando fonte Noto Sans que suporta UTF-8
- [x] BUG: Formato errado - CORRIGIDO: imagens agora são redimensionadas para 9:16 (1080x1920)

## Nova Abordagem de Download
- [x] Implementar download via screenshot usando html2canvas
- [x] Criar preview em tela cheia (9:16) para captura
- [x] Baixar PNG diretamente do screenshot

## Bugs de Download (Sessão Atual)
- [x] BUG: Erro "oklch" - CORRIGIDO: mudou download de todos para usar canvas nativo ao invés de html2canvas
- [x] BUG: Imagem não carrega no preview - CORRIGIDO: usando proxy do servidor para baixar imagem
- [x] Implementar download de todos os slides usando screenshot (sem ZIP) - CORRIGIDO: agora baixa cada imagem individualmente

## Bugs de Renderização de Download (Sessão Atual)
- [x] BUG: Imagens horizontais ficam distorcidas - CORRIGIDO: usando cover com crop para manter proporção
- [x] BUG: Fundo do texto não aparece - CORRIGIDO: sempre desenha fundo (default escuro se transparent)

## Ajustes de Texto (Sessão Atual)
- [x] Reduzir tamanho do texto no download - CORRIGIDO: multiplicador de 2x para 1.5x
- [x] Reduzir espaçamento entre linhas - CORRIGIDO: lineHeight de 2.6x para 1.8x

## Título e Descrição do Carrossel (Nova Funcionalidade)
- [x] Adicionar campos title e description no schema do banco de dados
- [x] Atualizar geração de textos com IA para incluir título viral e descrição/copyright
- [x] Exibir título e descrição na interface de edição
- [x] Permitir edição manual do título e descrição
- [x] Mostrar título e descrição no dashboard de carrosséis prontos

## Melhorias de Título e Descrição (Sessão Atual)
- [x] Adicionar botão de copiar título
- [x] Adicionar botão de copiar descrição
- [x] Adicionar botão de regenerar título via IA
- [x] Adicionar botão de regenerar descrição via IA
- [x] Criar endpoint de regeneração no servidor

## Excluir Projeto (Nova Funcionalidade)
- [x] Criar endpoint de exclusão de projeto no servidor (já existia)
- [x] Adicionar botão de excluir na lista de projetos
- [x] Implementar dialog de confirmação antes de excluir

## Geração de Imagens Inteligente (Nova Funcionalidade)
- [x] Analisar estrutura atual de geração de imagens
- [x] Criar sistema de prompts específicos por tipo de slide (Gancho, Slide1, Slide2, MsgSub, CTA)
- [x] Integrar contexto do nicho do projeto nos prompts
- [x] Integrar texto da dor/carrossel nos prompts
- [x] Usar IA para gerar prompts personalizados para cada carrossel
- [x] Garantir variedade de prompts (100+ diferentes por projeto)
- [x] Alinhar imagens com a proposta visual de cada slide

## Correções Urgentes (Sessão Atual)
- [x] Verificar por que botão de excluir projeto não aparece - CORRIGIDO: agora sempre visível
- [x] Revisar geração de textos para usar nicho e dores selecionadas - CORRIGIDO: prompt inclui contexto completo
- [x] Garantir que imagens são geradas baseadas no texto específico de cada slide - JÁ IMPLEMENTADO anteriormente

## Melhorias de Prompts de Imagem (Sessão Atual)
- [x] Remover referências fixas a emagrecimento nos prompts padrão
- [x] Usar nicho do projeto dinamicamente em todos os prompts
- [x] Adicionar campo editável de prompt na interface de imagens
- [x] Mostrar sugestão de tipo de imagem esperado por slide (Gancho=impacto, etc)

## Bugs Reportados (Sessão Atual)
- [x] BUG: Dialog de prompt não aparece ao clicar em Gemini/IA Padrão - CORRIGIDO: adicionado dialog no AssemblyStep
- [x] BUG: Carrosséis pendentes do projeto "Mecânico" sumiram - CAUSA: projeto pulou etapa de Textos sem aprovar carrosséis

## Navegação entre Etapas (Nova Funcionalidade)
- [x] Adicionar botão para voltar à etapa anterior - CORRIGIDO: etapas agora são clicáveis
- [x] Criar endpoint para mudar status do projeto - JÁ EXISTIA: project.update
- [x] Permitir navegar livremente entre etapas concluídas - IMPLEMENTADO

## Salvar Texto do Slide (Nova Funcionalidade)
- [x] Adicionar botão de salvar no dialog de edição de texto
- [x] Persistir alterações de texto no banco de dados
- [x] Mostrar feedback visual quando texto for salvo

## Solução/Produto do Projeto (Nova Funcionalidade)
- [x] Adicionar campo solution no schema do projeto
- [x] Adicionar campo de solução na interface de criação de projeto
- [x] Permitir editar a solução em projetos existentes (via endpoint update)
- [x] Integrar solução na geração de textos pela IA (especialmente Slide2, MsgSub e CTA)
- [x] Garantir que o produto seja apresentado como resposta às dores

## Gerenciamento de Carrosséis Pendentes (Nova Funcionalidade)
- [x] Criar endpoint para aprovar todos os carrosséis pendentes de um projeto
- [x] Criar endpoint para excluir um carrossel específico
- [x] Criar endpoint para excluir todos os carrosséis pendentes de um projeto
- [x] Adicionar botão "Aprovar Todos" na interface de Montagem
- [x] Adicionar botão "Excluir Este" no carrossel atual
- [x] Adicionar botão "Excluir Todos Pendentes" com confirmação

## Fluxo Inteligente de Geração de Textos (Nova Funcionalidade)

### 1. Modal de Especificação de Solução
- [x] Criar modal que abre ao clicar em "Gerar Textos"
- [x] Adicionar opções pré-definidas: e-book, app, curso, serviço, produto, consultoria
- [x] Campo para digitar solução customizada
- [x] Campo de descrição adicional (opcional)

### 2. Análise Inteligente com IA
- [x] Criar endpoint para analisar solução com IA
- [x] Gerar insights: benefícios, público-alvo, tom de voz, palavras-chave
- [x] Exibir insights para revisão antes de gerar textos

### 3. Geração de Textos Contextualizada
- [x] Atualizar prompt de geração para usar insights da IA
- [x] Integrar solução como resposta/benefício principal
- [x] Usar palavras-chave e tom de voz nos textos

### 4. Armazenamento de Textos Aprovados
- [x] Criar tabela para histórico de textos aprovados
- [x] Salvar apenas textos que o usuário aprova
- [x] Interface para ver e reutilizar textos anteriores

### 5. Fluxo Completo
- [x] Integrar todas as etapas no fluxo de geração
- [ ] Testar fluxo completo end-to-end

## Posições Intermediárias de Texto (Nova Funcionalidade)
- [x] Adicionar posição "Topo-Centro" (Alto) entre Topo e Centro
- [x] Adicionar posição "Centro-Base" (Baixo) entre Centro e Base
- [x] Atualizar interface de edição com 5 opções de posição
- [x] Atualizar renderização do download para suportar novas posições

## GERADOR DE REELS (Novo Módulo)

### Fase 1: Estrutura de Banco de Dados
- [x] Criar tabela reelProjects (projetos de Reels)
- [x] Criar tabela reelScripts (roteiros gerados)
- [x] Criar tabela reelSlides (slides/cenas do Reel)
- [x] Criar tabela userVoices (vozes clonadas do usuário)
- [x] Criar tabela generatedReels (vídeos finais gerados)
- [x] Criar tabela presetVoices (vozes pré-definidas)

### Fase 2: Geração de Roteiros com IA
- [x] Endpoint para gerar roteiro baseado em nicho e solução
- [x] Estrutura: Gancho (3s) + Desenvolvimento (3-4 slides) + CTA (3s)
- [x] Foco em ganchos ultra-impactantes para os primeiros 3 segundos
- [x] Marcação de tempo por cena
- [x] Interface de criação de projeto de Reels
- [x] Página de projeto com visualização de roteiros
- [x] Edição de roteiros
- [x] Aprovação/rejeição de roteiros
- [x] Abas separadas na Home (Carrosséis e Reels)

### Fase 3: Text-to-Speech + Clonagem de Voz
- [ ] Integrar ElevenLabs API
- [ ] Oferecer 3-5 vozes pré-definidas
- [ ] Implementar clonagem de voz (upload de 30-60s de áudio)
- [ ] Armazenar voice IDs por usuário
- [ ] Retornar timestamps por palavra para sincronização

### Fase 4: Legendas Sincronizadas
- [ ] Gerar legendas com timestamps do TTS
- [ ] Estilo TikTok (palavra por palavra com destaque)
- [ ] Posicionamento configurável (topo, centro, base)

### Fase 5: Composição de Vídeo
- [ ] Instalar FFmpeg no servidor
- [ ] Concatenar vídeos/imagens em sequência
- [ ] Adicionar áudio TTS
- [ ] Adicionar legendas como overlay
- [ ] Exportar em 1080x1920 (9:16)
- [ ] Limite: 25 segundos total

### Fase 6: Upload de Vídeos + Geração IA
- [ ] Upload de vídeos (máx 5s cada)
- [ ] Guia visual de referência por categoria
- [ ] Integração com API de geração de vídeo IA (opcional)
- [ ] Limite de 3s para vídeos gerados por IA

### Fase 7: Interface do Gerador de Reels
- [ ] Nova seção "Reels" na home
- [ ] Fluxo: Projeto > Roteiro > Vídeos > Voz > Preview > Download
- [ ] Preview do Reel antes de gerar
- [ ] Download do vídeo final


## Implementação Completa do Gerador de Reels (Sessão Atual)

### Text-to-Speech com ElevenLabs
- [ ] Criar helper para ElevenLabs API
- [ ] Endpoint para gerar áudio TTS de um roteiro
- [ ] Retornar timestamps por palavra para legendas
- [ ] Interface para selecionar voz pré-definida
- [ ] Interface para clonagem de voz (upload de áudio)
- [ ] Salvar vozes clonadas do usuário

### Upload de Vídeos para Slides
- [ ] Endpoint para upload de vídeo por slide
- [ ] Validação de duração (máx 5s por slide)
- [ ] Armazenamento no S3
- [ ] Interface de upload por slide na página do projeto
- [ ] Preview do vídeo após upload

### Legendas Sincronizadas
- [ ] Gerar legendas a partir dos timestamps do TTS
- [ ] Estilo TikTok (palavra por palavra com destaque)
- [ ] Configurações de estilo (cor, posição, tamanho)
- [ ] Preview das legendas na interface

### Composição de Vídeo com FFmpeg
- [ ] Instalar FFmpeg no servidor
- [ ] Concatenar vídeos/imagens em sequência
- [ ] Adicionar áudio TTS ao vídeo
- [ ] Adicionar legendas como overlay
- [ ] Exportar em 1080x1920 (9:16)
- [ ] Limite de 25 segundos total

### Preview e Download de Reels
- [ ] Preview do Reel completo antes de gerar
- [ ] Botão para renderizar vídeo final
- [ ] Armazenamento temporário (30 dias)
- [ ] Download do vídeo final
- [ ] Contador de downloads


## Implementação Completa do Gerador de Reels (Concluída)

### Fase 1: Estrutura de Banco de Dados
- [x] Tabela reelProjects (projetos de Reels)
- [x] Tabela reelScripts (roteiros com estrutura Gancho + 3 Slides + CTA)
- [x] Tabela reelSlides (vídeos de cada slide)
- [x] Tabela userVoices (vozes clonadas do usuário)
- [x] Tabela presetVoices (vozes pré-definidas)
- [x] Tabela generatedReels (Reels finalizados)

### Fase 2: Geração de Roteiros com IA
- [x] Endpoint para gerar roteiro baseado em nicho e solução
- [x] Estrutura: Gancho (3s) + Desenvolvimento (3-4 slides) + CTA (3s)
- [x] Foco em ganchos ultra-impactantes para os primeiros 3 segundos
- [x] Marcação de tempo por cena
- [x] Interface de criação de projeto de Reels
- [x] Página de projeto com visualização de roteiros
- [x] Edição de roteiros
- [x] Aprovação/rejeição de roteiros
- [x] Abas separadas na Home (Carrosséis e Reels)

### Fase 3: Text-to-Speech com ElevenLabs
- [x] Helper para integração com ElevenLabs API
- [x] Geração de áudio com timestamps por palavra
- [x] Suporte a vozes pré-definidas
- [x] Suporte a vozes clonadas do usuário
- [x] Armazenamento de áudio no S3
- [x] Salvamento de legendas sincronizadas (subtitlesJson)

### Fase 4: Upload de Vídeos
- [x] Upload de vídeos para cada slide (máx 5s cada)
- [x] Validação de formato e tamanho
- [x] Armazenamento no S3
- [x] Preview de vídeos no editor
- [x] Troca de vídeos existentes

### Fase 5: Legendas Sincronizadas
- [x] Componente SubtitleOverlay com estilos TikTok/YouTube/Minimal
- [x] Sincronização palavra por palavra com áudio
- [x] Highlight da palavra atual
- [x] Geração de arquivos SRT/VTT/ASS
- [x] Configuração de posição, cor e tamanho

### Fase 6: Composição de Vídeo
- [x] Helper para preparação de composição
- [x] Geração de arquivo ASS para FFmpeg
- [x] Geração de comando FFmpeg para composição
- [x] Validação de configuração de composição
- [x] Estrutura para processamento assíncrono

### Fase 7: Preview e Download
- [x] Componente ReelPreview com player sincronizado
- [x] Reprodução de vídeos em sequência
- [x] Sincronização de áudio com vídeos
- [x] Indicador de progresso por slide
- [x] Controles de play/pause/reset/mute
- [x] Página de edição de Reel completa

### Testes Unitários
- [x] Testes para gerenciamento de projetos
- [x] Testes para geração de roteiros
- [x] Testes para integração TTS
- [x] Testes para upload de vídeos
- [x] Testes para composição de vídeo
- [x] Testes para Reels gerados


## Melhorias Autônomas do Gerador de Reels

### Exportação de Vídeo com FFmpeg
- [ ] Instalar FFmpeg no ambiente
- [ ] Criar endpoint de composição de vídeo
- [ ] Concatenar vídeos dos slides em sequência
- [ ] Adicionar áudio TTS ao vídeo
- [ ] Renderizar legendas sincronizadas no vídeo
- [ ] Gerar MP4 final pronto para download

### Biblioteca de Vozes Pré-definidas
- [ ] Criar vozes de demonstração (masculina/feminina)
- [ ] Adicionar samples de áudio para preview
- [ ] Interface de seleção de voz com preview
- [ ] Categorizar vozes por gênero e estilo

### Estilos de Legendas
- [ ] Estilo TikTok (highlight palavra por palavra)
- [ ] Estilo YouTube (fundo sólido)
- [ ] Estilo Minimalista (apenas texto)
- [ ] Estilo Karaokê (animação de preenchimento)
- [ ] Configuração de fonte, cor e posição

### Templates de Reels
- [ ] Template Tutorial (passo a passo)
- [ ] Template Antes/Depois (transformação)
- [ ] Template Lista (top 5, 3 dicas)
- [ ] Template Storytelling (narrativa)
- [ ] Template Problema/Solução

### Melhorias no Editor
- [ ] Seletor de cores para legendas
- [ ] Seletor de fontes
- [ ] Ajuste de posição das legendas
- [ ] Preview em tempo real das customizações
- [ ] Salvar preferências de estilo


## Melhorias Autônomas Implementadas (Sessão Atual)

### Exportação de Vídeo com FFmpeg
- [x] FFmpeg já instalado no ambiente
- [x] Serviço de composição de vídeo (ffmpegService.ts)
- [x] Concatenação de vídeos dos slides em sequência
- [x] Adição de áudio TTS ao vídeo
- [x] Renderização de legendas sincronizadas (ASS)
- [x] Endpoint de exportação (composition.exportReel)
- [x] Upload do vídeo final para S3
- [x] Botão de exportar MP4 no editor

### Biblioteca de Vozes Pré-definidas
- [x] Script de seed para vozes (seed-voices.mjs)
- [x] 3 vozes de navegador (offline, sem API)
- [x] 6 vozes ElevenLabs pré-configuradas
- [x] Vozes categorizadas por gênero e provider

### Estilos de Legendas
- [x] Estilo TikTok (highlight palavra por palavra)
- [x] Estilo YouTube (fundo sólido)
- [x] Estilo Karaokê (preenchimento progressivo)
- [x] Estilo Bounce (palavras pulam)
- [x] Estilo Neon/Glow (brilho)
- [x] Estilo Typewriter (máquina de escrever)
- [x] Estilo Minimal (apenas palavra atual)
- [x] Seletor de estilo no editor
- [x] Exportação de constantes (SUBTITLE_STYLES, SUBTITLE_FONTS, SUBTITLE_COLORS)

### Templates de Reels
- [x] Template Tutorial Rápido
- [x] Template Antes e Depois
- [x] Template Top 3 / Lista
- [x] Template Mini História (Storytelling)
- [x] Template Problema e Solução
- [x] Template Derrubando Mitos
- [x] Template Um Dia na Vida
- [x] Seletor de template na criação de projeto
- [x] Preview da estrutura do template
- [x] Função generateScriptPrompt para IA

### Melhorias no Editor
- [x] Seletor de estilo de legendas (6 estilos)
- [x] Botão de exportar MP4 funcional
- [x] Indicador de progresso de exportação
- [x] Download automático após exportação

### Browser TTS (Vozes Offline)
- [x] Serviço de TTS do navegador (browserTTS.ts)
- [x] Suporte a vozes sem API externa
- [x] Estimativa de duração de fala
- [x] Geração de timestamps estimados

### Testes Unitários
- [x] Testes para templates de Reels
- [x] Testes para estilos de legendas
- [x] Testes para geração SRT/VTT
- [x] Testes para vozes pré-definidas
- [x] Testes para validação de composição


## Correções Solicitadas pelo Usuário

- [x] Aumentar limite de upload de vídeo de 10MB para 50MB

- [x] Implementar geração de vídeo por IA com rodízio entre APIs gratuitas


## Melhorias no Editor de Carrossel

- [x] Permitir troca de imagem dos slides acessando o banco de imagens
- [x] Adicionar opções de formatação de texto (fonte, tamanho, cor, posição, sombra)
- [x] Adicionar 7 fontes diferentes (Noto Sans, Roboto, Montserrat, Oswald, Bebas Neue, Playfair, Impact)
- [x] Adicionar opções de sombra de texto (Sem, Leve, Médio, Forte, Brilho)
- [x] Adicionar controle de espaçamento entre letras
- [x] Adicionar controle de altura de linha
- [x] Adicionar opções de peso da fonte (Normal, Negrito, Extra)


## Bugs Reportados (Sessão Atual)

- [x] BUG: Botão de trocar imagem não aparece no editor de slides do carrossel (corrigido: agora sempre visível no mobile)
- [x] BUG: Trocar imagem não funciona - dialog não abre ou imagem não é trocada (corrigido: mutation separada com mensagem correta + atualização do preview)

- [x] Configurar API de geração de vídeo por IA (Replicate/Luma/Kling) - Replicate configurado
- [x] Configurar API do Luma AI para rodízio de geração de vídeo (cancelado - todas pedem pagamento)
- [x] Configurar API do Kling AI para rodízio de geração de vídeo (cancelado - todas pedem pagamento)
- [x] Implementar pseudo-vídeo com 3-4 imagens em sequência + efeitos de transição (alternativa gratuita)


## Templates de Carrossel

- [x] Criar sistema de templates de carrossel (similar aos Reels)
- [x] Implementar 7 tipos: Educativo, Lista, Storytelling, Antes/Depois, Mitos vs Verdades, Problema/Solução, Comparativo
- [x] Atualizar geração de roteiros para usar templates
- [x] Atualizar interface de criação de projeto com seleção de template


## Novo Fluxo de Criação de Projeto (Quiz)

- [ ] Atualizar estrutura do banco para suportar novo fluxo
- [ ] Criar sistema de quiz com etapas progressivas
- [ ] Etapa 1: Nome da Marca
- [ ] Etapa 2: Cliente Ideal (nicho/público-alvo)
- [ ] Etapa 3: Solução/Produto e características
- [ ] Implementar descoberta de dores categorizadas (comuns, secundárias, inexploradas)
- [ ] Criar interface de seleção de dores com quantidade de Reels/Carrosséis para cada
- [ ] Implementar sugestão de templates pela IA para cada conteúdo
- [ ] Permitir usuário alterar tipo de template sugerido


## Novo Fluxo de Criação de Projeto - Quiz Completo (Implementado)

- [x] Criar sistema de quiz com etapas progressivas (ProjectQuiz.tsx)
- [x] Implementar descoberta de dores categorizadas (comuns, secundárias, inexploradas)
- [x] Criar interface de seleção de dores com quantidade de Reels/Carrosséis (ProjectDiscovery.tsx)
- [x] Implementar sugestão de templates pela IA para cada conteúdo (ProjectTemplates.tsx)
- [x] Unificar fluxo de criação de Carrosséis e Reels
- [x] Adicionar rotas: /project/quiz, /project/:id/discovery, /project/:id/templates
- [x] Atualizar banco de dados com novos campos (category, intensity, selectedCarousels, selectedReels)
- [x] Criar rotas de content.suggestTemplates e content.generateFromTemplates


## Navegação para Novo Fluxo

- [x] Adicionar botão "Novo Projeto" na Home que leva para /project/quiz
- [x] Manter botão "Novo Carrossel" existente funcionando


## Bugs e Melhorias (Sessão Atual)

- [ ] BUG: Reels não aparecem na lista de aprovação do novo fluxo
- [ ] MELHORIA: Ajustar número de slides de acordo com o tipo de carrossel
  - Lista (Top 5) → 7 slides (capa + 5 itens + CTA)
  - Antes/Depois → 4 slides (antes, depois, explicação, CTA)
  - Educativo → 5 slides (problema, 3 passos, CTA)
  - Comparativo → 5 slides (intro, opção A, opção B, vencedor, CTA)
  - Storytelling → 6 slides (início, desenvolvimento x3, clímax, CTA)
  - Mitos → 6 slides (intro, mito1+verdade, mito2+verdade, mito3+verdade, CTA)
  - Problema/Solução → 5 slides (problema, agravamento, solução, benefício, CTA)


## Correções da Sessão Atual (Quiz + Templates)

- [x] BUG: Reels não aparecem na lista de aprovação após geração via quiz (corrigido: rota generateFromTemplates agora cria Reels)
- [x] Ajustar número de slides de acordo com o tipo de carrossel (adicionado slideCount ao schema e templates)
- [x] Adicionado campos slide3Text, slide4Text, slide5Text, slide3ImageUrl, slide4ImageUrl, slide5ImageUrl ao schema de carousels
- [x] Adicionado campo slidesJson para flexibilidade de slides dinâmicos


## Novo Fluxo de Imagens Inteligente

- [ ] Pular etapa de aprovação de textos - ir direto para imagens
- [ ] Criar endpoint de análise de prompts necessários pela IA (analisa textos e sugere tipos de imagens)
- [ ] Redesenhar banco de imagens dividido em Carrosséis e Reels
- [ ] Mostrar prompts sugeridos visíveis para cada tipo de imagem
- [ ] Permitir upload ou geração com prompt editável
- [ ] IA agrupa textos similares para otimizar quantidade de prompts

## Reestruturação do Fluxo (Nova Solicitação - Sessão Atual)
- [x] Criar endpoint de análise de prompts necessários pela IA (imageAnalysis.analyzePrompts)
- [x] Criar página SmartImageBank com divisão Carrosséis/Reels
- [x] IA analisa textos e sugere prompts automaticamente
- [x] Prompts visíveis e editáveis na interface
- [x] Adicionar rota /project/:id/images no App.tsx
- [x] Atualizar ProjectTemplates para redirecionar para /images após geração
- [x] Remover etapa de aprovação de textos do fluxo (redirecionamento direto para /images)
- [x] Atualizar navegação do projeto para incluir etapa de Imagens
- [x] Testar fluxo completo: Quiz → Textos → Imagens → Montagem (testado com projeto Meu Mecânico)

## Banco de Imagens Inteligente (Sessão Atual)
- [x] Criar página SmartImageBank.tsx com análise automática de prompts
- [x] Implementar análise por IA dos textos dos carrosséis para sugerir categorias de imagens
- [x] Mostrar prompts visíveis e editáveis para cada categoria
- [x] Implementar geração individual por categoria (botão Gerar com IA)
- [x] Implementar geração em lote (botão Gerar Todas)
- [x] Mostrar progresso total de imagens (X/Y imagens)
- [x] Mostrar miniaturas das imagens já geradas em cada card
- [x] Implementar upload manual de imagens por categoria
- [x] Separar abas Carrosséis/Reels
- [x] Adicionar botão Continuar para ir para montagem
- [x] Corrigir contagem de imagens por tipo de slide (mapeamento correto de tipos)
- [x] Integrar rota /project/:id/images no App.tsx
- [x] Adicionar link para Banco de Imagens Inteligente na Home (cards de projeto)

## Reestruturação do Sistema de Imagens - Categorias Temáticas (Sessão Atual)
- [ ] Remover separação por tipo de slide (GANCHO, SLIDE_1, etc.) do banco de imagens
- [ ] Usar categorias temáticas baseadas na análise de textos (ex: pessoa_frustrada, solucao_app, etc.)
- [ ] Atualizar schema do banco para suportar categorias temáticas nas imagens
- [ ] Modificar página do projeto para mostrar categorias ao invés de tipos de slide
- [ ] Integrar análise de IA para sugerir qual categoria usar em cada slide do carrossel
- [ ] Atualizar montagem automática para usar categorias temáticas

## Reestruturação do Sistema de Imagens por Categorias Temáticas (Sessão Atual)
- [x] Atualizar schema para adicionar campo `category` e `prompt` na tabela images
- [x] Modificar página do projeto para mostrar categorias ao invés de tipos de slide (GANCHO, SLIDE_1, etc.)
- [x] Banco de Imagens Inteligente analisa textos e sugere categorias temáticas
- [x] Cada categoria tem prompt editável para geração com IA
- [x] Imagens agrupadas por tema (pessoa_frustrada, solucao_app, etc.) ao invés de tipo de slide
- [x] Botão "Gerenciar" na página do projeto leva para o Banco de Imagens Inteligente
- [ ] Integrar seleção de categoria na montagem automática de carrosséis

## Correções do Banco de Imagens Inteligente (Sessão Atual)
- [ ] Renomear aba "Carrosséis" para "Tipos de Imagem"
- [ ] Renomear aba "Reels" para "Tipos de Vídeo"
- [ ] Adicionar botão para criar novos tipos de imagem/vídeo manualmente
- [ ] Adicionar seletor de quantidade (1-10) na geração com IA
- [ ] Manter prompt sempre visível e editável

## Correções do Banco de Imagens Inteligente (Sessão Atual)
- [x] Renomear abas: "Carrosséis" → "Tipos de Imagem" e "Reels" → "Tipos de Vídeo"
- [x] Adicionar botão para criar novos tipos de imagem/vídeo manualmente
- [x] Adicionar seletor de quantidade na geração com IA (1-20)
- [x] Manter prompt sempre visível e editável
- [x] Dialog de criação de novo tipo com campos: categoria, descrição, prompt, quantidade mínima

## Sistema de Templates de Carrossel/Reels (Nova Funcionalidade)
- [ ] Criar tabela carouselTemplates no banco de dados
- [ ] Criar tabela reelTemplates no banco de dados
- [ ] Definir estrutura: nome, slides (JSON com tipo e descrição), tipos de imagem necessários
- [ ] Criar templates padrão: Dor-Solução (3 slides), Educacional (5 slides), Storytelling (7 slides)
- [ ] Atualizar geração de textos para usar template selecionado
- [ ] Atualizar Banco de Imagens para organizar por template/tipo de slide
- [ ] Permitir selecionar template ao criar projeto ou carrossel
- [ ] Mostrar tipos de imagem necessários baseado no template


## Reorganização do Banco de Imagens por Templates (Nova Abordagem)
- [x] Analisar estrutura de templates existentes no banco de dados
- [x] Criar nova interface do Banco de Imagens organizado por templates
- [x] Mostrar contagem de carrosséis por template (ex: "Educativo (93)")
- [x] Calcular imagens necessérias por template baseado nos slides
- [x] Permitir gerar imagens para todos os carrosséis de um template
- [ ] Testar fluxo completo


## Melhorias do Banco de Imagens por Templates
- [ ] Adicionar botão de upload ao lado do botão Gerar
- [ ] Mostrar prompt como orientação para upload
- [ ] Exibir miniaturas das imagens geradas/enviadas em cada tipo de slide
- [ ] Permitir visualizar todas as imagens de um tipo de slide


## Excluir Fotos e Salvar Prompts (Nova Funcionalidade)
- [ ] Criar endpoint para excluir imagem do banco de dados
- [ ] Adicionar botão de excluir em cada imagem na galeria
- [ ] Criar tabela para salvar prompts customizados por template/slide
- [ ] Salvar prompt quando usuário editar antes de gerar
- [ ] Carregar prompt salvo ao abrir o template
- [ ] Testar exclusão e persistência de prompts


## Dois Modos de Geração de Carrosséis (Nova Funcionalidade)
- [x] Adicionar campo generationMode ao schema de projects (fast/assertive)
- [x] Criar seleção de modo no quiz de criação de projeto
- [x] Implementar Modo Rápido (5 slides fixos: Gancho → Slide 1 → Slide 2 → Msg Sub → CTA)
- [x] Ajustar Modo Assertivo para templates variados com slides flexíveis
- [x] Adaptar TextsStep para exibir slides conforme o modo
- [x] Adaptar AssemblyStep para exibir slides conforme o modo
- [ ] Testar fluxo completo de ambos os modos


## Reorganização do Fluxo Inicial (Nova Solicitação)
- [x] Usuário não logado → Tela de cadastro/login
- [x] Após cadastro → Redireciona para login
- [x] Após login → Redireciona para criar projeto (não mostra lista de projetos)
- [x] Criar projeto → Escolhe entre Geração Rápida ou Geração Assertiva
- [x] Ajustar Home para mostrar lista de projetos apenas para usuários com projetos existentes
- [x] Criar página SelectMode com cards visuais para escolher o modo
- [x] Adicionar indicador do modo no header das páginas de criação


## Simplificar Fluxo de Criação (Nova Solicitação)
- [x] Remover botão "Novo Carrossel" da Home
- [x] Remover botão "Novo Reel" da Home (ou manter apenas para Reels)
- [x] Deixar apenas um botão "Criar Projeto" que leva para o quiz
- [x] Após criar projeto → Mostrar seleção de modo (Rápido ou Assertivo)
- [x] Remover seleção de modo do quiz (mover para após criação)
- [x] Criar página ProjectSelectMode para seleção de modo após criar projeto
- [x] Adicionar endpoint updateMode no router de projects


## Bugs Reportados
- [x] Erro "Failed to fetch" ao criar projeto (API Mutation Error) - Testado e funcionando
- [x] Trava ao clicar em Modo Rápido após criar projeto - Testado e funcionando

- [x] Página do projeto fica em branco após selecionar Modo Rápido (projeto 600002) - Corrigido: status agora é atualizado para "texts" no Modo Rápido


## Modo Rápido - Seleção de Dores
- [x] Após escolher Modo Rápido, mostrar tela de seleção de dores
- [x] Permitir selecionar quais dores usar (usa DiscoveryStep existente)
- [x] Permitir definir quantidade de carrosséis por dor (usa DiscoveryStep existente)
- [x] Gerar dores automaticamente se não existirem (usa DiscoveryStep existente)
- [x] Integrar com fluxo de geração de textos (ambos os modos vão para discovery)

- [x] Banco de Imagens não mostra os slides - deve aparecer como funcionava antes (Gancho, Slide 1, Slide 2, etc.) - Corrigido


## Separar Modos Rápido e Assertivo Completamente
- [x] Modo Rápido: Não deve mostrar página de templates - usar fluxo antigo simplificado
- [x] Modo Rápido: Banco de imagens simples com 5 slots fixos (sem templates)
- [x] Modo Assertivo: Manter página de templates variados
- [x] Verificar se SmartImageBank respeita o modo de geração do projeto


## Bug: Download de Imagens
- [ ] Imagens dizem que foram baixadas mas não aparecem no álbum local do dispositivo
- [ ] Implementar download em pasta organizada por projeto
- [ ] Criar pasta com nome do projeto automaticamente
- [ ] Salvar todas as imagens do projeto na mesma pasta


## Bug Download (Sessão Atual)
- [x] Download não está salvando PNG no dispositivo - CORRIGIDO: mobile abre imagem em nova aba para salvar manualmente

- [x] Erro "Failed to fetch" ao baixar imagens - CORRIGIDO: adicionado retry com 3 tentativas e melhor tratamento de erros
- [x] Download abrindo imagens SEM texto - VERIFICADO: download está funcionando corretamente com texto sobreposto (testado no desktop)

## Melhorias no Editor de Textos
- [x] Controle de largura do texto (não precisar ir de ponta a ponta)
- [x] Margem/padding horizontal configurável
- [x] Opção de texto em múltiplas linhas com quebra manual (já existia)
- [x] Controle de espaçamento entre linhas (line-height) (já existia)
- [x] Opção de borda/contorno no texto
- [x] Preview em tempo real das alterações

## Aplicar Estilo a Todos os Slides
- [x] Botão para aplicar estilo atual a todos os slides do carrossel
- [x] Manter opção de editar cada slide individualmente
- [x] Toggle "Todos Iguais" / "Por Slide" para alternar entre modos
- [x] Indicador visual (check) nos slides que têm estilo individual configurado

## Presets e Cópia de Estilos
- [x] Sistema de presets de estilo (salvar configurações favoritas)
- [x] Copiar estilo entre carrosséis (via presets - salvar em um, aplicar em outro)
- [x] Preview lado a lado de todos os slides (botão "Ver Todos")

## Melhorias no Editor de Texto (Nova Solicitação)
- [x] Adicionar mais fontes populares (Poppins, Lato, fontes manuscritas) - 20 fontes disponíveis
- [x] Exportar preset como JSON para compartilhar
- [x] Importar preset de JSON

## Rebranding do Projeto
- [x] Incorporar nova logo como favicon/ícone do app
- [x] Renomear projeto para "Gerador de Conteúdo"
- [x] Atualizar título no header

## Template Antes e Depois (Modo Rápido)
- [x] Criar tela de seleção de template após escolher modo rápido
- [x] Renomear template atual para "Template Padrão (5 slides)"
- [x] Criar Template "Antes e Depois" com 3 slides (Gancho/Antes, Transformação, Resultado/Depois)
- [x] Atualizar schema do banco para suportar templateType
- [x] Adaptar geração de textos para template de 3 slides
- [x] Adaptar banco de imagens para 3 categorias (gancho, transformação, resultado)
- [x] Adaptar montagem para funcionar com 3 slides
- [x] Testar fluxo completo do novo template

## Criar Novo Conteúdo em Projetos Existentes
- [x] Adicionar campo batchId/createdAt nos carrosséis para agrupar por lote
- [x] Criar botão "Criar Novo Conteúdo" na página do projeto
- [x] Implementar seleção de modo (Rápido/Assertivo) dentro do projeto existente
- [x] Organizar dashboard do projeto por data de criação dos conteúdos
- [x] Permitir filtrar/navegar entre lotes de conteúdo (agrupado por data)
- [x] Manter banco de imagens compartilhado entre todos os lotes do projeto

## Bugs Reportados
- [ ] Erro "Cannot read properties of undefined (reading '0')" ao descobrir dores
- [ ] Erro "Cannot read properties of undefined (reading '0')" ao analisar solução


## Bugs Corrigidos (Sessão Atual)
- [x] Erro "Cannot read properties of undefined (reading '0')" ao descobrir dores - CORRIGIDO: adicionado tratamento de erro robusto
- [x] Erro "Cannot read properties of undefined (reading '0')" ao analisar solução - CORRIGIDO: adicionado tratamento de erro robusto


## Cliente Ideal na Descoberta de Dores (Nova Funcionalidade)
- [ ] Corrigir erro ao redescobrir dores
- [ ] Criar dialog para descrever cliente ideal ao clicar em Redescobrir
- [ ] Orientar usuário sobre como pensar no cliente ideal (foco no cliente perfeito para o produto)
- [ ] Atualizar prompt de descoberta para usar descrição do cliente ideal
- [ ] Salvar descrição do cliente ideal no projeto


## Cliente Ideal na Descoberta de Dores (Sessão Atual)
- [x] Corrigir erro ao redescobrir dores
- [x] Criar dialog de cliente ideal ao clicar em Redescobrir
- [x] Orientar usuário sobre como pensar no cliente ideal
- [x] Atualizar prompt de descoberta para usar descrição do cliente ideal
- [x] Salvar cliente ideal no projeto para futuras gerações (campo idealClient adicionado ao schema)

## Bugs Reportados (Sessão Atual - Cliente Ideal)
- [ ] BUG: Erro "resposta da IA vazia" ao descobrir dores após preencher cliente ideal

- [ ] BUG: Timeout ao gerar muitos carrosséis (11+) - processo muito lento causa erro de JSON inválido


## Bugs Críticos (Sessão 12/12/2025)
- [x] BUG CRÍTICO: Template "Antes e Depois" não está sendo usado na geração - SelectFastTemplate não lê projectId/batchId da URL (CORRIGIDO: SelectFastTemplate agora lê projectId/batchId e atualiza o template do projeto)
- [x] BUG CRÍTICO: Banco de imagens compartilhado entre lotes - tabela images não tem batchId (CORRIGIDO: adicionado batchId na tabela images e nas funções de criação/listagem)
- [x] BUG: slideCount não estava sendo definido corretamente para template before_after (CORRIGIDO: adicionado slideCount: 3 na criação de carrosséis before_after)
- [x] BUG: Imagens não eram filtradas por batchId no frontend (CORRIGIDO: AssemblyStep, ImagesStep e SmartImageBank agora filtram por currentBatchId do projeto)
- [x] MELHORIA: Adicionado campo currentBatchId na tabela projects para rastrear o lote atual

- [x] BUG: Banco de imagens não se adapta ao template escolhido - deve mostrar apenas os slides do template (CORRIGIDO: SmartImageBank e AssemblyStep agora usam configuração dinâmica por template com nomes corretos)
- [x] BUG: Banco de Imagens dentro do AssemblyStep ainda mostra 5 slides fixos ao invés de se adaptar ao template (CORRIGIDO: agora usa IIFE para determinar slides dinâmicos por template)
- [x] FEATURE: Seletor de lotes na página do projeto - mostrar lotes existentes e opção de criar novo (IMPLEMENTADO: botão "Lotes" no header com dialog mostrando lotes existentes e opção de criar novo)
- [x] MELHORIA: Remover toggle Carrosséis/Reels da página Home (CONCLUÍDO: removido toggle, agora mostra todos os projetos juntos)
- [x] MELHORIA: Adicionar escolha de tipo de conteúdo (Carrossel/Reels) no seletor de lotes do projeto (CONCLUÍDO: botões Carrossel e Reels no dialog de lotes)
- [x] REDESIGN: Página do projeto - seletor de lotes proeminente, botão criar novo evidente, conteúdo do lote escondido por padrão (CONCLUÍDO: novo layout com seletor de lotes como elemento principal, botões grandes de Carrossel/Reels, barra compacta após seleção)
- [x] BUG CRÍTICO: Lote anterior sumindo ao criar novo lote (CORRIGIDO: lotes agora são filtrados por batchId e podem ser alternados via seletor)
- [x] BUG CRÍTICO: Banco de imagens mostrando imagens do lote errado (CORRIGIDO: imagens filtradas por currentBatchId com fallback para imagens sem batchId)
- [x] BUG CRÍTICO: Carrosséis do lote antigo sumiram (CORRIGIDO: queries de pending/finalized agora filtram por batchId do projeto)
- [x] BUG: Botão Aprovar Todos não funciona (INVESTIGADO: funciona para aprovar carrosséis com status pending, não os já aprovados)
- [x] MELHORIA: Renomear "Finalizado" para "Aprovar este" (CONCLUÍDO: renomeado botão e aba "Prontos" para "Aprovados")


## Melhorias de Lotes (Nova Sessão)
- [x] FEATURE: Nome personalizado ao criar lote (CONCLUÍDO: menu de opções com Renomear no seletor de lotes)
- [x] FEATURE: Opção de excluir lote com confirmação (CONCLUÍDO: menu de opções com Excluir e AlertDialog de confirmação)
- [x] FEATURE: Migrar imagens antigas para seus lotes corretos (CONCLUÍDO: imagens migradas via SQL)

- [x] BUG: Erro "Nenhum carrossel foi montado" mesmo com imagens disponíveis (CORRIGIDO: auto-seleção do primeiro lote com carrosséis ao entrar no projeto)

- [x] BUG: Carrosséis montados não aparecem após a montagem (CORRIGIDO: autoAssignImagesToCarousels agora filtra por batchId)
- [x] FEATURE: Mostrar lista de lotes após os carrosséis serem montados (JÁ IMPLEMENTADO: seletor de lotes no header com botão "Trocar Lote")
- [x] MELHORIA: Usar nome do lote preenchido para identificação na lista (JÁ IMPLEMENTADO: batchName exibido na lista de lotes)

- [x] BUG CRÍTICO: Toast "Lote selecionado com sucesso!" aparece repetidamente em loop ao selecionar lote (CORRIGIDO: removida auto-seleção de lote que causava o loop - usuário agora seleciona manualmente)
- [x] BUG: Ao criar novo lote com mesmo template, sistema redireciona para lote existente ao invés de criar novo (CORRIGIDO: updateTemplate agora atualiza o currentBatchId)
- [x] MELHORIA: Exibir nome do lote personalizado na URL e na interface ao invés do ID de data (IMPLEMENTADO: batchName passado na URL e exibido na tela de seleção de template)
- [x] BUG CRÍTICO: Novo lote não está sendo criado - mesmo após selecionar template, o lote não aparece na lista (CORRIGIDO: getProjectBatches agora inclui lotes vazios baseado no currentBatchId do projeto + batchId passado corretamente para geração de textos)

- [x] BUG: Banco de imagens de um lote está sendo disponibilizado para outro lote - deve ser separado por batchId (CORRIGIDO: removido fallback que buscava imagens sem batchId - cada lote agora tem suas próprias imagens)
- [x] MELHORIA: Otimizar layout para mobile - interface dedicada a dispositivos móveis (CONCLUÍDO: header sticky, padding reduzido, cards compactos, botões menores, texto truncado)


## Otimização Mobile Completa
- [ ] Otimizar Home.tsx para mobile
- [ ] Otimizar ProjectSelectMode.tsx para mobile
- [ ] Otimizar SelectFastTemplate.tsx para mobile
- [ ] Otimizar DiscoveryStep.tsx para mobile
- [ ] Otimizar TextsStep.tsx para mobile
- [ ] Otimizar AssemblyStep.tsx para mobile
- [ ] Otimizar ImagesStep.tsx para mobile
- [ ] Otimizar DownloadStep.tsx para mobile

- [x] BUG: Banco de imagens mostra 5 categorias para template "Antes e Depois" que só tem 3 slides - deve respeitar o template (CORRIGIDO: SmartImageBank já usa TEMPLATE_SLIDE_CONFIG dinâmico baseado no templateType do projeto + ImagesStep atualizado para usar getImageTypes)

- [x] BUG CRÍTICO: Imagens geradas com IA não aparecem no banco de imagens - toast diz "3 imagens geradas com sucesso!" mas contador fica em 0 (CORRIGIDO: generateBatch agora passa o batchId ao criar imagens)

- [x] Adicionar logo ao projeto - no header e como favicon (CONCLUÍDO: logo.png adicionada em public/, favicon atualizado, headers da Home, Project e ProjectSelectMode atualizados)

- [ ] BUG: Erro ao descobrir dores - "resposta sem choices. Tente novamente"

## Correções de API LLM (Sessão Atual - 13/12/2025)
- [x] BUG CRÍTICO: Erro "invalid_request_error" ao descobrir dores - CORRIGIDO: removido response_format com json_schema que não é suportado pela API Forge
- [x] Remover response_format de pain.discover
- [x] Remover response_format de solution.analyzeSolution
- [x] Remover response_format de carousel.generate
- [x] Remover response_format de carousel.generateSingle
- [x] Remover response_format de carousel.regenerateTitle
- [x] Remover response_format de carousel.regenerateDescription
- [x] Remover response_format de imagePrompt.analyzeCarouselsForImages
- [x] Adicionar limpeza de markdown (```json...```) nas respostas da IA
- [x] MELHORIA: Usar response_format: { type: "json_object" } ao invés de remover completamente - garante resposta JSON sem precisar de limpeza de markdown

## Dores Manuais (Nova Funcionalidade - 13/12/2025)
- [ ] Adicionar campo para inserir dores manualmente na etapa de descoberta
- [ ] Criar endpoint para adicionar dor manual (pain.createManual)
- [ ] Permitir editar nome e descrição de dores existentes
- [ ] Interface com botão "Adicionar Dor" que abre dialog de entrada

## Dores Manuais (Nova Funcionalidade)
- [x] Botão "Adicionar Dor Manualmente" na tela de descoberta
- [x] Dialog para inserir nome e descrição da dor
- [x] Endpoint createManual no backend
- [x] Botões de editar e deletar em cada dor
- [x] Dialog de edição de dor existente
- [x] Endpoint updateDetails para editar dor
- [x] Endpoint delete para remover dor

## Análise de Dor com IA (Nova Funcionalidade)
- [x] Criar endpoint analyzeRelated que recebe uma dor e retorna dores relacionadas
- [x] Integrar IA para analisar a dor e sugerir 3-5 dores relacionadas
- [x] Mostrar sugestões após adicionar dor manualmente
- [x] Permitir adicionar sugestões com um clique
- [x] Indicar visualmente quais dores são sugestões da IA (badges coloridos: Causa, Consequência, Emocional, Prática)
- [x] Botão "Adicionar Todas" para adicionar todas as sugestões de uma vez

## Bugs de Layout Mobile
- [x] BUG: Botão "Adicionar Dor Manualmente" não aparece na versão mobile da descoberta de dores - CORRIGIDO: Adicionado botão no componente DiscoveryStep.tsx

## Bug de Geração de Carrosséis
- [x] BUG: Erro "Unexpected token '<', <!DOCTYPE... is not valid JSON" ao gerar 109 carrosséis
- [x] Investigar se é timeout ou erro no parsing do JSON - Era timeout por processar muitas dores em sequência
- [x] Corrigir endpoint carousel.generate - Implementado processamento em lotes de 3 dores com Promise.all e try-catch

## Remover Necessidade de Login (Acesso Livre)
- [x] Modificar rotas do backend para usar publicProcedure ao invés de protectedProcedure
- [x] Remover verificação de autenticação no frontend
- [x] Criar sistema de sessão anônima para projetos sem login (usa ID 1 como usuário padrão)
- [x] Testar todas as funcionalidades sem login

## Bug de Download de Slides (Sessão Atual)
- [x] BUG: Download captura preview original, não a versão editada (tarja preta no fundo mesmo após editar)
- [x] SOLUÇÃO: Capturar screenshot do slide editado em tela cheia ao invés do preview
- [x] Abrir slide editado em fullscreen sem botões antes de capturar - CORRIGIDO: captureSlideData agora inclui textStyle completo
