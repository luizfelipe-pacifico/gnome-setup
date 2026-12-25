#!/usr/bin/env bash
# Testes de regressão: cada erro já resolvido vira uma checagem aqui, para nunca voltar.
# Rodam sozinhos antes de cada push (.githooks/pre-push) e no GitHub Actions.
#   bash tests/regressao.sh
set -uo pipefail
cd "$(dirname "$(readlink -f "$0")")/.."

falhas=0
passou() { echo "  ok   $*"; }
falhou() { echo "  FALHA $*"; falhas=$((falhas + 1)); }
checa() { local nome=$1; shift; if "$@"; then passou "$nome"; else falhou "$nome"; fi; }

# Scripts em bash que o instalador roda (pessoal/ não é instalado e fica de fora)
mapfile -t SCRIPTS < <(
  { ls instalar.sh estilo.sh setup.sh
    grep -lE '^#!.*\b(ba)?sh\b' bin/* ; } | sort -u)
INSTALADOS=(instalar.sh estilo.sh setup.sh bin/* gnome/* applications/* sistema -r)

echo "== Sintaxe"
for f in "${SCRIPTS[@]}"; do checa "bash -n $f" bash -n "$f"; done
for f in $(grep -lE '^#!.*python' bin/*); do
  checa "python compila $f" python3 -c "import ast,sys; ast.parse(open(sys.argv[1]).read())" "$f"
done
if command -v shellcheck >/dev/null; then
  for f in "${SCRIPTS[@]}"; do checa "shellcheck (erros) $f" shellcheck -S error "$f"; done
fi

echo "== Erros já resolvidos"
# 2026-11-12: "yay --save" sem operação roda "yay -Syu" escondido e a instalação travava
# logo depois de "Instalando o yay". Toda chamada de --save precisa de uma operação (-Y).
checa "yay --save sempre com -Y" \
  bash -c '! grep -rnE "^[^#]*yay[[:space:]]+--save" setup.sh bin/ instalar.sh estilo.sh'

# Chamadas ao yay/pacman com saída escondida não podem esperar resposta do teclado
checa "yay/pacman escondidos usam --noconfirm ou -Y" bash -c '
  ! grep -nE "^[[:space:]]*(sudo[[:space:]]+)?(yay|pacman)[[:space:]][^|#]*>/dev/null" setup.sh bin/* |
    grep -vE -- "--noconfirm|-Y|-Q|-Sl|--version" | grep .'

# 2026-11-12: "systemd-detect-virt || echo none" imprimia "none" duas vezes fora de VM
checa "VIRT sem none duplicado" bash -c '! grep -nE "systemd-detect-virt[^|]*\|\|[[:space:]]*echo" setup.sh'

# 2026-11-13: rodar o setup de novo (para atualizar) recriava o atalho e a escolha de
# aparência abria outra vez. O atalho só é criado se a escolha inicial nunca foi feita.
checa "escolha de aparência só uma vez" bash -c '
  grep -q "escolha-inicial-feita" setup.sh &&
  grep -B3 "escolher-tema.desktop\" <<" setup.sh | grep -q "ESCOLHA_FEITA"'

# 2026-11-13: o setup trocava os apps fixados no dock e fixava sozinho o Monitor de
# Temperatura e o Calendário. O dock é escolha de cada pessoa: o setup nunca escreve nele.
checa "setup nunca mexe nos apps fixados no dock" bash -c '
  ! grep -rnE "favorite-apps|favorite_apps" gnome/ setup.sh instalar.sh estilo.sh bin/ sistema/'

# 2026-11-13: o reinício no fim falhava com outra conta logada ("User X is logged in on tty2").
# Se o reboot normal falhar, força (reboot -i), reiniciando mesmo com outras contas logadas.
checa "reinício força com outra conta logada" bash -c '
  grep -qE "systemctl reboot 2>/dev/null \|\| systemctl reboot -i" setup.sh &&
  ! grep -nE "^[^#]*&&[[:space:]]*systemctl reboot[[:space:]]*$|^[[:space:]]*systemctl reboot[[:space:]]*$" setup.sh'

# 2026-11-13: papéis de parede também em ~/wallpapers (setup e estilo.sh), sem sobrescrever
# os arquivos da pessoa; todo .jpg do repositório aparece em Configurações → Aparência
checa "papéis de parede copiados para ~/wallpapers sem sobrescrever" bash -c '
  grep -q "cp -n \"\$REPO_DIR\"/wallpapers/\*.jpg \"\$HOME/wallpapers/\"" setup.sh &&
  grep -q "cp -n wallpapers/\*.jpg \"\$HOME/wallpapers/\"" bin/instalar-seletor-de-tema'
for w in wallpapers/*.jpg; do
  checa "$(basename "$w") listado na Aparência do GNOME" \
    grep -q "/$(basename "$w")<" sistema/usr/share/gnome-background-properties/seletor-de-tema.xml
done
for f in $(grep -oE "seletor-de-tema/[^<]+\.jpg" sistema/usr/share/gnome-background-properties/seletor-de-tema.xml); do
  checa "existe wallpapers/${f#seletor-de-tema/}" test -f "wallpapers/${f#seletor-de-tema/}"
done
checa "papéis de parede em 4K" bash -c '
  for w in wallpapers/*.jpg; do
    python3 -c "import struct,sys
d=open(sys.argv[1],\"rb\").read(); i=2
while i<len(d):
    m=d[i+1]; L=struct.unpack(\">H\",d[i+2:i+4])[0]
    if m in (0xC0,0xC1,0xC2):
        h,w=struct.unpack(\">HH\",d[i+5:i+9]); sys.exit(0 if w>=3840 and h>=2152 else 1)
    i+=2+L
sys.exit(1)" "$w" || { echo "  pequeno: $w"; exit 1; }
  done'

# 2026-11-13: Upscale 4K (Imagens → ☰ → Abrir com… → Upscale 4K)
checa "Upscale 4K instalado pelo setup" bash -c '
  grep -q "upscale-4k)" setup.sh && grep -q "local.gnomesetup.Upscale; do" setup.sh &&
  grep -qE "^[[:space:]]+imagemagick\)" setup.sh'
checa "Upscale 4K usa a IA (Real-ESRGAN) quando instalada" bash -c '
  grep -q "realesrgan-ncnn-vulkan-bin" setup.sh && grep -q "realesrgan-ncnn-vulkan -i" bin/upscale-4k &&
  ! grep -q -- "-unsharp" bin/upscale-4k'
checa "Upscale 4K com ícone próprio no estilo dos outros" bash -c '
  grep -q "^Icon=upscale-4k$" applications/local.gnomesetup.Upscale.desktop &&
  grep -q "rx=\"26\"" icons/upscale-4k.svg && rsvg-convert icons/upscale-4k.svg >/dev/null'
checa "Upscale 4K aparece em Abrir com… para imagens" bash -c '
  f=applications/local.gnomesetup.Upscale.desktop
  grep -q "^MimeType=.*image/jpeg;.*image/png;" $f && grep -q "^Exec=/usr/local/bin/upscale-4k %F" $f &&
  ! grep -q "^NoDisplay=true" $f'
if command -v magick >/dev/null; then
  T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
  magick -size 640x360 gradient:navy-orange "$T/foto pequena.png"
  magick -size 3840x2160 xc:gray "$T/grande.jpg"
  cp "$T/foto pequena.png" "$T/original.png"
  UPSCALE_SILENCIOSO=1 bin/upscale-4k "$T/foto pequena.png" "$T/grande.jpg" >/dev/null 2>&1
  checa "Upscale 4K gera nome-4k.jpg com 3840×2160" \
    bash -c '[ "$(magick identify -format %wx%h "$1")" = 3840x2160 ]' _ "$T/foto pequena-4k.jpg"
  checa "Upscale 4K não mexe na original" cmp -s "$T/foto pequena.png" "$T/original.png"
  checa "Upscale 4K pula imagem que já é 4K" test ! -e "$T/grande-4k.jpg"
  # 2026-11-13: nitidez em etapas realçava o ruído (papéis de parede granulados). Ampliar não
  # pode deixar a imagem mais ruidosa que a original
  magick -size 640x360 gradient:gray30-gray70 -attenuate 0.4 +noise Gaussian "$T/ruido.png"
  UPSCALE_SILENCIOSO=1 bin/upscale-4k "$T/ruido.png" >/dev/null 2>&1
  magick "$T/ruido.png" -filter Lanczos -resize 3840x2160 "$T/ruido-simples.png"
  checa "Upscale 4K não aumenta o ruído" bash -c '
    r() { magick "$1" -crop 800x800+1500+700 -statistic StandardDeviation 3x3 -format "%[fx:mean]" info:; }
    python3 -c "import sys; sys.exit(float(sys.argv[2]) > float(sys.argv[1]) * 1.1)" "$(r "$1")" "$(r "$2")"' \
    _ "$T/ruido-simples.png" "$T/ruido-4k.jpg"
  magick -size 400x800 xc:white "$T/retrato.png"
  UPSCALE_SILENCIOSO=1 bin/upscale-4k "$T/retrato.png" >/dev/null 2>&1
  checa "Upscale 4K não corta foto em pé" \
    bash -c '[ "$(magick identify -format %wx%h "$1")" = 2160x4320 ]' _ "$T/retrato-4k.jpg"
fi

# 2026-11-13: o aparencia-todos-usuarios roda da cópia em /usr/local/bin e procurava as
# extensões em /usr/local/extensoes: widgets e seleção limpa nunca iam para o sistema e não
# ligavam nas outras contas. Quem chama passa a pasta do repositório; sem ela, para com erro.
checa "aparencia-todos-usuarios usa GNOME_SETUP_DIR" grep -q 'REPO_DIR="${GNOME_SETUP_DIR:-' bin/aparencia-todos-usuarios
checa "aparencia-todos-usuarios para sem as extensões" grep -qE '\[ -d "\$REPO_DIR/extensoes" \] \|\|.*exit 1' bin/aparencia-todos-usuarios
for f in setup.sh bin/instalar-seletor-de-tema; do
  checa "$f passa GNOME_SETUP_DIR ao aparencia-todos-usuarios" bash -c '
    ! grep -E "^[^#]*/usr/local/bin/aparencia-todos-usuarios" "$1" | grep -v GNOME_SETUP_DIR= | grep -q .' _ "$f"
done
T=$(mktemp -d); mkdir "$T/bin"; cp bin/aparencia-todos-usuarios "$T/bin/"
checa "cópia instalada sem o repositório para antes de instalar" \
  bash -c '! env -u GNOME_SETUP_DIR PATH=/nada /usr/bin/bash "$1/bin/aparencia-todos-usuarios" 2>/dev/null' _ "$T"
rm -rf "$T"

# 2026-11-13: aberto pelo menu de apps, o Upscale 4K não recebia imagem e fechava sem mostrar nada
checa "Upscale 4K sem imagem pede as imagens numa janela" bash -c '
  grep -q "zenity --file-selection --multiple" bin/upscale-4k &&
  [ "$(grep -n "zenity --file-selection" bin/upscale-4k | cut -d: -f1 | head -1)" -lt \
    "$(grep -n "Uso: upscale-4k" bin/upscale-4k | tail -1 | cut -d: -f1)" ]'
# 2026-11-13: ícone novo não aparecia porque o cache de ícones antigo não era atualizado
checa "setup atualiza o cache de ícones depois de instalar os ícones" bash -c '
  i=$(grep -n "icons/hicolor/scalable/apps \"\$REPO_DIR\"/icons" setup.sh | cut -d: -f1)
  c=$(grep -n "gtk-update-icon-cache.*/usr/local/share/icons/hicolor" setup.sh | cut -d: -f1)
  [ -n "$i" ] && [ -n "$c" ] && [ "$c" -gt "$i" ]'
checa "instalar-seletor-de-tema atualiza o cache de ícones" grep -q "gtk-update-icon-cache.*/usr/local/share/icons/hicolor" bin/instalar-seletor-de-tema
for svg in $(grep -ho "^Icon=[A-Za-z0-9.-]*" applications/*.desktop | cut -d= -f2); do
  case $svg in utilities-*|*-symbolic) continue;; esac   # ícones padrão do GNOME
  checa "ícone $svg existe em icons/" test -f "icons/$svg.svg"
done
# 2026-11-13: widgets ligados na Aparência não apareciam: o GNOME só carrega extensões novas
# depois de sair e entrar. A Aparência e o instalador avisam
checa "Aparência avisa para sair e entrar quando o widget ainda não carregou" bash -c '
  grep -q "def extension_loaded" bin/seletor-de-tema &&
  ! grep -qE "set_extension\((WIDGET|MESA)_EXT" bin/seletor-de-tema'
checa "aparencia-todos-usuarios avisa para sair e entrar" grep -q "Saia e entre de novo" bin/aparencia-todos-usuarios
# Os widgets precisam rodar na versão do GNOME deste computador
if command -v gnome-shell >/dev/null; then
  V=$(gnome-shell --version | grep -oE "[0-9]+" | head -1)
  for m in extensoes/*/metadata.json; do
    checa "$(dirname "$m" | xargs basename) roda no GNOME $V" grep -q "\"$V\"" "$m"
  done
fi

echo "== Serve para qualquer pessoa"
# Navegador é escolha de cada um: o setup não instala nenhum
checa "nenhum navegador instalado" bash -c '
  ! grep -nwE "firefox|firefox-developer-edition|epiphany|chromium|google-chrome|brave-bin|vivaldi|librewolf|zen-browser-bin" \
    <(grep -hvE "^[[:space:]]*#" setup.sh bin/instalar-seletor-de-tema bin/apply-macos-look.sh |
      grep -E "pacman -S|yay -S|^[[:space:]]+[a-z0-9-]+( |$)|GNOME_APPS|SISTEMA|PKGS|DRV")'
# Nada com o caminho da minha pasta pessoal, usuário ou contas
checa "sem /home/<usuário> fixo" bash -c '! grep -rnE "/home/[a-z]" "${@}" --exclude-dir=pessoal --exclude-dir=__pycache__' _ \
  setup.sh instalar.sh estilo.sh bin gnome applications sistema extensoes
checa "sem dados pessoais (e-mail, tokens, chaves)" bash -c '
  ! grep -rniE "[a-z0-9._-]+@(gmail|cnpjotas|hotmail|outlook)\.|ghp_[A-Za-z0-9]|BEGIN [A-Z ]*PRIVATE KEY|authorized_keys|git config --global" \
    setup.sh instalar.sh estilo.sh bin gnome applications sistema extensoes'
checa "pessoal/ não é instalado" bash -c '! grep -nE "pessoal/" setup.sh instalar.sh estilo.sh bin/*'
checa "configurações sem papel de parede de /home" bash -c '! grep -nE "file:///home" gnome/configuracoes.ini'

echo "== Estilo Vidro"
V=extensoes/estilo-vidro@gnome-setup
if command -v node >/dev/null; then
  for f in "$V"/*.js; do
    checa "sintaxe de $f" bash -c 'node --check --input-type=module < "$1" 2>/dev/null ||
      { cp "$1" "$2/x.mjs" && node --check "$2/x.mjs"; }' _ "$f" "$(mktemp -d)"
  done
fi
checa "schema do Vidro compila" glib-compile-schemas --strict --dry-run "$V/schemas"
checa "Aparência tem Vidro claro e escuro" bash -c '
  grep -q "\"vidro-dark\":" bin/seletor-de-tema && grep -q "\"vidro-light\":" bin/seletor-de-tema'
checa "aparencia-aplicar-todos aceita vidro" grep -q 'apple|vidro|gnome)' bin/aparencia-aplicar-todos
for app in seletor-de-tema monitor-temp firewall controle-zram projetos-git; do
  checa "$app fica de vidro no estilo Vidro" grep -q "carregar_vidro()" "bin/$app"
done
# 2026-12-24: ao sair da sessão o relógio grande se reposicionava com a barra já destruída e
# escrevia o mesmo erro sem parar (encheu 6 GB de log no teste)
checa "relógio grande não usa a barra ao se posicionar" bash -c '
  sed -n "/_posicionar() {/,/^    }/p" "$1/mesa.js" | grep -q "this._fim" &&
  ! sed -n "/_posicionar() {/,/^    }/p" "$1/mesa.js" | grep -q "Main.panel"' _ "$V"
# 2026-12-24: no DMN só apps nativos e os nossos ganham ícone do tema (com vidro); apps externos
# ficam com o ícone original, para um app instalado depois já sair no padrão sem descaracterizar
checa "DMN não troca ícones de apps externos" bash -c '
  B=$(sed -n "/^VIDRO=/,/^fi$/p" bin/apply-macos-look.sh)
  ! grep -q "scalable/apps/\*.svg \"\$OUT/apps" <<<"$B" && grep -q "EXTERNOS=.\^(firefox" <<<"$B"'
# 2026-12-24: no Vidro a barra de cima é transparente, mesclada com o papel de parede
checa "barra de cima transparente no Vidro" grep -q "#panel.vidro-barra { background-color: transparent" "$V/tema.js"
checa "cor automática tira cinzas e pretos" grep -q "if (s < 0.3 || v < 0.25)" "$V/cor.js"

# 2026-12-24: ao entrar no DMN, escolher um dos dois papéis de parede (lado a lado, com a
# interface desenhada em cima) ou manter o atual; cada um tem a versão clara (tema claro)
checa "DMN oferece os papéis de parede ao entrar" bash -c '
  grep -q "self.escolher_papel_vidro()" bin/seletor-de-tema && grep -q "Manter o papel de parede atual" bin/seletor-de-tema'
checa "papéis do DMN (claro e escuro) existem no repositório" bash -c '
  for f in $(sed -n "/^VIDRO_PAPEIS/,/]$/p" bin/seletor-de-tema | grep -oE "[a-z0-9-]+\.jpg"); do
    test -f "wallpapers/$f" || { echo "  falta $f"; exit 1; }; done'
checa "DMN grava a versão clara e a escura do papel" bash -c '
  grep -q "\"picture-uri\", Gio.File.new_for_path(claro)" bin/seletor-de-tema &&
  grep -q "\"picture-uri-dark\", Gio.File.new_for_path(escuro)" bin/seletor-de-tema'
checa "relógio grande do DMN vem ligado" bash -c '
  grep -A1 "name=\"relogio\"" "$1/schemas/org.gnome.shell.extensions.estilo-vidro.gschema.xml" | grep -q "<default>true</default>"' _ "$V"
# 2026-12-24: no DMN os widgets da mesa saem do visual de Mac e viram vidro com a cor do papel
# de parede; o relógio e os anéis tiram as cores do CSS (-widget-*) para o DMN poder trocar
checa "widgets da mesa ficam no estilo DMN" bash -c '
  W=extensoes/widgets-mesa@gnome-setup
  grep -q "style_class: .widgets-mesa.," $W/extension.js &&
  grep -q "lookup_color(nome, true)" $W/extension.js &&
  grep -q -- "-widget-destaque: #ff9500" $W/stylesheet.css &&
  grep -q ".widgets-mesa StBoxLayout.widget-mesa {" "$1/tema.js" &&
  grep -q "StWidget.widget-fotos {" "$1/tema.js"' _ "$V"

# 2026-12-24: no DMN a tela de apps é nossa (Launchpad + Iniciar do Windows 10 + busca do GNOME):
# Super+A e o botão do dock abrem ela, e desligar o DMN devolve a grade do GNOME
checa "tela de apps do DMN substitui a grade e devolve ao desligar" bash -c '
  grep -q "estado !== ControlsState.APP_GRID" "$1/lancador.js" &&
  grep -q "Main.overview.show = this._showOriginal" "$1/lancador.js" &&
  grep -q "new TelaDeApps()" "$1/extension.js" && grep -q "this._apps?.destroy()" "$1/extension.js"' _ "$V"
checa "menus do Mac na barra do DMN" grep -q "new MenusDaBarra()" "$V/extension.js"

echo "== Arquivos que o setup copia existem"
for f in $(grep -hoE '\$(REPO_DIR|E)/[A-Za-z0-9_./{},-]+' setup.sh bin/aparencia-todos-usuarios | sort -u); do
  f=${f/\$REPO_DIR\//}; f=${f/\$E\//sistema/etc/}
  [[ $f == */ || ( $f == *'}'* && $f != *'{'* ) ]] && continue   # expansões como ${APPS[@]/#/...}
  for g in $(eval echo "$f"); do
    [[ $g == *'*'* ]] && { compgen -G "$g" >/dev/null && passou "existe $g" || falhou "existe $g"; continue; }
    checa "existe $g" test -e "$g"
  done
done

echo
if [ "$falhas" -gt 0 ]; then echo "$falhas teste(s) falharam."; exit 1; fi
echo "Todos os testes passaram."
