/*
 * Ruta Laboral — aplicación (vistas, estado y recorrido de demostración).
 * Los datos se guardan solo en el navegador (localStorage). Nada se envía a un
 * servidor propio; en modo IA, el texto de la entrevista va a Google Gemini a
 * través de /api/chat.
 */
(() => {
  'use strict';
  const D = RL.datos;
  const M = RL.motor;
  const IA = RL.ia;

  // =========================================================== utilidades

  const $ = (sel, raiz = document) => raiz.querySelector(sel);
  const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const ahora = () => new Date().toISOString();
  const clonar = (o) => JSON.parse(JSON.stringify(o));
  const fecha = (iso) => {
    try { return new Date(iso).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; }
  };
  const fechaLarga = (iso) => {
    try { return new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; }
  };

  const ICONO = {
    info: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 9v5M10 6.3v.2" stroke-linecap="round"/></svg>',
    ok: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M6.5 10.2l2.4 2.4 4.6-4.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    aviso: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 2.8l7.6 13.4H2.4z" stroke-linejoin="round"/><path d="M10 8v4M10 14.3v.2" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    reiniciar: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 10a6 6 0 1 0 2-4.5M4 3v3.5h3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arriba: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    abajo: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 3v10M3.5 8.5L8 13l4.5-4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const LOGO = '<svg viewBox="0 0 34 22" aria-hidden="true"><path d="M3 18 L12 7 L21 15 L31 4" fill="none" stroke="#4cd49a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="3" cy="18" r="2.8" fill="#fff"/><circle cx="12" cy="7" r="2.8" fill="#fff"/><circle cx="21" cy="15" r="2.8" fill="#fff"/><circle cx="31" cy="4" r="2.8" fill="#fff"/></svg>';

  const NOMBRE_ROL = { trabajador: 'Trabajador', orientador: 'Orientador', empresa: 'Empresa' };
  const ESTADOS = { sin_enviar: 'Sin enviar', pendiente: 'Pendiente de revisión', aprobada: 'Aprobada', ajustes: 'Requiere ajustes', rechazada: 'Rechazada' };
  const CLASE_ESTADO = { sin_enviar: '', pendiente: 'insignia--sim', aprobada: 'insignia--ok', ajustes: 'insignia--aviso', rechazada: 'insignia--peligro' };
  const TIPO_ETAPA = { modulo: 'Módulo', validacion: 'Validación', brecha: 'Tema sugerido', profundizacion: 'Profundiza lo que ya sabe', practica: 'Práctica', orientador: 'Agregada por el orientador' };
  const SENA = 'https://www.sena.edu.co';

  function caja(tipo, html) {
    const icono = tipo === 'ok' ? ICONO.ok : tipo === 'info' ? ICONO.info : ICONO.aviso;
    return `<div class="aviso-caja aviso-caja--${tipo}">${icono}<div>${html}</div></div>`;
  }
  const nombreHab = (id) => (D.habilidad[id] ? D.habilidad[id].nombre : id);
  const chip = (texto, clase = '') => `<span class="insignia ${clase}">${esc(texto)}</span>`;

  let contadorSello = 0;
  function sello(estado, clase = '') {
    const n = ++contadorSello;
    const palabra = { aprobada: 'APROBADA', ajustes: 'AJUSTES', rechazada: 'RECHAZADA', pendiente: 'PENDIENTE', sin_enviar: 'PENDIENTE' }[estado] || 'PENDIENTE';
    const e = estado === 'sin_enviar' ? 'pendiente' : estado;
    return `<svg class="sello sello--${e} ${clase}" viewBox="0 0 160 160" role="img" aria-label="Sello de revisión: ${esc(ESTADOS[estado] || 'Pendiente')}">
      <defs><path id="sa${n}" d="M 24 80 A 56 56 0 0 1 136 80"/><path id="sb${n}" d="M 18 80 A 62 62 0 0 0 142 80"/></defs>
      <g fill="none" stroke="currentColor"><circle cx="80" cy="80" r="74" stroke-width="4.5"/><circle cx="80" cy="80" r="68.5" stroke-width="1.2"/></g>
      <g fill="currentColor" font-weight="700" font-size="12.5" letter-spacing="2.4">
        <text><textPath href="#sa${n}" startOffset="50%" text-anchor="middle">RUTA LABORAL</textPath></text>
        <text><textPath href="#sb${n}" startOffset="50%" text-anchor="middle">ORIENTADOR</textPath></text>
      </g>
      <rect x="6" y="63" width="148" height="34" rx="3" fill="#fff" stroke="currentColor" stroke-width="3"/>
      <text x="80" y="88" text-anchor="middle" fill="currentColor" font-size="22" font-weight="700" letter-spacing="1.5">${palabra}</text>
    </svg>`;
  }

  // ================================================================ estado

  const CLAVE = 'rutaLaboral.estado.v1';
  const nuevaEntrevista = () => ({
    mensajes: [], tema: 0, repreguntas: 0, respuestas: D.TEMAS_ENTREVISTA.map(() => ''),
    reconocidas: [], finalizada: false, completa: false, modo: null,
  });
  const nuevaRevision = () => ({ estado: 'sin_enviar', observaciones: '', evaluacion: {}, historial: [], fecha: null, enviada: null });
  const VACIO = () => ({
    version: 1, rol: 'trabajador', consentimiento: null, perfil: null, perfilGuardado: false,
    entrevista: nuevaEntrevista(), ficha: null, matrizVista: false, hipotesis: [], perfilInteres: null,
    ruta: null, revision: nuevaRevision(), esDemo: false, demo: { activa: false, paso: 0 },
  });

  function cargar() {
    try {
      const t = localStorage.getItem(CLAVE);
      if (t) {
        const o = JSON.parse(t);
        if (o && o.version === 1) return Object.assign(VACIO(), o);
      }
    } catch (e) { /* almacenamiento no disponible */ }
    return VACIO();
  }
  let S = cargar();
  let reloj = null;
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch (e) { /* sin almacenamiento */ }
  }
  function guardarLuego() {
    clearTimeout(reloj);
    reloj = setTimeout(guardar, 300);
  }

  const UI = { escribiendo: false, reproduciendo: false, detener: false };

  const iaDisponible = () => IA.estado.disponible;
  const usarIA = () => Boolean(S.consentimiento && S.consentimiento.modo === 'ia' && iaDisponible());
  const tieneDatos = () => Boolean(S.perfil || S.entrevista.mensajes.length || S.ficha);

  function habilidadesActivas() {
    if (!S.ficha) return [];
    return S.ficha.habilidades.filter((h) => S.revision.evaluacion[h.id] !== 'descartada').map((h) => h.id);
  }
  function recomendacion() {
    return M.recomendar(S.perfil || {}, S.entrevista.respuestas, habilidadesActivas());
  }
  function perfilElegido() {
    return S.perfilInteres || (S.ruta && S.ruta.perfilId) || recomendacion().sugerido;
  }

  // ================================================================ avisos

  function aviso(texto, tipo = 'ok', ms = 3800) {
    const t = document.createElement('div');
    t.className = 'toast' + (tipo === 'error' ? ' toast--error' : tipo === 'aviso' ? ' toast--aviso' : '');
    t.textContent = texto;
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), ms);
  }

  // ================================================================ modales

  let modalAbierto = null;
  function abrirModal(html, { etiqueta = 'Diálogo', alCerrar, clase = '' } = {}) {
    cerrarModal();
    const fondo = document.createElement('div');
    fondo.className = 'modal-fondo';
    fondo.innerHTML = `<div class="modal ${clase}" role="dialog" aria-modal="true" aria-label="${esc(etiqueta)}">${html}</div>`;
    // Estructura fija: el cuerpo se desplaza y el pie con los botones queda siempre visible,
    // sin que nada pase por debajo de él.
    const caja = fondo.firstElementChild;
    const pie = caja.querySelector(':scope > .modal__pie');
    const cuerpo = document.createElement('div');
    cuerpo.className = 'modal__cuerpo';
    [...caja.childNodes].forEach((n) => { if (n !== pie) cuerpo.appendChild(n); });
    caja.insertBefore(cuerpo, pie);
    $('#modales').appendChild(fondo);
    const anterior = document.activeElement;
    const enfocables = () => $$('button:not([disabled]), a[href], input:not([disabled]), textarea, select', fondo);
    const tecla = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); cerrar(false); }
      if (e.key === 'Tab') {
        const l = enfocables();
        if (!l.length) return;
        if (e.shiftKey && document.activeElement === l[0]) { e.preventDefault(); l[l.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === l[l.length - 1]) { e.preventDefault(); l[0].focus(); }
      }
    };
    function cerrar(valor) {
      document.removeEventListener('keydown', tecla);
      fondo.remove();
      modalAbierto = null;
      if (anterior && anterior.focus) anterior.focus({ preventScroll: true });
      if (alCerrar) alCerrar(valor);
    }
    document.addEventListener('keydown', tecla);
    fondo.addEventListener('click', (e) => {
      if (e.target === fondo) cerrar(false);
      if (e.target.closest('[data-cerrar]')) cerrar(false);
    });
    modalAbierto = { cerrar, fondo };
    setTimeout(() => { const l = enfocables(); (l.find((x) => x.matches('[data-foco]')) || l[0] || fondo).focus(); }, 30);
    return modalAbierto;
  }
  function cerrarModal() { if (modalAbierto) modalAbierto.cerrar(false); }

  function confirmar({ titulo, texto, aceptar = 'Aceptar', cancelar = 'Cancelar', peligro = false }) {
    return new Promise((resolver) => {
      const m = abrirModal(`
        <h2>${esc(titulo)}</h2>
        <p>${esc(texto)}</p>
        <div class="modal__pie">
          <button type="button" class="btn" data-cerrar>${esc(cancelar)}</button>
          <button type="button" class="btn ${peligro ? 'btn--peligro' : 'btn--primario'}" data-si data-foco>${esc(aceptar)}</button>
        </div>`, { etiqueta: titulo, alCerrar: (v) => resolver(Boolean(v)) });
      $('[data-si]', m.fondo).addEventListener('click', () => m.cerrar(true));
    });
  }

  function mostrarProceso(pasos) {
    const m = abrirModal(`
      <h2>Preparando la ficha</h2>
      <ul class="lista-check" id="proceso">${pasos.map((p, i) => `<li data-i="${i}" style="opacity:${i ? .4 : 1}">${esc(p)}</li>`).join('')}</ul>
      <p class="apagado pequeno">Esto toma unos segundos.</p>`, { etiqueta: 'Preparando la ficha' });
    return {
      avanzar(i) { $$('#proceso li', m.fondo).forEach((li) => { li.style.opacity = Number(li.dataset.i) <= i ? 1 : .4; }); },
      cerrar() { m.cerrar(true); },
    };
  }

  // =========================================================== consentimiento

  async function abrirConsentimiento(despues) {
    await IA.verificar();
    const hay = iaDisponible();
    const m = abrirModal(`
      <h2>Antes de empezar</h2>
      <ul class="lista-check">
        <li>La plataforma usa inteligencia artificial para conversar contigo y proponer habilidades. Una persona orientadora revisa todo antes de que sea definitivo.</li>
        <li>No pedimos cédula, dirección, teléfono ni datos médicos. Puedes usar un nombre ficticio.</li>
        <li>Tus datos se guardan solo en este navegador. Puedes corregirlos o eliminarlos cuando quieras.</li>
        <li>El resultado es una orientación: no garantiza empleo ni reemplaza la orientación profesional.</li>
      </ul>
      <fieldset class="modal-ia">
        <legend><strong>¿Cómo quieres hacer la entrevista?</strong></legend>
        <label class="${hay ? '' : 'inactiva'}">
          <input type="radio" name="modo" value="ia" ${hay ? 'checked' : 'disabled'}>
          <div><strong>Con IA real (Google Gemini)</strong>
          <span>${hay
            ? 'Lo que escribas en la entrevista se envía a Google para generar las respuestas. En el nivel gratuito, Google puede usarlo para mejorar sus productos: escribe solo información ficticia o que no sea sensible.'
            : 'No disponible en este momento. ' + esc(IA.estado.motivo)}</span></div>
        </label>
        <label>
          <input type="radio" name="modo" value="simulacion" ${hay ? '' : 'checked'}>
          <div><strong>Modo demostración local</strong><span>Respuestas con reglas predefinidas. Nada sale de tu navegador.</span></div>
        </label>
      </fieldset>
      <div class="modal__pie modal__pie--consentimiento">
        <label class="casilla"><input type="checkbox" id="acepto"><span>Leí la información y acepto participar en estas condiciones.</span></label>
        <p class="campo__error" id="error-acepto" hidden>Marca la casilla para continuar.</p>
        <div class="acciones">
          <button type="button" class="btn" data-cerrar>Cancelar</button>
          <button type="button" class="btn btn--primario" data-aceptar>Aceptar y continuar</button>
        </div>
      </div>`, { etiqueta: 'Consentimiento informado', clase: 'modal--ancho' });
    $('[data-aceptar]', m.fondo).addEventListener('click', () => {
      if (!$('#acepto', m.fondo).checked) {
        $('#error-acepto', m.fondo).hidden = false;
        $('#acepto', m.fondo).focus();
        return;
      }
      const modo = ($('input[name="modo"]:checked', m.fondo) || {}).value || 'simulacion';
      m.cerrar(true);
      despues(modo);
    });
  }

  // ================================================================ barra

  function textoModo() {
    if (!IA.estado.verificado) return { clase: '', texto: 'Verificando la IA' };
    if (!iaDisponible()) return { clase: '', texto: 'Modo demostración' };
    if (S.consentimiento && S.consentimiento.modo === 'simulacion') return { clase: '', texto: 'Simulación elegida' };
    return { clase: 'modo--ia', texto: 'Gemini conectado' };
  }

  function renderBarra(vista) {
    const enlace = { trabajador: ['perfil', 'Recorrido del trabajador'], orientador: ['orientador', 'Panel de revisión'], empresa: ['empresa', 'Panel de empresa'] }[S.rol];
    const nav = [['inicio', 'Inicio'], enlace, ['transparencia', 'IA y privacidad']];
    const vistasTrabajador = ['perfil', 'entrevista', 'ficha', 'matriz', 'ruta', 'resultado'];
    const actual = (id) => id === vista || (id === 'perfil' && vistasTrabajador.includes(vista));
    const modo = textoModo();
    $('#barra').innerHTML = `
      <div class="contenedor barra__fila">
        <a class="marca" href="#inicio">${LOGO}Ruta Laboral</a>
        <nav class="nav" aria-label="Secciones">${nav.map(([id, t]) => `<a href="#${id === 'perfil' ? pasoSugerido() : id}" ${actual(id) ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
        <div class="barra__derecha">
          <div class="roles">
            <span class="roles__etiqueta" id="etq-roles">Ver como</span>
            <div class="roles__grupo" role="group" aria-labelledby="etq-roles">
              ${Object.keys(NOMBRE_ROL).map((r) => `<button type="button" data-accion="rol" data-rol="${r}" aria-pressed="${r === S.rol}">${NOMBRE_ROL[r]}</button>`).join('')}
            </div>
          </div>
          <button type="button" class="modo ${modo.clase}" data-accion="ir" data-vista="transparencia" title="Ver qué funciones usan IA real y cuáles son simuladas">
            <span class="modo__punto" aria-hidden="true"></span><span class="modo__texto">${modo.texto}</span><span class="oculto-visual">: ver detalles</span>
          </button>
          <button type="button" class="btn btn--fantasma btn--chico barra__reiniciar" data-accion="reiniciar">${ICONO.reiniciar}<span class="texto-largo-btn">Reiniciar</span></button>
        </div>
      </div>`;
  }

  // ================================================================ rutas

  const PASOS = [
    { id: 'perfil', nombre: 'Perfil', listo: () => S.perfilGuardado },
    { id: 'entrevista', nombre: 'Entrevista', listo: () => S.entrevista.finalizada },
    { id: 'ficha', nombre: 'Ficha de conocimiento', listo: () => Boolean(S.ficha && S.ficha.guardada) },
    { id: 'matriz', nombre: 'Matriz de habilidades', listo: () => Boolean(S.ficha && S.ficha.guardada && S.matrizVista) },
    { id: 'ruta', nombre: 'Ruta de aprendizaje', listo: () => S.revision.estado !== 'sin_enviar' },
    { id: 'revision', nombre: 'Revisión del orientador', listo: () => ['aprobada', 'ajustes', 'rechazada'].includes(S.revision.estado) },
    { id: 'resultado', nombre: 'Resultado final', listo: () => S.revision.estado === 'aprobada' },
  ];

  function accesible(id) {
    switch (id) {
      case 'perfil': return true;
      case 'entrevista': return S.perfilGuardado;
      case 'ficha': return S.entrevista.finalizada && Boolean(S.ficha);
      case 'matriz':
      case 'ruta': return Boolean(S.ficha && S.ficha.guardada);
      case 'revision':
      case 'resultado': return S.revision.estado !== 'sin_enviar';
      default: return true;
    }
  }

  function pasoSugerido() {
    if (!S.consentimiento || !S.perfilGuardado) return 'perfil';
    if (!S.entrevista.finalizada) return 'entrevista';
    if (!S.ficha || !S.ficha.guardada) return 'ficha';
    if (S.revision.estado === 'sin_enviar') return S.matrizVista ? 'ruta' : 'matriz';
    return 'resultado';
  }

  function estadoPaso(id) {
    const E = S.entrevista;
    switch (id) {
      case 'perfil': return S.perfilGuardado ? 'Guardado' : 'Por completar';
      case 'entrevista': return E.finalizada ? 'Finalizada' : E.completa ? 'Temas completos' : E.mensajes.length ? `Tema ${Math.min(E.tema + 1, 6)} de 6` : 'Sin empezar';
      case 'ficha': return S.ficha ? (S.ficha.guardada ? 'Guardada' : 'Por revisar') : 'Después de la entrevista';
      case 'matriz': return S.ficha && S.ficha.guardada ? 'Disponible' : 'Después de la ficha';
      case 'ruta': return S.revision.estado !== 'sin_enviar' ? 'Enviada a revisión' : S.ruta ? 'Generada' : 'Después de la ficha';
      case 'revision': return S.revision.estado === 'sin_enviar' ? 'Después de la ruta' : ESTADOS[S.revision.estado];
      case 'resultado': return S.revision.estado === 'aprobada' ? 'Disponible' : 'Después de la revisión';
      default: return '';
    }
  }

  function pasosRiel(vista) {
    return PASOS.map((p, i) => {
      const hecho = p.listo();
      const actual = p.id === vista;
      const abierto = accesible(p.id);
      const clase = ['riel__paso', hecho ? 'riel__paso--hecho' : '', actual ? 'riel__paso--actual' : '', abierto ? '' : 'riel__paso--bloqueado'].join(' ');
      const num = hecho ? ICONO.check : String(i + 1);
      const cuerpo = `<span class="riel__num">${num}</span><span class="riel__nombre">${p.nombre}<span class="riel__estado">${esc(estadoPaso(p.id))}</span></span>`;
      const href = p.id === 'revision' ? '#orientador' : '#' + p.id;
      return `<li class="${clase}">${abierto ? `<a href="${href}" ${actual ? 'aria-current="step"' : ''}>${cuerpo}</a>` : `<span class="riel__enlace">${cuerpo}</span>`}</li>`;
    }).join('');
  }

  function conRiel(vista, contenido) {
    const pasos = pasosRiel(vista);
    const nombre = S.perfil && S.perfil.nombre ? esc(S.perfil.nombre) : 'la persona trabajadora';
    return `<div class="contenedor app">
      <aside class="riel" aria-label="Recorrido del trabajador"><p class="riel__titulo">Recorrido de ${nombre}</p><ol>${pasos}</ol></aside>
      <section class="vista">${contenido}</section>
    </div>`;
  }

  function cabeza({ paso = '', titulo, texto = '', acciones = '' }) {
    return `<div class="vista-cabeza"><div>${paso ? `<span class="paso">${esc(paso)}</span>` : ''}<h1>${esc(titulo)}</h1>${texto ? `<p>${texto}</p>` : ''}</div>${acciones ? `<div class="acciones">${acciones}</div>` : ''}</div>`;
  }

  function bloqueado(titulo, texto, boton) {
    return `<div class="vacio"><h2>${esc(titulo)}</h2><p>${esc(texto)}</p><div class="acciones">${boton}</div></div>`;
  }

  // ================================================================ inicio

  function vistaInicio() {
    const pasos = [
      ['Perfil', 'La persona registra su experiencia, sin datos sensibles.', 'Trabajador', false],
      ['Entrevista', 'Un chatbot conversa en lenguaje sencillo sobre seis temas.', 'IA', false],
      ['Ficha', 'Se identifican conocimientos, cada uno con su frase de respaldo.', 'IA + verificación', false],
      ['Matriz', 'Se comparan las habilidades con posibles perfiles laborales.', 'Reglas', false],
      ['Ruta', 'Se ordenan temas de capacitación según brechas y tiempo disponible.', 'Reglas', false],
      ['Revisión', 'Una persona orientadora valida, ajusta y decide.', 'Persona', true],
      ['Resultado', 'La ruta aprobada queda lista para consultar e imprimir.', 'Trabajador', false],
    ];
    return `
    <section class="hero">
      <div class="contenedor">
        <div class="hero__fila">
          <div>
            <h1 class="hero__titulo">Ruta Laboral</h1>
            <p class="hero__texto">Una plataforma con inteligencia artificial que conversa con trabajadores de la manufactura, reconoce las habilidades que ya tienen y propone una ruta de capacitación que revisa una persona orientadora.</p>
            <div class="acciones hero__acciones">
              <button type="button" class="btn btn--primario" data-accion="comenzar">Comenzar evaluación</button>
              <button type="button" class="btn btn--claro" data-accion="iniciar-demo">Iniciar demostración</button>
            </div>
          </div>
          <dl class="hero__ficha" aria-label="Datos del proyecto">
            <div><dt>Proyecto</dt><dd>Ruta Laboral</dd></div>
            <div><dt>Tipo</dt><dd>Prototipo académico con datos ficticios</dd></div>
            <div><dt>Laboratorio</dt><dd>IA Aplicada a la Invención, la Ingeniería y la Gestión Empresarial</dd></div>
            <div><dt>Universidad</dt><dd>Nacional de Colombia, sede Manizales</dd></div>
            <div><dt>Periodo</dt><dd>2026-II, grupo 1</dd></div>
          </dl>
        </div>
        <div class="hoja" aria-label="Ejemplo con un caso ficticio: de lo que cuenta un trabajador a una ruta revisada">
          <div class="hoja__celda">
            <div class="hoja__cabeza"><span class="hoja__num">1</span><span class="hoja__etiqueta">Lo que cuenta el trabajador</span></div>
            <p class="hoja__cita">«Con los años uno aprende a <span class="nw"><mark>reconocer los ruidos</mark><span class="ref">A</span></span>: si la máquina suena distinto al cerrar el molde, la paro, <span class="nw"><mark>mido con el calibrador</mark><span class="ref">B</span></span> y <span class="nw"><mark>reviso la boquilla</mark><span class="ref">C</span></span>.»</p>
            <p class="hoja__pie">Carlos, operario de producción. Caso ficticio de demostración.</p>
          </div>
          <div class="hoja__celda">
            <div class="hoja__cabeza"><span class="hoja__num">2</span><span class="hoja__etiqueta">Lo que el sistema reconoce</span></div>
            <ul class="hoja__lista">
              <li><span class="ref">A</span><div><strong>Diagnóstico de fallas</strong><span class="apagado">respaldado por su propia frase</span></div></li>
              <li><span class="ref">B</span><div><strong>Uso de instrumentos de medición</strong><span class="apagado">respaldado por su propia frase</span></div></li>
              <li><span class="ref">C</span><div><strong>Mantenimiento básico</strong><span class="apagado">respaldado por su propia frase</span></div></li>
            </ul>
          </div>
          <div class="hoja__celda">
            <div class="hoja__cabeza"><span class="hoja__num">3</span><span class="hoja__etiqueta">Hacia dónde puede ir</span></div>
            <ol class="mini-ruta">
              <li>Seguridad y diagnóstico<span>Módulo 1 · 9 horas</span></li>
              <li>Mantenimiento preventivo<span>Módulo 2 · 13 horas</span></li>
              <li>Acompañamiento técnico<span>Módulo 3 · 14 horas</span></li>
            </ol>
            <div class="hoja__revision">${sello('aprobada')}<p>Una persona orientadora revisa la ruta antes de que sea definitiva.</p></div>
          </div>
        </div>
      </div>
    </section>

    <section class="banda">
      <div class="contenedor dos-col">
        <div>
          <h2>La experiencia de planta casi nunca está escrita</h2>
          <div class="texto-largo" style="margin-top:18px">
            <p>La automatización cambia los puestos operativos de la industria manufacturera. Muchas personas con años de experiencia práctica no tienen una forma clara de mostrar lo que saben ni de saber qué aprender para pasar a otro puesto.</p>
            <p>Las empresas, a su vez, pierden conocimiento técnico que nadie documentó: lo que el operario sabe porque lo ha visto y lo ha resuelto muchas veces.</p>
          </div>
        </div>
        <div>
          <h3 style="margin-bottom:12px">Conocimiento que se pierde si no se registra</h3>
          <ul class="tacito">
            <li>Reconocer por el sonido que una máquina va a fallar<span>Mantenimiento</span></li>
            <li>Ver a simple vista que una pieza salió defectuosa<span>Calidad</span></li>
            <li>Saber cómo se comporta la línea después de un paro<span>Operación</span></li>
            <li>Hacer de memoria un cambio de molde o de referencia<span>Procedimientos</span></li>
          </ul>
        </div>
      </div>
    </section>

    <section class="banda banda--wash" id="como-funciona">
      <div class="contenedor">
        <h2>Cómo funciona</h2>
        <p class="banda__intro">Siete estaciones, como una hoja de ruta de fabricación. Cada una dice quién la hace: la IA, reglas fijas o una persona.</p>
        <ol class="estaciones">
          ${pasos.map(([n, t, q, persona], i) => `<li class="estacion"><span class="estacion__num">${i + 1}</span><h3>${n}</h3><p>${t}</p><span class="quien ${persona ? 'quien--persona' : ''}">${q}</span></li>`).join('')}
        </ol>
      </div>
    </section>

    <section class="banda">
      <div class="contenedor">
        <h2>Beneficios</h2>
        <div class="beneficios">
          <div class="beneficio">
            <h3>Para el trabajador</h3>
            <ul class="lista-check">
              <li>Reconoce las habilidades que ya tiene, con sus propias palabras como respaldo.</li>
              <li>Recibe una ruta de capacitación ajustada a su experiencia y a su tiempo disponible.</li>
              <li>Decide qué aprender: la plataforma orienta, no impone.</li>
              <li>Puede corregir o eliminar su información cuando quiera.</li>
            </ul>
          </div>
          <div class="beneficio">
            <h3>Para la empresa</h3>
            <ul class="lista-check">
              <li>Conserva conocimiento técnico que hoy solo está en la memoria de su gente.</li>
              <li>Identifica necesidades de capacitación con datos agregados y anónimos.</li>
              <li>Apoya la movilidad interna en lugar de perder experiencia.</li>
              <li>Cuenta con una revisión humana antes de cualquier recomendación.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section class="banda banda--navy">
      <div class="contenedor humano">
        <div>
          <h2>Una persona revisa cada recomendación</h2>
          <p class="banda__intro">La IA ayuda a organizar la experiencia y a proponer opciones. La persona orientadora comprueba que cada habilidad tenga respaldo, ajusta la ruta y decide si la aprueba. Sin esa revisión, nada se considera definitivo.</p>
          <ul class="lista-check" style="margin-top:22px">
            <li>Valida, marca por verificar o descarta cada habilidad.</li>
            <li>Edita, reordena o quita etapas de la ruta.</li>
            <li>Registra observaciones y el estado: pendiente, aprobada o requiere ajustes.</li>
          </ul>
        </div>
        ${sello('aprobada', 'sello--claro')}
      </div>
    </section>

    <section class="banda">
      <div class="contenedor">
        <h2>Ética y privacidad</h2>
        <p class="banda__intro">Compromisos que la plataforma cumple en este prototipo.</p>
        <ul class="compromisos">
          <li><strong>Consentimiento informado</strong><span>Se explica el uso de IA antes de registrar cualquier dato.</span></li>
          <li><strong>Datos mínimos</strong><span>No se piden cédula, dirección ni datos médicos.</span></li>
          <li><strong>Control de los datos</strong><span>La persona corrige o elimina su información en cualquier momento.</span></li>
          <li><strong>Explicaciones sencillas</strong><span>Cada recomendación muestra su motivo y la frase que la respalda.</span></li>
          <li><strong>Sin discriminación</strong><span>La edad y el nivel educativo no se usan para calcular recomendaciones.</span></li>
          <li><strong>Sin promesas</strong><span>No garantiza empleo ni reemplaza la orientación profesional.</span></li>
        </ul>
        <p style="margin-top:24px"><a href="#transparencia">Ver qué funciones usan IA real y cuáles son simuladas</a></p>
      </div>
    </section>

    <section class="banda banda--wash">
      <div class="contenedor">
        <h2>Equipo</h2>
        <p class="banda__intro">Grupo 1, Laboratorio de Inteligencia Artificial Aplicada a la Invención, la Ingeniería y la Gestión Empresarial. Facultad de Ingeniería y Arquitectura, 2026-II.</p>
        <ul class="equipo">${D.EQUIPO.map((p) => `<li><strong>${esc(p.nombre)}</strong><span>${esc(p.rol)}</span></li>`).join('')}</ul>
      </div>
    </section>

    <footer class="pie">
      <div class="contenedor pie__fila">
        <p><strong>Ruta Laboral</strong>, prototipo académico. Universidad Nacional de Colombia, sede Manizales.</p>
        <p>Usa datos ficticios. No garantiza empleo ni reemplaza la orientación profesional.</p>
      </div>
    </footer>`;
  }

  // ================================================================ perfil

  const CAMPOS = [
    { id: 'nombre', etiqueta: 'Nombre ficticio o identificador', tipo: 'texto', req: true, max: 40, ayuda: 'Puede ser un nombre de pila o un código, por ejemplo «T-014».' },
    { id: 'edad', etiqueta: 'Edad', tipo: 'numero', req: false, min: 16, maxN: 80, ayuda: 'Opcional. No se usa para calcular recomendaciones.' },
    { id: 'ocupacion', etiqueta: 'Ocupación actual', tipo: 'texto', req: true, max: 120, ayuda: 'Por ejemplo: operario de producción en una planta de alimentos.' },
    { id: 'anios', etiqueta: 'Años de experiencia', tipo: 'numero', req: true, min: 0, maxN: 50 },
    { id: 'funciones', etiqueta: 'Funciones realizadas', tipo: 'area', req: true, ayuda: 'Lo que hace en su puesto, con sus palabras.' },
    { id: 'conocimientos', etiqueta: 'Conocimientos técnicos', tipo: 'area', req: false, ayuda: 'Máquinas, materiales, parámetros, instrumentos que conoce.' },
    { id: 'habilidades', etiqueta: 'Habilidades prácticas', tipo: 'area', req: false, ayuda: 'Lo que sabe hacer bien por experiencia.' },
    { id: 'nivel', etiqueta: 'Nivel educativo', tipo: 'lista', req: false, opciones: D.NIVELES, ayuda: 'Solo sirve para sugerir por dónde empezar. No limita las recomendaciones.' },
    { id: 'intereses', etiqueta: 'Intereses profesionales', tipo: 'area', req: false, ayuda: '¿Qué le gustaría aprender o hacer?' },
    { id: 'horas', etiqueta: 'Tiempo disponible para estudiar (horas por semana)', tipo: 'numero', req: true, min: 1, maxN: 40 },
    { id: 'modalidad', etiqueta: 'Preferencia de modalidad', tipo: 'opciones', req: true, opciones: D.MODALIDADES },
  ];
  let erroresPerfil = {};
  let borradorPerfil = null;

  function campoHTML(c, valor) {
    const err = erroresPerfil[c.id];
    const desc = [c.ayuda ? `ayuda-${c.id}` : '', err ? `error-${c.id}` : ''].filter(Boolean).join(' ');
    const attrs = `id="campo-${c.id}" name="${c.id}" ${c.req ? 'required' : ''} ${desc ? `aria-describedby="${desc}"` : ''} ${err ? 'aria-invalid="true"' : ''}`;
    let control = '';
    if (c.tipo === 'texto') control = `<input type="text" ${attrs} maxlength="${c.max}" value="${esc(valor)}" autocomplete="off">`;
    if (c.tipo === 'numero') control = `<input type="number" inputmode="numeric" ${attrs} min="${c.min}" max="${c.maxN}" value="${esc(valor)}">`;
    if (c.tipo === 'area') control = `<textarea ${attrs} rows="3" maxlength="1500">${esc(valor)}</textarea>`;
    if (c.tipo === 'lista') control = `<select ${attrs}><option value="">Seleccione una opción</option>${c.opciones.map((o) => `<option ${o === valor ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    if (c.tipo === 'opciones') {
      return `<fieldset class="campo" ${desc ? `aria-describedby="${desc}"` : ''}><legend>${esc(c.etiqueta)}${c.req ? '<span class="req" aria-hidden="true">*</span>' : ''}</legend>
        <div class="opciones">${c.opciones.map((o) => `<label class="opcion"><input type="radio" name="${c.id}" value="${esc(o)}" ${o === valor ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div>
        ${err ? `<p class="campo__error" id="error-${c.id}">${esc(err)}</p>` : ''}</fieldset>`;
    }
    return `<div class="campo"><label for="campo-${c.id}">${esc(c.etiqueta)}${c.req ? '<span class="req" aria-hidden="true">*</span>' : ''}</label>
      ${c.ayuda ? `<span class="campo__ayuda" id="ayuda-${c.id}">${esc(c.ayuda)}</span>` : ''}${control}
      ${err ? `<p class="campo__error" id="error-${c.id}">${esc(err)}</p>` : ''}</div>`;
  }

  function vistaPerfil() {
    if (!S.consentimiento) {
      return conRiel('perfil', cabeza({ paso: 'Paso 1 de 7', titulo: 'Perfil del trabajador' }) +
        bloqueado('Primero, el consentimiento', 'Antes de registrar cualquier dato te explicamos cómo se usa la inteligencia artificial y qué pasa con tu información.', '<button type="button" class="btn btn--primario" data-accion="comenzar">Leer y aceptar</button>'));
    }
    const p = borradorPerfil || S.perfil || {};
    const grupo = (ids) => CAMPOS.filter((c) => ids.includes(c.id)).map((c) => campoHTML(c, p[c.id] || '')).join('');
    const salud = S.perfil ? M.datosSensibles(['funciones', 'conocimientos', 'habilidades', 'intereses', 'ocupacion'].map((k) => p[k]).join(' ')).includes('salud') : false;
    return conRiel('perfil', `
      ${cabeza({ paso: 'Paso 1 de 7', titulo: 'Perfil del trabajador', texto: 'Cuéntanos sobre tu trabajo. Los campos con asterisco son obligatorios. Puedes volver a editar el perfil durante la sesión.' })}
      ${S.esDemo ? caja('info', 'Perfil precargado de <strong>Carlos</strong>, caso ficticio de demostración. Puedes editarlo.') : ''}
      ${salud ? caja('aviso', 'Parece que el perfil incluye información de salud. No es necesaria: si quieres, bórrala.') : ''}
      <form class="panel" data-form="perfil" novalidate style="margin-top:${S.esDemo || salud ? '20px' : '0'}">
        <div class="rejilla rejilla--2">${grupo(['nombre', 'edad', 'ocupacion', 'anios'])}</div>
        <div class="rejilla" style="margin-top:20px">${grupo(['funciones', 'conocimientos', 'habilidades'])}</div>
        <div class="rejilla rejilla--2" style="margin-top:20px">${grupo(['nivel', 'horas'])}</div>
        <div class="rejilla" style="margin-top:20px">${grupo(['intereses', 'modalidad'])}</div>
        <div class="formulario-pie">
          <button type="button" class="btn btn--peligro btn--chico" data-accion="eliminar-datos">Eliminar mis datos</button>
          <div class="acciones">
            ${S.perfilGuardado ? '<button type="button" class="btn" data-accion="ir" data-vista="entrevista">Ir a la entrevista</button>' : ''}
            <button type="submit" class="btn btn--primario">${S.perfilGuardado ? 'Guardar cambios' : 'Guardar perfil y continuar'}</button>
          </div>
        </div>
      </form>`);
  }

  function leerPerfil(form) {
    const datos = {};
    for (const c of CAMPOS) {
      if (c.tipo === 'opciones') datos[c.id] = (($(`input[name="${c.id}"]:checked`, form) || {}).value) || '';
      else datos[c.id] = String((form.elements[c.id] || {}).value || '').trim();
    }
    return datos;
  }

  function validarPerfil(d) {
    const e = {};
    for (const c of CAMPOS) {
      const v = d[c.id];
      if (c.req && !v) { e[c.id] = 'Este campo es obligatorio.'; continue; }
      if (!v) continue;
      if (c.tipo === 'numero') {
        const n = Number(v);
        if (!Number.isInteger(n) || n < c.min || n > c.maxN) e[c.id] = `Escribe un número entero entre ${c.min} y ${c.maxN}.`;
      }
      if (c.tipo === 'texto' || c.tipo === 'area') {
        const s = M.datosSensibles(v).filter((x) => x !== 'salud');
        if (s.length) e[c.id] = 'No escribas números de documento, teléfonos ni correos: no son necesarios.';
      }
    }
    if (!e.funciones && d.funciones && d.funciones.length < 10) e.funciones = 'Describe tus funciones con un poco más de detalle.';
    return e;
  }

  function guardarPerfil(form) {
    const d = leerPerfil(form);
    erroresPerfil = validarPerfil(d);
    if (Object.keys(erroresPerfil).length) {
      borradorPerfil = d;
      render();
      const primero = Object.keys(erroresPerfil)[0];
      const el = $(`[name="${primero}"]`);
      if (el) el.focus();
      aviso('Revisa los campos marcados.', 'error');
      return;
    }
    borradorPerfil = null;
    const cambio = S.perfil && JSON.stringify(S.perfil) !== JSON.stringify(d);
    const primeraVez = !S.perfilGuardado;
    S.perfil = d;
    S.perfilGuardado = true;
    if (cambio && S.ficha) S.ficha.desactualizada = true;
    guardar();
    aviso(primeraVez ? 'Perfil guardado.' : 'Cambios guardados.');
    if (primeraVez) ir('entrevista');
    else render();
  }

  // ============================================================ entrevista

  function vistaEntrevista() {
    if (!S.perfilGuardado) {
      return conRiel('entrevista', cabeza({ paso: 'Paso 2 de 7', titulo: 'Entrevista' }) +
        bloqueado('Primero completa el perfil', 'La entrevista usa tu ocupación y tu experiencia para conversar contigo.', '<a class="btn btn--primario" href="#perfil">Ir al perfil</a>'));
    }
    const E = S.entrevista;
    const modoActual = E.modo || (usarIA() ? 'ia' : 'simulacion');
    const insignia = modoActual === 'ia'
      ? `<span class="insignia insignia--ia">IA real: Google Gemini</span>`
      : `<span class="insignia insignia--sim">Simulación con reglas predefinidas</span>`;
    const temario = D.TEMAS_ENTREVISTA.map((t, i) => {
      const clase = i < E.tema || E.completa ? 'hecho' : i === E.tema && !E.finalizada ? 'actual' : '';
      const r = E.respuestas[i];
      return `<li class="${clase}"><span class="temario__marca" aria-hidden="true"></span><div><strong>${esc(t.titulo)}</strong>${r ? `<span>${esc(M.recortar(r, 64))}</span>` : ''}</div></li>`;
    }).join('');
    return conRiel('entrevista', `
      ${cabeza({ paso: 'Paso 2 de 7', titulo: 'Entrevista con el asistente', texto: 'Una conversación sobre tu experiencia. Escribe como hablas; no hay respuestas buenas ni malas.' })}
      <div class="rejilla rejilla--lado">
        <div class="chat" aria-label="Conversación con el asistente de entrevista">
          <div class="chat__cabeza">
            <div class="chat__titulo"><strong>Asistente de entrevista</strong>${insignia}</div>
            <div class="chat__ayudas" id="ayudas-demo"></div>
            <div id="progreso-temas"></div>
          </div>
          <div class="chat__mensajes" id="mensajes" role="log" aria-live="polite"></div>
          <form class="chat__entrada" data-form="chat" id="entrada"></form>
        </div>
        <aside class="panel">
          <div class="panel__cabeza" style="margin-bottom:8px"><h3>Temas de la conversación</h3>
            <button type="button" class="btn btn--chico ${E.completa ? 'btn--primario' : ''}" data-accion="finalizar-entrevista" ${E.finalizada || !E.respuestas.some(Boolean) ? 'disabled' : ''}>Finalizar entrevista</button></div>
          <p class="apagado pequeno">${modoActual === 'ia'
            ? 'Las respuestas del asistente las genera un modelo de IA. No escribas datos personales reales.'
            : 'En este modo el asistente responde con reglas predefinidas, no con un modelo de IA.'} Puedes finalizar cuando quieras.</p>
          <ul class="temario" style="margin-top:10px">${temario}</ul>
        </aside>
      </div>`);
  }

  function pintarChat() {
    const cont = $('#mensajes');
    if (!cont) return;
    const E = S.entrevista;
    const msgs = E.mensajes.map((m) => {
      if (m.de === 'sistema') return `<div class="msg msg--sistema"><div class="msg__burbuja">${esc(m.texto)}</div></div>`;
      if (m.de === 'trabajador') return `<div class="msg msg--yo"><div class="msg__burbuja">${esc(m.texto)}</div><div class="msg__origen">${esc(S.perfil ? S.perfil.nombre : 'Tú')}</div></div>`;
      const origen = m.origen === 'ia' ? `Respuesta generada por IA (Gemini${m.modelo ? ', ' + esc(m.modelo) : ''})` : 'Simulación: respuesta predefinida';
      return `<div class="msg msg--bot"><div class="msg__burbuja">${esc(m.texto)}</div><div class="msg__origen">${origen}</div></div>`;
    }).join('');
    cont.innerHTML = msgs + (UI.escribiendo ? '<div class="msg msg--bot" aria-label="El asistente está escribiendo"><div class="escribiendo"><i></i><i></i><i></i></div></div>' : '');
    cont.scrollTop = cont.scrollHeight;

    const t = Math.min(E.tema, 5);
    $('#progreso-temas').innerHTML = `
      <div class="temas" aria-hidden="true">${D.TEMAS_ENTREVISTA.map((_, i) => `<span class="${i < E.tema || E.completa ? 'hecho' : i === E.tema ? 'actual' : ''}"></span>`).join('')}</div>
      <p class="temas__texto">${E.completa || E.finalizada ? 'Los seis temas están completos.' : `Tema ${t + 1} de 6: ${esc(D.TEMAS_ENTREVISTA[t].titulo)}`}</p>`;

    const entrada = $('#entrada');
    const bloqueada = UI.escribiendo || UI.reproduciendo || E.completa || E.finalizada;
    const borrador = $('#texto-chat') ? $('#texto-chat').value : '';
    const ayudas = '';
    const zona = $('#ayudas-demo');
    if (zona) {
      zona.innerHTML = S.esDemo && !E.completa && !E.finalizada ? `
        <button type="button" class="btn btn--chico ${UI.reproduciendo ? '' : 'btn--azul'}" data-accion="reproducir">${UI.reproduciendo ? 'Detener' : 'Reproducir entrevista de Carlos'}</button>
        <button type="button" class="btn btn--chico btn--fantasma" data-accion="escribir-carlos" ${bloqueada ? 'disabled' : ''}>Escribir su respuesta</button>` : '';
    }
    if ((E.completa || E.finalizada) && !UI.escribiendo) {
      entrada.innerHTML = E.finalizada
        ? `<div class="chat__fin"><p>La entrevista está finalizada.</p><a class="btn btn--primario" href="#ficha">Ver la ficha de conocimiento</a></div>`
        : `<div class="chat__fin"><p>Los seis temas están completos.</p><button type="button" class="btn btn--primario" data-accion="finalizar-entrevista" ${UI.reproduciendo ? 'disabled' : ''}>Finalizar entrevista y ver la ficha</button></div>`;
    } else {
    const placeholder = window.innerWidth <= 760 ? 'Escribe tu respuesta' : 'Escribe tu respuesta. Enter envía; Mayús + Enter hace un salto de línea.';
    entrada.innerHTML = `${ayudas}
      <div class="chat__fila">
        <label class="oculto-visual" for="texto-chat">Tu respuesta</label>
        <textarea id="texto-chat" rows="2" maxlength="1500" placeholder="${esc(placeholder)}" ${E.completa || E.finalizada ? 'disabled' : ''}>${esc(borrador)}</textarea>
        <button type="submit" class="btn btn--primario" ${bloqueada ? 'disabled' : ''}>Enviar</button>
      </div>`;
    }
    const ol = $('.riel ol');
    if (ol) ol.innerHTML = pasosRiel('entrevista');
    const fin = $('aside [data-accion="finalizar-entrevista"]');
    if (fin) {
      fin.disabled = E.finalizada || !E.respuestas.some(Boolean) || UI.escribiendo || UI.reproduciendo;
      fin.classList.toggle('btn--primario', E.completa);
    }
    // temario lateral
    $$('.temario li').forEach((li, i) => {
      li.className = i < E.tema || E.completa ? 'hecho' : i === E.tema && !E.finalizada ? 'actual' : '';
      const r = E.respuestas[i];
      const span = $('span:not(.temario__marca)', li);
      if (r && !span) $('div', li).insertAdjacentHTML('beforeend', `<span>${esc(M.recortar(r, 64))}</span>`);
      else if (span) span.textContent = M.recortar(r, 64);
    });
  }

  function agregarSistema(texto) {
    S.entrevista.mensajes.push({ de: 'sistema', texto, t: ahora() });
    guardar();
    pintarChat();
  }

  async function iniciarEntrevista() {
    const E = S.entrevista;
    if (E.mensajes.length || UI.escribiendo || E.finalizada) return;
    await IA.verificar();
    E.modo = usarIA() ? 'ia' : 'simulacion';
    await turnoBot(null);
  }

  async function enviarRespuesta(texto) {
    const E = S.entrevista;
    texto = String(texto || '').trim();
    if (!texto || UI.escribiendo || E.completa || E.finalizada) return;
    E.mensajes.push({ de: 'trabajador', texto, tema: E.tema, t: ahora() });
    guardar();
    pintarChat();
    const sensibles = M.datosSensibles(texto);
    if (sensibles.length) agregarSistema('Recuerda: no hace falta compartir números de documento, teléfonos, correos ni información de salud.');
    await turnoBot(texto);
  }

  async function turnoBot(textoTrabajador) {
    const E = S.entrevista;
    const total = D.TEMAS_ENTREVISTA.length;
    const estricto = S.esDemo;
    const permitirRepregunta = !estricto && E.repreguntas < 1;
    UI.escribiendo = true;
    pintarChat();
    let r = null;
    if (E.modo === 'ia') {
      try {
        const res = await IA.turno({
          tema: Math.min(E.tema, total - 1),
          temas: D.TEMAS_ENTREVISTA.map((t) => ({ id: t.id, titulo: t.titulo, objetivo: t.objetivo, pregunta: t.pregunta })),
          permitirRepregunta,
          perfil: { nombre: S.perfil.nombre, ocupacion: S.perfil.ocupacion, anios: S.perfil.anios },
          historial: E.mensajes.filter((m) => m.de !== 'sistema').map((m) => ({ de: m.de, texto: m.texto })),
        });
        r = { mensaje: res.mensaje, temaCompleto: Boolean(res.tema_completo), fueraDeTema: Boolean(res.fuera_de_tema), origen: 'ia', modelo: res.modelo || null };
        if (textoTrabajador === null) { r.temaCompleto = false; r.fueraDeTema = false; }
        else if (!permitirRepregunta && !r.fueraDeTema) r.temaCompleto = true;
      } catch (err) {
        E.modo = 'simulacion';
        UI.escribiendo = false;
        agregarSistema(`No fue posible usar la IA: ${err.message} La entrevista continúa en modo demostración, con reglas predefinidas.`);
        UI.escribiendo = true;
        pintarChat();
        r = null;
      }
    }
    if (!r) {
      await espera(450 + Math.random() * 450);
      if (textoTrabajador === null) {
        r = { mensaje: M.saludoSimulado(S.perfil), temaCompleto: false, fueraDeTema: false, origen: 'simulacion' };
      } else {
        const s = M.respuestaSimulada({ tema: Math.min(E.tema, total - 1), texto: textoTrabajador, repreguntas: E.repreguntas, estricto, perfil: S.perfil, reconocidas: E.reconocidas });
        if (s.reconocidas) E.reconocidas.push(...s.reconocidas);
        r = { ...s, origen: 'simulacion' };
      }
    }
    if (textoTrabajador !== null) {
      if (!r.fueraDeTema) {
        const i = Math.min(E.tema, total - 1);
        E.respuestas[i] = E.respuestas[i] ? `${E.respuestas[i]} ${textoTrabajador}` : textoTrabajador;
      }
      if (r.temaCompleto) {
        E.tema += 1;
        E.repreguntas = 0;
        if (E.tema >= total) { E.tema = total; E.completa = true; }
      } else if (!r.fueraDeTema) {
        E.repreguntas += 1;
      }
    }
    E.mensajes.push({ de: 'bot', texto: r.mensaje, origen: r.origen, modelo: r.modelo || null, t: ahora() });
    UI.escribiendo = false;
    guardar();
    pintarChat();
    renderBarraSoloModo();
  }

  function renderBarraSoloModo() {
    const insignia = $('.chat__titulo .insignia');
    if (insignia && S.entrevista.modo === 'simulacion' && insignia.classList.contains('insignia--ia')) {
      insignia.className = 'insignia insignia--sim';
      insignia.textContent = 'Simulación con reglas predefinidas';
    }
  }

  async function escribirEnEntrada(texto) {
    const t = $('#texto-chat');
    if (!t) return;
    t.disabled = false;
    const pasos = 18;
    for (let i = 1; i <= pasos; i++) {
      if (UI.detener) return;
      t.value = texto.slice(0, Math.round((texto.length * i) / pasos));
      t.scrollTop = t.scrollHeight;
      await espera(35);
    }
  }

  async function reproducirEntrevista() {
    if (UI.reproduciendo) { UI.detener = true; return; }
    UI.reproduciendo = true;
    UI.detener = false;
    pintarChat();
    mostrarChatCompleto();
    try {
      if (!S.entrevista.mensajes.length) await iniciarEntrevista();
      while (!S.entrevista.completa && !UI.detener && vistaActual() === 'entrevista') {
        const texto = D.CARLOS.respuestas[S.entrevista.tema];
        if (!texto) break;
        await espera(500);
        await escribirEnEntrada(texto);
        if (UI.detener) break;
        const t = $('#texto-chat');
        if (t) t.value = '';
        await enviarRespuesta(texto);
      }
    } finally {
      UI.reproduciendo = false;
      UI.detener = false;
      pintarChat();
    }
  }

  // Completa la entrevista de Carlos sin animación (para avanzar rápido en la demostración).
  async function completarEntrevistaCarlos() {
    const E = S.entrevista;
    if (!E.mensajes.length) {
      E.modo = E.modo || (usarIA() ? 'ia' : 'simulacion');
      E.mensajes.push({ de: 'bot', texto: M.saludoSimulado(S.perfil), origen: 'simulacion', t: ahora() });
    }
    if (!E.completa) {
      if (E.modo === 'ia') agregarSistema('Para avanzar rápido, los temas restantes se completaron con respuestas predefinidas (simulación).');
      E.modo = E.modo === 'ia' ? 'ia' : 'simulacion';
    }
    while (!E.completa) {
      const t = E.tema;
      const texto = D.CARLOS.respuestas[t];
      E.mensajes.push({ de: 'trabajador', texto, tema: t, t: ahora() });
      const s = M.respuestaSimulada({ tema: t, texto, repreguntas: 0, estricto: true, perfil: S.perfil, reconocidas: E.reconocidas });
      if (s.reconocidas) E.reconocidas.push(...s.reconocidas);
      E.respuestas[t] = E.respuestas[t] ? `${E.respuestas[t]} ${texto}` : texto;
      E.mensajes.push({ de: 'bot', texto: s.mensaje, origen: 'simulacion', t: ahora() });
      E.tema += 1;
      if (E.tema >= D.TEMAS_ENTREVISTA.length) { E.tema = D.TEMAS_ENTREVISTA.length; E.completa = true; }
    }
    guardar();
  }

  async function finalizarEntrevista({ sinConfirmar = false, navegar = true } = {}) {
    const E = S.entrevista;
    const respondidos = E.respuestas.filter((r) => r && r.trim()).length;
    if (!respondidos) { aviso('Responde al menos una pregunta antes de finalizar.', 'error'); return false; }
    if (UI.escribiendo || UI.reproduciendo) { aviso('Espera a que el asistente termine de responder.', 'aviso'); return false; }
    if (!sinConfirmar && !E.completa) {
      const ok = await confirmar({
        titulo: '¿Finalizar la entrevista?',
        texto: `Respondiste ${respondidos} de 6 temas. Puedes finalizar ahora, pero la ficha tendrá menos información.`,
        aceptar: 'Finalizar', cancelar: 'Seguir conversando',
      });
      if (!ok) return false;
    }
    E.finalizada = true;
    guardar();
    await generarFicha();
    if (navegar) ir('ficha');
    return true;
  }

  // ================================================================= ficha

  async function generarFicha() {
    const E = S.entrevista;
    const perfil = S.perfil;
    let ficha = null;
    let fallo = '';
    if (E.modo === 'ia' && usarIA()) {
      const proceso = mostrarProceso(['Gemini analiza la entrevista y propone habilidades con citas', 'Se verifica que cada cita esté en las palabras del trabajador', 'Se organiza la ficha de conocimiento']);
      try {
        const res = await IA.extraer({
          catalogo: D.HABILIDADES.map((h) => ({ id: h.id, nombre: h.nombre, descripcion: h.descripcion })),
          perfil: { ocupacion: perfil.ocupacion, anios: perfil.anios, funciones: perfil.funciones, conocimientos: perfil.conocimientos, habilidades: perfil.habilidades, intereses: perfil.intereses },
          temas: D.TEMAS_ENTREVISTA.map((t) => ({ id: t.id, titulo: t.titulo })),
          respuestas: E.respuestas,
        });
        proceso.avanzar(1);
        await espera(500);
        const v = M.validarExtraccionIA(res, perfil, E.respuestas);
        if (!v.habilidades.length) throw new Error('La IA no devolvió habilidades con citas verificables.');
        proceso.avanzar(2);
        await espera(400);
        const ids = v.habilidades.map((h) => h.id);
        const reglas = M.seccionesPorReglas(perfil, E.respuestas, ids);
        const o = (lista, alterna) => (lista.length ? lista : alterna);
        ficha = {
          origen: 'ia', modelo: res.modelo || null,
          habilidades: v.habilidades, descartadas: v.descartadas,
          procedimientos: o(M.listaTextos(res.procedimientos, 5), reglas.procedimientos),
          problemas: o(M.listaTextos(res.problemas, 4), reglas.problemas),
          experiencias: o(M.listaTextos(res.experiencias, 4), reglas.experiencias),
          tacito: o(M.listaTextos(res.conocimiento_tacito, 4), reglas.tacito),
          recomendaciones: o(M.listaTextos(res.recomendaciones, 5), reglas.recomendaciones),
          resumen: M.recortar(res.resumen || '', 600) || M.resumenPorReglas(perfil, v.habilidades, E.respuestas),
        };
      } catch (err) {
        fallo = err.message || 'Error desconocido.';
      }
      proceso.cerrar();
    } else {
      const proceso = mostrarProceso(['Se buscan habilidades con palabras clave (reglas predefinidas)', 'Se descartan las que el trabajador dijo no manejar', 'Se organiza la ficha de conocimiento']);
      for (let i = 1; i < 3; i++) { await espera(380); proceso.avanzar(i); }
      await espera(300);
      proceso.cerrar();
    }
    if (!ficha) {
      const ex = M.extraerPorReglas(perfil, E.respuestas);
      const sec = M.seccionesPorReglas(perfil, E.respuestas, ex.habilidades.map((h) => h.id));
      ficha = { origen: 'reglas', habilidades: ex.habilidades, descartadas: ex.descartadas, ...sec, resumen: M.resumenPorReglas(perfil, ex.habilidades, E.respuestas), fallo };
      if (fallo) aviso('No fue posible usar la IA para la ficha. Se generó con reglas predefinidas.', 'aviso', 6000);
    }
    ficha.creada = ahora();
    ficha.revisada = false;
    ficha.guardada = false;
    S.ficha = ficha;
    S.revision = nuevaRevision();
    S.ruta = null;
    S.matrizVista = false;
    S.hipotesis = [];
    S.perfilInteres = null;
    guardar();
  }

  const SECCIONES_FICHA = [
    ['procedimientos', 'Procedimientos que domina', 'Pasos que conoce por experiencia.'],
    ['problemas', 'Problemas que sabe solucionar', 'Fallas o situaciones que ha resuelto.'],
    ['experiencias', 'Experiencias relevantes', 'Lo que respalda su trayectoria.'],
    ['tacito', 'Conocimiento práctico', 'Cómo se da cuenta de las cosas y los trucos que aprendió con los años.'],
    ['recomendaciones', 'Recomendaciones para documentar este conocimiento', 'Acciones concretas para que no se pierda.'],
  ];

  function vistaFicha() {
    if (!accesible('ficha')) {
      return conRiel('ficha', cabeza({ paso: 'Paso 3 de 7', titulo: 'Ficha de conocimiento' }) +
        bloqueado('Todavía no hay ficha', 'La ficha se genera al finalizar la entrevista.', '<a class="btn btn--primario" href="#entrevista">Ir a la entrevista</a>'));
    }
    const F = S.ficha;
    const origen = F.origen === 'ia'
      ? `<span class="insignia insignia--ia">Generada con IA (Gemini) y verificada por reglas</span>`
      : `<span class="insignia insignia--sim">Generada con reglas predefinidas (simulación)</span>`;
    const yaTiene = new Set(F.habilidades.map((h) => h.id));
    const disponibles = D.HABILIDADES.filter((h) => !yaTiene.has(h.id));
    const habilidades = F.habilidades.map((h) => `
      <li class="habilidad">
        <div><h4>${esc(nombreHab(h.id))}</h4>
          <div class="habilidad__meta">${chip(D.habilidad[h.id] ? D.habilidad[h.id].area : '')}${h.origen === 'trabajador' ? chip('Agregada por el trabajador', 'insignia--aviso') : h.origen === 'ia' ? chip(h.ajustada ? 'Cita ajustada a sus palabras' : 'Cita verificada', 'insignia--ok') : chip('Encontrada por reglas', 'insignia--sim')}</div>
        </div>
        <button type="button" class="btn btn--fantasma btn--chico" data-accion="quitar-habilidad" data-id="${esc(h.id)}" aria-label="Quitar ${esc(nombreHab(h.id))}">Quitar</button>
        <blockquote class="cita">«${esc(h.evidencia)}»<small>${esc(h.fuente)}</small></blockquote>
      </li>`).join('');
    const descartadas = (F.descartadas || []).map((d) => `<li><strong>${esc(d.nombre)}</strong>${esc(d.motivo)}${d.cita ? `<q>${esc(d.cita)}</q>` : ''}</li>`).join('');
    const secciones = SECCIONES_FICHA.map(([clave, titulo, ayuda]) => `
      <div class="seccion-ficha">
        <h3>${titulo}</h3><p class="apagado">${ayuda}</p>
        <ul class="editable">${(F[clave] || []).map((t, i) => `
          <li><label class="oculto-visual" for="f-${clave}-${i}">${titulo}, elemento ${i + 1}</label>
          <textarea id="f-${clave}-${i}" data-lista="${clave}" data-i="${i}" rows="2">${esc(t)}</textarea>
          <button type="button" class="btn btn--fantasma btn--chico" data-accion="quitar-item" data-lista="${clave}" data-i="${i}">Quitar</button></li>`).join('')}
        </ul>
        <button type="button" class="btn btn--chico" style="margin-top:10px" data-accion="agregar-item" data-lista="${clave}">Agregar</button>
      </div>`).join('');

    return conRiel('ficha', `
      ${cabeza({ paso: 'Paso 3 de 7', titulo: `Ficha de conocimiento de ${S.perfil.nombre}`, texto: 'Revisa y corrige la información antes de guardarla. Puedes quitar, editar o agregar lo que haga falta.', acciones: '<button type="button" class="btn" data-accion="imprimir" data-que="ficha">Imprimir o guardar en PDF</button>' })}
      ${F.desactualizada ? caja('aviso', 'Cambiaste el perfil después de generar la ficha. <button type="button" class="btn btn--chico" data-accion="regenerar-ficha" style="margin-left:6px">Volver a generar la ficha</button>') : ''}
      ${F.fallo ? caja('aviso', `No fue posible usar la IA (${esc(F.fallo)}). Esta ficha se generó con reglas predefinidas.`) : ''}
      <div class="panel" ${F.desactualizada || F.fallo ? 'style="margin-top:20px"' : ''}>
        <div class="panel__cabeza"><h2 style="font-size:24px">Resumen</h2>${origen}</div>
        <p>${esc(F.resumen)}</p>
      </div>
      <div class="panel">
        <div class="panel__cabeza"><h2 style="font-size:24px">Conocimientos técnicos identificados</h2>${chip(`${F.habilidades.length} con respaldo`, 'insignia--ok')}
          <p>Cada habilidad muestra la frase del trabajador que la respalda. Si una no es correcta, quítala.</p></div>
        ${F.habilidades.length ? `<ul class="habilidades">${habilidades}</ul>` : caja('aviso', 'No se identificaron habilidades con respaldo. Puedes agregarlas a mano.')}
        <details style="margin-top:18px">
          <summary style="cursor:pointer;font-weight:600">Agregar una habilidad que no aparece</summary>
          <form data-form="agregar-habilidad" class="rejilla" style="margin-top:14px" novalidate>
            <div class="campo"><label for="nueva-hab">Habilidad</label>
              <select id="nueva-hab" name="id" required><option value="">Seleccione una habilidad</option>${disponibles.map((h) => `<option value="${h.id}">${esc(h.nombre)}</option>`).join('')}</select></div>
            <div class="campo"><label for="nueva-evidencia">¿Dónde o cómo la ha usado?</label><span class="campo__ayuda">En sus palabras. Esto queda como respaldo.</span>
              <textarea id="nueva-evidencia" name="evidencia" rows="2" required maxlength="400"></textarea></div>
            <div><button type="submit" class="btn btn--chico">Agregar habilidad</button></div>
          </form>
        </details>
      </div>
      ${descartadas ? `<div class="panel"><div class="panel__cabeza"><h2 style="font-size:22px">Revisadas y no incluidas</h2><p>Transparencia: lo que se propuso o se mencionó, pero no quedó en la ficha, y por qué.</p></div><ul class="descartadas">${descartadas}</ul></div>` : ''}
      <div class="panel">${secciones}</div>
      <div class="panel">
        <label class="casilla"><input type="checkbox" data-accion-cambio="revisada" ${F.revisada ? 'checked' : ''}><span><strong>Revisé la ficha y la información es correcta.</strong> Las habilidades que quedan aquí se usan para la matriz y la ruta.</span></label>
        <div class="formulario-pie">
          <span class="apagado pequeno">${F.guardada ? `Guardada el ${esc(fecha(F.fechaGuardado)).replace(/\.$/, '')}.` : 'Todavía no se ha guardado.'}</span>
          <div class="acciones">
            ${F.guardada ? '<a class="btn" href="#matriz">Ver matriz de habilidades</a>' : ''}
            <button type="button" class="btn btn--primario" data-accion="guardar-ficha" ${F.revisada ? '' : 'disabled'}>${F.guardada ? 'Guardar cambios' : 'Guardar ficha'}</button>
          </div>
        </div>
      </div>`);
  }

  // ================================================================ matriz

  function vistaMatriz() {
    if (!accesible('matriz')) {
      return conRiel('matriz', cabeza({ paso: 'Paso 4 de 7', titulo: 'Matriz de habilidades' }) +
        bloqueado('Primero guarda la ficha', 'La matriz usa las habilidades que confirmaste en la ficha.', '<a class="btn btn--primario" href="#ficha">Ir a la ficha</a>'));
    }
    if (!S.matrizVista) { S.matrizVista = true; guardar(); }
    const ids = habilidadesActivas();
    const rec = recomendacion();
    const hip = S.hipotesis.filter((h) => !ids.includes(h));
    const conHip = hip.length ? M.matriz([...ids, ...hip]) : null;
    const brechas = [...new Set(rec.filas.flatMap((f) => f.faltan))];
    const n = rec.filas.length;
    const filas = rec.filas.map((f, idx) => {
      const sug = f.perfil.id === rec.sugerido;
      const h = conHip && conHip.find((x) => x.perfil.id === f.perfil.id);
      return `<tr class="${sug ? 'fila-sugerida' : ''}">
        ${idx === 0 ? `<td rowspan="${n}" class="celda-ocupacion" data-l="Ocupación actual"><strong>${esc(S.perfil.ocupacion)}</strong><span class="apagado pequeno">${esc(S.perfil.anios)} años de experiencia</span></td>` : ''}
        <td data-l="Habilidades identificadas"><div class="chips">${f.tiene.map((id) => chip(nombreHab(id), 'insignia--ok')).join('') || '<span class="apagado">Ninguna todavía</span>'}</div></td>
        <td data-l="Posible perfil y cobertura"><div class="perfil-celda">
          <strong>${esc(f.perfil.nombre)}</strong>${sug && rec.porInteres ? chip('Coincide con sus intereses', 'insignia--ia') : sug ? chip('Mayor cobertura') : ''}
          <div class="cobertura"><strong>${f.porcentaje} %</strong><div class="cobertura__barra"><i style="width:${f.porcentaje}%"></i></div>
            <span class="apagado pequeno">${f.tiene.length} de ${f.perfil.requisitos.length} requisitos con evidencia</span>
            ${h && h.porcentaje !== f.porcentaje ? `<span class="pequeno">Con lo seleccionado: <b>${h.porcentaje} %</b></span><div class="cobertura__barra"><i class="hipotesis" style="width:${h.porcentaje}%"></i></div>` : ''}</div>
          <button type="button" class="btn btn--chico" data-accion="motivo" data-id="${f.perfil.id}">Ver motivo</button></div></td>
        <td data-l="Capacitación necesaria">${f.faltan.length ? `<ul style="list-style:none;display:grid;gap:6px">${modulosQueCierran(f.perfil, f.faltan).map((m) => `<li>${esc(m.titulo)} <span class="apagado pequeno">(${m.horas} h)</span></li>`).join('')}</ul><span class="apagado pequeno">Módulos sugeridos</span>` : '<span class="apagado">Sin brechas en este perfil</span>'}</td>
      </tr>`;
    }).join('');
    return conRiel('matriz', `
      ${cabeza({ paso: 'Paso 4 de 7', titulo: 'Matriz de habilidades transferibles', texto: 'Relaciona la ocupación actual con posibles perfiles laborales. La cobertura es la parte de los requisitos del perfil que está respaldada por evidencia: 100 × habilidades respaldadas ÷ requisitos del perfil.' })}
      ${caja('info', '<strong>Son posibilidades orientativas</strong>, no certificaciones ni garantías de empleo. Una habilidad sin evidencia no significa que la persona no la tenga: solo que no apareció en sus respuestas.')}
      <div class="tabla-envoltura" style="margin-top:20px">
        <table class="stack">
          <thead><tr><th scope="col" class="flujo">Ocupación actual</th><th scope="col" class="flujo">Habilidades identificadas</th><th scope="col" class="flujo">Posible perfil y cobertura</th><th scope="col">Capacitación necesaria</th></tr></thead>
          <tbody>${filas}</tbody>
        </table>
      </div>
      ${brechas.length ? `<div class="panel" style="margin-top:20px">
        <h3>¿Qué pasa si aprende…?</h3>
        <p class="apagado pequeno" style="margin-top:4px">Seleccione temas para ver cómo cambiaría la cobertura. Es solo una simulación: no cambia la ficha.</p>
        <div class="que-pasa">${brechas.map((id) => `<button type="button" data-accion="hipotesis" data-id="${id}" aria-pressed="${S.hipotesis.includes(id)}">${esc(nombreHab(id))}</button>`).join('')}</div>
      </div>` : ''}
      <div class="formulario-pie">
        <span class="apagado pequeno">No se usan la edad, el nivel educativo ni el nombre para calcular la matriz.</span>
        <a class="btn btn--primario" href="#ruta">Ver ruta de aprendizaje</a>
      </div>`);
  }

  function abrirMotivo(perfilId) {
    const p = D.perfil[perfilId];
    const ids = habilidadesActivas();
    const c = M.cobertura(p, ids);
    const evid = Object.fromEntries((S.ficha ? S.ficha.habilidades : []).map((h) => [h.id, h]));
    const rec = recomendacion();
    const items = p.requisitos.map((id) => {
      if (c.tiene.includes(id)) {
        const h = evid[id];
        return `<li style="padding:10px 0;border-bottom:1px solid var(--line-2)"><strong>${esc(nombreHab(id))}</strong> ${chip('Con evidencia', 'insignia--ok')}<blockquote class="cita" style="margin-top:6px">«${esc(h ? h.evidencia : '')}»<small>${esc(h ? h.fuente : '')}</small></blockquote></li>`;
      }
      return `<li style="padding:10px 0;border-bottom:1px solid var(--line-2)"><strong>${esc(nombreHab(id))}</strong> ${chip('Sin evidencia todavía', 'insignia--sim')}<p class="apagado pequeno" style="margin-top:4px">Se trabaja en el módulo «${esc((modulosQueCierran(p, [id])[0] || {}).titulo || D.TEMAS[id].base.titulo)}».</p></li>`;
    }).join('');
    abrirModal(`
      <h2>${esc(p.nombre)}</h2>
      <p>${esc(p.descripcion)}</p>
      <div class="totales" style="margin-top:16px">
        <div><span>Cobertura</span><strong>${c.porcentaje} %</strong></div>
        <div><span>Cálculo</span><strong>100 × ${c.tiene.length} ÷ ${p.requisitos.length}</strong></div>
      </div>
      ${perfilId === rec.sugerido && rec.porInteres ? caja('ok', 'Este perfil coincide con los intereses que la persona expresó.') : ''}
      <h3 style="margin-top:20px">Requisitos del perfil</h3>
      <ul style="list-style:none">${items}</ul>
      <p class="apagado pequeno" style="margin-top:14px">No se tuvieron en cuenta la edad, el nivel educativo ni el nombre. Es una posibilidad orientativa: no es una certificación ni una garantía de empleo.</p>
      <div class="modal__pie"><button type="button" class="btn btn--primario" data-cerrar data-foco>Entendido</button></div>`, { etiqueta: `Motivo: ${p.nombre}` });
  }

  // ================================================================== ruta

  // Módulos del perfil que trabajan las habilidades indicadas (sin repetir).
  function modulosQueCierran(perfil, ids) {
    return (perfil.modulos || []).filter((m) => m.cubre.some((id) => ids.includes(id)));
  }

  function asegurarRuta() {
    const id = perfilElegido();
    if (!S.ruta || S.ruta.perfilId !== id) {
      S.ruta = M.generarRuta(id, habilidadesActivas());
      S.perfilInteres = id;
      guardar();
    }
  }

  function etapaHTML(e, i, { editable = false, total = 0 } = {}) {
    const semanas = M.semanasEtapa(e.horas, S.perfil.horas);
    const marcas = [e.tipo === 'modulo'
      ? chip(e.cierra ? 'Cierra brechas' : 'Refuerza lo que ya sabe', e.cierra ? 'insignia--sim' : 'insignia--ok')
      : chip(TIPO_ETAPA[e.tipo] || 'Etapa', e.tipo === 'brecha' ? 'insignia--sim' : e.tipo === 'orientador' ? 'insignia--aviso' : '')];
    if (e.editada) marcas.push(chip('Ajustada por el orientador', 'insignia--aviso'));
    const edicion = editable ? `
      <div class="etapa__editar">
        <label class="oculto-visual" for="h-${e.id}">Horas de la etapa ${i + 1}</label>
        <input type="number" id="h-${e.id}" min="1" max="400" value="${esc(e.horas)}" data-etapa-horas="${e.id}"> <span class="apagado pequeno">horas</span>
        <button type="button" class="btn btn--fantasma btn--chico" data-accion="mover-etapa" data-id="${e.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir etapa">${ICONO.arriba}</button>
        <button type="button" class="btn btn--fantasma btn--chico" data-accion="mover-etapa" data-id="${e.id}" data-dir="1" ${i === total - 1 ? 'disabled' : ''} aria-label="Bajar etapa">${ICONO.abajo}</button>
        <button type="button" class="btn btn--fantasma btn--chico" data-accion="quitar-etapa" data-id="${e.id}">Quitar</button>
      </div>` : '';
    return `<li class="etapa etapa--${e.tipo}">
      <span class="etapa__num">${i + 1}</span>
      <div class="etapa__cuerpo">
        <div class="etapa__cabeza"><h3>${esc(e.titulo)}</h3><div class="acciones" style="gap:6px">${marcas.join('')}</div></div>
        <p>${e.temas ? '<b>Objetivo:</b> ' : ''}${esc(e.objetivo)}</p>
        ${e.temas && e.temas.length ? `<p class="etapa__temas"><b>Temas sugeridos:</b> ${esc(e.temas.join('; '))}.</p>` : ''}
        <div class="etapa__meta"><span>Dificultad <b>${esc(e.dificultad)}</b></span><span>Duración estimada <b>${esc(e.horas)} h</b>${semanas ? (semanas === 1 ? ' (una semana)' : ` (unas ${semanas} semanas)`) : ''}</span><span>Modalidad <b>${esc((S.perfil.modalidad || '').toLowerCase() || 'por definir')}</b></span></div>
        ${e.motivo ? `<p class="etapa__motivo">${esc(e.motivo)}</p>` : ''}
        ${edicion}
      </div>
    </li>`;
  }

  function totalesRuta() {
    const horas = M.horasTotales(S.ruta);
    const h = Number(S.perfil.horas) || 0;
    const semanas = h ? Math.ceil(horas / h) : null;
    return `<div class="totales">
      <div><span>Módulos</span><strong>${S.ruta.etapas.length}</strong></div>
      <div><span>Horas estimadas</span><strong>${horas}</strong></div>
      <div><span>Duración a ${h} h por semana</span><strong>${semanas ? `${semanas} semanas` : '—'}</strong></div>
      <div><span>Modalidad</span><strong>${esc(S.perfil.modalidad || '—')}</strong></div>
    </div>`;
  }

  function vistaRuta() {
    if (!accesible('ruta')) {
      return conRiel('ruta', cabeza({ paso: 'Paso 5 de 7', titulo: 'Ruta de aprendizaje' }) +
        bloqueado('Primero guarda la ficha', 'La ruta se construye con las habilidades confirmadas en la ficha.', '<a class="btn btn--primario" href="#ficha">Ir a la ficha</a>'));
    }
    asegurarRuta();
    const rec = recomendacion();
    const elegido = S.ruta.perfilId;
    const p = D.perfil[elegido];
    const c = M.cobertura(p, habilidadesActivas());
    const opciones = rec.filas.map((f) => `
      <label class="perfil-opcion"><input type="radio" name="perfil-interes" value="${f.perfil.id}" data-accion-cambio="perfil-interes" ${f.perfil.id === elegido ? 'checked' : ''}>
        <span class="perfil-opcion__caja"><span class="perfil-opcion__fila"><strong>${esc(f.perfil.nombre)}</strong><b>${f.porcentaje} %</b></span>
        <span class="apagado pequeno">${esc(f.perfil.descripcion)}</span>
        ${f.perfil.id === rec.sugerido && rec.porInteres ? `<span>${chip('Coincide con sus intereses', 'insignia--ia')}</span>` : ''}</span>
      </label>`).join('');
    const estado = S.revision.estado;
    const envio = estado === 'sin_enviar'
      ? `<div class="formulario-pie"><span class="apagado pequeno">La ruta no es definitiva hasta que la revise una persona orientadora.</span><button type="button" class="btn btn--primario" data-accion="enviar-revision">Enviar a revisión del orientador</button></div>`
      : `<div class="formulario-pie"><span>Estado de la revisión: ${chip(ESTADOS[estado], CLASE_ESTADO[estado])}</span><a class="btn btn--primario" href="#resultado">Ver resultado</a></div>`;
    return conRiel('ruta', `
      ${cabeza({ paso: 'Paso 5 de 7', titulo: 'Ruta personalizada de reconversión', texto: 'Organiza la capacitación en tres módulos cortos según lo que la persona ya sabe, lo que le falta para el perfil elegido y su tiempo disponible.' })}
      <div class="panel">
        <h3>Perfil laboral de interés</h3>
        <p class="apagado pequeno" style="margin:4px 0 14px">Se propone el que coincide con sus intereses. La persona decide.</p>
        <div class="perfiles-opciones">${opciones}</div>
      </div>
      ${caja('aviso', `<strong>Temas de capacitación sugeridos, no cursos verificados.</strong> Antes de inscribirse, consulte la oferta vigente del SENA u otras entidades educativas y confirme requisitos, fechas y costos. <a href="${SENA}" target="_blank" rel="noopener">Sitio oficial del SENA</a>`)}
      <div class="panel">
        <div class="rejilla rejilla--2">
          <div><h4>Habilidades que ya posee</h4><div class="chips" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${c.tiene.map((id) => chip(nombreHab(id), 'insignia--ok')).join('') || '<span class="apagado">Ninguna de las requeridas todavía</span>'}</div></div>
          <div><h4>Habilidades por desarrollar</h4><div class="chips" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${c.faltan.map((id) => chip(nombreHab(id), 'insignia--sim')).join('') || '<span class="apagado">Ninguna: cumple los requisitos con evidencia</span>'}</div></div>
        </div>
        <div style="margin-top:20px">${totalesRuta()}</div>
        <ul class="notas">${M.notasRuta(S.perfil, S.ruta).map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      </div>
      <div class="panel">
        <div class="panel__cabeza"><h2 style="font-size:24px">Orden de aprendizaje</h2>${chip(`Para: ${p.nombre}`)}</div>
        <ol class="ruta">${S.ruta.etapas.map((e, i) => etapaHTML(e, i)).join('')}</ol>
      </div>
      ${envio}`);
  }

  function enviarARevision({ silencioso = false } = {}) {
    asegurarRuta();
    S.revision.estado = 'pendiente';
    S.revision.enviada = ahora();
    S.revision.historial.unshift({ t: ahora(), texto: `Ruta enviada a revisión (${D.perfil[S.ruta.perfilId].nombre}).` });
    guardar();
    if (!silencioso) aviso('Ruta enviada a revisión del orientador.');
  }

  // ============================================================ resultado

  function vistaResultado() {
    if (!accesible('resultado')) {
      return conRiel('resultado', cabeza({ paso: 'Paso 7 de 7', titulo: 'Resultado final' }) +
        bloqueado('Todavía no hay resultado', 'El resultado aparece cuando la ruta se envía a revisión del orientador.', '<a class="btn btn--primario" href="#ruta">Ir a la ruta</a>'));
    }
    const R = S.revision;
    const p = D.perfil[S.ruta.perfilId];
    const textos = {
      pendiente: ['Tu ruta está en revisión', 'Una persona orientadora debe revisarla antes de que sea definitiva.'],
      aprobada: ['Tu ruta fue aprobada', `La aprobó la persona orientadora el ${fechaLarga(R.fecha)}.`],
      ajustes: ['El orientador pidió ajustes', 'Revisa sus observaciones y ajusta la ruta o el perfil elegido.'],
      rechazada: ['La ruta propuesta no fue aprobada', 'Revisa las observaciones y elige otro perfil de interés.'],
    }[R.estado];
    const acciones = {
      pendiente: '<button type="button" class="btn btn--azul" data-accion="rol" data-rol="orientador">Ver como orientador</button>',
      aprobada: '<button type="button" class="btn btn--primario" data-accion="imprimir" data-que="resultado">Imprimir o guardar en PDF</button>',
      ajustes: '<a class="btn btn--primario" href="#ruta">Revisar mi ruta</a>',
      rechazada: '<a class="btn btn--primario" href="#ruta">Elegir otro perfil</a>',
    }[R.estado];
    const c = M.cobertura(p, habilidadesActivas());
    return conRiel('resultado', `
      ${cabeza({ paso: 'Paso 7 de 7', titulo: 'Resultado final' })}
      <div class="panel decision">
        <div>
          <h2>${esc(textos[0])}</h2>
          <p style="margin-top:8px">${esc(textos[1])}</p>
          ${R.observaciones && R.estado !== 'pendiente' ? `<blockquote class="cita" style="margin-top:16px">«${esc(R.observaciones)}»<small>Observación del orientador</small></blockquote>` : ''}
          ${R.estado === 'pendiente' ? `<p class="apagado pequeno" style="margin-top:12px">En esta demostración, cambia a la vista Orientador para revisarla.</p>` : ''}
          <div class="acciones" style="margin-top:18px">${acciones}</div>
        </div>
        ${sello(R.estado, R.estado !== 'pendiente' ? 'sello--entra' : '')}
      </div>
      <div class="panel">
        <div class="panel__cabeza"><h2 style="font-size:24px">${esc(p.nombre)}</h2>${chip(`Cobertura actual ${c.porcentaje} %`, 'insignia--ok')}</div>
        ${totalesRuta()}
        <ol class="ruta" style="margin-top:12px">${S.ruta.etapas.map((e, i) => etapaHTML(e, i)).join('')}</ol>
      </div>
      ${R.estado === 'aprobada' ? `<div class="panel"><h3>Próximos pasos</h3><ul class="lista-check" style="margin-top:12px">
        <li>Consultar la oferta vigente del SENA u otras entidades para los temas de la ruta y verificar requisitos, fechas y modalidad. <a href="${SENA}" target="_blank" rel="noopener">Sitio oficial del SENA</a></li>
        <li>Empezar por la validación de la experiencia con la persona orientadora.</li>
        <li>Actualizar la ficha de conocimiento a medida que avance.</li>
      </ul></div>` : ''}
      ${caja('info', 'Esta orientación no garantiza empleo ni reemplaza la orientación profesional. Las decisiones sobre la formación son de la persona trabajadora.')}`);
  }

  // =========================================================== orientador

  const COLA_FICTICIA = [
    { codigo: 'T-031', perfil: 'Inspector(a) de calidad', estado: 'aprobada', fecha: 'hace 2 días' },
    { codigo: 'T-027', perfil: 'Operador(a) de procesos automatizados', estado: 'ajustes', fecha: 'hace 3 días' },
  ];

  function vistaOrientador() {
    const hayCaso = S.ruta && S.revision.estado !== 'sin_enviar';
    const filaCaso = hayCaso ? `<tr class="fila-sugerida"><td data-l="Trabajador"><strong>${esc(S.perfil.nombre)}</strong>${S.esDemo ? '<br><span class="apagado pequeno">caso ficticio</span>' : ''}</td><td data-l="Perfil de interés">${esc(D.perfil[S.ruta.perfilId].nombre)}</td><td data-l="Enviada">${esc(fecha(S.revision.enviada))}</td><td data-l="Estado">${chip(ESTADOS[S.revision.estado], CLASE_ESTADO[S.revision.estado])}</td><td data-l="Acción"><span class="apagado pequeno">En revisión abajo</span></td></tr>` : '';
    const cola = `<div class="tabla-envoltura"><table class="stack">
      <thead><tr><th scope="col">Trabajador</th><th scope="col">Perfil de interés</th><th scope="col">Enviada</th><th scope="col">Estado</th><th scope="col"><span class="oculto-visual">Acción</span></th></tr></thead>
      <tbody>${filaCaso}${COLA_FICTICIA.map((f) => `<tr><td data-l="Trabajador">${f.codigo}<br><span class="apagado pequeno">ejemplo ficticio</span></td><td data-l="Perfil de interés">${esc(f.perfil)}</td><td data-l="Enviada">${f.fecha}</td><td data-l="Estado">${chip(ESTADOS[f.estado], CLASE_ESTADO[f.estado])}</td><td data-l="Acción"><span class="apagado pequeno">Solo lectura</span></td></tr>`).join('')}</tbody>
    </table></div>`;
    const intro = cabeza({ titulo: 'Panel del orientador', texto: 'Revise el perfil, la entrevista y las habilidades; ajuste la ruta y registre su decisión.' }) +
      caja('info', '<strong>Las recomendaciones automáticas necesitan revisión humana</strong> antes de considerarse definitivas. Usted puede validar o descartar habilidades, editar la ruta y aprobarla, pedir ajustes o rechazarla.');
    if (!hayCaso) {
      return `<div class="contenedor app app--sin-riel"><section class="vista">${intro}
        <h2 style="font-size:22px;margin:28px 0 12px">Cola de revisión</h2>${cola}
        <div class="vacio" style="margin-top:24px"><h2>No hay rutas de esta sesión por revisar</h2><p>Cuando la persona trabajadora envíe su ruta, aparecerá aquí. También puede cargar el caso ficticio de Carlos.</p>
        <div class="acciones"><button type="button" class="btn btn--primario" data-accion="cargar-carlos">Cargar el caso de Carlos</button><button type="button" class="btn" data-accion="rol" data-rol="trabajador">Ver como trabajador</button></div></div>
      </section></div>`;
    }
    const R = S.revision;
    const E = S.entrevista;
    const p = S.perfil;
    const c = M.cobertura(D.perfil[S.ruta.perfilId], habilidadesActivas());
    const datos = [['Ocupación', p.ocupacion], ['Años de experiencia', p.anios], ['Nivel educativo', p.nivel || 'No indicado'], ['Tiempo para estudiar', `${p.horas} horas por semana`], ['Modalidad preferida', p.modalidad], ['Intereses', p.intereses || 'No indicados']];
    const resumen = M.resumenEntrevista(E.respuestas).map((r) => `<li><strong>${esc(r.tema.titulo)}</strong><p>${r.texto ? esc(M.recortar(r.texto, 260)) : '<span class="apagado">Sin respuesta</span>'}</p></li>`).join('');
    const conversacion = E.mensajes.map((m) => `<p style="margin:6px 0"><b>${m.de === 'trabajador' ? esc(p.nombre) : m.de === 'bot' ? 'Asistente' : 'Aviso'}:</b> ${esc(m.texto)}</p>`).join('');
    const habilidades = S.ficha.habilidades.map((h) => {
      const ev = R.evaluacion[h.id] || 'validada';
      const origen = h.origen === 'ia' ? chip(h.ajustada ? 'IA, cita ajustada' : 'IA, cita verificada', 'insignia--ok') : h.origen === 'trabajador' ? chip('Agregada por el trabajador', 'insignia--aviso') : chip('Reglas', 'insignia--sim');
      return `<li class="${ev === 'descartada' ? 'descartada' : ''}">
        <div><strong>${esc(nombreHab(h.id))}</strong>${origen}<q>${esc(h.evidencia)}</q><small>${esc(h.fuente)}</small></div>
        <div class="evaluacion" role="group" aria-label="Evaluación de ${esc(nombreHab(h.id))}">
          ${[['validada', 'Validada'], ['por_verificar', 'Por verificar'], ['descartada', 'Descartar']].map(([v, t]) => `<button type="button" data-accion="evaluar" data-id="${esc(h.id)}" data-valor="${v}" aria-pressed="${ev === v}">${t}</button>`).join('')}
        </div>
      </li>`;
    }).join('');
    const n = S.ruta.etapas.length;
    const etapas = S.ruta.etapas.map((e, i) => `<tr>
      <td data-l="Orden"><span class="etapa__num" style="width:34px;height:34px;font-size:15px">${i + 1}</span></td>
      <td data-l="Módulo"><strong>${esc(e.titulo)}</strong><div class="acciones" style="gap:6px;margin-top:6px">${chip(TIPO_ETAPA[e.tipo] || 'Etapa', e.tipo === 'brecha' ? 'insignia--sim' : e.tipo === 'orientador' ? 'insignia--aviso' : '')}${e.editada ? chip('Ajustada', 'insignia--aviso') : ''}</div></td>
      <td data-l="Dificultad">${esc(e.dificultad)}</td>
      <td data-l="Horas"><label class="oculto-visual" for="h-${e.id}">Horas de la etapa ${i + 1}</label><input type="number" id="h-${e.id}" min="1" max="400" value="${esc(e.horas)}" data-etapa-horas="${e.id}"></td>
      <td data-l="Acciones"><div class="acciones">
        <button type="button" class="btn btn--fantasma btn--chico" data-accion="mover-etapa" data-id="${e.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir etapa ${i + 1}">${ICONO.arriba}</button>
        <button type="button" class="btn btn--fantasma btn--chico" data-accion="mover-etapa" data-id="${e.id}" data-dir="1" ${i === n - 1 ? 'disabled' : ''} aria-label="Bajar etapa ${i + 1}">${ICONO.abajo}</button>
        <button type="button" class="btn btn--fantasma btn--chico" data-accion="quitar-etapa" data-id="${e.id}">Quitar</button></div></td>
    </tr>`).join('');
    const temasCatalogo = Object.entries(D.TEMAS).flatMap(([id, t]) => [[`${id}|base`, t.base.titulo], [`${id}|profundizacion`, t.profundizacion.titulo]]);
    const estados = ['pendiente', 'aprobada', 'ajustes', 'rechazada'];
    return `<div class="contenedor app app--sin-riel"><section class="vista">
      ${intro}
      <h2 style="font-size:22px;margin:28px 0 12px">Cola de revisión</h2>
      ${cola}
      <div class="rejilla rejilla--lado" style="margin-top:24px">
        <div class="panel">
          <div class="panel__cabeza"><h2 style="font-size:24px">Habilidades de ${esc(p.nombre)}</h2>${chip(`Cobertura del perfil: ${c.porcentaje} %`, 'insignia--ok')}
            <p>Cada una trae la frase que la respalda. Descartar una habilidad la quita de la matriz y del cálculo de la ruta.</p></div>
          <ul class="eval-lista">${habilidades}</ul>
        </div>
        <div class="columna">
          <form class="panel" data-form="revision" novalidate>
            <div class="decision-cabeza"><h2 style="font-size:24px">Decisión</h2>${sello(R.estado === 'sin_enviar' ? 'pendiente' : R.estado)}</div>
            <fieldset class="campo" style="margin-top:6px"><legend>Estado de la recomendación</legend>
              <div class="estados">${estados.map((e) => `<label class="opcion"><input type="radio" name="estado" value="${e}" ${R.estado === e ? 'checked' : ''}><span style="width:100%">${ESTADOS[e]}</span></label>`).join('')}</div>
            </fieldset>
            <div class="campo" style="margin-top:16px"><label for="observaciones">Observaciones</label>
              <span class="campo__ayuda" id="ayuda-obs">Obligatorias si pide ajustes o rechaza la ruta.</span>
              <textarea id="observaciones" name="observaciones" rows="4" maxlength="800" aria-describedby="ayuda-obs">${esc(R.observaciones)}</textarea>
              ${S.esDemo ? '<button type="button" class="btn btn--fantasma btn--chico" style="justify-self:start" data-accion="observacion-sugerida">Usar observación sugerida</button>' : ''}
              <p class="campo__error" id="error-obs" hidden>Escriba una observación para explicar la decisión.</p>
            </div>
            <button type="submit" class="btn btn--primario" style="width:100%;margin-top:16px">Guardar revisión</button>
          </form>
          <div class="panel">
            <h3>Prueba de equidad</h3>
            <p class="apagado pequeno" style="margin-top:6px">Recalcula las recomendaciones cambiando la edad y el nivel educativo para comprobar que no influyen.</p>
            <button type="button" class="btn btn--chico" style="margin-top:12px" data-accion="equidad">Ejecutar prueba</button>
            <div id="resultado-equidad" style="margin-top:12px"></div>
          </div>
          <div class="panel">
            <h3>Historial de cambios</h3>
            <ul class="historial" style="margin-top:12px">${R.historial.map((h) => `<li><time>${esc(fecha(h.t))}</time><span>${esc(h.texto)}</span></li>`).join('') || '<li class="apagado">Sin cambios todavía.</li>'}</ul>
          </div>
        </div>
      </div>
      <div class="panel" style="margin-top:20px">
        <div class="panel__cabeza"><h2 style="font-size:24px">Ruta recomendada</h2>${chip(D.perfil[S.ruta.perfilId].nombre)}
          <p>Puede cambiar las horas, reordenar o quitar módulos y agregar temas del catálogo.</p></div>
        ${totalesRuta()}
        <div class="tabla-envoltura" style="margin-top:14px"><table class="stack tabla-ruta">
          <thead><tr><th scope="col">Orden</th><th scope="col">Módulo</th><th scope="col">Dificultad</th><th scope="col">Horas</th><th scope="col"><span class="oculto-visual">Acciones</span></th></tr></thead>
          <tbody>${etapas}</tbody></table></div>
        <form data-form="agregar-etapa" class="acciones" style="margin-top:14px" novalidate>
          <label class="oculto-visual" for="nueva-etapa">Tema para agregar</label>
          <select id="nueva-etapa" name="tema" style="max-width:360px"><option value="">Agregar un tema del catálogo</option>${temasCatalogo.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>
          <button type="submit" class="btn btn--chico">Agregar a la ruta</button>
          <button type="button" class="btn btn--fantasma btn--chico" data-accion="recalcular-ruta">Recalcular con las habilidades activas</button>
        </form>
      </div>
      <div class="rejilla rejilla--2" style="margin-top:20px">
        <div class="panel">
          <div class="panel__cabeza"><h2 style="font-size:24px">Perfil</h2>${S.esDemo ? chip('Caso ficticio') : ''}</div>
          <dl class="rejilla rejilla--2" style="gap:12px 24px">${datos.map(([k, v]) => `<div><dt class="apagado pequeno">${k}</dt><dd style="margin:2px 0 0">${esc(v)}</dd></div>`).join('')}</dl>
        </div>
        <div class="panel">
          <div class="panel__cabeza"><h2 style="font-size:24px">Resumen de la entrevista</h2>${E.modo === 'ia' ? chip('Entrevista con IA', 'insignia--ia') : chip('Entrevista simulada', 'insignia--sim')}</div>
          <p>${esc(S.ficha.resumen)}</p>
          <details style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">Ver el resumen por tema</summary><ul class="resumen-temas" style="margin-top:12px">${resumen}</ul></details>
          <details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">Ver la conversación completa</summary><div style="margin-top:10px;font-size:15px">${conversacion}</div></details>
        </div>
      </div>
    </section></div>`;
  }

  // Observación sugerida para la demostración, escrita a partir de los datos reales del caso.
  function observacionSugerida() {
    const p = D.perfil[S.ruta.perfilId];
    const c = M.cobertura(p, habilidadesActivas());
    const partes = [];
    if (c.tiene.length) partes.push(`Las habilidades de ${M.listaNatural(c.tiene.slice(0, 3).map((id) => M.minusculaInicial(nombreHab(id))))} están respaldadas por sus propias palabras.`);
    const mods = modulosQueCierran(p, c.faltan).map((m) => `«${m.titulo}»`);
    if (mods.length) partes.push(`Antes de inscribirse, verificar en el SENA u otra entidad la oferta vigente para ${mods.length === 1 ? 'el módulo' : 'los módulos'} ${M.listaNatural(mods)}.`);
    partes.push('Ruta aprobada como orientación.');
    return partes.join(' ');
  }

  function registrar(texto) {
    S.revision.historial.unshift({ t: ahora(), texto });
    S.revision.historial = S.revision.historial.slice(0, 40);
  }

  function guardarRevision(form) {
    const estado = (($('input[name="estado"]:checked', form) || {}).value) || 'pendiente';
    const obs = String(form.elements.observaciones.value || '').trim();
    if (['ajustes', 'rechazada'].includes(estado) && !obs) {
      $('#error-obs').hidden = false;
      form.elements.observaciones.setAttribute('aria-invalid', 'true');
      form.elements.observaciones.focus();
      aviso('Escriba una observación para explicar la decisión.', 'error');
      return;
    }
    aplicarRevision(estado, obs);
  }

  function aplicarRevision(estado, obs) {
    const antes = S.revision.estado;
    S.revision.estado = estado;
    S.revision.observaciones = obs;
    S.revision.fecha = ahora();
    registrar(`Estado: ${ESTADOS[estado]}${antes !== estado ? ` (antes: ${ESTADOS[antes]})` : ''}.${obs ? ' Con observaciones.' : ''}`);
    guardar();
    aviso(`Revisión guardada: ${ESTADOS[estado]}.`);
    render();
    const s = $('form[data-form="revision"] .sello');
    if (s && estado !== 'pendiente') s.classList.add('sello--entra');
  }

  // ================================================================ empresa

  function vistaEmpresa() {
    const B = D.EMPRESA;
    const incluir = Boolean(S.ficha && S.ficha.guardada);
    const evaluados = B.evaluados + (incluir ? 1 : 0);
    const fichas = B.fichas + (incluir ? 1 : 0);
    const rev = { ...B.revision };
    if (incluir && S.revision.estado !== 'sin_enviar') rev[S.revision.estado] += 1;
    const habs = { ...B.habilidades };
    if (incluir) for (const id of habilidadesActivas()) habs[id] = (habs[id] || 0) + 1;
    const rutas = { ...B.rutas };
    if (incluir && S.ruta && S.revision.estado !== 'sin_enviar') rutas[S.ruta.perfilId] += 1;
    const brechas = { ...B.brechas };
    if (incluir && S.ruta && S.revision.estado !== 'sin_enviar') {
      for (const id of M.cobertura(D.perfil[S.ruta.perfilId], habilidadesActivas()).faltan) brechas[id] = (brechas[id] || 0) + 1;
    }
    const visibles = Object.entries(habs).filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]);
    const ocultas = Object.entries(habs).filter(([, n]) => n < 5).length;
    const brechasVisibles = Object.entries(brechas).filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]);
    const rutasVisibles = Object.entries(rutas).filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]);
    const barras = (pares, total, verde = false, sufijo = '') => `<ul class="barras ${verde ? 'barras--verde' : ''}">${pares.map(([nombre, n]) => `<li><span>${esc(nombre)}</span><span class="barras__barra"><i style="width:${Math.round((100 * n) / total)}%"></i></span><b>${n}${sufijo}</b></li>`).join('')}</ul>`;
    const maxB = Math.max(...Object.values(brechas));
    const maxR = Math.max(...Object.values(rutas));
    const colores = { aprobada: 'var(--green)', ajustes: '#d99a3b', rechazada: 'var(--danger)', pendiente: '#9fb0c3' };
    const totalRev = Object.values(rev).reduce((a, b) => a + b, 0);
    return `<div class="contenedor app app--sin-riel"><section class="vista">
      ${cabeza({ titulo: 'Panel de empresa', texto: `${esc(B.nombre)}. Información general y anónima sobre habilidades y necesidades de capacitación.`, acciones: chip('Datos ficticios de demostración', 'insignia--aviso') })}
      <div class="kpis">
        <div class="kpi"><span>Trabajadores evaluados</span><strong>${evaluados}</strong></div>
        <div class="kpi"><span>Fichas de conocimiento documentadas</span><strong>${fichas}</strong></div>
        <div class="kpi"><span>Rutas aprobadas por orientador</span><strong>${rev.aprobada}</strong></div>
        <div class="kpi"><span>Pendientes de revisión</span><strong>${rev.pendiente}</strong></div>
      </div>
      <p class="apagado pequeno" style="margin-top:10px">${incluir ? 'Incluye el caso de esta sesión, de forma anónima.' : 'Los datos son ficticios.'} En habilidades, brechas y rutas, los grupos de menos de cinco personas no se muestran por separado.</p>
      <div class="rejilla rejilla--2 rejilla--graficas" style="margin-top:24px">
        <div class="panel"><h3>Habilidades más frecuentes</h3><p class="apagado pequeno" style="margin:4px 0 14px">Personas con la habilidad respaldada, de ${evaluados} evaluadas.</p>
          ${barras(visibles.map(([id, n]) => [nombreHab(id), n]), evaluados)}
          ${ocultas ? `<p class="apagado pequeno" style="margin-top:12px">${ocultas} habilidades con menos de cinco personas se agrupan para proteger la privacidad.</p>` : ''}</div>
        <div class="panel"><h3>Áreas con mayor necesidad de capacitación</h3><p class="apagado pequeno" style="margin:4px 0 14px">Personas con esa brecha en su perfil de interés.</p>
          ${barras(brechasVisibles.map(([id, n]) => [D.TEMAS[id].base.titulo, n]), maxB, true)}</div>
        <div class="panel"><h3>Rutas de aprendizaje recomendadas</h3><p class="apagado pequeno" style="margin:4px 0 14px">Perfil de interés elegido en cada ruta.</p>
          ${barras(rutasVisibles.map(([id, n]) => [D.perfil[id].nombre, n]), maxR)}</div>
        <div class="panel"><h3>Estado de las revisiones</h3><p class="apagado pequeno" style="margin:4px 0 4px">${totalRev} rutas enviadas a revisión.</p>
          <div class="apilada" role="img" aria-label="${Object.entries(rev).map(([k, n]) => `${ESTADOS[k]}: ${n}`).join(', ')}">${Object.entries(rev).map(([k, n]) => `<i style="width:${(100 * n) / totalRev}%;background:${colores[k]}"></i>`).join('')}</div>
          <div class="leyenda">${Object.entries(rev).map(([k, n]) => `<span><i style="background:${colores[k]}"></i>${ESTADOS[k]}: <b>${n}</b></span>`).join('')}</div></div>
      </div>
      <div class="panel" style="margin-top:20px"><h3>Conocimientos técnicos documentados</h3><p class="apagado pequeno" style="margin:4px 0 14px">Registros en las fichas de conocimiento, por tema.</p>
        <div class="tabla-envoltura"><table class="stack"><thead><tr><th scope="col">Conocimiento</th><th scope="col">Área</th><th scope="col" style="text-align:right">Registros</th></tr></thead>
        <tbody>${B.conocimientos.map((k) => `<tr><td data-l="Conocimiento">${esc(k.tema)}</td><td data-l="Área">${esc(k.area)}</td><td data-l="Registros" style="text-align:right;font-variant-numeric:tabular-nums">${k.registros}</td></tr>`).join('')}</tbody></table></div></div>
      <div style="margin-top:20px">${caja('info', 'La empresa ve solo datos agregados. Este panel no sirve para seleccionar, ascender ni despedir personas, y no muestra nombres ni respuestas individuales.')}</div>
    </section></div>`;
  }

  // ========================================================= transparencia

  function vistaTransparencia() {
    const est = IA.estado;
    const conectada = est.disponible;
    const filas = [
      ['Entrevista conversacional', conectada ? 'Modelo Gemini de Google, llamado desde un servidor seguro (función de Vercel). Si falla, la entrevista sigue con reglas predefinidas.' : 'Reglas predefinidas en el navegador: preguntas por tema, repreguntas y reconocimiento de palabras clave.', conectada ? ['IA real', 'insignia--ia'] : ['Simulación', 'insignia--sim']],
      ['Identificación de habilidades', conectada ? 'Gemini propone habilidades del catálogo con una cita textual. El navegador verifica que la cita esté en las palabras del trabajador y descarta lo que no cumpla.' : 'Palabras clave por habilidad, con detección de negaciones («de eso no sé nada»).', conectada ? ['IA real + verificación', 'insignia--ia'] : ['Reglas', 'insignia--sim']],
      ['Matriz de habilidades', 'Reglas fijas: cobertura = 100 × habilidades respaldadas ÷ requisitos del perfil.', ['Reglas, sin IA', '']],
      ['Ruta de aprendizaje', 'Tres módulos por perfil, con temas sugeridos y horas estimadas por el equipo. No se inventan cursos, fechas ni enlaces.', ['Reglas, sin IA', '']],
      ['Revisión', 'Una persona orientadora valida, ajusta y decide.', ['Persona', 'insignia--ok']],
      ['Panel de empresa', 'Datos agregados ficticios de una planta de demostración.', ['Datos ficticios', 'insignia--aviso']],
    ];
    return `<div class="contenedor app app--sin-riel"><section class="vista" style="max-width:1000px">
      ${cabeza({ titulo: 'IA y privacidad', texto: 'Qué funciones usan inteligencia artificial real, cuáles son simuladas y qué pasa con los datos.' })}
      ${conectada
        ? caja('ok', `<strong>IA conectada:</strong> el chatbot usa ${esc(est.proveedor)}${est.modelo ? ` (modelo ${esc(est.modelo)})` : ''} a través del servidor del proyecto. La clave de la API nunca llega al navegador.`)
        : caja('aviso', `<strong>Modo demostración:</strong> ${esc(est.motivo || 'la IA no está disponible.')} El chatbot responde con reglas predefinidas y lo indica en cada mensaje.`)}
      <div class="tabla-envoltura" style="margin-top:20px"><table class="stack">
        <thead><tr><th scope="col">Función</th><th scope="col">Cómo funciona en este prototipo</th><th scope="col">Tipo</th></tr></thead>
        <tbody>${filas.map(([f, d, [t, cl]]) => `<tr><td data-l="Función"><strong>${f}</strong></td><td data-l="Cómo funciona">${d}</td><td data-l="Tipo" class="celda-tipo">${chip(t, cl)}</td></tr>`).join('')}</tbody>
      </table></div>
      <div class="rejilla rejilla--2" style="margin-top:20px">
        <div class="panel"><h3>Dónde quedan los datos</h3><ul class="lista-check" style="margin-top:12px">
          <li>El perfil, la entrevista, la ficha y la revisión se guardan solo en este navegador (almacenamiento local).</li>
          <li>Con IA real, el texto de la entrevista se envía a Google para generar respuestas. En el nivel gratuito, Google puede usarlo para mejorar sus productos: use solo datos ficticios.</li>
          <li>No se piden cédula, dirección, teléfono ni datos médicos, y la plataforma avisa si se escriben.</li>
          <li>«Eliminar mis datos» y «Reiniciar» borran todo de este navegador.</li>
        </ul></div>
        <div class="panel"><h3>Cómo se evita la discriminación</h3><ul class="lista-check" style="margin-top:12px">
          <li>La matriz y la ruta no usan la edad, el nivel educativo ni el nombre.</li>
          <li>Cada habilidad necesita una frase del trabajador que la respalde.</li>
          <li>Lo que no aparece se marca «sin evidencia todavía», no como incapacidad.</li>
          <li>El panel del orientador incluye una prueba de equidad y la decisión final es humana.</li>
        </ul></div>
      </div>
      <div class="panel" style="margin-top:20px"><h3>Limitaciones actuales</h3><ul class="lista-check" style="margin-top:12px">
        <li>Es un prototipo académico con datos ficticios; no se ha probado con trabajadores reales.</li>
        <li>Los temas de capacitación son sugeridos: no hay un catálogo verificado de cursos conectado.</li>
        <li>Los datos viven en un solo navegador: el orientador y la empresa no ven lo que se registre en otro dispositivo.</li>
        <li>El nivel gratuito de Gemini tiene límites de uso; si se agotan, la plataforma pasa a modo demostración.</li>
        <li>Las reglas de palabras clave pueden equivocarse con frases poco comunes; por eso el trabajador y el orientador corrigen.</li>
      </ul></div>
      <div class="panel" style="margin-top:20px"><h3>Mejoras para futuras versiones</h3><ul class="lista-check" style="margin-top:12px">
        <li>Base de datos y autenticación para que trabajador, orientador y empresa trabajen desde sus propios equipos.</li>
        <li>Catálogo autorizado de cursos con fuente, fecha y requisitos verificados.</li>
        <li>Piloto con una empresa y medición de pertinencia, usabilidad y trazabilidad.</li>
        <li>Entrevista por voz para quienes prefieren hablar a escribir.</li>
        <li>Revisión jurídica de protección de datos (Ley 1581 de 2012) antes de usar datos reales.</li>
      </ul></div>
    </section></div>`;
  }

  // ============================================================ impresión

  function imprimir(que) {
    const p = S.perfil || {};
    const F = S.ficha;
    let html = '';
    if (que === 'ficha' && F) {
      const lista = (t, l) => (l && l.length ? `<h2>${t}</h2><ul>${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
      html = `<h1>Ficha de conocimiento</h1>
        <p><b>${esc(p.nombre)}</b>, ${esc(p.ocupacion)}, ${esc(p.anios)} años de experiencia.</p>
        <p>Generada el ${esc(fechaLarga(F.creada))}. ${F.origen === 'ia' ? 'Con IA (Gemini) y verificación de citas.' : 'Con reglas predefinidas (simulación).'}</p>
        <h2>Resumen</h2><p>${esc(F.resumen)}</p>
        <h2>Conocimientos técnicos identificados</h2><ul>${F.habilidades.map((h) => `<li><b>${esc(nombreHab(h.id))}</b>: <span class="cita-imp">«${esc(h.evidencia)}»</span> (${esc(h.fuente)})</li>`).join('')}</ul>
        ${SECCIONES_FICHA.map(([k, t]) => lista(t, F[k])).join('')}
        <p class="pie-imp">Ruta Laboral, prototipo académico. Universidad Nacional de Colombia, sede Manizales. Información orientativa: no es una certificación ni garantiza empleo.</p>`;
    } else if (que === 'resultado' && S.ruta) {
      const R = S.revision;
      html = `${sello(R.estado)}<h1>Ruta de reconversión laboral</h1>
        <p><b>${esc(p.nombre)}</b>, ${esc(p.ocupacion)}.</p>
        <p>Perfil de interés: <b>${esc(D.perfil[S.ruta.perfilId].nombre)}</b>. Estado: <b>${esc(ESTADOS[R.estado])}</b>${R.fecha ? ` el ${esc(fechaLarga(R.fecha))}` : ''}.</p>
        ${R.observaciones ? `<h2>Observaciones del orientador</h2><p class="cita-imp">${esc(R.observaciones)}</p>` : ''}
        <h2>Módulos</h2><ol>${S.ruta.etapas.map((e) => `<li><b>${esc(e.titulo)}</b> (${esc(e.dificultad)}, ${esc(e.horas)} h). ${esc(e.objetivo)}${e.temas ? ` Temas sugeridos: ${esc(e.temas.join('; '))}.` : ''}</li>`).join('')}</ol>
        <p>Total estimado: ${M.horasTotales(S.ruta)} horas. ${M.notasRuta(p, S.ruta).map(esc).join(' ')}</p>
        <p class="pie-imp">Temas de capacitación sugeridos, no cursos verificados: consulte la oferta vigente del SENA u otras entidades. Esta orientación no garantiza empleo ni reemplaza la orientación profesional.</p>`;
    }
    $('#impresion').innerHTML = html;
    window.print();
  }

  // ======================================================== demostración

  const PASOS_DEMO = [
    { vista: 'perfil', titulo: 'Perfil del trabajador', corto: 'Perfil', nota: 'Carlos registra su experiencia. No se piden cédula, dirección ni datos médicos.' },
    { vista: 'entrevista', titulo: 'Entrevista con el chatbot', corto: 'Entrevista', nota: 'Oprima «Reproducir entrevista de Carlos». El asistente recorre seis temas con preguntas progresivas.' },
    { vista: 'ficha', titulo: 'Identificación de conocimientos', corto: 'Ficha', nota: 'Cada habilidad trae la frase de Carlos que la respalda. El PLC no aparece: Carlos dijo que no lo maneja.' },
    { vista: 'matriz', titulo: 'Matriz de habilidades', corto: 'Matriz', nota: 'Cobertura = habilidades respaldadas ÷ requisitos del perfil. Es orientativa, no una certificación.' },
    { vista: 'ruta', titulo: 'Ruta de aprendizaje', corto: 'Ruta', nota: 'Tres módulos hacia el perfil que coincide con sus intereses. Son temas sugeridos, no cursos inventados.' },
    { vista: 'orientador', titulo: 'Revisión del orientador', corto: 'Revisión', nota: 'Una persona valida las habilidades, ajusta la ruta y decide. Elija un estado y guarde la revisión.' },
    { vista: 'resultado', titulo: 'Resultado final', corto: 'Resultado', nota: 'La ruta solo es definitiva después de la revisión humana.' },
  ];

  function renderDemo() {
    const cont = $('#demo');
    if (!S.demo.activa) {
      cont.innerHTML = '';
      document.body.classList.remove('con-demo');
      document.documentElement.style.removeProperty('--alto-demo');
      return;
    }
    document.body.classList.add('con-demo');
    const i = S.demo.paso;
    const p = PASOS_DEMO[i];
    cont.innerHTML = `<div class="demo" role="region" aria-label="Recorrido de demostración">
      <div class="contenedor demo__fila">
        <div><span class="demo__paso">Demostración, paso ${i + 1} de ${PASOS_DEMO.length}</span><span class="demo__titulo"><span class="demo__titulo-largo">${esc(p.titulo)}</span><span class="demo__titulo-corto" aria-hidden="true">${esc(p.corto)}</span></span>
          <div class="demo__puntos" aria-hidden="true">${PASOS_DEMO.map((_, k) => `<i class="${k <= i ? 'si' : ''}"></i>`).join('')}</div></div>
        <p class="demo__nota">${esc(p.nota)}</p>
        <div class="demo__acciones">
          <button type="button" class="btn btn--claro btn--chico" data-accion="demo-anterior" ${i === 0 ? 'disabled' : ''} aria-label="Paso anterior"><span class="demo__icono" aria-hidden="true">‹</span><span class="demo__txt">Anterior</span></button>
          <button type="button" class="btn btn--primario btn--chico" data-accion="demo-siguiente">${i === PASOS_DEMO.length - 1 ? 'Terminar' : 'Siguiente'}</button>
          <button type="button" class="btn btn--claro btn--chico" data-accion="demo-salir" aria-label="Salir de la demostración"><span class="demo__icono" aria-hidden="true">✕</span><span class="demo__txt">Salir</span></button>
        </div>
      </div>
    </div>`;
    ajustarAltoDemo();
  }

  // El contenido nunca debe quedar debajo de la barra de demostración, sea cual sea su alto.
  function ajustarAltoDemo() {
    requestAnimationFrame(() => {
      const barra = $('#demo .demo');
      if (barra) document.documentElement.style.setProperty('--alto-demo', `${Math.ceil(barra.getBoundingClientRect().height)}px`);
      ajustarAltoChat();
    });
  }

  // El chat ocupa el alto disponible de la pantalla, para que la caja de respuesta
  // siempre se vea completa (también con la barra de demostración abajo).
  function ajustarAltoChat() {
    const chat = $('.chat');
    if (!chat) return;
    const barra = $('#demo .demo');
    const abajo = (barra ? barra.getBoundingClientRect().height : 0) + 16;
    const movil = window.innerWidth <= 760;
    const arriba = chat.getBoundingClientRect().top + window.scrollY;
    // En computador el chat cabe completo sin desplazar la página. En celular ocupa la
    // pantalla disponible y, al reproducir o escribir, la página lo muestra entero.
    const disponible = movil ? window.innerHeight - abajo - 8 : window.innerHeight - arriba - abajo;
    const minimo = movil ? 400 : 360;
    chat.style.height = `${Math.round(Math.min(760, Math.max(minimo, disponible)))}px`;
  }

  // Desplaza la página lo justo para que el chat quede entero, por encima de la barra de demostración.
  function mostrarChatCompleto() {
    const chat = $('.chat');
    if (!chat) return;
    const r = chat.getBoundingClientRect();
    const barra = $('#demo .demo');
    const limite = window.innerHeight - (barra ? barra.getBoundingClientRect().height : 0) - 8;
    if (r.bottom <= limite + 1 && r.top >= 0) return;
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, window.scrollY + r.bottom - limite), behavior: suave ? 'smooth' : 'auto' });
  }
  window.addEventListener('resize', () => { if (S.demo.activa) ajustarAltoDemo(); else ajustarAltoChat(); ajustarCuadros(); });

  // Los cuadros de texto de la ficha y de la revisión crecen con su contenido:
  // ningún texto queda escondido detrás de una barra de desplazamiento.
  const CUADROS_CRECEN = 'textarea[data-lista], #observaciones, form[data-form="perfil"] textarea';
  function autoAlto(t) {
    if (!t || !t.isConnected || !t.offsetParent) return;
    t.style.height = 'auto';
    // Bordes + 3 px de holgura: con escalado de pantalla (125 %) el redondeo dejaba 1 px de más y aparecía una barra.
    t.style.height = `${t.scrollHeight + (t.offsetHeight - t.clientHeight) + 3}px`;
  }
  function ajustarCuadros() { document.querySelectorAll(CUADROS_CRECEN).forEach(autoAlto); }

  // En pantallas angostas el riel es una fila con desplazamiento: se centra el paso actual.
  function centrarPasoActual() {
    const ol = $('.riel ol');
    const actual = $('.riel__paso--actual');
    if (!ol || !actual || ol.scrollWidth <= ol.clientWidth) return;
    ol.scrollLeft = Math.max(0, actual.offsetLeft - ol.offsetLeft - (ol.clientWidth - actual.offsetWidth) / 2);
  }

  async function iniciarDemo() {
    if (tieneDatos() && !S.esDemo) {
      const ok = await confirmar({ titulo: 'Iniciar la demostración', texto: 'La demostración reemplaza los datos guardados en este navegador por el caso ficticio de Carlos.', aceptar: 'Iniciar demostración', cancelar: 'Cancelar' });
      if (!ok) return;
    }
    await abrirConsentimiento((modo) => {
      S = VACIO();
      S.consentimiento = { fecha: ahora(), modo };
      S.perfil = clonar(D.CARLOS.perfil);
      S.perfilGuardado = true;
      S.esDemo = true;
      S.demo = { activa: true, paso: 0 };
      S.rol = 'trabajador';
      guardar();
      aviso('Demostración iniciada con el caso ficticio de Carlos.');
      ir('perfil');
    });
  }

  async function prepararPaso(vista) {
    switch (vista) {
      case 'perfil':
      case 'entrevista':
        if (!S.perfilGuardado) { S.perfil = clonar(D.CARLOS.perfil); S.perfilGuardado = true; }
        break;
      case 'ficha':
        if (!S.entrevista.finalizada) {
          if (UI.reproduciendo) UI.detener = true;
          const t0 = Date.now();
          while ((UI.escribiendo || UI.reproduciendo) && Date.now() - t0 < 30000) await espera(150);
          if (UI.escribiendo || UI.reproduciendo) { aviso('Espere a que termine la respuesta del asistente.', 'aviso'); return false; }
          if (!S.entrevista.completa) await completarEntrevistaCarlos();
          return finalizarEntrevista({ sinConfirmar: true, navegar: false });
        }
        break;
      case 'matriz':
        if (S.ficha && !S.ficha.guardada) { S.ficha.revisada = true; S.ficha.guardada = true; S.ficha.fechaGuardado = ahora(); }
        break;
      case 'ruta':
        asegurarRuta();
        break;
      case 'orientador':
        asegurarRuta();
        if (S.revision.estado === 'sin_enviar') enviarARevision({ silencioso: true });
        break;
      case 'resultado':
        if (S.revision.estado === 'pendiente') {
          const ok = await confirmar({
            titulo: 'Falta la decisión del orientador',
            texto: 'La ruta no se muestra como definitiva hasta que una persona la revisa. ¿Quiere aprobarla ahora como orientador, con la observación sugerida?',
            aceptar: 'Aprobar como orientador', cancelar: 'Seguir revisando',
          });
          if (!ok) return false;
          aplicarRevision('aprobada', observacionSugerida());
        }
        break;
      default:
    }
    guardar();
    return true;
  }

  async function demoIr(paso) {
    if (paso < 0 || paso >= PASOS_DEMO.length) return;
    const destino = PASOS_DEMO[paso];
    if (paso > S.demo.paso) {
      for (let k = S.demo.paso + 1; k <= paso; k++) {
        const ok = await prepararPaso(PASOS_DEMO[k].vista);
        if (ok === false) return;
      }
    }
    S.demo.paso = paso;
    S.rol = ['orientador', 'empresa'].includes(destino.vista) ? destino.vista : 'trabajador';
    guardar();
    ir(destino.vista);
  }

  // Carga el caso de Carlos hasta que la ruta queda pendiente de revisión.
  async function cargarCarlos() {
    if (tieneDatos() && !S.esDemo) {
      const ok = await confirmar({ titulo: 'Cargar el caso de Carlos', texto: 'Se reemplazarán los datos guardados en este navegador por el caso ficticio de Carlos.', aceptar: 'Cargar caso', cancelar: 'Cancelar' });
      if (!ok) return;
    }
    S = VACIO();
    S.consentimiento = { fecha: ahora(), modo: 'simulacion' };
    S.perfil = clonar(D.CARLOS.perfil);
    S.perfilGuardado = true;
    S.esDemo = true;
    S.entrevista.modo = 'simulacion';
    await completarEntrevistaCarlos();
    S.entrevista.finalizada = true;
    await generarFicha();
    S.ficha.revisada = true;
    S.ficha.guardada = true;
    S.ficha.fechaGuardado = ahora();
    S.matrizVista = true;
    asegurarRuta();
    enviarARevision({ silencioso: true });
    S.rol = 'orientador';
    guardar();
    aviso('Caso de Carlos cargado y enviado a revisión.');
    ir('orientador');
  }

  // =============================================================== router

  const VISTAS = {
    inicio: { rol: null, render: vistaInicio },
    perfil: { rol: 'trabajador', render: vistaPerfil },
    entrevista: { rol: 'trabajador', render: vistaEntrevista },
    ficha: { rol: 'trabajador', render: vistaFicha },
    matriz: { rol: 'trabajador', render: vistaMatriz },
    ruta: { rol: 'trabajador', render: vistaRuta },
    resultado: { rol: 'trabajador', render: vistaResultado },
    orientador: { rol: 'orientador', render: vistaOrientador },
    empresa: { rol: 'empresa', render: vistaEmpresa },
    transparencia: { rol: null, render: vistaTransparencia },
  };

  function vistaActual() {
    const h = location.hash.replace('#', '');
    return VISTAS[h] ? h : 'inicio';
  }

  function ir(vista) {
    if (location.hash === '#' + vista) render({ arriba: true });
    else location.hash = vista;
  }

  function render({ arriba = false } = {}) {
    const v = vistaActual();
    const def = VISTAS[v];
    if (def.rol && def.rol !== S.rol) { S.rol = def.rol; guardar(); }
    renderBarra(v);
    const main = $('#contenido');
    main.innerHTML = def.render();
    document.title = v === 'inicio' ? 'Ruta Laboral' : `${({ perfil: 'Perfil', entrevista: 'Entrevista', ficha: 'Ficha de conocimiento', matriz: 'Matriz de habilidades', ruta: 'Ruta de aprendizaje', resultado: 'Resultado', orientador: 'Panel del orientador', empresa: 'Panel de empresa', transparencia: 'IA y privacidad' })[v]} | Ruta Laboral`;
    if (v === 'entrevista' && S.perfilGuardado) {
      pintarChat();
      requestAnimationFrame(ajustarAltoChat);
      if (!S.entrevista.mensajes.length && !S.entrevista.finalizada) iniciarEntrevista();
    }
    // Si se avanza con los botones de la página, la barra de demostración sigue a la vista.
    if (S.demo.activa) {
      const k = PASOS_DEMO.findIndex((p) => p.vista === v);
      if (k >= 0 && k !== S.demo.paso) { S.demo.paso = k; guardar(); }
    }
    renderDemo();
    centrarPasoActual();
    ajustarCuadros();
    if (arriba) {
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
  }

  window.addEventListener('hashchange', () => {
    erroresPerfil = {};
    borradorPerfil = null;
    if (UI.reproduciendo && vistaActual() !== 'entrevista') UI.detener = true;
    cerrarModal();
    render({ arriba: true });
  });

  // ============================================================== acciones

  const ACCIONES = {
    ir: (el) => ir(el.dataset.vista),
    comenzar: async () => {
      if (S.consentimiento && !S.esDemo) { ir(pasoSugerido()); return; }
      if (S.esDemo) {
        const ok = await confirmar({ titulo: 'Comenzar una evaluación nueva', texto: 'Se borrará el caso de demostración de este navegador para que puedas registrar tu propia información.', aceptar: 'Comenzar', cancelar: 'Cancelar' });
        if (!ok) return;
      }
      await abrirConsentimiento((modo) => {
        const rol = 'trabajador';
        S = VACIO();
        S.rol = rol;
        S.consentimiento = { fecha: ahora(), modo };
        guardar();
        aviso('Consentimiento registrado.');
        ir('perfil');
      });
    },
    'iniciar-demo': () => iniciarDemo(),
    rol: (el) => {
      const r = el.dataset.rol;
      S.rol = r;
      guardar();
      ir(r === 'orientador' ? 'orientador' : r === 'empresa' ? 'empresa' : pasoSugerido());
    },
    reiniciar: async () => {
      const ok = await confirmar({ titulo: 'Reiniciar la demostración', texto: 'Se borrarán el perfil, la entrevista, la ficha, la ruta y la revisión guardados en este navegador.', aceptar: 'Reiniciar', cancelar: 'Cancelar', peligro: true });
      if (!ok) return;
      UI.detener = true;
      S = VACIO();
      guardar();
      aviso('Se borraron los datos de esta sesión.');
      ir('inicio');
    },
    'eliminar-datos': async () => {
      const ok = await confirmar({ titulo: 'Eliminar mis datos', texto: 'Se borrará toda tu información de este navegador: perfil, entrevista, ficha, ruta y revisión. No se puede deshacer.', aceptar: 'Eliminar', cancelar: 'Cancelar', peligro: true });
      if (!ok) return;
      UI.detener = true;
      S = VACIO();
      guardar();
      aviso('Tus datos se eliminaron de este navegador.');
      ir('inicio');
    },
    'finalizar-entrevista': () => finalizarEntrevista(),
    reproducir: () => reproducirEntrevista(),
    'escribir-carlos': () => {
      const t = $('#texto-chat');
      const texto = D.CARLOS.respuestas[Math.min(S.entrevista.tema, 5)];
      if (t && texto) { t.value = texto; t.focus({ preventScroll: true }); mostrarChatCompleto(); }
    },
    'quitar-habilidad': (el) => {
      const F = S.ficha;
      const h = F.habilidades.find((x) => x.id === el.dataset.id);
      F.habilidades = F.habilidades.filter((x) => x.id !== el.dataset.id);
      if (h) F.descartadas = [{ id: h.id, nombre: nombreHab(h.id), cita: h.evidencia, motivo: 'La quitó el trabajador al revisar la ficha.' }, ...(F.descartadas || [])];
      F.revisada = false;
      guardar();
      aviso('Habilidad quitada de la ficha.');
      render();
    },
    'agregar-item': (el) => {
      const l = el.dataset.lista;
      S.ficha[l] = [...(S.ficha[l] || []), ''];
      guardar();
      render();
      const nuevo = $(`textarea[data-lista="${l}"][data-i="${S.ficha[l].length - 1}"]`);
      if (nuevo) nuevo.focus();
    },
    'quitar-item': (el) => {
      const l = el.dataset.lista;
      S.ficha[l].splice(Number(el.dataset.i), 1);
      guardar();
      render();
    },
    'guardar-ficha': () => {
      const F = S.ficha;
      for (const k of SECCIONES_FICHA.map((s) => s[0])) F[k] = (F[k] || []).map((x) => x.trim()).filter(Boolean);
      F.guardada = true;
      F.fechaGuardado = ahora();
      guardar();
      aviso('Ficha guardada.');
      render();
    },
    'regenerar-ficha': async () => {
      const ok = await confirmar({ titulo: 'Volver a generar la ficha', texto: 'Se reemplazarán la ficha, la ruta y la revisión actuales por unas nuevas, generadas con el perfil actualizado.', aceptar: 'Generar de nuevo', cancelar: 'Cancelar' });
      if (!ok) return;
      await generarFicha();
      render();
    },
    imprimir: (el) => imprimir(el.dataset.que),
    motivo: (el) => abrirMotivo(el.dataset.id),
    hipotesis: (el) => {
      const id = el.dataset.id;
      S.hipotesis = S.hipotesis.includes(id) ? S.hipotesis.filter((x) => x !== id) : [...S.hipotesis, id];
      guardar();
      render();
    },
    'enviar-revision': () => {
      enviarARevision();
      render();
    },
    evaluar: (el) => {
      const { id, valor } = el.dataset;
      const antes = S.revision.evaluacion[id] || 'validada';
      if (antes === valor) return;
      S.revision.evaluacion[id] = valor;
      registrar(`Habilidad «${nombreHab(id)}»: ${valor === 'validada' ? 'validada' : valor === 'por_verificar' ? 'por verificar' : 'descartada'}.`);
      guardar();
      render();
    },
    'mover-etapa': (el) => {
      const l = S.ruta.etapas;
      const i = l.findIndex((e) => e.id === el.dataset.id);
      const j = i + Number(el.dataset.dir);
      if (i < 0 || j < 0 || j >= l.length) return;
      [l[i], l[j]] = [l[j], l[i]];
      registrar(`Módulo «${l[j].titulo}» movido a la posición ${j + 1}.`);
      guardar();
      render();
    },
    'quitar-etapa': (el) => {
      const e = S.ruta.etapas.find((x) => x.id === el.dataset.id);
      if (!e) return;
      S.ruta.etapas = S.ruta.etapas.filter((x) => x.id !== el.dataset.id);
      registrar(`Módulo «${e.titulo}» quitado de la ruta.`);
      guardar();
      aviso('Módulo quitado.');
      render();
    },
    'recalcular-ruta': async () => {
      const ok = await confirmar({ titulo: 'Recalcular la ruta', texto: 'La ruta se generará de nuevo con las habilidades que siguen activas. Se perderán los cambios hechos a las etapas.', aceptar: 'Recalcular', cancelar: 'Cancelar' });
      if (!ok) return;
      S.ruta = M.generarRuta(S.ruta.perfilId, habilidadesActivas());
      registrar('Ruta recalculada con las habilidades validadas.');
      guardar();
      render();
    },
    'observacion-sugerida': () => {
      const t = $('#observaciones');
      if (t) {
        t.value = observacionSugerida();
        autoAlto(t);
        t.focus({ preventScroll: true });
        t.setSelectionRange(0, 0);
        const err = $('#error-obs');
        if (err && !err.hidden) { err.hidden = true; t.removeAttribute('aria-invalid'); }
      }
    },
    equidad: () => {
      const r = M.pruebaEquidad(S.perfil, S.entrevista.respuestas, habilidadesActivas());
      $('#resultado-equidad').innerHTML = r.iguales
        ? caja('ok', `Prueba superada: con ${r.variantes} combinaciones distintas de edad y nivel educativo, las coberturas y el perfil sugerido son idénticos.`)
        : caja('peligro', 'La recomendación cambió al variar la edad o el nivel educativo. Revise las reglas.');
      registrar('Prueba de equidad ejecutada.');
      guardar();
    },
    'cargar-carlos': () => cargarCarlos(),
    'demo-siguiente': () => (S.demo.paso >= PASOS_DEMO.length - 1 ? terminarDemo() : demoIr(S.demo.paso + 1)),
    'demo-anterior': () => demoIr(S.demo.paso - 1),
    'demo-salir': () => terminarDemo(),
  };

  function terminarDemo() {
    S.demo.activa = false;
    guardar();
    renderDemo();
    aviso('Recorrido de demostración terminado. Los datos de Carlos siguen disponibles hasta que reinicie.');
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-accion]');
    if (!el || el.disabled) return;
    const fn = ACCIONES[el.dataset.accion];
    if (!fn) return;
    e.preventDefault();
    fn(el, e);
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const tipo = form.dataset.form;
    if (tipo === 'perfil') guardarPerfil(form);
    if (tipo === 'chat') {
      const t = $('#texto-chat');
      const texto = t ? t.value : '';
      if (UI.escribiendo || UI.reproduciendo) { aviso('Espera a que el asistente termine de escribir.', 'aviso'); return; }
      if (!texto.trim()) { aviso('Escribe una respuesta antes de enviar.', 'aviso'); return; }
      t.value = '';
      enviarRespuesta(texto);
    }
    if (tipo === 'agregar-habilidad') {
      const id = form.elements.id.value;
      const evidencia = form.elements.evidencia.value.trim();
      if (!id || evidencia.length < 8) { aviso('Elige una habilidad y cuenta brevemente dónde la has usado.', 'error'); return; }
      if (M.datosSensibles(evidencia).some((x) => x !== 'salud')) { aviso('No escribas números de documento, teléfonos ni correos.', 'error'); return; }
      S.ficha.habilidades.push({ id, evidencia, fuente: 'Agregada por el trabajador al revisar la ficha', origen: 'trabajador' });
      S.ficha.revisada = false;
      guardar();
      aviso('Habilidad agregada.');
      render();
    }
    if (tipo === 'agregar-etapa') {
      const v = form.elements.tema.value;
      if (!v) { aviso('Elige un tema para agregar.', 'aviso'); return; }
      const [id, nivel] = v.split('|');
      const t = D.TEMAS[id][nivel];
      S.ruta.etapas.push({ ...t, id: 'et' + Date.now().toString(36), tipo: 'orientador', habilidad: id, motivo: 'Agregado por el orientador.', origen: 'orientador' });
      registrar(`Tema agregado a la ruta: «${t.titulo}».`);
      guardar();
      aviso('Tema agregado a la ruta.');
      render();
    }
    if (tipo === 'revision') guardarRevision(form);
  });

  document.addEventListener('keydown', (e) => {
    if (e.target && e.target.id === 'texto-chat' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      const f = e.target.closest('form');
      if (f) f.requestSubmit();
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.matches && t.matches(CUADROS_CRECEN)) autoAlto(t);
    if (t.id === 'observaciones' && t.value.trim()) {
      const err = $('#error-obs');
      if (err && !err.hidden) { err.hidden = true; t.removeAttribute('aria-invalid'); }
    }
    if (t.matches && t.matches('textarea[data-lista]') && S.ficha) {
      S.ficha[t.dataset.lista][Number(t.dataset.i)] = t.value;
      guardarLuego();
    }
    if (t.matches && t.matches('input[data-etapa-horas]') && S.ruta) {
      const e2 = S.ruta.etapas.find((x) => x.id === t.dataset.etapaHoras);
      const n = Math.round(Number(t.value));
      if (e2 && n >= 1 && n <= 400) {
        e2.horas = n;
        e2.editada = true;
        guardarLuego();
      }
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches && t.matches('input[data-etapa-horas]')) {
      const e2 = S.ruta.etapas.find((x) => x.id === t.dataset.etapaHoras);
      if (e2) registrar(`Duración de «${e2.titulo}» ajustada a ${e2.horas} h.`);
      guardar();
      render();
    }
    if (t.matches && t.matches('[data-accion-cambio="revisada"]')) {
      S.ficha.revisada = t.checked;
      guardar();
      const b = $('[data-accion="guardar-ficha"]');
      if (b) b.disabled = !t.checked;
    }
    if (t.matches && t.matches('[data-accion-cambio="perfil-interes"]')) {
      cambiarPerfilInteres(t.value, t);
    }
  });

  async function cambiarPerfilInteres(id, input) {
    if (S.revision.estado !== 'sin_enviar' && S.revision.estado !== 'rechazada' && S.revision.estado !== 'ajustes') {
      const ok = await confirmar({ titulo: 'Cambiar el perfil de interés', texto: 'Se generará una ruta nueva y la revisión volverá a quedar sin enviar.', aceptar: 'Cambiar', cancelar: 'Cancelar' });
      if (!ok) { render(); return; }
    }
    S.perfilInteres = id;
    S.ruta = M.generarRuta(id, habilidadesActivas());
    if (S.revision.estado !== 'sin_enviar') {
      const historial = S.revision.historial;
      S.revision = nuevaRevision();
      S.revision.historial = historial;
      registrar(`El trabajador cambió el perfil de interés a «${D.perfil[id].nombre}». La ruta debe revisarse de nuevo.`);
    }
    guardar();
    aviso('Ruta generada para el perfil elegido.');
    render();
  }

  // ================================================================ inicio

  IA.verificar().then(() => renderBarra(vistaActual()));
  render();
  if (location.hash && location.hash !== '#inicio') $('#contenido').focus({ preventScroll: true });
})();
