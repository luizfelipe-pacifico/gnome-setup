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

// Menus da barra, com os nomes do Mac em português (Finder: Arquivo, Editar, Visualizar, Ir, Janela, Ajuda)
export const M = PT ? {
    arquivos: 'Arquivos', naoAbriu: 'Não deu para abrir',
    sobre: a => `Sobre o ${a}`, ajustesApp: 'Ajustes…', ocultar: a => `Ocultar ${a}`,
    ocultarOutros: 'Ocultar os outros', mostrarTudo: 'Mostrar tudo', encerrar: a => `Encerrar ${a}`,
    arquivo: 'Arquivo', novaJanela: 'Nova janela', novaAba: 'Nova aba', abrir: 'Abrir…', salvar: 'Salvar',
    salvarComo: 'Salvar como…', imprimir: 'Imprimir…', fecharJanela: 'Fechar janela',
    editar: 'Editar', desfazer: 'Desfazer', refazer: 'Refazer', recortar: 'Recortar', copiar: 'Copiar',
    colar: 'Colar', selecionarTudo: 'Selecionar tudo', buscar: 'Buscar…', emoji: 'Emoji e símbolos',
    visualizar: 'Visualizar', telaCheia: 'Entrar/sair da tela cheia', aumentar: 'Aumentar',
    diminuir: 'Diminuir', tamanhoReal: 'Tamanho real', todasJanelas: 'Mostrar todas as janelas',
    todosApps: 'Mostrar aplicativos',
    ir: 'Ir', recentes: 'Recentes', documentos: 'Documentos', mesa: 'Mesa', downloads: 'Downloads',
    inicio: 'Início', computador: 'Computador', rede: 'Rede', lixeira: 'Lixeira', aplicativos: 'Aplicativos',
    conectarServidor: 'Conectar ao servidor…',
    janela: 'Janela', minimizar: 'Minimizar', maximizar: 'Zoom', ladoEsquerdo: 'Mover para a esquerda',
    ladoDireito: 'Mover para a direita', centralizar: 'Centralizar', trazerTodas: 'Trazer todas para a frente',
    ajuda: 'Ajuda', ajudaDo: a => `Ajuda do ${a}`, ajudaGnome: 'Ajuda do GNOME',
} : {
    arquivos: 'Files', naoAbriu: 'Could not open',
    sobre: a => `About ${a}`, ajustesApp: 'Settings…', ocultar: a => `Hide ${a}`,
    ocultarOutros: 'Hide Others', mostrarTudo: 'Show All', encerrar: a => `Quit ${a}`,
    arquivo: 'File', novaJanela: 'New Window', novaAba: 'New Tab', abrir: 'Open…', salvar: 'Save',
    salvarComo: 'Save As…', imprimir: 'Print…', fecharJanela: 'Close Window',
    editar: 'Edit', desfazer: 'Undo', refazer: 'Redo', recortar: 'Cut', copiar: 'Copy',
    colar: 'Paste', selecionarTudo: 'Select All', buscar: 'Find…', emoji: 'Emoji & Symbols',
    visualizar: 'View', telaCheia: 'Toggle Full Screen', aumentar: 'Zoom In',
    diminuir: 'Zoom Out', tamanhoReal: 'Actual Size', todasJanelas: 'Show All Windows',
    todosApps: 'Show Applications',
    ir: 'Go', recentes: 'Recents', documentos: 'Documents', mesa: 'Desktop', downloads: 'Downloads',
    inicio: 'Home', computador: 'Computer', rede: 'Network', lixeira: 'Trash', aplicativos: 'Applications',
    conectarServidor: 'Connect to Server…',
    janela: 'Window', minimizar: 'Minimize', maximizar: 'Zoom', ladoEsquerdo: 'Move to Left',
    ladoDireito: 'Move to Right', centralizar: 'Center', trazerTodas: 'Bring All to Front',
    ajuda: 'Help', ajudaDo: a => `${a} Help`, ajudaGnome: 'GNOME Help',
};

// Tela de apps
export const L = PT ? {
    buscar: 'Buscar apps', fixados: 'Fixados', todos: 'Todos os apps', resultados: 'Resultados',
    nada: t => `Nenhum app encontrado para “${t}”`, pastas: 'Pastas', configuracoes: 'Configurações',
    desligar: 'Desligar',
} : {
    buscar: 'Search apps', fixados: 'Pinned', todos: 'All apps', resultados: 'Results',
    nada: t => `No apps found for “${t}”`, pastas: 'Folders', configuracoes: 'Settings',
    desligar: 'Power off',
};
