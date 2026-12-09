# Assets do Klasso: onde cada imagem entra e o prompt para gerar

O app já procura estes arquivos. **Enquanto um arquivo não existir, aparece o emoji ou o gradiente de antes**: nada quebra.
É só gerar, salvar com o nome exato e subir na pasta.

**Regra de estilo para todos os prompts (cole no início da conversa com o GPT):**
> Visual style for a premium SaaS app called Klasso. Palette ONLY: pure black #000000, True Violet #5521F1, Clean White #FFFFFF, Deep Graphite #171717. No green, no lime, no cyan, no blue, no gold unless asked. Apple "liquid glass" look: frosted translucent glass, soft inner highlights, subtle violet glow, clean edges, 3D but minimal. No text, no letters, no watermark. Centered subject, generous padding.

## 1. Medalhas do ranking (substituem 🥇🥈🥉)
Arquivos: `assets/medalhas/medalha-1.png`, `medalha-2.png`, `medalha-3.png`. PNG transparente, 256×256.
> A 3D glass medal icon, circular, with a small ribbon, transparent background. Medal #1: solid True Violet #5521F1 glass core with bright white rim and a white engraved "1" shape. Medal #2: frosted white glass with violet rim, engraved "2". Medal #3: deep graphite #171717 glass with violet rim, engraved "3". Same angle, lighting and size for the three. Transparent PNG, 256x256.
(Se o GPT errar o número, peça sem número: a posição já aparece na lista.)

## 2. Chama da sequência (substitui 🔥)
Arquivo: `assets/icones/chama.png`. PNG transparente, 128×128.
> A stylized flame icon made of violet #5521F1 glass with a white-hot core, soft violet glow, transparent background, 128x128, minimal, no text.

## 3. Selos do dia (5)
Pasta `assets/selos/`, PNG transparente, 256×256. Mesmo formato para os cinco: **hexágono de vidro roxo, ícone branco no centro**.
> A hexagonal badge made of True Violet #5521F1 frosted glass with a thin white rim and soft inner light. In the center, a clean white glyph of: {GLIFO}. Transparent background, 256x256, no text.

| Arquivo | {GLIFO} |
|---|---|
| `selo-primeira.png` | a phone handset |
| `selo-rajada.png` | a lightning bolt |
| `selo-virada.png` | a rocket going up |
| `selo-fechador.png` | a graduation cap |
| `selo-meta.png` | a target with an arrow in the bullseye |

## 4. Patentes (11 níveis)
Pasta `assets/patentes/`: `patente-01.png` … `patente-11.png`. PNG transparente, 512×512. Aparece no card de Patente (Meu Arsenal).
> A military-style rank insignia emblem, level {N} of 11, made of violet #5521F1 glass and white metal, transparent background, 512x512, no text. Complexity grows with the level: level 1 = a single simple chevron; mid levels = more chevrons, stars and wings; level 11 = an ornate emblem with an eagle with spread wings and a crown of white light. Keep the same angle and lighting across the series.
Gere um por vez trocando {N}; peça "same style as the previous one" para manter a série.

## 5. Fundos
- `assets/bg/app-bg.webp`: 2560×1440, fundo de todo o app (fica a 50% de opacidade).
> Abstract dark background, mostly pure black #000000, with soft liquid violet #5521F1 light flowing from the bottom, subtle film grain, very low contrast so white text stays readable, 2560x1440, no objects, no text.
- `assets/bg/hud.webp`: 1600×300, fundo da barra do jogador (topo do Placar).
> Wide abstract banner, deep graphite #171717 to black, a diagonal violet #5521F1 light streak from the left, frosted glass texture, 1600x300, low contrast, no text.

## 6. Mascote (já existe, opcional refazer na paleta nova)
`assets/aguia.webp`, `aguia-rosto.webp`, `aguia-ataque.webp`. Hoje o olho é lima; na paleta nova:
> Same eagle, body in True Violet #5521F1 glass tones, eye in pure white light instead of green, black background, no glow around the body.

## Depois de gerar
1. Converter fundos para `.webp` (squoosh.app) e deixar PNGs dos ícones abaixo de 150 KB.
2. Nome exato, minúsculo, na pasta certa.
3. Subir no GitHub (pasta `assets/`) ou mandar aqui no chat que eu coloco.
