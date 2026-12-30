import './guide.css';

const KEY = 'filmwhere.demo.guia';
const base = import.meta.env.BASE_URL;

const route = () => `/${window.location.pathname.slice(base.length)}`;
const openMovie = () => /^\/pelicula\/([^/]+)/.exec(route())?.[1];

// Mismo efecto que un <Link>: el BrowserRouter escucha popstate.
function navigate(path) {
    const idx = (window.history.state?.idx ?? 0) + 1;
    window.history.pushState({ idx, usr: null, key: `guia${idx}` }, '', base + path.slice(1));
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
}

function steps({ featuredId, isFavorite, hasReview }) {
    let movieId = featuredId;
    const moviePage = () => `/pelicula/${movieId = openMovie() ?? movieId}`;
    return [
        {
            title: 'Abre la destacada', text: 'Entra en la película de la semana y mira su ficha.',
            target: 'destacada', path: () => '/inicio', done: () => Boolean(openMovie())
        },
        {
            title: 'Dónde verla', text: 'Aquí ves en qué plataformas está y cuánto cuesta.',
            target: 'plataformas', path: moviePage
        },
        {
            title: 'Guárdala para luego', text: 'Toca el corazón y quedará en tus favoritas.',
            target: 'favorito', path: moviePage, done: () => isFavorite(movieId),
            next: (element) => { if (!isFavorite(movieId)) element?.click(); }
        },
        {
            title: 'Cuenta qué te pareció', text: 'Ponle nota, escribe algo y envíalo.',
            target: 'resena', path: moviePage, done: () => hasReview(movieId),
            next: () => {
                if (hasReview(movieId)) return undefined;
                return fetch(`${base}api/reviews`, {
                    method: 'POST',
                    body: JSON.stringify({ peliculaId: movieId, calificacion: 9, comentario: 'Me ha encantado. La volvería a ver.' })
                });
            }
        },
        {
            title: 'Encuentra otra', text: 'Abre los filtros y elige un género, o busca un título.',
            // Sin avance automático: hay que ver los resultados. En la esquina no tapa «Buscar».
            target: 'filtros', path: () => '/buscar', corner: true
        },
        {
            title: 'Todo queda guardado', text: 'En tu perfil están tus favoritas y tus reseñas.',
            target: 'estadisticas', path: () => '/perfil', above: true
        }
    ];
}

function element(tag, className, parent, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    parent?.append(node);
    return node;
}

function remember(value) {
    try {
        if (value) sessionStorage.setItem(KEY, value);
        else return sessionStorage.getItem(KEY);
    } catch {
        // sin almacenamiento la guía vuelve a salir al recargar
    }
    return null;
}

export function startGuide(demo) {
    const all = steps(demo);
    const dot = element('div', 'guia-punto', document.body);
    const box = element('div', 'guia-tarjeta', document.body);
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Guía de la demo');
    box.inert = true;
    box.tabIndex = -1;
    const live = element('div', '', box);
    live.setAttribute('aria-live', 'polite');
    const count = element('p', 'guia-cuenta', live);
    const title = element('p', 'guia-titulo', live);
    const text = element('p', 'guia-texto', live);
    const actions = element('div', 'guia-botones', box);
    const skipButton = element('button', 'guia-saltar', actions, 'Saltar');
    const nextButton = element('button', 'guia-siguiente', actions, 'Siguiente');
    const again = element('button', 'guia-repetir', document.body, '?');
    again.setAttribute('aria-label', 'Repetir la guía');
    for (const button of [skipButton, nextButton, again]) button.type = 'button';

    let index = -1;
    let frame = 0;
    let timer = 0;
    let enteredAt = 0;
    let found = false;
    let wasDone = false;
    let wantsFocus = false;

    const find = (step) => document.querySelector(`[data-guide="${step.target}"]`);

    function showBox(visible) {
        box.toggleAttribute('inert', !visible);
        box.classList.toggle('visible', visible);
    }

    function finish() {
        const hadFocus = box.contains(document.activeElement);
        index = -1;
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        timer = 0;
        showBox(false);
        dot.classList.remove('visible');
        again.hidden = false;
        if (hadFocus) again.focus({ preventScroll: true });
        remember('fin');
    }

    function go(next, keyboard = false) {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        timer = 0;
        if (next >= all.length) return finish();
        index = next;
        const step = all[index];
        const path = step.path();
        if (route() !== path) navigate(path);
        count.textContent = `${index + 1} de ${all.length}`;
        title.textContent = step.title;
        text.textContent = step.text;
        nextButton.textContent = index === all.length - 1 ? 'Terminar' : 'Siguiente';
        again.hidden = true;
        found = false;
        wasDone = step.done?.() ?? false;
        enteredAt = performance.now();
        showBox(false);
        dot.classList.remove('visible');
        wantsFocus = keyboard;
        frame = requestAnimationFrame(follow);
    }

    function place(target, { above, corner }) {
        const { innerWidth: width, innerHeight: height } = window;
        const w = box.offsetWidth;
        const h = box.offsetHeight;
        const gap = 14;
        if (width < 600) {
            const bottom = height - h - 12;
            return [12, target && target.bottom > bottom - gap && target.top > h + 84 ? 72 : bottom];
        }
        if (corner) return [24, height - h - 24];
        if (!target) return [width - w - 24, height - h - 24];
        const clampX = (x) => Math.min(Math.max(x, 12), width - w - 12);
        const clampY = (y) => Math.min(Math.max(y, 72), height - h - 12);
        const spots = [
            [target.right + gap, clampY(target.top), target.right + gap + w <= width - 12],
            [clampX(target.left), target.bottom + gap, target.bottom + gap + h <= height - 12],
            [target.left - w - gap, clampY(target.top), target.left - w - gap >= 12],
            [clampX(target.left), target.top - h - gap, target.top - h - gap >= 72]
        ];
        // En el perfil, mejor arriba: debajo están las pestañas de reseñas y favoritas.
        if (above) spots.reverse();
        const spot = spots.find(([, , fits]) => fits);
        return spot ?? [width - w - 24, height - h - 24];
    }

    // Sigue al elemento en cada fotograma: cubre scroll, cambios de tamaño y repintados de React.
    function follow(now) {
        const step = all[index];
        const node = find(step);

        if (node && !found) {
            found = true;
            const outside = () => {
                const { top, bottom } = node.getBoundingClientRect();
                return top < 72 || bottom > window.innerHeight - 12;
            };
            // Primero arriba del todo: un botón en cabecera sticky queda si no bajo la barra de la app.
            if (outside()) window.scrollTo(0, 0);
            if (outside()) node.scrollIntoView({ block: 'center', inline: 'nearest' });
        }
        if (!found && now - enteredAt > 3000) return go(index + 1);

        if (!timer && step.done) {
            const done = step.done();
            if (done && !wasDone) timer = setTimeout(() => go(index + 1), 500);
            wasDone = done;
        }

        // Con un modal de la aplicación abierto la guía se aparta.
        const visible = found && !document.querySelector('.fixed.inset-0.z-50');
        const rect = node?.getBoundingClientRect();
        showBox(visible);
        dot.classList.toggle('visible', visible && Boolean(rect));
        if (visible) {
            const [x, y] = place(rect, step);
            box.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
            if (rect) dot.style.transform = `translate(${Math.round(rect.right - 9)}px, ${Math.round(rect.top - 9)}px)`;
            // No se puede enfocar mientras está oculta.
            if (wantsFocus) {
                wantsFocus = false;
                box.focus({ preventScroll: true });
            }
        }
        frame = requestAnimationFrame(follow);
    }

    nextButton.addEventListener('click', async (event) => {
        const current = index;
        const step = all[current];
        if (!step || box.inert || timer === -1) return;
        clearTimeout(timer);
        timer = -1;
        await step.next?.(find(step));
        if (index === current) go(current + 1, event.detail === 0);
    });
    skipButton.addEventListener('click', finish);
    again.addEventListener('click', (event) => go(0, event.detail === 0));
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || index === -1) return;
        event.preventDefault();
        finish();
    });

    again.hidden = true;
    if (remember() === 'fin') again.hidden = false;
    else setTimeout(() => go(0), 600);
}
