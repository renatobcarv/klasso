# Assets Klasso — vidro violeta

Pacote de 22 imagens para integração no Placar e no Meu Arsenal.

## Direção visual

Preto `#000000`, True Violet `#5521F1`, Clean White `#FFFFFF` e Deep Graphite
`#171717`. Vidro translúcido e fosco, iluminação interna suave, bordas limpas
e volume discreto. Sem lima, verde, ciano ou dourado; sem texto nas imagens.

## Arquivos

| Uso | Caminho | Dimensões | Formato |
| --- | --- | --- | --- |
| Ranking, posições 1–3 | `assets/medalhas/medalha-{1,2,3}.png` | 256 × 256 | PNG transparente |
| Sequência | `assets/icones/chama.png` | 128 × 128 | PNG transparente |
| Primeira ligação | `assets/selos/selo-primeira.png` | 256 × 256 | PNG transparente |
| Rajada | `assets/selos/selo-rajada.png` | 256 × 256 | PNG transparente |
| Virada | `assets/selos/selo-virada.png` | 256 × 256 | PNG transparente |
| Fechador | `assets/selos/selo-fechador.png` | 256 × 256 | PNG transparente |
| Meta batida | `assets/selos/selo-meta.png` | 256 × 256 | PNG transparente |
| Patentes 01–11 | `assets/patentes/patente-{01..11}.png` | 512 × 512 | PNG transparente |
| Fundo do app | `assets/bg/app-bg.webp` | 2560 × 1440 | WebP |
| Topo do Placar | `assets/bg/hud.webp` | 1600 × 300 | WebP |

Todos os ícones têm menos de 150.000 bytes. Exportação com redimensionamento
Lanczos, compressão PNG e quantização com transparência quando necessária.
Fundos convertidos localmente para WebP, qualidade 85.

## Prévia

![Primeiro lugar](../assets/medalhas/medalha-1.png)
![Segundo lugar](../assets/medalhas/medalha-2.png)
![Terceiro lugar](../assets/medalhas/medalha-3.png)
![Chama](../assets/icones/chama.png)

![Primeira ligação](../assets/selos/selo-primeira.png)
![Rajada](../assets/selos/selo-rajada.png)
![Virada](../assets/selos/selo-virada.png)
![Fechador](../assets/selos/selo-fechador.png)
![Meta](../assets/selos/selo-meta.png)

![Patente 01](../assets/patentes/patente-01.png)
![Patente 02](../assets/patentes/patente-02.png)
![Patente 03](../assets/patentes/patente-03.png)
![Patente 04](../assets/patentes/patente-04.png)
![Patente 05](../assets/patentes/patente-05.png)
![Patente 06](../assets/patentes/patente-06.png)
![Patente 07](../assets/patentes/patente-07.png)
![Patente 08](../assets/patentes/patente-08.png)
![Patente 09](../assets/patentes/patente-09.png)
![Patente 10](../assets/patentes/patente-10.png)
![Patente 11](../assets/patentes/patente-11.png)

![Fundo do app](../assets/bg/app-bg.webp)
![HUD](../assets/bg/hud.webp)

## Integração pendente

Este pacote entrega as imagens; o encaixe nos componentes fica para a integração.
Os selos em `js/views/placar-fx.js` ainda apontam para `assets/selo-*.png`:
atualizar para `assets/selos/selo-*.png` ao integrar. As patentes seguem a ordem
dos 11 níveis; medalhas correspondem às posições 1, 2 e 3.

A águia de marca (`assets/aguia*.webp`) não foi substituída neste pacote.
A águia presente nas patentes superiores pertence à série de insígnias.
