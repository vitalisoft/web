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
  }

  const chosen = document.getElementById('chosen-package');
  document.querySelectorAll('[data-package]').forEach((link) => {
    link.addEventListener('click', () => {
      if (!chosen) return;
      chosen.hidden = false;
      chosen.textContent = 'Выбран пакет: ' + link.dataset.package;
    });
  });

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
