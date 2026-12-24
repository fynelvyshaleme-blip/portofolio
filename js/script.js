/* ==========================================================================
   Portfolio · Fynelvy Shaleme Moulounda Mboussi
   JavaScript vanilla, organisé en petits modules indépendants.
   ========================================================================== */
(() => {
  'use strict';

  // Indique au CSS que JavaScript est actif (les animations « reveal » n'existent qu'avec JS)
  document.documentElement.classList.add('js');

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     1. Menu burger (mobile)
     ------------------------------------------------------------------ */
  function initMenu() {
    const burger = $('#burger');
    const nav = $('#nav');
    if (!burger || !nav) return;

    const setOpen = (open) => {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      nav.classList.toggle('is-open', open);
    };

    burger.addEventListener('click', () => setOpen(burger.getAttribute('aria-expanded') !== 'true'));

    // Fermeture : clic sur un lien, touche Échap, clic en dehors
    $$('.nav__link', nav).forEach((link) => link.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        burger.focus();
      }
    });
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !burger.contains(e.target)) setOpen(false);
    });
  }

  /* ------------------------------------------------------------------
     2. Lien actif selon la section visible + ombre du header
     (le défilement doux est géré en CSS : scroll-behavior: smooth)
     ------------------------------------------------------------------ */
  function initActiveLink() {
    const links = $$('.nav__link');
    const sections = links
      .map((link) => $(link.getAttribute('href')))
      .filter(Boolean);

    if ('IntersectionObserver' in window) {
      const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) => {
            const active = link.getAttribute('href') === '#' + entry.target.id;
            link.classList.toggle('is-active', active);
            if (active) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      sections.forEach((s) => sectionObserver.observe(s));
    }
  }

  /* ------------------------------------------------------------------
     3. Header au scroll + bouton « retour en haut »
     ------------------------------------------------------------------ */
  function initScrollUi() {
    const header = $('#header');
    const toTop = $('#to-top');
    let ticking = false;

    const update = () => {
      const y = window.scrollY;
      header && header.classList.toggle('is-scrolled', y > 10);
      toTop && toTop.classList.toggle('is-visible', y > 600);
      ticking = false;
    };

    window.addEventListener('scroll', () => {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();

    // Le retour en haut rend aussi le focus au début de la page
    toTop && toTop.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      const brand = $('.brand');
      brand && brand.focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------------
     4. Apparition des éléments au scroll (IntersectionObserver)
     ------------------------------------------------------------------ */
  function initReveal() {
    const items = $$('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    // Léger décalage pour les éléments d'une même liste
    items.forEach((el) => {
      const index = el.parentElement ? Array.from(el.parentElement.children).indexOf(el) : 0;
      el.style.transitionDelay = Math.min(index, 4) * 90 + 'ms';
      revealObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------------
     5. Filtre des cartes de formations
     ------------------------------------------------------------------ */
  function initFilters() {
    const buttons = $$('.filter');
    const cards = $$('.card');
    const status = $('#filter-status');
    if (!buttons.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;

        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        let shown = 0;
        cards.forEach((card) => {
          const cats = (card.dataset.category || '').split(' ');
          const visible = filter === 'all' || cats.includes(filter);
          card.classList.toggle('is-hidden', !visible);
          if (visible) { card.classList.add('is-visible'); shown++; }
        });

        // Annonce pour les lecteurs d'écran
        if (status) status.textContent = shown + (shown > 1 ? ' éléments affichés' : ' élément affiché');
        document.dispatchEvent(new CustomEvent('cards:filtered'));
      });
    });
  }

  /* ------------------------------------------------------------------
     6. Validation du formulaire de contact
     Pas de serveur : après validation, on ouvre la messagerie de
     l'internaute avec un email pré-rempli (voir le guide pour Formspree).
     ------------------------------------------------------------------ */
  function initForm() {
    const form = $('#contact-form');
    if (!form) return;
    const status = $('#form-status');
    const EMAIL_TO = 'fynelvy.shaleme@gmail.com';
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const rules = {
      name: (v) => (v.length < 2 ? 'Merci d’indiquer votre nom (2 caractères minimum).' : ''),
      email: (v) => (!v ? 'Merci d’indiquer votre adresse email.'
        : !emailRe.test(v) ? 'Cette adresse email ne semble pas valide (exemple : nom@domaine.fr).' : ''),
      message: (v) => (v.length < 10 ? 'Votre message est un peu court (10 caractères minimum).' : '')
    };

    const check = (field) => {
      const msg = rules[field.name](field.value.trim());
      const wrap = field.closest('.field');
      const error = $('#' + field.name + '-error');
      wrap.classList.toggle('has-error', Boolean(msg));
      field.setAttribute('aria-invalid', String(Boolean(msg)));
      if (error) error.textContent = msg;
      return !msg;
    };

    const fields = $$('input, textarea', form);

    // Validation en direct, seulement après une première saisie
    fields.forEach((field) => {
      field.addEventListener('blur', () => { if (field.value) check(field); });
      field.addEventListener('input', () => {
        if (field.closest('.field').classList.contains('has-error')) check(field);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      status.textContent = '';
      status.classList.remove('is-success');

      const invalid = fields.filter((f) => !check(f));
      if (invalid.length) {
        status.textContent = 'Merci de corriger les champs signalés.';
        invalid[0].focus();
        return;
      }

      const data = Object.fromEntries(new FormData(form));
      const subject = encodeURIComponent('Contact portfolio · ' + data.name.trim());
      const body = encodeURIComponent(data.message.trim() + '\n\n' + data.name.trim() + '\n' + data.email.trim());

      status.classList.add('is-success');
      status.textContent = 'Merci ! Votre messagerie va s’ouvrir pour envoyer le message. Sinon, écrivez directement à ' + EMAIL_TO + '.';
      window.location.href = 'mailto:' + EMAIL_TO + '?subject=' + subject + '&body=' + body;
      form.reset();
    });
  }

  /* ------------------------------------------------------------------
     7. Effet machine à écrire discret (sous-titre du hero)
     ------------------------------------------------------------------ */
  function initTypewriter() {
    const el = $('#typewriter');
    if (!el || reduceMotion) return;

    let words;
    try { words = JSON.parse(el.dataset.words); } catch (err) { return; }
    if (!Array.isArray(words) || !words.length) return;

    // Le texte complet reste lisible pour les lecteurs d'écran
    const sr = document.createElement('span');
    sr.className = 'visually-hidden';
    sr.textContent = words.join(' · ');
    el.after(sr);
    el.setAttribute('aria-hidden', 'true');

    let w = 0;
    let i = words[0].length;
    let deleting = true;
    const TYPE = 70, ERASE = 35, PAUSE = 2200;

    const tick = () => {
      const word = words[w];
      el.textContent = word.slice(0, i);

      let delay = deleting ? ERASE : TYPE;
      if (!deleting && i === word.length) { deleting = true; delay = PAUSE; }
      else if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; delay = 400; }
      else i += deleting ? -1 : 1;

      setTimeout(tick, delay);
    };
    setTimeout(tick, PAUSE);
  }

  /* ------------------------------------------------------------------
     8. Année du copyright
     ------------------------------------------------------------------ */
  function initYear() {
    const y = $('#year');
    if (y) y.textContent = String(new Date().getFullYear());
  }

  /* ------------------------------------------------------------------
     9. Carrousel des formations
     Défilement natif (scroll-snap) + flèches, points, clavier et
     lecture automatique avec bouton pause (WCAG 2.2.2).
     ------------------------------------------------------------------ */
  function initCarousel() {
    const track = $('#cards');
    const prev = $('#car-prev');
    const next = $('#car-next');
    const dotsBox = $('#car-dots');
    const play = $('#car-play');
    const root = $('#carousel');
    if (!track || !root) return;

    const DELAY = 4500;
    let timer = null;
    let userPaused = reduceMotion;
    let hovering = false;
    let onScreen = false;
    let current = 0;

    const visibleCards = () => $$('.card', track).filter((c) => !c.classList.contains('is-hidden'));
    const scrollable = () => track.scrollWidth > track.clientWidth + 4;
    const atStart = () => track.scrollLeft <= 4;
    const atEnd = () => track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;

    // Index de la carte la plus proche du centre du carrousel
    const centerIndex = () => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0, bestDist = Infinity;
      visibleCards().forEach((c, i) => {
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      return best;
    };

    const goTo = (i) => {
      const cards = visibleCards();
      if (!cards.length) return;
      const c = cards[(i + cards.length) % cards.length];
      track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    };

    const update = () => {
      current = centerIndex();
      visibleCards().forEach((c, i) => c.classList.toggle('is-current', i === current));
      $$('.carousel__dot', dotsBox).forEach((d, i) => d.setAttribute('aria-current', String(i === current)));
      if (prev) prev.disabled = atStart();
      if (next) next.disabled = atEnd();
    };

    const stop = () => clearInterval(timer);
    // Lecture automatique : avance d'une carte, revient au début à la fin
    const tick = () => {
      if (atEnd()) track.scrollTo({ left: 0, behavior: 'smooth' });
      else goTo(current + 1);
    };
    const start = () => {
      stop();
      if (!userPaused && !hovering && onScreen && scrollable()) timer = setInterval(tick, DELAY);
    };

    const setPaused = (paused) => {
      userPaused = paused;
      if (play) {
        play.setAttribute('aria-pressed', String(paused));
        play.setAttribute('aria-label', paused ? 'Relancer le défilement automatique' : 'Mettre en pause le défilement automatique');
        $('.carousel__play-text', play).textContent = paused ? 'Lecture' : 'Pause';
      }
      if (paused) stop(); else start();
    };

    const buildDots = () => {
      const cards = visibleCards();
      if (dotsBox) {
        dotsBox.innerHTML = '';
        cards.forEach((c, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'carousel__dot';
          b.setAttribute('aria-label', 'Aller à : ' + $('.card__title', c).textContent);
          b.addEventListener('click', () => { goTo(i); setPaused(true); });
          dotsBox.appendChild(b);
        });
        dotsBox.hidden = cards.length < 2 || !scrollable();
      }
      // Pas de bouton pause s'il n'y a rien à faire défiler
      if (play) play.hidden = !scrollable();
      if (prev) prev.hidden = !scrollable();
      if (next) next.hidden = !scrollable();
      update();
    };

    if (prev) prev.addEventListener('click', () => { goTo(current - 1); setPaused(true); });
    if (next) next.addEventListener('click', () => { goTo(current + 1); setPaused(true); });
    if (play) play.addEventListener('click', () => setPaused(!userPaused));

    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + 1); setPaused(true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current - 1); setPaused(true); }
    });

    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    track.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') setPaused(true); });

    // Pause au survol et quand le focus est dans le carrousel
    root.addEventListener('mouseenter', () => { hovering = true; stop(); });
    root.addEventListener('mouseleave', () => { hovering = false; start(); });
    root.addEventListener('focusin', () => { hovering = true; stop(); });
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) { hovering = false; start(); } });

    // Ne tourne que lorsque la section est à l'écran
    if ('IntersectionObserver' in window) {
      const carouselObserver = new IntersectionObserver((entries) => {
        onScreen = entries[0].isIntersecting;
        if (onScreen) start(); else stop();
      }, { threshold: 0.3 });
      carouselObserver.observe(root);
    }

    // Le filtre reconstruit les points et revient au début
    document.addEventListener('cards:filtered', () => { track.scrollTo({ left: 0 }); buildDots(); start(); });
    window.addEventListener('resize', buildDots);

    setPaused(userPaused);
    buildDots();
  }

  /* ------------------------------------------------------------------
     10. Effet 3D léger sur les cartes (souris uniquement)
     ------------------------------------------------------------------ */
  function initTilt() {
    if (reduceMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    $$('.card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.classList.add('tilting');
        card.style.transform = 'translateY(-4px) rotateX(' + (-y * 6).toFixed(2) + 'deg) rotateY(' + (x * 8).toFixed(2) + 'deg)';
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('tilting');
        card.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------
     11. Défilé continu des centres d'intérêt
     La liste est dupliquée (copies masquées aux lecteurs d'écran)
     pour une boucle sans à-coup.
     ------------------------------------------------------------------ */
  function initMarquee() {
    const box = $('#marquee');
    if (!box || reduceMotion) return;
    const list = $('.marquee__track', box);
    const originals = $$('li', list);
    const addCopy = () => originals.forEach((li) => {
      const copy = li.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      list.appendChild(copy);
    });
    // Une série doit couvrir au moins la largeur de l'écran
    let guard = 0;
    while (list.scrollWidth < box.clientWidth && guard++ < 10) addCopy();
    // Puis on double le tout : l'animation recule de 50 %
    $$('li', list).forEach((li) => {
      const copy = li.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      list.appendChild(copy);
    });
    box.classList.add('is-running');
  }

  /* ------------------------------------------------------------------
     12. Effets liés au défilement : barre de progression,
     frise qui se remplit, léger parallaxe de la photo
     ------------------------------------------------------------------ */
  function initScrollEffects() {
    const bar = $('#progress-bar');
    const tl = $('#timeline');
    const photo = $('.hero .frame img');
    const campus = $('#campus');
    let ticking = false;

    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.setProperty('--p', max > 0 ? (window.scrollY / max).toFixed(4) : '0');

      if (tl) {
        const r = tl.getBoundingClientRect();
        const p = (window.innerHeight * 0.7 - r.top) / r.height;
        tl.style.setProperty('--tp', Math.max(0, Math.min(1, p)).toFixed(3));
      }

      // Campus : progression de 0 à 1 pendant que la scène reste collée à l'écran
      if (campus && !reduceMotion) {
        const r = campus.getBoundingClientRect();
        const k = (window.innerHeight - r.top) / r.height;
        campus.style.setProperty('--k', Math.max(0, Math.min(1, k)).toFixed(4));
      }

      if (photo && !reduceMotion && window.scrollY < window.innerHeight * 1.2) {
        photo.style.setProperty('--py', (window.scrollY * 0.08).toFixed(1) + 'px');
      }
      ticking = false;
    };

    window.addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // Lancement
  initMenu();
  initActiveLink();
  initScrollUi();
  initReveal();
  initFilters();
  initForm();
  initTypewriter();
  initYear();
  initCarousel();
  initTilt();
  initMarquee();
  initScrollEffects();
})();
