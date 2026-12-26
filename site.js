const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

function chargerVideo() {
  const hero = document.querySelector('.hero');
  const video = hero.querySelector('video');
  const nom = document.body.dataset.video;
  const mobile = matchMedia('(max-width: 700px)').matches;
  const fichiers = mobile ? [`${nom}-mobile.mp4`, `${nom}.mp4`] : [`${nom}.mp4`];
  const essayer = (i) => {
    if (i >= fichiers.length) return; // sans vidéo, l'animation dorée reste affichée
    video.onerror = () => essayer(i + 1);
    video.src = fichiers[i];
  };
  video.oncanplay = () => {
    hero.classList.add('avec-video');
    if (!calme) video.play().catch(() => hero.classList.remove('avec-video'));
  };
  essayer(0);
}

// Bijoux en poussière d'or, dessinés point par point
const TOUR = Math.PI * 2;
const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i, n));

const tore = (rayon, epais, n, incline = 0) => serie(n, () => {
  const u = Math.random() * TOUR, v = Math.random() * TOUR, r = rayon + epais * Math.cos(v);
  const x = r * Math.cos(u), y = r * Math.sin(u), z = epais * Math.sin(v);
  return [x, y * Math.cos(incline) - z * Math.sin(incline), y * Math.sin(incline) + z * Math.cos(incline)];
});

const gemme = (taille, cx, cy, n) => serie(n, () => {
  const a = (Math.floor(Math.random() * 8) + (Math.random() < 0.5 ? 0 : Math.random())) * TOUR / 8;
  const h = Math.random(), r = h < 0.3 ? 0.6 + h * 1.33 : (1 - h) / 0.7;
  return [cx + r * taille * Math.cos(a), cy + (h - 0.3) * taille * 1.6, r * taille * Math.sin(a)];
});

const chaine = (largeur, haut, chute, n) => serie(n, () => {
  const s = Math.random() * 2 - 1, grain = () => (Math.random() - 0.5) * 0.07;
  return [s * largeur + grain(), haut + chute * (1 - s * s) + grain(), 0.5 * (1 - s * s) + grain()];
});

const deplacer = (points, dx, dy) => points.map(([x, y, z]) => [x + dx, y + dy, z]);
const groupe = (points, x = 0, y = 0) => ({ points, x, y });
const boucle = () => [...tore(0.34, 0.05, 500), ...gemme(0.3, 0, 0.66, 600)];

const FORMES = {
  bague: () => [groupe([...tore(1, 0.13, 2400), ...gemme(0.4, 0, -1.4, 700)])],
  collier: () => [groupe([...chaine(1.35, -1.3, 1.9, 2000), ...chaine(1.1, -1.3, 1.45, 800), ...gemme(0.34, 0, 0.9, 700)])],
  boucles: () => [groupe(boucle(), -0.8, -0.3), groupe(boucle(), 0.8, -0.3)],
  bracelets: () => [groupe([-0.42, 0, 0.42].flatMap((y) => deplacer(tore(1.15, 0.07, 1100, 1.2), 0, y)))],
  alliances: () => [groupe(tore(0.85, 0.12, 1600, 0.3), -0.45, 0), groupe(tore(0.85, 0.07, 1400, -0.5), 0.45, 0)],
  parure: () => [
    groupe([...chaine(1.1, -1.2, 1.7, 1800), ...gemme(0.3, 0, 0.75, 600)]),
    groupe(gemme(0.2, 0, 0, 350), -1.45, 0.2), groupe(gemme(0.2, 0, 0, 350), 1.45, 0.2),
  ],
};
const TOURNANTES = ['bague', 'alliances', 'boucles'];

function peindre(ctx, groupes, { angle, cx, cy, taille, t, grain }) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  groupes.forEach(({ points, x: gx, y: gy }) => points.forEach(([x, y, z], i) => {
    const xr = x * cos + z * sin, zr = z * cos - x * sin, p = 3.5 / (3.5 - zr);
    const eclat = 0.5 + 0.5 * Math.sin(t * 0.002 + i);
    ctx.fillStyle = `hsla(42, 70%, ${52 + eclat * 34}%, ${0.3 + p * 0.4})`;
    ctx.fillRect(cx + (gx + xr * p) * taille, cy + (gy + y * p) * taille, p * grain, p * grain);
  }));
}

function animer() {
  const canvas = document.querySelector('.hero canvas');
  const ctx = canvas.getContext('2d');
  const nom = document.body.dataset.forme;
  const groupes = FORMES[nom]();
  let souris = 0, visible = true;
  const ajuster = () => {
    const d = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * d;
    canvas.height = canvas.clientHeight * d;
  };
  const dessiner = (t) => {
    const { width: l, height: h } = canvas, large = l > h;
    const balancement = TOURNANTES.includes(nom) ? t * 0.00025 : Math.sin(t * 0.0004) * 0.6;
    ctx.clearRect(0, 0, l, h);
    peindre(ctx, groupes, {
      angle: balancement + souris, t, grain: 1.8,
      cx: l * (large ? 0.72 : 0.5), cy: h * (large ? 0.56 : 0.34),
      taille: Math.min(l, h) * (large ? 0.27 : 0.23),
    });
    if (!calme && visible) requestAnimationFrame(dessiner);
  };
  addEventListener('resize', () => { ajuster(); if (calme) dessiner(0); });
  addEventListener('pointermove', (e) => { souris = (e.clientX / innerWidth - 0.5) * 1.4; });
  new IntersectionObserver(([entree]) => {
    const revient = entree.isIntersecting && !visible;
    visible = entree.isIntersecting;
    if (revient && !calme) requestAnimationFrame(dessiner);
  }).observe(canvas);
  ajuster();
  requestAnimationFrame(dessiner);
}

function dessinerVignettes() {
  document.querySelectorAll('canvas[data-angle]').forEach((canvas) => {
    canvas.width = canvas.height = 440;
    const ctx = canvas.getContext('2d');
    const groupes = FORMES[document.body.dataset.forme]();
    const depart = Number(canvas.dataset.angle);
    const tracer = (angle) => {
      ctx.clearRect(0, 0, 440, 440);
      peindre(ctx, groupes, { angle, cx: 220, cy: 225, taille: 115, t: 900, grain: 1.5 });
    };
    canvas.parentElement.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      tracer(depart + ((e.clientX - r.left) / r.width - 0.5) * 2.4);
    });
    canvas.parentElement.addEventListener('pointerleave', () => tracer(depart));
    tracer(depart);
  });
}

function reveler() {
  const observateur = new IntersectionObserver((entrees) => entrees.forEach((e) => {
    if (e.isIntersecting) e.target.classList.add('vu');
  }), { threshold: 0.15 });
  document.querySelectorAll('.apparait').forEach((el) => observateur.observe(el));
  document.querySelectorAll('.carte').forEach((carte) => carte.addEventListener('pointermove', (e) => {
    const r = carte.getBoundingClientRect();
    carte.style.setProperty('--x', `${e.clientX - r.left}px`);
    carte.style.setProperty('--y', `${e.clientY - r.top}px`);
  }));
}

function preparerDemande() {
  const form = document.getElementById('demande');
  if (!form) return;
  const actualiser = () => {
    const d = new FormData(form);
    const texte = `Bonjour, je cherche ${d.get('piece')} en or ${d.get('or')} pour ${d.get('occasion')}.`;
    document.getElementById('message').textContent = texte;
    document.getElementById('envoyer').href = `https://wa.me/212661327675?text=${encodeURIComponent(texte)}`;
  };
  form.addEventListener('change', actualiser);
  actualiser();
}

chargerVideo();
animer();
reveler();
preparerDemande();
dessinerVignettes();

// Sur écran tactile, un toucher ouvre ou ferme le menu
document.querySelectorAll('.menu').forEach((menu) => {
  menu.querySelector('button').addEventListener('click', () => menu.classList.toggle('ouvert'));
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.classList.remove('ouvert'); });
});
