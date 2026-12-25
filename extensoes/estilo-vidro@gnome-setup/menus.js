// Menus à esquerda da barra, como no Mac: o nome do app em foco (em negrito) e Arquivo, Editar,
// Visualizar, Ir, Janela e Ajuda. O menu Kiwi (pé do GNOME) faz o papel do menu Apple.
// Sem janela em foco o primeiro menu é "Arquivos", como o Finder na mesa do Mac.
// Os comandos de app (Copiar, Salvar, Nova janela...) mandam o atalho de teclado para a janela em
// foco, que é o equivalente real no Linux: funciona em qualquer app, inclusive os instalados depois.
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {M} from './textos.js';

const ARQUIVOS = 'org.gnome.Nautilus';
const K = Clutter;

let teclado = null;

/** Manda um atalho (ex.: [K.KEY_Control_L, K.KEY_c]) para a janela em foco, depois que o menu fecha. */
function atalho(teclas) {
    teclado ??= Clutter.get_default_backend().get_default_seat()
        .create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
    // O menu segura o teclado enquanto está aberto: espera ele soltar e a janela voltar ao foco
    GLib.timeout_add(GLib.PRIORITY_DEFAULT, 120, () => {
        let t = GLib.get_monotonic_time();
        for (const k of teclas)
            teclado.notify_keyval(t++, k, Clutter.KeyState.PRESSED);
        for (const k of [...teclas].reverse())
            teclado.notify_keyval(t++, k, Clutter.KeyState.RELEASED);
        return GLib.SOURCE_REMOVE;
    });
}

const ctrl = k => [K.KEY_Control_L, k];
const ctrlShift = k => [K.KEY_Control_L, K.KEY_Shift_L, k];

function abrirUri(uri) {
    try {
        Gio.AppInfo.launch_default_for_uri(uri, global.create_app_launch_context(0, -1));
    } catch (e) {
        Main.notifyError(M.naoAbriu, e.message);
    }
}

function abrirPasta(especial) {
    const caminho = especial === null ? GLib.get_home_dir() : GLib.get_user_special_dir(especial);
    if (caminho)
        abrirUri(Gio.File.new_for_path(caminho).get_uri());
}

function abrirApp(id, ...args) {
    const app = Shell.AppSystem.get_default().lookup_app(`${id}.desktop`);
    if (app && args.length === 0)
        return app.open_new_window(-1);
    try {
        GLib.spawn_async(null, [id === ARQUIVOS ? 'nautilus' : id, ...args], null,
            GLib.SpawnFlags.SEARCH_PATH, null);
    } catch (e) {
        Main.notifyError(M.naoAbriu, e.message);
    }
}

const janela = () => global.display.focus_window;

function lado(esquerda) {
    const w = janela();
    if (!w)
        return;
    const area = w.get_work_area_current_monitor();
    w.unmaximize?.(Meta.MaximizeFlags.BOTH);
    const largura = Math.floor(area.width / 2);
    w.move_resize_frame(true, esquerda ? area.x : area.x + largura, area.y, largura, area.height);
}

function centralizar() {
    const w = janela();
    if (!w)
        return;
    const area = w.get_work_area_current_monitor();
    const r = w.get_frame_rect();
    w.move_frame(true, area.x + Math.round((area.width - r.width) / 2),
        area.y + Math.round((area.height - r.height) / 2));
}

function alternarMaximizar() {
    const w = janela();
    if (!w)
        return;
    const maximizada = w.is_maximized?.() ?? w.get_maximized() === Meta.MaximizeFlags.BOTH;
    if (maximizada)
        w.unmaximize(Meta.MaximizeFlags.BOTH);
    else
        w.maximize(Meta.MaximizeFlags.BOTH);
}

function janelasDoApp(app) {
    return app?.get_windows().filter(w => !w.skip_taskbar) ?? [];
}

/** Um menu da barra: nome + itens que são remontados toda vez que abre (dependem do app em foco). */
const MenuBarra = class {
    constructor(nome, montar, negrito = false) {
        this.botao = new PanelMenu.Button(0.0, `vidro-menu-${nome}`);
        this.botao.add_style_class_name('vidro-menu');
        this.rotulo = new St.Label({text: nome, y_align: Clutter.ActorAlign.CENTER,
            style_class: negrito ? 'vidro-menu-rotulo vidro-menu-app' : 'vidro-menu-rotulo'});
        this.botao.add_child(this.rotulo);
        this.botao.menu.actor.add_style_class_name('vidro-menu-lista');
        this._montar = montar;
        this.botao.menu.connect('open-state-changed', (_m, aberto) => {
            if (aberto)
                this._remontar();
        });
        this._remontar();
    }

    _remontar() {
        const menu = this.botao.menu;
        menu.removeAll();
        for (const item of this._montar()) {
            if (item === '-') {
                menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
                continue;
            }
            const [texto, acao, tecla, ativo = true] = item;
            const linha = new PopupMenu.PopupMenuItem(texto);
            if (tecla) {
                linha.add_child(new St.Label({text: tecla, x_expand: true,
                    x_align: Clutter.ActorAlign.END, style_class: 'vidro-menu-atalho'}));
            }
            linha.setSensitive(ativo);
            linha.connect('activate', () => acao());
            menu.addMenuItem(linha);
        }
    }

    destroy() {
        this.botao.destroy();
    }
};

export class MenusDaBarra {
    constructor() {
        this._rastreador = Shell.WindowTracker.get_default();
        const app = () => this._rastreador.focus_app;
        const nomeApp = () => app()?.get_name() ?? M.arquivos;
        const temJanela = () => !!janela();
        // Sem janela em foco, os comandos de arquivo valem para o Arquivos (como o Finder)
        const ouArquivos = (teclas, semJanela) => () => (temJanela() ? atalho(teclas) : semJanela());

        this._menus = [
            new MenuBarra(nomeApp(), () => [
                [M.sobre(nomeApp()), () => {
                    const id = app()?.get_id()?.replace(/\.desktop$/, '');
                    abrirApp('gnome-software', ...(id ? [`--details=${id}`] : []));
                }],
                '-',
                [M.ajustesApp, () => atalho(ctrl(K.KEY_comma)), 'Ctrl+,', temJanela()],
                '-',
                [M.ocultar(nomeApp()), () => janelasDoApp(app()).forEach(w => w.minimize()), 'Super+H', !!app()],
                [M.ocultarOutros, () => {
                    for (const a of Shell.AppSystem.get_default().get_running()) {
                        if (a !== app())
                            janelasDoApp(a).forEach(w => w.minimize());
                    }
                }],
                [M.mostrarTudo, () => {
                    for (const a of Shell.AppSystem.get_default().get_running())
                        janelasDoApp(a).forEach(w => w.unminimize());
                }],
                '-',
                [M.encerrar(nomeApp()), () => app()?.request_quit(), 'Ctrl+Q', !!app()],
            ], true),
            new MenuBarra(M.arquivo, () => [
                [M.novaJanela, ouArquivos(ctrl(K.KEY_n), () => abrirApp(ARQUIVOS)), 'Ctrl+N'],
                [M.novaAba, () => atalho(ctrl(K.KEY_t)), 'Ctrl+T', temJanela()],
                [M.abrir, () => atalho(ctrl(K.KEY_o)), 'Ctrl+O', temJanela()],
                '-',
                [M.salvar, () => atalho(ctrl(K.KEY_s)), 'Ctrl+S', temJanela()],
                [M.salvarComo, () => atalho(ctrlShift(K.KEY_s)), 'Ctrl+Shift+S', temJanela()],
                [M.imprimir, () => atalho(ctrl(K.KEY_p)), 'Ctrl+P', temJanela()],
                '-',
                [M.fecharJanela, () => janela()?.delete(global.get_current_time()), 'Ctrl+W', temJanela()],
            ]),
            new MenuBarra(M.editar, () => [
                [M.desfazer, () => atalho(ctrl(K.KEY_z)), 'Ctrl+Z', temJanela()],
                [M.refazer, () => atalho(ctrlShift(K.KEY_z)), 'Ctrl+Shift+Z', temJanela()],
                '-',
                [M.recortar, () => atalho(ctrl(K.KEY_x)), 'Ctrl+X', temJanela()],
                [M.copiar, () => atalho(ctrl(K.KEY_c)), 'Ctrl+C', temJanela()],
                [M.colar, () => atalho(ctrl(K.KEY_v)), 'Ctrl+V', temJanela()],
                [M.selecionarTudo, () => atalho(ctrl(K.KEY_a)), 'Ctrl+A', temJanela()],
                '-',
                [M.buscar, () => atalho(ctrl(K.KEY_f)), 'Ctrl+F', temJanela()],
                [M.emoji, () => atalho(ctrl(K.KEY_period)), 'Ctrl+.', temJanela()],
            ]),
            new MenuBarra(M.visualizar, () => [
                [M.telaCheia, () => {
                    const w = janela();
                    if (w?.is_fullscreen())
                        w.unmake_fullscreen();
                    else
                        w?.make_fullscreen();
                }, 'F11', temJanela()],
                '-',
                [M.aumentar, () => atalho(ctrl(K.KEY_plus)), 'Ctrl++', temJanela()],
                [M.diminuir, () => atalho(ctrl(K.KEY_minus)), 'Ctrl+−', temJanela()],
                [M.tamanhoReal, () => atalho(ctrl(K.KEY_0)), 'Ctrl+0', temJanela()],
                '-',
                [M.todasJanelas, () => Main.overview.show(), 'Super'],
                [M.todosApps, () => Main.overview.showApps(), 'Super+A'],
            ]),
            new MenuBarra(M.ir, () => [
                [M.recentes, () => abrirUri('recent:///')],
                [M.documentos, () => abrirPasta(GLib.UserDirectory.DIRECTORY_DOCUMENTS)],
                [M.mesa, () => abrirPasta(GLib.UserDirectory.DIRECTORY_DESKTOP)],
                [M.downloads, () => abrirPasta(GLib.UserDirectory.DIRECTORY_DOWNLOAD)],
                [M.inicio, () => abrirPasta(null)],
                '-',
                [M.computador, () => abrirApp(ARQUIVOS, 'other-locations:///')],
                [M.rede, () => abrirApp(ARQUIVOS, 'network:///')],
                [M.lixeira, () => abrirUri('trash:///')],
                [M.aplicativos, () => Main.overview.showApps()],
                '-',
                [M.conectarServidor, () => abrirApp(ARQUIVOS, 'other-locations:///')],
            ]),
            new MenuBarra(M.janela, () => {
                const w = janela();
                const lista = janelasDoApp(app()).map(j => [`${j === w ? '✓  ' : '    '}${j.get_title() ?? ''}`,
                    () => Main.activateWindow(j)]);
                return [
                    [M.minimizar, () => w?.minimize(), 'Super+H', !!w],
                    [M.maximizar, alternarMaximizar, 'Super+↑', !!w],
                    '-',
                    [M.ladoEsquerdo, () => lado(true), 'Super+←', !!w],
                    [M.ladoDireito, () => lado(false), 'Super+→', !!w],
                    [M.centralizar, centralizar, null, !!w],
                    '-',
                    [M.trazerTodas, () => janelasDoApp(app()).forEach(j => Main.activateWindow(j)), null, !!app()],
                    ...(lista.length ? ['-', ...lista] : []),
                ];
            }),
            new MenuBarra(M.ajuda, () => [
                [M.ajudaDo(nomeApp()), () => atalho([K.KEY_F1]), 'F1', temJanela()],
                [M.ajudaGnome, () => abrirApp('yelp')],
            ]),
        ];

        // Logo depois do menu Kiwi (ou das Atividades, se ele não estiver ligado)
        this._menus.forEach((m, i) => Main.panel.addToStatusArea(`vidro-menu-${i}`, m.botao,
            Main.panel._leftBox.get_n_children(), 'left'));
        this._rastreador.connectObject('notify::focus-app', () => {
            this._menus[0].rotulo.text = nomeApp();
        }, this);
    }

    destroy() {
        this._rastreador.disconnectObject(this);
        this._menus.forEach(m => m.destroy());
        this._menus = null;
    }
}
