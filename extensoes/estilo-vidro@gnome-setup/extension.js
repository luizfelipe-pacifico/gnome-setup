// DMN (estilo Vidro por dentro): visual de vidro transparente com a cor principal tirada do papel de parede (como
// no Windows), central de controle em cartões, relógio grande na área de trabalho, hora no canto
// da barra e a música tocando no meio dela. Ligada e desligada pelo app Aparência.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {CorAutomatica} from './cor.js';
import {CentralDeControle} from './central.js';
import {Barra, RelogioGrande} from './mesa.js';
import {MenusDaBarra} from './menus.js';
import {TelaDeApps} from './lancador.js';
import {css} from './tema.js';

const CACHE = `${GLib.get_user_cache_dir()}/estilo-vidro`;

export default class EstiloVidro extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._tema = null;
        this._cor = new CorAutomatica(this._settings, (cor, escuro) => this._aplicarTema(cor, escuro));
        // Aplica já com a última cor (sem esperar ler o papel de parede) e depois confere
        this._aplicarTema(this._cor.cor, this._cor.escuro);
        this._cor.atualizar();

        this._central = new CentralDeControle();
        this._barra = new Barra();
        this._menus = new MenusDaBarra();
        this._apps = new TelaDeApps();
        this._settings.connectObject('changed::relogio', () => this._syncRelogio(), this);
        this._syncRelogio();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._relogio?.destroy();
        this._apps?.destroy();
        this._menus?.destroy();
        this._barra?.destroy();
        this._central?.destroy();
        this._cor?.destroy();
        this._removerTema();
        this._relogio = this._apps = this._menus = this._barra = this._central = this._cor = this._settings = null;
    }

    _syncRelogio() {
        const quer = this._settings.get_boolean('relogio');
        if (quer && !this._relogio)
            this._relogio = new RelogioGrande();
        else if (!quer && this._relogio) {
            this._relogio.destroy();
            this._relogio = null;
        }
    }

    // O CSS com a cor vai num arquivo com nome novo a cada cor: o St não relê um arquivo já carregado
    _aplicarTema(cor, escuro) {
        const nome = `vidro-${escuro ? 'escuro' : 'claro'}-${cor.slice(1)}.css`;
        const arquivo = Gio.File.new_for_path(`${CACHE}/${nome}`);
        if (this._tema?.get_path() === arquivo.get_path())
            return;
        GLib.mkdir_with_parents(CACHE, 0o755);
        try {
            arquivo.replace_contents(new TextEncoder().encode(css(cor, escuro)), null, false,
                Gio.FileCreateFlags.REPLACE_DESTINATION, null);
        } catch (e) {
            console.error(`estilo-vidro: não deu para gravar o tema: ${e.message}`);
            return;
        }
        try {
            St.ThemeContext.get_for_stage(global.stage).get_theme().load_stylesheet(arquivo);
        } catch (e) {
            console.error(`estilo-vidro: tema com erro: ${e.message}`);
            return;
        }
        this._removerTema(arquivo);
        this._tema = arquivo;
    }

    _removerTema(manter = null) {
        if (!this._tema)
            return;
        St.ThemeContext.get_for_stage(global.stage).get_theme().unload_stylesheet(this._tema);
        // Apaga o arquivo da cor antiga: a pasta guarda só o tema em uso
        if (!manter || manter.get_path() !== this._tema.get_path()) {
            try {
                this._tema.delete(null);
            } catch {}
        }
        this._tema = null;
    }
}
