/* =========================================================
   Canal entre la tele y el celular (lo usan remoto.js y control.html)
   - Supabase Realtime (broadcast): los mensajes pasan en el momento
     y no se guardan en ningún lado.
   - La clave de acá abajo es la pública (se puede ver sin problema).
     Lo secreto es el código del control, que NO está en GitHub.
   ========================================================= */
window.abrirCanal = function (secreto, alRecibir, alConectar) {
  "use strict";
  const URL_WS = window.CONTROL_WS || "wss://jsmfkzegsevznmflaqyk.supabase.co/realtime/v1/websocket";
  const CLAVE_PUBLICA = "sb_publishable_svOGh39SoZFI6ua8cNpZAA_jBCrXsg3";
  const TEMA = "realtime:cartel-" + encodeURIComponent(secreto);

  let ws = null, unido = false, ref = 0, latido = null, reintento = null, limite = null;
  let sinRespuesta = false;
  const pendientes = new Map(); // ref → { ok, mal, t }

  function mandar(topic, event, payload) {
    const r = String(++ref);
    ws.send(JSON.stringify({ topic, event, payload, ref: r, join_ref: "1" }));
    return r;
  }

  function cerrar() {
    unido = false;
    clearInterval(latido);
    clearTimeout(limite);
    pendientes.forEach((p) => { clearTimeout(p.t); p.mal(new Error("sin conexión")); });
    pendientes.clear();
    if (ws) {
      ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
      try { ws.close(); } catch (e) {}
      ws = null;
    }
  }

  function caido() {
    cerrar();
    clearTimeout(reintento);
    reintento = setTimeout(conectar, 5000);
  }

  function conectar() {
    clearTimeout(reintento);
    cerrar();
    ref = 0;
    sinRespuesta = false;
    try { ws = new WebSocket(`${URL_WS}?apikey=${CLAVE_PUBLICA}&vsn=1.0.0`); } catch (e) { return caido(); }
    limite = setTimeout(() => { if (!unido) caido(); }, 15000);
    ws.onclose = ws.onerror = caido;
    ws.onopen = () => {
      // el primer mensaje lleva ref "1", igual que join_ref
      mandar(TEMA, "phx_join", { config: { broadcast: { ack: true, self: false }, presence: { enabled: false }, private: false } });
      latido = setInterval(() => {
        if (sinRespuesta) return caido(); // la conexión quedó colgada
        sinRespuesta = true;
        mandar("phoenix", "heartbeat", {});
      }, 25000);
    };
    ws.onmessage = (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      sinRespuesta = false;
      if (m.topic !== TEMA) return;
      if (m.event === "phx_reply") {
        const bien = m.payload && m.payload.status === "ok";
        if (m.ref === "1") {
          if (!bien) return caido();
          unido = true;
          clearTimeout(limite);
          if (alConectar) alConectar();
          return;
        }
        const p = pendientes.get(m.ref);
        if (p) { pendientes.delete(m.ref); clearTimeout(p.t); bien ? p.ok() : p.mal(new Error("rechazado")); }
      } else if (m.event === "phx_close" || m.event === "phx_error") {
        caido();
      } else if (m.event === "broadcast" && m.payload) {
        try { alRecibir(m.payload.event, m.payload.payload); } catch (e) {}
      }
    };
  }

  // Se cumple cuando el servidor confirma que lo recibió
  function enviar(tipo, datos) {
    return new Promise((ok, mal) => {
      if (!unido) return mal(new Error("sin conexión"));
      const r = mandar(TEMA, "broadcast", { type: "broadcast", event: tipo, payload: datos });
      pendientes.set(r, { ok, mal, t: setTimeout(() => { pendientes.delete(r); mal(new Error("sin confirmación")); }, 8000) });
    });
  }

  conectar();
  window.addEventListener("online", () => setTimeout(conectar, 1000));
  return { enviar, reconectar: conectar, conectado: () => unido };
};
