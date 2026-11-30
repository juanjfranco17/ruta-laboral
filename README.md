# Ruta Laboral

Prototipo académico de una plataforma web con inteligencia artificial para la reconversión laboral en la industria manufacturera. Identifica habilidades transferibles, preserva conocimiento tácito y genera rutas personalizadas de capacitación que revisa una persona orientadora.

Laboratorio de Inteligencia Artificial Aplicada a la Invención, la Ingeniería y la Gestión Empresarial. Universidad Nacional de Colombia, sede Manizales. Grupo 1, 2026-II.

**Página publicada:** https://ruta-laboral-unal.vercel.app (también responde en https://ruta-laboral-one.vercel.app)

## Demostración en cinco minutos

1. Abrir la página y oprimir **Iniciar demostración**.
2. Aceptar el consentimiento (elegir «Con IA real» si está disponible).
3. Avanzar con **Siguiente** en la barra inferior:
   1. Perfil de Carlos (caso ficticio).
   2. Entrevista: oprimir **Reproducir entrevista de Carlos**.
   3. Ficha de conocimiento: cada habilidad muestra la frase que la respalda. El PLC no aparece porque Carlos dijo que no lo maneja.
   4. Matriz de habilidades y botón **Ver motivo**.
   5. Ruta de aprendizaje para el perfil que coincide con sus intereses.
   6. Panel del orientador: validar habilidades, ajustar la ruta y guardar la decisión.
   7. Resultado final con el sello de aprobación.
4. **Reiniciar** (arriba a la derecha) deja la página lista para otra presentación.

El selector **Ver como** cambia entre Trabajador, Orientador y Empresa sin crear cuentas.

## Estructura del código

| Archivo | Contenido |
|---|---|
| `index.html` | Estructura de la página y carga de los scripts. |
| `estilos.css` | Diseño visual, versión para celular e impresión. |
| `datos.js` | Catálogo de habilidades, perfiles laborales, temas de capacitación, preguntas de la entrevista, caso de Carlos y datos ficticios de la empresa. |
| `motor.js` | Reglas sin IA: extracción por palabras clave con detección de negaciones, verificación de las citas que propone la IA, matriz de cobertura, generación de la ruta y respuestas del modo demostración. |
| `ia.js` | Cliente que llama a `/api/chat` y detecta si la IA está disponible. |
| `app.js` | Vistas, estado guardado en el navegador, recorrido de demostración y acciones. |
| `api/chat.js` | Función de servidor en Vercel que llama a Google Gemini. La clave de la API solo existe aquí, como variable de entorno. |
| `vercel.json` | Configuración del despliegue. |

No hay dependencias ni paso de compilación.

## Cómo ejecutar

**En Vercel (como está publicado):**

1. Importar este repositorio en Vercel con el ajuste preestablecido «Other».
2. En *Settings → Environment Variables*, crear `GEMINI_API_KEY` con una clave de Google AI Studio (nivel gratuito).
3. Opcional: `GEMINI_MODEL` para fijar un modelo, por ejemplo `gemini-3.5-flash-lite`. Si no se define, la función prueba varios modelos en orden.
4. Cada cambio en la rama `main` se publica automáticamente.

**En un computador, sin IA:** abrir `index.html` en el navegador. La plataforma funciona completa en modo demostración, con reglas predefinidas.

**En un computador, con IA:** instalar la CLI de Vercel y ejecutar `vercel dev` con la variable `GEMINI_API_KEY` definida.

## Qué usa IA real y qué es simulado

| Función | Cómo funciona | Tipo |
|---|---|---|
| Entrevista conversacional | Gemini, llamado desde la función de servidor. Si falla o no hay clave, sigue con reglas predefinidas y lo indica en cada mensaje. | IA real, con respaldo simulado |
| Identificación de habilidades | Gemini propone habilidades del catálogo con una cita textual. El navegador verifica que la cita esté en las palabras del trabajador, que no venga de sus intereses y que no sea una negación; si no cumple, se descarta y se explica por qué. | IA real + verificación por reglas |
| Matriz de habilidades | Cobertura = 100 × habilidades respaldadas ÷ requisitos del perfil. | Reglas, sin IA |
| Ruta de aprendizaje | Tres módulos por perfil, con temas sugeridos y horas estimadas por el equipo. No se inventan cursos, fechas ni enlaces. | Reglas, sin IA |
| Revisión | Persona orientadora. | Humana |
| Panel de empresa | Datos agregados ficticios. | Datos ficticios |

La interfaz muestra en cada mensaje del chatbot si lo generó la IA o si es una respuesta predefinida, y la página «IA y privacidad» resume este cuadro con el estado real de la conexión.

## Ética y privacidad

- Consentimiento informado antes de registrar datos, con la opción de no usar IA externa.
- No se piden cédula, dirección, teléfono ni datos médicos; la página avisa si se escriben.
- Los datos se guardan solo en el navegador (almacenamiento local) y se pueden corregir o eliminar.
- Con IA real, el texto de la entrevista se envía a Google. En el nivel gratuito, Google puede usarlo para mejorar sus productos, por eso se usan solo datos ficticios.
- La matriz y la ruta no usan la edad, el nivel educativo ni el nombre. El panel del orientador incluye una prueba de equidad.
- El resultado es orientativo: no garantiza empleo ni reemplaza la orientación profesional.

## Limitaciones actuales

- Prototipo con datos ficticios; no se ha probado con trabajadores reales.
- No hay un catálogo verificado de cursos conectado: los temas son sugeridos.
- Los datos viven en un solo navegador; el orientador y la empresa no ven lo que se registre en otro dispositivo.
- El nivel gratuito de Gemini tiene límites de uso; si se agotan, la plataforma pasa a modo demostración.
- Las reglas de palabras clave pueden equivocarse con frases poco comunes; por eso el trabajador y el orientador corrigen.

## Mejoras para futuras versiones

- Base de datos y autenticación para que cada rol trabaje desde su propio equipo.
- Catálogo autorizado de cursos con fuente, fecha y requisitos verificados.
- Piloto con una empresa y medición de pertinencia, usabilidad y trazabilidad.
- Entrevista por voz.
- Revisión jurídica de protección de datos (Ley 1581 de 2012) antes de usar datos reales.

## Equipo

- Sebastián Villa Marulanda: desarrollo tecnológico.
- Jerónimo Delgado Arévalo: investigación y análisis.
- Juan Jacobo Franco Ocampo: viabilidad y evaluación.
- Kevin Alexander Ordóñez Arcos: coordinación.
