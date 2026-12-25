// A janela do Vicinae é Wayland nativa e não tem como pedir "fora da barra de tarefas", então
// o dock (e o dash da visão geral) a mostravam como app aberto a cada Super+Espaço. O dock monta
// a lista de abertos por AppSystem.get_running(): aqui ela passa a vir sem os apps de busca.
import Shell from 'gi://Shell';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const ESCONDIDOS = ['vicinae.desktop'];

export default class BuscaForaDoDock extends Extension {
    enable() {
        const proto = Shell.AppSystem.prototype;
        this._original = proto.get_running;
        const original = this._original;
        proto.get_running = function () {
            return original.call(this).filter(app => !ESCONDIDOS.includes(app.get_id()));
        };
    }

    disable() {
        Shell.AppSystem.prototype.get_running = this._original;
        this._original = null;
    }
}
