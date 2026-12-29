/* APEX Detailing & Service — общий скрипт всех страниц (Vanilla ES6+). */
(() => {
  'use strict';

  /* ===== НАСТРОЙКИ ПОД КЛИЕНТА — менять здесь ===== */
  const CONFIG = {
    telegram: 'username',          // имя пользователя Telegram без @
    phone: '+73910000000'          // телефон для ссылки tel:
  };

  const PRICES = {
    classes: { sedan: 'Седан', crossover: 'Кроссовер', suv: 'Внедорожник' },
    services: {
      polish:   { name: 'Полировка кузова',       sedan: 12000, crossover: 14000, suv: 17000 },
      ceramic:  { name: 'Керамическое покрытие',  sedan: 22000, crossover: 26000, suv: 31000 },
      cleaning: { name: 'Химчистка салона',       sedan: 9000,  crossover: 11000, suv: 13000 },
      film:     { name: 'Бронеплёнка, зоны риска', sedan: 45000, crossover: 52000, suv: 60000 }
    }
  };

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const money = n => n.toLocaleString('ru-RU') + ' ₽';
  const tgLink = text => `https://t.me/${CONFIG.telegram}?text=${encodeURIComponent(text)}`;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== Тема ===== */
  const themeBtn = $('#themeToggle');
  const applyTheme = theme => {
    document.documentElement.dataset.theme = theme;
    themeBtn?.setAttribute('aria-label', theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему');
    $('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#F5F4F1' : '#0B0F19');
  };
  applyTheme(document.documentElement.dataset.theme || 'dark');
  themeBtn?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try { localStorage.setItem('apex-theme', next); } catch (e) { /* хранилище недоступно */ }
  });

  /* ===== Бургер-меню ===== */
  const burger = $('#burger');
  const nav = $('#nav');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  };
  burger?.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  nav?.addEventListener('click', e => { if (e.target.closest('a, button')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav?.classList.contains('open')) { setMenu(false); burger.focus(); } });
  document.addEventListener('click', e => { if (nav?.classList.contains('open') && !e.target.closest('.header')) setMenu(false); });

  /* ===== Копирование ===== */
  const copyText = async text => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const area = document.createElement('textarea');
      area.value = text;
      (document.querySelector('dialog[open]') || document.body).append(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      area.remove();
      return ok;
    }
  };

  /* ===== Всплывающее уведомление ===== */
  let toastTimer;
  const showToast = text => {
    $('.toast')?.remove();
    clearTimeout(toastTimer);
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML = `<strong>✅ Заявка сформирована</strong>
      <span class="muted">Это демо: данные никуда не отправлены. Передайте заявку в мессенджер или позвоните.</span>
      <div class="row">
        <a class="btn btn-primary btn-sm" target="_blank" rel="noopener">Открыть в Telegram</a>
        <button type="button" class="btn btn-ghost btn-sm" data-copy>Скопировать</button>
        <button type="button" class="btn btn-ghost btn-sm" data-close>Закрыть</button>
      </div>`;
    $('a', toast).href = tgLink(text);
    $('[data-copy]', toast).addEventListener('click', async e => {
      e.target.textContent = (await copyText(text)) ? 'Скопировано' : 'Не удалось';
    });
    $('[data-close]', toast).addEventListener('click', () => toast.remove());
    document.body.append(toast);
    toastTimer = setTimeout(() => toast.remove(), 20000);
  };

  /* ===== Валидация и отправка форм записи ===== */
  const localISO = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const rules = {
    name: v => v.length >= 2 ? '' : 'Введите имя (не короче 2 букв)',
    car: v => v.length >= 2 ? '' : 'Укажите марку и модель',
    service: v => v ? '' : 'Выберите услугу',
    date: v => !v ? 'Выберите дату' : v < localISO(new Date()) ? 'Эта дата уже прошла' : '',
    phone: v => !v || v.replace(/\D/g, '').length >= 10 ? '' : 'Проверьте номер: нужно 10–11 цифр'
  };
  const checkField = input => {
    const rule = rules[input.name];
    if (!rule) return true;
    const message = rule(input.value.trim());
    input.setAttribute('aria-invalid', String(Boolean(message)));
    $('.error', input.closest('.field')).textContent = message;
    return !message;
  };
  const initForm = form => {
    const date = form.elements.date;
    date.min = localISO(new Date());
    form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') checkField(e.target); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const fields = $$('input, select', form);
      const invalid = fields.filter(f => !checkField(f));
      if (invalid.length) { invalid[0].focus(); return; }
      const v = Object.fromEntries(new FormData(form));
      const text = [
        'Здравствуйте! Хочу записаться в APEX.',
        `Имя: ${v.name.trim()}`,
        v.phone?.trim() ? `Телефон: ${v.phone.trim()}` : '',
        `Авто: ${v.car.trim()}`,
        `Услуга: ${v.service}`,
        `Дата: ${v.date.split('-').reverse().join('.')}`
      ].filter(Boolean).join('\n');
      form.reset();
      form.closest('dialog')?.close();
      showToast(text);
    });
  };

  /* ===== Модальное окно записи ===== */
  const modal = $('#bookModal');
  const setService = (select, value) => {
    if (!value) return;
    if (![...select.options].some(o => o.value === value)) select.add(new Option(value, value));
    select.value = value;
  };
  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-book]');
    if (!trigger || !modal) return;
    e.preventDefault();
    const form = $('form', modal);
    form.reset();
    $$('[aria-invalid]', form).forEach(f => f.removeAttribute('aria-invalid'));
    $$('.error', form).forEach(el => { el.textContent = ''; });
    setService(form.elements.service, trigger.dataset.book);
    modal.showModal();
    document.body.classList.add('no-scroll');
  });
  modal?.addEventListener('close', () => document.body.classList.remove('no-scroll'));
  modal?.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-close]')) modal.close(); });
  $$('form[data-booking]').forEach(initForm);

  /* ===== Калькулятор ===== */
  const calc = $('#calc');
  if (calc) {
    let message = '';
    const update = () => {
      const cls = calc.elements.carClass.value;
      const chosen = $$('input[name="service"]:checked', calc).map(i => PRICES.services[i.value]);
      $$('[data-price]', calc).forEach(el => { el.textContent = money(PRICES.services[el.dataset.price][cls]); });
      const total = chosen.reduce((sum, s) => sum + s[cls], 0);
      $('#total').textContent = money(total);
      $('#calcList').innerHTML = chosen.length
        ? chosen.map(s => `<li><span>${s.name}</span><span>${money(s[cls])}</span></li>`).join('')
        : '<li><span class="muted">Отметьте хотя бы одну услугу</span></li>';
      message = [
        'Здравствуйте! Хочу записаться по расчёту с сайта APEX.',
        `Класс авто: ${PRICES.classes[cls]}`,
        ...chosen.map(s => `• ${s.name} — ${money(s[cls])}`),
        `Итого: ${money(total)}`
      ].join('\n');
      const link = $('#sendTg');
      const off = !chosen.length;
      if (off) link.removeAttribute('href'); else link.href = tgLink(message);
      link.setAttribute('aria-disabled', String(off));
      link.style.opacity = off ? '.45' : '';
      $('#copyCalc').disabled = off;
    };
    calc.addEventListener('change', update);
    calc.addEventListener('submit', e => e.preventDefault());
    $('#copyCalc').addEventListener('click', async e => {
      const button = e.currentTarget;
      button.textContent = (await copyText(message)) ? 'Расчёт скопирован' : 'Не удалось скопировать';
      setTimeout(() => { button.textContent = 'Скопировать расчёт'; }, 2500);
    });
    update();
  }

  /* ===== Фильтры (услуги и портфолио) ===== */
  $$('[data-filters]').forEach(bar => {
    const items = $$(bar.dataset.filters);
    const apply = (key, updateHash) => {
      const button = $(`[data-filter="${key}"]`, bar);
      if (!button) return;
      $$('[data-filter]', bar).forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      items.forEach(item => {
        item.hidden = !(key === 'all' || item.dataset.cat.split(' ').includes(key));
        if (!item.hidden) item.classList.add('visible');
      });
      if (updateHash) history.replaceState(null, '', key === 'all' ? location.pathname + location.search : '#' + key);
    };
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-filter]');
      if (b) apply(b.dataset.filter, true);
    });
    const fromHash = () => { if (location.hash) apply(location.hash.slice(1), false); };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  });

  /* ===== SVG-визуализации автомобиля ===== */
  let uid = 0;
  const BODIES = {
    sedan: {
      body: 'M22 150 Q20 126 48 118 L92 108 Q134 70 192 66 Q250 64 296 104 L352 114 Q382 120 380 148 L372 160 L342 160 A34 34 0 0 0 274 160 L134 160 A34 34 0 0 0 66 160 L34 160 Z',
      glass: 'M108 106 Q142 77 188 74 L188 106 Z M198 74 Q244 74 276 106 L198 106 Z'
    },
    crossover: {
      body: 'M22 150 Q18 118 50 110 L90 102 Q122 60 180 56 L268 58 Q308 62 336 100 L362 108 Q384 116 380 150 L372 160 L342 160 A34 34 0 0 0 274 160 L134 160 A34 34 0 0 0 66 160 L34 160 Z',
      glass: 'M108 100 Q134 68 180 65 L190 65 L190 100 Z M200 65 L264 66 Q292 70 314 100 L200 100 Z'
    },
    suv: {
      body: 'M22 150 L24 112 Q28 102 52 100 L102 94 L130 50 Q136 44 150 44 L338 46 Q356 48 362 66 L374 104 Q382 112 380 150 L372 160 L342 160 A34 34 0 0 0 274 160 L134 160 A34 34 0 0 0 66 160 L34 160 Z',
      glass: 'M118 94 L140 55 L200 55 L200 94 Z M210 55 L272 55 L272 94 L210 94 Z M282 55 L338 56 Q346 58 350 68 L358 94 L282 94 Z'
    }
  };

  const wheel = (x, dirty, id) => `
    <circle cx="${x}" cy="162" r="29" fill="#07080c"/>
    <circle cx="${x}" cy="162" r="19" fill="url(#${id}-rim)" opacity="${dirty ? .45 : 1}"/>
    <path d="M${x} 145v34M${x - 17} 162h34M${x - 12} 150l24 24M${x + 12} 150l-24 24" stroke="#1b1f2a" stroke-width="3.5"/>
    <circle cx="${x}" cy="162" r="5" fill="#F59E0B" opacity="${dirty ? .4 : 1}"/>`;

  const carSVG = ({ type = 'sedan', paint = '#27324a', state = 'after' }) => {
    const id = 'c' + (++uid);
    const shape = BODIES[type];
    const dull = state !== 'after';
    const defs = `
      <linearGradient id="${id}-bg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#171e30"/><stop offset=".72" stop-color="#0d111d"/><stop offset=".73" stop-color="#151a28"/><stop offset="1" stop-color="#080a11"/></linearGradient>
      <linearGradient id="${id}-paint" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="${dull ? .08 : .7}"/><stop offset=".34" stop-color="${paint}"/><stop offset=".62" stop-color="${paint}"/><stop offset=".66" stop-color="#fff" stop-opacity="${dull ? .02 : .32}"/><stop offset=".72" stop-color="${paint}"/><stop offset="1" stop-color="#05070c"/></linearGradient>
      <radialGradient id="${id}-rim"><stop stop-color="#e8ecf4"/><stop offset="1" stop-color="#6b7389"/></radialGradient>
      <radialGradient id="${id}-spot"><stop stop-color="#F59E0B" stop-opacity="${dull ? 0 : .3}"/><stop offset="1" stop-color="#F59E0B" stop-opacity="0"/></radialGradient>
      <clipPath id="${id}-clip"><path d="${shape.body}"/></clipPath>`;

    let damage = '';
    if (dull) {
      const rnd = seed => ((Math.sin(seed * 91.7) * 43758.5) % 1 + 1) % 1;
      const scratches = Array.from({ length: 38 }, (_, i) => {
        const x = 30 + rnd(i + 1) * 335, y = 68 + rnd(i + 50) * 86, len = 6 + rnd(i + 99) * 24;
        return `M${x.toFixed(1)} ${y.toFixed(1)}q${(len / 2).toFixed(1)} ${(rnd(i + 7) * 8 - 4).toFixed(1)} ${len.toFixed(1)} ${(rnd(i + 3) * 10 - 5).toFixed(1)}`;
      }).join('');
      const chips = Array.from({ length: 46 }, (_, i) =>
        `<circle cx="${(26 + rnd(i + 200) * 130).toFixed(1)}" cy="${(108 + rnd(i + 300) * 50).toFixed(1)}" r="${(.6 + rnd(i + 400) * 1.6).toFixed(1)}"/>`).join('');
      damage = `<g clip-path="url(#${id}-clip)">
        <rect width="400" height="200" fill="#8d8a80" opacity=".34"/>
        <path d="${scratches}" stroke="#e4e2da" stroke-width=".8" fill="none" opacity=".6"/>
        <g fill="#d6cfbd" opacity=".7">${chips}</g>
        <ellipse cx="190" cy="168" rx="180" ry="26" fill="#6b5436" opacity=".55"/>
      </g>`;
    }
    const gloss = dull ? '' : `<g clip-path="url(#${id}-clip)">
        <path d="M120 40l46 0-70 130-46 0z M188 40l14 0-70 130-14 0z" fill="#fff" opacity=".13"/>
        <path d="M24 124 Q200 108 378 122" stroke="#fff" stroke-width="2" fill="none" opacity=".55"/>
      </g>
      <g fill="#fff"><path d="M98 100l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/><path d="M322 96l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M238 52l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>`;

    return `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>
      <rect width="400" height="220" fill="url(#${id}-bg)"/>
      <path d="M40 18h120M240 18h120" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>
      <ellipse cx="200" cy="100" rx="210" ry="110" fill="url(#${id}-spot)"/>
      <g transform="translate(0 8)">
        <ellipse cx="202" cy="190" rx="185" ry="9" fill="#000" opacity=".65"/>
        <path d="${shape.body}" fill="${paint}"/>
        <path d="${shape.body}" fill="url(#${id}-paint)"/>
        <path d="${shape.glass}" fill="${dull ? '#59606c' : '#0b1424'}" stroke="#aab3c6" stroke-opacity=".5"/>
        ${damage}${gloss}
        <path d="M28 126l24-4 0 9-24 3z" fill="${dull ? '#8d8a7c' : '#fff3c4'}"/>
        <path d="M378 122l-16 0 2 12 15 0z" fill="#c8362f" opacity="${dull ? .55 : 1}"/>
        ${wheel(100, dull, id)}${wheel(308, dull, id)}
      </g></svg>`;
  };

  /* Салон: сиденья и пол — для кейсов по химчистке и шумоизоляции */
  const cabinSVG = ({ state = 'after' }) => {
    const dirty = state !== 'after';
    const id = 'i' + (++uid);
    const seat = x => `<g transform="translate(${x} 0)">
      <rect x="22" y="16" width="56" height="30" rx="12" fill="url(#${id}-l)"/>
      <path d="M38 46v10M62 46v10" stroke="#777f8f" stroke-width="5"/>
      <path d="M6 66Q10 52 28 52h44q18 0 22 14l6 88H0z" fill="url(#${id}-l)"/>
      <path d="M26 62v86M74 62v86" stroke="${dirty ? '#5d5548' : '#F59E0B'}" stroke-width="1.5" stroke-dasharray="4 4"/>
      <rect x="-6" y="150" width="112" height="34" rx="14" fill="url(#${id}-l)"/></g>`;
    const stains = dirty ? `<g fill="#3d2c17" opacity=".62">
      <ellipse cx="100" cy="108" rx="20" ry="14"/><ellipse cx="122" cy="164" rx="28" ry="11"/><ellipse cx="290" cy="90" rx="13" ry="21"/><ellipse cx="262" cy="170" rx="30" ry="9"/><ellipse cx="205" cy="198" rx="40" ry="10"/></g>
      <g fill="#c9bda0" opacity=".65">${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 67) % 397}" cy="${40 + (i * 43) % 170}" r="${1 + i % 3 * .6}"/>`).join('')}</g>` :
      `<path d="M82 66q18-10 40-4M264 66q18-10 40-4" stroke="#fff" stroke-width="3" fill="none" opacity=".4"/>
       <g fill="#fff"><path d="M148 48l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/><path d="M330 130l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g>`;
    return `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="${id}-l" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${dirty ? '#6a6458' : '#7a4a2b'}"/><stop offset=".5" stop-color="${dirty ? '#4b463d' : '#4a2a19'}"/><stop offset="1" stop-color="${dirty ? '#39352e' : '#2a170e'}"/></linearGradient></defs>
      <rect width="400" height="220" fill="${dirty ? '#1c1b18' : '#10151f'}"/>
      <path d="M20 14h360v70H20z" fill="${dirty ? '#3a3a35' : '#233452'}" opacity=".6"/>
      <rect y="184" width="400" height="36" fill="${dirty ? '#2c261d' : '#080a10'}"/>
      ${seat(62)}${seat(238)}
      <rect x="184" y="132" width="32" height="56" rx="8" fill="#171b26" stroke="#596070"/>
      ${stains}</svg>`;
  };

  /* ===== Сравнение «До / После» ===== */
  $$('.compare').forEach(box => {
    const { kind = 'body', type, paint } = box.dataset;
    const draw = state => kind === 'cabin' ? cabinSVG({ state }) : carSVG({ type, paint, state });
    box.innerHTML = `<div class="layer after">${draw('after')}</div>
      <div class="layer before">${draw('before')}</div>
      <span class="label label-before">ДО</span><span class="label label-after">ПОСЛЕ</span>
      <div class="handle"></div>
      <input type="range" min="0" max="100" value="50" aria-label="Сравнение до и после: ${box.dataset.title}">`;
    $('input', box).addEventListener('input', e => box.style.setProperty('--pos', e.target.value + '%'));
  });

  /* ===== Визуализация в Hero ===== */
  const stage = $('#heroStage');
  if (stage) {
    const modes = {
      before: ['Матовый лак, паутинка царапин и дорожный налёт: так машина часто приезжает к нам.', 'before'],
      after: ['Полировка и керамика: глубокий цвет, зеркальные отражения, вода скатывается каплями.', 'after']
    };
    const show = key => {
      stage.innerHTML = carSVG({ type: 'sedan', paint: '#1f3b73', state: modes[key][1] });
      $('#modeText').textContent = modes[key][0];
      $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === key)));
    };
    $$('[data-mode]').forEach(b => b.addEventListener('click', () => show(b.dataset.mode)));
    show('after');
  }

  /* ===== Слайдер отзывов ===== */
  $$('[data-slide]').forEach(button => button.addEventListener('click', () => {
    const track = $('.reviews');
    const step = track.firstElementChild.getBoundingClientRect().width + 16;
    track.scrollBy({ left: step * Number(button.dataset.slide), behavior: reduced ? 'auto' : 'smooth' });
  }));

  /* ===== Scroll Reveal и счётчики ===== */
  const reveals = $$('.reveal');
  const counters = $$('[data-count]');
  const format = (el, n) => (el.dataset.prefix || '') + n.toLocaleString('ru-RU') + (el.dataset.suffix || '');
  const animate = el => {
    const target = Number(el.dataset.count);
    if (reduced) { el.textContent = format(el, target); return; }
    let start;
    const tick = now => {
      start ??= now;
      const p = Math.min((now - start) / 1500, 1);
      el.textContent = format(el, Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const observe = (elements, action, options) => {
      const io = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        action(entry.target);
        io.unobserve(entry.target);
      }), options);
      elements.forEach(el => io.observe(el));
    };
    observe(reveals, el => el.classList.add('visible'), { threshold: .08 });
    observe(counters, animate, { threshold: .6 });
  } else {
    reveals.forEach(el => el.classList.add('visible'));
  }

  /* ===== Ссылки из настроек ===== */
  $$('[data-tg]').forEach(a => { a.href = `https://t.me/${CONFIG.telegram}`; });
  $$('[data-tel]').forEach(a => { a.href = `tel:${CONFIG.phone}`; });
})();
