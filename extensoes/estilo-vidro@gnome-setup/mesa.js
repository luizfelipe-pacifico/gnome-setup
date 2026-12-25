// Relógio grande no meio da área de trabalho (dia da semana, hora e data) e a barra de cima:
// hora no canto direito e, no meio, a pílula com a música que está tocando.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {MprisSource} from 'resource:///org/gnome/shell/ui/mpris.js';

import {T} from './textos.js';

export class RelogioGrande {
    constructor() {
        this.actor = new St.BoxLayout({
            style_class: 'vidro-relogio',
            orientation: Clutter.Orientation.VERTICAL,
            x_align: Clutter.ActorAlign.CENTER,
        });
        const centro = {x_align: Clutter.ActorAlign.CENTER};
        this.actor.add_child(this._semana = new St.Label({style_class: 'vidro-relogio-semana', ...centro}));
        this.actor.add_child(this._hora = new St.Label({style_class: 'vidro-relogio-hora', ...centro}));
        this.actor.add_child(this._data = new St.Label({style_class: 'vidro-relogio-data', ...centro}));
        // Texto grande sem reticências: o espaçamento entre letras confunde a medida do St
        for (const l of [this._semana, this._hora, this._data])
            l.clutter_text.ellipsize = Pango.EllipsizeMode.NONE;
        // Fica sobre o papel de parede, atrás das janelas e dos ícones
        Main.layoutManager._backgroundGroup.add_child(this.actor);
        // Sem isto, ao sair da sessão o relógio continuava se reposicionando com a barra já
        // destruída e enchia o log sem parar
        this.actor.connectObject('notify::width', () => this._posicionar(),
            'destroy', () => (this._fim = true), this);
        Main.layoutManager.connectObject('monitors-changed', () => this._posicionar(), this);
        this._atualizar();
    }

    _atualizar() {
        const agora = GLib.DateTime.new_now_local();
        this._semana.text = agora.format('%A').toUpperCase();
        this._hora.text = agora.format('%H:%M');
        this._data.text = agora.format(T.data);
        // Acorda só na virada do minuto
        this._timer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 60 - agora.get_second(), () => {
            this._atualizar();
            return GLib.SOURCE_REMOVE;
        });
    }

    _posicionar() {
        const m = Main.layoutManager.primaryMonitor;
        if (this._fim || !m)
            return;
        // Altura da barra fixa (30 px no Vidro): não depende da barra existir ainda
        this.actor.set_position(Math.round(m.x + (m.width - this.actor.width) / 2),
            Math.round(m.y + 30 + m.height * 0.05));
    }

    destroy() {
        this._fim = true;
        GLib.source_remove(this._timer);
        Main.layoutManager.disconnectObject(this);
        this.actor.disconnectObject(this);
        this.actor.destroy();
    }
}

/** Pílula no meio da barra com a música/vídeo que está tocando (some quando nada toca). */
class PilulaMusica {
    constructor() {
        this.actor = new St.Button({style_class: 'vidro-pilula', visible: false,
            y_align: Clutter.ActorAlign.CENTER, can_focus: true});
        const box = new St.BoxLayout({style_class: 'vidro-pilula-box'});
        this.actor.set_child(box);
        this._capa = new St.Bin({style_class: 'vidro-pilula-capa', y_align: Clutter.ActorAlign.CENTER,
            child: this._capaIcone = new St.Icon({icon_name: 'audio-x-generic-symbolic', icon_size: 12})});
        box.add_child(this._capa);
        const textos = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL,
            y_align: Clutter.ActorAlign.CENTER});
        textos.add_child(this._titulo = new St.Label({style_class: 'vidro-pilula-titulo'}));
        textos.add_child(this._artista = new St.Label({style_class: 'vidro-pilula-artista'}));
        for (const l of [this._titulo, this._artista])
            l.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        box.add_child(textos);
        box.add_child(this._onda = new St.Icon({style_class: 'vidro-pilula-onda', icon_size: 14,
            icon_name: 'audio-volume-high-symbolic', y_align: Clutter.ActorAlign.CENTER}));
        this.actor.connect('clicked', () => this._player?.playPause());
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
            player?.connectObject('changed', () => this._escolher(), this);
        }
        const p = this._player;
        this.actor.visible = !!p && !!p.trackTitle;
        if (!this.actor.visible)
            return;
        this._titulo.text = p.trackTitle;
        this._artista.text = p.trackArtists?.join(', ') ?? '';
        this._artista.visible = !!this._artista.text;
        if (p.trackCoverUrl) {
            this._capa.set_style(`background-image: url("${p.trackCoverUrl}"); background-size: cover;`);
            this._capaIcone.hide();
        } else {
            this._capa.set_style(null);
            this._capaIcone.show();
        }
        this._onda.icon_name = p.status === 'Playing' ? 'audio-volume-high-symbolic' : 'media-playback-pause-symbolic';
    }

    destroy() {
        this._player?.disconnectObject(this);
        this._fonte.disconnectObject(this);
        this.actor.destroy();
    }
}

export class Barra {
    constructor() {
        // Hora vai para o canto direito, depois dos ícones de status
        this._relogio = Main.panel.statusArea.dateMenu.container;
        this._pai = this._relogio.get_parent();
        this._indice = this._pai.get_children().indexOf(this._relogio);
        this._pai.remove_child(this._relogio);
        Main.panel._rightBox.add_child(this._relogio);
        Main.panel.add_style_class_name('vidro-barra');

        this._pilula = new PilulaMusica();
        Main.panel._centerBox.add_child(this._pilula.actor);
    }

    destroy() {
        this._pilula.destroy();
        Main.panel.remove_style_class_name('vidro-barra');
        Main.panel._rightBox.remove_child(this._relogio);
        this._pai.insert_child_at_index(this._relogio, Math.max(0, this._indice));
    }
}
