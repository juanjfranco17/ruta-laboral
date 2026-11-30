/*
 * Ruta Laboral — catálogos y caso de demostración.
 *
 * Todo lo que hay en este archivo es material del prototipo académico:
 * - El catálogo de habilidades, perfiles y temas de capacitación lo definió el equipo.
 * - Las horas de cada tema son estimaciones orientativas del equipo, no la duración de un curso real.
 * - El caso de Carlos y los datos de la empresa son ficticios.
 */
window.RL = window.RL || {};

RL.datos = (() => {
  // Habilidades que el sistema puede reconocer. "claves" son palabras o frases
  // (sin tildes, en minúscula) que el modo de reglas busca en las respuestas.
  const HABILIDADES = [
    {
      id: 'maquinaria', nombre: 'Operación de maquinaria de producción', area: 'Operación',
      descripcion: 'Arranca, ajusta y opera equipos de producción.',
      frase: 'tienes experiencia operando las máquinas',
      claves: ['maquina', 'maquinas', 'maquinaria', 'inyectora', 'inyectoras', 'prensa', 'prensas', 'troqueladora',
        'troqueladoras', 'torno', 'tornos', 'fresadora', 'extrusora', 'molino', 'cortadora', 'dobladora', 'telar',
        'telares', 'linea de produccion', 'arranco', 'arrancar', 'la cuadro', 'cuadrar', 'opero', 'operar',
        'parametros', 'molde', 'moldes', 'selladora', 'empacadora', 'envasadora', 'etiquetadora', 'llenadora',
        'mezcladora', 'horno', 'hornos', 'caldera', 'troquel', 'laminadora', 'rectificadora', 'maquina de coser',
        'fileteadora', 'impresora', 'rotativa', 'tejedora', 'calibro la', 'calibrar la'],
    },
    {
      id: 'calidad', nombre: 'Inspección y control de calidad', area: 'Calidad',
      descripcion: 'Revisa piezas y procesos para detectar defectos.',
      frase: 'revisas la calidad de lo que se produce',
      claves: ['calidad', 'defecto', 'defectos', 'defectuosa', 'defectuosas', 'defectuoso', 'defectuosos', 'rebaba', 'inspeccion',
        'inspecciono', 'inspeccionar', 'reviso las piezas', 'revisar las piezas', 'muestreo', 'rechazo', 'rechazos',
        'no conforme', 'tolerancia', 'tolerancias', 'a simple vista', 'pieza esta buena', 'piezas buenas'],
    },
    {
      id: 'medicion', nombre: 'Uso de instrumentos de medición', area: 'Calidad',
      descripcion: 'Mide piezas con calibrador, micrómetro u otros instrumentos.',
      frase: 'usas instrumentos de medición',
      claves: ['calibrador', 'pie de rey', 'micrometro', 'flexometro', 'galga', 'galgas', 'medir', 'mido',
        'medicion', 'mediciones', 'comparador', 'bascula', 'termometro', 'manometro'],
    },
    {
      id: 'mantenimiento', nombre: 'Mantenimiento preventivo básico', area: 'Mantenimiento',
      descripcion: 'Lubrica, limpia, ajusta y revisa equipos para evitar fallas.',
      frase: 'haces mantenimiento básico a los equipos',
      claves: ['mantenimiento', 'lubricar', 'lubrico', 'lubricacion', 'engrasar', 'engraso', 'grasa', 'aceite',
        'cambiar filtros', 'cambio filtros', 'filtros', 'banda', 'bandas', 'correa', 'correas', 'rodamiento',
        'rodamientos', 'fugas', 'preventivo', 'ajusto', 'apretar'],
    },
    {
      id: 'fallas', nombre: 'Diagnóstico y solución de fallas operativas', area: 'Mantenimiento',
      descripcion: 'Detecta qué anda mal en un equipo y lo resuelve o lo reporta.',
      frase: 'sabes detectar y resolver fallas',
      claves: ['falla', 'fallas', 'averia', 'averias', 'atasco', 'atascada', 'se atasca', 'tapada', 'tapado',
        'ruido', 'ruidos', 'sonaba', 'suena', 'sonido', 'golpe', 'vibracion', 'vibra', 'recalienta', 'quemado', 'olia',
        'olor a', 'solucione',
        'soluciono', 'arregle', 'arreglo', 'repare', 'reparo', 'diagnostico', 'detectar', 'detecto'],
    },
    {
      id: 'seguridad', nombre: 'Seguridad industrial en planta', area: 'Seguridad',
      descripcion: 'Trabaja con elementos de protección y controla los riesgos del equipo.',
      frase: 'tienes en cuenta la seguridad',
      claves: ['seguridad', 'epp', 'elementos de proteccion', 'guantes', 'gafas', 'protector', 'casco', 'bloquear',
        'bloqueo', 'bloqueo la', 'desenergizar', 'riesgo', 'riesgos', 'accidente', 'accidentes', 'la guarda',
        'las guardas', 'paro de emergencia'],
    },
    {
      id: 'procedimientos', nombre: 'Seguimiento de procedimientos e instructivos', area: 'Operación',
      descripcion: 'Conoce y aplica pasos de trabajo, escritos o aprendidos por experiencia.',
      frase: 'sigues procedimientos de trabajo',
      claves: ['procedimiento', 'procedimientos', 'instructivo', 'instructivos', 'paso a paso', 'los pasos',
        'orden de produccion', 'ordenes de produccion', 'ficha tecnica', 'plano', 'planos', 'el manual', 'manuales', 'protocolo',
        'cambio de molde', 'cambio de moldes', 'cambio de referencia', 'de memoria', 'arranque'],
    },
    {
      id: 'registro', nombre: 'Registro de datos de producción', area: 'Gestión',
      descripcion: 'Anota producción, rechazos o novedades en formatos y planillas.',
      frase: 'llevas registros de producción',
      claves: ['registro', 'registros', 'registrar', 'registro los', 'anoto', 'anotar', 'planilla', 'planillas',
        'formato', 'formatos', 'reporte', 'reportes', 'bitacora', 'conteo'],
    },
    {
      id: 'ensenanza', nombre: 'Enseñanza y acompañamiento a compañeros', area: 'Transferencia de conocimiento',
      descripcion: 'Explica el trabajo a personas nuevas o con menos experiencia.',
      frase: 'les enseñas a otros',
      claves: ['enseno', 'ensenar', 'ensenarles', 'explico', 'explicar', 'capacito', 'capacitar', 'entreno',
        'entrenar', 'los nuevos', 'operarios nuevos', 'personal nuevo', 'induccion', 'acompano'],
    },
    {
      id: 'equipo', nombre: 'Trabajo en equipo y comunicación en el turno', area: 'Gestión',
      descripcion: 'Coordina con compañeros, supervisores y otras áreas.',
      frase: 'te coordinas con tu equipo',
      claves: ['entrega de turno', 'companeros', 'trabajo en equipo', 'coordino', 'coordinar', 'supervisor',
        'jefe de turno', 'le aviso', 'aviso al', 'comunico', 'comunicar', 'reunion'],
    },
    {
      id: 'electricidad', nombre: 'Electricidad básica industrial', area: 'Mantenimiento',
      descripcion: 'Entiende circuitos, motores y mediciones eléctricas básicas.',
      frase: 'tienes nociones de electricidad',
      claves: ['electrico', 'electrica', 'electricos', 'electricidad', 'multimetro', 'voltaje', 'corriente electrica',
        'cableado', 'breaker', 'contactor', 'tablero electrico', 'motor electrico'],
    },
    {
      id: 'neumatica', nombre: 'Neumática e hidráulica básica', area: 'Mantenimiento',
      descripcion: 'Conoce cilindros, válvulas y sistemas de aire comprimido o aceite a presión.',
      frase: 'conoces algo de neumática o hidráulica',
      claves: ['neumatico', 'neumatica', 'neumaticos', 'hidraulico', 'hidraulica', 'aire comprimido',
        'cilindro neumatico', 'cilindros neumaticos', 'electrovalvula', 'electrovalvulas', 'compresor'],
    },
    {
      id: 'hmi', nombre: 'Manejo de pantallas de control (HMI)', area: 'Automatización',
      descripcion: 'Opera equipos desde pantallas o paneles de control y atiende alarmas.',
      frase: 'manejas pantallas de control',
      claves: ['hmi', 'pantalla de la maquina', 'pantalla tactil', 'panel de control', 'panel tactil', 'scada',
        'alarmas en pantalla'],
    },
    {
      id: 'plc', nombre: 'Fundamentos de PLC y automatización', area: 'Automatización',
      descripcion: 'Comprende cómo un controlador programable maneja una máquina.',
      frase: 'conoces de PLC o automatización',
      claves: ['plc', 'plcs', 'automata', 'controlador logico', 'ladder'],
    },
    {
      id: 'digital', nombre: 'Herramientas digitales básicas', area: 'Gestión',
      descripcion: 'Usa computador, hojas de cálculo, correo o aplicaciones de trabajo.',
      frase: 'manejas herramientas digitales',
      claves: ['computador', 'computadora', 'excel', 'hoja de calculo', 'hojas de calculo', 'correo electronico',
        'tablet', 'aplicacion', 'software', 'word'],
    },
  ];

  // Perfiles laborales posibles. Son posibilidades orientativas, no vacantes.
  const PERFILES = [
    {
      id: 'mantenimiento_asistido', nombre: 'Técnico(a) de mantenimiento asistido',
      descripcion: 'Inspecciona los equipos y apoya su mantenimiento preventivo, incluidas las partes eléctrica y neumática, trabajando con seguridad.',
      requisitos: ['calidad', 'seguridad', 'electricidad', 'neumatica'],
      intereses: ['mantenimiento', 'electric', 'neumatic', 'hidraulic', 'reparar', 'arreglar', 'mecanic'],
      // La ruta se organiza en tres módulos cortos (36 h en total), como en el prototipo del informe.
      modulos: [
        { titulo: 'Seguridad y diagnóstico', horas: 9, dificultad: 'Básica', cubre: ['seguridad'],
          objetivo: 'Identificar riesgos y describir síntomas sin intervenir fuera de su competencia.',
          temas: ['Seguridad industrial', 'bloqueo y etiquetado', 'diagnóstico inicial'] },
        { titulo: 'Mantenimiento preventivo', horas: 13, dificultad: 'Intermedia', cubre: ['mantenimiento', 'electricidad', 'neumatica'],
          objetivo: 'Conocer rutinas, componentes y registros habituales.',
          temas: ['Lubricación', 'inspección', 'componentes eléctricos y neumáticos básicos', 'lectura de manuales'] },
        { titulo: 'Acompañamiento técnico', horas: 14, dificultad: 'Intermedia', cubre: ['calidad'],
          objetivo: 'Participar en una rutina asistida y documentar hallazgos.',
          temas: ['Órdenes de trabajo', 'inspección y reporte de fallas', 'práctica supervisada'] },
      ],
    },
    {
      id: 'inspeccion_calidad', nombre: 'Inspector(a) de calidad',
      descripcion: 'Verifica que piezas y procesos cumplan las especificaciones y registra los resultados.',
      requisitos: ['calidad', 'medicion', 'procedimientos', 'registro', 'digital'],
      intereses: ['calidad', 'inspeccion', 'medir', 'metrologia', 'laboratorio'],
      modulos: [
        { titulo: 'Metrología aplicada', horas: 10, dificultad: 'Básica', cubre: ['medicion', 'procedimientos'],
          objetivo: 'Medir con calibrador y micrómetro e interpretar tolerancias sencillas.',
          temas: ['Instrumentos de medición', 'tolerancias', 'lectura de planos básicos'] },
        { titulo: 'Registro digital de calidad', horas: 12, dificultad: 'Intermedia', cubre: ['calidad', 'registro', 'digital'],
          objetivo: 'Registrar inspecciones y no conformidades en formatos digitales.',
          temas: ['Criterios de aceptación', 'formatos de inspección', 'hojas de cálculo'] },
        { titulo: 'Indicadores y trazabilidad', horas: 14, dificultad: 'Intermedia', cubre: ['calidad', 'registro'],
          objetivo: 'Calcular indicadores sencillos y seguir un lote desde la inspección hasta el reporte.',
          temas: ['Indicadores de rechazo', 'trazabilidad por lote', 'práctica supervisada'] },
      ],
    },
    {
      id: 'operacion_automatizada', nombre: 'Operador(a) de procesos automatizados',
      descripcion: 'Opera y supervisa líneas o celdas automatizadas y atiende sus alarmas desde pantallas de control.',
      requisitos: ['maquinaria', 'procedimientos', 'seguridad', 'fallas', 'hmi', 'plc'],
      intereses: ['automatiz', 'robot', 'plc', 'pantalla', 'tecnologia', 'programar'],
      modulos: [
        { titulo: 'Fundamentos de sensores', horas: 10, dificultad: 'Básica', cubre: ['maquinaria', 'fallas'],
          objetivo: 'Reconocer los sensores y actuadores de una línea y cómo avisan una falla.',
          temas: ['Tipos de sensores', 'actuadores', 'señales de falla'] },
        { titulo: 'Lógica básica de control', horas: 14, dificultad: 'Intermedia', cubre: ['plc', 'hmi'],
          objetivo: 'Entender qué hace un PLC y operar el equipo desde la pantalla de control.',
          temas: ['Entradas y salidas de un PLC', 'pantallas de control (HMI)', 'alarmas comunes'] },
        { titulo: 'Seguridad en sistemas automatizados', horas: 14, dificultad: 'Intermedia', cubre: ['seguridad', 'procedimientos'],
          objetivo: 'Operar una celda automatizada con sus protecciones y procedimientos, bajo supervisión.',
          temas: ['Paros de emergencia y guardas', 'procedimientos de arranque', 'práctica supervisada'] },
      ],
    },
    {
      id: 'formador_documentador', nombre: 'Formador(a) interno(a) y documentador(a) de procesos',
      descripcion: 'Documenta los procedimientos de la planta y acompaña la formación de personal nuevo.',
      requisitos: ['procedimientos', 'ensenanza', 'equipo', 'seguridad', 'digital'],
      intereses: ['ensenar', 'capacitar', 'formar', 'instructor', 'documentar', 'explicar'],
      modulos: [
        { titulo: 'Documentación de procedimientos', horas: 10, dificultad: 'Básica', cubre: ['procedimientos', 'seguridad', 'digital'],
          objetivo: 'Escribir paso a paso lo que ya domina, con fotos y puntos de seguridad.',
          temas: ['Redacción de instructivos', 'fotos y diagramas', 'puntos críticos de seguridad'] },
        { titulo: 'Enseñar en el puesto de trabajo', horas: 10, dificultad: 'Básica', cubre: ['ensenanza', 'equipo'],
          objetivo: 'Explicar una tarea y comprobar que la otra persona la aprendió.',
          temas: ['Instrucción en el puesto', 'comunicación con el equipo', 'retroalimentación'] },
        { titulo: 'Acompañamiento de personal nuevo', horas: 12, dificultad: 'Intermedia', cubre: ['ensenanza', 'digital'],
          objetivo: 'Acompañar la inducción de una persona nueva y registrar su avance.',
          temas: ['Plan de inducción', 'seguimiento del aprendizaje', 'práctica supervisada'] },
      ],
    },
  ];

  // Temas de capacitación sugeridos por habilidad. NO son cursos verificados.
  const TEMAS = {
    maquinaria: {
      base: { titulo: 'Operación segura de máquinas de producción', horas: 10, dificultad: 'Básica',
        objetivo: 'Operar equipos de producción siguiendo parámetros y normas de seguridad.' },
      profundizacion: { titulo: 'Ajuste de parámetros y optimización del proceso', horas: 10, dificultad: 'Intermedia',
        objetivo: 'Entender por qué se ajusta cada parámetro y cómo afecta la calidad y el tiempo de ciclo.' },
    },
    calidad: {
      base: { titulo: 'Fundamentos de control de calidad', horas: 10, dificultad: 'Básica',
        objetivo: 'Reconocer defectos, criterios de aceptación y cómo se registra una no conformidad.' },
      profundizacion: { titulo: 'Control estadístico de procesos básico', horas: 12, dificultad: 'Intermedia',
        objetivo: 'Usar gráficos de control sencillos para detectar cuándo un proceso se sale de lo normal.' },
    },
    medicion: {
      base: { titulo: 'Metrología dimensional básica', horas: 8, dificultad: 'Básica',
        objetivo: 'Medir correctamente con calibrador y micrómetro y registrar las medidas.' },
      profundizacion: { titulo: 'Interpretación de tolerancias y planos', horas: 10, dificultad: 'Intermedia',
        objetivo: 'Leer tolerancias en planos y decidir si una pieza cumple.' },
    },
    mantenimiento: {
      base: { titulo: 'Mantenimiento preventivo: conceptos y rutinas', horas: 10, dificultad: 'Básica',
        objetivo: 'Entender las rutinas de lubricación, limpieza e inspección y por qué evitan fallas.' },
      profundizacion: { titulo: 'Mantenimiento preventivo planificado y órdenes de trabajo', horas: 12, dificultad: 'Intermedia',
        objetivo: 'Organizar rutinas por frecuencia, registrarlas en órdenes de trabajo y hacerles seguimiento.' },
    },
    fallas: {
      base: { titulo: 'Identificación de fallas comunes en equipos', horas: 8, dificultad: 'Básica',
        objetivo: 'Reconocer señales de falla y reportarlas con información útil para mantenimiento.' },
      profundizacion: { titulo: 'Análisis de fallas y causa raíz', horas: 10, dificultad: 'Intermedia',
        objetivo: 'Pasar de "arreglar" a entender por qué ocurrió la falla, con métodos como los cinco porqués.' },
    },
    seguridad: {
      base: { titulo: 'Seguridad y salud en el trabajo en planta', horas: 8, dificultad: 'Básica',
        objetivo: 'Identificar riesgos del puesto y usar correctamente los elementos de protección.' },
      profundizacion: { titulo: 'Control de energías peligrosas (bloqueo y etiquetado)', horas: 6, dificultad: 'Intermedia',
        objetivo: 'Aplicar el bloqueo y etiquetado de forma completa antes de intervenir un equipo.' },
    },
    procedimientos: {
      base: { titulo: 'Lectura de instructivos y planos básicos', horas: 8, dificultad: 'Básica',
        objetivo: 'Seguir instrucciones escritas y planos sencillos sin depender de la memoria.' },
      profundizacion: { titulo: 'Redacción de procedimientos operativos', horas: 8, dificultad: 'Intermedia',
        objetivo: 'Escribir los pasos que ya domina para que otras personas puedan seguirlos.' },
    },
    registro: {
      base: { titulo: 'Registros de producción en hoja de cálculo', horas: 6, dificultad: 'Básica',
        objetivo: 'Pasar los registros en papel a una hoja de cálculo ordenada.' },
      profundizacion: { titulo: 'Indicadores de producción y reportes', horas: 6, dificultad: 'Intermedia',
        objetivo: 'Calcular e interpretar indicadores sencillos como rechazos o paradas.' },
    },
    ensenanza: {
      base: { titulo: 'Cómo enseñar en el puesto de trabajo', horas: 6, dificultad: 'Básica',
        objetivo: 'Explicar una tarea paso a paso y comprobar que la otra persona la aprendió.' },
      profundizacion: { titulo: 'Formación de formadores en planta', horas: 8, dificultad: 'Intermedia',
        objetivo: 'Preparar y dar sesiones cortas de formación con material de apoyo.' },
    },
    equipo: {
      base: { titulo: 'Comunicación efectiva y trabajo en equipo en planta', horas: 4, dificultad: 'Básica',
        objetivo: 'Entregar turno, reportar novedades y coordinar con otras áreas de forma clara.' },
      profundizacion: { titulo: 'Liderazgo de equipos operativos', horas: 8, dificultad: 'Intermedia',
        objetivo: 'Coordinar un grupo pequeño de trabajo y resolver desacuerdos del turno.' },
    },
    electricidad: {
      base: { titulo: 'Electricidad básica industrial', horas: 12, dificultad: 'Básica',
        objetivo: 'Entender circuitos, motores y mediciones eléctricas básicas, con normas de seguridad.' },
      profundizacion: { titulo: 'Circuitos de control y motores eléctricos', horas: 12, dificultad: 'Intermedia',
        objetivo: 'Interpretar circuitos de mando y diagnosticar fallas eléctricas sencillas.' },
    },
    neumatica: {
      base: { titulo: 'Neumática e hidráulica básica', horas: 12, dificultad: 'Intermedia',
        objetivo: 'Reconocer cilindros, válvulas y circuitos de aire o aceite, y sus fallas típicas.' },
      profundizacion: { titulo: 'Electroneumática', horas: 12, dificultad: 'Intermedia',
        objetivo: 'Entender cómo se controlan los sistemas neumáticos con señales eléctricas.' },
    },
    hmi: {
      base: { titulo: 'Manejo de pantallas de control (HMI)', horas: 8, dificultad: 'Básica',
        objetivo: 'Operar equipos desde pantallas y entender las alarmas más comunes.' },
      profundizacion: { titulo: 'Supervisión de procesos y gestión de alarmas', horas: 8, dificultad: 'Intermedia',
        objetivo: 'Interpretar tendencias y alarmas para actuar antes de que ocurra una parada.' },
    },
    plc: {
      base: { titulo: 'Fundamentos de automatización y PLC', horas: 16, dificultad: 'Avanzada',
        objetivo: 'Comprender qué hace un PLC, sus entradas y salidas, y cómo controla una máquina.' },
      profundizacion: { titulo: 'Programación básica de PLC', horas: 16, dificultad: 'Avanzada',
        objetivo: 'Leer y modificar programas sencillos bajo supervisión.' },
    },
    digital: {
      base: { titulo: 'Herramientas digitales para el trabajo', horas: 6, dificultad: 'Básica',
        objetivo: 'Usar computador, correo y hojas de cálculo para tareas de la planta.' },
      profundizacion: { titulo: 'Documentación digital de procesos', horas: 6, dificultad: 'Intermedia',
        objetivo: 'Crear documentos con fotos y pasos que otros puedan consultar.' },
    },
  };

  const NIVELES = ['Primaria', 'Bachillerato incompleto', 'Bachiller', 'Técnico', 'Tecnólogo', 'Profesional', 'Prefiero no decirlo'];
  const MODALIDADES = ['Presencial', 'Virtual', 'Mixta'];

  // Temas de la entrevista. El orden es el de la conversación.
  const TEMAS_ENTREVISTA = [
    {
      id: 'actividades', titulo: 'Actividades del trabajo',
      objetivo: 'conocer las tareas que hace en un día normal',
      pregunta: 'Para empezar, cuéntame cómo es un día normal en tu trabajo. ¿Qué haces desde que llegas?',
      repregunta: '¿Me cuentas un poco más? Por ejemplo, qué revisas antes de arrancar y qué haces cuando algo no sale bien.',
    },
    {
      id: 'maquinas', titulo: 'Máquinas y herramientas',
      objetivo: 'saber qué máquinas, equipos y herramientas sabe manejar',
      pregunta: '¿Qué máquinas, equipos o herramientas sabes manejar?',
      repregunta: '¿Y qué es lo que mejor sabes ajustar o revisar en esas máquinas?',
    },
    {
      id: 'problemas', titulo: 'Problemas técnicos resueltos',
      objetivo: 'recuperar un problema técnico real que haya resuelto y cómo lo detectó',
      pregunta: 'Piensa en una falla o un problema que hayas resuelto. ¿Qué pasó y qué hiciste?',
      repregunta: '¿Cómo te diste cuenta de que algo andaba mal? A veces es un ruido, un olor o una pieza que sale distinta.',
    },
    {
      id: 'procedimientos', titulo: 'Procedimientos por experiencia',
      objetivo: 'conocer procedimientos que domina por experiencia, aunque no estén escritos',
      pregunta: '¿Qué procedimientos te sabes de memoria, aunque no estén escritos en ningún lado?',
      repregunta: 'Si tuvieras que explicárselo a alguien nuevo, ¿cuál sería el primer paso y cuál el último?',
    },
    {
      id: 'transferibles', titulo: 'Habilidades útiles en otros empleos',
      objetivo: 'identificar lo que sabe hacer que serviría en otro puesto o empresa',
      pregunta: '¿Qué sabes hacer que crees que le serviría a otro puesto o a otra empresa?',
      repregunta: 'Piensa en las cosas en las que tus compañeros te piden ayuda. ¿Cuáles son?',
    },
    {
      id: 'intereses', titulo: 'Intereses y disponibilidad',
      objetivo: 'saber qué le gustaría aprender y cuánto tiempo tiene para capacitarse',
      pregunta: 'Para terminar: ¿qué te gustaría aprender y cuánto tiempo tendrías para capacitarte?',
      repregunta: '¿Cuántas horas a la semana podrías dedicarle, y prefieres clases presenciales o virtuales?',
    },
  ];

  // Caso ficticio de demostración.
  const CARLOS = {
    perfil: {
      nombre: 'Carlos',
      edad: '42',
      ocupacion: 'Operario de producción en una planta de inyección de plástico',
      anios: '12',
      funciones: 'Arranque y operación de inyectoras, inspección de piezas con calibrador, limpieza y lubricación de los equipos, cambio de moldes con apoyo del mecánico.',
      conocimientos: 'Parámetros de inyección (temperatura y tiempos), lectura de órdenes de producción, uso del calibrador pie de rey.',
      habilidades: 'Detectar fallas por el sonido de la máquina, identificar piezas defectuosas a simple vista, trabajar con los elementos de protección y bloquear la máquina antes de intervenirla, enseñar a los operarios nuevos.',
      nivel: 'Bachiller',
      intereses: 'Mantenimiento de máquinas, sobre todo la parte eléctrica.',
      horas: '4',
      modalidad: 'Presencial',
    },
    respuestas: [
      'Llego, reviso la orden de producción y miro cómo está la inyectora. La arranco siguiendo los pasos de siempre y la cuadro hasta que las piezas salgan bien. Durante el día reviso las piezas, separo las que salen con rebaba y anoto los rechazos en la planilla.',
      'Manejo las inyectoras de 150 y 300 toneladas y el molino donde se muele el material recuperado. De herramientas, uso llaves, el calibrador pie de rey y la pistola de aire para limpiar los moldes. Las inyectoras nuevas traen PLC, pero de eso no sé nada; eso lo maneja el técnico.',
      'Una vez la máquina empezó a sacar piezas incompletas. Yo noté que sonaba distinto al cerrar el molde, como un golpe seco. Paré la máquina, revisé y una boquilla estaba tapada; la limpié con el mecánico y volvió a funcionar. Con los años uno aprende a reconocer esos ruidos.',
      'El cambio de molde me lo sé de memoria: apagar la máquina y ponerle el candado de bloqueo antes de meter las manos, ponerme los guantes, bajar la temperatura, soltar las mangueras del agua, cambiar el molde con el puente grúa y volver a cuadrar los parámetros. También el arranque después de un paro largo, que tiene su truco para que el material no se queme.',
      'Sé ver si una pieza está buena a simple vista, sin necesidad de medirla, y sé hacer el mantenimiento básico: engrasar, cambiar filtros y revisar que no haya fugas. Además, a los nuevos les enseño a manejar la máquina; el supervisor siempre me los manda a mí.',
      'Me gustaría aprender más de mantenimiento, sobre todo la parte eléctrica y la neumática, porque las máquinas nuevas traen mucho de eso. Podría estudiar unas cuatro horas a la semana, mejor presencial.',
    ],
  };

  // Panel de empresa: datos ficticios y agregados.
  const EMPRESA = {
    nombre: 'Planta de demostración (ficticia)',
    evaluados: 36,
    fichas: 31,
    revision: { aprobada: 17, ajustes: 5, rechazada: 2, pendiente: 7 },
    habilidades: {
      maquinaria: 32, seguridad: 29, procedimientos: 25, calidad: 23, mantenimiento: 17, fallas: 15,
      medicion: 14, registro: 12, ensenanza: 9, equipo: 8, digital: 6, electricidad: 4, hmi: 3, neumatica: 3, plc: 1,
    },
    brechas: { electricidad: 15, digital: 13, neumatica: 11, hmi: 9, plc: 8, medicion: 5 },
    rutas: { mantenimiento_asistido: 12, inspeccion_calidad: 8, operacion_automatizada: 6, formador_documentador: 5 },
    conocimientos: [
      { tema: 'Procedimientos de arranque y cambio de referencia', area: 'Operación', registros: 38 },
      { tema: 'Señales de falla reconocidas por sonido, olor o vibración', area: 'Mantenimiento', registros: 27 },
      { tema: 'Criterios de calidad visual de las piezas', area: 'Calidad', registros: 22 },
      { tema: 'Rutinas de lubricación y limpieza', area: 'Mantenimiento', registros: 19 },
      { tema: 'Ajustes de parámetros según el material', area: 'Operación', registros: 14 },
    ],
  };

  const EQUIPO = [
    { nombre: 'Sebastián Villa Marulanda', rol: 'Viabilidad y evaluación' },
    { nombre: 'Jerónimo Delgado Arévalo', rol: 'Investigación y análisis' },
    { nombre: 'Juan Jacobo Franco Ocampo', rol: 'Desarrollo tecnológico' },
    { nombre: 'Kevin Alexander Ordóñez Arcos', rol: 'Coordinación del proyecto' },
  ];

  const porId = (lista) => Object.fromEntries(lista.map((x) => [x.id, x]));

  return {
    HABILIDADES, PERFILES, TEMAS, NIVELES, MODALIDADES, TEMAS_ENTREVISTA, CARLOS, EMPRESA, EQUIPO,
    habilidad: porId(HABILIDADES),
    perfil: porId(PERFILES),
  };
})();
