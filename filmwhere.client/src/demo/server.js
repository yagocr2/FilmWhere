import { genres, me, movies, seedFavorites, seedFollowers, seedFollowing, seedReviews, users } from './data';
import { startGuide } from './guide';

const UNAVAILABLE = 'Esto no está disponible en la demo.';

const json = (data, status = 200) => Response.json(data, { status });
const fail = (status, message) => json({ message, Message: message }, status);
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const card = ({ id, title, posterUrl, overview, year, rating }) => ({ id, title, posterUrl, overview, year, rating });

function fakeToken() {
    const part = (data) => btoa(JSON.stringify(data)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    return `${part({ alg: 'none' })}.${part({
        sub: me.id, unique_name: me.userName, email: me.email, nombre: me.nombre, apellido: me.apellido,
        role: 'Registrado', exp: Math.floor(Date.now() / 1000) + 7 * 86400
    })}.demo`;
}

export function installDemoServer() {
    const realFetch = window.fetch.bind(window);
    const reviews = seedReviews();
    const favorites = [...seedFavorites];
    const following = new Set(seedFollowing);
    const profile = { ...me };
    let nextId = reviews.length;

    const findUser = (id) => (id === me.id ? profile : users.find((user) => user.id === id));
    const findMovie = (id) => movies.find((movie) => movie.id === id);
    const byDate = (a, b) => b.fecha.localeCompare(a.fecha);
    const reviewsOf = (userId) => reviews.filter((review) => review.userId === userId).sort(byDate);
    const brief = ({ id, userName, nombre, apellido, fotoPerfil }) => ({ id, userName, nombre, apellido, fotoPerfil });

    function reviewDto(review) {
        const movie = findMovie(review.peliculaId);
        const { userId, ...rest } = review;
        return {
            ...rest,
            usuario: brief(findUser(userId)),
            pelicula: { id: movie.id, titulo: movie.title, posterUrl: movie.posterUrl, year: movie.year }
        };
    }

    function userProfile(user) {
        const followers = user.id === me.id ? seedFollowers : following.has(user.id) ? [me.id] : [];
        const followed = user.id === me.id ? [...following] : [];
        return { ...user, seguidores: followers.map((id) => brief(findUser(id))), seguidos: followed.map((id) => brief(findUser(id))) };
    }

    function favoritesDto(ids) {
        const list = ids.map(findMovie);
        return { movies: list, totalCount: list.length, page: 1, pageSize: 20, totalPages: 1 };
    }

    function movieDetail(movie) {
        const own = reviews.filter((review) => review.peliculaId === movie.id).sort(byDate);
        return {
            ...movie,
            reviews: own.map((r) => ({
                id: r.id, comment: r.comentario, rating: r.calificacion, date: r.fecha,
                userId: r.userId, userName: findUser(r.userId).userName
            })),
            reviewCount: own.length
        };
    }

    function movieRoute(rest, query) {
        const page = Number(query.get('page')) || 1;
        const amount = Number(query.get('cantidad')) || 20;
        const paged = (list) => list.slice((page - 1) * amount, page * amount).map(card);
        const inGenre = (name) => movies.filter((movie) => movie.genres.some((genre) => plain(genre) === plain(name)));
        const titled = (text) => movies.filter((movie) => plain(movie.title).includes(plain(text.trim())));

        switch (rest[0]) {
            case 'generos':
                return json(genres);
            case 'populares':
                // La portada sin sesión pide 50 carteles para su mosaico.
                return json(paged(amount === 50 ? [...movies, ...movies] : movies));
            case 'estrenos':
                return json(paged(movies.filter((movie) => movie.year === Number(query.get('year')))));
            case 'mejor-valoradas':
                return json(paged([...movies].sort((a, b) => b.rating - a.rating)));
            case 'genero': {
                const list = inGenre(rest[1]);
                return json({ data: paged(list), currentPage: page, totalPages: Math.ceil(list.length / amount) || 1, totalItems: list.length });
            }
            case 'buscar':
                return json(titled(query.get('query') ?? '').map(card));
            case 'busqueda-avanzada': {
                const genre = query.get('genre');
                const list = titled(query.get('title') ?? '');
                return json((genre ? list.filter((movie) => inGenre(genre).includes(movie)) : list).map(card));
            }
            default: {
                const movie = findMovie(rest[0]);
                return movie ? json(movieDetail(movie)) : fail(404, 'Película no encontrada');
            }
        }
    }

    function reviewRoute(method, rest, query, body) {
        const [first, second] = rest;
        if (method === 'GET' && first === 'usuario') {
            if (second === 'propia') {
                const own = reviewsOf(me.id).find((review) => review.peliculaId === query.get('peliculaid'));
                return own ? json(reviewDto(own)) : fail(404, 'No has reseñado esta película');
            }
            return json(reviewsOf(me.id).map((review) => ({ ...reviewDto(review), peliculaId: review.peliculaId })));
        }
        if (method === 'POST' && !first) {
            if (!findMovie(body.peliculaId)) return fail(404, 'Película no encontrada');
            if (reviewsOf(me.id).some((review) => review.peliculaId === body.peliculaId)) return fail(409, 'Ya has reseñado esta película.');
            const review = {
                id: `resena-${++nextId}`, userId: me.id, peliculaId: body.peliculaId,
                calificacion: body.calificacion, comentario: body.comentario.trim(), fecha: new Date().toISOString()
            };
            reviews.push(review);
            return json(reviewDto(review), 201);
        }
        const index = reviews.findIndex((review) => review.id === first && review.userId === me.id);
        if (index === -1) return fail(404, 'Reseña no encontrada');
        if (method === 'PUT') {
            Object.assign(reviews[index], { calificacion: body.calificacion, comentario: body.comentario.trim() });
            return json({ message: 'Reseña actualizada correctamente', reseña: reviewDto(reviews[index]) });
        }
        if (method === 'DELETE') {
            reviews.splice(index, 1);
            return json({ message: 'Reseña eliminada correctamente' });
        }
        return json(reviewDto(reviews[index]));
    }

    function favoriteRoute(method, [first, second]) {
        if (!first) return json(favoritesDto([...favorites]));
        if (first === 'check') return json({ isFavorite: favorites.includes(second) });
        if (!findMovie(first)) return fail(404, 'Película no encontrada');
        const index = favorites.indexOf(first);
        if (method === 'DELETE') {
            if (index !== -1) favorites.splice(index, 1);
        } else if (index === -1) {
            favorites.unshift(first);
        }
        return json({ isFavorite: method !== 'DELETE' });
    }

    function userRoute(method, [first, second, third], body) {
        if (first === 'profile' && !second) {
            if (method === 'PUT') {
                const { userName, nombre, apellido, fechaNacimiento } = body;
                Object.assign(profile, { userName, nombre, apellido, fechaNacimiento });
            }
            return json(userProfile(profile));
        }
        if (first === 'profile') {
            const user = findUser(second);
            if (!user) return fail(404, 'Usuario no encontrado');
            if (third === 'reviews') return json(reviewsOf(user.id).map((r) => ({ ...reviewDto(r), peliculaId: r.peliculaId })));
            if (third === 'favorites') return json(favoritesDto(user.id === me.id ? [...favorites] : ['peli-1', 'peli-11']));
            const publicProfile = { fechaRegistro: me.fechaRegistro, ...userProfile(user) };
            delete publicProfile.email;
            delete publicProfile.fechaNacimiento;
            return json(publicProfile);
        }
        if (first === 'check-username') return json({ available: !users.some((user) => user.userName === second) });
        if (first === 'denunciar') return json({ message: 'Denuncia registrada correctamente' });
        return fail(403, UNAVAILABLE);
    }

    function followRoute([action, userId]) {
        if (action === 'follow') following.add(userId);
        if (action === 'unfollow') following.delete(userId);
        return json({ isFollowing: following.has(userId) });
    }

    window.fetch = async (input, init) => {
        const url = new URL(input instanceof Request ? input.url : input, window.location.href);
        const start = url.pathname.toLowerCase().indexOf('/api/');
        if (start === -1) return realFetch(input, init);

        const [area, ...rest] = url.pathname.slice(start + 5).split('/').filter(Boolean).map(decodeURIComponent);
        const query = new URLSearchParams(url.search.toLowerCase());
        const method = (init?.method ?? 'GET').toUpperCase();
        const body = init?.body ? JSON.parse(init.body) : {};

        switch (area.toLowerCase()) {
            case 'pelicula':
                return movieRoute(rest, url.searchParams);
            case 'reviews':
                return reviewRoute(method, rest, query, body);
            case 'favoritos':
                return favoriteRoute(method, rest);
            case 'user':
                return userRoute(method, rest, body);
            case 'seguidor':
                return followRoute(rest);
            case 'auth':
                if (rest[0] !== 'login') return fail(403, UNAVAILABLE);
                return json({
                    token: fakeToken(),
                    user: { Id: me.id, Email: me.email, UserName: me.userName, Nombre: me.nombre, Apellido: me.apellido, Roles: ['Registrado'], roles: ['Registrado'] }
                });
            default:
                return fail(403, UNAVAILABLE);
        }
    };

    // El origen se comparte con el portfolio y otras demos: token y tema solo en memoria.
    const memory = new Map();
    Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: {
            getItem: (key) => memory.get(key) ?? null,
            setItem: (key, value) => memory.set(key, String(value)),
            removeItem: (key) => memory.delete(key)
        }
    });

    // La demo arranca con sesión iniciada; se abre como index.html.
    localStorage.setItem('token', fakeToken());
    const base = import.meta.env.BASE_URL;
    if (window.location.pathname === `${base}index.html`) window.history.replaceState(null, '', base);

    startGuide({
        featuredId: movies[0].id,
        isFavorite: (id) => favorites.includes(id),
        hasReview: (id) => reviews.some((review) => review.userId === me.id && review.peliculaId === id)
    });
}
