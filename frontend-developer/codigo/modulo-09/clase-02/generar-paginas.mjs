// Escribe las páginas de prueba del LCP: una base y cinco variantes que la estropean de una en una.
import { writeFileSync } from 'node:fs';

const cabecera = (extra = '') => `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Sala Brote</title>
  <link rel="stylesheet" href="estilos.css">${extra}
</head>`;

const tarjetas = `
    <section class="programa">
      <h2>Programa</h2>
      <ol><li>Cuarteto n.º 14, Schubert</li><li>Quinteto con piano, Dvořák</li><li>Octeto, Mendelssohn</li></ol>
    </section>
    <section class="tarjetas">
      <article class="tarjeta"><img src="img/butacas-1.jpg" width="480" height="320" loading="lazy" decoding="async" alt="Fila de butacas, vista 1"></article>
      <article class="tarjeta"><img src="img/butacas-2.jpg" width="480" height="320" loading="lazy" decoding="async" alt="Fila de butacas, vista 2"></article>
      <article class="tarjeta"><img src="img/butacas-3.jpg" width="480" height="320" loading="lazy" decoding="async" alt="Fila de butacas, vista 3"></article>
    </section>`;

const cuerpo = (hero, extra = '') => `
<body>
  <header><strong>Sala Brote</strong><nav>Cartelera</nav></header>
  <main>
    <h1>Esta noche en la Sala Brote</h1>
    <p>Concierto de cámara a las 20:30. Entradas en taquilla.</p>
    ${hero}${tarjetas}
  </main>${extra}
</body>
</html>
`;

const heroBase = `<img src="img/sala-1280.jpg" width="1280" height="720" fetchpriority="high"
         alt="Sala de conciertos vacía antes de la función">`;

const paginas = {
  'base.html': cabecera() + cuerpo(heroBase),
  'sin-prioridad.html': cabecera() + cuerpo(heroBase.replace(' fetchpriority="high"', '')),
  'lazy.html': cabecera() + cuerpo(heroBase.replace('fetchpriority="high"', 'loading="lazy"')),
  'fundido.html': cabecera('\n  <style>@keyframes entra { from { opacity: 0; } to { opacity: 1; } } .entra { animation: entra 1s ease-out; }</style>') +
    cuerpo(heroBase.replace('<img ', '<img class="entra" ')),
  'js.html': cabecera() + cuerpo('<div id="hero"></div>', `
  <script type="module">
    const hero = document.querySelector('#hero');
    const img = new Image();
    img.src = 'img/sala-1280.jpg';
    img.width = 1280; img.height = 720;
    img.alt = 'Sala de conciertos vacía antes de la función';
    hero.append(img);
  </script>`),
  'fondo.html': cabecera('\n  <style>.hero { aspect-ratio: 16 / 9; background: url(img/sala-1280.jpg) center / cover; }</style>') +
    cuerpo('<div class="hero" role="img" aria-label="Sala de conciertos vacía antes de la función"></div>'),
  'banner.html': cabecera('\n  <style>.aviso { padding: 2rem 1rem; background: #1c2b22; color: #fff; font-size: 1.5rem; }</style>') +
    cuerpo(heroBase, `
  <script type="module">
    setTimeout(() => {
      const aviso = document.createElement('div');
      aviso.className = 'aviso';
      aviso.textContent = 'Usamos cookies para mejorar tu experiencia en la Sala Brote. Puedes aceptarlas todas, rechazarlas todas o elegir cuáles quieres, y cambiar tu decisión cuando quieras desde el pie de la página.';
      document.body.prepend(aviso);
    }, 1500);
  </script>`),
  'preload-js.html': cabecera('\n  <link rel="preload" as="image" href="img/sala-1280.jpg" fetchpriority="high">') + cuerpo('<div id="hero"></div>', `
  <script type="module">
    const hero = document.querySelector('#hero');
    const img = new Image();
    img.src = 'img/sala-1280.jpg';
    img.width = 1280; img.height = 720;
    img.alt = 'Sala de conciertos vacía antes de la función';
    hero.append(img);
  </script>`),
  'srcset.html': cabecera() + cuerpo(`<picture>
      <source type="image/avif"
              srcset="img/sala-640.avif 640w, img/sala-1280.avif 1280w, img/sala-1920.avif 1920w"
              sizes="(min-width: 48rem) 46rem, 100vw">
      <img src="img/sala-1280.jpg"
           srcset="img/sala-640.jpg 640w, img/sala-1280.jpg 1280w, img/sala-1920.jpg 1920w"
           sizes="(min-width: 48rem) 46rem, 100vw"
           width="1920" height="1080" fetchpriority="high"
           alt="Sala de conciertos vacía antes de la función">
    </picture>`),
  'una-sola.html': cabecera() + cuerpo(`<img src="img/sala-1920.jpg" width="1920" height="1080" fetchpriority="high"
         alt="Sala de conciertos vacía antes de la función">`),
};

const titulo = 'Esta noche en la Sala Brote, concierto de cámara';
const fuenteBase = `
  <style>
    @font-face {
      font-family: "Satoshi";
      src: url(Satoshi-lento.woff2) format("woff2");
      font-weight: 100 900;
      font-display: swap;
    }
    h1 { font-family: "Satoshi", Arial, sans-serif; font-weight: 700; }
  </style>`;
const fuenteAjustada = `
  <style>
    @font-face {
      font-family: "Satoshi";
      src: url(Satoshi-lento.woff2) format("woff2");
      font-weight: 100 900;
      font-display: swap;
    }
    @font-face {
      font-family: "Satoshi ajustada";
      src: local("Arial");
      size-adjust: 96.9%;
    }
    h1 { font-family: "Satoshi", "Satoshi ajustada", Arial, sans-serif; font-weight: 700; }
  </style>`;
const conTitulo = (html) => html.replace('Esta noche en la Sala Brote</h1>', titulo + '</h1>');
paginas['fuente-swap.html'] = conTitulo(cabecera(fuenteBase) + cuerpo(heroBase));
paginas['fuente-ajustada.html'] = conTitulo(cabecera(fuenteAjustada) + cuerpo(heroBase));


const preloadFuente = (atributos) => `\n  <link rel="preload" href="Satoshi-lento.woff2" as="font" type="font/woff2"${atributos}>`;
paginas['preload-fuente-mal.html'] = conTitulo(cabecera(preloadFuente('') + fuenteBase) + cuerpo(heroBase));
paginas['preload-fuente-bien.html'] = conTitulo(cabecera(preloadFuente(' crossorigin') + fuenteBase) + cuerpo(heroBase));

paginas['cerca.html'] = cabecera('\n  <style>.programa { min-height: 100vh; }</style>') + cuerpo(heroBase);

const pagina = (cabecera_) => cabecera(cabecera_) + cuerpo(heroBase);
paginas['script-bloquea.html'] = pagina('\n  <script src="app-lento.js"></script>');
paginas['script-defer.html'] = pagina('\n  <script src="app-lento.js" defer></script>');
paginas['script-modulo.html'] = pagina('\n  <script type="module" src="app-lento.js"></script>');
for (const [nombre, html] of Object.entries(paginas)) writeFileSync(`sitio/${nombre}`, html);
console.log(Object.keys(paginas).join(' '));
