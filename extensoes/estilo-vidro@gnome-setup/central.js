// Central de controle em cartões (o menu da direita da barra), como na imagem de referência:
//   [ Wi-Fi / Bluetooth / Bateria ] [ música tocando ]
//   [                             ] [ bloco ] [ bloco ]
//   [ Economia de energia                       (o) ]
//   [ Tela                                      60% ]
//   [ Som                         Fones 57%       > ]
// Nada é refeito do zero: cada cartão controla os botões originais do GNOME (que saem da grade e
// voltam quando a extensão desliga), então rede, Bluetooth, volume e brilho funcionam como sempre.
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Pango from 'gi://Pango';
import St from 'gi://St';
import UPower from 'gi://UPowerGlib';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as Volume from 'resource:///org/gnome/shell/ui/status/volume.js';
import {loadInterfaceXML} from 'resource:///org/gnome/shell/misc/fileUtils.js';
import {MprisSource} from 'resource:///org/gnome/shell/ui/mpris.js';
import {Slider} from 'resource:///org/gnome/shell/ui/slider.js';

import {T} from './textos.js';

const PowerProfilesProxy = Gio.DBusProxy.makeProxyWrapper(loadInterfaceXML('org.freedesktop.UPower.PowerProfiles'));

function rotulo(classe, props = {}) {
    const l = new St.Label({style_class: classe, ...props});
    l.clutter_text.ellipsize = Pango.EllipsizeMode.END;
    return l;
}

function caixa(classe, vertical = false, props = {}) {
    return new St.BoxLayout({
        style_class: classe,
        orientation: vertical ? Clutter.Orientation.VERTICAL : Clutter.Orientation.HORIZONTAL,
        ...props,
    });
}

function abrirApp(id, ...args) {
    try {
        if (args.length)
            Gio.Subprocess.new([id, ...args], Gio.SubprocessFlags.NONE);
        else
            Gio.DesktopAppInfo.new(`${id}.desktop`)?.launch([], null);
    } catch (e) {
        console.warn(`estilo-vidro: ${e.message}`);
    }
    Main.panel.closeQuickSettings?.();
}

/** Linha do cartão de conexões: bolinha colorida (liga/desliga), nome, estado e a setinha. */
const Linha = GObject.registerClass(
class Linha extends St.Button {
    _init(classeCor) {
        super._init({style_class: 'vidro-linha', x_expand: true, can_focus: true});
        const box = caixa('vidro-linha-box', false, {x_expand: true});
        this.set_child(box);
        this.circulo = new St.Button({
            style_class: `vidro-circulo ${classeCor}`, can_focus: true,
            y_align: Clutter.ActorAlign.CENTER,
            child: this.icone = new St.Icon({style_class: 'vidro-circulo-icone'}),
        });
        box.add_child(this.circulo);
        const textos = caixa('vidro-linha-textos', true, {x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        textos.add_child(this.titulo = rotulo('vidro-titulo'));
        textos.add_child(this.subtitulo = rotulo('vidro-subtitulo'));
        box.add_child(textos);
        box.add_child(this.seta = new St.Icon({style_class: 'vidro-seta', icon_name: 'go-next-symbolic',
            y_align: Clutter.ActorAlign.CENTER}));
    }

    set ativo(sim) {
        if (sim)
            this.circulo.add_style_pseudo_class('checked');
        else
            this.circulo.remove_style_pseudo_class('checked');
    }
});

/** Espelha um botão do GNOME (QuickToggle/QuickMenuToggle) numa linha ou bloco nosso. */
function espelhar(alvo, fonte, {aoClicar} = {}) {
    const binds = [
        fonte.bind_property('title', alvo.titulo, 'text', GObject.BindingFlags.SYNC_CREATE),
        fonte.bind_property('visible', alvo, 'visible', GObject.BindingFlags.SYNC_CREATE),
    ];
    if (alvo.subtitulo) {
        binds.push(fonte.bind_property_full('subtitle', alvo.subtitulo, 'text',
            GObject.BindingFlags.SYNC_CREATE, (b, v) => [true, v ?? (fonte.checked ? T.ligado : T.desligado)], null));
    }
    const sync = () => {
        alvo.ativo = fonte.checked;
        if (fonte.gicon)
            alvo.icone.gicon = fonte.gicon;
        else
            alvo.icone.icon_name = fonte.icon_name;
        if (alvo.subtitulo && !fonte.subtitle)
            alvo.subtitulo.text = fonte.checked ? T.ligado : T.desligado;
        if (alvo.seta)
            alvo.seta.visible = !!fonte.menu && fonte.menuEnabled !== false;
    };
    fonte.connectObject('notify::checked', sync, 'notify::gicon', sync, 'notify::icon-name', sync,
        'notify::subtitle', sync, 'notify::menu-enabled', sync, alvo);
    sync();
    const alternar = () => fonte.emit('clicked', Clutter.BUTTON_PRIMARY);
    (alvo.circulo ?? alvo).connect('clicked', alternar);
    if (alvo.circulo) {
        alvo.connect('clicked', () => {
            if (aoClicar)
                aoClicar();
            else if (fonte.menu && fonte.menuEnabled !== false)
                fonte.menu.open();
            else
                alternar();
        });
    }
    alvo.connect('destroy', () => {
        binds.forEach(b => b.unbind());
        fonte.disconnectObject(alvo);
    });
}

class CartaoMusica {
    constructor() {
        this.actor = caixa(`vidro-cartao vidro-musica`, true, {x_expand: true, y_expand: true});
        const topo = caixa('vidro-musica-topo');
        this._capa = new St.Button({style_class: 'vidro-capa', y_align: Clutter.ActorAlign.START,
            child: this._capaIcone = new St.Icon({icon_name: 'audio-x-generic-symbolic', icon_size: 18})});
        this._capa.connect('clicked', () => {
            this._player?.raise();
            Main.panel.closeQuickSettings?.();
        });
        topo.add_child(this._capa);
        const textos = caixa('vidro-musica-textos', true, {x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        textos.add_child(this._titulo = rotulo('vidro-titulo'));
        textos.add_child(this._artista = rotulo('vidro-subtitulo'));
        topo.add_child(textos);
        this.actor.add_child(topo);

        const botoes = caixa('vidro-musica-botoes', false, {x_align: Clutter.ActorAlign.CENTER, y_expand: true,
            y_align: Clutter.ActorAlign.END});
        const botao = (icone, acao, classe = '') => {
            const b = new St.Button({style_class: `vidro-musica-botao ${classe}`, can_focus: true,
                child: new St.Icon({icon_name: icone, icon_size: 14})});
            b.connect('clicked', acao);
            botoes.add_child(b);
            return b;
        };
        this._anterior = botao('media-skip-backward-symbolic', () => this._player?.previous());
        this._tocar = botao('media-playback-start-symbolic', () => this._player?.playPause(), 'principal');
        this._proxima = botao('media-skip-forward-symbolic', () => this._player?.next());
        this.actor.add_child(botoes);

        this._fonte = new MprisSource();
        this._fonte.connectObject('player-added', () => this._escolher(),
            'player-removed', () => this._escolher(), this);
        this._escolher();
    }

    _escolher() {
        const players = this._fonte.players;
        const player = players.find(p => p.status === 'Playing') ?? players[0] ?? null;
        if (player !== this._player) {
            this._player?.disconnectObject(this);
            this._player = player;
            player?.connectObject('changed', () => {
                // Começou a tocar em outro player: passa a mostrar ele
                if (player.status === 'Playing' || this._fonte.players.length === 1)
                    this._mostrar();
                else
                    this._escolher();
            }, this);
        }
        this._mostrar();
    }

    _mostrar() {
        const p = this._player;
        this._titulo.text = p?.trackTitle || T.nadaTocando;
        this._artista.text = p ? (p.trackArtists?.join(', ') || p.app?.get_name() || '') : T.musica;
        const capa = p?.trackCoverUrl;
        if (capa) {
            this._capa.set_style(`background-image: url("${capa}"); background-size: cover;`);
            this._capaIcone.hide();
        } else {
            this._capa.set_style(null);
            this._capaIcone.show();
        }
        this._tocar.child.icon_name = p?.status === 'Playing'
            ? 'media-playback-pause-symbolic' : 'media-playback-start-symbolic';
        for (const [b, pode] of [[this._anterior, p?.canGoPrevious], [this._proxima, p?.canGoNext],
            [this._tocar, !!p]])
            b.reactive = !!pode;
    }

    destroy() {
        this._player?.disconnectObject(this);
        this._fonte.disconnectObject(this);
        this.actor.destroy();
    }
}

/** Bloco quadrado pequeno (ícone em cima, nome embaixo), espelhando um botão do GNOME. */
const Bloco = GObject.registerClass(
class Bloco extends St.Button {
    _init() {
        super._init({style_class: `vidro-cartao vidro-bloco`, x_expand: true, y_expand: true,
            can_focus: true});
        const box = caixa('vidro-bloco-box', true, {x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER});
        box.add_child(this.icone = new St.Icon({style_class: 'vidro-bloco-icone',
            x_align: Clutter.ActorAlign.CENTER}));
        box.add_child(this.titulo = new St.Label({style_class: 'vidro-bloco-titulo',
            x_align: Clutter.ActorAlign.CENTER}));
        this.titulo.clutter_text.line_wrap = true;
        this.titulo.clutter_text.ellipsize = Pango.EllipsizeMode.NONE;
        this.titulo.clutter_text.set_line_alignment(Pango.Alignment.CENTER);
        this.set_child(box);
    }

    set ativo(sim) {
        if (sim)
            this.add_style_pseudo_class('checked');
        else
            this.remove_style_pseudo_class('checked');
    }
});

/** Linha larga com chave (Economia de energia). */
class Economia {
    constructor() {
        this.actor = new St.Button({style_class: `vidro-cartao vidro-economia`, x_expand: true,
            can_focus: true, visible: false});
        const box = caixa('vidro-linha-box', false, {x_expand: true});
        this.actor.set_child(box);
        this._circulo = new St.Bin({style_class: 'vidro-circulo vidro-cinza', y_align: Clutter.ActorAlign.CENTER,
            child: new St.Icon({style_class: 'vidro-circulo-icone', icon_name: 'power-profile-power-saver-symbolic'})});
        box.add_child(this._circulo);
        const textos = caixa('vidro-linha-textos', true, {x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        textos.add_child(rotulo('vidro-titulo', {text: T.economia}));
        textos.add_child(this._estado = rotulo('vidro-subtitulo'));
        box.add_child(textos);
        this._chave = new PopupMenu.Switch(false);
        this._chave.y_align = Clutter.ActorAlign.CENTER;
        box.add_child(this._chave);
        this.actor.connect('clicked', () => this._alternar());
        this._anterior = 'balanced';

        this._proxy = new PowerProfilesProxy(Gio.DBus.system, 'org.freedesktop.UPower.PowerProfiles',
            '/org/freedesktop/UPower/PowerProfiles', (proxy, erro) => {
                if (erro || !this.actor)
                    return;
                proxy.connectObject('g-properties-changed', () => this._sync(), this);
                this._sync();
            }, null, Gio.DBusProxyFlags.NONE);
    }

    _sync() {
        const perfil = this._proxy.ActiveProfile;
        this.actor.visible = !!this._proxy.g_name_owner && !!perfil;
        const ligado = perfil === 'power-saver';
        if (!ligado && perfil)
            this._anterior = perfil;
        this._chave.state = ligado;
        this._estado.text = ligado ? T.ligada : T.desligada;
        if (ligado)
            this._circulo.add_style_pseudo_class('checked');
        else
            this._circulo.remove_style_pseudo_class('checked');
    }

    _alternar() {
        if (!this._proxy.g_name_owner)
            return;
        this._proxy.ActiveProfile = this._proxy.ActiveProfile === 'power-saver' ? this._anterior : 'power-saver';
    }

    destroy() {
        this._proxy.disconnectObject(this);
        this.actor.destroy();
        this.actor = null;
    }
}

/** Cartão com nome, valor à direita e um controle deslizante grosso (Tela e Som). */
class CartaoSlider {
    constructor(nome, fonte, {aoIcone, detalhe} = {}) {
        this._fonte = fonte;
        this._detalhe = detalhe;
        this.actor = caixa(`vidro-cartao vidro-slider-cartao`, true, {x_expand: true});
        const topo = caixa('vidro-slider-topo');
        topo.add_child(rotulo('vidro-titulo', {text: nome, x_expand: true}));
        this._valor = new St.Button({style_class: 'vidro-slider-valor', can_focus: true,
            child: caixa('vidro-slider-valor-box')});
        this._valor.child.add_child(this._valorTexto = rotulo('vidro-subtitulo'));
        this._valor.child.add_child(this._valorSeta = new St.Icon({style_class: 'vidro-seta',
            icon_name: 'go-next-symbolic'}));
        this._valor.connect('clicked', () => {
            if (fonte.menuEnabled)
                fonte.menu.open();
        });
        topo.add_child(this._valor);
        this.actor.add_child(topo);

        const linha = caixa('vidro-slider-linha');
        this._icone = new St.Button({style_class: 'vidro-slider-icone', y_align: Clutter.ActorAlign.CENTER,
            child: new St.Icon({icon_size: 14}), can_focus: true});
        this._icone.connect('clicked', () => aoIcone?.());
        linha.add_child(this._icone);
        this.slider = new Slider(0);
        this.slider.add_style_class_name('vidro-slider');
        this.slider.x_expand = true;
        this.slider.y_align = Clutter.ActorAlign.CENTER;
        linha.add_child(this.slider);
        this.actor.add_child(linha);

        const F = GObject.BindingFlags;
        this._binds = [
            fonte.slider.bind_property('maximum-value', this.slider, 'maximum-value', F.SYNC_CREATE),
            fonte.slider.bind_property('value', this.slider, 'value', F.SYNC_CREATE | F.BIDIRECTIONAL),
            fonte.bind_property('visible', this.actor, 'visible', F.SYNC_CREATE),
        ];
        // O começo do arraste também vai para o original: o volume toca o "bip" só no fim
        this.slider.connectObject('drag-begin', () => fonte.slider.emit('drag-begin'),
            'drag-end', () => fonte.slider.emit('drag-end'), this);
        fonte.connectObject('notify::icon-name', () => this._sync(), 'notify::gicon', () => this._sync(),
            'notify::menu-enabled', () => this._sync(), this);
        this.slider.connectObject('notify::value', () => this._sync(), this);
        this._sync();
    }

    _sync() {
        const f = this._fonte;
        if (f.gicon)
            this._icone.child.gicon = f.gicon;
        else
            this._icone.child.icon_name = f.icon_name;
        const pct = `${Math.round(this.slider.value * 100)}%`;
        const detalhe = this._detalhe?.();
        this._valorTexto.text = detalhe ? `${detalhe}  ${pct}` : pct;
        this._valorSeta.visible = f.menuEnabled;
    }

    destroy() {
        this._binds.forEach(b => b.unbind());
        this._fonte.disconnectObject(this);
        this.slider.disconnectObject(this);
        this.actor.destroy();
    }
}

export class CentralDeControle {
    constructor() {
        this._qs = Main.panel.statusArea.quickSettings;
        this._tirados = [];      // [item, irmão de antes] para devolver na ordem certa
        this._menus = [];        // submenus que passam a abrir debaixo do nosso cartão
        this._partes = [];
        this._espera = 0;
        this._montarQuandoPronto();
    }

    // O GNOME monta os botões de forma assíncrona: espera o último (o volume) existir
    _montarQuandoPronto() {
        if (this._qs._volumeOutput && this._qs._system) {
            this._montar();
            return;
        }
        this._espera = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 200, () => {
            this._espera = 0;
            this._montarQuandoPronto();
            return GLib.SOURCE_REMOVE;
        });
    }

    _tirar(item) {
        const grade = this._qs.menu._grid;
        if (!item || item.get_parent() !== grade)
            return item;
        this._tirados.push([item, item.get_next_sibling()]);
        grade.remove_child(item);
        return item;
    }

    _itens(indicador) {
        return indicador?.quickSettingsItems ?? [];
    }

    _montar() {
        const qs = this._qs;
        const menu = qs.menu;
        menu.box.add_style_class_name('vidro-central-menu');
        // Submenu aberto (Desligar, redes, Bluetooth, som): o GNOME só escurece o fundo, mas com o
        // vidro translúcido os cartões de trás vazam pelo submenu. Os cartões quase somem enquanto ele está aberto.
        menu._setDimmed = function (dim) {
            this._grid.ease({opacity: dim ? 20 : 255, duration: 200,
                mode: Clutter.AnimationMode.EASE_OUT_QUAD});
            return Object.getPrototypeOf(this)._setDimmed.call(this, dim);
        };

        this._criarCamada();
        this.actor = caixa('vidro-central', true, {x_expand: true});
        const topo = caixa('vidro-central-topo');
        this.actor.add_child(topo);
        topo.layout_manager.homogeneous = true;  // duas colunas iguais, como na referência

        // Conexões: Wi-Fi (ou cabo), Bluetooth e Bateria
        const conexoes = caixa(`vidro-cartao vidro-conexoes`, true, {x_expand: true});
        topo.add_child(conexoes);
        const rede = this._itens(qs._network);
        const wifi = rede.find(i => i.constructor.name.includes('Wireless'));
        const cabo = rede.find(i => i.constructor.name.includes('Wired'));
        for (const fonte of [wifi, cabo]) {
            if (!fonte)
                continue;
            const linha = new Linha('vidro-destaque');
            espelhar(linha, this._tirar(fonte));
            conexoes.add_child(linha);
            this._submenu(fonte, linha);
        }
        const bt = this._itens(qs._bluetooth)[0];
        if (bt) {
            const linha = new Linha('vidro-destaque');
            espelhar(linha, this._tirar(bt));
            conexoes.add_child(linha);
            this._submenu(bt, linha);
        }
        conexoes.add_child(this._linhaBateria());

        // Coluna da direita: música e dois blocos (Modo escuro e Não perturbe)
        const direita = caixa('vidro-coluna', true, {x_expand: true});
        topo.add_child(direita);
        this._musica = new CartaoMusica();
        direita.add_child(this._musica.actor);
        const blocos = caixa('vidro-blocos', false, {x_expand: true});
        direita.add_child(blocos);
        for (const fonte of [this._itens(qs._darkMode)[0], this._itens(qs._doNotDisturb)[0]]) {
            if (!fonte)
                continue;
            const bloco = new Bloco();
            espelhar(bloco, this._tirar(fonte));
            blocos.add_child(bloco);
        }

        // Economia de energia (no lugar do "Modo de energia")
        this._itens(qs._powerProfiles).forEach(i => this._tirar(i));
        this._economia = new Economia();
        this.actor.add_child(this._economia.actor);

        // Tela e Som
        const brilho = this._itens(qs._brightness)[0];
        if (brilho) {
            this._tela = new CartaoSlider(T.tela, this._tirar(brilho));
            this.actor.add_child(this._tela.actor);
        }
        const som = this._itens(qs._volumeOutput)[0];
        if (som) {
            const controle = Volume.getMixerControl();
            const aparelho = () => {
                const sink = controle.get_default_sink();
                const dev = sink && controle.lookup_device_from_stream(sink);
                const nome = dev?.description ?? '';
                return /fone|headphone|headset/i.test(nome) ? T.fones : nome.split(' ')[0];
            };
            this._som = new CartaoSlider(T.som, this._tirar(som), {
                aoIcone: () => som.emit('icon-clicked'),
                detalhe: aparelho,
            });
            this.actor.add_child(this._som.actor);
            this._submenu(som, this._som._valor);
        }

        menu.insertItemBefore(this.actor, menu.getFirstItem(), 2);
        // Botões do sistema (bateria, captura, configurações, bloquear, desligar) vão para o fim
        const sistema = this._itens(qs._system)[0];
        if (sistema?.get_parent() === menu._grid) {
            this._sistemaIrmao = sistema.get_next_sibling();
            menu._grid.set_child_above_sibling(sistema, null);
            this._sistema = sistema;
            // O menu Desligar continua abrindo no alto (logo abaixo da primeira linha, como no GNOME),
            // mas na nossa camada: assim ele não estica o fundo escuro da Central até o pé da tela.
            this._submenu(sistema, conexoes.get_children().find(c => c.visible) ?? conexoes);
        }
        // Submenus dos outros botões (Teclado, extensões): mesmo lugar do GNOME, mas na nossa camada
        for (const item of menu._grid.get_children()) {
            const m = item.menu;
            if (!m || m.actor.get_parent() !== menu._overlay)
                continue;
            menu._overlay.remove_child(m.actor);
            this._camada.add_child(m.actor);
            m.actor.y_align = Clutter.ActorAlign.START;
            m.connectObject('open-state-changed', () => this._folga(), this);
            m.actor.connectObject('notify::height', () => this._folga(), this);
            this._menus.push([m, null]);
        }
    }

    _linhaBateria() {
        const linha = new Linha('vidro-verde');
        linha.titulo.text = T.bateria;
        linha.icone.icon_name = 'battery-full-symbolic';
        linha.connect('clicked', () => abrirApp('gnome-control-center', 'power'));
        linha.circulo.connect('clicked', () => abrirApp('gnome-control-center', 'power'));
        this._upower = UPower.Client.new();
        const dev = this._upower?.get_display_device();
        const sync = () => {
            const tem = dev && dev.is_present && dev.kind === UPower.DeviceKind.BATTERY;
            linha.visible = !!tem;
            if (!tem)
                return;
            linha.titulo.text = `${T.bateria} ${Math.round(dev.percentage)}%`;
            linha.icone.icon_name = dev.icon_name || 'battery-full-symbolic';
            const estados = {
                [UPower.DeviceState.CHARGING]: T.carregando,
                [UPower.DeviceState.FULLY_CHARGED]: T.carregada,
                [UPower.DeviceState.PENDING_CHARGE]: T.naTomada,
            };
            let sub = estados[dev.state];
            if (!sub) {
                const min = Math.round(dev.time_to_empty / 60);
                sub = min > 0 ? T.restante(Math.floor(min / 60), min % 60) : T.naBateria;
            }
            linha.subtitulo.text = sub;
            linha.ativo = true;
        };
        dev?.connectObject('notify', sync, linha);
        linha.connect('destroy', () => dev?.disconnectObject(linha));
        sync();
        return linha;
    }

    /** Camada nossa para os submenus que mudam de lugar: fica no mesmo ponto e largura da camada do
     *  GNOME, mas fora da conta de altura dele (o GNOME soma a camada inteira na altura da Central,
     *  e um submenu deslocado fazia o fundo crescer até o pé da tela). */
    _criarCamada() {
        const menu = this._qs.menu;
        this._camada = new Clutter.Actor({layout_manager: new Clutter.BinLayout()});
        for (const coordinate of [Clutter.BindCoordinate.X, Clutter.BindCoordinate.Y, Clutter.BindCoordinate.WIDTH])
            this._camada.add_constraint(new Clutter.BindConstraint({coordinate, source: menu._overlay}));
        menu.actor.add_child(this._camada);
    }

    /** O submenu do GNOME (redes, aparelhos, som) abre logo abaixo do nosso cartão, não no lugar antigo. */
    _submenu(fonte, ancora) {
        const m = fonte.menu;
        if (!m || m.actor.get_parent() !== this._qs.menu._overlay)
            return;
        const c = m.actor.get_constraints().find(k => k instanceof Clutter.BindConstraint);
        if (c)
            c.enabled = false;
        this._qs.menu._overlay.remove_child(m.actor);
        this._camada.add_child(m.actor);
        m.actor.y_align = Clutter.ActorAlign.START;
        const posicionar = () => {
            if (!this.actor)
                return;
            // translation não mexe no layout: a posição é só visual, relativa ao topo da grade
            const [, y] = ancora.get_transformed_position();
            const [, gy] = this._qs.menu._grid.get_transformed_position();
            m.actor.translation_y = Math.round(y - gy + ancora.height + 6);
            this._folga();
        };
        m.connectObject('open-state-changed', (_m, aberto) => {
            if (aberto)
                posicionar();
            else
                this._folga();
        }, this);
        m.actor.connectObject('notify::height', () => this._folga(), this);
        this._menus.push([m, c]);
    }

    /** Central do tamanho do conteúdo: só cresce o que o submenu aberto passar do fim, e volta ao fechar. */
    _folga() {
        const grade = this._qs.menu._grid;
        let fundo = 0;
        for (const [m] of this._menus) {
            if (m.isOpen || m.actor.height > 0)
                fundo = Math.max(fundo, m.actor.y + m.actor.translation_y + m.actor.height);
        }
        const extra = Math.max(0, Math.ceil(fundo - grade.height));
        if (grade.margin_bottom !== extra)
            grade.margin_bottom = extra;
    }

    destroy() {
        if (this._espera)
            GLib.source_remove(this._espera);
        if (!this.actor)
            return;
        const menu = this._qs.menu;
        menu.box.remove_style_class_name('vidro-central-menu');
        delete menu._setDimmed;
        menu._grid.remove_transition('opacity');
        menu._grid.opacity = 255;
        for (const [m, c] of this._menus) {
            m.disconnectObject(this);
            m.actor.disconnectObject(this);
            m.close(false);
            m.actor.translation_y = 0;
            m.actor.y_align = Clutter.ActorAlign.FILL;
            this._camada.remove_child(m.actor);
            menu._overlay.add_child(m.actor);
            if (c)
                c.enabled = true;
        }
        this._menus = [];
        menu._grid.margin_bottom = 0;
        this._camada.destroy();
        this._camada = null;
        this._musica?.destroy();
        this._economia?.destroy();
        this._tela?.destroy();
        this._som?.destroy();
        this.actor.destroy();
        this.actor = null;
        // Devolve os botões do GNOME na mesma ordem de antes
        for (const [item, irmao] of this._tirados.reverse()) {
            const valido = irmao && irmao.get_parent() === menu._grid;
            menu._grid.insert_child_below(item, valido ? irmao : null);
            menu._grid.layout_manager.child_set_property(menu._grid, item, 'column-span',
                item.constructor.name.includes('Slider') || item.constructor.name.includes('Brightness') ? 2 : 1);
        }
        if (this._sistema) {
            const irmao = this._sistemaIrmao?.get_parent() === menu._grid ? this._sistemaIrmao : null;
            menu._grid.set_child_below_sibling(this._sistema, irmao);
        }
        this._tirados = [];
    }
}
