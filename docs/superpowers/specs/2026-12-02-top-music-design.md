# Top Music — Design (v1, web app)

Data: 2026-12-02
Referência visual: `Top Music v01.pdf` (Figma, 6 telas: Library, Live, Fullscreen, Skins, Settings/Default profile, Settings/This song)

## 1. Intenção

Teleprompter de letras para músicos em **shows e ensaios**. O usuário toca guitarra com o iPhone preso no pedestal (ou um iPad no chão) e precisa ler a letra, com cifras, sem tirar as mãos do instrumento. A letra rola sozinha em sincronia com a música; o usuário só inicia, pausa ou corrige com um toque na tela ou um pedal Bluetooth.

Uso pessoal, sem intenção de venda. Usuário não programa — o app será construído e mantido por IA, então simplicidade e confiabilidade valem mais do que sofisticação.

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos**
- Rolagem automática fluida, que termina junto com a música.
- Controle mínimo no palco: toque = play/pausa, pedal = play/pausa e troca de música.
- Letra com cifras coloridas, seções (refrão, verso etc.), notas e marcador de início.
- Perfil padrão + ajustes por música + skins temporárias.
- Setlists ordenadas com troca rápida entre músicas.
- 100% offline após instalado.
- Backup/sincronização manual via iCloud Drive (arquivo único), com indicação do que está pendente.
- Funciona em iPhone e iPad (e no navegador do Mac, para editar letras com teclado).

**Não-objetivos (v1)**
- App nativo / App Store.
- Integração automática com Google Drive ou iCloud (sync é manual).
- Pedais em modo MIDI.
- Controle por um segundo dispositivo / espelhamento.
- Tocar áudio, metrônomo, transposição de tom.

**Anti-objetivos (falha mesmo que "funcione")**
- Qualquer travada, salto ou atraso perceptível na rolagem.
- Toques acidentais que façam algo além de play/pausa durante o show.
- Tela apagando no meio da música.
- Perder letras ou ajustes.
- Precisar de internet no palco.

## 3. Restrições

- **Plataforma:** PWA instalada via Safari "Adicionar à Tela de Início". Limitações aceitas pelo usuário:
  - Brilho: apenas escurecimento por camada (não sobe acima do brilho do sistema).
  - Pedal: só em modo teclado.
  - Sync: manual, com confirmação do usuário a cada envio.
  - Rolagem limitada ao refresh que o Safari entrega (tipicamente 60 fps; ~30 fps em Modo Pouca Energia).
- **Detecção de pedal:** o navegador não sabe se um teclado Bluetooth está conectado. O indicador "Pedal" passa a ativo na **primeira tecla de pedal recebida na sessão**; antes disso, fica neutro ("Pedal: press to check").
- **Hospedagem:** GitHub Pages do repositório `omarsabbag/top-music` (público; Pages gratuito exige repositório público). As letras **nunca** vão para o repositório — ficam só no aparelho e no backup do usuário.

## 4. Abordagens consideradas

| Abordagem | Prós | Contras |
|---|---|---|
| **Nativo Swift/SwiftUI** | Rolagem 120 Hz, brilho real, pasta iCloud sincronizada, pedais MIDI | Xcode, conta Apple (app expira em 7 dias sem conta paga) |
| Multiplataforma (React Native/Flutter) | Android no futuro | Ainda exige Xcode/conta; camada extra sem ganho real |
| **PWA (escolhida)** | Sem Xcode nem conta Apple; teste imediato no aparelho; atualização instantânea | Limitações da seção 3 |

**Escolhida pelo usuário: PWA**, para começar rápido. Migração futura para nativo é possível; o formato de dados (ChordPro + backup JSON) foi escolhido para sobreviver a essa migração.

Stack (decisão do Claude): **TypeScript + Svelte + Vite**, `vite-plugin-pwa` para manifest/service worker, **IndexedDB** para dados (via wrapper leve, ex. `idb`), **Vitest** para testes. Sem backend.

## 5. Formato das músicas (ChordPro)

Cada música é texto ChordPro. Texto puro sem marcação também é válido (renderiza como letra simples).

Suportado na v1:
- Metadados: `{title:}`/`{t:}`, `{artist:}`, `{key:}`, `{duration: m:ss}`.
- Cifras inline: `[Am]palavra` → cifra acima da sílaba, na cor de cifras.
- Seções: `{start_of_chorus}`/`{soc}` … `{end_of_chorus}`/`{eoc}`, idem `verse`/`sov`/`eov`, `bridge`/`sob`/`eob`. Rótulo opcional: `{start_of_verse: Verse 1}`. Sem rótulo → "CHORUS", "VERSE", "BRIDGE".
- Notas: `{comment: texto}`/`{c: texto}` → cartão "NOTE" (estilo Figma).
- **Extensão própria:** `{start}` → seta laranja (➤) na margem, indicando o ponto em que o usuário deve dar play.
- Diretivas desconhecidas: ignoradas silenciosamente. Colchetes que não sejam cifra válida: exibidos como texto.

Renderização: linhas longas quebram; cada par cifra+sílaba é um bloco inline para a cifra ficar sobre a sílaba certa após a quebra. Cifras podem ser ocultadas (toggle em Settings).

Metadados vindos do texto e campos do formulário são a mesma coisa: editar o título no formulário reescreve a diretiva, e vice-versa (fonte única = texto ChordPro). *Decisão do Claude; o builder pode optar por guardar metadados em campos e gerar as diretivas só na exportação, desde que o comportamento visível seja igual.*

## 6. Ajustes: Perfil padrão, Música, Skin

Campos de **ajustes de exibição** (`DisplaySettings`):
- `fontFamily` — Inter (padrão), Helvetica, e mais 2–3 opções legíveis.
- `fontSize` — pt, padrão 28.
- `textColor` (padrão branco), `backgroundColor` (padrão preto).
- `chordColor` (padrão = cor de destaque), `showChords` (padrão on).
- `brightness` — 10–100%, padrão 100%. Implementado como camada preta com opacidade `1 − brightness`.
- `speedAdjust` — ajuste fino da velocidade, −50% a +50%, padrão 0%.

**Perfil padrão:** um `DisplaySettings`. Ao **criar** uma música, ela recebe uma **cópia** do perfil padrão. Alterar o perfil depois **não** muda músicas existentes (texto do Figma: "Existing songs stay unchanged"). Botão "Reset this song to Default" copia o perfil atual para a música.

**Música:** cada uma guarda seu próprio `DisplaySettings` completo. Qualquer alteração feita na tela de show (ex. +/− tamanho) ou em Settings › This song salva só nela.

**Skin:** nome + subconjunto de campos sobrescritos (caixinhas "Override only"): Font, Font size, Text color, Background, **Chord color** (*adicionado pelo Claude: sem ele, cifras verde-limão em fundo bege ficam ilegíveis*), Scroll speed (sobrescreve `speedAdjust`), App brightness.
- No máximo **uma skin ativa** por vez (toggle "Apply to all songs").
- Skin ativa sobrepõe os campos marcados em **todas** as músicas, sem alterar o que está salvo nelas. Desligar → cada música volta ao seu ajuste.
- Ajustes feitos na tela de show com skin ativa: alteram o valor **da música** se o campo não é sobrescrito pela skin; se o campo é sobrescrito, alteram **a skin**. *Decisão do Claude — evita que o usuário mexa e "nada aconteça".*
- Valor efetivo = `skin ativa (campos marcados) ?? ajustes da música`.

**Ajuste global (não por música):** `accentColor` — cor da interface (botões, abas, barra de progresso, destaque da seção atual). Padrão verde-limão do Figma (~`#D4F55A`). Fica em Settings › Default profile, num bloco "App" separado. *Decisão do Claude.*

## 7. Rolagem

**Velocidade por duração (decidido com o usuário).** Cada música tem `scrollDuration` (m:ss) = tempo do play até o fim da letra. Padrão: `{duration}` da música se existir; senão 3:30.

*Decisão do Claude:* `{duration}` e `scrollDuration` são campos distintos. `{duration}` é a duração da música, exibida na Library ("key · duration") e somada nos totais de setlist. `scrollDuration` fica no texto ChordPro como diretiva customizada `{x_scroll_duration: m:ss}` (prefixo `x_` é o mecanismo de extensão do ChordPro), ausente = usa `{duration}`. Por estar no texto, vai junto no `.cho` exportado e no backup. Editar um não altera o outro.

A velocidade é calculada:

```
distância = altura do conteúdo entre o marcador {start} (ou o topo) na linha de leitura
            e o fim do conteúdo na linha de leitura
velocidade (px/s) = distância / scrollDuration × (1 + speedAdjust)
```

Recalcular ao mudar tamanho de fonte, fonte, orientação ou exibição de cifras, preservando a **posição relativa** (fração do caminho já percorrido) para não "pular".

**Linha de leitura:** a ~1/3 da altura da área de letra, a partir do topo. A seção que cruza a linha de leitura é a **atual**: texto em cor cheia + barra lateral na cor de destaque. Seções que já passaram: texto atenuado (cinza). Seções futuras: cor normal.

**Estado inicial ao abrir uma música:** pausada, posicionada de modo que o `{start}` (ou o topo) esteja na linha de leitura.

**Controles:**
- **Toque** na área da letra (movimento < 10 px e < 300 ms) → alterna play/pausa.
- **Arrastar** com o dedo (play ou pausa) → move a letra manualmente para cima/baixo. Durante a reprodução, a rolagem automática continua **do novo ponto** assim que o dedo solta, na mesma velocidade. Sem inércia. *(Inércia fica a critério do builder após teste no aparelho, se for mais natural e não atrapalhar.)*
- **Estado pausado** visível de relance: ícone de pausa grande e translúcido no centro por ~1 s ao pausar, e um indicador pequeno persistente "PAUSED" enquanto pausado.
- **Trava durante a reprodução (decidido com o usuário):** enquanto a letra rola, todos os botões das barras superior e inferior (Voltar, Configurações, Tela cheia, Anterior, Próxima, − / +) ficam atenuados e **não respondem** ao toque. Toque na área da letra continua pausando. Pausado ou no fim da música, tudo volta a funcionar. O **pedal funciona sempre**, inclusive Próxima/Anterior durante a reprodução.
- **Fim da letra:** rolagem para sozinha.
- Animação com `requestAnimationFrame` usando tempo decorrido real (não incremento fixo por frame), com transform/scroll em subpixel para suavidade.

**Barra de progresso:** linha fina acima do menu inferior (cinza-claro), preenchida da esquerda para a direita na cor de destaque, proporcional à posição da rolagem. Sem números.

**Tela acesa:** Screen Wake Lock API enquanto a tela de show estiver aberta; reobter ao voltar ao app. Se falhar, mostrar uma única vez a dica "Ajuste Bloqueio Automático para Nunca".

## 8. Pedal e teclado

Settings › Touch & pedal controls: mapear teclas para ações, com função "pressione a tecla do pedal" (aprender tecla).
- Ações: Play/Pause, Próxima música, Música anterior, Recuar um pouco, Avançar um pouco.
- Padrões: Espaço/Enter = Play/Pause; PageDown/→ = Próxima; PageUp/← = Anterior; ↑/↓ = recuar/avançar ~1 linha.
- Indicador: bolinha no ícone de tela cheia (versão compacta) e faixa "Pedal" na Library — neutra até a primeira tecla de pedal na sessão, depois na cor de destaque.

## 9. Telas

**Referência visual (Figma, resumo para quem não tem o PDF):** interface preta (`#0A0A0B` fundo, cartões `#1A1B1E`, cantos ~16 px), texto branco, secundário cinza `#8E8E93`, destaque verde-limão `#D4F55A` (botões primários preenchidos com texto preto, aba ativa em pílula, links, barra de progresso, rótulos de seção, cifras). Fonte Inter. Rótulos de seção em caixa alta pequena e negrito ("VERSE 1" cinza, "CHORUS" na cor de destaque). Seção atual com barra vertical de 4 px na cor de destaque na margem esquerda. Nota = cartão escuro com rótulo "NOTE" na cor de destaque e texto pequeno. Settings em cartões agrupados com separadores finos; sliders com trilho fino e preenchimento na cor de destaque; botão primário largo fixado no rodapé ("Save …"). Barras da Live com ~44 pt de altura. O PDF original fica fora do repositório (com o usuário).

Interface em **inglês**, como no Figma. Nome do app: **Top Music** (no lugar de "ENCORE"). Tema escuro da interface conforme Figma; alvos de toque ≥ 44 pt. Funciona em retrato e paisagem; no iPad, largura da letra limitada para manter linhas legíveis.

1. **Library** (Figma p.1): título "TOP MUSIC", busca (músicas e setlists), botão "+" (novo: Song / Setlist / Import). Abas Setlists / All songs / Favorites. Setlist exibe nº de músicas e duração total, linhas com nº, título, tom · duração; botão play na primeira. "Edit" abre a edição da setlist. Faixa de status do pedal. Navegação inferior Library / Skins / Settings. **Adicionado:** chip "Sync · N" no topo (N = itens pendentes) e ícone ⟳ ao lado do nome das músicas pendentes.
2. **Live** (p.2): menu superior em uma linha — voltar, nome da música, configurações (abre Settings › This song), tela cheia com bolinha do pedal. Área de letra máxima. Barra de progresso + menu inferior em uma linha — anterior, `− 30 pt +`, próxima.
3. **Fullscreen** (p.3): só letra, barra de progresso e botão de sair da tela cheia no canto superior direito. Toque continua alternando play/pausa.
4. **Skins** (p.4): lista de skins (+ para nova), prévia, toggle "Apply to all songs", caixinhas Override only com valor ao lado, "Save skin". Excluir skin com confirmação.
5. **Settings** (p.5–6): abas Default profile / This song (a aba "This song" só aparece quando aberto a partir da Live ou de uma música). Campos da seção 6, mais `scrollDuration` em "This song" no lugar do slider px/s do Figma, e `speedAdjust` como "Fine-tune speed". Botões Save / Reset this song to Default. Bloco "App": accent color, Touch & pedal controls, Sync & backup.
6. **Song editor** (novo): campos Title, Artist, Key, Scroll duration; área de texto ChordPro com fonte mono; botões Paste, Import file, Preview; Favorite; Delete (com confirmação). Ajuda rápida com a sintaxe ChordPro.
7. **Setlist editor** (novo): nome, adicionar músicas da biblioteca (busca), reordenar arrastando, remover, excluir setlist.

**Navegação na Live:** anterior/próxima segue a ordem da setlist se aberta a partir de uma setlist; senão, a ordem da aba de origem. Ao trocar, a nova música abre pausada no `{start}`. Na primeira/última música, o botão correspondente fica desabilitado.

## 10. Entrada de letras

- Digitar no Song editor.
- Colar texto (botão Paste ou colar direto na área de texto).
- Importar arquivos `.txt`, `.cho`, `.chopro`, `.chordpro`, `.pro` (múltiplos de uma vez) via seletor de arquivos do iOS (inclui iCloud Drive). Título: `{title}` ou nome do arquivo.
- Exportar uma música como `.cho` (compartilhar/baixar).
- No Mac, o mesmo app no navegador serve para editar com teclado; transferência pelo backup.

## 11. Sync / backup (decidido com o usuário: manual)

Arquivo único **`top-music-backup.json`**:
```
{ app: "top-music", schemaVersion: 1, exportedAt,
  songs: [...], setlists: [...], skins: [...],
  defaultProfile: {...}, appSettings: {...} }
```
Cada registro tem `id` (UUID), `updatedAt` e, se excluído, `deletedAt` (lápide; mantida para não "ressuscitar" itens no merge).

**Enviar:** gera o arquivo e abre o compartilhamento do iOS (Web Share API com arquivo); usuário escolhe Salvar em Arquivos › iCloud Drive/Top Music e substitui. Fallback (Mac/sem suporte): download do arquivo. Quando o compartilhamento é concluído (sem cancelar), grava `lastExportedAt`.

**Receber:** usuário escolhe o arquivo; merge por `id`: vale o registro com `updatedAt` mais recente (lápides incluídas). Perfil padrão, skin ativa e appSettings: idem. Mostrar resumo: "3 novas, 2 atualizadas, 1 removida".

**Pendentes:** item com `updatedAt > lastExportedAt` → ícone ⟳ (músicas e setlists) e contagem no chip Sync. Significa "alterado desde o último envio" — o iOS não informa o destino do arquivo, então salvar em outro lugar também conta como enviado (aceito pelo usuário).

**Armazenamento local:** IndexedDB + `navigator.storage.persist()`. Lembrete discreto na Library se não houver envio há mais de 14 dias com pendências. *Decisão do Claude.*

## 12. PWA e entrega

- Manifest: nome "Top Music", `display: standalone`, tema preto, ícones (incluindo apple-touch-icon), status bar `black-translucent`, respeitar safe areas.
- Service worker: offline-first, todos os assets em cache (incluindo fontes; sem fontes de CDN em tempo de execução).
- Atualização: quando houver nova versão, aviso "Update available — tap to reload" (nunca recarregar sozinho, para não interromper um show).
- Deploy: GitHub Actions publicando no GitHub Pages a partir de `main`.

## 13. Validação

- Testes automatizados: parser ChordPro, cálculo de velocidade/posição, resolução de ajustes (perfil/música/skin), merge do backup.
- Checagem manual no iPhone do usuário, **no início da construção** (antes das telas secundárias): rolagem fluida em 60 fps e em Modo Pouca Energia, toque vs. arrasto, recebimento de teclas do pedal no app instalado, wake lock. Se algo falhar aqui, reavaliar antes de seguir.

## 14. Deixado para o builder

- Estrutura de pastas, componentes e nomes.
- Visual das telas novas (Song editor, Setlist editor, Sync), seguindo o estilo do Figma.
- Lista exata de fontes extras e paleta de cores sugeridas.
- Inércia no arrasto (ver seção 7), após teste no aparelho.
- Ícone do app (provisório até o usuário fornecer um).
