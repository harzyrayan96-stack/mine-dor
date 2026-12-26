// Bijoux en 3D (or et pierres) qui tournent derrière le titre.
// Sans connexion ou sans WebGL, l'animation en poussière d'or reste affichée.
(() => {
  if (!window.THREE) return;
  const T = window.THREE;
  const TOUR = Math.PI * 2;

  const or = new T.MeshStandardMaterial({ color: 0xffc766, metalness: 1, roughness: 0.2 });
  const pierre = new T.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0, flatShading: true, envMapIntensity: 3.2 });

  const poser = (objet, x = 0, y = 0, z = 0) => { objet.position.set(x, y, z); return objet; };
  const groupe = (...enfants) => new T.Group().add(...enfants);
  const tore = (rayon, epais, materiau = or) => new T.Mesh(new T.TorusGeometry(rayon, epais, 40, 160), materiau);

  // Profil d'un diamant taille brillant : pointe en bas, table plate en haut
  function diamant(taille) {
    const profil = [[0, -0.75], [1, 0], [1, 0.08], [0.62, 0.38], [0, 0.38]].map(([x, y]) => new T.Vector2(x * taille, y * taille));
    return new T.Mesh(new T.LatheGeometry(profil, 10), pierre);
  }

  function serti(taille) {
    const griffes = [0, 1, 2, 3].map((i) => {
      const a = i * TOUR / 4 + TOUR / 8;
      const griffe = new T.Mesh(new T.CylinderGeometry(taille * 0.09, taille * 0.05, taille * 0.95, 12), or);
      poser(griffe, Math.cos(a) * taille * 0.82, -taille * 0.25, Math.sin(a) * taille * 0.82);
      griffe.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
      return griffe;
    });
    return groupe(diamant(taille), ...griffes);
  }

  function chaine(largeur, haut, chute, nombre) {
    const courbe = new T.QuadraticBezierCurve3(
      new T.Vector3(-largeur, haut, 0), new T.Vector3(0, haut - chute * 2, 0.7), new T.Vector3(largeur, haut, 0));
    const axe = new T.Vector3(1, 0, 0);
    const maillons = courbe.getSpacedPoints(nombre).map((point, i) => {
      const maillon = new T.Mesh(new T.TorusGeometry(0.052, 0.018, 12, 24), or);
      maillon.position.copy(point);
      maillon.quaternion.setFromUnitVectors(axe, courbe.getTangentAt(i / nombre));
      if (i % 2) maillon.rotateX(Math.PI / 2);
      maillon.scale.x = 1.35;
      return maillon;
    });
    return groupe(...maillons);
  }

  const pendentif = (taille, y, z) => poser(groupe(serti(taille), poser(tore(taille * 0.3, 0.025), 0, taille * 0.75)), 0, y, z);
  const boucle = () => groupe(tore(0.42, 0.075), poser(tore(0.1, 0.028), 0, -0.52), poser(serti(0.27), 0, -0.72), poser(diamant(0.11), 0, 0.42));

  const MODELES = {
    bague: () => groupe(tore(1, 0.13), poser(serti(0.42), 0, 1.45)),
    collier: () => groupe(chaine(1.45, 1.35, 1.9, 74), pendentif(0.34, -0.9, 0.7)),
    boucles: () => groupe(poser(boucle(), -0.75), poser(boucle(), 0.75)),
    bracelets: () => {
      const rangs = [-0.42, 0, 0.42].map((y, i) => {
        const jonc = tore(1.2, i === 1 ? 0.05 : 0.1);
        const pierres = i !== 1 ? [] : Array.from({ length: 36 }, (_, k) =>
          poser(diamant(0.085), Math.cos(k * TOUR / 36) * 1.2, Math.sin(k * TOUR / 36) * 1.2));
        pierres.forEach((p) => { p.rotation.x = Math.PI / 2; });
        const rang = poser(groupe(jonc, ...pierres), 0, y);
        rang.rotation.x = 1.25;
        return rang;
      });
      return groupe(...rangs);
    },
    alliances: () => {
      const gauche = poser(tore(0.9, 0.14), -0.45);
      const droite = poser(tore(0.9, 0.09), 0.45);
      gauche.rotation.x = 0.35;
      droite.rotation.x = -0.6;
      return groupe(gauche, droite);
    },
    parure: () => groupe(chaine(1.2, 1.3, 1.7, 62), pendentif(0.3, -0.7, 0.62),
      poser(serti(0.19), -1.55, -0.3), poser(serti(0.19), 1.55, -0.3)),
  };

  // Reflets : un studio virtuel fait de panneaux lumineux
  function studio(rendu) {
    const scene = new T.Scene();
    scene.background = new T.Color(0x5a451f);
    const panneaux = [[0, 8, 0, 9, 0xffffff, 5], [-8, 2, 3, 5, 0xffe2ad, 4], [8, -1, 2, 4, 0xffffff, 3],
      [2, 3, 8, 3, 0xfff3d6, 2.5], [-3, -7, 2, 6, 0xb98a3c, 1.5], [3, 1, -8, 6, 0x3f7a66, 2]];
    panneaux.forEach(([x, y, z, taille, teinte, force]) => {
      const materiau = new T.MeshBasicMaterial({ color: new T.Color(teinte).multiplyScalar(force), side: T.DoubleSide });
      const plan = poser(new T.Mesh(new T.PlaneGeometry(taille, taille), materiau), x, y, z);
      plan.lookAt(0, 0, 0);
      scene.add(plan);
    });
    return new T.PMREMGenerator(rendu).fromScene(scene, 0.02).texture;
  }

  function poussiere() {
    const positions = Float32Array.from({ length: 900 }, () => (Math.random() - 0.5) * 9);
    const geometrie = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(positions, 3));
    return new T.Points(geometrie, new T.PointsMaterial({ color: 0xf6d68a, size: 0.025, transparent: true, opacity: 0.7 }));
  }

  function creerRendu() {
    try {
      const rendu = new T.WebGLRenderer({ antialias: true, alpha: true });
      rendu.outputEncoding = T.sRGBEncoding;
      rendu.toneMapping = T.ACESFilmicToneMapping;
      rendu.toneMappingExposure = 1.35;
      rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
      return rendu;
    } catch (erreur) {
      console.warn('3D indisponible, animation simple conservée :', erreur.message);
      return null;
    }
  }

  function monter() {
    const hero = document.querySelector('.hero');
    const nom = document.body.dataset.forme;
    const rendu = creerRendu();
    if (!rendu) return;
    rendu.domElement.className = 'rendu3d';
    hero.prepend(rendu.domElement);
    hero.classList.add('avec-3d');

    const scene = new T.Scene();
    scene.environment = studio(rendu);
    const camera = new T.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.z = 8;
    const bijou = MODELES[nom]();
    const poudre = poussiere();
    scene.add(bijou, poudre);
    const continu = ['bague', 'alliances', 'boucles'].includes(nom);
    let sourisX = 0, sourisY = 0, visible = true;

    const image = (t) => {
      bijou.rotation.y = (continu ? t * 0.00035 : Math.sin(t * 0.0004) * 0.65) + sourisX;
      bijou.rotation.x = 0.12 + sourisY;
      poudre.rotation.y = t * 0.00004;
      rendu.render(scene, camera);
    };
    const boucleRendu = (t) => {
      image(t);
      if (!calme && visible) requestAnimationFrame(boucleRendu);
    };
    const ajuster = () => {
      const l = hero.clientWidth, h = hero.clientHeight, large = l > h;
      rendu.setSize(l, h, false);
      camera.aspect = l / h;
      camera.updateProjectionMatrix();
      const demiHauteur = Math.tan(T.MathUtils.degToRad(16)) * 8;
      bijou.scale.setScalar(large ? 1 : Math.min(1, camera.aspect * 1.25));
      bijou.position.set(large ? demiHauteur * camera.aspect * 0.42 : 0, large ? -0.15 : 0.9, 0);
      image(performance.now());
    };
    addEventListener('resize', ajuster);
    addEventListener('pointermove', (e) => {
      sourisX = (e.clientX / innerWidth - 0.5) * 1.3;
      sourisY = (e.clientY / innerHeight - 0.5) * 0.45;
      if (calme) image(0);
    });
    new IntersectionObserver(([entree]) => {
      const revient = entree.isIntersecting && !visible;
      visible = entree.isIntersecting;
      if (revient && !calme) requestAnimationFrame(boucleRendu);
    }).observe(hero);
    ajuster();
    requestAnimationFrame(boucleRendu);
  }

  monter();
})();
