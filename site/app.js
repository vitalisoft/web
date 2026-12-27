(function () {
  const menuButton = document.querySelector('.nav-toggle');
  const menu = document.getElementById('nav');
  if (menuButton && menu) {
    const closeMenu = () => {
      menu.classList.remove('is-open');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Открыть меню');
    };
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') !== 'true';
      menu.classList.toggle('is-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    });
    menu.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        closeMenu();
        menuButton.focus();
      }
    });
    document.documentElement.classList.add('nav-ready');
  }

  const chosen = document.getElementById('chosen-package');
  const packageNames = new Map([
    ['landing-page', 'Лендинг'],
    ['site-up-to-10', 'Сайт до 10 страниц'],
    ['site-11-20', 'Сайт на 11–20 страниц']
  ]);
  const selectedPackage = packageNames.get(new URLSearchParams(window.location.search).get('package'));
  if (chosen && selectedPackage) {
    chosen.hidden = false;
    chosen.textContent = 'Выбран пакет: ' + selectedPackage;
  }

  const animatedBlocks = document.querySelectorAll('.why__chips, .hero-art, .why__badge');
  if (animatedBlocks.length && 'IntersectionObserver' in window) {
    const visibleBlocks = new Set();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const surfaces = new Map([...animatedBlocks].map(block => [block, block.closest('.art') || block]));
    let pointerBlock = null;
    let pointerX = 0;
    let pointerY = 0;
    let parallaxFrame = 0;
    const clamp = value => Math.max(-1, Math.min(1, value));
    const updateParallax = () => {
      parallaxFrame = 0;
      const updates = [];
      surfaces.forEach((surface, block) => {
        let x = 0;
        let y = 0;
        if (visibleBlocks.has(block) && !document.hidden && !reducedMotion.matches) {
          const rect = surface.getBoundingClientRect();
          y = clamp((window.innerHeight / 2 - rect.top - rect.height / 2) / window.innerHeight) * 14;
          if (pointerBlock === block) {
            x = clamp((pointerX - rect.left) / rect.width * 2 - 1) * 10;
            y += clamp((pointerY - rect.top) / rect.height * 2 - 1) * 8;
          }
        }
        updates.push({surface, x, y});
      });
      updates.forEach(({surface, x, y}) => {
        surface.style.setProperty('--parallax-x', x.toFixed(2) + 'px');
        surface.style.setProperty('--parallax-y', y.toFixed(2) + 'px');
      });
    };
    const scheduleParallax = () => {
      if (!parallaxFrame && visibleBlocks.size && !document.hidden && !reducedMotion.matches) {
        parallaxFrame = requestAnimationFrame(updateParallax);
      }
    };
    const updateMotion = () => {
      const enabled = !document.hidden && !reducedMotion.matches;
      animatedBlocks.forEach(block => block.classList.toggle('is-animating', visibleBlocks.has(block) && enabled));
      if (!enabled || !visibleBlocks.size) {
        pointerBlock = null;
        cancelAnimationFrame(parallaxFrame);
        updateParallax();
      } else scheduleParallax();
    };
    surfaces.forEach((surface, block) => {
      surface.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse') return;
        pointerBlock = block;
        pointerX = event.clientX;
        pointerY = event.clientY;
        scheduleParallax();
      }, {passive: true});
      surface.addEventListener('pointerleave', () => {
        pointerBlock = null;
        scheduleParallax();
      });
    });
    window.addEventListener('scroll', scheduleParallax, {passive: true});
    window.addEventListener('resize', scheduleParallax);
    reducedMotion.addEventListener('change', updateMotion);
    const motionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) visibleBlocks.add(entry.target);
        else visibleBlocks.delete(entry.target);
      });
      updateMotion();
    });
    const observeMotion = () => animatedBlocks.forEach(block => motionObserver.observe(block));
    if (document.readyState === 'complete') observeMotion();
    else window.addEventListener('load', observeMotion, {once: true});
    document.addEventListener('visibilitychange', updateMotion);
  }

  const pointMotion = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  document.querySelectorAll('.why__points li').forEach(point => {
    const icon = point.querySelector('.why__ok');
    if (!icon) return;
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    const updateIcon = () => {
      frame = 0;
      if (!pointMotion.matches) return;
      const rect = point.getBoundingClientRect();
      const x = Math.max(-5, Math.min(5, ((pointerX - rect.left) / rect.width * 2 - 1) * 5));
      const y = Math.max(-5, Math.min(5, ((pointerY - rect.top) / rect.height * 2 - 1) * 5));
      icon.style.setProperty('--icon-x', x.toFixed(2) + 'px');
      icon.style.setProperty('--icon-y', y.toFixed(2) + 'px');
    };
    const resetIcon = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      icon.style.removeProperty('--icon-x');
      icon.style.removeProperty('--icon-y');
    };
    point.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !pointMotion.matches) return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!frame) frame = requestAnimationFrame(updateIcon);
    }, {passive: true});
    point.addEventListener('pointerleave', resetIcon);
    pointMotion.addEventListener('change', resetIcon);
  });

  const stages = document.querySelectorAll('#process .stage');
  if (stages.length && 'IntersectionObserver' in window) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const revealObserver = new IntersectionObserver(entries => {
      let order = 0;
      entries.forEach(entry => {
        if (!entry.isIntersecting || reducedMotion.matches) return;
        entry.target.style.setProperty('--reveal-delay', order++ * 120 + 'ms');
        entry.target.classList.add('is-revealed');
        revealObserver.unobserve(entry.target);
      });
    }, {threshold: .12, rootMargin: '0px 0px -24px 0px'});
    const prepareReveals = () => {
      if (reducedMotion.matches) {
        revealObserver.disconnect();
        stages.forEach(stage => {
          stage.classList.remove('reveal-ready');
          stage.classList.add('is-revealed');
        });
        return;
      }
      stages.forEach(stage => {
        if (stage.classList.contains('is-revealed')) return;
        stage.classList.add('reveal-ready');
        revealObserver.observe(stage);
      });
    };
    document.getElementById('process').addEventListener('animationend', event => {
      if (event.animationName !== 'stage-number-pop') return;
      const stage = event.target.closest('.stage');
      if (stage) stage.classList.remove('reveal-ready');
    });
    reducedMotion.addEventListener('change', prepareReveals);
    prepareReveals();
  }

  const track = document.querySelector('.certs__track');
  if (track) {
    const prev = document.querySelector('.certs__btn[data-dir="-1"]');
    const next = document.querySelector('.certs__btn[data-dir="1"]');
    const dotsBox = document.querySelector('.certs__dots');
    const slides = [...track.querySelectorAll('.cert')];
    const dots = slides.map((_, index) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'certs__dot';
      dot.setAttribute('aria-label', 'Сертификат ' + (index + 1));
      dot.addEventListener('click', () => track.scrollTo({left: index * stepWidth(), behavior: motion()}));
      dotsBox.appendChild(dot);
      return dot;
    });
    const motion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    const stepWidth = () => slides[0].offsetWidth + parseFloat(getComputedStyle(track).gap || '24');
    const update = () => {
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      prev.disabled = track.scrollLeft <= 6;
      next.disabled = atEnd;
      const active = atEnd ? dots.length - 1 : Math.round(track.scrollLeft / stepWidth());
      dots.forEach((dot, index) => dot.setAttribute('aria-current', String(index === active)));
    };
    prev.addEventListener('click', () => track.scrollBy({left: -stepWidth(), behavior: motion()}));
    next.addEventListener('click', () => track.scrollBy({left: stepWidth(), behavior: motion()}));
    track.addEventListener('scroll', update, {passive: true});
    window.addEventListener('resize', update);
    update();
  }
})();
