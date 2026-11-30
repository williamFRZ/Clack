# Gestão Clack — instalação e limites

Esta versão substitui painel, API e firmware juntos. As quatro APIs antigas respondem 410 para impedir acesso sem autenticação. Não misture o firmware antigo com este servidor.

Ao reiniciar, a tranca de sala restaura a posição conforme o último estado local: disponível e manutenção solicitam fechamento; em uso solicita abertura. Essa decisão funciona offline e antecede a sincronização do servidor. Reinício durante movimento, memória inválida ou estado de erro impedem a restauração automática. A aplicação não mede a posição física e não faz calibração do servo; teste na bancada antes de instalar. O cadastrador e o programa independente do armário não são alterados.

## Instalar

Para instalar servidor/painel com containers, siga **[DOCKER.md](DOCKER.md)**.
Ele inclui primeiro administrador, rede do ESP32, uso, atualização e backup.
No Windows, o [iniciador e guia rápido](INSTALACAO-RAPIDA.md) automatizam a
configuração inicial do banco e abrem o painel sem substituir o `.env` existente.
Os passos desta seção são para a instalação sem Docker.

1. PHP 8.2 com mysqli/mysqlnd e MySQL 8. Crie o banco com `Clack_DB.sql` (sem apagar o anterior), copie `config/config.example.php` para `config/config.local.php` e configure um usuário MySQL próprio.
2. Execute `php bin/configurar.php admin "Seu nome"`. O configurador instala/atualiza as tabelas, registra a versão do banco e cria o primeiro administrador. Ele pode ser executado novamente: os operadores e dados existentes são preservados e nenhuma senha é alterada. Tabelas antigas permanecem intactas; cadastros e permissões precisam ser revisados no novo painel, sem concessão automática de acesso.
3. Entre com a senha inicial `20241SL.TDS0007` e altere-a no primeiro acesso: ela é pública. Para escolher outra durante a criação, adicione `--senha-stdin` e informe uma senha de 12 a 72 bytes; a digitação pode aparecer no terminal. O banco armazena apenas o hash. Novas contas são criadas em Configurações; `php bin/operador.php` cria administradores adicionais.
4. Em desenvolvimento: `php -S 0.0.0.0:8080 router.php`. Acesse `http://localhost:8080/painel/`. Para Apache/XAMPP, habilite mod_rewrite e AllowOverride para aplicar `.htaccess`; não disponibilize os diretórios de configuração, fontes e banco. O servidor embutido do PHP serve apenas à demonstração em rede confiável, não à implantação pública.
5. O painel compilado está em `painel/`. Para alterar: `npm ci --prefix frontend` e `npm run build --prefix frontend`. Componentes próprios em React; não foram copiados componentes de terceiros do 21st.
6. Cadastre ambientes com nome, andar e categoria. A planta do andar aparece no formulário: clique no centro da sala antes de salvar. O zoom ajuda a posicionar e X/Y são preenchidos automaticamente. Trocar de andar limpa a seleção anterior. Para corrigir depois, use **Posicionar salas** e arraste o ícone no mapa, ou Configurações → Editar posição para informar X/Y. As coordenadas são percentuais e acompanham o zoom. Pontos com borda tracejada são sugestões provisórias, não localizações validadas. Veja [o tutorial da primeira sala](PRIMEIRA-SALA.md).
7. Cadastre cada dispositivo. Copie o ID e token exibidos uma única vez para `esp32/include/config.local.h`, baseado no exemplo. Use o IP LAN do computador em SERVER_URL, nunca localhost no ESP32.
8. Compile com PlatformIO. Na primeira instalação, inicialize LittleFS com `pio run -d esp32 -t uploadfs`; depois `pio run -d esp32 -t upload`. **Não repita uploadfs em dispositivo em uso:** apaga fila, sequência e permissões. Para substituir/reinicializar hardware, é necessária reprovisão controlada; não reutilize uma identidade com sequência zerada.
9. Cadastre o leitor com DEVICE_MODE=1. No painel, inicie captura, aproxime o cartão e salve nome, matrícula ou NDA, perfil e salas. Não escrevemos dados no cartão: resetar significa desvincular seu UID do cadastro; não é formatação do chip.

**Remover uma sala.** Em Configurações → Ambientes e dispositivos, o administrador pode **Excluir sala** para apagar um cadastro disponível, sem dispositivo, permissões ou eventos. Para uma sala com vínculos ou em manutenção, use **Arquivar sala**. Confira o nome e o andar na confirmação.

O arquivamento remove a sala da planta e das permissões, desativa sua tranca no servidor e mantém os eventos em Histórico → Filtrar sala → Arquivada. Antes de arquivar, sincronize os eventos pendentes e retire a placa de serviço: ela pode continuar aceitando cartões locais sem rede. Encerre o uso da sala, resolva estados de erro e aguarde os comandos pendentes. A remoção fica registrada na auditoria.

### Atalho no Windows com XAMPP

Depois de importar `Clack_DB.sql` pelo phpMyAdmin e preencher `config/config.local.php`, abra o terminal dentro da pasta do Clack e execute:

```powershell
C:\xampp\php\php.exe bin\configurar.php admin "William Meireles"
```

Se o MySQL do XAMPP estiver na configuração padrão local, o arquivo pode usar usuário `root`, senha vazia e porta `3306`. Se houver senha ou outro MySQL instalado, use os dados reais desse serviço. Não mantenha dois serviços de banco disputando a mesma porta.

## Regras implementadas

- Professor, aluno, limpeza e completo têm salas explicitamente autorizadas por cartão. Presets do painel preenchem seleções editáveis; não são permissão implícita.
- **TI tem acesso global** a todos os ambientes, inclusive data center, estoque, administrativos e salas cadastradas futuramente. O servidor inclui cartões TI ativos em cada tranca, mesmo sem registros individuais de permissão. A lista só chega ao ESP32 na sincronização; a revogação não é instantânea offline. Ao mudar de TI para outro perfil, apenas as salas explicitamente escolhidas ficam autorizadas.
- Professor ou completo inicia uma sala disponível e encerra a própria atividade com aproximação normal. Para assumir uma sala em uso por outra pessoa, mantém a mesma tag no leitor por 3 segundos; uma aproximação curta não troca o responsável nem aciona o servo. Ao assumir, pode encerrar a atividade com nova aproximação após retirar a tag. A transferência não movimenta o servo. A verificação automática por horários ainda não está implementada; por enquanto vale a permissão da sala.
- Aluno e limpeza iniciam apenas sala disponível e encerram a própria atividade. A TI também pode iniciar/encerrar a própria atividade em sala disponível. Quando outra pessoa já ocupa a sala, o cartão da TI abre a tranca e grava `acesso_ti_liberado` no histórico, mas conserva o responsável, o horário de início e a cor exibidos no painel. A TI não ignora manutenção/erro. **Regra de limpeza provisória**, para confirmar com o usuário.
- Manutenção/erro recusam cartões; portaria intervém por comandos autenticados, auditados e com expiração de 30 segundos. Um comando por tranca fica pendente por vez. Não há trancamento automático por horário.
- Um cartão mantido sobre o leitor não deve alternar repetidamente a atividade; a detecção de retirada ainda precisa de teste real com RC522.
- Durante a confirmação de 3 segundos e a verificação de retirada da tag, a sincronização é adiada para manter o leitor em observação. Alterações remotas, inclusive revogações e comandos, chegam na próxima sincronização; não há revogação instantânea nesse intervalo ou offline. Em caso de interrupção da leitura, retire a tag e tente novamente. O sinal sonoro depende de buzzer conectado; em dispositivos com OLED a instrução também aparece na tela.
- Contas de portaria e admin separadas; só admin configura ambientes, dispositivos e contas. Sessão expira após 30 minutos sem requisições (o painel aberto renova a sessão com atualização automática). CSRF em mutações, hash de senha e limite de tentativas por IP/login.

Troca de senha está disponível na conta da portaria; outras sessões são invalidadas quando a senha muda. Administradores podem trocar o token de um dispositivo, invalidando a credencial anterior e comandos pendentes sem apagar sequência ou histórico. Atualize o token no firmware, preservando LittleFS.

## Offline e confirmação

O dispositivo conserva permissões, responsável, estado e até 64 eventos em LittleFS com duas cópias alternadas, geração e checksum. Eventos são persistidos antes da ação; somente IDs confirmados pelo servidor saem da fila. O servidor deduplica por dispositivo/sequência e não aplica snapshots de sequência anterior. Atualizações de heartbeat sem alteração não gravam a flash.

Quando lota a fila ou falha a memória, novas operações são bloqueadas e o OLED informa. O protótipo precisa ser ensaiado com corte de energia durante gravação e movimento. Sem primeira sincronização, a tranca não tem cartões autorizados. Limite atual: 100 cartões por sala. A revogação de um cartão só chega ao dispositivo ao reconectar; não existe revogação instantânea offline nem expiração automática da lista.

O horário é obtido do servidor. Após reinício sem rede, eventos têm horário desconhecido e sequência preservada. RTC não foi incluído sem escolha de módulo. O histórico distingue ocorrência e recebimento. Nomes/perfis do evento são snapshots, para não mudar ao editar cadastro.

Em **Histórico**, alterne entre **Eventos dos dispositivos** e **Ações da portaria**. Nos eventos, escolha uma sala para restringir a lista; o calendário filtra o dia selecionado em ambas as abas. Use **Todas as atividades** para limpar a data e voltar ao período geral, mantendo a sala selecionada.
O histórico é atualizado a cada 3 segundos enquanto a seção está aberta, mantendo os filtros e a página consultada. Use **Eventos mais recentes** para voltar da página de eventos anteriores.

Estado da sala é lógico. Não existe sensor de porta/trinco. No boot não se movimenta automaticamente o servo; se houve interrupção durante movimento registrado, o dispositivo entra em erro e requer intervenção. Mesmo com confirmação de comando, posição física requer verificação. Teste e ajuste SERVO_ABERTO/SERVO_FECHADO ao mecanismo antes de instalar.

Comunicação desta entrega: **HTTP autenticado**, no servidor local. MQTT ainda não está implementado. Em LAN compartilhada é necessário HTTPS com validação de certificado antes de uso real: HTTP não protege tokens, senhas nem eventos de escuta/alteração. UID RC522 também não é credencial resistente a clonagem; esta etapa é protótipo acadêmico.

## Modos e fios

| Função | GPIO ESP32 DevKit V1 |
|---|---:|
| RC522 SS/SCK/MISO/MOSI | 5 / 18 / 19 / 23 |
| RC522 RST | 27 |
| OLED SDA/SCL | 21 / 22 |
| Servo sinal | 4 |
| Buzzer ativo (circuito adequado) | 25 |
| LED vermelho (ocupada/indisponível) | 26 |
| LED verde (disponível) | 32 |
| LED amarelo (sem servidor) | 33 |

RC522 e OLED em 3,3 V; terras comuns. Servo em alimentação de 5 V adequada, não no pino 3,3 V. Buzzer com corrente incompatível com GPIO exige transistor/driver. Conferir módulo exato e medir corrente: UPS 5 V/1 A selecionada **ainda não validada** sob pico do MG90S nem em transição de energia.

Na tranca 204 sem OLED, use a pinagem que já está montada: RC522 SS/SCK/MISO/MOSI/RST em GPIO 5/18/19/23/22 e servo em GPIO 13. Os LEDs usam GPIO 26 (vermelho), 32 (verde) e 33 (amarelo); cada LED deve ter resistor em série (por exemplo, 220–1000 Ω), com cátodo no GND. Esses pinos podem ser ajustados por `LED_RED_PIN`, `LED_GREEN_PIN` e `LED_YELLOW_PIN` no `config.local.h`. O verde fica aceso quando disponível; o vermelho quando ocupado ou em manutenção/erro; sem comunicação válida com o servidor, vermelho e verde apagam e o amarelo alterna ligado/desligado a cada 500 ms. O sinal de conexão significa que Wi-Fi e sincronização autenticada com a API estão funcionando.

Durante a confirmação da troca de responsável, acende o vermelho no primeiro segundo, o amarelo no segundo e o verde a partir do terceiro. Se a leitura for interrompida, volta à indicação de estado. Após a transferência ou o movimento do servo ser registrado localmente, o verde pisca três vezes (200 ms ligado e 200 ms desligado) e volta ao estado normal. A confirmação também ocorre offline; ela indica a conclusão registrada pelo dispositivo, não uma autorização recebida do servidor nem a posição física do trinco. As indicações temporárias têm prioridade sobre o aviso de conexão durante sua exibição. Os LEDs ainda precisam ser instalados e validados fisicamente.

- DEVICE_MODE=0: tranca; OLED é opcional (OLED_ENABLED=1, endereço 0x3C). Os três LEDs de status são independentes do OLED.
- DEVICE_MODE=1: cadastrador dedicado; Wi-Fi obrigatório para captura; OLED opcional.
- DEVICE_MODE=2: modo original do firmware principal, com um UID em CABINET_UID e histórico local circular de 64 eventos. O [programa independente do armário](ARMARIO-OFFLINE.md) é uma alternativa separada com cadastro local de várias tags.

## Pendências de entrega física e implantação

- Plantas estilizadas incluídas; faltam a identificação/posição real de salas e a definição final de limpeza.
- Calibração MG90S, curso do trinco, miniporta e caixa PETG.
- Medições da UPS de 1 A, proteção de bateria, autonomia e queda/retorno de energia.
- Testes de bancada com RC522, servo, buzzer, LEDs (incluindo perda/retorno do servidor), persistência e fila cheia. Na tranca 204 sem OLED, testar os LEDs no lugar do display.
- Política e fluxo de recuperação/troca de dispositivo, importação revisada dos cadastros antigos.
- HTTPS local e eventual migração MQTT com autenticação/ACL; testes de carga/limites e revisão de segurança antes de uso em salas reais.
- Demonstração e evidências do TCC II, depois atualização do texto.

## Plantas por andar

O painel tem seleção fixa de Andar 1, Andar 2 e Andar 3, com as plantas estilizadas em paisagem e salas filtradas. Cadastros antigos chamados Térreo aparecem no Andar 1, sem alteração automática no banco. A interface está disponível em português e espanhol do Uruguai: use **Idioma** no canto superior direito da tela de entrada ou do painel. A escolha fica salva naquele navegador.

O visualizador usa a mesma planta clara nos dois temas, com zoom de 100% a 300%.
É possível abrir a imagem completa para ler os nomes dos ambientes menores.
As posições já salvas usam percentuais da imagem. Se um ícone precisar de ajuste
depois da troca da planta, abra **Posicionar salas** e arraste-o até o ambiente.
As plantas técnicas originais ficam em `frontend/src/assets/plantas/originais/`.

### Marcadores e dados de uso

| Cor da porta | Atividade |
|---|---|
| Verde | Disponível |
| Amarelo | Em uso pela limpeza |
| Laranja | Em uso pela TI |
| Vermelho | Em uso por professor, aluno autorizado ou outro responsável |
| Cinza com `!` | Manutenção / erro (não se confunde com ocupação) |

Mouse e foco pelo teclado exibem responsável, matrícula (ou NDA) e data/hora. Clique/toque abre os detalhes e intervenções da portaria; consultar não aciona a tranca. Quando a sala está disponível, os detalhes mostram em laranja o último usuário registrado em uma atividade, logo abaixo do estado. O horário é apresentado no fuso de Montevidéu. O comportamento dos marcadores e do estado offline permanece o mesmo nos dois idiomas.

O banco passa à versão 3. Execute `php bin/configurar.php` em instalações existentes antes de usar o novo painel: são adicionados `mapa_x`/`mapa_y` e o perfil `ti`, sem apagar salas, cartões ou coordenadas antigas. Os campos antigos `x`/`y` não são convertidos automaticamente porque se referiam ao mapa esquemático, não à planta.

### Diagnosticar um cadastrador offline

Abra o monitor serial a 115200 baud. O firmware informa modo/ID, endereço do
servidor, estado do Wi-Fi, IP/gateway e versão do RC522, sem imprimir senha ou
token. Para cadastrador use `DEVICE_MODE=1`. HTTP negativo indica falha de
transporte; 401 indica identidade/token recusados. Confirme acesso de rede ao
notebook e a porta do Docker. Redes de convidados podem isolar os aparelhos.
RC522 com versão `0x00` ou `0xFF` não responde: confira alimentação em 3,3 V,
GND comum e a pinagem SPI do guia; isso é separado da presença online.
Não teste presença enviando pedidos pelo computador em nome do ESP32: confira
conexões originadas no hardware. Atualize com `upload`, preservando LittleFS.

O MOSI usa GPIO 23 por padrão e pode ser ajustado em `RFID_MOSI_PIN`.
Se o leitor usar GPIO 21 para MOSI, configure `OLED_ENABLED=0`: o OLED do
guia usa esse mesmo pino como SDA e não pode compartilhar essa ligação.

### Usar o hotspot do próprio notebook

Se a rede de convidados bloquear comunicação entre aparelhos, o Windows pode
criar um **Hotspot móvel** em 2,4 GHz para o ESP32, mantendo o notebook na rede
com internet. Verifique primeiro se o adaptador suporta essa função.

1. Em Configurações → Rede e Internet → Hotspot móvel, compartilhe a conexão
   Wi-Fi, escolha a banda 2,4 GHz e configure nome/senha da rede local.
2. Ligue o hotspot e consulte seu IPv4 com `ipconfig`. O Windows normalmente
   usa `192.168.137.1`; confira o endereço efetivo antes de configurá-lo.
3. Defina `CLACK_BIND_IP` no `.env` como esse IP privado. Para manter o painel
   também em localhost, use um `compose.override.yaml` local com:

   ```yaml
   services:
     web:
       ports:
         - "127.0.0.1:8080:80"
   ```

   Mantenha esse arquivo fora do Git e aplique `docker compose up -d --wait`.
4. Configure no ESP32 o SSID/senha do hotspot e
   `SERVER_URL="http://IP_DO_HOTSPOT:8080/dispositivo.php"`, mantendo ID/token.
5. No firewall do Windows, permita TCP 8080 apenas no IP/interface do hotspot,
   com origem na sub-rede do hotspot. Uma regra explícita de bloqueio pode
   prevalecer sobre a liberação; revise apenas o bloqueio identificado.
6. Confirme pedidos reais do ESP32 e presença online no painel. Inicie uma
   captura em Cartões e aproxime um cartão para validar o RC522 fisicamente.

O hotspot precisa permanecer ligado durante o uso do dispositivo. O Clack
usa comunicação local; o cadastrador não precisa acessar a internet.

### Cadastrar cartões em sequência e revogar acesso

Em **Cartões → Novo cartão**, escolha o cadastrador e clique **Iniciar
leitura**. Ao receber o UID, o leitor fica disponível para outra leitura;
o UID recebido permanece disponível por dez minutos para salvar o formulário.
Use **Salvar e cadastrar outro** para salvar, limpar nome/matrícula e iniciar
a leitura seguinte, preservando perfil e seleção de salas. Retire a tag
anterior do RC522 antes de aproximar a seguinte.

A aba Cartões separa registros com UID vinculado dos cartões desvinculados.
Cartões bloqueados que ainda têm UID permanecem na lista vinculada e mostram
essa situação na coluna correspondente. Use o único campo **Buscar cartão**
para procurar por nome, matrícula ou UID. A busca mostra todas as
correspondências nas duas listas e ignora maiúsculas e acentos.
O filtro por perfil vale para ambas. A ordem padrão é alfabética; também é
possível ordenar pela ordem de cadastro (mais antigos primeiro).

**Cancelar leitura** ou fechar o formulário libera a captura daquela tela.
Se a tela for interrompida antes de cancelar, o mesmo operador pode recuperar
a leitura em andamento; outro operador aguarda a conclusão ou o prazo de dois
minutos. **Ler outro cartão** descarta a captura atual e inicia uma nova.

Para retirar o acesso sem perder o vínculo físico, abra **Cartões → Editar →
Revogar acesso**. O cartão fica inativo e perde as permissões, inclusive o
acesso global da TI; UID, pessoa e histórico são preservados. **Desvincular
cartão** também remove o UID, permitindo reutilizar a tag em outro cadastro.
As trancas aplicam a revogação ao sincronizar com o servidor; uma tranca
offline pode continuar usando o cache antigo até reconectar.

Todo novo login abre em **Ambientes**, mesmo após sair de outra aba ou trocar de usuário. **Configurações** é exibida e consultada apenas por administradores.


### Acompanhamento de comandos
Nos detalhes da sala, o último comando mostra envio, espera, confirmação pelo dispositivo ou expiração. Durante envio/espera, os botões ficam desabilitados. A confirmação mostra o tempo desde a criação do comando, com resolução de segundos; não mede a posição física da porta. O painel atualiza a cada segundo quando visível.


Diagnóstico de conexão: nos detalhes da sala, consulte o último contato e seu tempo decorrido. O painel diferencia ausência de tranca cadastrada, primeiro contato pendente, online e ausência de comunicação recente. A causa da desconexão exige diagnóstico; o estado da conexão não representa a posição física da porta.


Backup assistido: execute `python bin/backup.py` na pasta do projeto. Consulte `docs/BACKUP-REDE.md` para integridade, recuperação e planejamento do servidor central em rede. Agendamento, HTTPS e validação com múltiplas máquinas ainda precisam ser configurados/testados.
