/* Vidro líquido do Orbe: lente que refrata o fundo (mapa de deslocamento gerado por elemento),
   botões magnéticos com mola (squash & stretch + bounce), som de "bloop" e chave liga/desliga.
   Uso: data-liq="raio" num elemento com fundo de vidro; class "mag" num botão; <span data-liq-toggle></span> pra chave. */
(() => {
  const H = document.documentElement;
  const temUrl = /Chrome|Chromium|Edg\//.test(navigator.userAgent) && !/Firefox/.test(navigator.userAgent);
  const salvo = localStorage.getItem('orbe-vidro');
  /* padrão: alto desempenho (vidro desligado); o vidro só liga se a pessoa escolher */
  let ligado = salvo !== '0';
  const aplicaModo = () => { H.classList.toggle('lite', !ligado); H.classList.toggle('liq', ligado); H.classList.toggle('refr', ligado && temUrl) };
  aplicaModo();

  /* ---------- som ---------- */
  let ac;
  function bloop(alto) {
    if (!ligado || localStorage.getItem('orbe-som') === '0') return;
    try {
      ac = ac || new AudioContext();
      const t = ac.currentTime, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 1800;
      o.type = 'sine'; o2.type = 'triangle';
      const a = alto ? 380 : 620, b = alto ? 900 : 210;
      o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + .11);
      o2.frequency.setValueAtTime(a * 1.5, t); o2.frequency.exponentialRampToValueAtTime(b * 1.5, t + .09);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .18);
      o.connect(f); o2.connect(f); f.connect(g); g.connect(ac.destination);
      o.start(t); o2.start(t); o.stop(t + .2); o2.stop(t + .2);
    } catch (e) {}
  }

  /* ---------- lente: mapa de deslocamento por tamanho ---------- */
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute'; svg.setAttribute('aria-hidden', 'true');
  document.body.append(svg);
  const cache = new Map();
  function mapa(w, h, r, bezel) {
    const k = 2, W = Math.max(2, Math.round(w / k)), Hh = Math.max(2, Math.round(h / k)), R = r / k, B = Math.max(2, bezel / k);
    const c = document.createElement('canvas'); c.width = W; c.height = Hh;
    const cx = c.getContext('2d'), im = cx.createImageData(W, Hh), d = im.data;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      // distância até a borda do retângulo arredondado e a normal pra dentro
      const px = x + .5 - W / 2, py = y + .5 - Hh / 2, ax = Math.abs(px), ay = Math.abs(py);
      const qx = ax - (W / 2 - R), qy = ay - (Hh / 2 - R);
      let dist, nx, ny;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; dist = R - l; nx = qx / l; ny = qy / l }
      else if (qx > qy) { dist = W / 2 - ax; nx = 1; ny = 0 } else { dist = Hh / 2 - ay; nx = 0; ny = 1 }
      nx *= Math.sign(px) || 1; ny *= Math.sign(py) || 1;
      let m = 0;
      if (dist < B) { const t = Math.max(0, dist) / B; m = Math.pow(1 - t, 2.2) * Math.min(1, t / .18) } // lente convexa: zero bem na borda (o que encosta aparece e estica), forte logo depois, zero no meio
      const i = (y * W + x) * 4;
      d[i] = 128 - nx * m * 127; d[i + 1] = 128 - ny * m * 127; d[i + 2] = 128; d[i + 3] = 255;
    }
    cx.putImageData(im, 0, 0);
    return c.toDataURL();
  }
  function filtro(w, h, r, forte) {
    w = Math.round(w); h = Math.round(h); r = Math.min(Math.round(r), Math.floor(Math.min(w, h) / 2));
    const chave = w + 'x' + h + 'x' + r + (forte ? 'f' : '');
    if (cache.has(chave)) return cache.get(chave);
    const fid = 'liq-' + chave, bezel = forte ? Math.min(Math.min(w, h) * .5, 80) : Math.min(Math.min(w, h) * .42, 34), s = forte ? Math.min(170, Math.max(50, Math.min(w, h) * .95)) : Math.min(70, Math.max(18, Math.min(w, h) * .55));
    const ns = 'http://www.w3.org/2000/svg';
    svg.insertAdjacentHTML('beforeend', `<filter id="${fid}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feImage href="${mapa(w, h, r, bezel)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>
      <feDisplacementMap in="SourceGraphic" in2="m" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="dr"/>
      <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>
      <feDisplacementMap in="SourceGraphic" in2="m" scale="${s * 1.08}" xChannelSelector="R" yChannelSelector="G" result="dg"/>
      <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/>
      <feDisplacementMap in="SourceGraphic" in2="m" scale="${s * 1.16}" xChannelSelector="R" yChannelSelector="G" result="db"/>
      <feColorMatrix in="db" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b"/>
      <feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>
    </filter>`);
    cache.set(chave, fid);
    return fid;
  }
  function lente(el) {
    if (!H.classList.contains('refr')) { el.style.removeProperty('--liq-url'); return }
    const b = el.getBoundingClientRect(); if (b.width < 8 || b.height < 8) return;
    const r = parseFloat(el.dataset.liq) || parseFloat(getComputedStyle(el).borderTopLeftRadius) || 20;
    el.style.setProperty('--liq-url', `url(#${filtro(b.width, b.height, r, 'liqForte' in el.dataset)})`);
  }
  const ro = new ResizeObserver(es => { for (const e of es) lente(e.target) });
  const vistos = new WeakSet();
  function registra(raiz) {
    (raiz || document).querySelectorAll('[data-liq]').forEach(el => { if (!vistos.has(el)) { vistos.add(el); ro.observe(el) } lente(el) });
  }

  /* ---------- botões magnéticos com mola ---------- */
  const molas = new Map();
  function mola(el) {
    let m = molas.get(el); if (m) return m;
    m = { el, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, s: 1, vs: 0, ts: 1, sx: 1, sy: 1, ativo: false };
    molas.set(el, m); return m;
  }
  let rodando = false;
  function passo() {
    rodando = false;
    for (const m of molas.values()) {
      const mole = m.el.classList.contains('mag-ima'), k = mole ? .035 : .055, am = mole ? .74 : .84;
      m.vx = (m.vx + (m.tx - m.x) * k) * am; m.vy = (m.vy + (m.ty - m.y) * k) * am;
      m.x += m.vx; m.y += m.vy;
      m.vs = (m.vs + (m.ts - m.s) * .07) * .8; m.s += m.vs;
      const v = Math.min(.08, Math.hypot(m.vx, m.vy) * .01), ang = Math.atan2(m.vy, m.vx) * 180 / Math.PI;
      const parado = Math.abs(m.vx) + Math.abs(m.vy) + Math.abs(m.vs) < .01 && Math.abs(m.tx - m.x) + Math.abs(m.ty - m.y) < .05 && Math.abs(m.ts - m.s) < .002;
      // estica na direção do movimento (gota), achata no eixo perpendicular
      m.el.style.transform = parado && !m.tx && !m.ty && m.ts === 1 ? '' :
        `translate(${m.x.toFixed(2)}px,${m.y.toFixed(2)}px) rotate(${ang.toFixed(1)}deg) scale(${(m.s * (1 + v)).toFixed(4)},${(m.s * (1 - v * .7)).toFixed(4)}) rotate(${(-ang).toFixed(1)}deg)`;
      if (!parado) rodando = true;
    }
    if (rodando) requestAnimationFrame(passo);
  }
  const anima = () => { if (!rodando) { rodando = true; requestAnimationFrame(passo) } };
  addEventListener('pointermove', e => {
    if (!ligado || e.pointerType === 'touch') return;
    for (const el of document.querySelectorAll('.mag')) {
      const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, ima = el.classList.contains('mag-ima'), raio = Math.max(b.width, b.height) * .5 + (ima ? 70 : 24);
      const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy);
      const m = mola(el), forca = ima ? .17 : el.classList.contains('mag-forte') ? .16 : .08;
      if (d < raio) { m.tx = dx * forca; m.ty = dy * forca; if (!m.ativo) { m.ativo = true; m.ts = 1.025 } }
      else if (m.ativo) { m.ativo = false; m.tx = 0; m.ty = 0; m.ts = 1 }
      el.style.setProperty('--px', ((e.clientX - b.left) / b.width * 100).toFixed(1) + '%');
      el.style.setProperty('--py', ((e.clientY - b.top) / b.height * 100).toFixed(1) + '%');
    }
    anima();
  }, { passive: true });
  addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest('.mag'); if (!el || !ligado) return;
    const m = mola(el); m.ts = .95; m.vs = -.015; bloop(false); anima();
  });
  addEventListener('pointerup', e => {
    for (const m of molas.values()) if (m.ts < 1) { m.ts = m.ativo ? 1.025 : 1; m.vs = .03; bloop(true) }
    anima();
  });
  document.addEventListener('pointerleave', () => { for (const m of molas.values()) { m.ativo = false; m.tx = m.ty = 0; m.ts = 1 } anima() });

  /* ---------- chave liga/desliga ---------- */
  function chaves() {
    document.querySelectorAll('[data-liq-toggle]').forEach(s => {
      if (s.dataset.pronto) return; s.dataset.pronto = 1;
      s.outerHTML = `<button class="liq-sw" role="switch" aria-checked="${ligado}" title="Vidro líquido: liga e desliga (desligue em aparelhos mais simples)" data-liq-sw><span class="liq-tr"></span><span class="liq-kn" data-liq="99"></span><span class="sr">Vidro líquido</span></button>`;
    });
    registra();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-liq-sw]'); if (!b) return; define(!ligado);
  });
  function define(v) {
    if (v === ligado) return; ligado = v; localStorage.setItem('orbe-vidro', ligado ? '1' : '0'); aplicaModo();
    document.querySelectorAll('[data-liq-sw]').forEach(x => x.setAttribute('aria-checked', ligado));
    if (ligado) bloop(true);
    for (const m of molas.values()) { m.tx = m.ty = 0; m.ts = 1 } anima();
    registra(); dispatchEvent(new Event('orbe-liquido'));
  }

  window.Liquido = { registra: () => { chaves(); registra() }, ligado: () => ligado, bloop, define };
  let agendado = 0;
  new MutationObserver(() => { if (agendado) return; agendado = requestAnimationFrame(() => { agendado = 0; chaves(); registra() }) }).observe(document.body, { childList: true, subtree: true });
  chaves(); registra();
  /* aviso único: existe um modo mais bonito (vidro líquido), desligado por padrão para não pesar */
  if (salvo === null && !localStorage.getItem('orbe-dica-bonito')) setTimeout(() => {
    if (ligado || localStorage.getItem('orbe-vidro') !== null) return;
    const d = document.createElement('div'); d.className = 'dica-bonito'; d.setAttribute('role', 'status');
    d.innerHTML = '<span class="ti ti-sparkles"></span><div><b>Quer o Orbe mais bonito?</b><span>O vidro líquido vem desligado para o site ficar leve. Dá para ligar agora ou quando quiser na engrenagem ⚙.</span></div><button data-b="sim">Deixar bonito</button><button data-b="nao" aria-label="Agora não">Agora não</button>';
    const st = document.createElement('style');
    st.textContent = '.dica-bonito{position:fixed;z-index:90;left:50%;bottom:18px;transform:translateX(-50%);width:min(560px,calc(100vw - 24px));display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:#1b1b1f;color:#f6f3e6;border:1px solid rgb(255 214 10/.35);box-shadow:0 20px 50px -20px #000;font:500 13px/1.4 Manrope,system-ui,sans-serif;animation:dbIn .4s cubic-bezier(.3,1.4,.5,1)}' +
      '.dica-bonito>.ti{font-size:24px;color:#ffd60a;flex:none}.dica-bonito div{flex:1;display:grid;gap:2px}.dica-bonito div span{color:rgb(246 243 230/.7);font-size:12px}' +
      '.dica-bonito button{flex:none;border:0;border-radius:999px;padding:8px 12px;font:800 12px/1 inherit;cursor:pointer;background:rgb(255 255 255/.08);color:inherit}.dica-bonito button[data-b=sim]{background:#ffd60a;color:#121212}' +
      '@keyframes dbIn{from{opacity:0;transform:translate(-50%,20px)}}@media(max-width:520px){.dica-bonito{flex-wrap:wrap}.dica-bonito div{flex-basis:calc(100% - 40px)}}';
    document.head.append(st); document.body.append(d);
    d.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (!b) return; localStorage.setItem('orbe-dica-bonito', '1'); if (b.dataset.b === 'sim') define(true); d.parentNode.removeChild(d); });
  }, 2500);
})();
