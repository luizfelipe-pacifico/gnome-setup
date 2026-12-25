// Tela de apps do DMN, uma mistura de três:
//   GNOME: busca grande no topo, digitar já procura, Enter abre o primeiro resultado
//   Mac (Launchpad): tela cheia sobre o papel de parede desfocado, ícones grandes, clicar fora fecha
//   Windows 10 (Iniciar em tela cheia): coluna fina à esquerda (você, Pastas, Configurações,
//     Desligar), Fixados em cima e todos os apps em ordem alfabética com a letra de cada grupo
// Substitui a grade do GNOME no Super+A e no botão de apps do dock; Super sozinho segue
// mostrando as janelas.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as AppFavorites from 'resource:///org/gnome/shell/ui/appFavorites.js';
import {ControlsState} from 'resource:///org/gnome/shell/ui/overviewControls.js';

import {L} from './textos.js';

const ICONE = 64;
const ICONE_LATERAL = 20;
const DURACAO = 180;
const LATERAL = 60;   // largura da coluna da esquerda (CSS)
const CELULA = 118;  // app (112) + espaço (6)

function letraDe(nome) {
    const l = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').charAt(0).toUpperCase();
    return /[A-Z]/.test(l) ? l : '#';
}

function rodar(...argv) {
    try {
        GLib.spawn_async(null, argv, null, GLib.SpawnFlags.SEARCH_PATH, null);
    } catch (e) {
        console.error(`estilo-vidro: ${argv[0]}: ${e.message}`);
    }
}

class Lancador {
    constructor() {
        this._sistema = Shell.AppSystem.get_default();
        this._favoritos = AppFavorites.getAppFavorites();

        this.actor = new St.Widget({style_class: 'vidro-lancador', reactive: true, visible: false,
            layout_manager: new Clutter.BinLayout()});
        // Fundo: o que está atrás (papel de parede, janelas) desfocado e escurecido
        this._fundo = new St.Widget({style_class: 'vidro-lancador-fundo', x_expand: true, y_expand: true});
        try {
            this._fundo.add_effect(new Shell.BlurEffect({mode: Shell.BlurMode.BACKGROUND, radius: 60}));
        } catch {
            this._fundo.add_effect(new Shell.BlurEffect({mode: Shell.BlurMode.BACKGROUND, sigma: 30}));
        }
        this.actor.add_child(this._fundo);

        const tudo = new St.BoxLayout({x_expand: true, y_expand: true});
        this.actor.add_child(tudo);
        tudo.add_child(this._lateral());

        const centro = new St.BoxLayout({style_class: 'vidro-lancador-centro', x_expand: true, y_expand: true,
            orientation: Clutter.Orientation.VERTICAL});
        tudo.add_child(centro);

        this._busca = new St.Entry({style_class: 'vidro-lancador-busca', hint_text: L.buscar,
            can_focus: true, x_align: Clutter.ActorAlign.CENTER,
            primary_icon: new St.Icon({icon_name: 'system-search-symbolic', style_class: 'vidro-lancador-lupa'})});
        this._busca.clutter_text.connect('text-changed', () => this._filtrar());
        this._busca.clutter_text.connect('activate', () => this._abrirPrimeiro());
        centro.add_child(this._busca);

        this._rolagem = new St.ScrollView({style_class: 'vidro-lancador-rolagem', x_expand: true, y_expand: true,
            hscrollbar_policy: St.PolicyType.NEVER, vscrollbar_policy: St.PolicyType.AUTOMATIC,
            overlay_scrollbars: true});
        this._conteudo = new St.BoxLayout({style_class: 'vidro-lancador-conteudo',
            orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        this._rolagem.set_child(this._conteudo);
        centro.add_child(this._rolagem);

        // Clicar no vazio fecha, como no Launchpad
        this.actor.connect('button-release-event', (_a, ev) => {
            if (ev.get_source() === this.actor || ev.get_source() === this._fundo ||
                ev.get_source() === this._conteudo || ev.get_source() === centro)
                this.fechar();
            return Clutter.EVENT_PROPAGATE;
        });
        this.actor.connect('key-press-event', (_a, ev) => this._tecla(ev));

        Main.layoutManager.addTopChrome(this.actor);
        Main.layoutManager.connectObject('monitors-changed', () => this._encaixar(), this);
        this._sistema.connectObject('installed-changed', () => (this._sujo = true), this);
        this._favoritos.connectObject('changed', () => (this._sujo = true), this);
        this._sujo = true;
        this._encaixar();
    }

    _lateral() {
        const coluna = new St.BoxLayout({style_class: 'vidro-lancador-lateral',
            orientation: Clutter.Orientation.VERTICAL, y_expand: true});
        const botao = (icone, texto, acao) => {
            const b = new St.Button({style_class: 'vidro-lancador-lateral-botao', can_focus: true,
                child: new St.Icon({icon_name: icone, icon_size: ICONE_LATERAL})});
            b.accessible_name = texto;
            b.connect('clicked', () => {
                this.fechar();
                acao();
            });
            this._dica(b, texto);
            return b;
        };
        // Você, no alto (abre a conta nas Configurações)
        const nome = GLib.get_real_name() || GLib.get_user_name();
        const eu = botao('avatar-default-symbolic', nome, () => rodar('gnome-control-center', 'users'));
        eu.add_style_class_name('vidro-lancador-eu');
        const foto = GLib.build_filenamev(['/var/lib/AccountsService/icons', GLib.get_user_name()]);
        if (GLib.file_test(foto, GLib.FileTest.EXISTS)) {
            eu.child = new St.Widget({style_class: 'vidro-lancador-foto',
                style: `background-image: url("file://${foto}");`});
        }
        coluna.add_child(eu);
        coluna.add_child(new St.Widget({y_expand: true}));
        coluna.add_child(botao('folder-symbolic', L.pastas,
            () => Gio.AppInfo.launch_default_for_uri(Gio.File.new_for_path(GLib.get_home_dir()).get_uri(), null)));
        coluna.add_child(botao('emblem-system-symbolic', L.configuracoes, () => rodar('gnome-control-center')));
        coluna.add_child(botao('system-shutdown-symbolic', L.desligar, () => rodar('gnome-session-quit', '--power-off')));
        return coluna;
    }

    _dica(ator, texto) {
        ator.connect('notify::hover', () => {
            if (ator.hover) {
                this._rotuloDica ??= new St.Label({style_class: 'vidro-lancador-dica'});
                if (!this._rotuloDica.get_parent())
                    this.actor.add_child(this._rotuloDica);
                this._rotuloDica.text = texto;
                const [x, y] = ator.get_transformed_position();
                const [, ay] = this.actor.get_transformed_position();
                this._rotuloDica.set_position(x + ator.width + 10, y - ay + (ator.height - 28) / 2);
                this._rotuloDica.show();
            } else {
                this._rotuloDica?.hide();
            }
        });
    }

    _encaixar() {
        const m = Main.layoutManager.primaryMonitor;
        if (!m)
            return;
        this.actor.set_position(m.x, m.y);
        this.actor.set_size(m.width, m.height);
        // Grade centralizada embaixo da busca: quantas colunas cabem (até 9), sobra vira margem
        const util = m.width / St.ThemeContext.get_for_stage(global.stage).scale_factor - LATERAL - 80;
        const colunas = Math.max(3, Math.min(9, Math.floor(util / CELULA)));
        const margem = Math.floor((util + 80 - colunas * CELULA) / 2);
        if (colunas !== this._colunas)
            this._sujo = true;
        this._colunas = colunas;
        this._conteudo.set_style(`padding: 0 ${margem}px 60px ${margem}px;`);
    }

    _icone(app) {
        const caixa = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL,
            style_class: 'vidro-lancador-app-caixa'});
        caixa.add_child(new St.Bin({child: app.create_icon_texture(ICONE), x_align: Clutter.ActorAlign.CENTER}));
        const nome = new St.Label({text: app.get_name(), style_class: 'vidro-lancador-app-nome',
            x_align: Clutter.ActorAlign.CENTER});
        nome.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        caixa.add_child(nome);
        const b = new St.Button({style_class: 'vidro-lancador-app', can_focus: true, child: caixa});
        b.accessible_name = app.get_name();
        b._app = app;
        b.connect('clicked', () => this._abrir(app));
        return b;
    }

    // Grade fixa com o número de colunas que cabe na tela (o FlowLayout errava a largura e sobrepunha)
    _grade(apps) {
        const grade = new Clutter.GridLayout({column_spacing: 6, row_spacing: 6, column_homogeneous: true});
        const g = new St.Widget({style_class: 'vidro-lancador-grade', layout_manager: grade,
            x_align: Clutter.ActorAlign.START});
        apps.forEach((app, i) => grade.attach(this._icone(app), i % this._colunas, Math.floor(i / this._colunas), 1, 1));
        return g;
    }

    _secao(titulo) {
        return new St.Label({text: titulo, style_class: 'vidro-lancador-secao'});
    }

    _todos() {
        return this._sistema.get_installed()
            .filter(i => i.should_show())
            .map(i => this._sistema.lookup_app(i.get_id()))
            .filter(Boolean)
            .sort((a, b) => a.get_name().localeCompare(b.get_name(), undefined, {sensitivity: 'base'}));
    }

    _montar() {
        this._conteudo.destroy_all_children();
        this._primeiros = [];
        const fixados = this._favoritos.getFavorites();
        if (fixados.length) {
            this._conteudo.add_child(this._secao(L.fixados));
            this._conteudo.add_child(this._grade(fixados));
        }
        this._conteudo.add_child(this._secao(L.todos));
        let letra = null;
        let grupo = [];
        const fechar = () => {
            if (!grupo.length)
                return;
            this._conteudo.add_child(new St.Label({text: letra, style_class: 'vidro-lancador-letra'}));
            this._conteudo.add_child(this._grade(grupo));
            grupo = [];
        };
        for (const app of this._todos()) {
            const l = letraDe(app.get_name());
            if (l !== letra) {
                fechar();
                letra = l;
            }
            grupo.push(app);
        }
        fechar();
        this._sujo = false;
    }

    _filtrar() {
        const texto = this._busca.get_text().trim();
        if (!texto) {
            this._resultados = null;
            this._montar();
            return;
        }
        this._conteudo.destroy_all_children();
        const ids = Shell.AppSystem.search(texto).flat();
        this._resultados = [...new Set(ids)].map(id => this._sistema.lookup_app(id)).filter(Boolean);
        if (this._resultados.length) {
            this._conteudo.add_child(this._secao(L.resultados));
            this._conteudo.add_child(this._grade(this._resultados));
        } else {
            this._conteudo.add_child(new St.Label({text: L.nada(texto), style_class: 'vidro-lancador-vazio',
                x_align: Clutter.ActorAlign.CENTER}));
        }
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
        const setas = {
            [Clutter.KEY_Up]: St.DirectionType.UP, [Clutter.KEY_Down]: St.DirectionType.DOWN,
            [Clutter.KEY_Left]: St.DirectionType.LEFT, [Clutter.KEY_Right]: St.DirectionType.RIGHT,
        };
        const foco = global.stage.get_key_focus();
        if (k in setas && (foco !== this._busca.clutter_text || k === Clutter.KEY_Down)) {
            this._conteudo.navigate_focus(foco === this._busca.clutter_text ? null : foco, setas[k], false);
            const atual = global.stage.get_key_focus();
            if (atual && this._conteudo.contains(atual))
                this._rolarAte(atual);
            return Clutter.EVENT_STOP;
        }
        // Digitar em qualquer lugar vai para a busca
        if (foco !== this._busca.clutter_text && ev.get_key_unicode() > ' ') {
            this._busca.grab_key_focus();
            this._busca.clutter_text.event(ev, false);
            return Clutter.EVENT_STOP;
        }
        return Clutter.EVENT_PROPAGATE;
    }

    _rolarAte(ator) {
        const adj = this._rolagem.get_vadjustment();
        const [, y] = ator.get_transformed_position();
        const [, topo] = this._rolagem.get_transformed_position();
        const rel = y - topo;
        if (rel < 0)
            adj.value += rel - 20;
        else if (rel + ator.height > this._rolagem.height)
            adj.value += rel + ator.height - this._rolagem.height + 20;
    }

    get aberto() {
        return this.actor.visible;
    }

    abrir() {
        if (this.aberto)
            return;
        if (Main.overview.visible)
            Main.overview.hide();
        this._busca.set_text('');
        if (this._sujo || this._resultados)
            this._montar();
        this._rolagem.get_vadjustment().value = 0;
        this.actor.show();
        this.actor.opacity = 0;
        this.actor.set_pivot_point(0.5, 0.5);
        this.actor.scale_x = this.actor.scale_y = 1.04;
        this.actor.ease({opacity: 255, scale_x: 1, scale_y: 1, duration: DURACAO,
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
        this._rotuloDica?.hide();
        this.actor.ease({opacity: 0, scale_x: 1.04, scale_y: 1.04, duration: DURACAO,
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
        this._favoritos.disconnectObject(this);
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
