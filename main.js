(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);

    /* ---------- ПРЕЛОАДЕР (один раз за сессию) ---------- */
    (function initPreloader() {
        const preloader = $('preloader');
        if (!preloader) return;

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const alreadyShown = sessionStorage.getItem('yaha_preloader_shown') === '1';

        if (alreadyShown) {
            preloader.style.display = 'none';
            document.body.classList.add('is-loaded');
            return;
        }

        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            sessionStorage.setItem('yaha_preloader_shown', '1');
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
                window.scrollTo({ top, behavior: 'smooth' });
            });
        });
    })();

    /* ---------- REVEAL ---------- */
    (function initReveal() {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
        let lastFocused = null;

        const open = (card) => {
            const img = card.querySelector('img');
            const title = card.dataset.title || '';
            const year = card.dataset.year || '';
            if (!img) return;
            lastFocused = document.activeElement;
            imgEl.src = img.src;
            imgEl.alt = img.alt;
            titleEl.textContent = title;
            yearEl.textContent = year;
            lightbox.hidden = false;
            lightbox.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            requestAnimationFrame(() => lightbox.classList.add('is-open'));
            closeBtn.focus();
        };

        const close = () => {
            lightbox.classList.remove('is-open');
            lightbox.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            setTimeout(() => { lightbox.hidden = true; }, 300);
            if (lastFocused && typeof lastFocused.focus === 'function') {
                lastFocused.focus();
            }
        };

        cards.forEach(card => {
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.setAttribute('aria-label', `Открыть релиз: ${card.dataset.title || ''}`);
            card.addEventListener('click', () => open(card));
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    open(card);
                }
            });
        });

        closeBtn.addEventListener('click', close);
        backdrop.addEventListener('click', close);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !lightbox.hidden) close();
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
                    card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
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

        window.addEventListener('resize', buildDots);
        buildDots();
        updateActive();
    })();

    /* ---------- ОБЛОЖКА РЕЛИЗА (listen.html) ---------- */
    (function initReleaseCover() {
        const cover = document.getElementById('releaseCover');
        if (!cover) return;

        cover.setAttribute('role', 'button');
        cover.setAttribute('tabindex', '0');
        cover.setAttribute('aria-label', 'Показать обложку релиза');

        const toggle = () => cover.classList.toggle('is-revealed');
        cover.addEventListener('click', toggle);
        cover.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggle();
            }
        });
    })();

    /* ---------- ЗАМОК: ЗАСТАВКА ПЕРЕД ТАЙНИКОМ ---------- */
    (function initLockOverlay() {
        const overlay = $('lockOverlay');
        if (!overlay) return;

        const triggers = document.querySelectorAll('[data-lock]');
        if (!triggers.length) return;

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const SESSION_KEY = 'yaha_lock_shown';

        let isAnimating = false;
        let targetHref = null;

        const alreadyShown = () => {
            try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) { return false; }
        };
        const markShown = () => {
            try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (e) {}
        };

        const openOverlay = () => {
            overlay.hidden = false;
            overlay.setAttribute('aria-hidden', 'false');
            document.body.classList.add('lock-active');
            requestAnimationFrame(() => overlay.classList.add('is-open'));
        };
        const closeOverlay = () => {
            overlay.classList.remove('is-open');
            overlay.classList.remove('is-unlocked');
            overlay.classList.remove('is-flashing');
            document.body.classList.remove('lock-active');
            setTimeout(() => {
                overlay.hidden = true;
                overlay.setAttribute('aria-hidden', 'true');
            }, 700);
        };

        const goToTarget = () => {
            if (targetHref) window.location.href = targetHref;
        };

        const playUnlock = () => {
            if (isAnimating) return;
            isAnimating = true;

            if (reduce) {
                markShown();
                setTimeout(goToTarget, 200);
                return;
            }

            setTimeout(() => {
                overlay.classList.add('is-unlocked');
            }, 500);

            setTimeout(() => {
                overlay.classList.add('is-flashing');
            }, 1100);

            setTimeout(() => {
                markShown();
                closeOverlay();
                setTimeout(goToTarget, 300);
            }, 1600);
        };

        triggers.forEach(el => {
            el.addEventListener('click', (e) => {
                const href = el.getAttribute('href');
                if (!href) return;

                if (alreadyShown()) {
                    return;
                }

                e.preventDefault();
                targetHref = href;

                if (!overlay.hidden) return;

                openOverlay();
                playUnlock();
            });
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !overlay.hidden && !isAnimating) {
                closeOverlay();
                targetHref = null;
            }
        });
    })();
})();