/* Tema "Manteiga": abertura em retícula que vira amarelo + seções que sobem ao rolar */
(() => {
  /* aparelho e tamanho: html[data-aparelho=celular|tablet|pc] e html[data-tela=p|m|g|xg] */
  const H0 = document.documentElement, UA = navigator.userAgent;
  const ehTablet = /iPad|Tablet/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1) || (/Android/i.test(UA) && !/Mobi/i.test(UA));
  const ehCel = !ehTablet && (navigator.userAgentData ? navigator.userAgentData.mobile : /Mobi|iPhone|Android/i.test(UA));
  const mede = () => {
    const w = innerWidth, toque = matchMedia('(pointer: coarse)').matches;
    H0.dataset.aparelho = ehCel || (toque && w < 600) ? 'celular' : ehTablet || (toque && w < 1280) ? 'tablet' : 'pc';
    H0.dataset.tela = w < 600 ? 'p' : w < 1024 ? 'm' : w < 1440 ? 'g' : 'xg';
    H0.style.setProperty('--vh', innerHeight / 100 + 'px');
  };
  mede(); addEventListener('resize', mede, {passive: true}); addEventListener('orientationchange', mede);

  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = () => document.documentElement.classList.contains('lite');

  /* abertura: bolinhas coloridas crescem do centro e derretem no amarelo (uma vez por sessão) */
  if (!calmo && !lite() && !sessionStorage.getItem('orbe-abertura')) {
    sessionStorage.setItem('orbe-abertura', '1');
    const cv = document.createElement('canvas'); cv.id = 'abertura'; document.documentElement.append(cv);
    const cx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    const W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr; cv.style.width = '100%'; cv.style.height = '100%';
    const passo = (innerWidth < 600 ? 44 : 34) * dpr, cores = ['#ff5fa2', '#6fd3ff', '#b9f53c', '#ffb347', '#a98bff'], mx = W / 2, my = H / 2, dmax = Math.hypot(mx, my);
    const pts = [];
    for (let y = -passo; y < H + passo; y += passo * .7071) for (let x = -passo; x < W + passo; x += passo) {
      const ox = (Math.round(y / (passo * .7071)) % 2) * passo / 2; pts.push([x + ox, y, Math.hypot(x + ox - mx, y - my) / dmax, cores[(pts.length * 7) % cores.length]]);
    }
    const t0 = performance.now(), ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
    (function q(t) {
      const s = (t - t0) / 1000;
      cx.fillStyle = '#121212'; cx.fillRect(0, 0, W, H);
      for (const [x, y, d, c] of pts) {
        const a = ease((s - d * .35) / .45), b = ease((s - .45 - d * .45) / .5);
        const r = passo * (.18 * a + .62 * b); if (r <= 0) continue;
        cx.fillStyle = b > .05 ? '#ffd60a' : c; cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.fill();
      }
      cv.style.opacity = s < 1.35 ? 1 : Math.max(0, 1 - (s - 1.35) / .35);
      if (s < 1.75) requestAnimationFrame(q); else cv.remove();
    })(t0);
  }

  /* barra de cima: indicador amarelo que desliza até a aba sob o mouse e volta para a ativa */
  const barra = () => {
    const nav = document.querySelector('.top nav'); if (!nav || nav.querySelector('.ind')) return;
    const ind = document.createElement('span'); ind.className = 'ind'; nav.prepend(ind);
    const vai = el => { if (!el || matchMedia('(max-width:760px)').matches) { ind.style.opacity = 0; nav.querySelectorAll('.nl.sob').forEach(n => n.classList.remove('sob')); return; } const a = el.getBoundingClientRect(), b = nav.getBoundingClientRect(); ind.style.opacity = 1; ind.style.width = a.width + 'px'; ind.style.height = a.height + 'px'; ind.style.transform = `translate(${a.left - b.left}px,${a.top - b.top}px)`; nav.querySelectorAll('.nl').forEach(n => n.classList.toggle('sob', n === el)); };
    const ativa = () => nav.querySelector('.nl.on');
    nav.addEventListener('pointerover', e => { const n = e.target.closest('.nl'); if (n) { nav.classList.add('passando'); vai(n); } });
    nav.addEventListener('pointerleave', () => { nav.classList.remove('passando'); vai(ativa()); });
    new MutationObserver(() => { if (!nav.classList.contains('passando')) vai(ativa()); }).observe(nav, {subtree: true, attributes: true, attributeFilter: ['class']});
    addEventListener('resize', () => vai(ativa())); vai(ativa());
    [...nav.children].forEach((c, i) => c.style.setProperty('--i', i));
    let eraMini = null; const top = nav.parentElement;
    const rola = () => { const m = scrollY > 40; if (m === eraMini) return; eraMini = m; top.classList.toggle('mini', m); if (!m) top.classList.remove('aberto'); clearTimeout(top._t); top._t = setTimeout(() => vai(ativa()), 600); };
    /* ao carregar, o conteúdo sai de dentro da pokébola */
    top.classList.add('mini'); setTimeout(rola, 150);
    addEventListener('scroll', rola, {passive: true});
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', barra) : barra();

  /* site sempre na cor do tema do usuário; só o banner do Início é amarelo (CSS) */
  document.documentElement.classList.add('rolou');

  const fino = matchMedia('(pointer: fine)').matches;

  /* rolagem suave, como embaixo d'água: a roda define o alvo e a página desliza até ele */
  if (fino && !calmo) {
    let alvo = scrollY, atual = scrollY, rodando = false, eu = false;
    const rolavel = el => { for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) { const o = getComputedStyle(el).overflowY; if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 1) return true; } return false; };
    const passo = () => { atual += (alvo - atual) * .07; if (Math.abs(alvo - atual) < .5) { atual = alvo; rodando = false; } eu = true; scrollTo({top: atual, behavior: 'instant'}); if (rodando) requestAnimationFrame(passo); };
    addEventListener('wheel', e => {
      if (e.ctrlKey || e.defaultPrevented || lite() || Math.abs(e.deltaX) > Math.abs(e.deltaY) || rolavel(e.target) || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      if (!rodando) alvo = atual = scrollY;
      alvo = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, alvo + d));
      if (!rodando) { rodando = true; requestAnimationFrame(passo); }
    }, {passive: false});
    addEventListener('scroll', () => { if (eu) { eu = false; return; } if (!rodando) alvo = atual = scrollY; }, {passive: true});
  }

  /* lupa de vidro: aparece só em cima de objetos; aí o cursor some e fica um ponto */
  /* lupa só no site; na Arena (batalha) fica o cursor amarelo */
  if (fino && !/jogar\.html$/.test(location.pathname)) {
    const lupa = document.createElement('div'); lupa.id = 'lupa';
    /* filtro de zoom sutil (1.25x), um canal só: sem franja colorida no texto; a cor fica só no anel da borda (CSS) */
    (() => {
      const T = 100, N = T, c = document.createElement('canvas'); c.width = c.height = N;
      const cx = c.getContext('2d'), im = cx.createImageData(N, N), d = im.data, R = N / 2, bz = 12;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const px = x + .5 - R, py = y + .5 - R, r = Math.hypot(px, py), i = (y * N + x) * 4;
        let vx = px / R, vy = py / R;
        if (r > R - bz && r < R) { const t = (r - (R - bz)) / bz, e = 1 + .8 * t * t; vx *= e; vy *= e; }
        if (r >= R) { vx = 0; vy = 0; }
        d[i] = 128 - Math.max(-1, Math.min(1, vx)) * 127; d[i + 1] = 128 - Math.max(-1, Math.min(1, vy)) * 127; d[i + 2] = 128; d[i + 3] = 255;
      }
      cx.putImageData(im, 0, 0);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="lupaZoom" x="0" y="0" width="${T}" height="${T}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
        <feImage href="${c.toDataURL()}" x="0" y="0" width="${T}" height="${T}" preserveAspectRatio="none" result="m"/>
        <feDisplacementMap in="SourceGraphic" in2="m" scale="${T * (1 - 1 / 1.6)}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
      const poeSvg = () => document.body.insertAdjacentHTML('beforeend', svg);
      document.body ? poeSvg() : addEventListener('DOMContentLoaded', poeSvg);
    })();
    const ponto = document.createElement('div'); ponto.id = 'ponto';
    const poe = () => { document.body.append(lupa, ponto); };
    document.body ? poe() : addEventListener('DOMContentLoaded', poe);
    /* a lupa aparece só enquanto segura Shift */
    let mx = -200, my = -200, texto = false, shift = false, parado = false, dentro = false, tm = 0;
    const H = document.documentElement;
    /* o ponto cresce suave até virar a lupa (escala animada por JS: o vidro repinta a cada quadro) */
    let ls = .22, alvo = .22, anim = 0;
    const pinta = () => { lupa.style.transform = `translate(${Math.round(mx)}px,${Math.round(my)}px) scale(${ls.toFixed(3)})`; };
    const passo = () => { ls += (alvo - ls) * .14; if (Math.abs(alvo - ls) < .004) ls = alvo; lupa.style.display = alvo > .5 || ls > .25 ? 'block' : 'none'; if (ls > .32) ponto.style.setProperty('opacity', '0', 'important'); else ponto.style.removeProperty('opacity'); pinta(); anim = ls !== alvo ? requestAnimationFrame(passo) : 0; };
    const mostra = () => { const on = dentro && !lite() && !H.classList.contains('sem-lente') && !texto && (shift || parado); lupa.classList.toggle('on', on); alvo = on ? 1 : .22; if (!anim) anim = requestAnimationFrame(passo); pinta(); const sem = lite() || H.classList.contains('sem-lente'); ponto.classList.toggle('on', dentro && !texto && !sem); H.classList.toggle('lupa-on', dentro && !texto && !sem); };
    addEventListener('orbe-cfg', mostra); addEventListener('orbe-liquido', mostra);
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY; dentro = true; shift = e.shiftKey;
      texto = !!(e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'));
      ponto.style.transform = `translate(${mx}px,${my}px)`;
      mostra();
    }, {passive: true});
    addEventListener('pointerdown', () => { parado = false; clearTimeout(tm); mostra(); }, {passive: true});
    addEventListener('wheel', () => { parado = false; clearTimeout(tm); mostra(); }, {passive: true});
    addEventListener('keydown', e => { if (e.key === 'Shift' && !shift) { shift = true; mostra(); } });
    addEventListener('keyup', e => { if (e.key === 'Shift') { shift = false; mostra(); } });
    addEventListener('blur', () => { shift = false; mostra(); });
    document.addEventListener('pointerleave', () => { dentro = false; clearTimeout(tm); mostra(); });
  }

  /* seções sobem ao entrar na tela */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'}) : null;
  const marca = () => { if (!io || calmo) return; document.querySelectorAll('.sec-h,.lista>*,.tb-lista>*,.graf,.amea,.fim-grande,.grid2>*,.doc').forEach(el => { if (el.dataset.sobe) return; el.dataset.sobe = '1'; el.classList.add('sobe'); io.observe(el); }); };
  let pend = 0; new MutationObserver(() => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; marca(); }); }).observe(document.body, {childList: true, subtree: true});
  addEventListener('DOMContentLoaded', marca); marca();
})();

/* botão "Abrir a Arena": vidro líquido forte, com muita distorção e borda que separa vermelho e azul */
(() => {
  const S = 70; /* força da distorção em px */
  const monta = () => {
    const btn = document.querySelector('.arena-vidro'); if (!btn) return;
    const W = Math.round(btn.offsetWidth), Hh = Math.round(btn.offsetHeight); if (!W || !Hh || btn.dataset.tam === W + 'x' + Hh) return;
    btn.dataset.tam = W + 'x' + Hh;
    const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d'), im = g.createImageData(W, Hh), d = im.data;
    const r = Hh / 2, B = r * .95, mx = W / 2, my = Hh / 2;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const cx = Math.min(Math.max(x + .5, r), W - r), vx = x + .5 - cx, vy = y + .5 - my, dist = Math.hypot(vx, vy) || 1e-6, e = r - dist;
      let dx = -(x + .5 - mx) / W * .35, dy = -(y + .5 - my) / Hh * .35; /* lupa geral */
      if (e < B) { const a = Math.pow(1 - Math.max(e, 0) / B, 2.2); dx -= vx / dist * a * .9; dy -= vy / dist * a * .9; } /* borda dobra forte */
      const i = (y * W + x) * 4; d[i] = 128 + Math.max(-1, Math.min(1, dx)) * 127; d[i + 1] = 128 + Math.max(-1, Math.min(1, dy)) * 127; d[i + 2] = 128; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const canal = (n, s, m) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" type="matrix" values="${m} 0 0 0 1 0" result="${n}"/>`;
    const svg = `<svg id="arenaVidroSvg" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="arenaVidro" x="0" y="0" width="${W}" height="${Hh}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feImage href="${c.toDataURL()}" x="0" y="0" width="${W}" height="${Hh}" preserveAspectRatio="none" result="m"/>
      ${canal('r', S * 1.025, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0')}${canal('g', S, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0')}${canal('b', S * .975, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0')}
      <feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen" result="cor"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${S}" xChannelSelector="R" yChannelSelector="G" result="liso"/><feComposite in="cor" in2="liso" operator="arithmetic" k1="0" k2=".45" k3=".55" k4="0"/></filter></svg>`;
    document.getElementById('arenaVidroSvg')?.remove(); document.body.insertAdjacentHTML('beforeend', svg);
    btn.style.backdropFilter = btn.style.webkitBackdropFilter = 'none'; void btn.offsetWidth; btn.style.backdropFilter = btn.style.webkitBackdropFilter = '';
  };
  new MutationObserver(monta).observe(document.documentElement, {childList: true, subtree: true});
  addEventListener('resize', () => { const b = document.querySelector('.arena-vidro'); if (b) delete b.dataset.tam; monta(); });
  addEventListener('load', monta); monta();
})();

/* retícula do banner: conforme rola, os pontos crescem e sobem pelo amarelo */
(() => {
  let pend = false;
  const upd = () => { pend = false; const b = document.querySelector('.banner'); if (!b) return;
    const r = Math.min(1, Math.max(0, scrollY / Math.max(200, b.offsetHeight * .8)));
    b.style.setProperty('--rol', r.toFixed(3)); };
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(upd); } }, {passive: true});
  addEventListener('DOMContentLoaded', upd); addEventListener('hashchange', () => setTimeout(upd, 50));
})();

/* ponto do mouse: lente de vidro de verdade (refrata o fundo), não imagem parada */
(() => {
  const T = 22, c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'), im = g.createImageData(T, T), d = im.data, R = T / 2, bz = 9;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const px = x + .5 - R, py = y + .5 - R, r = Math.hypot(px, py), i = (y * T + x) * 4;
    let vx = 0, vy = 0;
    if (r > R - bz && r < R) { const t = (r - (R - bz)) / bz, e = Math.sin(t * Math.PI) * 1.0; vx = -px / r * e; vy = -py / r * e; } /* só a borda dobra; o meio fica igual */
    if (r >= R) { vx = 0; vy = 0; }
    d[i] = 128 - Math.max(-1, Math.min(1, vx)) * 127; d[i + 1] = 128 - Math.max(-1, Math.min(1, vy)) * 127; d[i + 2] = 128; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const svg = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="pontoVidro" x="0" y="0" width="${T}" height="${T}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${T}" height="${T}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${T * 1.1}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
  const poe = () => document.body.insertAdjacentHTML('beforeend', svg);
  document.body ? poe() : addEventListener('DOMContentLoaded', poe);
})();

/* botão "sair" do modo vídeo: mesma lente da lupa (zoom 1.6x + borda dobrada), no tamanho dele */
(() => {
  const T = 56, c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'), im = g.createImageData(T, T), d = im.data, R = T / 2, bz = 8;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const px = x + .5 - R, py = y + .5 - R, r = Math.hypot(px, py), i = (y * T + x) * 4;
    let vx = px / R, vy = py / R;
    if (r > R - bz && r < R) { const t = (r - (R - bz)) / bz, e = 1 + .8 * t * t; vx *= e; vy *= e; }
    if (r >= R) { vx = 0; vy = 0; }
    d[i] = 128 - Math.max(-1, Math.min(1, vx)) * 127; d[i + 1] = 128 - Math.max(-1, Math.min(1, vy)) * 127; d[i + 2] = 128; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const svg = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="sairVidro" x="0" y="0" width="${T}" height="${T}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${T}" height="${T}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${T * (1 - 1 / 1.6)}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
  const poe = () => document.body.insertAdjacentHTML('beforeend', svg);
  document.body ? poe() : addEventListener('DOMContentLoaded', poe);
})();

/* pokébola da barra: fechada (ao rolar) vira botão que abre um menu vertical com o básico */
(() => {
  const ini = () => {
    const top = document.querySelector('.top'), logo = top && top.querySelector('.logo'); if (!logo || !top.querySelector('.orb-logo')) return;
    const pc = () => matchMedia('(min-width:761px)').matches;
    const m = document.createElement('div'); m.className = 'pk-menu'; m.id = 'pk-menu'; m.hidden = true; m.setAttribute('role', 'menu');
    const itens = [...top.querySelectorAll('nav > a.nl')].map(a => `<a role="menuitem" href="${a.getAttribute('href')}" data-r="${a.dataset.r || ''}">${a.innerHTML}</a>`).join('');
    m.innerHTML = itens + '<button role="menuitem" data-cfg><i class="ti ti-settings"></i>Configurações</button>';
    top.append(m);
    const abre = v => { top.classList.toggle('aberto', v); m.hidden = !v; logo.setAttribute('aria-expanded', String(v));
      if (v) { const r = (location.hash.slice(1) || 'inicio').split('/')[0]; m.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.r === r)); } };
    logo.addEventListener('click', e => { if (!top.classList.contains('mini') || !pc()) return; e.preventDefault(); e.stopPropagation(); abre(m.hidden); });
    m.addEventListener('click', e => { if (e.target.closest('a,button')) abre(false); });
    document.addEventListener('click', e => { if (!m.hidden && !m.contains(e.target)) abre(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) abre(false); });
    new MutationObserver(() => { if (!top.classList.contains('mini') && !m.hidden) abre(false); }).observe(top, {attributes: true, attributeFilter: ['class']});
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', ini) : ini();
})();

/* engrenagem: configurações do site (alto desempenho, tema, lente do mouse, sons) */
(() => {
  const H = document.documentElement, L = localStorage;
  const temaAtual = () => L.getItem('orbe-tema') || 'auto';
  const aplicaTema = t => { if (t === 'auto') delete H.dataset.theme; else H.dataset.theme = t; L.setItem('orbe-tema', t); };
  const ini = () => {
    if (!document.querySelector('[data-cfg],#cfg-b')) return;
    const p = document.createElement('div'); p.className = 'cfg'; p.id = 'cfg'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Configurações');
    const fino = matchMedia('(pointer:fine)').matches;
    const linha = (k, t, s) => `<button class="cfg-l" role="switch" data-k="${k}"><span><b>${t}</b><small>${s}</small></span><i class="cfg-sw"></i></button>`;
    p.innerHTML = `<div class="cfg-h"><b><i class="ti ti-settings"></i>Configurações</b><button class="cfg-x" aria-label="Fechar"><i class="ti ti-x"></i></button></div>
      ${linha('desemp', 'Alto desempenho', 'Desliga o vidro líquido, a lente do mouse e as animações pesadas. Bom para notebook ou celular mais simples.')}
      <div class="cfg-t"><b>Tema</b><small>Automático segue o claro/escuro do aparelho.</small></div>
      <div class="cfg-seg" role="radiogroup" aria-label="Tema"><button role="radio" data-tema="auto"><i class="ti ti-device-desktop"></i>Automático</button><button role="radio" data-tema="light"><i class="ti ti-sun"></i>Claro</button><button role="radio" data-tema="dark"><i class="ti ti-moon"></i>Escuro</button></div>
      ${`<div class="cfg-t"><b>Idioma</b><small>O site inteiro, as habilidades do teambuilder e a tradução do chat.</small></div><div class="cfg-lang" role="radiogroup" aria-label="Idioma">${[['pt','Português'],['en','English'],['es','Español'],['fr','Français'],['de','Deutsch'],['it','Italiano'],['ja','日本語'],['ko','한국어'],['zh','中文']].map(([c,n]) => `<button role="radio" data-lang="${c}" lang="${c}" translate="no">${n}</button>`).join('')}</div>`}
      ${fino ? linha('lente', 'Lente do mouse', 'O ponto de vidro no lugar do cursor e a lupa segurando Shift.') : ''}
      ${linha('som', 'Sons dos botões', 'O “bloop” ao apertar os botões de vidro.')}
      ${document.getElementById('campo') ? `<div class="cfg-t"><b>Som da batalha</b><small>Vale para as batalhas e replays da Arena.</small></div>${linha('bmus', 'Música', 'A música do Showdown durante a batalha.')}${linha('bsfx', 'Efeitos sonoros', 'Golpes, gritos e sons da batalha.')}${linha('atimer', 'Ligar o timer sozinho', 'Liga o cronômetro do Showdown no começo de cada batalha sua.')}<label class="cfg-l cfg-vol"><span><b>Volume</b></span><input type="range" min="0" max="100" data-bvol aria-label="Volume da batalha"></label>` : ''}`;
    /* Personalização dentro das Configurações (mesmo painel do site; o Tema já fica lá em cima) */
    p.insertAdjacentHTML('beforeend', `<details class="cfg-pers"><summary class="cfg-t"><b><i class="ti ti-palette"></i> Personalização</b><small>Cor, fonte, tamanho, cantos, fundo e wallpaper.</small></summary><div class="cfg-pers-c"></div><button class="cfg-l cfg-reset" id="ps-reset"><span><b>Voltar ao padrão</b></span><i class="ti ti-restore"></i></button></details>`);
    const pers = () => { const d = p.querySelector('.cfg-pers'); if (!d || !d.open || !window.OrbePers) return; const c = d.querySelector('.cfg-pers-c'), y = p.scrollTop;
      c.innerHTML = OrbePers.secoes(); c.querySelectorAll('[data-pstema]').forEach(b => { const s = b.closest('.ps-sec'); if (s) s.remove(); }); c.querySelectorAll('.note a[data-cfg]').forEach(a => a.closest('.note').remove()); p.scrollTop = y; };
    p.querySelector('.cfg-pers').addEventListener('toggle', pers); addEventListener('orbe-pers-ui', pers);
    document.body.append(p);
    const aud = () => Object.assign({mus: false, sfx: true, vol: 40}, (() => { try { return JSON.parse(L.getItem('orbe-sd-audio') || '{}'); } catch (e) { return {}; } })());
    const audGrava = o => { L.setItem('orbe-sd-audio', JSON.stringify(Object.assign(aud(), o))); dispatchEvent(new Event('orbe-sd-audio')); };
    const estado = { desemp: () => !(window.Liquido && Liquido.ligado()), lente: () => L.getItem('orbe-lente') !== '0', som: () => L.getItem('orbe-som') !== '0', bmus: () => !!aud().mus, bsfx: () => aud().sfx !== false, atimer: () => L.getItem('orbe-autotimer') === '1' };
    const pinta = () => {
      p.querySelectorAll('.cfg-l[data-k]').forEach(b => b.setAttribute('aria-checked', String(estado[b.dataset.k]())));
      const vo = p.querySelector('[data-bvol]'); if (vo) vo.value = aud().vol;
      p.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.lang === (L.getItem('orbe-idioma') || ((navigator.languages||[navigator.language||'']).map(l=>String(l).slice(0,2).toLowerCase()).find(l=>['pt','en','es','fr','de','it','ja','ko','zh'].includes(l))||'en')))));
      p.querySelectorAll('[data-tema]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.tema === temaAtual())));
      const ln = p.querySelector('[data-k=lente]'); if (ln) ln.classList.toggle('apagado', estado.desemp());
    };
    let ancora = null;
    const posiciona = () => {
      const r = ancora && ancora.getBoundingClientRect(), w = Math.min(360, innerWidth - 24);
      p.style.width = w + 'px';
      if (r && r.width && r.bottom > 0) { p.style.top = (r.bottom + 12) + 'px'; p.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.right - w)) + 'px'; }
      else { p.style.top = '84px'; p.style.left = ((innerWidth - w) / 2) + 'px'; }
    };
    const abre = (v, a) => { if (v) { ancora = a; pinta(); posiciona(); } p.hidden = !v; const g = document.getElementById('cfg-b'); if (g) g.setAttribute('aria-expanded', String(v)); };
    document.addEventListener('click', e => {
      const t = e.target.closest && e.target.closest('#cfg-b,[data-cfg]');
      if (t) { e.preventDefault(); const g = document.getElementById('cfg-b'); abre(p.hidden, t.id === 'cfg-b' ? t : (g && g.getBoundingClientRect().width && !document.querySelector('.top.mini') ? g : null)); document.querySelectorAll('.menu').forEach(x => x.classList.add('hide')); return; }
      if (!p.hidden && !p.contains(e.target)) abre(false);
    }, true);
    p.addEventListener('click', e => {
      if (e.target.closest('.cfg-x')) return abre(false);
      const b = e.target.closest('.cfg-l[data-k]'), tm = e.target.closest('[data-tema]');
      if (tm) { aplicaTema(tm.dataset.tema); dispatchEvent(new Event('orbe-pers-ui')); }
      const lg = e.target.closest('[data-lang]'); if (lg && lg.dataset.lang !== (L.getItem('orbe-idioma') || ((navigator.languages||[navigator.language||'']).map(l=>String(l).slice(0,2).toLowerCase()).find(l=>['pt','en','es','fr','de','it','ja','ko','zh'].includes(l))||'en'))) { L.setItem('orbe-idioma', lg.dataset.lang); dispatchEvent(new Event('orbe-idioma')); setTimeout(() => location.reload(), 150); }
      if (b) {
        const k = b.dataset.k;
        if (k === 'desemp') window.Liquido && Liquido.define(!Liquido.ligado());
        if (k === 'atimer') L.setItem('orbe-autotimer', estado.atimer() ? '0' : '1');
        if (k === 'lente') { const on = !estado.lente(); L.setItem('orbe-lente', on ? '1' : '0'); H.classList.toggle('sem-lente', !on); }
        if (k === 'som') L.setItem('orbe-som', estado.som() ? '0' : '1');
        if (k === 'bmus') audGrava({mus: !estado.bmus()}); if (k === 'bsfx') audGrava({sfx: !estado.bsfx()});
        dispatchEvent(new Event('orbe-cfg'));
      }
      pinta();
    });
    p.addEventListener('input', e => { if (e.target.matches('[data-bvol]')) audGrava({vol: +e.target.value}); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !p.hidden) abre(false); });
    addEventListener('resize', () => { if (!p.hidden) posiciona(); });
    addEventListener('orbe-liquido', pinta);
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', ini) : ini();
})();

/* botões viram vidro líquido de verdade (lente que refrata o fundo) e o brilho segue o mouse */
(() => {
  const marca = () => document.querySelectorAll('#view :is(.btn,.btn-liq):not(.jogar):not(.a):not([data-liq])').forEach(b => b.setAttribute('data-liq', '999'));
  let pend = 0; new MutationObserver(() => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; marca(); }); }).observe(document.documentElement, {childList: true, subtree: true});
  setInterval(marca, 1500); marca();
  addEventListener('pointermove', e => {
    const b = e.target.closest && e.target.closest('.btn,.btn-liq'); if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--px', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    b.style.setProperty('--py', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  }, {passive: true});
})();

/* personalização do site (aba Personalizar): cor de destaque, fonte, texto, cantos, fundo, animações, cursor.
   Vale para todas as páginas que carregam tema.js. A cor é trocada reescrevendo as regras de CSS já carregadas. */
(() => {
  const H = document.documentElement, K = 'orbe-pers';
  /* tema do site: Clássico (amarelo, padrão) ou Orbe Sinal (tema-sinal.css) */
  const sinal = () => H.dataset.estilo === 'sinal';
  const PADRAO = {cor: '#ffd60a', lcd: '#bfe64e', det: '#e4467c', fonte: 'Orbe', texto: 1, cantos: 1, fundo: 'pontos', wall: '', anim: 'normal', cursor: 'site'};
  /* wallpapers: cenários de batalha do próprio Showdown; "proprio" é uma imagem do usuário (guardada à parte, em orbe-wall) */
  const WALLS = ['beach', 'city', 'desert', 'forest', 'meadow', 'icecave', 'deepsea', 'skypillar', 'library', 'earthycave'];
  const wallUrl = w => w === 'proprio' ? (localStorage.getItem('orbe-wall') || '') : WALLS.includes(w) ? `https://play.pokemonshowdown.com/sprites/gen6bgs/bg-${w}.jpg` : '';
  const FONTES = {Orbe: '', Unbounded: 'Unbounded:wght@600;700;800', Sora: 'Sora:wght@600;700;800', 'Space Grotesk': 'Space+Grotesk:wght@600;700', 'Press Start 2P': 'Press+Start+2P', VT323: 'VT323', Fraunces: 'Fraunces:wght@700;800;900', Bungee: 'Bungee'};
  const le = () => { try { return {...PADRAO, ...JSON.parse(localStorage.getItem(K) || '{}')}; } catch (e) { return {...PADRAO}; } };
  const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const mix = (c, alvo, t) => c.map((v, i) => Math.round(v + (alvo[i] - v) * t));
  const toHex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  // tons do amarelo original -> tons da cor escolhida
  const TONS = [['ffd60a', 0], ['ffd000', ['p', .04]], ['ffe45c', ['b', .35]], ['c99a00', ['p', .25]], ['fff3a6', ['b', .6]], ['fff6c2', ['b', .7]], ['fffbe0', ['b', .85]]];
  let mapa = [];
  const montaMapa = cor => {
    const c = hex(cor);
    mapa = TONS.map(([o, t]) => { const n = t === 0 ? c : mix(c, t[0] === 'b' ? [255, 255, 255] : [0, 0, 0], t[1]); return [hex(o), n]; });
  };
  const trocaCor = v => {
    for (const [o, n] of mapa) {
      const oh = toHex(o).slice(1), nh = toHex(n).slice(1);
      v = v.replace(new RegExp('rgba?\\(\\s*' + o.join(',\\s*') + '(\\s*[,/]\\s*[\\d.%]+)?\\s*\\)', 'gi'), (m, a) => a ? `rgba(${n.join(', ')}${a.replace('/', ',')})` : `rgb(${n.join(', ')})`)
        .replace(new RegExp('#' + oh + '\\b', 'gi'), '#' + nh).replace(new RegExp('%23' + oh, 'gi'), '%23' + nh);
    }
    return v;
  };
  const ALVO = /ffd60a|ffd000|ffe45c|c99a00|fff3a6|fff6c2|fffbe0|255,\s*214,\s*10|255,\s*208,\s*0|255,\s*228,\s*92|201,\s*154,\s*0|255,\s*243,\s*166|255,\s*246,\s*194|255,\s*251,\s*224/i;
  const RAD = /radius$/, FONTE_RX = /Unbounded|Archivo/;
  const orig = new WeakMap();
  let cfg = le();
  const transforma = (p, v) => {
    if (!sinal() && cfg.cor.toLowerCase() !== PADRAO.cor) v = trocaCor(v); /* no Orbe Sinal a cor vem de --lcd e --det */
    if (cfg.fonte !== 'Orbe' && FONTE_RX.test(v)) v = v.replace(/"?(Unbounded|Archivo)"?/g, `"${cfg.fonte}"`);
    if (cfg.cantos !== 1 && RAD.test(p)) v = v.replace(/(\d*\.?\d+)px/g, (m, n) => Math.round(n * cfg.cantos * 10) / 10 + 'px');
    return v;
  };
  const walk = (rules, fn) => { for (const r of rules) { if (r.style) fn(r.style); if (r.cssRules) walk(r.cssRules, fn); } };
  const css = () => {
    for (const sh of document.styleSheets) {
      let rs; try { rs = sh.cssRules; } catch (e) { continue; }
      walk(rs, st => {
        let m = orig.get(st);
        if (!m) {
          m = [];
          for (let i = 0; i < st.length; i++) { const p = st[i], v = st.getPropertyValue(p); if (ALVO.test(v) || FONTE_RX.test(v) || (RAD.test(p) && /px/.test(v))) m.push([p, v, st.getPropertyPriority(p)]); }
          orig.set(st, m);
        }
        for (const [p, v, pr] of m) { const n = transforma(p, v); if (st.getPropertyValue(p) !== n) st.setProperty(p, n, pr); }
      });
    }
  };
  // cores escritas direto no HTML/SVG (fill, stop-color, style)
  const origA = new WeakMap(), ATTR = ['fill', 'stroke', 'stop-color', 'style'];
  const attrs = raiz => {
    const sel = '[fill],[stroke],[stop-color],[style]', els = raiz.querySelectorAll ? [...(raiz.matches && raiz.matches(sel) ? [raiz] : []), ...raiz.querySelectorAll(sel)] : [];
    for (const el of els) {
      if (el.closest('[data-pers-fixo]')) continue;
      let m = origA.get(el);
      if (!m) { m = []; for (const a of ATTR) { const v = el.getAttribute(a); if (v && ALVO.test(v)) m.push([a, v]); } origA.set(el, m); }
      for (const [a, v] of m) { const n = !sinal() && cfg.cor.toLowerCase() !== PADRAO.cor ? trocaCor(v) : v; if (el.getAttribute(a) !== n) el.setAttribute(a, n); }
    }
  };
  let tocado = false, pend = 0;
  const fonte = f => {
    if (!FONTES[f] || document.getElementById('pers-fonte-' + f.replace(/\W/g, ''))) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'pers-fonte-' + f.replace(/\W/g, '');
    l.href = 'https://fonts.googleapis.com/css2?family=' + FONTES[f] + '&display=swap'; document.head.append(l);
  };
  const aplica = () => {
    cfg = le(); montaMapa(cfg.cor); fonte(cfg.fonte);
    const padrao = (sinal() || cfg.cor.toLowerCase() === PADRAO.cor) && cfg.fonte === 'Orbe' && cfg.cantos === 1;
    if (!padrao || tocado) { css(); attrs(document); tocado = true; }
    H.style.zoom = cfg.texto === 1 ? '' : cfg.texto;
    H.classList.toggle('fundo-liso', cfg.fundo === 'liso');
    const wu = cfg.fundo === 'wall' ? wallUrl(cfg.wall) : '';
    H.classList.toggle('fundo-wall', !!wu); if (wu) H.style.setProperty('--wall', `url("${wu}")`); else H.style.removeProperty('--wall');
    H.classList.toggle('calmo', cfg.anim === 'reduzida');
    H.classList.toggle('cur-sis', sinal() || cfg.cursor === 'sistema'); /* Orbe Sinal: sempre o cursor do sistema */
    H.style.setProperty('--pers-cor', cfg.cor);
    tons('lcd', sinal() ? cfg.lcd : '', PADRAO.lcd, c => ({'--lcd': toHex(c), '--lcd-rgb': c.join(' '), '--lcd-bg': toHex(mix(c, [8, 10, 6], .85)), '--lcd-borda': toHex(mix(c, [8, 10, 6], .6))}));
    tons('det', sinal() ? cfg.det : '', PADRAO.det, c => ({'--det': toHex(c), '--det-rgb': c.join(' '), '--det-claro': toHex(mix(c, [255, 255, 255], .3)), '--det-escuro': toHex(mix(c, [0, 0, 0], .18)),
      '--det-borda': toHex(mix(c, [0, 0, 0], .4)), '--det-sombra': toHex(mix(c, [0, 0, 0], .48)), '--amar': toHex(mix(c, [0, 0, 0], .12)), '--amar-rgb': c.join(' '), '--acc': toHex(mix(c, [0, 0, 0], .08))}));
  };
  /* põe (ou tira, se for o padrão) as variáveis de uma cor no <html> */
  const VARS = {};
  const tons = (k, cor, padrao, fn) => {
    for (const p of VARS[k] || []) H.style.removeProperty(p);
    if (!cor || cor.toLowerCase() === padrao) { VARS[k] = []; return; }
    const o = fn(hex(cor)); VARS[k] = Object.keys(o); for (const p in o) H.style.setProperty(p, o[p]);
  };
  const salva = o => { localStorage.setItem(K, JSON.stringify({...le(), ...o})); aplica(); dispatchEvent(new Event('orbe-pers')); };
  const reseta = () => { localStorage.removeItem(K); aplica(); dispatchEvent(new Event('orbe-pers')); };

  /* o painel de personalização (o mesmo no site e na Arena). Muda na hora; quem mostra o painel escuta "orbe-pers-ui" para redesenhar */
  const escH = t => String(t ?? '').replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[ch]));
  const secoes = () => { const c = le(), tema = localStorage.getItem('orbe-tema') || 'auto', si = sinal(), gl = si ? '' : ' glass';
    const op = (k, v, t, ic) => `<button class="ps-op" role="radio" data-ps="${k}" data-pv="${v}" aria-checked="${String(c[k]) === String(v)}">${ic ? `<i class="ti ${ic}"></i>` : ''}${t}</button>`;
    const LCDS = [['#bfe64e', 'Limão'], ['#7dffb0', 'Menta'], ['#5fe3ff', 'Água'], ['#ffb43a', 'Âmbar'], ['#ff8a5c', 'Laranja'], ['#ff6b8b', 'Vermelho'], ['#d6b4ff', 'Lilás'], ['#eef3ff', 'Gelo']];
    const DETS = [['#e4467c', 'Rosa'], ['#ff7a2f', 'Laranja'], ['#e23b3b', 'Vermelho'], ['#8a5cff', 'Roxo'], ['#2f7bff', 'Azul'], ['#19a974', 'Verde'], ['#4a4f58', 'Grafite']];
    const CORES = [['#ffd60a', 'Amarelo Orbe'], ['#ff9f1c', 'Laranja'], ['#ff6b6b', 'Coral'], ['#ff7eb6', 'Rosa'], ['#c49bff', 'Lilás'], ['#7cc4ff', 'Céu'], ['#5ee6c8', 'Menta'], ['#9be15d', 'Limão'], ['#f4f1e4', 'Pérola']];
    const cores = (k, lista) => `<div class="ps-ops ps-cores" data-pers-fixo>${lista.map(([v, t]) => `<button class="ps-cor" role="radio" data-ps="${k}" data-pv="${v}" aria-checked="${String(c[k]).toLowerCase() === v}" title="${t}" aria-label="${t}" style="--c:${v}"></button>`).join('')}
  <label class="ps-livre" title="Outra cor"><input type="color" data-psl="${k}" value="${escH(c[k])}" aria-label="Outra cor"><i class="ti ti-color-picker"></i></label></div>`;
    const sec = (k, ic, t, corpo, nota) => `<section class="ps-sec${gl} ps-k-${k}"><h3><i class="ti ${ic}"></i>${t}</h3>${nota ? `<p class="note">${nota}</p>` : ''}${corpo}</section>`;
    const wOn = w => c.fundo === 'wall' && c.wall === w;
    const estilo = sec('estilo', 'ti-layout-dashboard', 'Tema do site', `<div class="ps-ests">
  <button class="ps-est" role="radio" data-psestilo="classico" aria-checked="${!si}"><span class="pe-mini pe-classico"><i></i><b></b><u></u></span><b>Clássico</b><small>Vidro líquido, amarelo Orbe e efeitos</small></button>
  <button class="ps-est" role="radio" data-psestilo="sinal" aria-checked="${si}"><span class="pe-mini pe-sinal"><b></b><i></i><u></u></span><b>Orbe Sinal</b><small>Creme, metal e telas CRT</small></button></div>`);
    const prev = `<section class="ps-sec ps-k-prev" aria-label="Prévia"><div class="pv2"><div class="pv2-cab"><span class="pv2-led"></span>Prévia</div>
  <div class="pv2-lcd"><small>rating</small><b>1374</b><i class="pv2-eq"></i></div>
  <div class="pv2-abas"><span class="on">Jogar</span><span>Times</span><span>Perfil</span></div>
  <div class="pv2-bts"><span class="pv2-bt">Times</span><span class="pv2-bt pv2-a">Procurar partida</span></div></div></section>`;
    const claro = sec('tema', 'ti-sun-moon', 'Claro ou escuro', `<div class="ps-ops">
  ${[['auto', 'Automático', 'ti-device-desktop'], ['light', 'Claro', 'ti-sun'], ['dark', 'Escuro', 'ti-moon']].map(([v, t, i]) => `<button class="ps-op" role="radio" data-pstema="${v}" aria-checked="${tema === v}"><i class="ti ${i}"></i>${t}</button>`).join('')}</div>`);
    const tam = sec('tam', 'ti-text-size', 'Tamanho e cantos', `<div class="ps-ops">${op('texto', .9, 'Pequeno')}${op('texto', 1, 'Normal')}${op('texto', 1.1, 'Grande')}${op('texto', 1.2, 'Enorme')}</div>
  <div class="ps-ops">${op('cantos', 1, 'Redondos', 'ti-circle')}${op('cantos', .55, 'Suaves', 'ti-border-corner-rounded')}${op('cantos', .15, 'Retos', 'ti-square')}</div>`);
    const fonte = sec('fonte', 'ti-typography', 'Fonte dos títulos', `<div class="ps-ops">
  ${Object.keys(FONTES).map(f => `<button class="ps-op ps-fonte" role="radio" data-ps="fonte" data-pv="${f}" aria-checked="${c.fonte === f}" style="font-family:'${f === 'Orbe' ? 'Archivo' : f}',sans-serif">${f === 'Orbe' ? 'Orbe' : f === 'Press Start 2P' ? 'Pixel' : f === 'VT323' ? 'Fósforo CRT' : f}</button>`).join('')}</div>`);
    const mov = sec('mov', 'ti-sparkles', 'Movimento', `<div class="ps-ops">${op('anim', 'normal', 'Normal', 'ti-player-play')}${op('anim', 'reduzida', 'Reduzido', 'ti-player-pause')}</div>${si ? '' : `
  <div class="ps-ops">${op('cursor', 'site', 'Cursor do site', 'ti-pointer')}${op('cursor', 'sistema', 'Cursor do sistema', 'ti-click')}</div>`}
  <p class="note">Vidro líquido e sons ficam em <a href="#" data-cfg>Configurações</a>.</p>`);
    const fundo = sec('fundo', 'ti-photo', 'Fundo', `<div class="ps-ops">${op('fundo', 'pontos', si ? 'Grade' : 'Pontinhos', si ? 'ti-grid-4x4' : 'ti-grid-dots')}${op('fundo', 'liso', 'Liso', 'ti-square-rounded')}</div>
  <p class="note">Ou um cenário de batalha do Showdown, ou uma imagem sua.</p>
  <div class="ps-walls" data-pers-fixo>${WALLS.map(w => `<button class="ps-wall" role="radio" data-pswall="${w}" aria-checked="${wOn(w)}" aria-label="${w}" style="background-image:url(${wallUrl(w)})"></button>`).join('')}
  <label class="ps-wall ps-wall-p" role="radio" aria-checked="${wOn('proprio')}" title="Imagem sua"${localStorage.getItem('orbe-wall') ? ` style="background-image:url(${localStorage.getItem('orbe-wall')})"` : ''}><input type="file" accept="image/*" id="ps-wall-arq" hidden><i class="ti ti-upload"></i><span>Sua</span></label></div>`);
    const col = (...x) => `<div class="ps-col">${x.join('')}</div>`;
    if (si) return col(estilo, prev, claro) + col(sec('lcd', 'ti-device-tv-old', 'Cor das telas', cores('lcd', LCDS), 'O fósforo das telas CRT: aba escolhida, números, player.'),
      sec('det', 'ti-droplet', 'Cor dos detalhes', cores('det', DETS), 'Botão principal, luzinhas e marcadores.'), fonte, mov) + col(tam, fundo);
    return col(estilo, claro, mov) + col(sec('cor', 'ti-droplet', 'Cor de destaque', cores('cor', CORES), 'A faixa do topo, os botões, a pokébola e os detalhes.'), fonte, tam) + col(fundo); };
  const ui = () => dispatchEvent(new Event('orbe-pers-ui'));
  const estiloPoe = v => { if (v === 'sinal') H.dataset.estilo = 'sinal'; else delete H.dataset.estilo; localStorage.setItem('orbe-estilo', v);
    const st = document.getElementById('estilo-sinal'); if (st) st.media = v === 'sinal' ? 'all' : 'not all'; aplica(); dispatchEvent(new Event('orbe-pers')); };
  const temaPoe = t => { if (t === 'auto') delete H.dataset.theme; else H.dataset.theme = t; localStorage.setItem('orbe-tema', t); };
  document.addEventListener('click', e => { const b = e.target.closest('[data-ps],[data-pstema],[data-pswall],[data-psestilo],#ps-reset'); if (!b) return;
    if (b.id === 'ps-reset') { reseta(); temaPoe('auto'); estiloPoe('classico'); ui(); return; }
    if (b.dataset.psestilo) { estiloPoe(b.dataset.psestilo); ui(); return; }
    if (b.dataset.pstema) { temaPoe(b.dataset.pstema); ui(); return; }
    if (b.dataset.pswall) { salva({fundo: 'wall', wall: b.dataset.pswall}); ui(); return; }
    const k = b.dataset.ps, v = b.dataset.pv; salva({[k]: ['texto', 'cantos'].includes(k) ? +v : v}); ui(); });
  document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.psl) salva({[e.target.dataset.psl]: e.target.value}); });
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.psl) ui();
    /* imagem própria: reduzida para no máx. 1920 px em JPEG, para caber no armazenamento do navegador */
    if (e.target.id === 'ps-wall-arq' && e.target.files[0]) { const im = new Image(); im.onload = () => { const k = Math.min(1, 1920 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
      cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(im.src);
      let d = cv.toDataURL('image/jpeg', .82); if (d.length > 3e6) d = cv.toDataURL('image/jpeg', .6);
      try { localStorage.setItem('orbe-wall', d); salva({fundo: 'wall', wall: 'proprio'}); } catch (er) { alert('Imagem grande demais para guardar. Tente uma menor.'); } ui(); };
      im.src = URL.createObjectURL(e.target.files[0]); } });
  document.addEventListener('click', e => { const l = e.target.closest('.ps-wall-p'); if (l && !e.target.closest('input')) { e.preventDefault(); l.querySelector('input').click(); } });
  window.OrbePers = {le, salva, reseta, aplica, secoes, PADRAO, FONTES};
  const ini = () => {
    aplica();
    const novos = new Set();
    new MutationObserver(ms => { if (!tocado) return; for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) novos.add(n);
      if (!pend) pend = requestAnimationFrame(() => { pend = 0; for (const n of novos) if (n.isConnected) attrs(n); novos.clear(); }); })
      .observe(document.documentElement, {childList: true, subtree: true});
    addEventListener('storage', e => { if (e.key === K) aplica(); });
    // folhas que chegam depois (fontes, CSS de outras partes)
    addEventListener('load', () => { if (tocado) css(); });
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', ini) : ini();
})();

/* Orbe como app: service worker (abre rápido e sem internet) e botão "Instalar como app" nas Configurações */
(() => {
  if (!('serviceWorker' in navigator) || !/github\.io$|^localhost$|^127\./.test(location.hostname)) return;
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  let pedido = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; poe(); });
  const poe = () => { const p = document.getElementById('cfg'); if (!p || !pedido || p.querySelector('[data-instala]')) return;
    p.insertAdjacentHTML('beforeend', '<button class="cfg-l" data-instala><span><b>Instalar como app</b><small>Ícone na tela inicial, abre em tela cheia e continua logado.</small></span><i class="ti ti-download" style="font-size:22px"></i></button>');
    p.querySelector('[data-instala]').onclick = async () => { const x = pedido; pedido = null; x.prompt(); await x.userChoice.catch(() => {}); p.querySelector('[data-instala]')?.remove(); }; };
  addEventListener('appinstalled', () => document.querySelector('[data-instala]')?.remove());
  setTimeout(poe, 1500);
})();

/* ===== idioma do site: troca os textos em português pelos do idioma escolhido (i18n/<idioma>.json).
   Vale para o que já está na página e para o que aparece depois (MutationObserver). ===== */
(() => {
  const lang = localStorage.getItem('orbe-idioma') || ((navigator.languages||[navigator.language||'']).map(l=>String(l).slice(0,2).toLowerCase()).find(l=>['pt','en','es','fr','de','it','ja','ko','zh'].includes(l))||'en'); if (lang === 'pt') return; // sem escolha: o idioma do sistema
  document.documentElement.lang = lang;
  let D = null, DN = null; const num = t => t.replace(/\d+/g, '#');
  const tr = t => { const k = t.replace(/\s+/g, ' ').trim(); if (!k || !/\p{L}/u.test(k)) return null;
    const bordas = x => t.match(/^\s*/)[0] + x + t.match(/\s*$/)[0];
    if (D[k]) return bordas(D[k]);
    const n = DN[num(k)]; if (n) { const ns = k.match(/\d+/g); let i = 0; return bordas(n.replace(/#/g, () => ns[i++] ?? '#')); }
    return null; };
  const PULA = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'INPUT', 'SELECT']);
  const ATTR = ['title', 'aria-label', 'placeholder', 'alt'];
  const el = e => { for (const a of ATTR) { const v = e.getAttribute && e.getAttribute(a); if (v) { const x = tr(v); if (x && x !== v) e.setAttribute(a, x); } } };
  const anda = r => {
    if (r.nodeType === 3) { const p = r.parentNode; if (!p || PULA.has(p.nodeName) || p.closest?.('[translate=no],#chMsgs')) return; const x = tr(r.nodeValue); if (x && x !== r.nodeValue) r.nodeValue = x; return; }
    if (r.nodeType !== 1 || PULA.has(r.nodeName) && r.nodeName !== 'INPUT' && r.nodeName !== 'SELECT' || r.closest('[translate=no],#chMsgs')) return;
    el(r); if (r.nodeName === 'INPUT' || r.nodeName === 'SELECT') { r.querySelectorAll?.('option,optgroup').forEach(o => { if (o.label) { const x = tr(o.label); if (x) o.label = x; } }); return; }
    for (const c of r.childNodes) anda(c);
  };
  fetch((window.ORBE_BASE || '') + 'i18n/' + lang + '.json').then(r => r.ok ? r.json() : null).then(j => {
    if (!j) return; D = j; DN = {}; for (const [k, v] of Object.entries(j)) if (/\d/.test(k)) DN[num(k)] = v.replace(/\d+/g, '#');
    const vai = () => { anda(document.body); document.title = tr(document.title) || document.title; };
    if (document.body) vai(); else addEventListener('DOMContentLoaded', vai);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') anda(m.target); else if (m.type === 'attributes') el(m.target); else m.addedNodes.forEach(anda); } })
      .observe(document.documentElement, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR});
  }).catch(() => {});
})();

/* ícones: se a fonte do jsDelivr não carregar (rede instável), busca a mesma fonte em outro servidor */
(() => { const reserva = () => { if (document.getElementById('ti-reserva')) return; const l = document.createElement('link'); l.id = 'ti-reserva'; l.rel = 'stylesheet'; l.href = 'https://unpkg.com/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css'; document.head.append(l); };
  const confere = () => { if (!document.querySelector('.ti') || !document.fonts) return; document.fonts.load('16px "tabler-icons"').then(f => { if (!f.length) reserva(); }).catch(reserva); };
  addEventListener('load', () => setTimeout(confere, 3000)); })();

/* CRT de verdade (tema Orbe Sinal): filtro SVG com curva de tubo (barril) e aberração cromática.
   As telas grandes usam filter:url(#crt); o mapa de deslocamento é gerado aqui (64x64) e vale para qualquer tamanho (objectBoundingBox). */
(() => {
  if (document.getElementById('crt')) return;
  const N = 64, K = .07, S = .25, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = x / (N - 1) * 2 - 1, py = y / (N - 1) * 2 - 1, r2 = px * px + py * py, i = (y * N + x) * 4;
    im.data[i] = Math.round(255 * (.5 + (px * K * r2 / 2) / S)); im.data[i + 1] = Math.round(255 * (.5 + (py * K * r2 / 2) / S)); im.data[i + 2] = 0; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const mat = v => `<feColorMatrix type="matrix" values="${v}"`;
  const d = document.createElement('div');
  d.innerHTML = `<svg width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true" focusable="false"><filter id="crt" x="0" y="0" width="1" height="1" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">
<feImage href="${cv.toDataURL()}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="m"/>
<feDisplacementMap in="SourceGraphic" in2="m" scale="${S}" xChannelSelector="R" yChannelSelector="G" result="d"/>
${mat('1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0')} in="d" result="r"/><feOffset in="r" dx="0.004" result="r2"/>
${mat('0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0')} in="d" result="g"/>
${mat('0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0')} in="d" result="b"/><feOffset in="b" dx="-0.004" result="b2"/>
<feBlend in="r2" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b2" mode="screen"/></filter></svg>`;
  const poe = () => document.body.append(d.firstChild);
  if (document.body) poe(); else addEventListener('DOMContentLoaded', poe);
})();
