/* Arena Orbe, extras: dicas do dossiê na batalha, replay dentro da Arena, avisos (notificação e vibração),
   gestos no celular, atalhos de teclado no PC, alertas do teambuilder e perfil para compartilhar. */
(() => {
const ler = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch (e) { return v; } };
const TC = exports.BattleTypeChart || {};
const tiposDe = e => (DEX[id(e)] || {}).types || [];
const efe = (t, defs) => defs.reduce((m, d) => m * ({0: 1, 1: 2, 2: .5, 3: 0})[((TC[id(d)] || {}).damageTaken || {})[t] ?? 0], 1);
const esp = s => String(s || '').split(',')[0].trim().replace(/-\*$/, '');

/* ---------- 3. dicas do dossiê durante a batalha ---------- */
let OPS = null; const carregaOps = () => OPS || (OPS = window.Dossie ? Dossie.carregar().catch(() => ({})) : Promise.resolve({}));
function dicas(b) {
  const el = $('#dicas'); if (!el) return; const opN = Object.values(b.jog).find(n => id(n) !== id(EU.nome));
  if (!opN || b.fim) { el.classList.add('hide'); return; }
  if (!b.dsO) { if (!b.dsPed) { b.dsPed = 1; carregaOps().then(o => { b.dsO = o[id(opN)] || {nada: 1}; if (B[salaAtiva] === b) dicas(b); }); } return; }
  const o = b.dsO; if (o.nada) { el.classList.add('hide'); return; }
  const op = b.eu === 'p1' ? 'p2' : 'p1', lin = [];
  const ativos = Object.keys(b.ativos).filter(k => k.startsWith(op) && b.ativos[k].hp?.st !== 'fnt').map(k => esp(b.ativos[k].esp));
  if (!ativos.length) { const ld = Object.entries(o.leads || {}).sort((x, y) => y[1] - x[1])[0]; if (ld) lin.push(`<div class="dc"><b>Costuma abrir com</b> ${ld[0].split(' + ').map(m => mini(m) + esc(m)).join(' + ')} <small>${ld[1]}x</small></div>`); }
  for (const e of ativos) { const k = Object.keys(o.golpes || {}).concat(Object.keys(o.itens || {}), Object.keys(o.teras || {})).find(x => id(x) === id(e)) || e;
    const g = (o.golpes || {})[k] || [], it = (o.itens || {})[k] || [], te = (o.teras || {})[k] || [], hb = (o.habs || {})[k] || [];
    if (!g.length && !it.length && !te.length) continue;
    lin.push(`<div class="dc">${mini(e)}<b>${esc(e)}</b>${it.length ? ` <span>@ ${esc(it.join(' / '))}</span>` : ''}${te.length ? ` <span class="te">Tera ${esc(te.join(' / '))}</span>` : ''}${hb.length ? ` <span>${esc(hb.join(' / '))}</span>` : ''}${g.length ? `<small>Já usou: ${esc(g.join(', '))}</small>` : ''}</div>`); }
  el.innerHTML = lin.length ? `<div class="ds-k"><i class="ti ti-bulb"></i> O que ${esc(opN)} já mostrou (${o.v}V-${o.d}D contra ele)</div>${lin.join('')}` : '';
  el.classList.toggle('hide', !lin.length);
}

/* ---------- 4. replay dentro da Arena (a mesma cena da batalha) ---------- */
const dlg = document.createElement('dialog'); dlg.id = 'dRep'; dlg.className = 'rep';
dlg.innerHTML = `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0" id="repT">Replay</h3><button class="btn" data-rx aria-label="Fechar"><span class="ti ti-x"></span></button></div>
 <div class="rep-tela"><iframe id="repF" title="Replay da partida"></iframe></div>
 <div class="row rep-ctl"><button class="btn" data-rv="reset" aria-label="Do começo"><span class="ti ti-player-skip-back"></span></button><button class="btn" data-rv="-1" aria-label="Turno anterior"><span class="ti ti-player-track-prev"></span></button><button class="btn-liq mag" data-liq="999" data-rv="play" id="repP" aria-label="Tocar ou pausar"><span class="ti ti-player-pause"></span></button><button class="btn" data-rv="1" aria-label="Próximo turno"><span class="ti ti-player-track-next"></span></button><button class="btn" data-rv="fim" aria-label="Ir para o fim"><span class="ti ti-player-skip-forward"></span></button><span class="soft" id="repE"></span>
 <select id="repV" aria-label="Velocidade"><option value="lenta">Lenta</option><option value="normal" selected>Normal</option><option value="rapida">Rápida</option><option value="turbo">Turbo</option></select></div></div>`;
document.body.append(dlg);
let REP = null;
function verReplay(titulo, linhas, lado) {
  $('#repT').textContent = titulo; $('#repE').textContent = 'Carregando…'; const f = $('#repF');
  f.onload = () => { try { const S = f.contentWindow.SD; S.replay('arena', linhas, lado || 'p1'); REP = S; } catch (e) { $('#repE').textContent = 'Não deu para abrir o replay.'; } };
  f.src = 'sd-cena.html?v=23'; dlg.showModal();
  clearInterval(dlg.tk); dlg.tk = setInterval(() => { if (!REP) return; let e; try { e = REP.estado(); } catch (x) { return; } if (!e) return;
    $('#repE').textContent = (e.fim ? 'Fim · ' : '') + (e.turno ? 'Turno ' + e.turno : 'Início') + (e.total ? ' de ' + e.total : '');
    $('#repP').innerHTML = `<span class="ti ti-player-${e.pausado || e.fim ? 'play' : 'pause'}"></span>`; }, 300);
}
dlg.addEventListener('click', e => { const v = e.target.closest('[data-rv]')?.dataset.rv;
  if (e.target.closest('[data-rx]') || e.target === dlg) return dlg.close();
  if (!v || !REP) return; const S = REP;
  if (v === 'play') { const st = S.estado(); if (st.fim) { S.reset(); S.play(); } else st.pausado ? S.play() : S.pause(); }
  else if (v === 'reset') { S.reset(); S.play(); } else if (v === 'fim') S.turno(Infinity); else S.passo(+v); });
$('#repV').onchange = e => REP && REP.velocidade(e.target.value);
dlg.addEventListener('close', () => { clearInterval(dlg.tk); REP = null; $('#repF').src = 'about:blank'; });
window.verReplay = verReplay;
window.reverArena = sala => { const b = B[sala]; if (b && b.raw) return verReplay(Object.values(b.jog).join(' vs '), b.raw.filter(l => !l.startsWith('|request|')), b.eu);
  const x = (window.Dossie ? Dossie.logs() : {})[sala]; if (x) { const lado = (x.log.match(new RegExp('\\|player\\|(p[12])\\|' + (x.conta || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\|')) || [])[1]; verReplay(`${x.conta} vs ${x.op}`, x.log.split('\n'), lado); } };

/* ---------- 5. avisos: partida encontrada e sua vez ---------- */
const AV = 'orbe-avisos', avisosOn = () => localStorage.getItem(AV) === '1';
function avisa(titulo, corpo, tag) {
  try { navigator.vibrate && navigator.userActivation?.hasBeenActive && navigator.vibrate(tag === 'achou' ? [180, 80, 180] : 120); } catch (e) {}
  if (!avisosOn() || !document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return;
  const op = {body: corpo, tag, icon: 'icone-192.png', badge: 'icone-192.png', renotify: true};
  if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(titulo, op)).catch(() => {});
  else try { new Notification(titulo, op); } catch (e) {}
}

/* ganchos na batalha */
const _bat = batalha;
batalha = function (sala, linhas) {
  const nova = !B[sala];
  _bat(sala, linhas);
  const b = B[sala]; if (!b) return;
  /* batalha antiga que o servidor reabriu ao entrar: se já terminou, sai dela e não mostra */
  /* só sai se ela JÁ veio terminada ao entrar; partida jogada agora fica na tela até você sair */
  if (nova && AUTO.has(sala)) { AUTO.delete(sala); if (b.fim) sair(sala); return; }
  AUTO.delete(sala);
  if (nova) avisa('Partida encontrada!', Object.values(b.jog).join(' vs ') || 'A batalha vai começar.', 'achou');
  const rq = linhas.find(l => l.startsWith('|request|') && l.length > 10);
  if (rq && b.req && !b.req.wait && (document.hidden || nova)) avisa('Sua vez', (b.req.teamPreview ? 'Escolha a ordem do time' : 'Turno ' + (b.turno || 1)) + ' · ' + Object.values(b.jog).join(' vs '), 'vez');
  if (sala === salaAtiva) dicas(b);
};
const _dc = desenharControles;
desenharControles = function (b) {
  _dc(b); document.body.classList.toggle('vbfim', !!b.fim);
  if (b.fim && !$('#ctr [data-rever]')) $('#ctr .row')?.insertAdjacentHTML('beforeend', `<button class="btn" data-rever="${esc(b.sala)}"><span class="ti ti-player-play"></span>Rever aqui</button>`);
};
document.addEventListener('click', e => { const r = e.target.closest('[data-rever]'); if (r) reverArena(r.dataset.rever); });
const _db = desenharBatalha;
desenharBatalha = function () { _db(); const b = B[salaAtiva]; if (!b) return;
  const col = $('.colDir'); if (col) { for (const i of ['#dicas', '#dossie']) { const el = $(i); if (el && el.parentElement !== col) col.prepend(el); } }
  dicas(b); };
const _m = mostrar;
mostrar = function (v) { _m(v); document.body.classList.toggle('vb', !$('#vBatalha').classList.contains('hide')); if (v === 'perfil') extrasPerfil(); };
new ResizeObserver(() => document.body.style.setProperty('--ctrH', $('#ctr').offsetHeight + 'px')).observe($('#ctr'));
$('#ctr').insertAdjacentHTML('afterend', '<div class="card dicas hide" id="dicas" aria-live="polite"></div>');

/* ---------- 7. gestos no celular ---------- */
const celular = () => matchMedia('(max-width:760px)').matches;
let t0 = null;
addEventListener('touchstart', e => { if (!celular() || e.touches.length > 1) return; const t = e.touches[0], alvo = e.target;
  t0 = alvo.closest('input,textarea,select,.pf-grade,.sw,.ordem,.log,dialog,.campo,.moves') ? null : {x: t.clientX, y: t.clientY, topo: scrollY <= 0}; }, {passive: true});
addEventListener('touchend', e => { if (!t0) return; const t = e.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y, s = t0; t0 = null;
  /* arrastar para o lado nao troca mais de aba (atrapalhava sem querer); so puxar para baixo no topo atualiza o lobby */
  if (s.topo && dy > 110 && Math.abs(dx) < 50 && !$('#vLobby').classList.contains('hide')) {
    if (!ws || ws.readyState > 1) { conectar(); toast('Reconectando…'); } else { desenharLobby(); toast('Lobby atualizado'); } } }, {passive: true});

/* ---------- 10. atalhos de teclado na batalha ---------- */
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest ? e.target : document.body).closest('input:not([type=checkbox]),textarea,select') || $('#vBatalha').classList.contains('hide') || dlg.open) return;
  const C = $('#ctr'), k = e.key.toLowerCase(); let bt = null;
  if (/^[1-4]$/.test(k)) bt = C.querySelector(`[data-mv="${k}"]:not(:disabled)`) || C.querySelectorAll('[data-al],[data-tp]')[+k - 1];
  else if (k === 'q' || k === 'w') bt = C.querySelectorAll('[data-sw]')[k === 'q' ? 0 : 1];
  else if (k === 't') { const c = $('#teraCk'); if (c) { c.checked = !c.checked; c.dispatchEvent(new Event('change', {bubbles: true})); e.preventDefault(); } return; }
  else if (k === 'escape') bt = C.querySelector('[data-x],[data-undo],[data-cancela],[data-tpz]');
  else if (k === 'enter') bt = C.querySelector('[data-tpok]');
  if (bt) { e.preventDefault(); bt.click(); }
});

/* ---------- 12. alertas do teambuilder ---------- */
const NAT = {Lonely: ['atk', 'def'], Brave: ['atk', 'spe'], Adamant: ['atk', 'spa'], Naughty: ['atk', 'spd'], Bold: ['def', 'atk'], Relaxed: ['def', 'spe'], Impish: ['def', 'spa'], Lax: ['def', 'spd'], Timid: ['spe', 'atk'], Hasty: ['spe', 'def'], Jolly: ['spe', 'spa'], Naive: ['spe', 'spd'], Modest: ['spa', 'atk'], Mild: ['spa', 'def'], Quiet: ['spa', 'spe'], Rash: ['spa', 'spd'], Calm: ['spd', 'atk'], Gentle: ['spd', 'def'], Sassy: ['spd', 'spe'], Careful: ['spd', 'spa']};
const IMUNE = {levitate: 'Ground', eartheater: 'Ground', flashfire: 'Fire', wellbakedbody: 'Fire', waterabsorb: 'Water', stormdrain: 'Water', dryskin: 'Water', voltabsorb: 'Electric', lightningrod: 'Electric', motordrive: 'Electric', sapsipper: 'Grass'};
const VEL = ['tailwind', 'trickroom', 'icywind', 'electroweb', 'thunderwave', 'scaryface', 'bleakwindstorm', 'rocktomb', 'glare', 'nuzzle', 'bulldoze', 'stringshot', 'quash', 'afteryou', 'cottonspore', 'lowsweep'];
const valor = (b, L, ev, iv, n, hp) => hp ? Math.floor((2 * b + iv + Math.floor(ev / 4)) * L / 100) + L + 10 : Math.floor((Math.floor((2 * b + iv + Math.floor(ev / 4)) * L / 100) + 5) * n);
function alertas(time, formato) {
  const out = [], mons = time.filter(s => s && DEX[id(s.especie)]); if (!mons.length) return out;
  const nomes = l => l.map(s => esc(s.especie)).join(', ');
  for (const T of TIPOS.filter(t => t !== 'Stellar')) {
    const fr = [], res = [];
    for (const s of mons) { const im = IMUNE[id(s.hab)] === T, e = im ? 0 : efe(T, tiposDe(s.especie)); if (e > 1) fr.push(s); else if (e < 1) res.push(s); }
    if (fr.length >= 3 && res.length <= 1) out.push(['ruim', `<b>${fr.length} fracos a ${T}</b> (${nomes(fr)}) e ${res.length ? 'só ' + nomes(res) + ' resiste' : 'ninguém resiste'}.`]);
  }
  const vel = mons.filter(s => s.golpes.some(g => VEL.includes(id(g))) || id(s.item) === 'choicescarf');
  if (!vel.length && mons.length >= 4) out.push(['meh', '<b>Sem controle de velocidade.</b> Nenhum Tailwind, Trick Room, Icy Wind, Electroweb, Thunder Wave ou Choice Scarf.']);
  const L0 = /vgc|champions|battlestadium/.test(formato || '') ? 50 : 100;
  for (const s of mons) {
    const d = DEX[id(s.especie)], L = +s.nivel || L0, nat = NAT[s.nat] || [], tot = ST.reduce((a, k) => a + (s.evs[k] || 0), 0), perde = [];
    if (tot > 508) out.push(['ruim', `<b>${esc(s.especie)}</b> tem ${tot} EVs (o máximo é 508).`]);
    for (const k of ST) { const ev = s.evs[k] || 0; if (!ev) continue; if (ev > 252) { out.push(['ruim', `<b>${esc(s.especie)}</b>: ${ev} EVs em ${STN[k]} (máximo 252).`]); continue; }
      const iv = s.ivs[k] ?? 31, n = nat[0] === k ? 1.1 : nat[1] === k ? .9 : 1, alvo = valor(d.baseStats[k], L, ev, iv, n, k === 'hp');
      let m = ev; while (m > 0 && valor(d.baseStats[k], L, m - 1, iv, n, k === 'hp') === alvo) m--; if (ev - m >= 1) perde.push(`${ev - m} em ${STN[k]}`); }
    if (perde.length) out.push(['meh', `<b>${esc(s.especie)}</b> (nível ${L}): EVs que não mudam nada: ${perde.join(', ')}.`]);
    else if (tot && tot < 505) out.push(['ok', `<b>${esc(s.especie)}</b>: sobram ${508 - tot} EVs para distribuir.`]);
  }
  return out;
}
addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('al-box')) window.alAberto = e.target.open }, true);
function desenhaAlertas() {
  if (typeof edit === 'undefined' || edit < 0 || !TIMES[edit]) return; let box = $('#alertas');
  if (!box) { box = document.createElement('div'); box.id = 'alertas'; box.className = 'alertas'; $('#mCartas').before(box); }
  const a = alertas(lerTexto(TIMES[edit].texto || ''), TIMES[edit].formato);
  box.innerHTML = a.length ? `<details class="al-box"${window.alAberto ? ' open' : ''}><summary class="al-t"><i class="ti ti-alert-triangle"></i> Alertas do time <span class="al-n">${a.length}</span><i class="ti ti-chevron-down al-seta"></i></summary><div class="alertas-l">${a.map(([c, t]) => `<div class="al ${c}">${t}</div>`).join('')}</div></details>` : '<div class="al ok"><i class="ti ti-circle-check"></i> Sem alertas: fraquezas cobertas, tem controle de velocidade e nenhum EV desperdiçado.</div>';
}
const _cartas = desenharCartas; desenharCartas = function () { _cartas(); desenhaAlertas(); };
const _grav = gravar; gravar = function (t) { _grav(t); desenhaAlertas(); };
if (!$('#editor').classList.contains('hide')) desenhaAlertas();

/* ---------- Perfil: avisos, partidas da Arena e perfil para compartilhar (13) ---------- */
function minhas() { const eu = id(EU.nome); return window.Dossie ? Dossie.batalhas().filter(x => id(x.conta) === eu && x.res !== '?') : []; }
function resumo() {
  const bs = minhas(), v = bs.filter(x => x.res === 'V').length, mons = {};
  for (const x of bs) for (const m of x.usados || []) { const o = mons[m] = mons[m] || {j: 0, v: 0}; o.j++; if (x.res === 'V') o.v++; }
  return {v, d: bs.length - v, top: Object.entries(mons).sort((a, b) => b[1].v - a[1].v || b[1].j - a[1].j).slice(0, 6).map(([m, o]) => [m, o.v, o.j])};
}
function extrasPerfil() {
  const P = $('#vPerfil'); if (!P) return;
  if (!$('#pfAvisos')) {
    P.querySelector('.pf-cab .row').insertAdjacentHTML('beforeend', '<button class="btn" id="pfShare"><span class="ti ti-share"></span>Compartilhar perfil</button>');
    P.children[1].insertAdjacentHTML('beforeend', `<label class="pf-sw" id="pfAvisos"><span><b>Avisar partida e sua vez</b><small>Notificação e vibração quando achar partida ou chegar sua vez com a Arena em segundo plano.</small></span><input type="checkbox" id="pfAvCk"></label>`);
    P.insertAdjacentHTML('beforeend', '<div class="card" id="pfJogos"></div>');
    $('#pfAvCk').onchange = async e => { if (e.target.checked && 'Notification' in window && Notification.permission !== 'granted') { const r = await Notification.requestPermission(); if (r !== 'granted') { e.target.checked = false; toast('O navegador bloqueou as notificações.'); return; } }
      localStorage.setItem(AV, e.target.checked ? '1' : '0'); toast(e.target.checked ? 'Avisos ligados' : 'Avisos desligados'); };
    $('#pfShare').onclick = compartilhar;
    $('#pfJogos').addEventListener('click', e => { const r = e.target.closest('[data-rsala]'); if (r) reverArena(r.dataset.rsala); });
  }
  $('#pfAvCk').checked = avisosOn();
  const logs = window.Dossie ? Object.entries(Dossie.logs()).sort((a, b) => b[1].t - a[1].t) : [], r = resumo();
  $('#pfJogos').innerHTML = `<h3 style="margin-top:0">Suas partidas na Arena</h3>${r.v + r.d ? `<p class="soft">${r.v}V-${r.d}D com ${esc(EU.nome)} (replays e Arena).</p>` : ''}
   ${logs.length ? `<div class="pf-jogos">${logs.map(([s, x]) => `<div class="pfj"><span class="res ${x.res === 'V' ? 'v' : x.res === 'D' ? 'd' : ''}">${x.res === '?' ? '–' : x.res}</span><b>vs ${esc(x.op)}</b><small class="soft">${new Date(x.t * 1000).toLocaleDateString('pt-BR')}</small><button class="btn" data-rsala="${esc(s)}"><span class="ti ti-player-play"></span>Rever</button></div>`).join('')}</div>` : '<p class="soft">As partidas jogadas aqui aparecem nesta lista para rever turno a turno.</p>'}`;
}
function compartilhar() {
  const x = pfLe(), r = resumo(), d = {n: EU.nome, a: avNome(EU.avatar || x.avatar || '1'), s: x.status || '', v: r.v, d: r.d, top: r.top,
    t: TIMES.slice(0, 3).map(t => ({n: t.nome, m: lerTexto(t.texto || '').map(s => s.especie)}))};
  const cod = btoa(unescape(encodeURIComponent(JSON.stringify(d)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const url = new URL('perfil.html#' + cod, location.href).href;
  if (navigator.share) navigator.share({title: 'Perfil de ' + EU.nome + ' na Orbe Arena', url}).catch(() => {});
  else navigator.clipboard.writeText(url).then(() => toast('Link do perfil copiado')).catch(() => prompt('Link do perfil:', url));
}

/* ---------- golpes: eficácia contra cada adversário em campo (2×, ½×, 0×), para quem não decorou a tabela de tipos ---------- */
function marcaEf() {
  const b = B[salaAtiva]; if (!b || !b.eu) return; const op = b.eu === 'p1' ? 'p2' : 'p1';
  const fo = Object.keys(b.ativos).filter(k => k.startsWith(op)).sort().map(k => b.ativos[k]).filter(a => a && a.hp?.st !== 'fnt'); if (!fo.length) return;
  $$('#ctr .mvb').forEach(bt => { if (bt.querySelector('.mv-ef')) return; const mv = MOV[id(bt.querySelector('b')?.textContent || '')];
    if (!mv || mv.category === 'Status' || !mv.type) return;
    const ch = fo.map(a => { const e = esp(a.esp), m = efe(mv.type, a.tera && a.tera !== 'Stellar' ? [a.tera] : tiposDe(e)); /* depois da Tera vale o tipo Tera (Stellar mantém os tipos) */
      return `<i class="${m > 1 ? 'bom' : m === 0 ? 'nulo' : m < 1 ? 'ruim' : ''}" title="${esc(e)}${a.tera ? ' (Tera ' + esc(a.tera) + ')' : ''}: ${m > 1 ? 'super efetivo' : m === 0 ? 'não afeta' : m < 1 ? 'pouco efetivo' : 'normal'}">${m === .25 ? '¼' : m === .5 ? '½' : m}×</i>`; }).join('');
    bt.insertAdjacentHTML('beforeend', `<span class="mv-ef">${ch}</span>`); });
}
if ($('#ctr')) new MutationObserver(marcaEf).observe($('#ctr'), {childList: true});
window.marcaEf = marcaEf;
})();
