# Karaoke Animasom — GitHub Pages Ready

Aplicação web estática pronta a publicar diretamente no GitHub Pages (`*.github.io`) ou em qualquer alojamento estático com caminhos relativos (`./`).

## Alterações incluídas
- **Fila FIFO automática em tempo real**: calcula `A CANTAR AGORA`, `Pedidos à tua frente`, `A tua posição` (`1.º`, `2.º`...) e `Próximos participantes` diretamente a partir da fila ordenada por ordem de chegada, impedindo duplicação entre quem canta agora e os próximos participantes.
- **Cartão destacado (`01`) sem sobreposições**: espaçamento e quebras de linha limpos entre o nome do participante, `● És o próximo`, `O TEU PEDIDO · PREPARA-TE!` e `[Artista] — [Música]`, tanto em ecrãs móveis como em ecrãs largos.
- **Secção "Fila de Pedidos" limpa**: sem filtros de categoria (`Todos`, `Por Cantar`, `Catálogo`, `Externos`) e sem botão `Esvaziar Fila` nessa secção.
- **Gestão & Palco reorganizada**: botão `Esvaziar Fila` movido para dentro do cartão `Área de Participantes` ao lado de `Ligar` e `Desligar`, e cartão `A CANTAR AGORA` colocado imediatamente a seguir ao cartão `Área de Participantes`.
