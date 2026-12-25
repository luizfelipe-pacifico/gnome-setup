// Tela de apps do DMN no jeito do Launchpad do Mac: tela cheia sobre o papel de parede desfocado,
// busca pequena no topo, ícones grandes em páginas (bolinhas embaixo), clicar fora fecha.
// Digitar já procura e Enter abre o primeiro resultado. Rolar/arrastar ou ←/→ troca de página.
// Substitui a grade do GNOME no Super+A e no botão de apps do dock; Super sozinho segue
// mostrando as janelas.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {ControlsState} from 'resource:///org/gnome/shell/ui/overviewControls.js';

import {L} from './textos.js';

const ICONE = 80;
const DURACAO = 180;
const PAGINA_MS = 320;
const MAX_COLUNAS = 7;  // como o Launchpad: 7 × 5
const MAX_LINHAS = 5;
const TOPO = 110;       // espaço da busca
const BASE = 80;        // espaço das bolinhas
const APP_L = 130;      // tamanho mínimo de cada célula
const APP_A = 128;

class Lancador {
    constructor() {
        this._sistema = Shell.AppSystem.get_default();
        this._pagina = 0;
        this._paginas = [];

        this.actor = new St.Widget({style_class: 'vidro-lancador', reactive: true, visible: false,
            layout_manager: new Clutter.BinLayout()});
        // Fundo: o que está atrás (papel de parede, janelas) desfocado e escurecido
        this._fundo = new St.Widget({style_class: 'vidro-lancador-fundo', x_expand: true, y_expand: true});
        try {
            this._fundo.add_effect(new Shell.BlurEffect({mode: Shell.BlurMode.BACKGROUND, radius: 70}));
        } catch {
            this._fundo.add_effect(new Shell.BlurEffect({mode: Shell.BlurMode.BACKGROUND, sigma: 35}));
        }
        this.actor.add_child(this._fundo);

        const coluna = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL,
            x_expand: true, y_expand: true});
        this.actor.add_child(coluna);

        this._busca = new St.Entry({style_class: 'vidro-lancador-busca', hint_text: L.buscar,
            can_focus: true, x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.END,
            primary_icon: new St.Icon({icon_name: 'system-search-symbolic', style_class: 'vidro-lancador-lupa'})});
        this._busca.clutter_text.connect('text-changed', () => this._filtrar());
        this._busca.clutter_text.connect('activate', () => this._abrirPrimeiro());
        this._topo = new St.Bin({child: this._busca, x_expand: true});
        coluna.add_child(this._topo);

        // Janela da página atual: a fita com todas as páginas lado a lado desliza por trás dela
        this._janela = new St.Widget({clip_to_allocation: true, x_expand: true, y_expand: true,
            reactive: true});
        this._fita = new St.Widget();
        this._janela.add_child(this._fita);
        coluna.add_child(this._janela);

        this._pontos = new St.BoxLayout({style_class: 'vidro-lancador-pontos',
            x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.START});
        this._base = new St.Bin({child: this._pontos, x_expand: true});
        coluna.add_child(this._base);

        // Clicar no vazio (fora de um app, da busca ou das bolinhas) fecha, como no Launchpad
        this.actor.connect('button-release-event', (_a, ev) => {
            if (ev.get_button() === Clutter.BUTTON_PRIMARY && !this._dentroDeControle(ev.get_source()))
                this.fechar();
            return Clutter.EVENT_PROPAGATE;
        });
        this.actor.connect('scroll-event', (_a, ev) => this._rolar(ev));
        this.actor.connect('key-press-event', (_a, ev) => this._tecla(ev));

        Main.layoutManager.addTopChrome(this.actor);
        Main.layoutManager.connectObject('monitors-changed', () => this._encaixar(), this);
        this._sistema.connectObject('installed-changed', () => (this._sujo = true), this);
        this._sujo = true;
        this._encaixar();
    }

    _dentroDeControle(ator) {
        for (let a = ator; a && a !== this.actor; a = a.get_parent()) {
            if (a instanceof St.Button || a === this._busca)
                return true;
        }
        return false;
    }

    _encaixar() {
        const m = Main.layoutManager.primaryMonitor;
        if (!m)
            return;
        this.actor.set_position(m.x, m.y);
        this.actor.set_size(m.width, m.height);
        const escala = St.ThemeContext.get_for_stage(global.stage).scale_factor;
        const w = m.width / escala, h = m.height / escala;
        this._topo.height = TOPO * escala;
        this._base.height = BASE * escala;
        // A grade ocupa ~80% da largura, como no Mac; células crescem para preencher
        const larg = Math.floor(w * 0.8);
        const alt = h - TOPO - BASE - 20;
        const colunas = Math.max(3, Math.min(MAX_COLUNAS, Math.floor(larg / APP_L)));
        const linhas = Math.max(2, Math.min(MAX_LINHAS, Math.floor(alt / APP_A)));
        if (colunas !== this._colunas || linhas !== this._linhas)
            this._sujo = true;
        this._colunas = colunas;
        this._linhas = linhas;
        this._largPagina = m.width;
        this._margem = Math.floor((w - larg) / 2);  // CSS: o St já aplica a escala
    }

    _icone(app) {
        const caixa = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL,
            style_class: 'vidro-lancador-app-caixa'});
        caixa.add_child(new St.Bin({child: app.create_icon_texture(ICONE), x_align: Clutter.ActorAlign.CENTER}));
        const nome = new St.Label({text: app.get_name(), style_class: 'vidro-lancador-app-nome',
            x_align: Clutter.ActorAlign.CENTER});
        nome.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        caixa.add_child(nome);
        const b = new St.Button({style_class: 'vidro-lancador-app', can_focus: true, child: caixa,
            x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER,
            x_expand: true, y_expand: true});
        b.accessible_name = app.get_name();
        b.connect('clicked', () => this._abrir(app));
        return b;
    }

    _todos() {
        return this._sistema.get_installed()
            .filter(i => i.should_show())
            .map(i => this._sistema.lookup_app(i.get_id()))
            .filter(Boolean)
            .sort((a, b) => a.get_name().localeCompare(b.get_name(), undefined, {sensitivity: 'base'}));
    }

    // Monta as páginas (colunas × linhas cada) lado a lado na fita
    _mostrar(apps, vazio = null) {
        this._fita.destroy_all_children();
        this._pontos.destroy_all_children();
        this._paginas = [];
        const porPagina = this._colunas * this._linhas;
        const alt = this.actor.height - this._topo.height - this._base.height;
        if (vazio) {
            const aviso = new St.Label({text: vazio, style_class: 'vidro-lancador-vazio'});
            const bin = new St.Bin({child: aviso, x_align: Clutter.ActorAlign.CENTER});
            bin.set_size(this._largPagina, alt);
            this._fita.add_child(bin);
        }
        for (let i = 0; i < apps.length; i += porPagina) {
            const grade = new Clutter.GridLayout({column_homogeneous: true, row_homogeneous: true});
            const pagina = new St.Widget({layout_manager: grade, reactive: true});
            pagina.set_style(`padding: 0 ${this._margem}px;`);
            apps.slice(i, i + porPagina).forEach((app, j) =>
                grade.attach(this._icone(app), j % this._colunas, Math.floor(j / this._colunas), 1, 1));
            // Completa a última página para a grade não esticar os ícones que sobraram
            for (let j = apps.slice(i, i + porPagina).length; j < porPagina; j++)
                grade.attach(new St.Widget({x_expand: true, y_expand: true}), j % this._colunas,
                    Math.floor(j / this._colunas), 1, 1);
            pagina.set_size(this._largPagina, alt);
            pagina.set_position(this._paginas.length * this._largPagina, 0);
            this._fita.add_child(pagina);
            this._paginas.push(pagina);
        }
        if (this._paginas.length > 1) {
            this._paginas.forEach((_p, n) => {
                const ponto = new St.Button({style_class: 'vidro-lancador-ponto', can_focus: false,
                    child: new St.Widget({style_class: 'vidro-lancador-ponto-bola'})});
                ponto.connect('clicked', () => this._irPara(n));
                this._pontos.add_child(ponto);
            });
        }
        this._irPara(0, false);
    }

    _irPara(n, animar = true) {
        const total = Math.max(1, this._paginas.length);
        n = Math.max(0, Math.min(total - 1, n));
        this._pagina = n;
        this._fita.remove_transition('translation-x');
        if (animar) {
            this._fita.ease({translation_x: -n * this._largPagina, duration: PAGINA_MS,
                mode: Clutter.AnimationMode.EASE_OUT_CUBIC});
        } else {
            this._fita.translation_x = -n * this._largPagina;
        }
        this._pontos.get_children().forEach((p, i) =>
            p.child[i === n ? 'add_style_pseudo_class' : 'remove_style_pseudo_class']('checked'));
    }

    _rolar(ev) {
        const agora = GLib.get_monotonic_time() / 1000;
        const dir = ev.get_scroll_direction();
        let passo = 0;
        if (dir === Clutter.ScrollDirection.SMOOTH) {
            // Touchpad: soma o deslize e vira a página quando passa do limite
            const [dx, dy] = ev.get_scroll_delta();
            this._acumulado = (this._acumulado ?? 0) + (Math.abs(dx) > Math.abs(dy) ? dx : dy);
            if (Math.abs(this._acumulado) < 1.2)
                return Clutter.EVENT_STOP;
            passo = Math.sign(this._acumulado);
        } else if (dir === Clutter.ScrollDirection.DOWN || dir === Clutter.ScrollDirection.RIGHT) {
            passo = 1;
        } else if (dir === Clutter.ScrollDirection.UP || dir === Clutter.ScrollDirection.LEFT) {
            passo = -1;
        }
        this._acumulado = 0;
        if (passo && agora - (this._ultimaVirada ?? 0) > PAGINA_MS) {
            this._ultimaVirada = agora;
            this._irPara(this._pagina + passo);
        }
        return Clutter.EVENT_STOP;
    }

    _montar() {
        this._resultados = null;
        this._mostrar(this._todos());
        this._sujo = false;
    }

    _filtrar() {
        const texto = this._busca.get_text().trim();
        if (!texto) {
            this._montar();
            return;
        }
        const ids = Shell.AppSystem.search(texto).flat();
        this._resultados = [...new Set(ids)].map(id => this._sistema.lookup_app(id))
            .filter(app => app?.get_app_info()?.should_show());  // só apps, como no Launchpad
        this._mostrar(this._resultados, this._resultados.length ? null : L.nada(texto));
    }

    _abrirPrimeiro() {
        const app = this._resultados?.[0];
        if (app)
            this._abrir(app);
    }

    _abrir(app) {
        this.fechar();
        app.activate();
    }

    _tecla(ev) {
        const k = ev.get_key_symbol();
        if (k === Clutter.KEY_Escape) {
            if (this._busca.get_text())
                this._busca.set_text('');
            else
                this.fechar();
            return Clutter.EVENT_STOP;
        }
        if (k === Clutter.KEY_Super_L || k === Clutter.KEY_Super_R) {
            this.fechar();
            return Clutter.EVENT_STOP;
        }
        if (k === Clutter.KEY_Page_Down || k === Clutter.KEY_Page_Up) {
            this._irPara(this._pagina + (k === Clutter.KEY_Page_Down ? 1 : -1));
            return Clutter.EVENT_STOP;
        }
        const setas = {
            [Clutter.KEY_Up]: St.DirectionType.UP, [Clutter.KEY_Down]: St.DirectionType.DOWN,
            [Clutter.KEY_Left]: St.DirectionType.LEFT, [Clutter.KEY_Right]: St.DirectionType.RIGHT,
        };
        const foco = global.stage.get_key_focus();
        const naBusca = foco === this._busca.clutter_text;
        const pagina = this._paginas[this._pagina];
        if (k in setas && pagina && (!naBusca || k === Clutter.KEY_Down)) {
            const dentro = pagina.contains(foco);
            if (!pagina.navigate_focus(dentro ? foco : null, setas[k], false) && dentro) {
                // Passou da borda: ←/→ vira a página, ↑ volta para a busca
                if (k === Clutter.KEY_Left || k === Clutter.KEY_Right) {
                    const antes = this._pagina;
                    this._irPara(this._pagina + (k === Clutter.KEY_Right ? 1 : -1));
                    if (this._pagina !== antes)
                        this._paginas[this._pagina].navigate_focus(null, setas[k], false);
                } else if (k === Clutter.KEY_Up) {
                    this._busca.grab_key_focus();
                }
            }
            return Clutter.EVENT_STOP;
        }
        // Digitar em qualquer lugar vai para a busca
        if (!naBusca && ev.get_key_unicode() > ' ') {
            this._busca.grab_key_focus();
            this._busca.clutter_text.event(ev, false);
            return Clutter.EVENT_STOP;
        }
        return Clutter.EVENT_PROPAGATE;
    }

    get aberto() {
        return this.actor.visible;
    }

    abrir() {
        if (this.aberto)
            return;
        if (Main.overview.visible)
            Main.overview.hide();
        this.actor.show();
        this._busca.set_text('');
        if (this._sujo || this._resultados || !this._paginas.length)
            this._montar();
        else
            this._irPara(0, false);
        // Entra como no Mac: os ícones vêm de um pouco maior para o tamanho certo
        this.actor.opacity = 0;
        this._janela.set_pivot_point(0.5, 0.5);
        this._janela.scale_x = this._janela.scale_y = 1.08;
        this.actor.ease({opacity: 255, duration: DURACAO, mode: Clutter.AnimationMode.EASE_OUT_QUAD});
        this._janela.ease({scale_x: 1, scale_y: 1, duration: DURACAO + 60,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD});
        this._grab = Main.pushModal(this.actor, {actionMode: Shell.ActionMode.SYSTEM_MODAL});
        this._busca.grab_key_focus();
    }

    fechar() {
        if (!this.aberto || this._fechando)
            return;
        this._fechando = true;
        if (this._grab) {
            Main.popModal(this._grab);
            this._grab = null;
        }
        this._janela.ease({scale_x: 1.08, scale_y: 1.08, duration: DURACAO,
            mode: Clutter.AnimationMode.EASE_IN_QUAD});
        this.actor.ease({opacity: 0, duration: DURACAO,
            mode: Clutter.AnimationMode.EASE_IN_QUAD,
            onStopped: () => {
                this.actor.hide();
                this._fechando = false;
                this.aoFechar?.();
            }});
    }

    alternar() {
        if (this.aberto)
            this.fechar();
        else
            this.abrir();
    }

    destroy() {
        if (this._grab)
            Main.popModal(this._grab);
        Main.layoutManager.disconnectObject(this);
        this._sistema.disconnectObject(this);
        Main.layoutManager.removeChrome(this.actor);
        this.actor.destroy();
    }
}

/** Liga a nossa tela no lugar da grade do GNOME (Super+A, botão de apps do dock, Mostrar aplicativos). */
export class TelaDeApps {
    constructor() {
        this._lancador = new Lancador();
        const ov = Main.overview;
        const controles = ov._overview?.controls;
        this._showOriginal = ov.show;
        // O botão de apps do dock fica "apertado" enquanto a tela está aberta; ao fechar ele volta, e
        // essa volta faz o dock pedir a grade de novo: o _ignorar engole esse pedido
        this._lancador.aoFechar = () => {
            const botao = controles?.dash?.showAppsButton;
            if (botao?.checked) {
                this._ignorar = true;
                botao.checked = false;
                this._ignorar = false;
            }
        };
        ov.show = (estado, ...resto) => {
            if (estado !== ControlsState.APP_GRID)
                return this._showOriginal.call(ov, estado, ...resto);
            if (!this._ignorar)
                this._lancador.alternar();
            return undefined;
        };
        // Já dentro da visão geral (Super), o botão de apps também abre a nossa
        if (controles) {
            this._toggleOriginal = controles._onShowAppsButtonToggled;
            controles._onShowAppsButtonToggled = (...args) => {
                if (this._ignorar)
                    return undefined;
                if (controles.dash.showAppsButton.checked) {
                    this._lancador.abrir();
                    return undefined;
                }
                return this._toggleOriginal.call(controles, ...args);
            };
        }
        this._controles = controles;
    }

    destroy() {
        Main.overview.show = this._showOriginal;
        if (this._controles && this._toggleOriginal)
            this._controles._onShowAppsButtonToggled = this._toggleOriginal;
        this._lancador.destroy();
    }
}
