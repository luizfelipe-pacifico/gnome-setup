#!/usr/bin/env bash
# Instala o que os estilos Apple (macOS) e Vidro precisam: vidro (Blur my Shell), ponteiro macOS,
# ícones de apps estilo Mac, fonte Inter e o efeito de minimizar "lâmpada mágica".
# Pensado para ocupar pouco: sem sobras de compilação e só alguns ícones (poucos KB).
# Botões coloridos, dock, barra, atalhos e papel de parede são só configuração: o app aplica.
# Conversa com o app Seletor de Tema pelo arquivo ~/.config/seletor-de-tema/status
set -e
STATUS_DIR="$HOME/.config/seletor-de-tema"
mkdir -p "$STATUS_DIR"
echo instalando > "$STATUS_DIR/status"
trap '[ "$(cat "$STATUS_DIR/status")" = instalando ] && echo erro > "$STATUS_DIR/status"' EXIT

PKGS=(gnome-shell-extension-blur-my-shell apple_cursor inter-font)
yay -S --needed --noconfirm "${PKGS[@]}"

# Ícones de apps nativos num tema "MacApps" pequeno (alguns KB), que herda o Adwaita:
#  - estilo Mac (WhiteSur): Console, Monitor, Calculadora, Editor de Texto, Lixeira e outros
#  - outros nativos com ícones coloridos do WhiteSur feitos para apps parecidos (sem moldura branca
#    e sem copiar a Apple): Programas = sacola azul, Contatos, Clima,
#    Discos, Câmera, Extensões
#  - desenhos próprios no estilo da sacola do Programas (o quadrado é o próprio objeto, nada colado
#    em cima): Web (bússola sobre globo), Arquivos (pasta), Vim (placa verde com o V) e
#    Vicinae (lua no céu escuro)
#  - Firefox: a raposa no globo de sempre, no azul do Developer Edition e sem moldura
#  - Calendário: ícone próprio com a data de hoje (icone-calendario, atualizado todo dia)
#  - pastas finas no estilo Mac dentro do Arquivos (Documentos, Downloads, Música, Imagens, Código...)
#  - lixeira clara no tema claro e escura no tema escuro (tema "MacApps-dark", que herda o MacApps)
#  - Relógios, Mapas, Configurações, Fontes, Logs, Papers e Apostrophe: ícone do GNOME
# Bateria, rede, volume, símbolos e apps de fora continuam como são. Só o código-fonte dos
# ícones (7,7 MB) é baixado, numa pasta temporária apagada no fim.
# Para mudar a escolha, edite as listas abaixo e aumente MAC_VERSAO.
MAC=/usr/local/share/icons/MacApps
MAC_VERSAO=15
if [ "$(cat "$MAC/.versao" 2>/dev/null)" != "$MAC_VERSAO" ]; then
  TMP=$(mktemp -d)
  curl -fsSL https://github.com/vinceliuice/WhiteSur-icon-theme/archive/refs/heads/master.tar.gz |
    tar xz -C "$TMP" --strip-components=1
  python3 -I - "$TMP" "$TMP/MacApps" <<'PY'
import os, re, shutil, sys

SRC, OUT = sys.argv[1:3]
MAC = ["org.gnome.Console", "org.gnome.SystemMonitor", "utilities-system-monitor", "org.gnome.tweaks",
       "org.gnome.Loupe", "org.gnome.Showtime", "org.gnome.Characters", "org.gnome.Connections",
       "org.gnome.Decibels", "org.gnome.SimpleScan", "org.gnome.Yelp", "org.gnome.Tour",
       "org.freedesktop.MalcontentControl", "gnome-color-manager", "htop", "timeshift",
       "preferences-system-network", "org.gnome.Calculator", "org.gnome.TextEditor", "org.gnome.Music"]
# App -> (pasta do WhiteSur, ícone): desenhos feitos para outros apps, no estilo Mac
TROCA = {"org.gnome.Software": ("alternative", "softwarecenter"),
         "org.gnome.Contacts": ("apps", "addressbook"),
         "org.gnome.Weather": ("apps", "indicator-weather"),
         "org.gnome.DiskUtility": ("apps", "gnome-disks"),
         "org.gnome.baobab": ("apps", "baobab"),
         "org.gnome.Snapshot": ("apps", "hu.irl.cameractrls"),
         "org.gnome.Extensions": ("apps", "extensions"),
         "com.mattjakeman.ExtensionManager": ("apps", "extensions")}
# Web: bússola sobre um globo, o quadrado é o próprio mostrador
WEB = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="fundo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5ec3ff"/><stop offset="1" stop-color="#1663e0"/>
    </linearGradient>
    <radialGradient id="luz" cx="0.3" cy="0.2" r="0.85">
      <stop offset="0" stop-color="#fff" stop-opacity="0.35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="vermelho" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ff6b5e"/><stop offset="1" stop-color="#e0262b"/>
    </linearGradient>
    <linearGradient id="branco" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe6ef"/>
    </linearGradient>
    <filter id="sombra" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#000" flood-opacity="0.3"/>
    </filter>
    <filter id="leve" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="#06205a" flood-opacity="0.4"/>
    </filter>
    <clipPath id="forma"><rect x="8" y="8" width="112" height="112" rx="25"/></clipPath>
    <clipPath id="globo"><circle cx="64" cy="64" r="40"/></clipPath>
  </defs>
  <!-- mostrador azul -->
  <rect x="8" y="8" width="112" height="112" rx="25" fill="url(#fundo)" filter="url(#sombra)"/>
  <rect x="8" y="8" width="112" height="112" rx="25" fill="url(#luz)"/>
  <!-- marquinhas da bússola -->
  <g stroke="#fff" stroke-opacity="0.9" stroke-linecap="round">
    <line x1="64.0" y1="14.0" x2="64.0" y2="20.0" stroke-width="2.4"/><line x1="70.5" y1="14.4" x2="70.1" y2="17.4" stroke-width="1.4"/><line x1="76.9" y1="15.7" x2="76.2" y2="18.6" stroke-width="1.4"/><line x1="83.1" y1="17.8" x2="82.0" y2="20.6" stroke-width="1.4"/><line x1="89.0" y1="20.7" x2="87.5" y2="23.3" stroke-width="1.4"/><line x1="94.4" y1="24.3" x2="92.6" y2="26.7" stroke-width="1.4"/><line x1="99.4" y1="28.6" x2="95.1" y2="32.9" stroke-width="2.4"/><line x1="103.7" y1="33.6" x2="101.3" y2="35.4" stroke-width="1.4"/><line x1="107.3" y1="39.0" x2="104.7" y2="40.5" stroke-width="1.4"/><line x1="110.2" y1="44.9" x2="107.4" y2="46.0" stroke-width="1.4"/><line x1="112.3" y1="51.1" x2="109.4" y2="51.8" stroke-width="1.4"/><line x1="113.6" y1="57.5" x2="110.6" y2="57.9" stroke-width="1.4"/><line x1="114.0" y1="64.0" x2="108.0" y2="64.0" stroke-width="2.4"/><line x1="113.6" y1="70.5" x2="110.6" y2="70.1" stroke-width="1.4"/><line x1="112.3" y1="76.9" x2="109.4" y2="76.2" stroke-width="1.4"/><line x1="110.2" y1="83.1" x2="107.4" y2="82.0" stroke-width="1.4"/><line x1="107.3" y1="89.0" x2="104.7" y2="87.5" stroke-width="1.4"/><line x1="103.7" y1="94.4" x2="101.3" y2="92.6" stroke-width="1.4"/><line x1="99.4" y1="99.4" x2="95.1" y2="95.1" stroke-width="2.4"/><line x1="94.4" y1="103.7" x2="92.6" y2="101.3" stroke-width="1.4"/><line x1="89.0" y1="107.3" x2="87.5" y2="104.7" stroke-width="1.4"/><line x1="83.1" y1="110.2" x2="82.0" y2="107.4" stroke-width="1.4"/><line x1="76.9" y1="112.3" x2="76.2" y2="109.4" stroke-width="1.4"/><line x1="70.5" y1="113.6" x2="70.1" y2="110.6" stroke-width="1.4"/><line x1="64.0" y1="114.0" x2="64.0" y2="108.0" stroke-width="2.4"/><line x1="57.5" y1="113.6" x2="57.9" y2="110.6" stroke-width="1.4"/><line x1="51.1" y1="112.3" x2="51.8" y2="109.4" stroke-width="1.4"/><line x1="44.9" y1="110.2" x2="46.0" y2="107.4" stroke-width="1.4"/><line x1="39.0" y1="107.3" x2="40.5" y2="104.7" stroke-width="1.4"/><line x1="33.6" y1="103.7" x2="35.4" y2="101.3" stroke-width="1.4"/><line x1="28.6" y1="99.4" x2="32.9" y2="95.1" stroke-width="2.4"/><line x1="24.3" y1="94.4" x2="26.7" y2="92.6" stroke-width="1.4"/><line x1="20.7" y1="89.0" x2="23.3" y2="87.5" stroke-width="1.4"/><line x1="17.8" y1="83.1" x2="20.6" y2="82.0" stroke-width="1.4"/><line x1="15.7" y1="76.9" x2="18.6" y2="76.2" stroke-width="1.4"/><line x1="14.4" y1="70.5" x2="17.4" y2="70.1" stroke-width="1.4"/><line x1="14.0" y1="64.0" x2="20.0" y2="64.0" stroke-width="2.4"/><line x1="14.4" y1="57.5" x2="17.4" y2="57.9" stroke-width="1.4"/><line x1="15.7" y1="51.1" x2="18.6" y2="51.8" stroke-width="1.4"/><line x1="17.8" y1="44.9" x2="20.6" y2="46.0" stroke-width="1.4"/><line x1="20.7" y1="39.0" x2="23.3" y2="40.5" stroke-width="1.4"/><line x1="24.3" y1="33.6" x2="26.7" y2="35.4" stroke-width="1.4"/><line x1="28.6" y1="28.6" x2="32.9" y2="32.9" stroke-width="2.4"/><line x1="33.6" y1="24.3" x2="35.4" y2="26.7" stroke-width="1.4"/><line x1="39.0" y1="20.7" x2="40.5" y2="23.3" stroke-width="1.4"/><line x1="44.9" y1="17.8" x2="46.0" y2="20.6" stroke-width="1.4"/><line x1="51.1" y1="15.7" x2="51.8" y2="18.6" stroke-width="1.4"/><line x1="57.5" y1="14.4" x2="57.9" y2="17.4" stroke-width="1.4"/>
  </g>
  <!-- globo suave no meio -->
  <g clip-path="url(#globo)" fill="none" stroke="#fff" stroke-opacity="0.45" stroke-width="2.2">
    <circle cx="64" cy="64" r="39"/>
    <ellipse cx="64" cy="64" rx="17" ry="40"/>
    <line x1="64" y1="24" x2="64" y2="104"/>
    <line x1="24" y1="64" x2="104" y2="64"/>
    <path d="M28 46 Q64 55 100 46"/><path d="M28 82 Q64 73 100 82"/>
  </g>
  <!-- agulha vermelha e branca, com as pontas arredondadas -->
  <g filter="url(#leve)" stroke-linejoin="round" stroke-width="3">
    <path d="M90 38 L69 69 L59 59 Z" fill="url(#vermelho)" stroke="url(#vermelho)"/>
    <path d="M38 90 L59 59 L69 69 Z" fill="url(#branco)" stroke="url(#branco)"/>
  </g>
  <circle cx="64" cy="64" r="3.5" fill="#fff"/>
</svg>
"""
# Arquivos: o quadrado é a própria pasta, com a aba e uma folha aparecendo
ARQUIVOS = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="tras" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3d8ef2"/><stop offset="1" stop-color="#1f62cf"/>
    </linearGradient>
    <linearGradient id="frente" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8fcbff"/><stop offset="1" stop-color="#4a9cf6"/>
    </linearGradient>
    <filter id="sombra" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#000" flood-opacity="0.3"/>
    </filter>
    <filter id="leve" x="-20%" y="-30%" width="140%" height="160%">
      <feDropShadow dx="0" dy="-1.5" stdDeviation="2" flood-color="#0b2f73" flood-opacity="0.35"/>
    </filter>
    <clipPath id="forma"><rect x="8" y="8" width="112" height="112" rx="25"/></clipPath>
  </defs>
  <!-- o quadrado é a pasta: fundo (parte de trás) -->
  <rect x="8" y="8" width="112" height="112" rx="25" fill="url(#tras)" filter="url(#sombra)"/>
  <!-- folha clara aparecendo dentro -->
  <rect x="24" y="30" width="80" height="40" rx="6" fill="#fff" opacity="0.92"/>
  <!-- frente da pasta, com a aba arredondada -->
  <g clip-path="url(#forma)">
    <path d="M0 52 Q0 44 8 44 H44 Q50 44 53 40 L56 37 Q59 34 64 34 H128 V128 H0 Z" fill="url(#frente)" filter="url(#leve)"/>
  </g>
  <rect x="50" y="84" width="28" height="6" rx="3" fill="#fff" opacity="0.75"/>
</svg>
"""
# Vim: o quadrado é a placa verde com o V
VIM = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="fundo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#43c46c"/><stop offset="1" stop-color="#178a45"/>
    </linearGradient>
    <filter id="sombra" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#000" flood-opacity="0.3"/>
    </filter>
    <filter id="leve" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#000" flood-opacity="0.25"/>
    </filter>
    <clipPath id="forma"><rect x="8" y="8" width="112" height="112" rx="25"/></clipPath>
    <linearGradient id="letra" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe9e3"/>
    </linearGradient>
  </defs>
  <rect x="8" y="8" width="112" height="112" rx="25" fill="url(#fundo)" filter="url(#sombra)"/>
  <g clip-path="url(#forma)">
    <path d="M8 64 L64 8 L120 64 L64 120 Z" fill="#fff" opacity="0.1"/>
  </g>
  <path d="M38 34 H56 L64 70 L73 34 H90 L71 94 H57 Z" fill="url(#letra)" stroke="url(#letra)"
        stroke-width="6" stroke-linejoin="round" filter="url(#leve)"/>
</svg>
"""
# Vicinae: o quadrado é o céu escuro com a lua crescente
VICINAE = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="fundo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3a3a42"/><stop offset="1" stop-color="#121216"/>
    </linearGradient>
    <filter id="sombra" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#000" flood-opacity="0.3"/>
    </filter>
    <filter id="leve" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#000" flood-opacity="0.25"/>
    </filter>
    <clipPath id="forma"><rect x="8" y="8" width="112" height="112" rx="25"/></clipPath>
    <linearGradient id="lua" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d4d7e0"/>
    </linearGradient>
    <mask id="crescente">
      <circle cx="64" cy="64" r="38" fill="#fff"/>
      <circle cx="50" cy="60" r="31" fill="#000"/>
    </mask>
  </defs>
  <rect x="8" y="8" width="112" height="112" rx="25" fill="url(#fundo)" filter="url(#sombra)"/>
  <circle cx="64" cy="64" r="38" fill="url(#lua)" mask="url(#crescente)" filter="url(#leve)"/>
</svg>
"""
# Firefox: a raposa no globo, no azul do Developer Edition (logo do WhiteSur sem a moldura branca)
FIREFOX = ["firefox", "firefox-developer-edition", "org.mozilla.firefox"]
# Pastas dentro do Arquivos: desenho próprio, fino e claro como as do macOS (aba fina, frente lisa
# e símbolo em traço fino). Substituem as do WhiteSur, que ficavam pesadas.
PASTA = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="tras" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5aa9f2"/><stop offset="1" stop-color="#3f8fe0"/>
    </linearGradient>
    <linearGradient id="frente" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8ccbff"/><stop offset="1" stop-color="#5eaef7"/>
    </linearGradient>
    <filter id="sombra" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="1" stdDeviation="1.2" flood-color="#0b3a7a" flood-opacity="0.25"/>
    </filter>
  </defs>
  <path d="M12 32 Q12 26 18 26 H46 Q50 26 52.5 28.8 L55 31.6 Q57.5 34.4 61.5 34.4 H110 Q116 34.4 116 40.4 V98 Q116 104 110 104 H18 Q12 104 12 98 Z" fill="url(#tras)"/>
  <rect x="12" y="41" width="104" height="63" rx="6" fill="url(#frente)" filter="url(#sombra)"/>
  <rect x="12" y="41" width="104" height="1.2" fill="#fff" opacity="0.55"/>
  {glifo}
</svg>
"""
# símbolos em traço fino, centrados em (64, 73)
G = '<g fill="none" stroke="#2b78d0" stroke-opacity="0.6" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">{}</g>'
GLIFOS = {
    "folder": "",
    "user-home": G.format('<path d="M50 74 L64 62 L78 74"/><path d="M54 71 V86 H74 V71"/><path d="M61 86 V78 H67 V86"/>'),
    "user-desktop": G.format('<rect x="48" y="60" width="32" height="21" rx="2.5"/><path d="M58 88 H70 M64 81 V88"/>'),
    "folder-documents": G.format('<path d="M54 58 H68 L76 66 V88 H54 Z"/><path d="M68 58 V66 H76"/><path d="M59 74 H71 M59 80 H71"/>'),
    "folder-download": G.format('<path d="M64 58 V82"/><path d="M54 73 L64 83 L74 73"/><path d="M52 89 H76"/>'),
    "folder-music": G.format('<path d="M60 84 V62 L76 58 V80"/><circle cx="56" cy="84" r="4"/><circle cx="72" cy="80" r="4"/>'),
    "folder-pictures": G.format('<rect x="48" y="60" width="32" height="26" rx="3"/><circle cx="57" cy="68" r="2.6"/><path d="M50 84 L60 75 L67 81 L72 77 L79 83"/>'),
    "folder-videos": G.format('<rect x="48" y="62" width="32" height="22" rx="3"/><path d="M60 68 L70 73 L60 78 Z"/>'),
    "folder-templates": G.format('<rect x="52" y="58" width="24" height="30" rx="2.5"/><path d="M57 66 H71 M57 72 H71 M57 78 H65"/>'),
    "folder-publicshare": G.format('<circle cx="58" cy="67" r="5"/><circle cx="72" cy="69" r="4"/><path d="M48 86 Q48 76 58 76 Q68 76 68 86 M70 77 Q80 77 80 86"/>'),
    "user-bookmarks": G.format('<path d="M56 58 H72 V88 L64 81 L56 88 Z"/>'),
    "folder-code": G.format('<path d="M58 64 L49 73 L58 82 M70 64 L79 73 L70 82"/>'),
    "network-workgroup": G.format('<circle cx="64" cy="73" r="14"/><path d="M50 73 H78 M64 59 Q56 73 64 87 Q72 73 64 59"/>'),
}
# outros nomes que o GNOME pede para as mesmas pastas
APELIDOS = {"folder-download": ["folder-downloads"], "folder-documents": ["folder-document"],
            "folder-pictures": ["folder-images"], "folder-videos": ["folder-video"],
            "folder-publicshare": ["folder-public"], "user-bookmarks": ["folder-bookmark"],
            "folder-code": ["folder-development", "folder-projects"], "folder": ["folder-blue"]}
LIXEIRA = ["user-trash", "user-trash-full"]


def whitesur(kind, name):
    """Segue os links do WhiteSur (links/ -> links/ -> src/) até o arquivo real."""
    for _ in range(10):
        link = f"{SRC}/links/{kind}/scalable/{name}.svg"
        if not os.path.islink(link):
            break
        name = os.path.basename(os.readlink(link))[:-4]
    path = f"{SRC}/src/{kind}/scalable/{name}.svg"
    return path if os.path.isfile(path) else None


os.makedirs(f"{OUT}/apps/scalable")
os.makedirs(f"{OUT}/places/scalable")
for name in MAC:
    if path := whitesur("apps", name):
        shutil.copy(path, f"{OUT}/apps/scalable/{name}.svg")
for name, (pasta, icone) in TROCA.items():
    path = (f"{SRC}/alternative/apps/scalable/{icone}.svg" if pasta == "alternative"
            else whitesur(pasta, icone))
    if path and os.path.isfile(path):
        shutil.copy(path, f"{OUT}/apps/scalable/{name}.svg")
with open(f"{OUT}/apps/scalable/org.gnome.Epiphany.svg", "w") as f:
    f.write(WEB)
with open(f"{OUT}/apps/scalable/org.gnome.Nautilus.svg", "w") as f:
    f.write(ARQUIVOS)
for name, svg in (("gvim", VIM), ("vim", VIM), ("vicinae", VICINAE)):
    with open(f"{OUT}/apps/scalable/{name}.svg", "w") as f:
        f.write(svg)
if path := whitesur("apps", "firefox-developer-edition"):
    with open(path) as f:
        logo = f.read()
    fim = logo.index("</defs>") + 7
    corpo = re.sub(r"<image\b[^>]*/>", "", logo[fim:], count=1)          # sombra da moldura
    corpo = re.sub(r'<rect width="14.817"[^>]*/>', "", corpo, count=1)    # moldura branca
    c = 8.4665  # centro do desenho: a logo cresce um pouco para ocupar o lugar da moldura
    logo = (logo[:fim] + f'<g transform="translate({c} {c}) scale(1.18) translate({-c} {-c})">'
            + corpo[:corpo.rindex("</svg>")] + "</g></svg>")
    for name in FIREFOX:
        with open(f"{OUT}/apps/scalable/{name}.svg", "w") as f:
            f.write(logo)
for name in LIXEIRA:
    if path := whitesur("places", name):
        shutil.copy(path, f"{OUT}/places/scalable/{name}.svg")
# Tema escuro: só troca a lixeira pela versão escura; o resto vem do MacApps
ESCURO = OUT + "-dark"
os.makedirs(f"{ESCURO}/places/scalable")
for name in LIXEIRA:
    if path := whitesur("places", f"{name}-dark"):
        shutil.copy(path, f"{ESCURO}/places/scalable/{name}.svg")
with open(f"{ESCURO}/index.theme", "w") as f:
    f.write("[Icon Theme]\nName=MacApps-dark\nComment=MacApps com a lixeira escura\n"
            "Inherits=MacApps,Adwaita,hicolor\nDirectories=places/scalable\n\n"
            "[places/scalable]\nSize=64\nMinSize=8\nMaxSize=512\nType=Scalable\nContext=Places\n")
# Pastas coloridas do Mac (os ícones simbólicos da barra lateral continuam os do GNOME)
nomes = {f[:-4] for d in ("src", "links") for f in os.listdir(f"{SRC}/{d}/places/scalable")
         if f.endswith(".svg")}
for name in sorted(nomes):
    if "symbolic" in name or not (name.startswith("folder") or
                                  name in ("user-desktop", "user-home", "user-bookmarks",
                                           "network-workgroup")):
        continue
    if path := whitesur("places", name):
        shutil.copy(path, f"{OUT}/places/scalable/{name}.svg")
for nome, glifo in GLIFOS.items():
    for n in [nome] + APELIDOS.get(nome, []):
        with open(f"{OUT}/places/scalable/{n}.svg", "w") as f:
            f.write(PASTA.replace("{glifo}", glifo))
PY
  cat > "$TMP/MacApps/index.theme" <<'EOF'
[Icon Theme]
Name=MacApps
Comment=Ícones de apps nativos no formato do Mac; o resto vem do Adwaita
Inherits=Adwaita,hicolor
Directories=apps/scalable,places/scalable

[apps/scalable]
Size=128
MinSize=8
MaxSize=512
Type=Scalable
Context=Applications

[places/scalable]
Size=64
MinSize=8
MaxSize=512
Type=Scalable
Context=Places
EOF
  echo "$MAC_VERSAO" > "$TMP/MacApps/.versao"
  sudo rm -rf "$MAC" "$MAC-dark"
  sudo cp -r "$TMP/MacApps" "$MAC"
  sudo cp -r "$TMP/MacApps-dark" "$MAC-dark"
  sudo gtk-update-icon-cache -qf "$MAC" || true
  sudo gtk-update-icon-cache -qf "$MAC-dark" || true
  rm -rf "$TMP"
fi
# Estilo Vidro (DMN): tema "VidroApps" com os ícones dos apps nativos (Mac/nossos) com acabamento de vidro
# (~6 MB, só os apps; símbolos e barra continuam os do GNOME). As pastas ficam em "modelo-pastas":
# a extensão estilo-vidro pinta uma cópia delas na cor do papel de parede (tema VidroApps-cor no home).
# Para mudar a escolha, edite abaixo e aumente VIDRO_VERSAO.
VIDRO=/usr/local/share/icons/VidroApps
VIDRO_VERSAO=4
if [ "$(cat "$VIDRO/.versao" 2>/dev/null)" != "$VIDRO_VERSAO" ]; then
  TMP=$(mktemp -d)
  curl -fsSL https://github.com/vinceliuice/Fluent-icon-theme/archive/refs/heads/master.tar.gz |
    tar xz -C "$TMP" --strip-components=1
  OUT="$TMP/VidroApps"
  mkdir -p "$OUT/apps/scalable" "$OUT/places/scalable" "$OUT/modelo-pastas"
  # Do Fluent ficam só as pastas: os ícones de apps dele trocavam também os de apps de terceiros
  # (Spotify, Zed...) e descaracterizavam a marca. Apps externos ficam sempre com o ícone original,
  # e assim qualquer app instalado depois já entra no padrão sem precisar de mapa.
  # Pastas: nome do Fluent -> nomes que o GNOME pede
  while read -r src nomes; do
    [ -f "$TMP/src/scalable/places/$src.svg" ] || continue
    for n in $nomes; do
      cp "$TMP/src/scalable/places/$src.svg" "$OUT/places/scalable/$n.svg"
      cp "$TMP/src/scalable/places/$src.svg" "$OUT/modelo-pastas/$n.svg"
    done
  done <<'EOF'
default-folder folder folder-blue
default-folder-documents folder-documents folder-document
default-folder-download folder-download folder-downloads
default-folder-music folder-music
default-folder-pictures folder-pictures folder-images
default-folder-video folder-videos folder-video
default-folder-templates folder-templates
default-folder-publicshare folder-publicshare folder-public
default-folder-recent folder-recent
default-user-desktop user-desktop
default-user-home user-home
EOF
  # Apps nativos do GNOME e os nossos: os ícones Mac/nossos (sólidos, simples) com acabamento de vidro.
  # Nativo que não estiver na lista usa o ícone do próprio GNOME, que já é simples
  for f in "$MAC"/apps/scalable/*.svg; do
    rm -f "$OUT/apps/scalable/$(basename "$f")"
    install -m 644 "$f" "$OUT/apps/scalable/"
  done
  # Configurações e Relógios: desenhos nossos, simples (o quadrado é o próprio objeto)
  for n in org.gnome.Settings gnome-control-center preferences-system; do
    rm -f "$OUT/apps/scalable/$n.svg"
    cat > "$OUT/apps/scalable/$n.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="placa" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4a505c"/><stop offset="1" stop-color="#2a2e36"/>
    </linearGradient>
    <filter id="sombra" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#000" flood-opacity="0.3"/>
    </filter>
  </defs>
  <!-- o quadrado é o painel de ajustes: três controles deslizantes -->
  <rect x="8" y="8" width="112" height="112" rx="25" fill="url(#placa)" filter="url(#sombra)"/>
  <g stroke-linecap="round" stroke-width="7">
    <line x1="30" y1="40" x2="98" y2="40" stroke="#fff" stroke-opacity="0.22"/>
    <line x1="30" y1="64" x2="98" y2="64" stroke="#fff" stroke-opacity="0.22"/>
    <line x1="30" y1="88" x2="98" y2="88" stroke="#fff" stroke-opacity="0.22"/>
    <line x1="30" y1="40" x2="74" y2="40" stroke="#fff"/>
    <line x1="30" y1="64" x2="46" y2="64" stroke="#fff"/>
    <line x1="30" y1="88" x2="86" y2="88" stroke="#fff"/>
  </g>
  <g fill="#fff" stroke="#2a2e36" stroke-width="3">
    <circle cx="74" cy="40" r="9"/><circle cx="46" cy="64" r="9"/><circle cx="86" cy="88" r="9"/>
  </g>
</svg>
SVG
  done
  for n in org.gnome.clocks gnome-clocks; do
    rm -f "$OUT/apps/scalable/$n.svg"
    cat > "$OUT/apps/scalable/$n.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="face" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2b3450"/><stop offset="1" stop-color="#151a2b"/>
    </linearGradient>
    <filter id="sombra" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#000" flood-opacity="0.3"/>
    </filter>
  </defs>
  <!-- o quadrado é o próprio mostrador: marquinhas, dois ponteiros e o centro laranja -->
  <rect x="8" y="8" width="112" height="112" rx="25" fill="url(#face)" filter="url(#sombra)"/>
  <g stroke="#fff" stroke-opacity="0.85" stroke-linecap="round"><line x1="64.0" y1="24.0" x2="64.0" y2="16.0" stroke-width="4"/><line x1="86.0" y1="25.9" x2="88.0" y2="22.4" stroke-width="2.4"/><line x1="102.1" y1="42.0" x2="105.6" y2="40.0" stroke-width="2.4"/><line x1="104.0" y1="64.0" x2="112.0" y2="64.0" stroke-width="4"/><line x1="102.1" y1="86.0" x2="105.6" y2="88.0" stroke-width="2.4"/><line x1="86.0" y1="102.1" x2="88.0" y2="105.6" stroke-width="2.4"/><line x1="64.0" y1="104.0" x2="64.0" y2="112.0" stroke-width="4"/><line x1="42.0" y1="102.1" x2="40.0" y2="105.6" stroke-width="2.4"/><line x1="25.9" y1="86.0" x2="22.4" y2="88.0" stroke-width="2.4"/><line x1="24.0" y1="64.0" x2="16.0" y2="64.0" stroke-width="4"/><line x1="25.9" y1="42.0" x2="22.4" y2="40.0" stroke-width="2.4"/><line x1="42.0" y1="25.9" x2="40.0" y2="22.4" stroke-width="2.4"/></g>
  <g stroke="#fff" stroke-linecap="round">
    <line x1="64" y1="64" x2="64" y2="34" stroke-width="6"/>
    <line x1="64" y1="64" x2="86" y2="76" stroke-width="6"/>
  </g>
  <line x1="56" y1="56" x2="84" y2="84" stroke="#ff8a1f" stroke-width="2.4" stroke-linecap="round" transform="rotate(-100 64 64)"/>
  <circle cx="64" cy="64" r="5" fill="#ff8a1f"/>
</svg>
SVG
  done
  # Acabamento de vidro (brilho em cima, borda clara fina) em todos os ícones de apps
  ACABAMENTO=$(command -v acabamento-vidro || echo "$(dirname "$0")/acabamento-vidro")
  # Firefox é app externo: fica com o logo de verdade, sem o vidro
  EXTERNOS='^(firefox|org\.mozilla\.firefox)'
  find "$OUT/apps/scalable" -maxdepth 1 -type f -name '*.svg' -printf '%f\n' | grep -vE "$EXTERNOS" |
    sed "s|^|$OUT/apps/scalable/|" | tr '\n' '\0' | xargs -0 python3 -I "$ACABAMENTO"
  cat > "$OUT/index.theme" <<'EOF'
[Icon Theme]
Name=VidroApps
Comment=Ícones do DMN: apps nativos com acabamento de vidro; apps externos com o ícone original
Inherits=Adwaita,hicolor
Directories=apps/scalable,places/scalable

[apps/scalable]
Size=128
MinSize=8
MaxSize=512
Type=Scalable
Context=Applications

[places/scalable]
Size=64
MinSize=8
MaxSize=512
Type=Scalable
Context=Places
EOF
  echo "$VIDRO_VERSAO" > "$OUT/.versao"
  sudo rm -rf "$VIDRO"
  sudo mkdir -p "$(dirname "$VIDRO")"
  sudo cp -r "$OUT" "$VIDRO"
  sudo chmod -R a+rX "$VIDRO"
  sudo gtk-update-icon-cache -qf "$VIDRO" || true
  rm -rf "$TMP"
fi

pacman -Q whitesur-icon-theme &>/dev/null && sudo pacman -Rns --noconfirm whitesur-icon-theme
# Cópia do ponteiro no home (versão antiga deste script) duplica o que o pacote já instalou
[ -d /usr/share/icons/macOS ] && rm -rf "$HOME/.local/share/icons/macOS" "$HOME/.local/share/icons/macOS-White"
for p in "${PKGS[@]}" whitesur-icon-theme; do rm -rf "$HOME/.cache/yay/$p"; done   # sem sobras de build

# Efeito de minimizar estilo macOS, baixado do extensions.gnome.org para a versão do Shell
LAMP=compiz-alike-magic-lamp-effect@hermes83.github.com
SHELL_VER=$(gnome-shell --version | grep -oE '[0-9]+' | head -1)
URL=$(curl -fsSL "https://extensions.gnome.org/extension-info/?uuid=$LAMP&shell_version=$SHELL_VER" |
      python3 -c 'import json,sys; print(json.load(sys.stdin)["download_url"])' 2>/dev/null || true)
if [ -n "$URL" ]; then
  TMP=$(mktemp -d)
  curl -fsSL "https://extensions.gnome.org$URL" -o "$TMP/lamp.zip"
  # Para todos os usuários (a cópia antiga no home teria prioridade)
  E=/usr/local/share/gnome-shell/extensions/$LAMP
  sudo rm -rf "$E" && sudo install -d "$E" && sudo unzip -qo "$TMP/lamp.zip" -d "$E"
  [ -d "$E/schemas" ] && sudo glib-compile-schemas "$E/schemas"
  sudo chmod -R a+rX "$E"
  rm -rf "$TMP" "$HOME/.local/share/gnome-shell/extensions/$LAMP"
else
  echo "Aviso: efeito de minimizar não tem versão para o GNOME $SHELL_VER, pulando."
fi

# Vidro onde faz sentido
SD=/usr/share/gnome-shell/extensions/blur-my-shell@aunetx/schemas
B=org.gnome.shell.extensions.blur-my-shell
[ -d "$SD" ] || SD=/usr/share/glib-2.0/schemas   # versões novas do pacote usam o lugar padrão
b(){ gsettings --schemadir "$SD" set "$B.$1" "$2" "$3" 2>/dev/null || true; }
b panel blur true;        b panel static-blur true      # static = quase zero custo de GPU/RAM
b dash-to-dock blur true; b dash-to-dock static-blur true
b overview blur true;     b overview style-components 3  # tela de apps transparente sobre fundo desfocado
b appfolder blur true;    b appfolder style-dialogs 3    # pastas de apps como vidro
b lockscreen blur true
b applications blur false                                 # janelas sem blur: economiza GPU

echo instalado > "$STATUS_DIR/status"
# Se o estilo Apple já está escolhido, aplica o que acabou de chegar (e liga as extensões)
command -v seletor-de-tema >/dev/null && seletor-de-tema --reaplicar
echo "Pronto. Saia e entre na sessão para o vidro e o efeito de minimizar aparecerem."
