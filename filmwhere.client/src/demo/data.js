// Todo lo de este fichero es inventado: películas, carteles, plataformas y personas.

const INK = '#fff6e6';

// Cada motivo dibuja en el centro (y 150-380) para que el banner apaisado lo recorte bien.
const art = {
    sol: (a, b) => `<circle cx="200" cy="270" r="105" fill="${a}"/>` +
        [0, 1, 2, 3, 4].map((i) => `<rect y="${292 + i * 20}" width="400" height="${4 + i * 2}" fill="${b}"/>`).join('') +
        `<path d="M0 392 Q100 345 200 388 T400 372 V600 H0Z" fill="${b}"/>`,
    ondas: (a, b) => [190, 150, 110, 70, 32]
        .map((r, i) => `<circle cx="200" cy="260" r="${r}" fill="${i % 2 ? b : a}" opacity="${0.35 + i * 0.16}"/>`).join(''),
    montes: (a, b) => `<circle cx="285" cy="205" r="42" fill="${INK}"/>` +
        `<path d="M-20 420 130 215 230 350 290 275 420 420Z" fill="${a}"/>` +
        `<path d="M-20 420 70 320 180 420 280 345 420 450V600H-20Z" fill="${b}"/>`,
    ciudad: (a, b) => [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const h = 110 + ((i * 67) % 160);
        const x = 8 + i * 56;
        const windows = [0, 1, 2, 3].map((j) => `<rect x="${x + 10 + (j % 2) * 18}" y="${430 - h + 16 + j * 24}" width="8" height="11" fill="${(i + j) % 3 ? a : INK}"/>`).join('');
        return `<rect x="${x}" y="${430 - h}" width="48" height="${h + 170}" fill="${b}"/>${windows}`;
    }).join(''),
    franjas: (a, b) => `<g transform="rotate(-32 200 270)">` +
        [0, 1, 2, 3, 4, 5].map((i) => `<rect x="-120" y="${130 + i * 52}" width="640" height="${30 - i * 3}" fill="${i % 2 ? b : a}"/>`).join('') +
        `</g><circle cx="200" cy="265" r="58" fill="${INK}"/>`,
    luna: (a, b) => `<circle cx="200" cy="250" r="92" fill="${INK}"/><circle cx="240" cy="220" r="80" fill="${a}"/>` +
        [0, 1, 2, 3].map((i) => `<path d="M0 ${350 + i * 26} q50 -22 100 0 t100 0 t100 0 t100 0 V600 H0Z" fill="${b}" opacity="${0.45 + i * 0.18}"/>`).join(''),
    fuga: (a, b) => `<rect y="300" width="400" height="300" fill="${b}"/>` +
        [-5, -3, -1, 1, 3, 5].map((i) => `<path d="M200 300 L${200 + i * 90} 600" stroke="${a}" stroke-width="3"/>`).join('') +
        [320, 345, 385, 450].map((y) => `<path d="M0 ${y}H400" stroke="${a}" stroke-width="2"/>`).join('') +
        `<path d="M200 140 280 300H120Z" fill="${a}"/><circle cx="200" cy="245" r="14" fill="${INK}"/>`,
    puerta: (a, b) => `<rect x="112" y="150" width="176" height="260" rx="88" fill="${a}"/>` +
        `<rect x="142" y="190" width="116" height="220" rx="58" fill="${b}"/>` +
        `<circle cx="200" cy="300" r="13" fill="${INK}"/><path d="M186 410 193 314H207L214 410Z" fill="${INK}"/>`
};

const xml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function wrap(title) {
    const lines = [''];
    for (const word of title.toUpperCase().split(' ')) {
        const line = lines[lines.length - 1];
        if (line && line.length + word.length > 11) lines.push(word);
        else lines[lines.length - 1] = line ? `${line} ${word}` : word;
    }
    return lines;
}

function poster(title, motif, [sky, a, b], director, serif) {
    const lines = wrap(title);
    const size = Math.min(56, Math.floor(510 / Math.max(...lines.map((l) => l.length))));
    const top = 532 - (lines.length - 1) * size;
    const family = serif ? "Georgia,'Times New Roman',serif" : "'Arial Narrow','Segoe UI',Arial,sans-serif";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600">` +
        `<rect width="400" height="600" fill="${sky}"/>${art[motif](a, b)}` +
        `<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".82"/></linearGradient>` +
        `<rect y="360" width="400" height="240" fill="url(#f)"/>` +
        `<g fill="${INK}" text-anchor="middle" font-family="${family}">` +
        `<text x="200" y="42" font-size="14" letter-spacing="6">UNA PELÍCULA DE</text>` +
        `<text x="200" y="66" font-size="17" letter-spacing="3" font-weight="bold">${xml(director.toUpperCase())}</text>` +
        lines.map((line, i) => `<text x="200" y="${top + i * size}" font-size="${size}" font-weight="bold" letter-spacing="1">${xml(line)}</text>`).join('') +
        `<text x="200" y="572" font-size="11" letter-spacing="4" opacity=".7">SOLO EN SALAS IMAGINARIAS</text>` +
        `</g></svg>`;
    // Escapado completo: GridMotion mete la URL en url(...) sin comillas.
    return `data:image/svg+xml,${encodeURIComponent(svg).replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`;
}

const platform = (id, name, type, price = null) => ({ id, name, type, price, url: null });
const platforms = {
    nube: platform(1, 'Nubeteca', 'Suscripción'),
    butaca: platform(2, 'Butaca+', 'Suscripción'),
    farol: platform(3, 'Videoclub Farol', 'Alquiler', 2.99),
    lumen: platform(4, 'Lumen Play', 'Compra', 8.99),
    plaza: platform(5, 'Cine de la Plaza', 'Gratis')
};

export const genres = ['Acción', 'Aventura', 'Animación', 'Comedia', 'Drama', 'Fantasía', 'Terror', 'Misterio', 'Ciencia ficción', 'Romance']
    .map((name, i) => ({ id: String(i + 1), name }));

// [título, años atrás, géneros, minutos, nota, plataformas, motivo, colores, dirección, sinopsis]
const catalogue = [
    ['La última marea', 0, ['Aventura', 'Drama', 'Fantasía'], 118, 8.7, ['nube', 'farol', 'lumen'], 'sol', ['#1b1446', '#ff8a5b', '#2b2a6e'], 'Irene Valdés',
        'En un pueblo donde el mar se retira cada año un poco más, una farera y su sobrino salen a buscar el agua antes de que el faro deje de tener sentido.'],
    ['Ceniza y neón', 1, ['Acción', 'Ciencia ficción'], 124, 7.9, ['butaca', 'lumen'], 'ciudad', ['#2a0a3d', '#ff4fa3', '#120a26'], 'Bruno Ferrer',
        'Un mensajero sin memoria reparte paquetes por una ciudad que se apaga barrio a barrio. El último lleva su nombre.'],
    ['El jardín de los relojes', 0, ['Animación', 'Fantasía', 'Aventura'], 96, 8.4, ['nube', 'plaza'], 'ondas', ['#0f4c4a', '#f7c548', '#e8704a'], 'Noa Quintana',
        'Cada flor de este jardín guarda una hora perdida. Lía tiene hasta el amanecer para encontrar la de su abuelo.'],
    ['Nadie en la escalera', 2, ['Terror', 'Misterio'], 101, 7.2, ['farol', 'butaca'], 'puerta', ['#14060a', '#8f1d2c', '#05030a'], 'Hugo Salcedo',
        'Los vecinos del número 14 oyen pasos a las tres y cuarto. El edificio no tiene escalera desde 1978.'],
    ['Cumbre sin nombre', 1, ['Aventura', 'Acción'], 132, 8.1, ['lumen', 'farol'], 'montes', ['#7fb2c9', '#3d5a80', '#1d2d44'], 'Alma Ribas',
        'Dos guías enfrentadas aceptan abrir juntas una ruta que ningún mapa se atreve a bautizar.'],
    ['Lunes para siempre', 0, ['Comedia', 'Fantasía'], 94, 7.0, ['butaca'], 'franjas', ['#f2a65a', '#d1495b', '#30638e'], 'Teo Marín',
        'Un oficinista descubre que solo saldrá del lunes cuando consiga que su jefe se ría. Lleva cuatrocientos intentos.'],
    ['Cartas desde Saturno', 3, ['Ciencia ficción', 'Drama', 'Romance'], 127, 8.9, ['nube', 'lumen'], 'luna', ['#101a3a', '#3c2f7a', '#1c6e8c'], 'Vera Lozano',
        'Una operadora de radio recibe cartas de un astronauta que despegará dentro de doce años.'],
    ['Perro, faro y niebla', 0, ['Animación', 'Comedia', 'Aventura'], 88, 7.8, ['plaza', 'nube'], 'sol', ['#9ad1d4', '#ffcf56', '#2e6f73'], 'Irene Valdés',
        'Un perro que odia mojarse hereda un faro. La niebla tiene otros planes.'],
    ['La casa del eco', 1, ['Terror', 'Drama'], 109, 6.9, ['farol'], 'luna', ['#0b1a14', '#14352a', '#050d0a'], 'Hugo Salcedo',
        'En esta casa las frases vuelven un día después. Algunas vuelven cambiadas.'],
    ['Ruta 9 sin frenos', 0, ['Acción', 'Comedia'], 103, 7.3, ['butaca', 'farol'], 'fuga', ['#3a0f1e', '#ffb000', '#1a0810'], 'Bruno Ferrer',
        'Una autoescuela, un autobús prestado y trescientos kilómetros cuesta abajo.'],
    ['El mapa de Olmo', 4, ['Animación', 'Fantasía'], 91, 8.6, ['nube'], 'montes', ['#f4a988', '#6a8d73', '#2f4b3c'], 'Noa Quintana',
        'Olmo dibuja sitios que no existen hasta que alguien los necesita.'],
    ['Quinto testigo', 2, ['Misterio', 'Drama'], 115, 7.6, ['lumen', 'butaca'], 'franjas', ['#1f2a37', '#c9a227', '#5b6b7a'], 'Alma Ribas',
        'Cuatro personas cuentan la misma noche. La quinta asegura que nunca ocurrió.'],
    ['Verano en órbita', 0, ['Romance', 'Ciencia ficción', 'Comedia'], 99, 7.4, ['butaca', 'plaza'], 'ondas', ['#27187e', '#ff7f51', '#7bdff2'], 'Vera Lozano',
        'Dos becarios de una estación espacial fingen ser pareja para conservar la ventana con vistas.'],
    ['Los guardianes del pozo', 1, ['Fantasía', 'Aventura', 'Acción'], 138, 8.0, ['lumen', 'nube'], 'puerta', ['#10261f', '#c98b3a', '#06130f'], 'Teo Marín',
        'Tres hermanas custodian el pozo donde el reino tira lo que no quiere recordar.'],
    ['Sopa de medianoche', 0, ['Comedia', 'Romance'], 97, 7.1, ['plaza', 'farol'], 'sol', ['#5c1a33', '#f6bd60', '#8c2f39'], 'Noa Quintana',
        'Un bar que solo abre de doce a una y una clienta que siempre llega a la una y cinco.'],
    ['Territorio cero', 2, ['Acción', 'Ciencia ficción'], 121, 6.8, ['farol', 'lumen'], 'fuga', ['#04151f', '#22d3c5', '#02090d'], 'Bruno Ferrer',
        'Una ingeniera debe apagar el juego de entrenamiento que ha empezado a redibujar la costa.'],
    ['El coro de los faroles', 0, ['Animación', 'Drama', 'Fantasía'], 93, 8.2, ['nube', 'butaca'], 'ciudad', ['#1c2b5a', '#ffd166', '#0d1533'], 'Irene Valdés',
        'Cuando las farolas del puerto se quedan mudas, una niña sorda es la única que las oye.'],
    ['Bajo el hielo verde', 3, ['Terror', 'Misterio', 'Ciencia ficción'], 112, 7.5, ['lumen'], 'ondas', ['#032b2b', '#7ee081', '#0b5d5d'], 'Hugo Salcedo',
        'Una estación polar perfora algo que late a ritmo de reloj.'],
    ['Cometas de papel', 1, ['Drama', 'Romance'], 106, 8.3, ['butaca', 'nube'], 'franjas', ['#ffd7ba', '#e5989b', '#6d6875'], 'Vera Lozano',
        'Dos antiguos amigos reconstruyen la última cometa que dejaron a medias.'],
    ['Atraco a la verbena', 0, ['Comedia', 'Acción', 'Misterio'], 100, 7.7, ['farol', 'plaza'], 'ciudad', ['#4a1942', '#ff9f1c', '#1f0b1c'], 'Teo Marín',
        'La recaudación de la tómbola desaparece y todo el barrio tiene coartada, menos la orquesta.'],
    ['Donde duermen los trenes', 4, ['Aventura', 'Misterio'], 117, 7.9, ['nube', 'farol'], 'fuga', ['#2b1d3f', '#f28482', '#150e22'], 'Alma Ribas',
        'Un revisor jubilado sigue las vías de un expreso que desapareció con sus maletas dentro.'],
    ['La sombra del trapecio', 2, ['Terror', 'Drama'], 104, 7.0, ['butaca'], 'puerta', ['#1a0d26', '#5a2a82', '#0a0512'], 'Hugo Salcedo',
        'El circo vuelve al pueblo con un número más del que anuncia el cartel.'],
    ['Huerto lunar', 0, ['Animación', 'Ciencia ficción', 'Comedia'], 85, 7.6, ['plaza', 'lumen'], 'luna', ['#0e1330', '#453a94', '#4c956c'], 'Noa Quintana',
        'Una abuela planta tomates en la Luna sin pedir permiso a nadie.'],
    ['Nueve veranos', 5, ['Drama', 'Romance'], 129, 8.5, ['lumen', 'butaca'], 'montes', ['#f7b267', '#f25c54', '#5c2a4a'], 'Irene Valdés',
        'La misma familia, la misma casa de campo y nueve agostos para aprender a despedirse.']
];

const year = new Date().getFullYear();

export const movies = catalogue.map(([title, ago, movieGenres, runtime, rating, where, motif, colors, director, overview], i) => ({
    id: `peli-${i + 1}`,
    title,
    year: year - ago,
    genres: movieGenres,
    runtime,
    rating,
    overview,
    posterUrl: poster(title, motif, colors, director, i % 3 === 0),
    platforms: where.map((key) => platforms[key]),
    tmdbId: 0
}));

const person = (id, userName, nombre, apellido) => ({ id, userName, nombre, apellido, fotoPerfil: null });

export const me = {
    ...person('user-ana', 'ana_ejemplo', 'Ana', 'Ejemplo'),
    email: 'ana@example.com',
    fechaNacimiento: '1996-04-12',
    fechaRegistro: `${year - 2}-03-08T10:00:00Z`
};

export const users = [
    person('user-leo', 'leo_prueba', 'Leo', 'Prueba'),
    person('user-marta', 'marta_muestra', 'Marta', 'Muestra'),
    person('user-dani', 'dani_modelo', 'Dani', 'Modelo')
];

const daysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString();

export function seedReviews() {
    return [
        ['user-leo', 'peli-1', 9, 'El plano del faro sin mar se me ha quedado grabado.', 3],
        ['user-marta', 'peli-1', 8, 'Lenta al principio, preciosa después.', 9],
        ['user-dani', 'peli-2', 8, 'La ciudad es la mejor protagonista.', 5],
        ['user-marta', 'peli-3', 9, 'La he visto dos veces en una semana.', 12],
        ['user-leo', 'peli-7', 10, 'No esperaba llorar con una radio.', 20],
        ['user-ana', 'peli-7', 9, 'Las cartas leídas en voz alta son lo mejor que he visto este año.', 14]
    ].map(([userId, peliculaId, calificacion, comentario, days], i) => ({
        id: `resena-${i + 1}`, userId, peliculaId, calificacion, comentario, fecha: daysAgo(days)
    }));
}

export const seedFavorites = ['peli-7', 'peli-3'];
export const seedFollowing = ['user-marta'];
export const seedFollowers = ['user-leo', 'user-marta'];
