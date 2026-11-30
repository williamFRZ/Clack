# Plantas do IFSul

Coloque aqui as imagens reais, usando andar-1.png, andar-2.png e andar-3.png.
Também são aceitos .jpg, .jpeg e .webp; use somente uma imagem por andar.
Execute `npm run build --prefix frontend` a partir da raiz do repositório.

Cada imagem substitui automaticamente o placeholder do andar correspondente.
A imagem inteira é exibida sem distorção, com zoom e rolagem. Cada sala cadastrada
tem um marcador com sua atividade. Os cartões de salas continuam abaixo.
Marcadores tracejados usam posições provisórias. Em **Posicionar salas**, arraste
o marcador até a sala correspondente. X e Y são percentuais da imagem, salvos no banco.

Os três andares ficam sempre disponíveis. Cadastros antigos chamados Térreo são
exibidos no Andar 1, sem alteração automática no banco. Outros nomes não reconhecidos
continuam visíveis no aviso de salas sem andar padronizado e podem ser corrigidos em Configurações.

As três plantas medem 1536 × 1024 pixels e já estão em paisagem, na mesma escala.
O painel usa a mesma planta clara nos dois temas. Uma linha branca acompanha o
contorno externo e o fundo é transparente. Cada banheiro é identificado por
**BANHEIRO** e pela porta de entrada. No Andar 1 também estão identificadas a
**COZINHA** e a sala de **LIMPEZA**.

As plantas técnicas originais ficam em `originais/` para consulta.

O visualizador permite zoom e abertura da imagem em tamanho completo.

No cadastro/edição de uma sala, a planta acompanha o andar selecionado.
Clique para preencher X/Y antes de salvar. Ao mudar de andar, a posição é limpa.
