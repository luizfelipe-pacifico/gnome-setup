// Textos no idioma do sistema: português se o GNOME estiver em português, senão inglês
import GLib from 'gi://GLib';

const PT = GLib.get_language_names()[0].startsWith('pt');

export const T = PT ? {
    ligado: 'Ligado', desligado: 'Desligado', ligada: 'Ligada', desligada: 'Desligada',
    nadaTocando: 'Nada tocando', musica: 'Música e vídeos', economia: 'Economia de energia',
    tela: 'Tela', som: 'Som', fones: 'Fones', bateria: 'Bateria', carregando: 'Carregando',
    carregada: 'Carregada', naTomada: 'Na tomada', naBateria: 'Na bateria',
    restante: (h, m) => `${h} h ${m} min restantes`, data: '%-d de %B de %Y',
} : {
    ligado: 'On', desligado: 'Off', ligada: 'On', desligada: 'Off',
    nadaTocando: 'Not Playing', musica: 'Music and videos', economia: 'Energy Saver',
    tela: 'Display', som: 'Sound', fones: 'Headphones', bateria: 'Battery', carregando: 'Charging',
    carregada: 'Fully charged', naTomada: 'Plugged in', naBateria: 'On battery',
    restante: (h, m) => `${h} h ${m} min left`, data: '%-d %B %Y',
};
