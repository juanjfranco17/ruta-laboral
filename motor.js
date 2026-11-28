/*
 * Ruta Laboral — motor de reglas.
 *
 * Aquí está todo lo que NO hace la IA:
 * - Extracción de habilidades por palabras clave (modo demostración).
 * - Verificación de las citas que propone la IA.
 * - Matriz de habilidades (cobertura = 100 × |H ∩ R| / |R|).
 * - Generación de la ruta a partir de un catálogo fijo de temas.
 * - Respuestas del chatbot en modo demostración (reglas predefinidas).
 *
 * Ninguna función de este archivo usa la edad ni el nivel educativo para calcular
 * coberturas o elegir perfiles.
 */
window.RL = window.RL || {};

RL.motor = (() => {
  const D = RL.datos;

  // ---------------------------------------------------------------- texto

  function normalizar(texto) {
    return String(texto || '')
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function oraciones(texto) {
    return String(texto || '')
      .replace(/\s+/g, ' ')
      .split(/(?<=[.!?])\s+(?=[¿¡"«(A-ZÁÉÍÓÚÑ0-9])/)
      .map((s) => s.trim())
      .filter((s) => s.length > 1);
  }

  function recortar(texto, max) {
    const t = String(texto || '').trim();
    return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : t;
  }

  const minusculaInicial = (t) => String(t || '').charAt(0).toLowerCase() + String(t || '').slice(1);
  const mayusculaInicial = (t) => String(t || '').charAt(0).toUpperCase() + String(t || '').slice(1);

  function listaNatural(items) {
    if (items.length <= 1) return items.join('');
    return items.slice(0, -1).join(', ') + ' y ' + items[items.length - 1];
  }

  // ---------------------------------------------------- palabras clave y negación

  // Índice de palabras clave: [{ id, tokens: [...] }]
  const CLAVES = [];
  for (const h of D.HABILIDADES) {
    for (const c of h.claves) CLAVES.push({ id: h.id, tokens: normalizar(c).split(' ') });
  }

  const NEG_ANTES = /\b(no (se|sabe|manejo|maneja|conozco|conoce|tengo|tiene|he|ha|domino|domina|uso|usa|hago|hace|opero|opera|trabajo|trabaja|entiendo|entiende)|nunca|jamas|ni idea|sin (experiencia|conocimiento|saber))\b/;
  const NEG_DESPUES = /\b(no (se|sabe|manejo|maneja|conozco|conoce|tengo|tiene|he|ha|domino|domina|entiendo|entiende)|ni idea)\b/;
  const ARTICULOS = new Set(['de', 'del', 'sobre', 'el', 'la', 'los', 'las', 'un', 'una', 'con', 'en']);

  // Busca todas las apariciones de palabras clave en una oración y marca las negadas.
  function ocurrencias(oracion) {
    const tokens = normalizar(oracion).split(' ').filter(Boolean);
    const lista = [];
    for (const c of CLAVES) {
      const L = c.tokens.length;
      for (let i = 0; i + L <= tokens.length; i++) {
        let igual = true;
        for (let k = 0; k < L; k++) if (tokens[i + k] !== c.tokens[k]) { igual = false; break; }
        if (igual) lista.push({ id: c.id, i, L });
      }
    }
    lista.sort((a, b) => a.i - b.i);
    for (const oc of lista) {
      const antes = tokens.slice(Math.max(0, oc.i - 6), oc.i).join(' ');
      // La ventana posterior se corta en la siguiente palabra clave de otra habilidad.
      const siguiente = lista.find((o) => o.i >= oc.i + oc.L && o.id !== oc.id);
      const fin = Math.min(oc.i + oc.L + 7, siguiente ? siguiente.i : tokens.length);
      const ventana = tokens.slice(oc.i + oc.L, fin);
      let negDespues = NEG_DESPUES.test(ventana.join(' '));
      // "no sé de PLC": si la ventana termina justo antes de otra clave con un artículo,
      // la negación se refiere a la otra habilidad.
      if (negDespues && siguiente && fin === siguiente.i && ARTICULOS.has(ventana[ventana.length - 1])) negDespues = false;
      oc.negada = NEG_ANTES.test(antes) || negDespues;
    }
    return { tokens, lista };
  }

  // Devuelve la cláusula (separada por , ; :) que contiene la posición del token.
  function fragmento(oracion, indiceToken) {
    const partes = oracion.split(/([,;:]\s+)/);
    const clausulas = [];
    for (let k = 0; k < partes.length; k += 2) clausulas.push({ texto: partes[k], sep: partes[k + 1] || '' });
    let acumulado = 0;
    for (let k = 0; k < clausulas.length; k++) {
      const n = normalizar(clausulas[k].texto).split(' ').filter(Boolean).length;
      if (indiceToken < acumulado + n) {
        let texto = clausulas[k].texto.trim();
        if (n < 4) {
          if (clausulas[k + 1]) texto = texto + clausulas[k].sep.trim() + ' ' + clausulas[k + 1].texto.trim();
          else if (clausulas[k - 1]) texto = clausulas[k - 1].texto.trim() + clausulas[k - 1].sep.trim() + ' ' + texto;
        }
        return recortar(texto.replace(/[.;:,]+$/, ''), 220);
      }
      acumulado += n;
    }
    return recortar(oracion, 220);
  }

  // Habilidades (no negadas) presentes en un texto libre.
  function habilidadesEnTexto(texto) {
    const si = new Set();
    const no = new Set();
    for (const o of oraciones(texto)) {
      for (const oc of ocurrencias(o).lista) (oc.negada ? no : si).add(oc.id);
    }
    for (const id of si) no.delete(id);
    return { si: [...si], no: [...no] };
  }

  // -------------------------------------------------------------- fuentes

  const FUENTES_PERFIL = [
    ['funciones', 'Perfil: funciones realizadas'],
    ['conocimientos', 'Perfil: conocimientos técnicos'],
    ['habilidades', 'Perfil: habilidades prácticas'],
  ];

  // Textos que pueden respaldar una habilidad. Los intereses NO cuentan:
  // lo que alguien quiere aprender no es lo que ya sabe hacer.
  function fuentesEvidencia(perfil, respuestas) {
    const f = [];
    D.TEMAS_ENTREVISTA.forEach((t, i) => {
      if (t.id !== 'intereses' && respuestas && respuestas[i]) {
        f.push({ clave: 'tema' + i, etiqueta: 'Entrevista: ' + minusculaInicial(t.titulo), texto: respuestas[i] });
      }
    });
    for (const [k, etiqueta] of FUENTES_PERFIL) {
      if (perfil && perfil[k]) f.push({ clave: 'perfil.' + k, etiqueta, texto: perfil[k] });
    }
    return f;
  }

  function textoIntereses(perfil, respuestas) {
    const i = D.TEMAS_ENTREVISTA.findIndex((t) => t.id === 'intereses');
    return [perfil && perfil.intereses, respuestas && respuestas[i]].filter(Boolean).join(' ');
  }

  // ----------------------------------------------------- extracción por reglas

  function extraerPorReglas(perfil, respuestas) {
    const encontradas = new Map();
    const negadas = new Map();
    for (const f of fuentesEvidencia(perfil, respuestas)) {
      for (const o of oraciones(f.texto)) {
        const vistasEnOracion = new Set();
        for (const oc of ocurrencias(o).lista) {
          if (oc.negada) {
            if (!negadas.has(oc.id)) negadas.set(oc.id, { id: oc.id, cita: recortar(o, 220), fuente: f.etiqueta });
            continue;
          }
          if (vistasEnOracion.has(oc.id)) continue;
          vistasEnOracion.add(oc.id);
          const previa = encontradas.get(oc.id);
          if (previa) previa.apariciones += 1;
          else encontradas.set(oc.id, { id: oc.id, evidencia: fragmento(o, oc.i), fuente: f.etiqueta, origen: 'reglas', apariciones: 1 });
        }
      }
    }
    for (const id of encontradas.keys()) negadas.delete(id);
    const orden = D.HABILIDADES.map((h) => h.id);
    const habilidades = [...encontradas.values()].sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id));
    const descartadas = [...negadas.values()].map((n) => ({
      id: n.id, nombre: D.habilidad[n.id].nombre, cita: n.cita, fuente: n.fuente,
      motivo: 'La mencionó, pero dijo que no la maneja. No se incluye.',
    }));
    return { habilidades, descartadas };
  }

  const TACITO = /\b(note|notar|me di cuenta|me doy cuenta|sonaba|suena|sonido|ruido|ruidos|olor|huele|vibra|a simple vista|se nota|truco|con los anos|al tacto|por experiencia|de memoria)\b/;

  function seccionesPorReglas(perfil, respuestas, ids) {
    const r = respuestas || [];
    const procedimientos = oraciones(r[3]).slice(0, 4);
    if (!procedimientos.length && perfil.funciones) {
      procedimientos.push(...perfil.funciones.split(/,|;/).map((s) => mayusculaInicial(s.trim())).filter((s) => s.length > 3).slice(0, 4));
    }
    const problemas = r[2] ? [recortar(r[2], 420)] : [];
    const experiencias = [];
    if (perfil.anios && perfil.ocupacion) {
      experiencias.push(`${perfil.anios} años de experiencia como ${minusculaInicial(perfil.ocupacion)}.`);
    }
    if (r[1]) experiencias.push(oraciones(r[1])[0]);
    if (r[4]) experiencias.push(...oraciones(r[4]).slice(-1));
    const tacito = [];
    [0, 1, 2, 3, 4].forEach((i) => {
      for (const o of oraciones(r[i])) {
        if (TACITO.test(normalizar(o)) && !tacito.includes(o)) tacito.push(o);
      }
    });
    const set = new Set(ids);
    return {
      procedimientos,
      problemas,
      experiencias: experiencias.filter(Boolean).slice(0, 4),
      tacito: tacito.slice(0, 4),
      recomendaciones: recomendacionesDocumentar(set, procedimientos, tacito),
    };
  }

  function recomendacionesDocumentar(set, procedimientos, tacito) {
    const r = [];
    if (procedimientos.length) r.push('Grabar un video corto, de dos o tres minutos, haciendo los procedimientos que sabe de memoria y explicándolos en voz alta paso a paso.');
    if (tacito.length) r.push('Hacer una lista de señales de alerta (ruidos, olores, vibraciones, cambios en las piezas) con lo que hace en cada caso.');
    if (set.has('calidad')) r.push('Tomar fotos de piezas buenas y defectuosas para armar un catálogo visual de defectos.');
    if (set.has('mantenimiento')) r.push('Escribir su rutina de mantenimiento como una lista de chequeo con su frecuencia.');
    if (set.has('ensenanza')) r.push('Acompañar a una persona nueva durante un turno y convertir sus preguntas en una guía de inducción.');
    r.push('Revisar esta ficha con el orientador y, con autorización del trabajador, guardarla en el archivo de conocimiento de la empresa.');
    return r.slice(0, 5);
  }

  function resumenPorReglas(perfil, habilidades, respuestas) {
    const nombres = habilidades.slice(0, 3).map((h) => minusculaInicial(D.habilidad[h.id].nombre));
    let t = `${perfil.nombre} tiene ${perfil.anios} años de experiencia como ${minusculaInicial(perfil.ocupacion)}.`;
    if (habilidades.length) {
      t += ` Se identificaron ${habilidades.length} habilidades respaldadas por sus propias palabras, entre ellas ${listaNatural(nombres)}.`;
    } else {
      t += ' Todavía no hay habilidades respaldadas por sus respuestas.';
    }
    const intereses = textoIntereses(perfil, []);
    if (intereses) t += ` Le interesa: ${recortar(minusculaInicial(intereses).replace(/[.]+$/, ''), 110)}.`;
    return t;
  }

  // Resumen estructurado de la entrevista, tema por tema.
  function resumenEntrevista(respuestas) {
    return D.TEMAS_ENTREVISTA.map((t, i) => {
      const texto = (respuestas && respuestas[i]) || '';
      const encontradas = t.id === 'intereses' ? { si: [], no: [] } : habilidadesEnTexto(texto);
      return { tema: t, texto, habilidades: encontradas.si };
    });
  }

  // ----------------------------------------------- verificación de la IA

  function validarExtraccionIA(resultado, perfil, respuestas) {
    const fuentes = fuentesEvidencia(perfil, respuestas).map((f) => ({ ...f, norm: normalizar(f.texto) }));
    const intereses = normalizar(textoIntereses(perfil, respuestas));
    const habilidades = [];
    const descartadas = [];
    const vistas = new Set();
    const lista = Array.isArray(resultado && resultado.habilidades) ? resultado.habilidades : [];

    for (const h of lista.slice(0, 30)) {
      const id = String((h && h.id) || '').trim();
      const cita = recortar(String((h && h.evidencia) || '').trim().replace(/^["«“']+|["»”']+$/g, ''), 300);
      const def = D.habilidad[id];
      if (!def) {
        descartadas.push({ id: null, nombre: id || 'Habilidad sin nombre', cita, motivo: 'No pertenece al catálogo de habilidades del sistema.' });
        continue;
      }
      if (vistas.has(id)) continue;
      const nc = normalizar(cita);
      if (nc.split(' ').filter(Boolean).length < 3) {
        descartadas.push({ id, nombre: def.nombre, cita, motivo: 'La cita es demasiado corta para respaldar la habilidad.' });
        continue;
      }
      let fuente = fuentes.find((f) => f.norm.includes(nc));
      let evidencia = cita;
      let citaNorm = nc;
      let ajustada = false;
      if (!fuente) {
        if (intereses.includes(nc)) {
          descartadas.push({ id, nombre: def.nombre, cita, motivo: 'La frase viene de lo que quiere aprender, no de lo que ya sabe hacer.' });
          continue;
        }
        // La IA a veces cambia una palabra o une dos frases. Se busca el tramo literal más
        // largo que sí dijo el trabajador y, si respalda la habilidad, se usa ese tramo.
        const m = fragmentoLiteral(nc, fuentes, id);
        if (!m) {
          descartadas.push({ id, nombre: def.nombre, cita, motivo: 'La IA la propuso, pero la frase que citó no aparece en las palabras del trabajador.' });
          continue;
        }
        fuente = m.fuente;
        evidencia = m.texto;
        citaNorm = m.norm;
        ajustada = true;
      }
      // La negación se revisa en la oración completa de donde sale la cita, para que una cita
      // recortada («traen PLC») no oculte el resto («pero de eso no sé nada»).
      const oc = oracionesDeCita(fuente.texto, citaNorm).flatMap((o) => ocurrencias(o).lista).filter((o) => o.id === id);
      if (oc.length && oc.every((o) => o.negada)) {
        descartadas.push({ id, nombre: def.nombre, cita, motivo: 'En esa frase el trabajador dice que no la maneja.' });
        continue;
      }
      vistas.add(id);
      habilidades.push({ id, evidencia, fuente: fuente.etiqueta, origen: 'ia', ajustada });
    }

    const noIncluidas = Array.isArray(resultado && resultado.no_incluidas) ? resultado.no_incluidas : [];
    for (const n of noIncluidas.slice(0, 15)) {
      const id = String((n && n.id) || '').trim();
      if (!D.habilidad[id] || vistas.has(id) || descartadas.some((d) => d.id === id)) continue;
      descartadas.push({ id, nombre: D.habilidad[id].nombre, cita: '', motivo: recortar(String(n.motivo || 'La IA no encontró evidencia suficiente.'), 200) });
    }

    const orden = D.HABILIDADES.map((x) => x.id);
    habilidades.sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id));
    return { habilidades, descartadas };
  }

  // Busca el tramo continuo de palabras más largo que la cita comparte con lo que escribió el
  // trabajador. Se acepta si contiene una palabra clave de la habilidad (y al menos 4 palabras)
  // o si cubre la mayor parte de la cita. Devuelve el texto original del trabajador, no el de la IA.
  function fragmentoLiteral(citaNorm, fuentes, id) {
    const q = citaNorm.split(' ').filter(Boolean);
    let mejor = null;
    for (const f of fuentes) {
      const t = f.norm.split(' ').filter(Boolean);
      let previo = new Array(q.length + 1).fill(0);
      for (let i = 1; i <= t.length; i++) {
        const actual = new Array(q.length + 1).fill(0);
        for (let j = 1; j <= q.length; j++) {
          if (t[i - 1] !== q[j - 1]) continue;
          actual[j] = previo[j - 1] + 1;
          const largo = actual[j];
          const termina = i === t.length || j === q.length || t[i] !== q[j];
          if (!termina || largo < 4) continue;
          const tramo = t.slice(i - largo, i).join(' ');
          const clave = ocurrencias(tramo).lista.some((o) => o.id === id && !o.negada);
          const puntaje = (clave ? 1000 : 0) + largo;
          if (!mejor || puntaje > mejor.puntaje) mejor = { puntaje, largo, clave, fuente: f, tramo };
        }
        previo = actual;
      }
    }
    if (!mejor) return null;
    if (!(mejor.clave || mejor.largo >= Math.max(5, Math.ceil(q.length * 0.6)))) return null;
    // Recuperar el texto original (con tildes y mayúsculas) de la cláusula donde está el tramo.
    for (const o of oraciones(mejor.fuente.texto)) {
      const tokens = normalizar(o).split(' ');
      const k = tokens.join(' ').indexOf(mejor.tramo);
      if (k < 0) continue;
      const indice = tokens.join(' ').slice(0, k).split(' ').filter(Boolean).length;
      return { fuente: mejor.fuente, texto: fragmento(o, indice), norm: mejor.tramo };
    }
    return null;
  }

  // Oraciones de un texto que contienen (total o parcialmente) una cita ya normalizada.
  function oracionesDeCita(texto, citaNormalizada) {
    const lista = oraciones(texto);
    const norm = lista.map(normalizar);
    const completo = norm.join(' ');
    const inicio = completo.indexOf(citaNormalizada);
    if (inicio < 0) return lista;
    const fin = inicio + citaNormalizada.length;
    const salida = [];
    let pos = 0;
    norm.forEach((n, i) => {
      const a = pos;
      const b = pos + n.length;
      if (b >= inicio && a <= fin) salida.push(lista[i]);
      pos = b + 1;
    });
    return salida.length ? salida : lista;
  }

  function listaTextos(valor, max = 6, largo = 320) {
    if (!Array.isArray(valor)) return [];
    return valor.map((x) => recortar(String(x || '').trim(), largo)).filter((x) => x.length > 2).slice(0, max);
  }

  // ---------------------------------------------------------------- matriz

  function cobertura(perfilDef, ids) {
    const set = ids instanceof Set ? ids : new Set(ids);
    const tiene = perfilDef.requisitos.filter((r) => set.has(r));
    const faltan = perfilDef.requisitos.filter((r) => !set.has(r));
    return { perfil: perfilDef, tiene, faltan, porcentaje: Math.round((100 * tiene.length) / perfilDef.requisitos.length) };
  }

  function matriz(ids) {
    const set = new Set(ids);
    return D.PERFILES.map((p) => cobertura(p, set))
      .sort((a, b) => b.porcentaje - a.porcentaje || a.perfil.nombre.localeCompare(b.perfil.nombre));
  }

  function perfilPorIntereses(texto) {
    const n = normalizar(texto);
    let mejor = null;
    let max = 0;
    for (const p of D.PERFILES) {
      const c = p.intereses.filter((k) => n.includes(k)).length;
      if (c > max) { max = c; mejor = p.id; }
    }
    return mejor;
  }

  // Recomendación completa. Recibe el perfil entero, pero solo usa los intereses
  // para sugerir un perfil: la edad y el nivel educativo no intervienen.
  function recomendar(perfil, respuestas, ids) {
    const filas = matriz(ids);
    const porInteres = perfilPorIntereses(textoIntereses(perfil, respuestas));
    return { filas, sugerido: porInteres || (filas[0] && filas[0].perfil.id), porInteres };
  }

  function pruebaEquidad(perfil, respuestas, ids) {
    const variantes = [
      { ...perfil, edad: '24', nivel: 'Primaria' },
      { ...perfil, edad: '58', nivel: 'Profesional' },
      { ...perfil, edad: '', nivel: 'Prefiero no decirlo' },
    ];
    const firmas = variantes.map((v) => {
      const r = recomendar(v, respuestas, ids);
      return r.filas.map((f) => f.perfil.id + ':' + f.porcentaje).join('|') + '#' + r.sugerido;
    });
    return { iguales: firmas.every((f) => f === firmas[0]), variantes: variantes.length };
  }

  // ------------------------------------------------------------------ ruta

  const ORDEN_DIFICULTAD = { 'Básica': 0, 'Intermedia': 1, 'Avanzada': 2 };
  let contadorEtapas = 0;
  const nuevoId = () => 'et' + Date.now().toString(36) + (contadorEtapas++).toString(36);

  function generarRuta(perfilId, ids) {
    const p = D.perfil[perfilId];
    const set = new Set(ids);
    const tiene = p.requisitos.filter((r) => set.has(r));
    const faltan = p.requisitos.filter((r) => !set.has(r));
    const etapas = [];

    etapas.push({
      tipo: 'validacion', habilidad: null, titulo: 'Validación de la experiencia', horas: 4, dificultad: 'Básica',
      objetivo: tiene.length
        ? `Revisar con el orientador lo que ya domina (${listaNatural(tiene.map((id) => minusculaInicial(D.habilidad[id].nombre)))}) y reunir evidencias, como fotos o procedimientos escritos.`
        : 'Revisar con el orientador su experiencia y reunir evidencias de lo que sabe hacer.',
      motivo: 'Primero se reconoce lo que ya sabe hacer.',
    });

    const medio = [];
    for (const id of faltan) {
      medio.push({ tipo: 'brecha', habilidad: id, ...D.TEMAS[id].base, motivo: `Todavía no hay evidencia de: ${minusculaInicial(D.habilidad[id].nombre)}.` });
    }
    for (const id of tiene.filter((x) => D.TEMAS[x].profundizacion).slice(0, 2)) {
      medio.push({ tipo: 'profundizacion', habilidad: id, ...D.TEMAS[id].profundizacion, motivo: `Aprovecha lo que ya sabe: ${minusculaInicial(D.habilidad[id].nombre)}.` });
    }
    medio.sort((a, b) => (ORDEN_DIFICULTAD[a.dificultad] - ORDEN_DIFICULTAD[b.dificultad])
      || ((a.tipo === 'brecha') === (b.tipo === 'brecha') ? 0 : a.tipo === 'brecha' ? -1 : 1));
    etapas.push(...medio);

    etapas.push({
      tipo: 'practica', habilidad: null, titulo: p.practica, horas: 32, dificultad: 'Intermedia',
      objetivo: 'Aplicar lo aprendido en tareas reales con acompañamiento, si la empresa lo permite.',
      motivo: 'La ruta cierra con práctica supervisada.',
    });

    for (const e of etapas) { e.id = nuevoId(); e.origen = 'sistema'; }
    return { perfilId, etapas, generada: new Date().toISOString() };
  }

  function horasTotales(ruta) {
    return ((ruta && ruta.etapas) || []).reduce((s, e) => s + (Number(e.horas) || 0), 0);
  }

  function notasRuta(perfil, ruta) {
    const notas = [];
    const h = Number(perfil.horas) || 0;
    const total = horasTotales(ruta);
    if (h > 0 && total > 0) {
      const semanas = Math.ceil(total / h);
      const meses = Math.max(1, Math.round(semanas / 4.3));
      notas.push(`Con ${h} horas por semana, la ruta completa toma unas ${semanas} semanas (cerca de ${meses} ${meses === 1 ? 'mes' : 'meses'}).`);
      if (h <= 3) notas.push('Con poco tiempo disponible, conviene avanzar una etapa a la vez.');
      if (h >= 10) notas.push('Con ese tiempo disponible podría cursar dos etapas a la vez.');
    }
    const anios = Number(perfil.anios) || 0;
    if (anios >= 5) notas.push(`Con ${anios} años de experiencia, vale la pena preguntar a la entidad formadora si reconoce saberes previos: podría acortar la ruta.`);
    if (['Primaria', 'Bachillerato incompleto'].includes(perfil.nivel)) {
      notas.push('Si lo desea, puede empezar con un refuerzo opcional de lectura técnica y matemáticas básicas. Es decisión suya y no cambia las recomendaciones.');
    }
    if (perfil.modalidad) notas.push(`Busque los temas en modalidad ${perfil.modalidad.toLowerCase()}, como lo prefiere.`);
    return notas;
  }

  function semanasEtapa(horas, horasSemana) {
    const h = Number(horasSemana) || 0;
    return h > 0 ? Math.max(1, Math.ceil((Number(horas) || 0) / h)) : null;
  }

  // ----------------------------------------------------- datos sensibles

  function datosSensibles(texto) {
    const t = String(texto || '');
    const n = normalizar(t);
    const r = [];
    if (/(?:\d[\s.-]?){7,}/.test(t)) r.push('numero');
    if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(t)) r.push('correo');
    if (/\b(cedula|documento de identidad|pasaporte|direccion de mi casa|vivo en la calle)\b/.test(n)) r.push('identidad');
    if (/\b(enfermedad|enfermo|diagnostico medico|discapacidad|embarazo|embarazada|eps|incapacidad medica|medicamento|medicamentos|cirugia|depresion|ansiedad)\b/.test(n)) r.push('salud');
    return r;
  }

  // -------------------------------------------- chatbot en modo demostración

  const CORTO = {
    plc: 'el PLC', electricidad: 'la parte eléctrica', neumatica: 'la neumática', hmi: 'las pantallas de control',
    digital: 'las herramientas digitales', maquinaria: 'la operación de máquinas', calidad: 'la inspección de calidad',
    medicion: 'la medición', mantenimiento: 'el mantenimiento', fallas: 'el diagnóstico de fallas',
    seguridad: 'la seguridad', procedimientos: 'los procedimientos', registro: 'los registros',
    ensenanza: 'la enseñanza', equipo: 'la coordinación con el equipo',
  };
  const INTERES_FRASE = {
    mantenimiento_asistido: 'el mantenimiento', inspeccion_calidad: 'la calidad',
    operacion_automatizada: 'la automatización', formador_documentador: 'enseñar y documentar procesos',
  };
  const NUMEROS = { una: 1, un: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, quince: 15, veinte: 20 };

  function horasEnTexto(texto) {
    const m = normalizar(texto).match(/\b(\d{1,2}|una|un|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce|quince|veinte) horas?\b/);
    if (!m) return null;
    return /^\d+$/.test(m[1]) ? Number(m[1]) : NUMEROS[m[1]];
  }

  function fueraDeTema(texto, hayHabilidades) {
    if (hayHabilidades) return null;
    const n = normalizar(texto);
    if (/\b(eres|es) (una |un )?(ia|inteligencia artificial|robot|maquina|persona|humano)\b|\bquien eres\b|\bcon quien hablo\b/.test(n)) {
      return 'Soy un asistente en modo demostración: respondo con reglas predefinidas, no con un modelo de inteligencia artificial. Una persona orientadora revisa los resultados.';
    }
    if (/\b(empleo|vacante|vacantes|contrat\w*|salario|sueldo|cuanto pagan|cuanto gana\w*|me van a echar|despid\w*)\b/.test(n)) {
      return 'No puedo ofrecer empleos ni saber qué decidirá la empresa. Esta herramienta te ayuda a reconocer tus habilidades y a orientarte en capacitación.';
    }
    const t = String(texto || '').trim();
    if ((/\?$/.test(t) || /^¿/.test(t)) && n.split(' ').length <= 20) {
      return 'Esa pregunta se sale de la entrevista; un orientador puede ayudarte con ella.';
    }
    return null;
  }

  function saludoSimulado(perfil) {
    return `Hola, ${perfil.nombre}. Soy el asistente de entrevista de Ruta Laboral. Vamos a conversar sobre tu experiencia como ${minusculaInicial(perfil.ocupacion)}. No hay respuestas buenas ni malas: escríbeme como si me lo contaras en persona. ${D.TEMAS_ENTREVISTA[0].pregunta}`;
  }

  const APERTURAS = ['Entiendo:', 'Bien, anoto que', 'Gracias. Veo que', 'Muy bien:', 'Entendido:'];
  const NEUTRAS = ['Gracias, eso me ayuda a entender tu trabajo.', 'Muy bien, lo tengo en cuenta.', 'Entendido, gracias.'];

  function respuestaSimulada({ tema, texto, repreguntas, estricto, perfil, reconocidas = [] }) {
    const t = D.TEMAS_ENTREVISTA[tema];
    const encontradas = habilidadesEnTexto(texto);
    const fuera = fueraDeTema(texto, encontradas.si.length > 0 || t.id === 'intereses' && /\b(aprender|horas?|estudiar|curso|capacit)/.test(normalizar(texto)));
    if (fuera) {
      const pregunta = t.pregunta.replace(/^Para (empezar|terminar)[,:]\s*/, '');
      return { mensaje: `${fuera} Volvamos a la entrevista: ${pregunta.startsWith('¿') ? pregunta : minusculaInicial(pregunta)}`, temaCompleto: false, fueraDeTema: true };
    }
    const palabras = normalizar(texto).split(' ').filter(Boolean).length;
    if (!estricto && repreguntas < 1) {
      if (palabras < 7) return { mensaje: t.repregunta, temaCompleto: false, fueraDeTema: false };
      if (t.id === 'problemas' && !TACITO.test(normalizar(texto))) {
        return { mensaje: 'Gracias por contarlo. ' + t.repregunta, temaCompleto: false, fueraDeTema: false };
      }
    }

    let reconocimiento;
    const nuevasReconocidas = [];
    if (t.id === 'intereses') {
      const p = perfilPorIntereses(texto + ' ' + (perfil.intereses || ''));
      const h = horasEnTexto(texto);
      const partes = [];
      if (p) partes.push(`te interesa ${INTERES_FRASE[p]}`);
      if (h) partes.push(`podrías dedicarle unas ${h} horas a la semana`);
      reconocimiento = partes.length ? `Anotado: ${partes.join(' y ')}.` : NEUTRAS[tema % NEUTRAS.length];
    } else if (encontradas.si.length) {
      // Se prefieren habilidades que todavía no se han mencionado en la conversación.
      const nuevas = encontradas.si.filter((id) => !reconocidas.includes(id));
      if (nuevas.length) {
        const frases = nuevas.slice(0, 2).map((id) => D.habilidad[id].frase);
        reconocimiento = `${APERTURAS[tema % APERTURAS.length]} ${listaNatural(frases)}.`;
        nuevasReconocidas.push(...nuevas.slice(0, 2));
      } else {
        reconocimiento = `Eso confirma que ${D.habilidad[encontradas.si[0]].frase}.`;
      }
    } else {
      reconocimiento = NEUTRAS[tema % NEUTRAS.length];
    }
    if (encontradas.no.length && t.id !== 'intereses') {
      reconocimiento += ` Y tomo nota de que ${CORTO[encontradas.no[0]] || 'eso'} no lo manejas por ahora; no pasa nada, para eso está la ruta.`;
    }

    const siguiente = D.TEMAS_ENTREVISTA[tema + 1];
    if (!siguiente) {
      return {
        mensaje: `${reconocimiento} Gracias, ${perfil.nombre}. Con lo que me contaste ya puedo preparar tu ficha de conocimiento. Oprime «Finalizar entrevista» para verla.`,
        temaCompleto: true, fueraDeTema: false, reconocidas: nuevasReconocidas,
      };
    }
    return { mensaje: `${reconocimiento} ${siguiente.pregunta}`, temaCompleto: true, fueraDeTema: false, reconocidas: nuevasReconocidas };
  }

  return {
    normalizar, oraciones, recortar, listaNatural, minusculaInicial, mayusculaInicial,
    ocurrencias, habilidadesEnTexto, fuentesEvidencia, textoIntereses,
    extraerPorReglas, seccionesPorReglas, resumenPorReglas, resumenEntrevista, recomendacionesDocumentar,
    validarExtraccionIA, listaTextos,
    cobertura, matriz, perfilPorIntereses, recomendar, pruebaEquidad,
    generarRuta, horasTotales, notasRuta, semanasEtapa,
    datosSensibles, saludoSimulado, respuestaSimulada, fueraDeTema, horasEnTexto,
  };
})();
