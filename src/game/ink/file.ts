// La file de dessin : les scènes de l'accueil et les icônes y passent l'une après l'autre,
// quelques millisecondes par image. L'écran répond donc toujours, même sur un petit téléphone.
// Les icônes passent devant : vite dessinées, et toujours sous les yeux du joueur.
import { setInkScene } from './palette';

export interface Job {
  /** la lumière du décor en cours : reposée avant chaque étape, d'autres scènes ont pu passer entre-temps */
  scene: string;
  steps: Iterator<void>;
  dead: boolean;
  icon: boolean;
  done: () => void;
}
const BUDGET_MS = 6;
const jobs: Job[] = [];
let ticking = false;

/** Retire ce travail-là, et pas « le premier » : une icône a pu passer devant entre-temps. */
const drop = (job: Job) => void jobs.splice(jobs.indexOf(job), 1);

function tick(): void {
  const t0 = performance.now();
  while (jobs.length && performance.now() - t0 < BUDGET_MS) {
    const job = jobs[0];
    if (job.dead) {
      drop(job);
      continue;
    }
    setInkScene(job.scene);
    if (job.steps.next().done) {
      drop(job);
      job.done();
    }
  }
  // les écrans sans décor sont dans la lumière de la cour
  setInkScene('cour');
  ticking = jobs.length > 0;
  if (ticking) requestAnimationFrame(tick);
}

export function enqueue(steps: Iterator<void>, done: () => void, icon = false): Job {
  const job: Job = { steps, done, icon, dead: false, scene: 'cour' };
  const rank = icon ? jobs.findIndex((j) => !j.icon) : -1;
  jobs.splice(rank < 0 ? jobs.length : rank, 0, job);
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(tick);
  }
  return job;
}

/** Un petit travail de dessin (une icône) rangé dans la file. Rend de quoi l'annuler. */
export function whenFree(work: () => void): () => void {
  const job = enqueue(
    (function* () {
      work();
    })(),
    () => {},
    true
  );
  return () => {
    job.dead = true;
  };
}

const watched = new Map<Element, (near: boolean) => void>();
let eye: IntersectionObserver | null = null;

/** Le même travail, mais seulement quand l'élément approche de l'écran ; s'il s'en éloigne avant son tour, il laisse sa place. */
export function whenNear(el: Element, work: () => void): () => void {
  eye ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) watched.get(e.target)?.(e.isIntersecting);
    },
    // scrollMargin : la même avance dans les listes qui défilent à l'intérieur d'une fenêtre
    { rootMargin: '400px 0px', scrollMargin: '400px 0px' } as IntersectionObserverInit
  );
  let cancel: (() => void) | null = null;
  const stop = () => {
    cancel?.();
    cancel = null;
    watched.delete(el);
    eye?.unobserve(el);
  };
  watched.set(el, (near) => {
    cancel?.();
    cancel = near
      ? whenFree(() => {
          stop();
          work();
        })
      : null;
  });
  eye.observe(el);
  return stop;
}

/** Temps de dessin qu'un écran peut prendre d'un coup sans que ça se sente, par quart de seconde. */
const AT_ONCE_MS = 12;
let spent = 0;
let resetting = false;

/** Dessine tout de suite tant que ça ne se sent pas ; ensuite rend `null`, et le dessin passera par la file. */
export function atOnce<T>(work: () => T): T | null {
  if (spent >= AT_ONCE_MS) return null;
  if (!resetting) {
    resetting = true;
    setTimeout(() => {
      spent = 0;
      resetting = false;
    }, 250);
  }
  const t0 = performance.now();
  const out = work();
  spent += performance.now() - t0;
  return out;
}
