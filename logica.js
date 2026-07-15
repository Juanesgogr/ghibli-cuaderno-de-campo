// =====================================================
// Referencias a los elementos del DOM que vamos a usar
// =====================================================
const contenedor = document.getElementById('contenedor');
const btnScan = document.getElementById('btnScan');
const pantallaListado = document.getElementById('pantallaListado');
const pantallaDetalle = document.getElementById('pantallaDetalle');
const detalleContenido = document.getElementById('detalleContenido');
const btnVolver = document.getElementById('btnVolver');

// Guardamos los personajes ya consultados para no volver
// a llamar la API cada vez que se abre una ficha
let personajesCache = [];

// Guardamos las películas ya consultadas, porque varios personajes
// comparten la misma película y así evitamos pedirla dos veces
const peliculasCache = {};

// En vez de dejar que ui-avatars invente colores al azar (quedaba
// tipo arcoíris de plantilla), usamos SIEMPRE los mismos colores
// de nuestra paleta, repartidos por turnos entre los personajes
const PALETA_AVATAR = ['47694E', '8AA37C', 'C98F3A', '5B6670'];

// =====================================================
// Evento: botón "Iniciar escaneo"
// =====================================================
btnScan.addEventListener('click', () => {
  btnScan.textContent = 'Escaneando...';
  btnScan.disabled = true; // evita que hagan doble clic mientras carga
  contenedor.innerHTML = '<p class="mensaje-estado">Consultando el archivo Ghibli...</p>';
  obtenerPersonajes();
});

// Evento: botón "Volver al cuaderno" (regresa del detalle al listado)
btnVolver.addEventListener('click', () => {
  pantallaDetalle.classList.add('oculto');
  pantallaListado.classList.remove('oculto');
});

// =====================================================
// Pide la lista de personajes a la API de Ghibli
// =====================================================
async function obtenerPersonajes() {
  try {
    const respuesta = await fetch('https://ghibliapi.vercel.app/people');
    personajesCache = await respuesta.json();

    mostrarPersonajes(personajesCache);
    btnScan.textContent = 'Escaneo completo ✔';
  } catch (error) {
    contenedor.innerHTML = '<p class="mensaje-estado">No se pudo cargar el archivo 😢. Intenta de nuevo.</p>';
    btnScan.textContent = 'Reintentar escaneo';
    console.error(error);
  } finally {
    btnScan.disabled = false;
  }
}

// =====================================================
// La API devuelve todo en inglés (Male, Blue, Blonde...) y a
// veces usa distintas formas de decir "no hay dato" (unknown,
// N/A, NA...). Este diccionario traduce las palabras más
// comunes que trae la API para género, ojos y cabello.
// Si una palabra no está en el diccionario, se deja tal cual
// (mejor mostrar el original que dejar el campo vacío).
// =====================================================
const TRADUCCIONES = {
  // género
  male: 'Masculino',
  female: 'Femenino',
  // colores (ojos y cabello)
  blue: 'Azul',
  brown: 'Café',
  black: 'Negro',
  green: 'Verde',
  red: 'Rojo',
  grey: 'Gris',
  gray: 'Gris',
  blonde: 'Rubio',
  white: 'Blanco',
  yellow: 'Amarillo',
  pink: 'Rosado',
  purple: 'Morado',
  orange: 'Naranja',
  silver: 'Plateado',
  auburn: 'Castaño rojizo',
  hazel: 'Avellana',
  golden: 'Dorado',
  dark: 'Oscuro',
  light: 'Claro',
  bald: 'Calvo',
  none: 'Ninguno',
};

// Palabras que la API usa para decir "no hay dato"
const SIN_DATO = ['unknown', 'n/a', 'na', ''];

// Traduce palabra por palabra (por si el valor viene compuesto,
// como "Dark Brown") usando el diccionario de arriba
function traducir(valor) {
  return valor
    .split(' ')
    .map(palabra => TRADUCCIONES[palabra.toLowerCase()] || palabra)
    .join(' ');
}

// Combina las dos cosas: si el valor no existe o dice "sin dato",
// muestra el texto de respaldo; si existe, lo traduce
function formatear(valor, textoSiNoHay) {
  if (!valor || SIN_DATO.includes(valor.toLowerCase())) {
    return textoSiNoHay;
  }
  return traducir(valor);
}

// =====================================================
// La API de /people NO trae foto del personaje, solo texto.
// Cada personaje trae el link a su película, y ahí sí hay un
// póster. OJO: como varios personajes son de la misma peli,
// ese póster se repite entre ellos — por eso NO lo usamos como
// retrato principal, sino como un sello que indica su película.
// =====================================================
async function obtenerPelicula(personaje) {
  const urlPelicula = personaje.films && personaje.films[0];
  if (!urlPelicula) return null;

  try {
    // Si ya pedimos esta película antes, la reusamos desde la caché
    if (!peliculasCache[urlPelicula]) {
      const respuesta = await fetch(urlPelicula);
      peliculasCache[urlPelicula] = await respuesta.json();
    }
    return peliculasCache[urlPelicula];
  } catch (error) {
    console.error('No se pudo obtener la película:', error);
    return null;
  }
}

// =====================================================
// Dibuja la grilla de fichas de personajes (pantalla 1)
// =====================================================
async function mostrarPersonajes(personajes) {
  contenedor.innerHTML = '';

  // Usamos un for...of (en vez de forEach) porque necesitamos
  // "esperar" (await) la respuesta de cada película antes de seguir
  let index = 0;
  for (const personaje of personajes) {
    const numero = String(index + 1).padStart(3, '0');
    index++;

    // Avatar único por personaje: iniciales sobre un color fijo
    // de nuestra paleta (no random), así todo combina entre sí
    const colorAvatar = PALETA_AVATAR[index % PALETA_AVATAR.length];
    const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(personaje.name)}&background=${colorAvatar}&color=FAF6EA&size=150&rounded=true`;

    const pelicula = await obtenerPelicula(personaje);

    // El sello con el póster es opcional: solo se dibuja si hay película
    const sello = pelicula && pelicula.image
      ? `<img src="${pelicula.image}" alt="Película: ${pelicula.title}" title="${pelicula.title}" class="sello-pelicula">`
      : '';

    const ficha = document.createElement('div');
    ficha.classList.add('ficha');
    ficha.innerHTML = `
      <div class="ficha-top">
        <span>N.º ${numero}</span>
        <span class="insignia">${formatear(personaje.gender, 'N/D')}</span>
      </div>
      <div class="retrato-wrap">
        <img src="${avatarUrl}" alt="${personaje.name}" class="retrato">
        ${sello}
      </div>
      <h3>${personaje.name}</h3>
      <p>Edad: ${formatear(personaje.age, 'desconocida')}</p>
      ${pelicula ? `<p class="pelicula-nombre">${pelicula.title}</p>` : ''}
    `;

    // Al hacer clic se abre el detalle en la MISMA pestaña (sin recargar la página)
    ficha.addEventListener('click', () => mostrarDetalle(personaje, avatarUrl, pelicula));

    contenedor.appendChild(ficha);
  }
}

// =====================================================
// Dibuja la ficha completa de un personaje (pantalla 2)
// Recibe el avatar y la película que ya se cargaron en el
// listado, así no volvemos a pedir nada otra vez
// =====================================================
function mostrarDetalle(personaje, avatarUrl, pelicula) {
  const filaPelicula = pelicula
    ? `<div class="detalle-dato"><span>Película</span><span>${pelicula.title}</span></div>`
    : '';

  detalleContenido.innerHTML = `
    <img src="${avatarUrl}" alt="${personaje.name}" class="retrato">
    <h2>${personaje.name}</h2>
    <div class="detalle-dato"><span>Género</span><span>${formatear(personaje.gender, 'Desconocido')}</span></div>
    <div class="detalle-dato"><span>Edad</span><span>${formatear(personaje.age, 'Desconocida')}</span></div>
    <div class="detalle-dato"><span>Altura</span><span>${formatear(personaje.height, 'Desconocida')}</span></div>
    <div class="detalle-dato"><span>Ojos</span><span>${formatear(personaje.eye_color, 'Desconocido')}</span></div>
    <div class="detalle-dato"><span>Cabello</span><span>${formatear(personaje.hair_color, 'Desconocido')}</span></div>
    ${filaPelicula}
  `;

  // Cambiamos de pantalla escondiendo una sección y mostrando la otra
  pantallaListado.classList.add('oculto');
  pantallaDetalle.classList.remove('oculto');
}