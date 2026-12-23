# Cartel de horarios — COT Chuy

## Cambiar horarios o precios
1. En GitHub abrí `datos.js` → lápiz (Edit).
2. Cambiá lo que necesites (respetá comillas y comas).
3. **Commit changes**.
4. En unos 5–10 minutos todas las pantallas con internet se actualizan solas.

## En la pantalla
- **P**: pausar la rotación / modo edición (muestra si hay internet y el último chequeo).
- **A**: buscar actualización ahora.
- Clic en un dato (con P): cambio rápido solo en esa pantalla. Se descarta cuando se publica un `datos.js` nuevo.

## Radio COT (música)
- Con internet suena la radio en vivo (Océano FM 93.9, 80s y 90s; **R** pasa a Atlántica FM 89.3, FM Coronilla 102.3 y "mis canciones").
  Las radios se cambian en `datos.js` → `musica.radios` (el enlace tiene que empezar con https).
- **YouTube (solo audio)**: en `datos.js` agregá `{ nombre: "...", youtube: "link del video o de la lista" }`,
  o pegá el link en el control (+ AGREGAR RADIO → pegar el enlace). No se ve el video, solo suena.
  Mientras pasa un anuncio se silencia sola y vuelve al terminar. También arranca en silencio
  hasta que empieza el video de verdad, para no pasar el anuncio del principio.
  Algunos videos no dejan reproducirse fuera de YouTube: en ese caso avisa y pasa a "mis canciones".
- Sin internet, o si la radio se cae, pasa sola a los MP3 de la carpeta `musica` y reintenta la radio cada 2 minutos.
- Subí los MP3 a la carpeta `musica` del repo (Add file → Upload files). No hace falta anotar nada más.
- Pasan en aleatorio con fundido entre canciones. Se guardan en la PC: suenan aunque no haya internet.
- Canciones nuevas aparecen solas en hasta 30 minutos (o recargando la página).
- **M** silencia / activa · **+ / -** volumen. Apagarla del todo: en `datos.js`, `musica: { activa: false }`.
- Si al encender aparece "Tocá cualquier tecla para activar la música", es el navegador pidiendo permiso:
  tocá una tecla, o en Brave: candado de la barra → Configuración del sitio → Reproducción automática → Permitir.
- Usar solo música con licencia que permita pasarla en un local (por ejemplo Creative Commons CC BY o CC0)
  y anotar autor y título en `musica/creditos.txt`.

## Modo Navidad
- Arbolito LED y "FELICES FIESTAS" a la izquierda del logo, guirnaldas de luces arriba de los horarios y de las tarifas, y nieve suave detrás de los datos (no tapa nada).
- En `datos.js` → `navidad: "auto"` (se prende solo del 1 de diciembre al 6 de enero), `"si"` (siempre) o `"no"` (nunca).
- Cada 4 minutos cruza el trineo de Papá Noel por el medio del cartel, una vez para cada lado (**T** o el botón del control lo hace pasar ya).
- Cada tanto, cuando está la pantalla de SALIDAS, Santa entra caminando por la derecha sobre las tarifas, se frena antes de tapar un horario, los mira y se vuelve (**S** o el botón del control lo hace salir ya). Nunca aparece junto con el trineo.
- **N** en la tele lo prende o apaga (queda guardado en esa tele). Desde el control: botón **🎄 MODO XMAS** en la sección CARTEL (prende y apaga; queda así en esa tele hasta que lo vuelvas a tocar).
- Con el modo apagado el cartel se ve exactamente igual que siempre.

## Control remoto (desde el celular)
- Página: `control.html` → elegir radio o lista de YouTube en el menú desplegable, volumen, silenciar, pausar, cambiar pantalla, buscar cambios y recargar.
- **Agregar radios desde el control**: "+ AGREGAR RADIO" → buscar por nombre o pegar el enlace (https). Quedan guardadas en esa tele; la ✕ las quita. Las fijas están en `datos.js`.
- **Tarifas desde el control**: cambiar precios o nombres al instante (queda guardado en esa tele). "Volver a las de GitHub" deshace. Para dejarlo fijo, cargarlo en `datos.js`.
- **Aviso en la tele**: tapa todo el recuadro de horarios (rojo = alerta, naranja = aviso). Duración: 1, 5, 15, 30 min, 1 hora o hasta quitarlo.
  Si la tele se recarga, el aviso sigue hasta que vence. Se quita con QUITAR AVISO.
- **Avisos programados**: se cargan en `datos.js` (lista `avisos`). Aparecen unos segundos cada tantos minutos y se apagan solos en la fecha `hasta`. En el control, **DEJAR FIJO** deja uno puesto (los demás siguen apareciendo en su turno) y **SACAR FIJO** lo devuelve a la rotación.
- Usa Supabase Realtime (proyecto conectatumundo, ver `js/canal.js`) con un código secreto. **El código no está en GitHub**:
  - En la tele se abre una sola vez: `carteljp01.github.io/cartelera/?control=CÓDIGO`
  - En el celular: `carteljp01.github.io/cartelera/control.html?c=CÓDIGO`
  - Cada uno lo guarda para siempre. Para desactivar el control en la tele: `?control=no`.
- Si la tele no tiene internet, las órdenes no llegan (el cartel sigue funcionando igual).

## Sin internet
La primera vez que se abre con internet, el cartel queda guardado en la PC.
Después funciona aunque no haya conexión, y se pone al día solo cuando vuelve.
Abrirlo siempre desde la dirección de GitHub Pages (no desde el archivo), en Chrome o Edge.

## Archivos
- `datos.js` — horarios y tarifas (lo único que se edita normalmente)
- `index.html`, `css/cartel.css`, `js/cartel.js` — el cartel
- `sw.js` — modo sin internet
- `fonts/` — fuentes LED (bigdots y triad)
