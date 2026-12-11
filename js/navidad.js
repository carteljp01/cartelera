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

  /* ---------- Dibujos de 8 bits ----------
     Cada dibujo es una lista de filas; cada letra es un color ("." = vacío). */
  function pixeles(filas, colores) {
    const alto = filas.length;
    const ancho = Math.max(...filas.map((f) => f.length));
    let r = "";
    filas.forEach((f, y) => {
      for (let x = 0; x < f.length; x++) {
        const c = colores[f[x]];
        if (c) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>`;
      }
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" shape-rendering="crispEdges">${r}</svg>`;
  }
  const comoFondo = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

  /* Guirnalda de pino con "panza" (como las de las casas): cada tramo es una
     curva que baja y sube entre dos ganchos.
     Entran 10 tramos a lo ancho de la pantalla. Se dibuja en una grilla de
     48 x 16 píxeles; las lucecitas van en dos capas que titilan alternadas. */
  const ANCHO_T = 48, ALTO_T = 16, PANZA = 9, GROSOR = 4;
  function dibujarTramo() {
    const g = Array.from({ length: ALTO_T }, () => Array(ANCHO_T).fill("."));
    const luzA = Array.from({ length: ALTO_T }, () => Array(ANCHO_T).fill("."));
    const luzB = Array.from({ length: ALTO_T }, () => Array(ANCHO_T).fill("."));
    let semilla = 7;
    const azar = () => ((semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648);
    const centro = (x) => 3 + PANZA * Math.sin((Math.PI * Math.abs(x + 0.5 - ANCHO_T / 2)) / ANCHO_T);
    for (let x = 0; x < ANCHO_T; x++) {
      const yc = centro(x);
      const y0 = Math.round(yc - GROSOR / 2);
      for (let y = y0 - 1; y <= y0 + GROSOR; y++) {
        if (y < 0 || y >= ALTO_T) continue;
        const borde = y === y0 - 1 || y === y0 + GROSOR;
        if (borde) { if (azar() < 0.45) g[y][x] = "c"; continue; } // flecos sueltos
        const r = azar();
        g[y][x] = r < 0.35 ? "a" : r < 0.75 ? "b" : r < 0.92 ? "c" : "d";
      }
    }
    // lucecitas sobre el pino (alternan entre las dos capas)
    [5, 12, 19, 29, 36, 43].forEach((x, i) => {
      const y = Math.round(centro(x) + 1);
      const capa = i % 2 ? luzB : luzA;
      const col = "rgyzm"[i % 5];
      capa[y][x] = col; capa[y][x + 1] = col; capa[y + 1][x] = col; capa[y + 1][x + 1] = col;
      capa[y][x] = "w";
    });
    const txt = (m) => m.map((f) => f.join(""));
    return { pino: txt(g), luzA: txt(luzA), luzB: txt(luzB) };
  }
  const TRAMO = dibujarTramo();
  // Estilo de la guirnalda de arriba de los horarios: "recta", "trenzada" o "panza"
  const ESTILO_ARRIBA = "recta";
  const COLORES_TRAMO = { a: "#0b4d1f", b: "#17702f", c: "#3fae45", d: "#b8f07a" };
  const COLORES_LUCES = { r: "#ff2a2a", g: "#22e05a", y: "#ffd400", z: "#3a9bff", m: "#ff4fd8", w: "#ffffff" };
  const FONDO_TRAMO = comoFondo(pixeles(TRAMO.pino, COLORES_TRAMO));
  const FONDO_LUZ_A = comoFondo(pixeles(TRAMO.luzA, COLORES_LUCES));
  const FONDO_LUZ_B = comoFondo(pixeles(TRAMO.luzB, COLORES_LUCES));

  /* Guirnalda RECTA: una tira de pino derecha (24 x 8 píxeles por tramo) */
  function dibujarRecta() {
    const g = Array.from({ length: 8 }, () => Array(24).fill("."));
    const luzA = Array.from({ length: 8 }, () => Array(24).fill("."));
    const luzB = Array.from({ length: 8 }, () => Array(24).fill("."));
    let semilla = 11;
    const azar = () => ((semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let x = 0; x < 24; x++) {
      for (let y = 1; y <= 6; y++) {
        const borde = y === 1 || y === 6;
        if (borde) { if (azar() < 0.5) g[y][x] = "c"; continue; }
        const r = azar();
        g[y][x] = r < 0.35 ? "a" : r < 0.75 ? "b" : r < 0.92 ? "c" : "d";
      }
    }
    [[3, "r"], [9, "y"], [15, "z"], [21, "g"]].forEach(([x, c], i) => {
      const capa = i % 2 ? luzB : luzA;
      capa[3][x] = "w"; capa[3][x + 1] = c; capa[4][x] = c; capa[4][x + 1] = c;
    });
    const txt = (m) => m.map((f) => f.join(""));
    return { pino: txt(g), luzA: txt(luzA), luzB: txt(luzB) };
  }

  /* Guirnalda TRENZADA: pino verde y una tira dorada que se enroscan (24 x 8) */
  function dibujarTrenzada() {
    const g = Array.from({ length: 8 }, () => Array(24).fill("."));
    const luzA = Array.from({ length: 8 }, () => Array(24).fill("."));
    const luzB = Array.from({ length: 8 }, () => Array(24).fill("."));
    let semilla = 5;
    const azar = () => ((semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let x = 0; x < 24; x++) {
      const f = (2 * Math.PI * x) / 12;
      const y1 = 3.5 + 2 * Math.sin(f);        // hebra de pino
      const y2 = 3.5 - 2 * Math.sin(f);        // hebra dorada
      const pinoAdelante = Math.cos(f) > 0;    // se van cruzando por delante y por detrás
      const pintarPino = () => {
        for (let y = Math.round(y1 - 1.5); y <= Math.round(y1 + 1.5); y++) {
          if (y < 0 || y > 7) continue;
          const r = azar();
          g[y][x] = r < 0.4 ? "a" : r < 0.8 ? "b" : "c";
        }
      };
      const pintarOro = () => {
        for (let y = Math.round(y2 - 0.5); y <= Math.round(y2 + 0.5); y++) {
          if (y < 0 || y > 7) continue;
          g[y][x] = azar() < 0.3 ? "O" : "o";
        }
      };
      if (pinoAdelante) { pintarOro(); pintarPino(); } else { pintarPino(); pintarOro(); }
    }
    [[2, "r"], [8, "z"], [14, "m"], [20, "g"]].forEach(([x, c], i) => {
      const capa = i % 2 ? luzB : luzA;
      const y = Math.round(3.5 + 2 * Math.sin((2 * Math.PI * x) / 12));
      capa[y][x] = "w"; capa[y][x + 1] = c;
    });
    const txt = (m) => m.map((f) => f.join(""));
    return { pino: txt(g), luzA: txt(luzA), luzB: txt(luzB) };
  }

  const COLORES_TIRA = Object.assign({}, COLORES_TRAMO, { o: "#e8b10e", O: "#fff0a0" });
  const ESTILOS = {
    panza: { pino: FONDO_TRAMO, a: FONDO_LUZ_A, b: FONDO_LUZ_B },
  };
  [["recta", dibujarRecta()], ["trenzada", dibujarTrenzada()]].forEach(([nombre, t]) => {
    ESTILOS[nombre] = {
      pino: comoFondo(pixeles(t.pino, COLORES_TIRA)),
      a: comoFondo(pixeles(t.luzA, COLORES_LUCES)),
      b: comoFondo(pixeles(t.luzB, COLORES_LUCES)),
    };
  });

  function guirnalda(estilo) {
    estilo = ESTILOS[estilo] ? estilo : "panza";
    const e = ESTILOS[estilo];
    const g = document.createElement("div");
    g.className = "guirnalda " + estilo;
    g.style.setProperty("--tramo", e.pino);
    g.style.setProperty("--luz-a", e.a);
    g.style.setProperty("--luz-b", e.b);
    g.innerHTML = '<div class="pino"></div><div class="luces a"></div><div class="luces b"></div>';
    return g;
  }

  /* Tira de luces clásica: un cable finito con lamparitas de colores colgando */
  function tiraDeLuces(cantidad) {
    const luces = Array.from({ length: cantidad }, (_, i) => {
      const c = COLORES_LUZ[i % COLORES_LUZ.length];
      const d = i % 2 ? "-0.9s" : "0s"; // titilan en dos grupos, como las de verdad
      return `<span class="lampara" style="--c:${c};--d:${d}"></span>`;
    }).join("");
    const t = document.createElement("div");
    t.className = "tira-luces";
    t.innerHTML = `<div class="cable"></div><div class="lamparas">${luces}</div>`;
    return t;
  }

  /* ---------- Chirimbolos colgando a la derecha de los horarios ----------
     Van en el espacio libre que queda después del último horario de las dos
     pantallas. Si no hay lugar (horarios muy largos), no se muestran. */
  const C8 = { k: "#2b2b2b", y: "#ffd23a", Y: "#b8860b", w: "#ffffff" };
  const BOLA8 = (c, o) => pixeles([
    "...yy...",
    "..yYYy..",
    "..cccc..",
    ".cwccco.",
    "cwccccoo",
    "cccccooo",
    "cccccooo",
    ".cccooo.",
    "..cooo..",
  ], Object.assign({}, C8, { c, o }));
  const ESTRELLA8 = pixeles([
    "....y....",
    "...yyy...",
    "...yOy...",
    "yyyyOyyyy",
    ".yyOOOyy.",
    "..yyOyy..",
    "..yy.yy..",
    ".yy...yy.",
    ".y.....y.",
  ], { y: "#ffd400", O: "#fff3a0" });
  const BASTON8 = pixeles([
    "..wrrw..",
    ".rw..rw.",
    ".w....r.",
    "......w.",
    ".....rr.",
    ".....ww.",
    ".....rr.",
    ".....ww.",
    ".....rr.",
    ".....ww.",
  ], { w: "#ffffff", r: "#e0102a" });
  const CHIRIMBOLOS = [
    // dibujo, largo del hilo (vh), posición dentro del espacio libre (0 a 1)
    [BOLA8("#e0102a", "#9c0012"), 2, 0.12],
    [ESTRELLA8, 8, 0.32],
    [BOLA8("#1fae4b", "#0c6b2a"), 4.5, 0.52],
    [BASTON8, 11, 0.72],
    [BOLA8("#2b8bff", "#1452a8"), 6, 0.9],
  ];

  function armarChirimbolos() {
    const caja = document.createElement("div");
    caja.id = "chirimbolos";
    caja.innerHTML = CHIRIMBOLOS.map(([svg, h, x], i) =>
      `<div class="chirimbolo" style="--x:${x * 100}%;--h:${h}vh;--d:-${(i * 0.7).toFixed(1)}s;--t:${(2.4 + (i % 3) * 0.5).toFixed(1)}s">${svg}</div>`
    ).join("");
    document.body.appendChild(caja);
    ubicarChirimbolos();
  }

  function espacioLibreDerecha() {
    let derecha = 0;
    document.querySelectorAll(".panel .hora").forEach((h) => {
      derecha = Math.max(derecha, h.getBoundingClientRect().right);
    });
    return { desde: derecha + innerHeight * 0.03, hasta: innerWidth - innerHeight * 0.02 };
  }

  function ubicarChirimbolos() {
    const caja = document.getElementById("chirimbolos");
    const pantallas = document.getElementById("pantallas");
    if (!caja || !pantallas) return;
    const libre = espacioLibreDerecha();
    const p = pantallas.getBoundingClientRect();
    const ancho = libre.hasta - libre.desde;
    caja.hidden = ancho < innerHeight * 0.22; // no hay lugar: mejor no poner nada
    caja.style.left = libre.desde + "px";
    caja.style.width = Math.max(ancho, 0) + "px";
    caja.style.top = p.top + innerHeight * 0.01 + "px"; // justo debajo de la franja amarilla
  }
  window.addEventListener("resize", () => setTimeout(ubicarChirimbolos, 60));

  /* ---------- Brillos: destellos de 8 bits que aparecen y se apagan ----------
     Solo en lugares vacíos: a los costados del logo, a la derecha de los
     horarios y en la franja de TARIFAS. Nunca encima de un dato. */
  const DESTELLO = pixeles([
    "...w...",
    "...w...",
    "..wYw..",
    "wwYOYww",
    "..wYw..",
    "...w...",
    "...w...",
  ], { w: "#ffffff", Y: "#ffe066", O: "#fff8d0" });
  const DESTELLO_OSCURO = pixeles([ // para fondo blanco: dorado con borde
    "...o...",
    "..oyo..",
    "..oYo..",
    "ooyYyoo",
    "..oYo..",
    "..oyo..",
    "...o...",
  ], { o: "#e09a00", y: "#ffd23a", Y: "#fff3b0" });

  function zonasLibres() {
    const z = [];
    const r = (sel) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect() : null; };
    const cab = r("#cabezal"), logo = r(".logo"), reloj = r("#reloj"), adorno = r("#navidadAdorno");
    const vh = innerHeight / 100;
    if (cab && logo) {
      const izq = adorno ? adorno.right + 2 * vh : 2 * vh;
      z.push({ x1: izq, x2: logo.left - 2 * vh, y1: cab.top + 1.5 * vh, y2: cab.bottom - 4 * vh, claro: true });
      z.push({ x1: logo.right + 2 * vh, x2: (reloj ? reloj.left : cab.right) - 2 * vh, y1: cab.top + 1.5 * vh, y2: cab.bottom - 4 * vh, claro: true });
    }
    const pant = r("#pantallas");
    if (pant) {
      const libre = espacioLibreDerecha();
      z.push({ x1: libre.desde, x2: libre.hasta, y1: pant.top + 30 * vh, y2: pant.bottom - 16 * vh, claro: true });
    }
    const tit = r(".tarifa-palabra");
    const fila = r(".tarifa-titulo");
    if (tit && fila) {
      z.push({ x1: 3 * vh, x2: tit.left - 3 * vh, y1: fila.top, y2: fila.bottom, claro: false });
      z.push({ x1: tit.right + 32 * vh, x2: innerWidth - 3 * vh, y1: fila.top, y2: fila.bottom, claro: false });
    }
    return z.filter((a) => a.x2 - a.x1 > 3 * vh && a.y2 - a.y1 > 0);
  }

  let capaBrillos = null;
  function brillar() {
    if (!document.body.classList.contains("navidad") || document.hidden) return;
    const zonas = zonasLibres();
    if (!zonas.length) return;
    const z = zonas[Math.floor(Math.random() * zonas.length)];
    const b = document.createElement("div");
    b.className = "brillo";
    b.innerHTML = z.claro ? DESTELLO_OSCURO : DESTELLO;
    b.style.left = z.x1 + Math.random() * (z.x2 - z.x1) + "px";
    b.style.top = z.y1 + Math.random() * (z.y2 - z.y1) + "px";
    b.style.setProperty("--tam", (1.6 + Math.random() * 1.6).toFixed(1) + "vh");
    capaBrillos.appendChild(b);
    setTimeout(() => b.remove(), 1500);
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
      cabezal.appendChild(guirnalda(ESTILO_ARRIBA));
    }
    if (pie) pie.appendChild(tiraDeLuces(34)); // en las tarifas: la tira de luces clásica
    armarChirimbolos();
    capaBrillos = document.createElement("div");
    capaBrillos.id = "brillos";
    document.body.appendChild(capaBrillos);
    setInterval(brillar, 650);

    // adornos colgando en el aviso grande
    const titulo = document.querySelector("#alerta .alerta-titulo");
    if (titulo) {
      const franja = document.createElement("div");
      franja.className = "alerta-adornos";
      const oro = BOLA8("#ffc400", "#b07a00");
      const verde = BOLA8("#1fae4b", "#0c6b2a");
      const roja = BOLA8("#e0102a", "#9c0012");
      const azul = BOLA8("#2b8bff", "#1452a8");
      const plata = BOLA8("#d4dbe2", "#8a96a3");
      const COLGANTES = [
        // posición (%), largo del hilo (vh), dibujo
        [6, 2, oro], [15, 4.5, ESTRELLA8], [24, 2.5, verde], [33, 5, roja], [42, 2, azul],
        [50, 3.5, BASTON8], [58, 2, plata], [67, 5, oro], [76, 2.5, verde], [85, 4.5, ESTRELLA8], [94, 2, roja],
      ];
      franja.innerHTML = COLGANTES.map(([x, h, svg], i) =>
        `<div class="chirimbolo" style="--x:${x}%;--h:${h}vh;--d:-${(i * 0.53).toFixed(2)}s;--t:${(2.2 + (i % 3) * 0.4).toFixed(1)}s">${svg}</div>`
      ).join("");
      franja.prepend(guirnalda());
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
    if (si) { alinearFranjasAviso(); ubicarChirimbolos(); }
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
