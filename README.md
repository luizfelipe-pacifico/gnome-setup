# gnome-setup

Meu GNOME no Arch Linux, montado com um comando: aparência (GNOME padrão ou estilo Mac),
apps que fiz para o dia a dia, drivers certos para o hardware e ajustes para gastar pouca
RAM e pouco SSD.

> Repositório pessoal. Não aceito contribuições (pull requests e issues ficam desligados).
> Pode usar à vontade, mas as mudanças são só minhas.

## Instalar

Num Arch Linux com GNOME recém-instalado, abra o Terminal e rode **como seu usuário**
(sem `sudo`; a senha é pedida uma vez):

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/luizfelipe-pacifico/gnome-setup/main/instalar.sh)
```

No final aparece uma janela para **reiniciar**. No primeiro login depois disso, a janela
**Aparência** abre sozinha para você escolher: GNOME, estilo Mac ou **DMN**, cada um claro ou escuro.
Depois ela fica no menu do pé do GNOME (canto superior esquerdo) → **Aparência…**.
Essa janela abre sozinha **uma única vez**: rodar o comando de novo para atualizar não a
abre outra vez. Os papéis de parede (todos em 4K) vêm junto com o repositório: ficam em
`/usr/share/backgrounds/seletor-de-tema` (aparecem em Configurações → Aparência para todas as
contas) e uma cópia vai para a pasta **`~/wallpapers`** de quem roda o comando (sem sobrescrever
nada). O seu papel de parede atual nunca é trocado.

Para **atualizar** depois, rode o mesmo comando: ele baixa a versão nova e só faz o que falta.
O log fica em `~/.cache/gnome-setup-instalacao.log`.

### Só a estilização

Já tem um Arch Linux (ou derivado) com GNOME e quer só o visual? Este comando instala a
**Aparência** (estilo Mac ou GNOME, claro ou escuro), o dock, o menu do pé do GNOME e o app
**Firewall**, sem mexer em drivers, pacman nem desempenho:

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/luizfelipe-pacifico/gnome-setup/main/estilo.sh)
```

Vale para o **sistema todo**: todas as contas do computador são atualizadas (quem já escolheu
um estilo fica com o seu; quem nunca escolheu recebe o estilo de quem rodou), e contas criadas
depois e a tela de login recebem o mesmo estilo como padrão.

No fim a Aparência abre para você escolher o estilo. Saia e entre na sessão para o dock e o
menu do pé do GNOME aparecerem. Rodar de novo atualiza.

## O que o comando faz

**Terminal e pacotes**
- pacman com cores, barra Pac-Man (`ILoveCandy`), 10 downloads paralelos e repositório
  multilib (em x86_64)
- espelhos mais rápidos com `reflector`
- `yay` para o AUR, compilando com todos os núcleos

**Drivers (lê o hardware e se adapta)**
- CPU Intel, AMD ou ARM/Snapdragon: microcode certo (Intel/AMD) e `thermald` em notebooks Intel
- GPU Intel, AMD e NVIDIA, integrada ou dedicada, inclusive notebook com duas placas:
  - Intel: Vulkan e aceleração de vídeo (driver antigo nas gerações antes da Broadwell)
  - AMD: Vulkan (RADV)
  - NVIDIA GTX 16xx / RTX e mais novas: driver aberto da NVIDIA, com suspensão funcionando.
    NVIDIA mais antigas usam o nouveau.
  - Duas placas: o GNOME ganha "Abrir com a placa dedicada"
  - Snapdragon: Vulkan Freedreno
- Máquinas virtuais (QEMU/KVM, VirtualBox, VMware): ferramentas de integração

**Desempenho, RAM e SSD**
- zram (memória comprimida na RAM) com zstd e ajustes de memória para zram; zswap desligado
- agendador de disco por tipo (NVMe, SSD, HD), TRIM semanal e menos escrita de uma vez só
- perfis de energia Economia / Equilibrado / Desempenho. O GameMode liga o Desempenho
  sozinho nos jogos e volta ao perfil anterior quando o jogo fecha.
- `systemd-oomd` para o sistema não travar quando a memória acaba
- `rtkit`: o GNOME desenha a tela e o PipeWire toca o som com prioridade de tempo real
- aviso quando o SSD está atrás do Intel VMD (Core Ultra): ele perde interrupções e trava o
  disco por 30 s de vez em quando. O ajuste é desligar o VMD no BIOS (só em PC só com Linux).
- split lock sem mitigação em x86 (jogos e emuladores ficam mais rápidos)
- logs limitados a 100 MB e coredumps a 500 MB. O `atop` não fica gravando histórico.
- **limpeza automática**: toda semana apaga pacotes velhos baixados, logs antigos e
  runtimes Flatpak sem uso. Todo dia apaga caches sem uso (miniaturas, sobras do yay e do
  pip, cache de shaders...). Lixeira e temporários com mais de 30 dias também somem.
- a loja do GNOME não baixa atualizações sozinha em segundo plano
- busca (Vicinae) leve: sem o motor Node das extensões em TypeScript e sem indexar as pastas
  ocultas da pasta pessoal (dados de apps e caches). Na minha máquina: ~110 MB a menos de RAM e
  índice de 224 MB para 3 MB, e a busca acha os mesmos arquivos de sempre.
- relatório de crash checa de hora em hora (o gatilho já reage na hora em que algo trava)
- `enxugar-sistema`: o pacman não instala as partes repetidas do que o setup coloca (ponteiro
  branco, coleção fixa da fonte Inter) e o cache de pacotes fica só com a última versão.
  Nada que vem com o GNOME ou com o sistema é tirado.
- o estilo Mac gasta quase nada: ícones ~2 MB, fonte Inter variável 1,7 MB, vidro estático
  (calculado uma vez, não a cada quadro) e o widget de fotos desligado por padrão (ligado, no
  máximo 30 fotos de 600 px)

**Apps nativos do GNOME** (só os nativos: outros navegadores, editores de código, Steam, emuladores
e outros apps de terceiros ficam de fora). Arquivos, Console, Configurações, Ajustes, Texto,
Calculadora, Calendário, Relógios, Clima, Mapas, Música, Fotos (Loupe), Vídeos (Showtime),
Câmera, Scanner, Discos, Uso do disco, Logs, Monitor do sistema, Gerenciador de Extensões,
**Papers** (leitor de PDF), **Apostrophe** (leitor/editor de Markdown) e mais. Também instala
PipeWire, Bluetooth, firewall (`ufw`, sempre ligado), Timeshift (backups), `fwupd` (firmware) e acesso a
Google Drive / OneDrive pelo Arquivos (Contas Online).

**Navegador: nenhum.** Cada pessoa instala o que preferir (Firefox, Chrome, Brave...).
As parametrizações (botões coloridos, ícone, cores) se aplicam sozinhas ao navegador que
estiver instalado, inclusive se ele for instalado depois: é só escolher o tema de novo na Aparência.

**Nada pessoal**: o comando não instala contas, chaves, acessos, projetos nem configurações
de quem mantém o repositório. Cada usuário recebe só os apps e o visual. Detalhes em
[docs/o-que-e-instalado.md](docs/o-que-e-instalado.md).

**Meus apps**

| App | Para quê |
| --- | --- |
| Aparência | No menu do pé do GNOME: GNOME, estilo Mac ou DMN, claro ou escuro (abaixo), e o widget de fotos |
| Monitor de Temperatura | Temperatura, ventoinha, CPU, RAM, bateria e troca do modo de energia. Funciona com Intel, AMD e ARM. |
| Controle do zram | Arraste para escolher quanto da RAM vira memória comprimida |
| Firewall | Como o do macOS: liga/desliga, bloquear todas as conexões de entrada, modo invisível e a lista do que pode receber conexões (no lugar do Gufw) |
| Ordem dos Aplicativos | Grade de apps em ordem alfabética ou aleatória |
| Versões | Salvar versões dos projetos (Git), ver o que mudou e voltar atrás |
| Upscale 4K | Amplia uma imagem para qualidade 4K e salva `nome-4k.jpg` ao lado da original. No app Imagens: menu ☰ (canto superior direito) → **Abrir com…** → **Upscale 4K**; no Arquivos: clique direito → Abrir com |
| Relatórios de crash | Cada programa que trava gera um relatório legível em `/var/log/crash-reports` |

**Extensões**: Dash to Dock, Kiwi Menu e AppIndicator (versão certa para o seu GNOME,
direto do extensions.gnome.org) e as minhas **Seleção limpa**: a captura de tela (Print Screen)
abre sem a seleção anterior, é só arrastar para selecionar de novo; **Widget de fotos**; e
**Widgets da área de trabalho**; e **DMN** (liga sozinha com a aparência DMN).

## DMN (pela janela Aparência)

A aparência própria do gnome-setup: vidro bem transparente por todo lado e uma **cor principal automática, tirada do papel de parede**
(como no Windows): troque o papel de parede e a cor muda junto, na hora, inclusive nos apps abertos.
Tudo sai dos padrões da central de controle: vidro escuro com borda fina, cartões mais claros por
dentro, cantos bem redondos, bolinhas coloridas e controles deslizantes grossos.

- **central de controle em cartões** (o menu da direita da barra): Wi-Fi, Bluetooth e Bateria;
  a música que está tocando (Spotify ou qualquer player) com capa e botões; Modo escuro e Não
  perturbe; Economia de energia; Tela e Som. São os controles do próprio GNOME por baixo
- **relógio grande** no meio da área de trabalho: dia da semana, hora e data
- barra de cima **transparente**, mesclada com o papel de parede; hora no canto direito e, no
  meio, uma pílula com a música tocando (clique para pausar)
- calendário, notificações, menus, avisos de volume, trocador de janelas e dock no mesmo vidro
- ícones de apps no estilo do Windows 11 (Fluent) e pastas pintadas com a cor principal
- os meus apps (Aparência, Monitor, Firewall, Controle do zram, Versões) ficam de vidro, com o
  papel de parede desfocado atrás; os botões fechar/minimizar continuam à esquerda com as cores do Mac
- textos em português ou inglês, conforme o idioma do sistema
- ao escolher o DMN, abre uma janela com os dois papéis de parede dele lado a lado, cada um
  mostrando como a interface fica (a cor principal sai do papel): **Fórmula 1 papaya à noite**
  (laranja) e **Skyline GT-R azul na chuva** (azul). Um botão só mantém o papel de parede atual.
  Cada um tem a versão de dia (F1 na pista ao sol, Skyline ao pôr do sol), que entra sozinha
  quando você passa para o tema claro
  Dá para voltar a essa escolha em Aparência → Estilo DMN → Papel de parede
- o relógio grande vem ligado (é a marca do DMN); desliga em Aparência → Estilo DMN

## Estilo Mac (pela janela Aparência)

Escolher um tema "Apple" aplica o estilo; escolher um tema "GNOME" desfaz tudo e volta ao
que você tinha antes. Os ajustes valem só para os apps nativos do GNOME e para os meus apps.
Apps de fora (Chrome, Flatpaks etc.) continuam como são; só os três botões ganham as cores:
no Firefox por `userChrome.css` e nos apps GTK3 (apps do AUR, Chrome) pelo `gtk-3.0/gtk.css`.
No Chrome, escolha o tema "GTK" em Configurações → Aparência; com tema da loja ele desenha
os próprios botões.

- botões fechar/minimizar/maximizar coloridos e à esquerda
- ponteiro do macOS e fonte Inter
- ícones dos apps nativos no formato do Mac, sem copiar os da Apple. Console, Monitor,
  Calculadora, Editor de Texto, Música e Lixeira ficam no estilo Mac. Programas (sacola),
  Contatos, Clima, Discos, Câmera e Extensões usam desenhos coloridos. Web (bússola sobre um globo, se
  instalado), Arquivos (pasta), Vim e Vicinae têm desenho próprio no estilo da sacola: o quadrado
  arredondado é o próprio objeto, sem nada colado em cima. O Firefox fica com a raposa no globo,
  no azul do Developer Edition. Bateria, rede, volume e apps de fora continuam como são.
- Calendário com a data de hoje no ícone (mistura do calendário da Apple e da Samsung),
  atualizado todo dia
- Arquivos por dentro como o Finder, espaçoso e limpo: pastas finas e claras como as do Mac, barra lateral com
  ícones na cor de destaque, na grade o nome selecionado vira uma pílula azul e na lista a seleção
  fica azul inteira
- dock embaixo e centralizada, com pontinho nos apps abertos
- relógio com dia da semana e sem canto ativo
- o papel de parede nunca é trocado; os do setup ficam como opção em Configurações → Aparência:
  o do gnome-setup, Montanhas no pôr do sol, Balão nas montanhas, Ondas violeta, Curvas grafite,
  Astronauta entre asteroides, Astronauta e o reflexo da Terra, Fórmula 1 papaya,
  Skyline GT-R azul e as paletas verde, azul,
  laranja e vermelha (o do gnome-setup, o Fórmula 1, o Skyline e as paletas verde e azul trocam sozinhos com o modo
  claro/escuro)
- **Super+Espaço** abre a busca (Vicinae) com cara de Spotlight: só a barra até digitar, vidro,
  cantos arredondados e as cores do Mac
- lixeira clara no tema claro e escura no escuro
- "Usar esta aparência para todos" também leva tema, ponteiro, fonte e ícones para a tela de login
- **widget de fotos** (vem desligado): um quadro na área de trabalho que passa as fotos que você
  escolher, como no Mac. Liga e escolhe as fotos em Aparência… (elas são copiadas já reduzidas)
- **outros widgets do Mac** (vêm desligados), numa coluna à esquerda ou à direita: **Relógio** de
  ponteiros, **Calendário** (dia de hoje), **Clima** (a cidade escolhida no app Clima) e
  **Baterias** (computador e aparelhos Bluetooth). Cada um liga em Aparência… e abre o app dele
  com um clique; com todos desligados, a extensão nem roda
- vidro na barra, dock e tela de apps (Blur my Shell, modo leve) e efeito de minimizar "lâmpada"

## Organização do repositório

```
instalar.sh            comando de uma linha (baixa o repositório e roda o setup)
estilo.sh              comando de uma linha só da estilização (roda o bin/instalar-seletor-de-tema)
setup.sh               instalação completa, adaptada ao hardware
bin/                   meus apps e scripts (vão para /usr/local/bin)
applications/, icons/  atalhos e ícones dos apps
wallpapers/            papéis de parede (gerar.py recria gnome-setup-claro e gnome-setup-escuro)
gnome/configuracoes.ini   configurações do GNOME (dconf)
extensoes/             minhas extensões do GNOME Shell
vicinae/themes/        cores do Mac para a busca (Vicinae)
sistema/               arquivos de sistema: desempenho, zram, discos, limpeza, crash, firewall
pessoal/               coisas só da minha máquina (RPCS3, controle de PS4); o setup não instala
tests/regressao.sh     testes de regressão (rodam antes de cada push e no GitHub Actions)
.githooks/pre-push     bloqueia o push se algum teste falhar
docs/                  documentação detalhada
```

## Documentação

- [Instalação e atualização](docs/instalacao.md)
- [O que é instalado (e o que não é)](docs/o-que-e-instalado.md)
- [Problemas comuns](docs/problemas-comuns.md)
- [Testes de regressão](docs/testes.md)

## Testes

Todo erro já resolvido vira um teste em `tests/regressao.sh`, para nunca voltar:

```bash
git config core.hooksPath .githooks   # uma vez por clone: commit e push só saem com os testes passando
bash tests/regressao.sh               # rodar na mão
```

Para atualizar só a aparência e o app Firewall sem rodar tudo: `bin/instalar-seletor-de-tema` (é o que o `estilo.sh` roda).

Requisitos: Arch Linux (ou derivado com pacman) e GNOME. Testado no GNOME 51.
