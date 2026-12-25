// O visual inteiro sai de poucos padrões tirados da central de controle da referência:
//   vidro escuro bem transparente + borda fina clara, cartões um pouco mais claros por dentro,
//   cantos bem redondos (painel 26, cartão 18), bolinhas coloridas de 34 px com ícone branco,
//   títulos em negrito pequeno com o estado em cinza embaixo, e controles deslizantes grossos
//   na cor principal com a bolinha branca grande. Daqui vale para barra, dock, calendário,
//   notificações, menus, avisos de volume e trocador de janelas.
import {clarear, corDoTexto, rgba} from './cor.js';

export function tokens(cor, escuro) {
    return escuro ? {
        cor, sobreCor: corDoTexto(cor),
        vidro: 'rgba(20, 20, 24, 0.46)', vidroDock: 'rgba(20, 20, 24, 0.26)', vidroForte: 'rgba(22, 22, 26, 0.72)',
        borda: 'rgba(255, 255, 255, 0.11)',
        cartao: 'rgba(255, 255, 255, 0.075)', cartaoHover: 'rgba(255, 255, 255, 0.12)',
        cartaoAtivo: 'rgba(255, 255, 255, 0.17)',
        texto: '#ffffff', texto2: 'rgba(255, 255, 255, 0.55)', texto3: 'rgba(255, 255, 255, 0.35)',
        cinza: 'rgba(255, 255, 255, 0.16)', trilho: 'rgba(255, 255, 255, 0.14)',
        sombra: 'rgba(0, 0, 0, 0.45)',
    } : {
        cor, sobreCor: corDoTexto(cor),
        vidro: 'rgba(250, 250, 252, 0.52)', vidroDock: 'rgba(250, 250, 252, 0.30)', vidroForte: 'rgba(250, 250, 252, 0.80)',
        borda: 'rgba(255, 255, 255, 0.55)',
        cartao: 'rgba(255, 255, 255, 0.50)', cartaoHover: 'rgba(255, 255, 255, 0.68)',
        cartaoAtivo: 'rgba(255, 255, 255, 0.85)',
        texto: '#1b1b1d', texto2: 'rgba(0, 0, 0, 0.52)', texto3: 'rgba(0, 0, 0, 0.32)',
        cinza: 'rgba(0, 0, 0, 0.10)', trilho: 'rgba(0, 0, 0, 0.10)',
        sombra: 'rgba(0, 0, 0, 0.20)',
    };
}

export function css(cor, escuro) {
    const t = tokens(cor, escuro);
    const fonte = '"Inter Variable", "Inter", sans-serif';
    const corHover = clarear(cor, escuro ? 0.12 : -0.08);
    // A cor do papel de parede como texto/traço solto sobre o vidro: clareada no escuro, escurecida no claro
    const corLegivel = escuro ? clarear(cor, 0.3) : clarear(cor, -0.15);
    return `
/* ===== Barra de cima: totalmente transparente, mesclada com o papel de parede; hora no canto ===== */
#panel.vidro-barra { background-color: transparent !important; background-gradient-direction: none;
  box-shadow: none; font-family: ${fonte}; font-weight: 500; height: 30px; }
#panel.vidro-barra .panel-button { color: #ffffff; font-weight: 500; border-radius: 8px;
  -natural-hpadding: 10px; -minimum-hpadding: 6px; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.55);
  icon-shadow: 0 1px 3px rgba(0, 0, 0, 0.55); }
#panel.vidro-barra .panel-button:hover { background-color: rgba(255, 255, 255, 0.14); }
#panel.vidro-barra .panel-button:active, #panel.vidro-barra .panel-button:checked,
#panel.vidro-barra .panel-button:focus { background-color: rgba(255, 255, 255, 0.22); box-shadow: none; }
#panel.vidro-barra .clock { font-feature-settings: "tnum"; }
#panel.vidro-barra .panel-status-indicators-box { spacing: 10px; }

/* Menus do Mac à esquerda (nome do app em negrito, depois Arquivo, Editar...) */
#panel.vidro-barra .vidro-menu { -natural-hpadding: 9px; -minimum-hpadding: 5px; }
.vidro-menu-rotulo { font-size: 13px; font-weight: 500; }
.vidro-menu-app { font-weight: 800; }
.vidro-menu-lista { min-width: 230px; }
.vidro-menu-lista .popup-menu-item { padding: 5px 12px; font-size: 13px; }
.vidro-menu-atalho { color: ${t.texto3}; font-size: 12px; padding-left: 24px; }
.vidro-menu-lista .popup-menu-item:hover .vidro-menu-atalho { color: ${t.texto2}; }

/* Pílula da música pendurada no topo, no meio: capa, título e artista e a onda na cor principal */
.vidro-pilula { background-color: ${t.vidroForte}; border-radius: 17px; padding: 5px 18px 5px 5px;
  border: 1px solid ${t.borda}; color: ${t.texto}; min-width: 380px; font-family: ${fonte};
  box-shadow: 0 8px 26px ${t.sombra}; }
.vidro-pilula:hover { background-color: ${escuro ? 'rgba(40, 40, 46, 0.85)' : 'rgba(255, 255, 255, 0.9)'}; }
.vidro-pilula-box { spacing: 12px; }
.vidro-pilula-capa { width: 44px; height: 44px; border-radius: 12px; background-color: ${cor};
  color: ${t.sobreCor}; }
.vidro-pilula-titulo { font-size: 14px; font-weight: 700; max-width: 360px; }
.vidro-pilula-artista { font-size: 12px; font-weight: 500; color: ${t.texto2}; max-width: 360px; padding-top: 1px; }
.vidro-pilula-onda { color: ${corLegivel}; margin-left: 22px; }

/* ===== Central de controle ===== */
.quick-settings.vidro-central-menu { background-color: ${t.vidro}; border: 1px solid ${t.borda};
  border-radius: 26px; padding: 12px; box-shadow: 0 12px 40px ${t.sombra}; color: ${t.texto};
  font-family: ${fonte}; width: 380px; }
.vidro-central-menu .quick-settings-grid { spacing-rows: 10px; spacing-columns: 10px; }
.vidro-central { spacing: 10px; }
.vidro-central-topo { spacing: 10px; }
.vidro-coluna { spacing: 10px; }
.vidro-blocos { spacing: 10px; }

.vidro-cartao { background-color: ${t.cartao}; border-radius: 18px; color: ${t.texto}; }
.vidro-conexoes { padding: 6px; spacing: 2px; }

.vidro-linha { border-radius: 13px; padding: 7px 6px; color: ${t.texto}; }
.vidro-linha:hover, .vidro-economia:hover, .vidro-bloco:hover { background-color: ${t.cartaoHover}; }
.vidro-linha:active, .vidro-economia:active, .vidro-bloco:active { background-color: ${t.cartaoAtivo}; }
.vidro-linha-box { spacing: 10px; }
.vidro-linha-textos { spacing: 1px; }
.vidro-titulo { font-size: 12.5px; font-weight: 700; color: ${t.texto}; }
.vidro-subtitulo { font-size: 10.5px; font-weight: 500; color: ${t.texto2}; }
.vidro-seta { icon-size: 12px; color: ${t.texto3}; }

/* Bolinhas: na cor principal quando ligado, cinza quando desligado; bateria sempre verde */
.vidro-circulo { width: 34px; height: 34px; border-radius: 99px; background-color: ${t.cinza};
  color: ${t.texto}; }
.vidro-circulo:hover { background-color: ${t.cartaoAtivo}; }
.vidro-circulo.vidro-destaque:checked { background-color: ${cor}; color: ${t.sobreCor}; }
.vidro-circulo.vidro-destaque:checked:hover { background-color: ${corHover}; }
.vidro-circulo.vidro-verde:checked { background-color: #30c552; color: #fff; }
.vidro-circulo.vidro-cinza:checked { background-color: ${cor}; color: ${t.sobreCor}; }
.vidro-circulo-icone { icon-size: 16px; }

/* Música */
.vidro-musica { padding: 10px; spacing: 8px; min-height: 86px; }
.vidro-musica-topo { spacing: 9px; }
.vidro-musica-textos { spacing: 1px; }
.vidro-capa { width: 38px; height: 38px; border-radius: 9px; background-color: ${cor};
  color: ${t.sobreCor}; }
.vidro-musica-botoes { spacing: 14px; }
.vidro-musica-botao { width: 30px; height: 26px; border-radius: 8px; color: ${t.texto}; }
.vidro-musica-botao:hover { background-color: ${t.cartaoHover}; }
.vidro-musica-botao.principal { background-color: ${t.cartaoHover}; }
.vidro-musica-botao.principal:hover { background-color: ${t.cartaoAtivo}; }
.vidro-musica-botao:insensitive { color: ${t.texto3}; }

/* Blocos pequenos */
.vidro-bloco { padding: 10px 4px; min-height: 52px; }
.vidro-bloco-box { spacing: 5px; }
.vidro-bloco-icone { icon-size: 16px; color: ${t.texto}; }
.vidro-bloco-titulo { font-size: 10px; font-weight: 700; color: ${t.texto}; text-align: center; }
.vidro-bloco:checked { background-color: ${rgba(cor, escuro ? 0.32 : 0.25)}; }
.vidro-bloco:checked .vidro-bloco-icone { color: ${escuro ? clarear(cor, 0.35) : clarear(cor, -0.2)}; }

/* Economia de energia */
.vidro-economia { padding: 9px 12px 9px 9px; }
.vidro-economia .toggle-switch { width: 44px; height: 24px; background-size: 44px 24px;
  border-radius: 99px; background-color: ${t.trilho}; }
.vidro-economia .toggle-switch:checked { background-color: ${cor}; }
.vidro-economia .toggle-switch .handle, .vidro-economia .toggle-switch-handle { background-color: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3); }

/* Tela e Som: deslizante grosso */
.vidro-slider-cartao { padding: 11px 14px 13px 12px; spacing: 9px; }
.vidro-slider-topo { spacing: 6px; }
.vidro-slider-valor { border-radius: 8px; padding: 1px 4px; }
.vidro-slider-valor:hover { background-color: ${t.cartaoHover}; }
.vidro-slider-valor-box { spacing: 4px; }
.vidro-slider-linha { spacing: 12px; }
.vidro-slider-icone { width: 30px; height: 30px; border-radius: 99px; background-color: ${t.cinza};
  color: ${t.texto}; }
.vidro-slider-icone:hover { background-color: ${t.cartaoAtivo}; }
.slider.vidro-slider { height: 26px; color: #ffffff; -barlevel-height: 12px;
  -barlevel-background-color: ${t.trilho}; -barlevel-active-background-color: ${cor};
  -barlevel-overdrive-color: ${clarear(cor, -0.25)}; -slider-handle-radius: 11px; }
.slider.vidro-slider:hover { color: #ffffff; }

/* Os botões do GNOME que sobram (bateria/desligar, avião...) no mesmo vidro */
.vidro-central-menu .quick-toggle { background-color: ${t.cartao}; color: ${t.texto}; border-radius: 16px;
  box-shadow: none; min-height: 46px; }
.vidro-central-menu .quick-toggle:hover { background-color: ${t.cartaoHover}; }
.vidro-central-menu .quick-toggle:checked { background-color: ${cor}; color: ${t.sobreCor}; }
.vidro-central-menu .quick-toggle-has-menu { border-radius: 16px; }
.vidro-central-menu .quick-settings-system-item .icon-button,
.vidro-central-menu .quick-settings-system-item .power-item {
  background-color: ${t.cartao}; color: ${t.texto}; border-radius: 99px; }
.vidro-central-menu .quick-settings-system-item .icon-button:hover { background-color: ${t.cartaoHover}; }
.vidro-central-menu .slider { -barlevel-active-background-color: ${cor}; -barlevel-height: 10px; }
.quick-toggle-menu { background-color: ${t.vidroForte}; border-radius: 20px; border: 1px solid ${t.borda};
  color: ${t.texto}; }
.quick-toggle-menu .header .icon { background-color: ${cor}; color: ${t.sobreCor}; }
.quick-toggle-menu .popup-menu-item:hover { background-color: ${t.cartaoHover}; }

/* ===== Calendário, notificações e menus ===== */
.popup-menu-content, .candidate-popup-content { background-color: ${t.vidro}; border: 1px solid ${t.borda};
  border-radius: 18px; box-shadow: 0 10px 32px ${t.sombra}; color: ${t.texto}; font-family: ${fonte}; }
.popup-menu-item { border-radius: 10px; }
.popup-menu-item:hover, .popup-menu-item:focus { background-color: ${t.cartaoHover}; color: ${t.texto}; }
.popup-menu-item:checked, .popup-menu-item:active { background-color: ${cor}; color: ${t.sobreCor}; }
.popup-separator-menu-item .popup-separator-menu-item-separator { background-color: ${t.borda}; }
.datemenu-popover { border-radius: 24px; }
.datemenu-today-button, .calendar, .events-button, .weather-button, .world-clocks-button, .message {
  background-color: ${t.cartao}; border-radius: 18px; color: ${t.texto}; }
.datemenu-today-button:hover, .events-button:hover, .weather-button:hover, .world-clocks-button:hover,
.message:hover { background-color: ${t.cartaoHover}; }
.calendar .calendar-day.calendar-today, .calendar .calendar-day.calendar-today:selected {
  background-color: ${cor}; color: ${t.sobreCor}; }
.calendar .calendar-day:selected { background-color: ${t.cartaoAtivo}; color: ${t.texto}; }
.calendar .calendar-day-with-events { color: ${cor}; }
.notification-banner { background-color: ${t.vidroForte}; border: 1px solid ${t.borda};
  border-radius: 18px; color: ${t.texto}; box-shadow: 0 8px 28px ${t.sombra}; }
.message .message-header .message-source-icon { color: ${cor}; }
.toggle-switch:checked { background-color: ${cor}; }

/* ===== Avisos de volume/brilho, trocador de janelas e diálogos ===== */
.osd-window { background-color: ${t.vidroForte}; border: 1px solid ${t.borda}; border-radius: 22px;
  color: ${t.texto}; box-shadow: 0 8px 28px ${t.sombra}; }
.osd-window .level { -barlevel-height: 10px; -barlevel-background-color: ${t.trilho};
  -barlevel-active-background-color: ${cor}; }
.switcher-list, .workspace-switcher { background-color: ${t.vidroForte}; border: 1px solid ${t.borda};
  border-radius: 24px; color: ${t.texto}; }
.switcher-list .item-box:selected { background-color: ${t.cartaoAtivo}; border-radius: 16px; }
.modal-dialog { background-color: ${t.vidroForte}; border: 1px solid ${t.borda}; border-radius: 24px;
  color: ${t.texto}; }
.modal-dialog .modal-dialog-button.default, .button.default { background-color: ${cor}; color: ${t.sobreCor}; }

/* ===== Dock: vidro com cantos redondos, pontinho na cor principal ===== */
#dashtodockContainer #dash .dash-background, #dashtodockContainer.bottom #dash .dash-background {
  background-color: ${t.vidroDock}; border: 1px solid ${t.borda}; border-radius: 20px; }
#dashtodockContainer .app-well-app-running-dot, #dashtodockContainer .app-grid-running-dot {
  background-color: ${cor}; }
#dashtodockContainer .dash-item-container .app-well-app:hover .overview-icon,
#dashtodockContainer .dash-item-container .show-apps:hover .overview-icon {
  background-color: ${t.cartaoHover}; border-radius: 14px; }

/* Tela de apps e pastas */
.app-folder-dialog { background-color: ${t.vidro}; border: 1px solid ${t.borda}; border-radius: 28px; }
.search-entry { background-color: ${t.cartao}; border: 1px solid ${t.borda}; border-radius: 14px;
  color: ${t.texto}; }
.search-entry:focus { border-color: ${cor}; }
.app-well-app:focus .overview-icon, .app-well-app:selected .overview-icon { background-color: ${t.cartaoAtivo}; }

/* ===== Widgets da área de trabalho (Relógio, Calendário, Clima, Baterias, Fotos) =====
   Saem do visual de Mac (cartão branco, vermelho, laranja, céu azul) para o vidro do DMN:
   mesmo cartão da central, cor do papel de parede nos destaques e números pesados como o
   relógio grande. O tipo (StBoxLayout/StWidget) no seletor ganha do CSS da própria extensão. */
.widgets-mesa StBoxLayout.widget-mesa { background-color: ${t.vidro}; border: 1px solid ${t.borda};
  border-radius: 24px; box-shadow: 0 12px 34px ${t.sombra}; color: ${t.texto}; font-family: ${fonte};
  background-gradient-direction: none;
  -widget-tinta: ${t.texto}; -widget-mostrador: ${t.cartao}; -widget-mostrador-borda: ${t.borda};
  -widget-destaque: ${corLegivel}; -widget-trilho: ${t.trilho}; -widget-carga: ${corLegivel};
  -widget-baixa: #ff453a; }
.widgets-mesa StBoxLayout.widget-mesa:hover { background-color: ${t.vidroForte}; }
.widgets-mesa .widget-mesa-semana { color: ${corLegivel}; font-size: 12px; font-weight: 800;
  letter-spacing: 2px; }
.widgets-mesa .widget-mesa-dia { font-size: 64px; font-weight: 800; letter-spacing: -2px; }
.widgets-mesa .widget-mesa-mes { color: ${t.texto2}; font-size: 13px; font-weight: 600; opacity: 1; }
.widgets-mesa .widget-mesa-cidade { font-size: 12.5px; font-weight: 700; }
.widgets-mesa .widget-mesa-temp { font-size: 50px; font-weight: 800; letter-spacing: -2px; }
.widgets-mesa .widget-mesa-icone { color: ${corLegivel}; }
.widgets-mesa .widget-mesa-ceu, .widgets-mesa .widget-mesa-aviso { color: ${t.texto2}; font-size: 11px;
  font-weight: 600; }
StWidget.widget-fotos { border: 1px solid ${t.borda}; border-radius: 24px; box-shadow: 0 12px 34px ${t.sombra}; }
StWidget.widget-fotos-foto { border-radius: 23px; }

/* ===== Tela de apps: Launchpad + Iniciar do Windows 10 + busca do GNOME ===== */
.vidro-lancador { font-family: ${fonte}; color: ${t.texto}; }
.vidro-lancador-fundo { background-color: ${escuro ? 'rgba(10, 10, 14, 0.55)' : 'rgba(245, 245, 248, 0.45)'}; }
.vidro-lancador-lateral { width: 60px; padding: 52px 0 24px 0; spacing: 6px;
  background-color: ${t.vidro}; border-right: 1px solid ${t.borda}; }
.vidro-lancador-lateral-botao { width: 44px; height: 44px; border-radius: 12px; color: ${t.texto};
  margin: 0 8px; }
.vidro-lancador-lateral-botao:hover, .vidro-lancador-lateral-botao:focus { background-color: ${t.cartaoHover}; }
.vidro-lancador-lateral-botao:active { background-color: ${t.cartaoAtivo}; }
.vidro-lancador-eu { background-color: ${t.cinza}; border-radius: 99px; }
.vidro-lancador-foto { width: 44px; height: 44px; border-radius: 99px; background-size: cover; }
.vidro-lancador-dica { background-color: ${t.vidroForte}; border: 1px solid ${t.borda}; border-radius: 9px;
  padding: 5px 10px; font-size: 12px; font-weight: 600; color: ${t.texto}; }
.vidro-lancador-centro { padding: 58px 0 0 0; spacing: 26px; }
.vidro-lancador-busca { width: 560px; min-height: 22px; padding: 10px 18px; border-radius: 16px;
  background-color: ${t.cartao}; border: 1px solid ${t.borda}; color: ${t.texto}; font-size: 15px;
  caret-color: ${cor}; selection-background-color: ${rgba(cor, 0.45)}; }
.vidro-lancador-busca:focus { border-color: ${rgba(cor, 0.8)}; background-color: ${t.cartaoHover}; }
.vidro-lancador-busca StLabel.hint-text { color: ${t.texto3}; }
.vidro-lancador-lupa { icon-size: 16px; color: ${t.texto2}; padding-right: 10px; }
.vidro-lancador-conteudo { spacing: 6px; }
.vidro-lancador-secao { font-size: 15px; font-weight: 800; padding: 14px 0 6px 10px; color: ${t.texto}; }
.vidro-lancador-letra { font-size: 13px; font-weight: 800; color: ${corLegivel}; padding: 10px 0 2px 12px; }
.vidro-lancador-app { width: 112px; height: 106px; border-radius: 18px; }
.vidro-lancador-app:hover { background-color: ${t.cartaoHover}; }
.vidro-lancador-app:focus { background-color: ${t.cartaoAtivo}; box-shadow: inset 0 0 0 2px ${rgba(cor, 0.7)}; }
.vidro-lancador-app:active { background-color: ${t.cartaoAtivo}; }
.vidro-lancador-app-caixa { spacing: 8px; padding: 10px 6px 6px 6px; }
.vidro-lancador-app-nome { font-size: 12px; font-weight: 600; max-width: 100px; text-align: center;
  text-shadow: ${escuro ? '0 1px 3px rgba(0, 0, 0, 0.5)' : 'none'}; }
.vidro-lancador-vazio { font-size: 14px; color: ${t.texto2}; padding-top: 40px; }

/* ===== Relógio grande na área de trabalho ===== */
.vidro-relogio { spacing: 0; font-family: ${fonte}; }
.vidro-relogio-semana { color: rgba(255, 255, 255, 0.92); font-size: 20px; font-weight: 600;
  letter-spacing: 6px; text-shadow: 0 2px 8px rgba(0, 0, 0, 0.45); }
.vidro-relogio-hora { color: #f2f2f4; font-size: 150px; font-weight: 800; letter-spacing: -4px;
  text-shadow: 0 6px 22px rgba(0, 0, 0, 0.55); }
.vidro-relogio-data { color: rgba(255, 255, 255, 0.92); font-size: 22px; font-weight: 600;
  letter-spacing: 1px; text-shadow: 0 2px 8px rgba(0, 0, 0, 0.45); }
`;
}
