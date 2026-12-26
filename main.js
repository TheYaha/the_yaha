(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- БЕЗОПАСНАЯ РАБОТА С sessionStorage ---------- */
    const storage = {
        get(key) {
            try { return sessionStorage.getItem(key); }
            catch (e) { return null; }
        },
        set(key, val) {
            try { sessionStorage.setItem(key, val); }
            catch (e) { /* приватный режим / cookies отключены */ }
        }
    };

    /* ---------- ПРЕЛОАДЕР (один раз за сессию) ---------- */
    (function initPreloader() {
        const preloader = $('preloader');
        if (!preloader) return;

        const reduce = reduceMotion();
        const alreadyShown = storage.get('yaha_preloader_shown') === '1';

        if (alreadyShown) {
            preloader.style.display = 'none';
            document.body.classList.add('is-loaded');
            return;
        }

        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            storage.set('yaha_preloader_shown', '1');
            document.body.classList.add('is-loaded');
            preloader.classList.add('is-done');
            setTimeout(() => { preloader.style.display = 'none'; }, 700);
        };

        const duration = reduce ? 300 : 1400;
        setTimeout(finish, duration);
    })();

    /* ---------- NAV ---------- */
    (function initNav() {
        const nav = $('nav');
        if (nav) {
            const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 20);
            window.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
        }

        document.querySelectorAll('[data-nav]').forEach(link => {
            link.addEventListener('click', (e) => {
                const hash = link.getAttribute('href');
                if (!hash || !hash.startsWith('#')) return;
                const target = document.querySelector(hash);
                if (!target) return;
                e.preventDefault();
                const top = target.getBoundingClientRect().top + window.scrollY - 72;
                window.scrollTo({ top, behavior: reduceMotion() ? 'auto' : 'smooth' });
            });
        });
    })();

    /* ---------- REVEAL ---------- */
    (function initReveal() {
        const reduce = reduceMotion();

        const els = document.querySelectorAll('.reveal');
        if (els.length) {
            if (reduce) {
                els.forEach(el => el.classList.add('is-visible'));
            } else {
                const io = new IntersectionObserver((entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('is-visible');
                            io.unobserve(entry.target);
                        }
                    });
                }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
                els.forEach(el => io.observe(el));
            }
        }

        const lines = document.querySelectorAll('.reveal-line');
        if (!lines.length) return;

        if (reduce) {
            lines.forEach(el => el.classList.add('is-visible'));
            return;
        }

        document.querySelectorAll('.about-text, .about-facts').forEach(group => {
            const children = group.querySelectorAll(':scope > .reveal-line');
            children.forEach((el, i) => {
                el.style.transitionDelay = (i * 120) + 'ms';
            });
        });

        const ioLines = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    ioLines.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });

        lines.forEach(el => ioLines.observe(el));
    })();

    /* ---------- РЕЛИЗЫ + LIGHTBOX ---------- */
    (function initReleases() {
        const cards = document.querySelectorAll('.release-card');
        const lightbox = $('lightbox');
        if (!cards.length || !lightbox) return;

        const imgEl = $('lightboxImg');
        const titleEl = $('lightboxTitle');
        const yearEl = $('lightboxYear');
        const closeBtn = $('lightboxClose');
        const backdrop = $('lightboxBackdrop');
        const content = lightbox.querySelector('.lightbox-content');
        let lastFocused = null;
        let closeTimer = null;
        let isOpen = false;

        const getFocusable = () => {
            if (!content) return [];
            return Array.from(content.querySelectorAll(
                'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
            )).filter(el => el.offsetParent !== null);
        };

        const open = (card) => {
            const img = card.querySelector('img');
            const title = card.dataset.title || '';
            const year = card.dataset.year || '';
            if (!img) return;

            if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }

            lastFocused = document.activeElement;
            imgEl.src = img.src;
            imgEl.alt = img.alt;
            titleEl.textContent = title;
            yearEl.textContent = year;

            lightbox.hidden = false;
            lightbox.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            requestAnimationFrame(() => lightbox.classList.add('is-open'));
            isOpen = true;
            closeBtn.focus();
        };

        const close = () => {
            if (!isOpen) return;
            isOpen = false;
            lightbox.classList.remove('is-open');
            lightbox.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            closeTimer = setTimeout(() => {
                lightbox.hidden = true;
                closeTimer = null;
            }, 300);
            if (lastFocused && typeof lastFocused.focus === 'function') {
                lastFocused.focus();
            }
        };

        cards.forEach(card => {
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.setAttribute('aria-haspopup', 'dialog');
            card.setAttribute('aria-label', `Открыть релиз: ${card.dataset.title || ''}`);
            card.addEventListener('click', () => open(card));
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    open(card);
                }
            });
        });

        /* Клики по «Пути» — открывают тот же lightbox по data-id */
        const pathItems = document.querySelectorAll('.path-item--released');
        pathItems.forEach(item => {
            const id = item.dataset.release;
            if (!id) return;
            const card = Array.from(cards).find(c => c.dataset.id === id);
            if (!card) return;
            item.setAttribute('role', 'button');
            item.setAttribute('tabindex', '0');
            item.setAttribute('aria-haspopup', 'dialog');
            item.setAttribute('aria-label', `Открыть релиз: ${card.dataset.title || ''}`);
            item.addEventListener('click', () => open(card));
            item.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    open(card);
                }
            });
        });

        closeBtn.addEventListener('click', close);
        backdrop.addEventListener('click', close);

        document.addEventListener('keydown', (e) => {
            if (lightbox.hidden) return;

            if (e.key === 'Escape') {
                close();
                return;
            }

            /* Focus trap */
            if (e.key === 'Tab') {
                const focusable = getFocusable();
                if (!focusable.length) return;
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                const active = document.activeElement;

                if (e.shiftKey) {
                    if (active === first || !content.contains(active)) {
                        e.preventDefault();
                        last.focus();
                    }
                } else {
                    if (active === last || !content.contains(active)) {
                        e.preventDefault();
                        first.focus();
                    }
                }
            }
        });
    })();

    /* ---------- МОБИЛЬНЫЙ СКРОЛЛ-СНАП: ТОЧКИ ---------- */
    (function initReleaseDots() {
        const fan = $('cardsFan');
        const dotsWrap = $('releasesDots');
        if (!fan || !dotsWrap) return;

        const cards = Array.from(fan.querySelectorAll('.release-card'));
        if (!cards.length) return;

        const isMobile = () => window.matchMedia('(max-width: 900px)').matches;

        const buildDots = () => {
            dotsWrap.innerHTML = '';
            if (!isMobile()) return;
            cards.forEach((card, i) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.setAttribute('aria-label', `Перейти к релизу ${i + 1}`);
                if (i === 0) btn.classList.add('is-active');
                btn.addEventListener('click', () => {
                    card.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
                });
                dotsWrap.appendChild(btn);
            });
        };

        const updateActive = () => {
            if (!isMobile()) return;
            const center = fan.scrollLeft + fan.clientWidth / 2;
            let best = 0;
            let bestDist = Infinity;
            cards.forEach((card, i) => {
                const cardCenter = card.offsetLeft + card.offsetWidth / 2;
                const dist = Math.abs(cardCenter - center);
                if (dist < bestDist) { bestDist = dist; best = i; }
            });
            dotsWrap.querySelectorAll('button').forEach((b, i) => {
                b.classList.toggle('is-active', i === best);
            });
        };

        let ticking = false;
        fan.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => { updateActive(); ticking = false; });
        }, { passive: true });

        let resizeTimer = null;
        window.addEventListener('resize', () => {
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                buildDots();
                updateActive();
                resizeTimer = null;
            }, 150);
        });

        buildDots();
        updateActive();
    })();

    /* ---------- ОБЛОЖКА РЕЛИЗА (listen.html) ---------- */
    (function initReleaseCover() {
        const cover = $('releaseCover');
        if (!cover) return;

        const toggle = () => {
            const revealed = cover.classList.toggle('is-revealed');
            cover.setAttribute('aria-pressed', revealed ? 'true' : 'false');
        };

        cover.addEventListener('click', toggle);
        cover.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggle();
            }
        });
    })();
})();