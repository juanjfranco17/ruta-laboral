/*
 * Ruta Laboral — cliente de IA.
 *
 * Habla con /api/chat (función de servidor en Vercel). El navegador nunca ve la clave.
 * Si el servidor no responde, no tiene clave o el modelo falla, la plataforma
 * sigue en modo demostración (reglas predefinidas) y lo indica en pantalla.
 */
window.RL = window.RL || {};

RL.ia = (() => {
  const RUTA = '/api/chat';
  const estado = { verificado: false, disponible: false, modelo: null, proveedor: 'Google Gemini', motivo: '' };
  let verificacion = null;

  async function conTiempo(url, opciones, ms) {
    const control = new AbortController();
    const reloj = setTimeout(() => control.abort(), ms);
    try {
      return await fetch(url, { ...opciones, signal: control.signal });
    } finally {
      clearTimeout(reloj);
    }
  }

  function verificar() {
    if (verificacion) return verificacion;
    verificacion = (async () => {
      if (location.protocol === 'file:') {
        Object.assign(estado, { verificado: true, disponible: false, motivo: 'La página se abrió como archivo local, sin servidor.' });
        return estado;
      }
      try {
        const r = await conTiempo(RUTA, { method: 'GET', cache: 'no-store' }, 7000);
        const j = await r.json();
        Object.assign(estado, {
          verificado: true,
          disponible: Boolean(r.ok && j && j.ia),
          modelo: j && j.modelo && j.modelo !== 'automático' ? j.modelo : null,
          proveedor: (j && j.proveedor) || 'Google Gemini',
          motivo: r.ok && j && j.ia ? '' : 'El servidor no tiene configurada la clave de la IA.',
        });
      } catch (e) {
        Object.assign(estado, { verificado: true, disponible: false, motivo: 'No hay conexión con el servidor de IA.' });
      }
      return estado;
    })();
    return verificacion;
  }

  async function llamar(cuerpo, ms) {
    let r;
    try {
      r = await conTiempo(RUTA, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
      }, ms);
    } catch (e) {
      throw new Error(e && e.name === 'AbortError' ? 'El modelo tardó demasiado en responder.' : 'No hay conexión con el servidor de IA.');
    }
    let j = null;
    try { j = await r.json(); } catch (e) { /* respuesta vacía */ }
    if (!r.ok) throw new Error((j && j.detalle) || `El servidor respondió con el código ${r.status}.`);
    if (j && j.modelo) estado.modelo = j.modelo;
    return j || {};
  }

  return {
    estado,
    verificar,
    turno: (datos) => llamar({ accion: 'turno', ...datos }, 30000),
    extraer: (datos) => llamar({ accion: 'extraer', ...datos }, 45000),
  };
})();
