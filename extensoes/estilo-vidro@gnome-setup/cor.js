// Cor principal automática, como no Windows: sai do papel de parede e muda junto com ele.
// Pinta o Shell (pelo tema.js), os apps GTK (gtk.css), os nossos apps de vidro e as pastas.
import GdkPixbuf from 'gi://GdkPixbuf';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

Gio._promisify(Gio.File.prototype, 'read_async');
Gio._promisify(Gio.File.prototype, 'query_info_async');
Gio._promisify(GdkPixbuf.Pixbuf, 'new_from_stream_at_scale_async', 'new_from_stream_finish');

export const PADRAO = '#3584e4';
const INICIO = '/* estilo-vidro: início */';
const FIM = '/* estilo-vidro: fim */';
const CONFIG = GLib.get_user_config_dir();
export const APPS_CSS = `${CONFIG}/gnome-setup/vidro-apps.css`;
const GTK_CSS = [`${CONFIG}/gtk-4.0/gtk.css`, `${CONFIG}/gtk-3.0/gtk.css`];
// Pastas na cor principal: tema pequeno no home que herda o VidroApps (ícones de apps)
const MODELO_PASTAS = ['/usr/local/share/icons/VidroApps/modelo-pastas',
    `${GLib.get_user_data_dir()}/icons/VidroApps/modelo-pastas`];
export const TEMA_PASTAS = `${GLib.get_user_data_dir()}/icons/VidroApps-cor`;
// Temas do Vicinae (Super+Espaço) no visual do DMN; o Aparência escolhe dmn-escuro/dmn-claro
const VICINAE_TEMAS = `${GLib.get_user_data_dir()}/vicinae/themes`;
const AZUL_FLUENT = '#198ee6';
// Muda quando o jeito de tirar a cor muda: força recalcular a cor já guardada
const VERSAO_COR = 2;

// As 9 cores de destaque do GNOME: a mais próxima vai para o que não aceita cor exata
const DESTAQUES = {
    blue: '#3584e4', teal: '#2190a4', green: '#3a944a', yellow: '#c88800', orange: '#ed5b00',
    red: '#e62d42', pink: '#d56199', purple: '#9141ac', slate: '#6f8396',
};

export function hexParaRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbParaHex(r, g, b) {
    return `#${[r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v)))
        .toString(16).padStart(2, '0')).join('')}`;
}

function rgbParaHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d) {
        if (max === r)
            h = ((g - b) / d) % 6;
        else if (max === g)
            h = (b - r) / d + 2;
        else
            h = (r - g) / d + 4;
        h *= 60;
        if (h < 0)
            h += 360;
    }
    return [h, max ? d / max : 0, max];
}

function hsvParaRgb(h, s, v) {
    const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
        : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

// Texto em cima da cor: branco, ou quase preto nas cores claras (amarelo, verde-limão)
export function corDoTexto(hex) {
    const [r, g, b] = hexParaRgb(hex).map(v => {
        v /= 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? '#1b1b1d' : '#ffffff';
}

// Mistura a cor com branco (k > 0) ou preto (k < 0)
export function clarear(hex, k) {
    const alvo = k > 0 ? 255 : 0;
    return rgbParaHex(...hexParaRgb(hex).map(v => v + (alvo - v) * Math.abs(k)));
}

export function rgba(hex, a) {
    return `rgba(${hexParaRgb(hex).join(', ')}, ${a})`;
}

function destaqueMaisProximo(hex) {
    const [h, s] = rgbParaHsv(...hexParaRgb(hex));
    if (s < 0.2)
        return 'slate';
    let melhor = 'blue', menor = Infinity;
    for (const [nome, cor] of Object.entries(DESTAQUES)) {
        if (nome === 'slate')
            continue;
        const [h2] = rgbParaHsv(...hexParaRgb(cor));
        const d = Math.min(Math.abs(h - h2), 360 - Math.abs(h - h2));
        if (d < menor) {
            menor = d;
            melhor = nome;
        }
    }
    return melhor;
}

/**
 * A cor mais marcante da imagem: histograma de matizes (36 faixas de 10°) pesado pela saturação e
 * pelo brilho; cinzas, pretos e brancos não contam. A cor sai viva (como o Windows faz), não a média.
 */
export function corDaImagem(pixbuf) {
    const w = pixbuf.get_width(), h = pixbuf.get_height();
    const n = pixbuf.get_n_channels(), passo = pixbuf.get_rowstride();
    const px = pixbuf.read_pixel_bytes().get_data();
    const faixas = Array.from({length: 36}, () => ({peso: 0, r: 0, g: 0, b: 0}));
    let total = 0;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = y * passo + x * n;
            const r = px[i], g = px[i + 1], b = px[i + 2];
            const [hue, s, v] = rgbParaHsv(r, g, b);
            if (s < 0.3 || v < 0.25)
                continue;
            const peso = s * s * v;
            const f = faixas[Math.floor(hue / 10) % 36];
            f.peso += peso;
            f.r += r * peso;
            f.g += g * peso;
            f.b += b * peso;
            total += peso;
        }
    }
    if (total < w * h * 0.004)  // imagem quase sem cor: fica o azul padrão
        return PADRAO;
    // A faixa vencedora conta com as vizinhas, para um degradê não se dividir em dois
    let melhor = 0, maior = -1;
    for (let i = 0; i < 36; i++) {
        const p = faixas[(i + 35) % 36].peso * 0.5 + faixas[i].peso + faixas[(i + 1) % 36].peso * 0.5;
        if (p > maior) {
            maior = p;
            melhor = i;
        }
    }
    let peso = 0, r = 0, g = 0, b = 0;
    for (const k of [-1, 0, 1]) {
        const f = faixas[(melhor + k + 36) % 36];
        peso += f.peso;
        r += f.r;
        g += f.g;
        b += f.b;
    }
    const [hue, s, v] = rgbParaHsv(r / peso, g / peso, b / peso);
    return rgbParaHex(...hsvParaRgb(hue, Math.max(0.72, Math.min(s, 0.9)), Math.max(0.94, Math.min(v, 1))));
}

function lerTexto(caminho) {
    try {
        const [, bytes] = GLib.file_get_contents(caminho);
        return new TextDecoder().decode(bytes);
    } catch {
        return null;
    }
}

function gravar(caminho, texto) {
    GLib.mkdir_with_parents(GLib.path_get_dirname(caminho), 0o755);
    GLib.file_set_contents(caminho, texto);
}

/** Põe (css) ou tira (null) o nosso bloco do arquivo, sem mexer no resto (igual ao Aparência). */
export function blocoCss(caminho, css) {
    const atual = lerTexto(caminho);
    if (atual === null && !css)
        return;
    const esc = s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    let texto = (atual ?? '').replace(new RegExp(`\\n*${esc(INICIO)}[\\s\\S]*?${esc(FIM)}\\n*`), '\n')
        .replace(/^\n+|\n+$/g, '');
    if (css)
        texto = `${texto}\n\n${INICIO}\n${css}\n${FIM}`.replace(/^\n+/, '');
    gravar(caminho, texto ? `${texto}\n` : '');
}

function cssGtk(cor) {
    const texto = corDoTexto(cor);
    // libadwaita novo usa variáveis; os nomes antigos ficam para apps GTK3 e versões velhas
    return [
        `:root { --accent-bg-color: ${cor}; --accent-fg-color: ${texto}; --accent-color: ${cor}; }`,
        `@define-color accent_bg_color ${cor};`,
        `@define-color accent_fg_color ${texto};`,
        `@define-color accent_color ${cor};`,
    ].join('\n');
}

/** Vidro dos nossos apps (Monitor, Firewall, Aparência...): o fundo fica translúcido e o Blur my
 *  Shell desfoca o papel de parede atrás só dessas janelas. */
function cssApps(cor, escuro) {
    const fundo = escuro ? 'rgba(24, 24, 28, 0.58)' : 'rgba(248, 248, 252, 0.62)';
    const cartao = escuro ? 'rgba(255, 255, 255, 0.07)' : 'rgba(255, 255, 255, 0.55)';
    const borda = escuro ? 'rgba(255, 255, 255, 0.09)' : 'rgba(0, 0, 0, 0.06)';
    return `${cssGtk(cor)}
window.background, window.background.csd, .background { background-color: ${fundo}; }
headerbar, .top-bar, .bottom-bar, toolbarview > .top-bar headerbar, searchbar > revealer > box,
actionbar > revealer > box { background: transparent; box-shadow: none; }
scrolledwindow, viewport, preferencespage, preferencespage > scrolledwindow > viewport, navigation-view,
navigation-view > *, stack, .view:not(selection), textview > text, columnview, listview, gridview,
list:not(.boxed-list), .navigation-sidebar, .sidebar-pane, .content-pane { background-color: transparent; }
.boxed-list, list.boxed-list, .card, row.card, .boxed-list-separate > row {
  background-color: ${cartao}; box-shadow: 0 0 0 1px ${borda}; border-radius: 16px; }
popover > contents, popover > arrow { background-color: ${escuro ? 'rgba(36, 36, 40, 0.92)' : 'rgba(250, 250, 252, 0.94)'}; }
button.suggested-action, switch:checked, checkbutton check:checked, scale highlight, progressbar progress,
levelbar block.filled { background-color: ${cor}; color: ${corDoTexto(cor)}; }
scale trough, levelbar trough, progressbar trough { min-height: 8px; border-radius: 99px; }
scale slider { background-color: #fff; min-width: 20px; min-height: 20px; box-shadow: 0 1px 4px rgba(0,0,0,0.35); }`;
}

/** Vicinae no mesmo vidro da pílula e da central: fundo escuro/claro neutro (a translucidez vem do
 *  opacity do launcher), item escolhido como cartão claro e a cor do papel de parede nos destaques. */
function temaVicinae(cor, escuro) {
    const sobre = corDoTexto(cor);
    const legivel = escuro ? clarear(cor, 0.3) : clarear(cor, -0.15);
    // #AARRGGBB: branco/preto com transparência, como os cartões da central
    const v = escuro
        ? {fundo: '#16161a', fundo2: '#1f1f24', texto: '#ffffff', borda: '#1cffffff', muted: '#8cffffff',
            dica: '#59ffffff', item: '#26ffffff', hover: '#1affffff', cartao: '#13ffffff'}
        : {fundo: '#f7f7fa', fundo2: '#ffffff', texto: '#1b1b1d', borda: '#1a000000', muted: '#85000000',
            dica: '#52000000', item: '#14000000', hover: '#0d000000', cartao: '#0d000000'};
    return `# Gerado pela extensão DMN com a cor do papel de parede: não edite, é refeito a cada troca
[meta]
name = "DMN ${escuro ? 'escuro' : 'claro'}"
description = "Vidro do DMN com a cor principal do papel de parede"
variant = "${escuro ? 'dark' : 'light'}"
inherits = "vicinae-${escuro ? 'dark' : 'light'}"

[colors.core]
accent = "${cor}"
accent_foreground = "${sobre}"
background = "${v.fundo}"
foreground = "${v.texto}"
secondary_background = "${v.fundo2}"
border = "${v.borda}"

[colors.main_window]
border = "${v.borda}"
footer = { background = "${v.fundo}" }

[colors.settings_window]
border = "${v.borda}"

[colors.shortcut]
border = "${v.borda}"

[colors.text]
default = "${v.texto}"
muted = "${v.muted}"
placeholder = "${v.dica}"
selection = { background = "${cor}", foreground = "${sobre}" }

[colors.text.links]
default = "${legivel}"
visited = "${legivel}"

[colors.input]
border = "${v.borda}"
border_focus = "${cor}"

[colors.button.primary]
background = "${v.item}"
foreground = "${v.texto}"
hover = { background = "${v.hover}" }
focus = { outline = "${cor}" }

[colors.list.item.hover]
background = "${v.hover}"
foreground = "${v.texto}"
secondary_foreground = "${v.muted}"

[colors.list.item.selection]
background = "${v.item}"
foreground = "${v.texto}"
secondary_background = "${cor}"
secondary_foreground = "${sobre}"

[colors.grid.item]
background = "${v.cartao}"
hover = { outline = "${v.muted}" }
selection = { outline = "${cor}" }

[colors.scrollbars]
background = "${v.borda}"

[colors.loading]
bar = "${cor}"
spinner = "${v.texto}"
`;
}

export function gravarVicinae(cor) {
    for (const escuro of [true, false]) {
        const caminho = `${VICINAE_TEMAS}/dmn-${escuro ? 'escuro' : 'claro'}.toml`;
        const texto = temaVicinae(cor, escuro);
        if (lerTexto(caminho) !== texto)
            gravar(caminho, texto);
    }
}

export class CorAutomatica {
    constructor(settings, aoMudar) {
        this._settings = settings;
        this._aoMudar = aoMudar;
        this._fundo = new Gio.Settings({schema_id: 'org.gnome.desktop.background'});
        this._interface = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        this._cancelar = null;
        this._fundo.connectObject('changed::picture-uri', () => this.atualizar(),
            'changed::picture-uri-dark', () => this.atualizar(), this);
        this._interface.connectObject('changed::color-scheme', () => this.atualizar(), this);
        this._settings.connectObject('changed::cor-manual', () => this.atualizar(), this);
    }

    get escuro() {
        return this._interface.get_string('color-scheme') === 'prefer-dark';
    }

    get cor() {
        return this._settings.get_string('cor') || PADRAO;
    }

    _uri() {
        const chave = this.escuro ? 'picture-uri-dark' : 'picture-uri';
        return this._fundo.get_string(chave) || this._fundo.get_string('picture-uri');
    }

    async atualizar() {
        this._cancelar?.cancel();
        const cancelar = this._cancelar = new Gio.Cancellable();
        let cor = this._settings.get_string('cor-manual');
        if (!/^#[0-9a-f]{6}$/i.test(cor)) {
            try {
                cor = await this._corDoPapel(cancelar);
            } catch (e) {
                if (cancelar.is_cancelled())
                    return;
                console.warn(`estilo-vidro: não deu para ler o papel de parede: ${e.message}`);
                cor = this.cor;
            }
        }
        if (cancelar.is_cancelled())
            return;
        this._settings.set_string('cor', cor);
        this._aplicarFora(cor);
        this._aoMudar(cor, this.escuro);
    }

    async _corDoPapel(cancelar) {
        const uri = this._uri();
        const arquivo = Gio.File.new_for_uri(uri);
        // Papel de parede que muda com a hora (.xml): fica a cor de antes
        if (uri.endsWith('.xml'))
            return this.cor;
        const info = await arquivo.query_info_async('time::modified', 0, GLib.PRIORITY_DEFAULT, cancelar);
        const origem = `${VERSAO_COR}:${uri}@${info.get_attribute_uint64('time::modified')}`;
        if (origem === this._settings.get_string('cor-origem'))
            return this.cor;
        // Lida já reduzida (no máximo 96 px) numa thread: não trava o Shell nem gasta memória
        const stream = await arquivo.read_async(GLib.PRIORITY_LOW, cancelar);
        const pixbuf = await GdkPixbuf.Pixbuf.new_from_stream_at_scale_async(stream, 96, 96, true, cancelar);
        stream.close(null);
        const cor = corDaImagem(pixbuf);
        this._settings.set_string('cor-origem', origem);
        return cor;
    }

    /** O que fica fora do Shell: destaque do GNOME, apps GTK, nossos apps de vidro e as pastas. */
    _aplicarFora(cor) {
        const destaque = destaqueMaisProximo(cor);
        if (this._interface.get_string('accent-color') !== destaque)
            this._interface.set_string('accent-color', destaque);
        try {
            for (const caminho of GTK_CSS)
                blocoCss(caminho, cssGtk(cor));
            gravar(APPS_CSS, cssApps(cor, this.escuro));
            gravarVicinae(cor);
            this._pastas(cor);
        } catch (e) {
            console.warn(`estilo-vidro: ${e.message}`);
        }
    }

    _pastas(cor) {
        const modelo = MODELO_PASTAS.find(d => GLib.file_test(d, GLib.FileTest.IS_DIR));
        if (!modelo)
            return;
        const destino = `${TEMA_PASTAS}/places/scalable`;
        if (lerTexto(`${TEMA_PASTAS}/.cor`) === cor)
            return;
        GLib.mkdir_with_parents(destino, 0o755);
        const dir = Gio.File.new_for_path(modelo);
        const lista = dir.enumerate_children('standard::name', 0, null);
        let info;
        while ((info = lista.next_file(null))) {
            const nome = info.get_name();
            const svg = lerTexto(`${modelo}/${nome}`);
            if (svg && nome.endsWith('.svg'))
                gravar(`${destino}/${nome}`, svg.replaceAll(AZUL_FLUENT, cor));
        }
        lista.close(null);
        gravar(`${TEMA_PASTAS}/index.theme`, `[Icon Theme]
Name=VidroApps-cor
Comment=Pastas na cor principal do estilo Vidro; o resto vem do VidroApps
Inherits=VidroApps,Adwaita,hicolor
Directories=places/scalable

[places/scalable]
Size=64
MinSize=8
MaxSize=512
Type=Scalable
Context=Places
`);
        gravar(`${TEMA_PASTAS}/.cor`, cor);
        // Mudar a data da pasta faz os apps abertos recarregarem os ícones
        Gio.File.new_for_path(TEMA_PASTAS).set_attribute_uint64('time::modified',
            Math.floor(Date.now() / 1000), 0, null);
    }

    destroy() {
        this._cancelar?.cancel();
        this._fundo.disconnectObject(this);
        this._interface.disconnectObject(this);
        this._settings.disconnectObject(this);
    }
}
