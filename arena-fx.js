/* Arena Orbe: animações de batalha, fundo com clima, efeitos de campo, música e sons,
   bolha com info do Pokémon e calculadoras em tempo real (velocidade e dano). */
(() => {
const TC = exports.BattleTypeChart || {};
const COR = {Normal:'#a8a77a',Fire:'#ee8130',Water:'#6390f0',Electric:'#f7d02c',Grass:'#7ac74c',Ice:'#96d9d6',Fighting:'#c22e28',Poison:'#a33ea1',Ground:'#e2bf65',Flying:'#a98ff3',Psychic:'#f95587',Bug:'#a6b91a',Rock:'#b6a136',Ghost:'#735797',Dragon:'#6f35fc',Dark:'#705746',Steel:'#b7b7ce',Fairy:'#d685ad',Stellar:'#40b5a5'};
const TIPOS = Object.keys(COR).filter(t => t !== 'Stellar');
const pos_ = s => String(s || '').slice(0, 3).replace(':', '');
const lado_ = s => String(s || '').slice(0, 2);
const dorme = ms => new Promise(r => setTimeout(r, ms));
const lite = () => document.documentElement.classList.contains('lite');
let ANIM = localStorage.getItem('orbe-anim') !== '0';

/* ---------- números ---------- */
const mult = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
const stat = (b, L, ev, iv, nat, hp) => hp ? Math.floor((2 * b + iv + Math.floor(ev / 4)) * L / 100) + L + 10 : Math.floor((Math.floor((2 * b + iv + Math.floor(ev / 4)) * L / 100) + 5) * nat);
const nivel = det => +((/, L(\d+)/.exec(det || '') || [])[1] || 100);
function ef(tipo, defs) { let m = 1; for (const t of defs) { const d = (TC[id(t)] || {}).damageTaken || {}; m *= ({0: 1, 1: 2, 2: .5, 3: 0})[d[tipo] ?? 0]; } return m; }
const tiposDe = m => m.tera && m.tera !== 'Stellar' ? [m.tera] : ((DEX[id(m.esp)] || {}).types || []);
const X = b => b.x || (b.x = {vis: {}, lado: {p1: {}, p2: {}, p3: {}, p4: {}}, campo: {}, est: {p1: {ko: 0, dano: 0, maior: ['', 0]}, p2: {ko: 0, dano: 0, maior: ['', 0]}}, ultMove: {}});
const vis = (b, s) => { const x = X(b), k = lado_(s) + ':' + nomeId(s); return x.vis[k] || (x.vis[k] = {moves: [], item: '', hab: ''}); };

/* ---------- sons (WebAudio, originais) ---------- */
const Som = {ctx: null, mus: localStorage.getItem('orbe-musica') === '1', sfx: localStorage.getItem('orbe-sfx') !== '0', vol: null, tick: null, passo: 0, prox: 0};
function ctx() { if (!Som.ctx) { Som.ctx = new (window.AudioContext || window.webkitAudioContext)(); Som.vol = Som.ctx.createGain(); Som.vol.gain.value = .5; Som.vol.connect(Som.ctx.destination); } if (Som.ctx.state === 'suspended') Som.ctx.resume(); return Som.ctx; }
function tom(f, t, dur, tipo, v, f2) { const c = Som.ctx, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(Som.vol); o.start(t); o.stop(t + dur + .02); }
function ruido(t, dur, v, freq) { const c = Som.ctx, n = c.createBufferSource(), buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = buf; const f = c.createBiquadFilter(); f.type = freq > 3000 ? 'highpass' : 'lowpass'; f.frequency.value = freq; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); n.connect(f); f.connect(g); g.connect(Som.vol); n.start(t); }
function sfx(q) { return; /* sem bipes feitos à mão; o som da batalha é só o do Showdown */ if (!Som.sfx || lite() || window.SDCena) return; /* com a cena do Showdown o som é só o dela (e o mudo dela vale) */ try { const c = ctx(), t = c.currentTime; ({
  golpe: () => tom(300, t, .12, 'square', .05, 600),
  dano: () => { ruido(t, .18, .25, 1400); tom(140, t, .15, 'square', .06, 70); },
  super: () => { tom(660, t, .08, 'square', .06); tom(990, t + .08, .12, 'square', .06); },
  ko: () => tom(520, t, .7, 'sawtooth', .07, 60),
  entra: () => { tom(400, t, .08, 'triangle', .1, 800); tom(800, t + .07, .12, 'triangle', .08, 1200); },
  cura: () => { tom(700, t, .1, 'sine', .08); tom(1050, t + .1, .15, 'sine', .07); },
  campo: () => { for (let i = 0; i < 4; i++) tom(400 + i * 150, t + i * .06, .14, 'triangle', .06); },
})[q]?.(); } catch (e) {} }

/* música: loop chiptune original em lá menor, 150 bpm, 4 compassos */
const N = n => 440 * Math.pow(2, (n - 69) / 12);
const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
const MEL = [[76, 0, 74, 72, 0, 74, 76, 0, 79, 0, 76, 0, 74, 0, 72, 0], [72, 0, 72, 74, 0, 72, 69, 0, 72, 0, 0, 74, 72, 0, 69, 0], [67, 0, 72, 0, 76, 0, 74, 72, 0, 72, 74, 0, 76, 0, 79, 0], [79, 0, 78, 79, 0, 78, 74, 0, 71, 0, 74, 0, 79, 0, 0, 0]];
function agenda() {
  const c = Som.ctx, dt = 60 / 150 / 4;
  while (Som.prox < c.currentTime + .12) {
    const t = Som.prox, s = Som.passo % 16, bar = Math.floor(Som.passo / 16) % 4, ch = PROG[bar];
    if ([0, 3, 6, 8, 11, 14].includes(s)) tom(N(ch[0] - 24), t, dt * 1.6, 'square', .05);
    tom(N(ch[s % 3] + 12), t, dt * .8, 'triangle', .025);
    const m = MEL[bar][s]; if (m) tom(N(m), t, dt * 1.8, 'square', .03);
    if (s % 8 === 0) tom(150, t, .12, 'sine', .25, 40);
    if (s % 8 === 4) ruido(t, .12, .12, 2500);
    if (s % 2 === 1) ruido(t, .03, .04, 7000);
    Som.prox += dt; Som.passo++;
  }
}
function musica(on) {
  Som.mus = on; localStorage.setItem('orbe-musica', on ? '1' : '0');
  clearInterval(Som.tick); Som.tick = null;
  if (on) { const c = ctx(); Som.prox = c.currentTime + .05; Som.tick = setInterval(() => { if (!document.hidden) agenda(); else Som.prox = Som.ctx.currentTime + .05; }, 25); }
  botoes();
}

/* ---------- fila: uma linha por vez, com pausa para a animação ---------- */
const _bat = batalha, _db = desenharBatalha, _dc = desenharControles;
const FILAS = {}; let QUIETO = false;
batalha = function (sala, linhas) { const f = FILAS[sala] || (FILAS[sala] = {l: [], vai: false}); f.l.push(...linhas); if (!f.vai) bomba(sala); };
async function bomba(sala) {
  const f = FILAS[sala]; f.vai = true;
  while (f.l.length) {
    const l = f.l.shift(), rapido = window.SDCena || !ANIM || lite() || f.l.length > 60 || document.hidden || sala !== salaAtiva;
    const b0 = B[sala], antes = b0 ? pre(b0, l) : null;
    QUIETO = rapido; _bat(sala, [l]); QUIETO = false;
    const b = B[sala]; if (!b) continue;
    const ms = pos(b, l, antes);
    if (!rapido && ms) { const lg = $('#legenda'), u = b.log[b.log.length - 1]; if (lg && u) { lg.textContent = u[0]; lg.className = 'legenda vidro on ' + (u[1] || ''); } efeitos(b); await dorme(ms); }
  }
  f.vai = false; if (B[sala] && sala === salaAtiva) desenharBatalha();
}
function pre(b, l) { const p = l.split('|'); if (/^-(damage|heal|sethp)$/.test(p[1])) return b.ativos[pos_(p[2])]?.hp?.pct ?? 100; return null; }
function pos(b, l, antes) {
  const p = l.split('|'), c = p[1], x = X(b); b.fx = b.fx || {};
  const fr = /\[from\] ability: ([^|]+)\|\[of\] (p\d[a-d]?: [^|]+)/.exec(l); if (fr) vis(b, fr[2]).hab = fr[1];
  const fi = /\[from\] item: ([^|]+)/.exec(l); if (fi && p[2] && /^p\d/.test(p[2]) && !/\[of\]/.test(l)) vis(b, p[2]).item = fi[1];
  switch (c) {
    case 'switch': case 'drag': case 'replace': { const k = pos_(p[2]), a = b.ativos[k]; if (a) { a.lv = nivel(p[3]); a.bst = {}; } b.fx[k] = 'entra'; sfx('entra'); return 1000; }
    case 'move': { const v = vis(b, p[2]); if (!v.moves.includes(p[3])) v.moves.push(p[3]); x.ultMove[lado_(p[2])] = p[3];
      const mv = MOV[id(p[3])] || {}; b.golpe = [pos_(p[2]), p[4] && /^p\d/.test(p[4]) ? pos_(p[4]) : '', COR[mv.type] || '#fff', mv.category === 'Status' ? 'status' : (mv.flags || {}).contact ? 'contato' : 'especial'];
      if (id(p[3]) === 'trickroom') x.trQuem = lado_(p[2]); sfx('golpe'); return 1300; }
    case '-damage': case '-heal': case '-sethp': { const k = pos_(p[2]), a = b.ativos[k]; if (!a || antes == null) return 0; const d = (a.hp?.pct ?? 0) - antes; if (!d) return 0;
      b.fx[k] = d < 0 ? 'hit' : 'cura'; b.num = b.num || {}; b.num[k] = (d > 0 ? '+' : '') + d + '%';
      if (d < 0) { const o = lado_(p[2]) === 'p1' ? 'p2' : 'p1', e = x.est[o]; if (e) { e.dano += -d; if (-d > e.maior[1]) e.maior = [x.ultMove[o] || '', -d]; } }
      sfx(d < 0 ? 'dano' : 'cura'); return 1000; }
    case 'faint': { const k = pos_(p[2]); b.fx[k] = 'ko'; const o = lado_(p[2]) === 'p1' ? 'p2' : 'p1'; if (x.est[o]) x.est[o].ko++; sfx('ko'); return 1300; }
    case '-supereffective': b.flash = 1; sfx('super'); return 700;
    case '-crit': b.flash = 1; return 700;
    case '-ability': vis(b, p[2]).hab = p[3]; return 900;
    case '-item': case '-enditem': vis(b, p[2]).item = p[3]; return 700;
    case '-boost': case '-unboost': { const a = b.ativos[pos_(p[2])]; if (a) { a.bst = a.bst || {}; a.bst[p[3]] = Math.max(-6, Math.min(6, (a.bst[p[3]] || 0) + (c === '-boost' ? 1 : -1) * +p[4])); } b.fx[pos_(p[2])] = c === '-boost' ? 'sobe' : 'desce'; return 900; }
    case '-setboost': { const a = b.ativos[pos_(p[2])]; if (a) { a.bst = a.bst || {}; a.bst[p[3]] = +p[4]; } return 0; }
    case '-clearboost': case '-clearnegativeboost': { const a = b.ativos[pos_(p[2])]; if (a) a.bst = {}; return 0; }
    case '-clearallboost': for (const a of Object.values(b.ativos)) a.bst = {}; return 0;
    case '-sidestart': { const s = lado_(p[2]), n = p[3].replace('move: ', ''); x.lado[s][n] = b.turno; sfx('campo'); return 1000; }
    case '-sideend': { const s = lado_(p[2]), n = p[3].replace('move: ', ''); delete x.lado[s][n]; return 0; }
    case '-fieldstart': { const n = p[2].replace('move: ', ''); x.campo[n] = {t: b.turno, quem: n === 'Trick Room' ? x.trQuem : (/\[of\] (p\d)/.exec(l) || [])[1]}; sfx('campo'); return 1000; }
    case '-fieldend': delete x.campo[p[2].replace('move: ', '')]; return 0;
    case '-weather': return p[2] !== 'none' && !l.includes('[upkeep]') ? 1000 : 0;
    case 'turn': return 700;
  }
  return 0;
}

/* ---------- desenho ---------- */
desenharBatalha = function () {
  if (QUIETO) return; const b = B[salaAtiva]; if (!b) return; _db();
  const ks = Object.keys(b.ativos).sort(), op = ks.filter(k => !k.startsWith(b.eu)), eu = ks.filter(k => k.startsWith(b.eu));
  $$('#ladoOp .mon').forEach((el, i) => el.dataset.k = op[i]); $$('#ladoEu .mon').forEach((el, i) => el.dataset.k = eu[i]);
  const ksA = Object.keys(b.ativos).filter(k => !k.endsWith('z')), meuL = b.eu || 'p1';
  cp0: { const cp0 = $('#campo'); cp0.classList.toggle('previa', !!(b.prev && !ksA.length));
    if (b.prev && !ksA.length) { const grade = (s, lista) => `<div class="pv"><span class="pvt">${esc(b.jog[s] || s)}</span><div class="pvg">${lista.map(e => e.replace(/-\*$/, '')).map((e, i) => `<div class="pvm" data-k="${s}z${i}" data-esp="${esc(e)}">${img(e, false)}<span>${esc(e)}</span></div>`).join('')}</div></div>`;
      const dele = Object.keys(b.prev).find(s => s !== meuL); $('#ladoOp').innerHTML = dele ? grade(dele, b.prev[dele]) : ''; $('#ladoEu').innerHTML = b.prev[meuL] ? grade(meuL, b.prev[meuL]) : ''; } }
  const NB = {atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe', accuracy: 'Prec', evasion: 'Esq'};
  $$('#campo .mon[data-k]').forEach(el => { const bs = Object.entries(b.ativos[el.dataset.k]?.bst || {}).filter(([, n]) => n); if (bs.length) el.querySelector('.hpbox')?.insertAdjacentHTML('beforeend', `<div class="bst">${bs.map(([z, n]) => `<span class="${n > 0 ? 'up' : 'dn'}" title="${n > 0 ? '+' : ''}${n}">${+mult(n).toFixed(2)}× ${NB[z] || z}</span>`).join('')}</div>`); });
  const cp = $('#campo'), x = X(b); cp.dataset.clima = b.clima || '';
  if (cp.dataset.sala !== salaAtiva) { cp.dataset.sala = salaAtiva; const BG = ['aquacordetown', 'beach', 'city', 'dampcave', 'darkbeach', 'darkcity', 'darkmeadow', 'deepsea', 'desert', 'earthycave', 'elite4drake', 'forest', 'icecave', 'leaderwallace', 'library', 'meadow', 'orasdesert', 'orassea', 'skypillar']; let h = 0; for (const ch of salaAtiva) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const bg = BG[h % BG.length];
    cp.style.setProperty('--bg', `url(https://play.pokemonshowdown.com/sprites/gen6bgs/bg-${bg}.jpg)`); }
  if (!$('#legenda')) cp.insertAdjacentHTML('beforeend', '<div id="legenda" class="legenda vidro" data-liq="14" aria-live="polite"></div>'); cp.classList.toggle('tr', !!x.campo['Trick Room']);
  /* efeitos de campo no canto de quem ativou */
  const dur = {Tailwind: 4, Reflect: 5, 'Light Screen': 5, 'Aurora Veil': 5, 'Trick Room': 5, Safeguard: 5, Mist: 5};
  const resta = (n, t) => dur[n] ? ` · ${Math.max(1, dur[n] - (b.turno - t))}` : '';
  const chip = (n, t, extra) => `<span class="fxc vidro ${id(n)}" data-liq="999">${esc(n)}${resta(n, t)}${extra || ''}</span>`;
  const meu = b.eu || 'p1', dele = meu === 'p1' ? 'p2' : 'p1';
  const deCampo = s => Object.entries(x.campo).filter(([, v]) => v.quem === s).map(([n, v]) => chip(n, v.t)).join('');
  const neutro = Object.entries(x.campo).filter(([, v]) => !v.quem || ![meu, dele].includes(v.quem)).map(([n, v]) => chip(n, v.t)).join('');
  let cantos = cp.querySelector('.cantos'); if (!cantos) { cantos = document.createElement('div'); cantos.className = 'cantos'; cp.append(cantos); }
  cantos.innerHTML = `<div class="cn op">${Object.entries(x.lado[dele] || {}).map(([n, t]) => chip(n, t)).join('')}${deCampo(dele)}</div><div class="cn eu">${Object.entries(x.lado[meu] || {}).map(([n, t]) => chip(n, t)).join('')}${deCampo(meu)}</div><div class="cn mid">${neutro}</div>`;
  painel(b);
};
desenharControles = function (b) { _dc(b); anotar(b); };
function efeitos(b) {
  const cp = $('#campo'); if (!cp) return;
  for (const [k, cls] of Object.entries(b.fx || {})) { const el = cp.querySelector(`.mon[data-k="${k}"]`); if (!el) continue; el.classList.remove('atk', 'hit', 'ko', 'entra', 'cura'); void el.offsetWidth; el.classList.add(cls);
    if (b.num && b.num[k]) { const s = document.createElement('span'); s.className = 'dmg' + (b.num[k][0] === '+' ? ' cura' : ''); s.textContent = b.num[k]; el.append(s); setTimeout(() => s.remove(), 1100); } }
  if (b.golpe) { const [de, para, cor, tipo] = b.golpe, at = cp.querySelector(`.mon[data-k="${de}"]`), a = at && at.querySelector('img'), z = para && para !== de ? cp.querySelector(`.mon[data-k="${para}"] img`) : null;
    if (a && tipo === 'status') { at.style.setProperty('--cor', cor); at.classList.remove('aura'); void at.offsetWidth; at.classList.add('aura'); }
    else if (a && z) { const r0 = cp.getBoundingClientRect(), ra = a.getBoundingClientRect(), rz = z.getBoundingClientRect(), dx = rz.left + rz.width / 2 - (ra.left + ra.width / 2), dy = rz.top + rz.height / 2 - (ra.top + ra.height / 2);
      if (tipo === 'contato') a.animate([{transform: 'none'}, {transform: `translate(${dx * .8}px,${dy * .8}px) scale(1.08)`, offset: .45}, {transform: `translate(${dx * .8}px,${dy * .8}px)`, offset: .55}, {transform: 'none'}], {duration: 900, easing: 'cubic-bezier(.5,0,.3,1)'});
      else { a.animate([{transform: 'none', filter: 'none'}, {transform: 'scale(1.06)', filter: `drop-shadow(0 0 14px ${cor})`}, {transform: 'none', filter: 'none'}], {duration: 700});
        const o = document.createElement('i'); o.className = 'proj'; o.style.color = cor; cp.append(o); const x0 = ra.left - r0.left + ra.width / 2 - 14, y0 = ra.top - r0.top + ra.height / 2 - 14;
        o.animate([{transform: `translate(${x0}px,${y0}px) scale(.5)`, opacity: 0}, {transform: `translate(${x0}px,${y0}px) scale(.9)`, opacity: 1, offset: .25}, {transform: `translate(${x0 + dx}px,${y0 + dy}px) scale(1.6)`, opacity: .3}], {duration: 850, easing: 'cubic-bezier(.4,0,.7,1)'}).onfinish = () => o.remove(); } }
    else if (a) a.animate([{transform: 'none'}, {transform: 'translateY(-14px)'}, {transform: 'none'}], {duration: 600}); }
  if (b.flash && !window.SDCena) { cp.classList.remove('flash'); void cp.offsetWidth; cp.classList.add('flash'); }
  b.fx = {}; b.num = {}; b.golpe = null; b.flash = 0;
}

/* ---------- velocidade ---------- */
function meuMon(b, k) { const r = b.req; if (!r || !r.side) return null; const i = 'abcd'.indexOf(k[2]); const ats = r.side.pokemon.filter(m => m.active); return ats[i] || null; }
function velocidade(b, k) {
  const a = b.ativos[k], x = X(b), s = lado_(k); if (!a) return null;
  let f = mult((a.bst || {}).spe || 0) * (x.lado[s]?.Tailwind != null ? 2 : 1) * (a.hp?.st === 'par' ? .5 : 1);
  const eu = s === b.eu ? meuMon(b, k) : null;
  if (eu && eu.stats) { const it = id(eu.item); return {lo: Math.floor(eu.stats.spe * f * (it === 'choicescarf' ? 1.5 : 1)), hi: null}; }
  const d = DEX[id(a.esp)]; if (!d) return null; const L = a.lv || 100, v = vis(b, s + ': ' + a.nome);
  const sc = id(v.item) === 'choicescarf' ? 1.5 : 1;
  return {lo: Math.floor(stat(d.baseStats.spe, L, 0, 31, 1) * f * sc), hi: Math.floor(stat(d.baseStats.spe, L, 252, 31, 1.1) * f * sc), scarf: Math.floor(stat(d.baseStats.spe, L, 252, 31, 1.1) * f * 1.5), temScarf: sc > 1};
}
function ordemVel(b) {
  const x = X(b), tr = !!x.campo['Trick Room'], ks = Object.keys(b.ativos).filter(k => b.ativos[k].hp?.st !== 'fnt');
  const vs = ks.map(k => ({k, v: velocidade(b, k), a: b.ativos[k]})).filter(o => o.v).sort((p, q) => (q.v.hi ?? q.v.lo) - (p.v.hi ?? p.v.lo));
  if (tr) vs.reverse(); vs.tr = tr; return vs;
}
function painel(b) {
  let pn = $('#painelBat'); if (!pn) { pn = document.createElement('div'); pn.id = 'painelBat'; pn.className = 'card painel vidro'; pn.dataset.liq = '22';
    const card = $('#log').closest('.card'), col = document.createElement('div'); col.className = 'colDir'; card.before(col); col.append(card, pn); }
  const x = X(b), tr = !!x.campo['Trick Room'], vs = ordemVel(b);
  const meu = b.eu || 'p1', dele = meu === 'p1' ? 'p2' : 'p1', e1 = x.est[meu], e2 = x.est[dele];
  pn.innerHTML = `<div><h3>Dano dos seus golpes</h3><div id="calcDano">${b.calcHtml || '<p class="soft" style="margin:0">Aparece na sua vez de atacar.</p>'}</div></div><div><h3>Ordem de velocidade${tr ? ' <span class="fxc trickroom">Trick Room: o mais lento age antes</span>' : ''}</h3>
   <div class="vel">${vs.map((o, i) => `<div class="${o.k.startsWith(meu) ? 'eu' : 'op'}"><span class="n">${i + 1}</span>${mini(o.a.esp)}<b>${esc(o.a.nome)}</b><span class="vv">${o.v.hi ? `${o.v.lo}–${o.v.hi}${o.v.temScarf ? ' (Scarf)' : `<small> · Scarf ${o.v.scarf}</small>`}` : o.v.lo}</span></div>`).join('') || '<p class="soft">Aparece quando a batalha começa.</p>'}</div>
   <p class="note" style="margin:6px 0 0">Seu número é o real. Do oponente: sem investimento até 252 EVs com natureza +Spe. Conta boosts, Tailwind e paralisia.</p></div>
   ${e1 && e2 ? `<div><h3>Estatísticas</h3><div class="est"><div><small>Nocautes</small><b>${e1.ko} <span class="soft">x</span> ${e2.ko}</b></div><div><small>Dano causado</small><b>${e1.dano}% <span class="soft">x</span> ${e2.dano}%</b></div>
   <div><small>Seu maior golpe</small><b>${e1.maior[1] ? `${esc(e1.maior[0])} ${e1.maior[1]}%` : '–'}</b></div><div><small>Maior golpe dele</small><b>${e2.maior[1] ? `${esc(e2.maior[0])} ${e2.maior[1]}%` : '–'}</b></div></div></div>` : ''}`;
}

/* ---------- calculadora de dano nos botões de golpe ---------- */
function dano(b, eu, k, mv, alvo, tera) {
  let BP = mv.basePower || 0; if (mv.category === 'Status') return null;
  /* golpes pelo peso: Grass Knot e Low Kick pelo peso do alvo; Heavy Slam e Heat Crash pela razão entre os pesos */
  const peso = s => (DEX[id(s)] || {}).weightkg || 0, mid = id(mv.name);
  if (mid === 'grassknot' || mid === 'lowkick') { const w = peso(alvo.esp); BP = !w ? 0 : w < 10 ? 20 : w < 25 ? 40 : w < 50 ? 60 : w < 100 ? 80 : w < 200 ? 100 : 120; }
  else if (mid === 'heavyslam' || mid === 'heatcrash') { const pa = peso(eu.details.split(',')[0]), pd = peso(alvo.esp), r = pd ? pa / pd : 0; BP = !pa || !pd ? 0 : r >= 5 ? 120 : r >= 4 ? 100 : r >= 3 ? 80 : r >= 2 ? 60 : 40; }
  if (!BP) return null;
  if (['eruption', 'waterspout', 'dragonenergy'].includes(mv.id)) { const [h, m] = eu.condition.split(' ')[0].split('/').map(Number); BP = Math.max(1, Math.floor(150 * h / m)); }
  const fis = mv.category === 'Physical', a = b.ativos[k] || {}, L = nivel(eu.details), it = id(eu.item);
  const bA = (a.bst || {})[fis ? 'atk' : 'spa'] || 0, it15 = it === (fis ? 'choiceband' : 'choicespecs') ? 1.5 : 1;
  const A = Math.floor(Math.floor(eu.stats[fis ? 'atk' : 'spa'] * mult(bA)) * it15), Ac = Math.floor(Math.floor(eu.stats[fis ? 'atk' : 'spa'] * mult(Math.max(bA, 0))) * it15);
  const d = DEX[id(alvo.esp)]; if (!d) return null; const Lt = alvo.lv || 100, ds = fis ? 'def' : 'spd', bDs = (alvo.bst || {})[ds] || 0, bD = mult(bDs), bDc = mult(Math.min(bDs, 0));
  const av = !fis && id(vis(b, lado_(Object.keys(b.ativos).find(z => b.ativos[z] === alvo)) + ': ' + alvo.nome).item) === 'assaultvest' ? 1.5 : 1;
  const Dlo = Math.floor(stat(d.baseStats[ds], Lt, 0, 31, 1) * bD * av), Dhi = Math.floor(stat(d.baseStats[ds], Lt, 252, 31, 1.1) * bD * av);
  const Dclo = Math.floor(stat(d.baseStats[ds], Lt, 0, 31, 1) * bDc * av), Dchi = Math.floor(stat(d.baseStats[ds], Lt, 252, 31, 1.1) * bDc * av);
  const Hlo = stat(d.baseStats.hp, Lt, 0, 31, 1, true), Hhi = stat(d.baseStats.hp, Lt, 252, 31, 1, true);
  const base = (D, At = A) => Math.floor(Math.floor(Math.floor(2 * L / 5 + 2) * BP * At / D) / 50) + 2;
  const orig = (DEX[id(eu.details.split(',')[0])] || {}).types || [], tt = tera || eu.terastallized || '';
  let m = 1; const nAlvos = Object.keys(b.ativos).filter(z => !z.startsWith(b.eu) && b.ativos[z].hp?.st !== 'fnt').length;
  if (['allAdjacentFoes', 'allAdjacent'].includes(mv.target) && nAlvos > 1) m *= .75;
  const cl = b.clima; if (/Rain|Primordial/.test(cl)) m *= mv.type === 'Water' ? 1.5 : mv.type === 'Fire' ? .5 : 1; if (/Sun|Desolate/.test(cl)) m *= mv.type === 'Fire' ? 1.5 : mv.type === 'Water' ? .5 : 1;
  const stab = (orig.includes(mv.type) && tt === mv.type) ? 2 : (orig.includes(mv.type) || tt === mv.type) ? 1.5 : 1; m *= stab;
  const e = ef(mv.type, tiposDe(alvo)); m *= e; if (it === 'lifeorb') m *= 1.3; if (it === 'expertbelt' && e > 1) m *= 1.2;
  if (!e) return {lo: 0, hi: 0, clo: 0, chi: 0, e};
  const cb = D => Math.floor(base(D, Ac) * 1.5);
  return {lo: Math.floor(Math.floor(base(Dhi) * .85) * m) / Hhi * 100, hi: base(Dlo) * m / Hlo * 100, clo: Math.floor(Math.floor(cb(Dchi) * .85) * m) / Hhi * 100, chi: cb(Dclo) * m / Hlo * 100, e};
}
const ALVO_PT = {normal: 'um alvo ao lado', any: 'qualquer alvo', adjacentFoe: 'um oponente', allAdjacentFoes: 'os dois oponentes', allAdjacent: 'todos ao lado (inclui aliado)', self: 'ele mesmo', adjacentAlly: 'o aliado', adjacentAllyOrSelf: 'ele ou o aliado', allySide: 'o seu lado', foeSide: 'o lado do oponente', all: 'o campo todo', randomNormal: 'oponente aleatório', allies: 'você e o aliado', scripted: 'quem bateu nele'};
let DESCM = null;
function descsGolpes() { if (DESCM) return; DESCM = {}; fetch('https://raw.githubusercontent.com/smogon/pokemon-showdown/master/data/text/moves.ts').then(r => r.text()).then(t => {
  for (const m of t.matchAll(/^\t(\w+): \{\n([\s\S]*?)^\t\},?$/gm)) { const d = /^\t\tshortDesc: "((?:[^"\\]|\\.)*)"/m.exec(m[2]); if (d) DESCM[m[1]] = d[1].replace(/\\"/g, '"'); } }).catch(() => {}); }
function dicaGolpe(mv, m, alvos, tera) {
  const tc = t => `<span class="tc" style="--tc:${COR[t] || '#888'}">${t}</span>`, fl = mv.flags || {};
  const lin = [mv.category === 'Status' ? 'Status' : (mv.category === 'Physical' ? 'Físico' : 'Especial') + ' · Poder ' + (mv.basePower || '—'), 'Precisão ' + (mv.accuracy === true ? 'sempre acerta' : mv.accuracy + '%'), 'PP ' + (m.pp ?? '-') + '/' + (m.maxpp ?? '-')];
  const ex = [mv.priority ? `<b>Prioridade ${mv.priority > 0 ? '+' : ''}${mv.priority}</b>` : '', fl.contact ? 'faz contato' : '', fl.sound ? 'som (passa Substitute)' : '', fl.protect ? '' : (mv.category !== 'Status' || mv.target !== 'self' ? 'passa Protect' : '')].filter(Boolean);
  const ds = alvos.filter(([al]) => al).map(([al, r]) => { if (!r) return ''; const hp = al.hp?.pct ?? 100, lo = Math.round(r.lo), hi = Math.round(r.hi);
    const tag = !r.e ? 'imune' : lo >= hp ? 'KO garantido' : hi >= hp ? 'pode dar KO' : Math.ceil(hp / Math.max(hi, 1)) + ' golpes p/ KO';
    return `<div class="dg"><span>${esc(al.nome)} <small class="soft">${hp}%</small></span><b class="${lo >= hp ? 'ko' : hi >= hp ? 'tk' : ''}">${r.e ? lo + '–' + hi + '%' : '—'}</b><small>${r.e && r.e !== 1 ? r.e + 'x · ' : ''}${tag}${r.e ? ' · crítico ' + Math.round(r.clo) + '–' + Math.round(r.chi) + '%' : ''}${al.tera ? ' · Tera ' + esc(al.tera) : ''}</small></div>`; }).join('');
  return `<div class="bh"><b>${esc(mv.name)}</b><span class="bhc"><img class="cat" src="https://play.pokemonshowdown.com/sprites/categories/${mv.category}.png" alt="${mv.category === 'Physical' ? 'Físico' : mv.category === 'Special' ? 'Especial' : 'Status'}" title="${mv.category === 'Physical' ? 'Físico' : mv.category === 'Special' ? 'Especial' : 'Status'}">${tc(tera && mv.type === tera ? mv.type : mv.type)}</span></div>
  <p style="margin:6px 0 2px;font-weight:700">${lin.join(' · ')}</p><p class="soft" style="margin:0 0 6px">Alvo: ${ALVO_PT[m.target || mv.target] || m.target || mv.target}${ex.length ? ' · ' + ex.join(' · ') : ''}</p>
  ${(DESCM || {})[id(mv.name)] ? `<p>${esc(DESCM[id(mv.name)])}</p>` : ''}${ds ? `<div class="dgs"><small class="soft">Dano estimado</small>${ds}</div>` : ''}`;
}
function anotar(b) {
  descsGolpes();
  const r = b.req; if (!r || !r.active || r.teamPreview || r.forceSwitch) return; const i = b.escolha.length, a = r.active[i]; if (!a) return;
  const ats = r.side.pokemon.filter(m => m.active), eu = ats[i]; if (!eu || !eu.stats) return; const k = (b.eu || 'p1') + 'abcd'[i];
  const tera = $('#teraCk')?.checked ? a.canTerastallize : '';
  const alvos = Object.keys(b.ativos).sort().filter(z => !z.startsWith(b.eu) && b.ativos[z].hp?.st !== 'fnt');
  let html = '';
  $$('#ctr .mvb').forEach((bt, j) => { const mv = MOV[id((a.moves[j] || {}).move)]; if (!mv) return; bt.style.setProperty('--tc', COR[mv.type] || '#777'); bt.classList.add('tipo', 'vidro'); bt.dataset.liq = '16';
    const cel = alvos.map(z => { const al = b.ativos[z], r2 = dano(b, eu, k, mv, al, tera); if (!r2) return '<td class="soft">–</td>';
      const hp = al.hp?.pct ?? 100, lo = Math.round(r2.lo), hi = Math.round(r2.hi), tag = !r2.e ? 'imune' : lo >= hp ? 'KO' : hi >= hp ? 'pode KO' : '';
      return `<td class="${tag === 'KO' ? 'ko' : tag === 'pode KO' ? 'tk' : ''}"${r2.e ? ` title="Crítico: ${Math.round(r2.clo)}–${Math.round(r2.chi)}%"` : ''}>${r2.e ? `${lo}–${hi}%` : 'imune'}${r2.e && r2.e !== 1 ? ` <small>${r2.e}x</small>` : ''}${tag && tag !== 'imune' ? ` <small>${tag}</small>` : ''}</td>`; }).join('');
    const curto = alvos.map(z => { const al = b.ativos[z], r2 = dano(b, eu, k, mv, al, tera); if (!r2) return ''; const hp = al.hp?.pct ?? 100, lo = Math.round(r2.lo), hi = Math.round(r2.hi);
      return `<span class="cl ${r2.e && lo >= hp ? 'ko' : r2.e && hi >= hp ? 'tk' : ''}">${esc(al.nome.slice(0, 10))} ${r2.e ? lo + '–' + hi + '%' + (lo >= hp ? ' KO' : hi >= hp ? ' KO?' : '') : 'imune'}</span>`; }).filter(Boolean).join('');
    bt.querySelector('.calc')?.remove(); if (curto) bt.insertAdjacentHTML('beforeend', `<span class="calc">${curto}</span>`);
    bt._tip = dicaGolpe(mv, a.moves[j], alvos.map(z => [b.ativos[z], dano(b, eu, k, mv, b.ativos[z], tera)]), tera);
    html += `<tr><th><i style="background:${COR[mv.type] || '#777'}"></i>${esc(mv.name)}</th>${cel}</tr>`; });
  b.calcHtml = `<table class="dano"><thead><tr><th>${esc(eu.details.split(',')[0])}${tera ? ' (Tera)' : ''}</th>${alvos.map(z => `<th>${esc(b.ativos[z].nome)} <small>${b.ativos[z].hp?.pct ?? 100}%</small></th>`).join('')}</tr></thead><tbody>${html}</tbody></table>`;
  const cd = $('#calcDano'); if (cd) cd.innerHTML = b.calcHtml;
  /* ordem de velocidade resumida em cima dos golpes */
  const vs = ordemVel(b), meu = b.eu || 'p1';
  $('#ctr .ordem')?.remove(); if (vs.length > 1) $('#ctr').insertAdjacentHTML('afterbegin', `<div class="ordem" title="Ordem de velocidade estimada${vs.tr ? ' (Trick Room: o mais lento age antes)' : ''}"><i class="ti ti-bolt"></i>${vs.tr ? '<b class="tr">TR</b>' : ''}${vs.map(o => `<span class="${o.k.startsWith(meu) ? 'eu' : 'op'}">${mini(o.a.esp)}${esc(o.a.nome.slice(0, 10))}</span>`).join('<i class="ti ti-chevron-right"></i>')}</div>`);
}
document.addEventListener('change', e => { if (e.target.id === 'teraCk') { const b = B[salaAtiva]; if (b) { anotar(b); } } });

/* ---------- bolha com info do Pokémon ---------- */
let DESC = null;
function descs() { if (DESC) return; DESC = {}; fetch('https://raw.githubusercontent.com/smogon/pokemon-showdown/master/data/text/abilities.ts').then(r => r.text()).then(t => {
  for (const m of t.matchAll(/^\t(\w+): \{\n([\s\S]*?)^\t\},?$/gm)) { const d = /^\t\tshortDesc: "((?:[^"\\]|\\.)*)"/m.exec(m[2]); if (d) DESC[m[1]] = d[1].replace(/\\"/g, '"'); }
  const bh = $('#bolha'); if (bh && !bh.hidden && bh.dataset.k) { const el = $(`#campo .mon[data-k="${bh.dataset.k}"]`); if (el) mostraBolha(el); } }).catch(() => {}); }
const bolha = document.createElement('div'); bolha.id = 'bolha'; bolha.className = 'bolha vidro'; bolha.dataset.liq = '18'; bolha.hidden = true; document.body.append(bolha);
const STATS = [['hp', 'HP'], ['atk', 'Atk'], ['def', 'Def'], ['spa', 'SpA'], ['spd', 'SpD'], ['spe', 'Spe']];
function infoMon(b, k) {
  const a = b.ativos[k]; if (!a) return ''; const d = DEX[id(a.esp)] || {}, s = lado_(k), meu = s === b.eu, v = vis(b, s + ': ' + a.nome), eu = meu ? meuMon(b, k) : null, L = a.lv || 100;
  const tps = tiposDe(a), mults = {}; for (const t of TIPOS) { const m = ef(t, tps); if (m !== 1) (mults[m] = mults[m] || []).push(t); }
  const tchip = t => `<span class="tc" style="--tc:${COR[t] || '#888'}">${t}</span>`;
  const hab = Object.values(d.abilities || {}), vel = velocidade(b, k), bst = Object.entries(a.bst || {}).filter(([, n]) => n);
  return `<div class="bh"><b>${esc(a.nome)}</b><span class="soft">${esc(a.esp)} · Nv ${L}</span></div>
  <div class="row" style="gap:4px;margin:4px 0 8px">${tps.map(tchip).join('')}${a.tera ? '<span class="soft" style="font-size:11px">(tera)</span>' : ''}</div>
  <div class="bs">${STATS.map(([z, n]) => { const bv = (d.baseStats || {})[z] || 0, real = eu && eu.stats ? (z === 'hp' ? eu.condition.split('/')[1]?.split(' ')[0] : eu.stats[z]) : ''; return `<div><span>${n}</span><i><b style="width:${Math.min(100, bv / 1.8)}%;background:${bv >= 120 ? 'var(--acc)' : bv >= 80 ? 'var(--warn)' : 'var(--bad)'}"></b></i><span>${bv}</span>${real ? `<small>${real}</small>` : ''}</div>`; }).join('')}</div>
  ${vel ? `<p><b>Velocidade:</b> ${vel.hi ? `${vel.lo} a ${vel.hi}${vel.temScarf ? ' (com Scarf)' : `, com Scarf até ${vel.scarf}`}` : vel.lo}</p>` : ''}
  <p><b>Habilidade${meu ? '' : 's possíveis'}:</b> ${meu && eu ? esc((ABL[id(eu.ability || eu.baseAbility)] || {}).name || eu.ability) : hab.map(h => id(h) === id(v.hab) ? `<u>${esc(h)}</u> ✓` : esc(h)).join(', ')}</p>
  ${!meu ? `<p class="soft" style="font-size:12px">${hab.map(h => `<b>${esc(h)}:</b> ${esc((DESC || {})[id(h)] || (DESC && Object.keys(DESC).length ? '' : 'carregando…'))}`).join('<br>')}</p>` : ''}
  <p><b>Item:</b> ${meu && eu ? esc((ITM[id(eu.item)] || {}).name || eu.item || 'nenhum') : v.item ? esc(v.item) + ' ✓' : 'ainda não revelado'}</p>
  ${!meu ? `<p><b>Golpes vistos:</b> ${v.moves.length ? v.moves.map(esc).join(', ') : 'nenhum ainda'}</p>` : ''}
  ${bst.length ? `<p><b>Boosts:</b> ${bst.map(([z, n]) => `${z} ${n > 0 ? '+' : ''}${n}`).join(', ')}</p>` : ''}
  <div class="fr">${[[4, 'Fraqueza 4x'], [2, 'Fraqueza 2x'], [.5, 'Resiste'], [.25, 'Resiste 4x'], [0, 'Imune']].filter(([m]) => mults[m]).map(([m, n]) => `<div><small>${n}</small>${mults[m].map(tchip).join('')}</div>`).join('')}</div>`;
}
function poeBolha(el) { bolha.hidden = false; const r = el.getBoundingClientRect(), w = bolha.offsetWidth, h = bolha.offsetHeight; // em cima do botão; sem espaço, embaixo
  const x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)); let y = r.top - h - 10; if (y < 8) y = Math.min(innerHeight - h - 8, r.bottom + 10);
  bolha.style.left = x + 'px'; bolha.style.top = y + 'px'; }
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const m = e.target.closest('#ctr .mvb'); if (m && m._tip) { bolha.dataset.k = ''; bolha.innerHTML = m._tip; poeBolha(m); } });
document.addEventListener('pointerout', e => { const m = e.target.closest('#ctr .mvb'); if (m && !m.contains(e.relatedTarget)) bolha.hidden = true; });
document.addEventListener('focusin', e => { const m = e.target.closest && e.target.closest('#ctr .mvb'); if (m && m._tip && m.matches(':focus-visible')) { bolha.innerHTML = m._tip; poeBolha(m); } });
document.addEventListener('focusout', e => { if (e.target.closest && e.target.closest('#ctr .mvb')) bolha.hidden = true; });
document.addEventListener('click', e => { if (e.target.closest('#ctr')) bolha.hidden = true; }, true);
function mostraBolha(el) {
  const b = B[salaAtiva]; if (!b) return; descs(); bolha.dataset.k = el.dataset.k;
  if (el.dataset.esp) { b.ativos[el.dataset.k] = {nome: el.dataset.esp, esp: el.dataset.esp, lv: 100, bst: {}}; bolha.innerHTML = infoMon(b, el.dataset.k); delete b.ativos[el.dataset.k]; }
  else bolha.innerHTML = infoMon(b, el.dataset.k); if (!bolha.innerHTML) return; bolha.hidden = false;
  const r = el.getBoundingClientRect(), w = bolha.offsetWidth, h = bolha.offsetHeight;
  let x = r.right + 10; if (x + w > innerWidth - 8) x = r.left - w - 10; if (x < 8) x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  let y = Math.min(innerHeight - h - 8, Math.max(8, r.top)); bolha.style.left = x + 'px'; bolha.style.top = y + 'px';
}
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const m = e.target.closest('#campo .mon[data-k],#campo .pvm[data-k]'); if (m) mostraBolha(m); });
document.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const m = e.target.closest('#campo .mon[data-k],#campo .pvm[data-k]'); if (m && !m.contains(e.relatedTarget)) bolha.hidden = true; });
document.addEventListener('click', e => { const m = e.target.closest('#campo .mon[data-k],#campo .pvm[data-k]'); if (m) { if (!bolha.hidden && bolha.dataset.k === m.dataset.k) bolha.hidden = true; else { bolha.dataset.k = m.dataset.k; mostraBolha(m); } } else if (!e.target.closest('#bolha')) bolha.hidden = true; });

/* ---------- botões: música, efeitos, animação ---------- */
function botoes() {
  if (window.SDCena) { const v = $('#fxBtns'); if (v) v.remove(); return; } // a cena do Showdown tem seu próprio som
  let g = $('#fxBtns'); const ref = $('#bTimerOn'); if (!ref) return;
  if (!g) { g = document.createElement('span'); g.id = 'fxBtns'; g.className = 'row'; g.style.gap = '6px'; ref.parentElement.prepend(g);
    g.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.q === 'mus') musica(!Som.mus);
      if (t.dataset.q === 'sfx') { Som.sfx = !Som.sfx; localStorage.setItem('orbe-sfx', Som.sfx ? '1' : '0'); if (Som.sfx) { ctx(); sfx('entra'); } botoes(); }
      if (t.dataset.q === 'anim') { ANIM = !ANIM; localStorage.setItem('orbe-anim', ANIM ? '1' : '0'); botoes(); } }); }
  g.innerHTML = `<button class="btn ${Som.mus ? 'on' : ''}" data-q="mus" title="Música" aria-pressed="${Som.mus}"><span class="ti ti-music${Som.mus ? '' : '-off'}"></span></button><button class="btn ${Som.sfx ? 'on' : ''}" data-q="sfx" title="Sons de batalha" aria-pressed="${Som.sfx}"><span class="ti ti-volume${Som.sfx ? '' : '-off'}"></span></button><button class="btn ${ANIM ? 'on' : ''}" data-q="anim" title="Animações" aria-pressed="${ANIM}"><span class="ti ti-sparkles"></span></button>`;
}
botoes();
/* a música só pode começar depois de um toque do usuário */
if (Som.mus && !window.SDCena) { Som.mus = false; addEventListener('pointerdown', function liga() { removeEventListener('pointerdown', liga); musica(true); }); botoes(); Som.querMusica = true; }
})();
