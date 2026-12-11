/* =========================================================
   MODO NAVIDAD
   - En datos.js:  navidad: "auto"  (prende solo del 1/12 al 6/1)
                   navidad: "si"    (siempre)    ·   "no" (nunca)
   - Tecla N: prende / apaga en esta tele (queda guardado).
   - Cada 4 minutos cruza el trineo de Papá Noel (T = que pase ya).
   - Cada tanto, en SALIDAS, Santa camina sobre las tarifas y mira los horarios (S = ya).
   - Nunca aparecen el trineo y Santa a la vez.
   - Desde el control: botón NAVIDAD (SÍ / NO / AUTO).
   - Con el modo apagado no se dibuja nada: el cartel queda igual.
   ========================================================= */
(function () {
  "use strict";

  const CLAVE = "cartelNavidad"; // "si" | "no" | (vacío = lo que diga datos.js)

  function preferencia() {
    let local = null;
    try { local = localStorage.getItem(CLAVE); } catch (e) {}
    if (local === "si" || local === "no") return local;
    const d = window.CARTEL && window.CARTEL.navidad;
    if (d === true || d === "si") return "si";
    if (d === false || d === "no") return "no";
    return "auto";
  }

  function esTemporada(f) {
    f = f || new Date();
    const mes = f.getMonth() + 1;
    const dia = f.getDate();
    return mes === 12 || (mes === 1 && dia <= 6);
  }

  function debeEstar() {
    const p = preferencia();
    return p === "si" || (p === "auto" && esTemporada());
  }

  /* ---------- Armado (una sola vez, la primera vez que se prende) ---------- */

  let armado = false;

  // Arbolito de 9 x 11 LEDs:  . apagado · h hoja · b bolita · e estrella · t tronco
  const ARBOL = [
    "....e....",
    "...eee...",
    "....h....",
    "...hbh...",
    "..hhhbh..",
    "..bhhhh..",
    ".hhhbhhb.",
    ".hbhhhhh.",
    "hhhhbhhbh",
    "....t....",
    "...ttt...",
  ];
  const COLORES_BOLITA = ["r", "a", "z", "m"];
  const COLORES_LUZ = ["#ff2020", "#00d636", "#ffc400", "#2b8bff", "#ff40d0"];

  function arbolHTML() {
    let n = 0;
    return ARBOL.join("")
      .split("")
      .map((c) => {
        if (c === ".") return "<span></span>";
        if (c === "b") {
          const col = COLORES_BOLITA[n % COLORES_BOLITA.length];
          const d = ((n++ * 0.37) % 2.4).toFixed(2);
          return `<span class="b ${col}" style="--d:-${d}s"></span>`;
        }
        return `<span class="${c}"></span>`;
      })
      .join("");
  }

  function guirnalda(cantidad) {
    const luces = Array.from({ length: cantidad }, (_, i) => {
      const c = COLORES_LUZ[i % COLORES_LUZ.length];
      const d = i % 2 ? "-0.9s" : "0s"; // titilan en dos grupos, como las de verdad
      return `<span class="luz" style="--c:${c};--d:${d}"></span>`;
    }).join("");
    const g = document.createElement("div");
    g.className = "guirnalda";
    g.innerHTML = `<div class="cable"></div><div class="luces">${luces}</div>`;
    return g;
  }

  function armar() {
    if (armado) return;
    armado = true;

    const cabezal = document.getElementById("cabezal");
    const pie = document.getElementById("pie");

    const adorno = document.createElement("div");
    adorno.id = "navidadAdorno";
    adorno.innerHTML = `<div class="arbol-led">${arbolHTML()}</div>
      <div class="felices"><span>FELICES</span><span>FIESTAS</span></div>`;
    if (cabezal) {
      cabezal.appendChild(adorno);
      cabezal.appendChild(guirnalda(34));
    }
    if (pie) pie.appendChild(guirnalda(34));

    // adornos colgando en el aviso grande
    const titulo = document.querySelector("#alerta .alerta-titulo");
    if (titulo) {
      const franja = document.createElement("div");
      franja.className = "alerta-adornos";
      const COLGANTES = [
        // posición, largo del hilo, tipo, color
        [6, 1.5, "bola", "#ffd400"], [15, 4.5, "estrella"], [24, 2.5, "bola", "#1fae4b"],
        [33, 5, "bola", "#e0102a"], [42, 1.5, "bola", "#2b8bff"], [50, 3.5, "estrella"],
        [58, 1.5, "bola", "#c0c8d0"], [67, 5, "bola", "#ffd400"], [76, 2.5, "bola", "#1fae4b"],
        [85, 4.5, "estrella"], [94, 1.5, "bola", "#e0102a"],
      ];
      franja.innerHTML = COLGANTES.map(([x, h, tipo, c], i) =>
        `<div class="colgante" style="--x:${x}%;--h:${h}vh;--d:-${(i * 0.53).toFixed(2)}s;--t:${(2.2 + (i % 3) * 0.4).toFixed(1)}s">` +
        (tipo === "estrella" ? '<div class="estrella"></div>' : `<div class="bola" style="--c:${c}"></div>`) +
        "</div>").join("");
      franja.prepend(guirnalda(24));
      titulo.after(franja);
    }

    const lienzo = document.createElement("canvas");
    lienzo.id = "nieve";
    document.body.appendChild(lienzo);
    nieve.lienzo = lienzo;
  }

  /* ---------- Nieve (suave, detrás de los datos) ---------- */

  const nieve = { lienzo: null, copos: [], andando: false, ultimo: 0 };

  function medir() {
    const c = nieve.lienzo;
    if (!c) return;
    const r = Math.min(window.devicePixelRatio || 1, 1.5);
    c.width = Math.round(innerWidth * r);
    c.height = Math.round(innerHeight * r);
    const cantidad = Math.round(Math.min(70, (innerWidth * innerHeight) / 26000));
    nieve.copos = Array.from({ length: cantidad }, () => nuevoCopo(true));
  }

  function nuevoCopo(cualquierAltura) {
    const c = nieve.lienzo;
    return {
      x: Math.random() * c.width,
      y: cualquierAltura ? Math.random() * c.height : -10,
      r: (1.2 + Math.random() * 2.6) * (c.width / innerWidth),
      v: 0.25 + Math.random() * 0.55,
      fase: Math.random() * Math.PI * 2,
      a: 0.45 + Math.random() * 0.45,
    };
  }

  function cuadro(t) {
    if (!nieve.andando) return;
    requestAnimationFrame(cuadro);
    if (t - nieve.ultimo < 33) return; // ~30 cuadros por segundo alcanza
    const dt = Math.min((t - nieve.ultimo) / 16.7, 4);
    nieve.ultimo = t;

    const c = nieve.lienzo;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    const escala = c.width / innerWidth;
    for (const k of nieve.copos) {
      k.fase += 0.012 * dt;
      k.y += k.v * dt * escala;
      k.x += Math.sin(k.fase) * 0.35 * dt * escala;
      if (k.y > c.height + 10) Object.assign(k, nuevoCopo(false));
      ctx.beginPath();
      ctx.fillStyle = `rgba(170, 190, 212, ${k.a})`;
      ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function arrancarNieve() {
    if (nieve.andando || !nieve.lienzo) return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    medir();
    nieve.andando = true;
    requestAnimationFrame(cuadro);
  }
  function pararNieve() {
    nieve.andando = false;
    if (nieve.lienzo) nieve.lienzo.getContext("2d").clearRect(0, 0, nieve.lienzo.width, nieve.lienzo.height);
  }
  window.addEventListener("resize", () => nieve.andando && medir());

  /* ---------- Trineo: cada tanto cruza por el medio del cartel ----------
     Una vez de izquierda a derecha, la siguiente de derecha a izquierda. */

  const MINUTOS_ENTRE_VUELOS = 4;
  const SEGUNDOS_DE_CRUCE = 14;
  let haciaDerecha = true;
  let trineo = null;
  let volando = false;

  function armarTrineo() {
    if (trineo) return;
    trineo = document.createElement("div");
    trineo.id = "trineo";
    trineo.innerHTML = '<div class="sprite"></div>';
    document.body.appendChild(trineo);
  }

  function volar() {
    if (santa.andando) { setTimeout(volar, 20 * 1000); return; } // nunca los dos a la vez
    if (volando || !debeEstar() || !trineo || !trineo.animate) return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    volando = true;

    const ancho = trineo.offsetWidth || innerHeight * 0.44; // antes de mostrarse mide 0
    const fuera = Math.max(ancho, innerHeight * 0.5) + 20;
    const desde = haciaDerecha ? -fuera : innerWidth + 20;
    const hasta = haciaDerecha ? innerWidth + 20 : -fuera;
    // altura: por el medio de los horarios, un poco distinta cada vez
    const y0 = innerHeight * (0.3 + Math.random() * 0.25);
    const y1 = y0 - innerHeight * (0.05 + Math.random() * 0.08); // va subiendo de a poco

    trineo.classList.toggle("derecha", haciaDerecha);
    trineo.classList.add("volando");
    const anim = trineo.animate(
      [
        { transform: `translate(${desde}px, ${y0}px)` },
        { transform: `translate(${(desde + hasta) / 2}px, ${y0 - innerHeight * 0.04}px)` },
        { transform: `translate(${hasta}px, ${y1}px)` },
      ],
      { duration: SEGUNDOS_DE_CRUCE * 1000, easing: "linear" }
    );
    anim.onfinish = anim.oncancel = () => {
      trineo.classList.remove("volando");
      volando = false;
      haciaDerecha = !haciaDerecha;
      finTrineo = Date.now();
    };
  }
  let finTrineo = 0;

  /* ---------- Santa caminando sobre las tarifas ----------
     Solo con la pantalla de SALIDAS: entra por la derecha, se frena antes
     de tapar un horario, los mira un rato y se vuelve por donde vino. */

  const MINUTOS_ENTRE_PASEOS = 4;
  const SEGUNDOS_MIRANDO = 7;
  const santa = { el: null, andando: false, x: 0, meta: 0, estado: "", desde: 0, ultimo: Date.now() - 2.5 * 60 * 1000 };
  let salidasDesde = 0;

  function armarSanta() {
    if (santa.el) return;
    santa.el = document.createElement("div");
    santa.el.id = "santaPie";
    santa.el.innerHTML = '<div class="sprite"></div>';
    document.body.appendChild(santa.el);
  }

  function enSalidas() {
    const activo = document.querySelector(".panel.activo");
    return !!activo && activo.dataset.tipo === "salidas" && !document.querySelector(".panel.sale, .panel.entra");
  }

  function hayAlerta() {
    const a = document.getElementById("alerta");
    return a && !a.hidden;
  }

  // Hasta dónde puede llegar sin tapar ningún horario de las filas que tiene al lado
  function calcularMeta(ancho, alto) {
    const pie = document.getElementById("pie");
    const piso = pie ? pie.getBoundingClientRect().top : innerHeight * 0.77;
    const techo = piso - alto;
    let derecha = 0;
    document.querySelectorAll(".panel.activo .fila").forEach((fila) => {
      const r = fila.getBoundingClientRect();
      if (r.bottom <= techo || r.top >= piso) return; // fila que no queda a su altura
      fila.querySelectorAll(".hora, .destino").forEach((h) => {
        derecha = Math.max(derecha, h.getBoundingClientRect().right);
      });
    });
    return derecha + innerHeight * 0.025; // un pasito de distancia
  }

  function pasearSanta(forzar) {
    if (!debeEstar() || santa.andando || volando || hayAlerta()) return false;
    if (!enSalidas()) return false;
    armarSanta();
    const el = santa.el;
    el.className = "visible camina";
    const ancho = el.offsetWidth;
    const alto = el.offsetHeight;
    const meta = calcularMeta(ancho, alto);
    if (meta + ancho > innerWidth - 10) { el.className = ""; return false; } // no hay lugar
    santa.andando = true;
    santa.x = innerWidth + 10;
    santa.meta = meta;
    santa.estado = "entra";
    santa.desde = performance.now();
    santa.ultimo = Date.now();
    el.style.transform = `translateX(${santa.x}px)`;
    requestAnimationFrame(pasoSanta);
    return true;
  }

  let tAnterior = 0;
  function pasoSanta(t) {
    if (!santa.andando) return;
    const dt = Math.min(t - (tAnterior || t), 50) / 1000;
    tAnterior = t;
    const el = santa.el;
    const velocidad = innerHeight * 0.13; // px por segundo, paso tranquilo

    // si cambió la pantalla o apareció un aviso, se va enseguida
    if (santa.estado !== "sale" && (!enSalidas() || hayAlerta() || !debeEstar())) {
      santa.estado = "sale";
      el.className = "visible camina derecha";
    }

    if (santa.estado === "entra") {
      santa.x -= velocidad * dt;
      if (santa.x <= santa.meta) {
        santa.x = santa.meta;
        santa.estado = "mira";
        santa.desde = t;
        el.className = "visible mira";
      }
    } else if (santa.estado === "mira") {
      if (t - santa.desde > SEGUNDOS_MIRANDO * 1000) {
        santa.estado = "sale";
        el.className = "visible camina derecha";
      }
    } else if (santa.estado === "sale") {
      santa.x += velocidad * dt;
      if (santa.x > innerWidth + 10) {
        el.className = "";
        santa.andando = false;
        tAnterior = 0;
        return;
      }
    }
    el.style.transform = `translateX(${Math.round(santa.x)}px)`;
    requestAnimationFrame(pasoSanta);
  }

  // Revisa cada 2 segundos si es buen momento para que salga Santa
  setInterval(() => {
    if (!enSalidas()) { salidasDesde = 0; return; }
    if (!salidasDesde) salidasDesde = Date.now();
    const recienEmpezo = Date.now() - salidasDesde > 1500 && Date.now() - salidasDesde < 15000;
    const toca = Date.now() - santa.ultimo > MINUTOS_ENTRE_PASEOS * 60 * 1000;
    const trineoLejos = Date.now() - finTrineo > 30 * 1000;
    if (recienEmpezo && toca && trineoLejos) pasearSanta();
  }, 2000);

  function santaAhora() {
    if (santa.andando) return;
    if (!pasearSanta(true) && window.cartel && window.cartel.aviso) {
      window.cartel.aviso(enSalidas() ? "Santa no puede salir ahora" : "Santa sale solo en la pantalla de Salidas", "info", 3000);
    }
  }

  // Las franjas del aviso quedan alineadas con las filas de horarios que tapa
  function alinearFranjasAviso() {
    const alerta = document.getElementById("alerta");
    const fila = document.querySelector(".panel.activo .fila") || document.querySelector(".fila");
    if (!alerta || !fila) return;
    const a = alerta.getBoundingClientRect();
    const f = fila.getBoundingClientRect();
    if (!a.height && alerta.hidden) {
      // oculto: se mide igual con el mismo lugar que ocupa el recuadro de horarios
      const p = document.getElementById("pantallas").getBoundingClientRect();
      alerta.style.setProperty("--inicio-filas", f.top - p.top + "px");
    } else {
      alerta.style.setProperty("--inicio-filas", f.top - a.top + "px");
    }
    alerta.style.setProperty("--alto-fila", f.height + "px");
  }
  window.addEventListener("resize", () => setTimeout(alinearFranjasAviso, 50));

  /* ---------- Prender / apagar ---------- */

  function aplicar() {
    const si = debeEstar();
    if (si) { armar(); armarTrineo(); }
    const antes = document.body.classList.contains("navidad");
    document.body.classList.toggle("navidad", si);
    // si hay un aviso en pantalla, que el texto se vuelva a acomodar al nuevo espacio
    if (antes !== si) window.dispatchEvent(new Event("resize"));
    if (si) alinearFranjasAviso();
    if (si) arrancarNieve();
    else pararNieve();
  }

  // valor: "si" | "no" | "auto"  (sin valor = alternar)
  function poner(valor) {
    if (valor !== "si" && valor !== "no" && valor !== "auto") valor = debeEstar() ? "no" : "si";
    try {
      if (valor === "auto") localStorage.removeItem(CLAVE);
      else localStorage.setItem(CLAVE, valor);
    } catch (e) {}
    aplicar();
    if (window.cartel && window.cartel.aviso) {
      const txt = valor === "auto"
        ? `Navidad en automático ${debeEstar() ? "(prendido)" : "(apagado)"}`
        : `Modo Navidad ${valor === "si" ? "prendido 🎄" : "apagado"}`;
      window.cartel.aviso(txt, "info", 3000);
    }
    if (window.remoto && window.remoto.informar) window.remoto.informar();
  }

  document.addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest('[contenteditable="true"]')) return;
    const k = e.key.toLowerCase();
    if (k === "n") poner();
    if (k === "t") volar(); // T = que pase el trineo ahora
    if (k === "s") santaAhora(); // S = que salga Santa caminando (solo en Salidas)
  });

  aplicar();
  setTimeout(volar, 30 * 1000); // primer vuelo al rato de prender
  setInterval(volar, MINUTOS_ENTRE_VUELOS * 60 * 1000);
  setInterval(() => preferencia() === "auto" && aplicar(), 60 * 60 * 1000); // pasa sola el 1/12 y el 7/1

  window.navidad = {
    poner,
    trineo: volar,
    santa: santaAhora,
    datos: () => ({ activo: debeEstar(), modo: preferencia() }),
  };
})();
