/* Dossiê de adversários: lê os replays do Showdown (e as batalhas jogadas na Arena)
   e monta, para cada adversário, o que ele já mostrou: time, aberturas, golpes, itens, habilidades e tera.
   Usado na aba Adversários (index) e no painel da Arena (jogar.html). */
(() => {
  const CONTAS = ['walbbeerr', 'youlosetoclaude'], FMT = 'gen9doublesubers';
  const CACHE = 'orbe-dossie-v2', LOGS = 'orbe-arena-logs', ARENA = 'orbe-dossie-arena';
  const id = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const esp = s => String(s || '').split(',')[0].trim().replace(/-\*$/, '');
  const sprId = s => esp(s).toLowerCase().replace(/[^a-z0-9-]/g, '');
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const num = s => (String(s).match(/(\d{6,})/) || [])[1] || String(s);
  const ler = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) || v; } catch { return v; } };
  const grava = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  /* lê um log de batalha e devolve o que o adversário mostrou */
  function analisa(log, t, origem, euNome) {
    const L = String(log || '').split('\n'), jog = {}, apelido = {};
    for (const l of L) { const p = l.split('|'); if (p[1] === 'player' && p[3]) jog[p[2]] = p[3]; }
    const ehNosso = n => CONTAS.includes(id(n)) || (euNome && id(n) === id(euNome));
    const eu = Object.keys(jog).find(s => ehNosso(jog[s])); if (!eu) return null;
    const op = eu === 'p1' ? 'p2' : 'p1'; if (!jog[op]) return null;
    const r = {op: jog[op], conta: jog[eu], t, origem, res: '?', time: [], meu: [], usados: [], leads: [], golpes: {}, itens: {}, habs: {}, teras: {}};
    const add = (o, e, v) => { if (!e || !v) return; (o[e] = o[e] || []).includes(v) || o[e].push(v); };
    const quem = ident => { const m = /^(p[12])[a-d]?: (.+)$/.exec(ident || ''); return m && m[1] === op ? apelido[m[2]] || m[2] : null; };
    let turno = 0;
    for (const l of L) {
      const p = l.split('|'), c = p[1];
      if (c === 'poke' && p[2] === op) r.time.push(esp(p[3]));
      else if (c === 'poke' && p[2] === eu) r.meu.push(esp(p[3]));
      else if (c === 'switch' || c === 'drag' || c === 'replace' || c === 'detailschange') {
        const m = /^(p[12])[a-d]?: (.+)$/.exec(p[2] || '');
        if (m && m[1] === eu && c !== 'detailschange' && !r.usados.includes(esp(p[3]))) r.usados.push(esp(p[3]));
        if (m && m[1] === op) { apelido[m[2]] = esp(p[3]); if (!turno && c === 'switch') r.leads.push(esp(p[3])); }
      }
      else if (c === 'turn') turno = +p[2];
      else if (c === 'move' && !l.includes('[from]')) add(r.golpes, quem(p[2]), p[3]);
      else if ((c === '-item' || c === '-enditem') && !/\[from\] move: (Trick|Switcheroo|Bestow)/.test(l)) add(r.itens, quem(p[2]), p[3]);
      else if (c === '-ability') add(r.habs, quem(p[2]), p[3]);
      else if (c === '-terastallize') add(r.teras, quem(p[2]), p[3]);
      else if (c === 'win') r.res = id(p[2]) === id(jog[eu]) ? 'V' : 'D';
      const fa = /\[from\] ability: ([^|]+)\|\[of\] (p[12][a-d]?: [^|]+)/.exec(l);
      if (fa) add(r.habs, quem(fa[2]), fa[1]);
    }
    return r;
  }

  /* busca os replays das duas contas; cada replay é lido uma vez e fica guardado */
  async function carregar() {
    const cache = ler(CACHE, {});
    const listas = await Promise.all(CONTAS.map(c => fetch(`https://replay.pokemonshowdown.com/search.json?user=${c}&format=${FMT}`).then(r => r.ok ? r.json() : []).catch(() => [])));
    const falta = [], vistos = new Set();
    for (const arr of listas) for (const x of arr) { if (vistos.has(x.id)) continue; vistos.add(x.id); if (!cache[x.id]) falta.push(x); }
    let i = 0;
    const trab = async () => { while (i < falta.length) { const x = falta[i++];
      try { const d = await fetch(`https://replay.pokemonshowdown.com/${x.id}.json`).then(r => r.json()); const a = analisa(d.log, x.uploadtime, 'replay:' + x.id); if (a) cache[x.id] = a; } catch {} } };
    await Promise.all(Array.from({length: 6}, trab));
    if (falta.length) grava(CACHE, cache);
    return montar(cache);
  }

  /* junta replays + batalhas da Arena (sem contar a mesma batalha duas vezes) */
  function montar(cache) {
    const todas = new Map();
    for (const [k, v] of Object.entries(cache || ler(CACHE, {}))) todas.set(num(k), v);
    for (const [k, v] of Object.entries(ler(ARENA, {}))) if (!todas.has(num(k))) todas.set(num(k), v);
    const ops = {};
    for (const b of todas.values()) {
      const o = ops[id(b.op)] = ops[id(b.op)] || {nome: b.op, v: 0, d: 0, ult: 0, partidas: [], mons: {}, leads: {}, golpes: {}, itens: {}, habs: {}, teras: {}};
      o.partidas.push({t: b.t, res: b.res, conta: b.conta, origem: b.origem});
      if (b.res === 'V') o.v++; else if (b.res === 'D') o.d++;
      if (b.t > o.ult) { o.ult = b.t; o.nome = b.op; }
      for (const e of new Set(b.time)) o.mons[e] = (o.mons[e] || 0) + 1;
      if (b.leads.length) { const k = b.leads.slice(0, 2).sort().join(' + '); o.leads[k] = (o.leads[k] || 0) + 1; }
      for (const g of ['golpes', 'itens', 'habs', 'teras']) for (const [e, vs] of Object.entries(b[g])) for (const v of vs) (o[g][e] = o[g][e] || []).includes(v) || o[g][e].push(v);
    }
    return ops;
  }

  /* a Arena guarda cada batalha que termina */
  function guardarArena(sala, log, euNome) {
    const a = analisa(log, Math.floor(Date.now() / 1000), 'arena', euNome); if (!a) return;
    const arena = ler(ARENA, {}); arena[sala] = a; grava(ARENA, arena);
    /* o log inteiro fica guardado para rever na Arena (só as 15 últimas) */
    const logs = ler(LOGS, {}); logs[sala] = {t: a.t, op: a.op, res: a.res, conta: a.conta, log};
    const ks = Object.keys(logs).sort((x, y) => logs[y].t - logs[x].t); for (const k of ks.slice(15)) delete logs[k]; grava(LOGS, logs);
  }

  const spr = e => `<img src="https://play.pokemonshowdown.com/sprites/gen5/${sprId(e)}.png" alt="${esc(e)}" title="${esc(e)}" loading="lazy" onerror="this.style.opacity=.25">`;
  const data = t => { const d = new Date(t * 1000); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };

  function cartao(o) {
    const mons = Object.entries(o.mons).sort((a, b) => b[1] - a[1]);
    const leads = Object.entries(o.leads).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const det = mons.map(([e]) => {
      const g = o.golpes[e] || [], it = o.itens[e] || [], hb = o.habs[e] || [], te = o.teras[e] || [];
      if (!g.length && !it.length && !hb.length && !te.length) return '';
      const sub = [it.length ? '@ ' + it.join(' / ') : '', hb.join(' / '), te.length ? 'Tera ' + te.join(' / ') : ''].filter(Boolean);
      return `<div class="ds-mon">${spr(e)}<div><b>${esc(e)}</b>${sub.length ? `<span>${esc(sub.join(' · '))}</span>` : ''}${g.length ? `<small>${esc(g.join(' · '))}</small>` : ''}</div></div>`;
    }).join('');
    const n = o.partidas.length;
    return `<div class="ds-card" data-nome="${esc(id(o.nome))}">
      <div class="ds-h"><b>${esc(o.nome)}</b><span class="ds-placar ${o.v >= o.d ? 'bom' : 'ruim'}">${o.v}V-${o.d}D</span></div>
      <div class="ds-meta">${n} partida${n > 1 ? 's' : ''} · última em ${data(o.ult)}</div>
      <div class="ds-k">Leva</div><div class="ds-time">${mons.slice(0, 12).map(([e, c]) => `<span>${spr(e)}${n > 1 ? `<i>${c}x</i>` : ''}</span>`).join('')}</div>
      ${leads.length ? `<div class="ds-k">Abre com</div><div class="ds-leads">${leads.map(([l, c]) => `<span>${l.split(' + ').map(spr).join('')}${n > 1 ? `<i>${c}x</i>` : ''}</span>`).join('')}</div>` : ''}
      ${det ? `<div class="ds-k">Já mostrou</div><div class="ds-det">${det}</div>` : ''}
    </div>`;
  }

  /* aba Adversários: lista de todos, mais recentes primeiro, com busca */
  async function preencher(el) {
    if (!el) return;
    el.innerHTML = '<p class="ds-carrega">Lendo os replays…</p>';
    const ops = await carregar(), lista = Object.values(ops).sort((a, b) => b.ult - a.ult);
    if (!lista.length) { el.innerHTML = '<p class="ds-carrega">Nenhum replay encontrado ainda.</p>'; return; }
    el.innerHTML = `<div class="ds-topo"><input class="ds-busca" placeholder="Buscar adversário…" aria-label="Buscar adversário"><span>${lista.length} adversários</span></div><div class="ds-grade">${lista.map(cartao).join('')}</div>`;
    el.querySelector('.ds-busca').addEventListener('input', e => { const q = id(e.target.value); el.querySelectorAll('.ds-card').forEach(c => c.hidden = q && !c.dataset.nome.includes(q)); });
  }


  /* aba Histórico: lista paginada (só o que cabe na tela) + detalhe da partida ao lado; nada rola */
  async function historico(el) {
    if (!el) return;
    el.innerHTML = '<p class="ds-carrega">Lendo os replays…</p>';
    const ops = await carregar(), logs = ler(LOGS, {}), todas = new Map();
    for (const [k, v] of Object.entries(ler(CACHE, {}))) todas.set(num(k), {...v, rid: k});
    for (const [k, v] of Object.entries(ler(ARENA, {}))) if (!todas.has(num(k))) todas.set(num(k), {...v, sala: k, rid: k.replace(/^battle-/, '')});
    const lista = [...todas.values()].sort((a, b) => b.t - a.t);
    if (!lista.length) { el.innerHTML = '<p class="ds-carrega">Nenhuma partida ainda.</p>'; return; }
    const v = lista.filter(b => b.res === 'V').length, d = lista.filter(b => b.res === 'D').length;
    el.innerHTML = `<div class="ds-topo"><input class="ds-busca" placeholder="Buscar adversário…" aria-label="Buscar adversário"><span>${lista.length} partidas · ${v}V-${d}D</span></div>
      <div class="hs-wrap"><div class="hs-esq"><div class="hs-lista"></div><div class="hs-pag"><button class="btn sm" data-pg="-1" aria-label="Página anterior"><span class="ti ti-chevron-left"></span></button><span></span><button class="btn sm" data-pg="1" aria-label="Próxima página"><span class="ti ti-chevron-right"></span></button></div></div><div class="hs-det"></div></div>`;
    const L = el.querySelector('.hs-lista'), P = el.querySelector('.hs-pag'), D = el.querySelector('.hs-det'), W = el.querySelector('.hs-wrap');
    let filtro = lista, pg = 0, porPg = 8, sel = -1;
    const linha = b => `<button type="button" class="hs-item${lista.indexOf(b) === sel ? ' on' : ''}" data-i="${lista.indexOf(b)}">
      <span class="hs-res ${b.res === 'V' ? 'bom' : b.res === 'D' ? 'ruim' : ''}">${b.res === 'V' ? 'Vitória' : b.res === 'D' ? 'Derrota' : '?'}</span>
      <span class="hs-vs"><b>${esc(b.op)}</b><small>${data(b.t)} · ${esc(b.conta)}${b.origem === 'arena' ? ' · Arena' : ''}</small></span>
      <span class="hs-mini">${(b.time.length ? b.time : b.leads).slice(0, 6).map(spr).join('')}</span></button>`;
    const desenha = () => { const n = Math.max(1, Math.ceil(filtro.length / porPg)); pg = Math.min(Math.max(0, pg), n - 1);
      L.innerHTML = filtro.slice(pg * porPg, pg * porPg + porPg).map(linha).join('') || '<p class="ds-carrega">Ninguém com esse nome.</p>';
      P.querySelector('span').textContent = `${pg + 1} de ${n}`; P.querySelectorAll('[data-pg]').forEach(b => b.disabled = (+b.dataset.pg < 0 ? pg === 0 : pg >= n - 1)); };
    /* quantas linhas cabem: mede uma linha e o espaço até o fim da tela */
    const mede = () => { L.innerHTML = linha(lista[0]); const h = L.firstElementChild.getBoundingClientRect().height + 8;
      const livre = innerHeight - L.getBoundingClientRect().top - P.getBoundingClientRect().height - 28; porPg = Math.max(3, Math.floor(livre / h)); desenha(); };
    const pegaLog = async b => { if (b.sala && logs[b.sala]) return logs[b.sala].log;
      const r = await fetch(`https://replay.pokemonshowdown.com/${b.rid}.json`); if (!r.ok) throw 0; return (await r.json()).log; };
    const link = b => 'https://replay.pokemonshowdown.com/' + b.rid;
    const abre = i => { sel = i; const b = lista[i], o = ops[id(b.op)]; W.classList.add('ver-det'); desenha();
      const fila = (t, arr) => arr.length ? `<div class="hs-fila"><div class="ds-k">${t}</div><div class="ds-time">${arr.map(e => `<span>${spr(e)}</span>`).join('')}</div></div>` : '';
      D.innerHTML = `<div class="hs-dcab"><button class="btn sm hs-volta" data-a="voltar" aria-label="Voltar para a lista"><span class="ti ti-arrow-left"></span></button><b>${esc(b.conta)} vs ${esc(b.op)}</b><span class="hs-res ${b.res === 'V' ? 'bom' : b.res === 'D' ? 'ruim' : ''}">${b.res === 'V' ? 'Vitória' : b.res === 'D' ? 'Derrota' : '?'}</span><small>${data(b.t)}</small></div>
        <div class="hs-acoes"><button class="btn sm" data-a="rever"><span class="ti ti-player-play"></span>Rever</button><a class="btn sm" href="${link(b)}" target="_blank" rel="noopener"><span class="ti ti-external-link"></span>Abrir no Showdown</a><button class="btn sm" data-a="copiar"><span class="ti ti-copy"></span>Copiar link</button><button class="btn sm" data-a="baixar"><span class="ti ti-download"></span>Salvar replay</button></div><p class="hs-msg soft"></p>
        <div class="hs-filas">${fila('Seu time', b.meu)}${fila('Time dele', b.time)}${fila('Ele abriu com', b.leads)}</div>
        ${o ? `<div class="hs-dos"><div class="ds-k">Tudo sobre ${esc(o.nome)}</div><div class="ds-arena">${cartao(o)}</div></div>` : ''}`; };
    D.addEventListener('click', async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; const b = lista[sel];
      if (a === 'voltar') { W.classList.remove('ver-det'); return; }
      const msg = t => D.querySelector('.hs-msg').textContent = t;
      if (a === 'copiar') { try { await navigator.clipboard.writeText(link(b)); msg('Link copiado.'); } catch { prompt('Copie o link do replay:', link(b)); } return; }
      msg('Carregando o replay…'); let log; try { log = await pegaLog(b); } catch { msg('Este replay não está salvo no Showdown nem neste navegador.'); return; }
      if (a === 'rever') { if (!window.verReplay) { msg('O replay abre na Arena.'); return; }
        const lado = (log.match(new RegExp('\\|player\\|(p[12])\\|' + String(b.conta).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\|')) || [])[1];
        verReplay(`${b.conta} vs ${b.op}`, log.split('\n'), lado || 'p1'); msg(''); }
      else { const html = `<!DOCTYPE html>\n<meta charset="utf-8">\n<title>${esc(b.conta)} vs ${esc(b.op)}</title>\n<div class="wrapper replay-wrapper"><div class="battle"></div><div class="battle-log"></div><div class="replay-controls"></div></div>\n<script type="text/plain" class="battle-log-data">${log.replace(/\//g, '\\/')}</script>\n<script src="https://play.pokemonshowdown.com/js/replay-embed.js"></script>\n`;
        const u = URL.createObjectURL(new Blob([html], {type: 'text/html'})), l = document.createElement('a'); l.href = u; l.download = `${b.rid}.html`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); msg('Replay salvo nos Downloads (abre em qualquer navegador).'); } });
    L.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) abre(+b.dataset.i); });
    P.addEventListener('click', e => { const b = e.target.closest('[data-pg]'); if (b) { pg += +b.dataset.pg; desenha(); } });
    el.querySelector('.ds-busca').addEventListener('input', e => { const q = id(e.target.value); filtro = q ? lista.filter(b => id(b.op).includes(q)) : lista; pg = 0; desenha(); });
    mede(); if (innerWidth >= 1100) abre(0);
    if (!el.dataset.hsr) { el.dataset.hsr = 1; addEventListener('resize', () => { if (el.isConnected && el.offsetParent) mede(); }); }
  }

  /* Arena: o que se sabe do adversário desta batalha */
  async function painel(nome) {
    const o = (await carregar())[id(nome)];
    if (!o) return `<div class="ds-k">Dossiê</div><p class="ds-carrega">Primeira vez contra <b>${esc(nome)}</b>. Esta batalha fica anotada.</p>`;
    return cartao(o);
  }

  /* todas as batalhas conhecidas (replays + Arena), sem repetir */
  function batalhas() { const t = new Map(); for (const [k, v] of Object.entries(ler(CACHE, {}))) t.set(num(k), v); for (const [k, v] of Object.entries(ler(ARENA, {}))) if (!t.has(num(k))) t.set(num(k), v); return [...t.values()]; }
  window.Dossie = {carregar, preencher, historico, painel, guardarArena, batalhas, logs: () => ler(LOGS, {})};
})();
