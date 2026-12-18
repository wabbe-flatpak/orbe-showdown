/* Arena: assistir partidas ao vivo dentro do Orbe ("Orbe TV").
   Clicar numa partida do painel Ao vivo entra na sala como espectador; as linhas da sala vão para
   uma cena própria (sd-cena.html) num visual de transmissão, em vez de virarem uma batalha sua. */
(() => {
  if (typeof batalha !== 'function') return;
  const TV = {sala: '', L: [], pronto: false, lado: 'p1', jog: {}, rat: {}, turno: 0, fim: ''};
  const st = document.createElement('style');
  st.textContent = `
dialog.otv{width:min(1240px,98vw);max-width:98vw;max-height:96dvh;padding:0;border:0;background:transparent;color:#f4f1e8}
dialog.otv::backdrop{background:rgb(4 4 8/.82);backdrop-filter:blur(6px)}
.otv-box{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:12px;padding:14px;border-radius:22px;background:linear-gradient(160deg,rgb(24 24 32/.96),rgb(10 10 14/.97));border:1px solid rgb(255 255 255/.1)}
.otv-top{grid-column:1/-1;display:flex;align-items:center;gap:12px}
.otv-live{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:#e5243b;color:#fff;font:800 11px Manrope,sans-serif;letter-spacing:.12em}
.otv-live i{width:7px;height:7px;border-radius:50%;background:#fff;animation:tvPulsa 1.4s ease-in-out infinite}
@keyframes tvPulsa{50%{opacity:.25}}
.otv-vs{flex:1;display:flex;align-items:center;justify-content:center;gap:14px;font:800 17px Unbounded,sans-serif;min-width:0}
.otv-vs span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.otv-vs small{display:block;font:700 11px Manrope,sans-serif;opacity:.6;text-align:center}
.otv-vs em{font-style:normal;font-size:12px;opacity:.5}.otv-vs .ganhou{color:#ffd60a}
.otv-top .btn{flex:none}
.otv-tela{position:relative;aspect-ratio:640/360;border-radius:16px;overflow:hidden;background:#000;box-shadow:inset 0 0 0 1px rgb(255 255 255/.08)}
.otv-tela iframe{width:100%;height:100%;border:0;display:block}
.otv-tela::after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 62%,rgb(0 0 0/.35))}
.otv-lado{display:flex;flex-direction:column;gap:10px;min-height:0;max-height:min(70dvh,560px)}
.otv-k{font:800 10px Manrope,sans-serif;letter-spacing:.14em;text-transform:uppercase;opacity:.55;margin:0}
.otv-feed,.otv-chat{flex:1;min-height:90px;overflow:auto;padding:8px 10px;border-radius:14px;background:rgb(255 255 255/.04);font-size:12.5px;line-height:1.45}
.otv-feed p,.otv-chat p{margin:0 0 4px}.otv-feed b{color:#ffd60a}.otv-chat b{opacity:.8}
.otv-feed .otv-t{display:block;margin:6px 0 2px;font:800 10px Manrope,sans-serif;letter-spacing:.12em;opacity:.5}
.otv-env{display:flex;gap:6px}.otv-env input{flex:1;min-width:0}.otv-env .btn{flex:none;padding-inline:10px;font-weight:800}
.otv-rodape{grid-column:1/-1;display:flex;gap:8px;align-items:center;justify-content:space-between;font-size:12.5px;opacity:.85}
@media(max-width:980px){.otv-box{grid-template-columns:1fr}.otv-lado{max-height:38dvh}}`;
  document.head.append(st);
  const dlg = document.createElement('dialog'); dlg.className = 'otv'; dlg.setAttribute('aria-label', 'Assistindo ao vivo');
  dlg.innerHTML = `<div class="otv-box">
   <div class="otv-top"><span class="otv-live"><i></i>AO VIVO</span><div class="otv-vs" id="tvVs"></div>
    <button class="btn" id="tvSom" title="Tirar o som da transmissão" aria-pressed="false"><span class="ti ti-volume"></span></button>
    <button class="btn" id="tvLado" title="Ver do outro lado"><span class="ti ti-arrows-exchange"></span></button>
    <a class="btn" id="tvExt" target="_blank" rel="noopener" title="Abrir no Showdown"><span class="ti ti-external-link"></span></a>
    <button class="btn" id="tvX" aria-label="Sair da transmissão"><span class="ti ti-x"></span></button></div>
   <div class="otv-tela"><iframe id="tvF" title="Partida ao vivo"></iframe></div>
   <div class="otv-lado"><p class="otv-k">Lances</p><div class="otv-feed" id="tvFeed" aria-live="off"></div><p class="otv-k">Chat da sala</p><div class="otv-chat" id="tvChat"></div><form class="otv-env" id="tvEnv"><button type="button" class="btn ch-tr" data-tr-tg aria-pressed="false" title="Traduzir o chat automaticamente"><span class="ti ti-language"></span></button><input id="tvTx" autocomplete="off" maxlength="300" placeholder="Escreva no chat da sala…" aria-label="Mensagem para o chat da sala"><button type="button" class="btn ch-tr" id="tvEn" data-en-de="#tvTx" title="Passar para inglês (confira e envie)">EN</button><button class="btn" aria-label="Enviar"><span class="ti ti-send"></span></button></form></div>
   <div class="otv-rodape"><span id="tvSt">Entrando na sala…</span><span id="tvFmt"></span></div></div>`;
  document.body.append(dlg);
  if (typeof alvoMonta === 'function') alvoMonta();
  const q = s => dlg.querySelector(s), sd = () => TV.pronto && q('#tvF').contentWindow && q('#tvF').contentWindow.SD;
  const nome = s => String(s || '').split(': ').slice(1).join(': ') || s;
  const fim = (box, html) => { const e = q(box), noFim = e.scrollHeight - e.scrollTop - e.clientHeight < 40; e.insertAdjacentHTML('beforeend', html); while (e.children.length > 200) e.firstChild.remove(); if (noFim) e.scrollTop = e.scrollHeight; };
  const placar = () => { const j = TV.jog, r = TV.rat, w = TV.fim;
    const um = k => `<div><span class="${w && w === j[k] ? 'ganhou' : ''}">${w && w === j[k] ? '👑 ' : ''}${esc(j[k] || '?')}</span><small>${r[k] ? 'rating ' + esc(r[k]) : ''}</small></div>`;
    q('#tvVs').innerHTML = `${um('p1')}<em>vs</em>${um('p2')}`;
    q('#tvSt').textContent = TV.fim ? `Fim: ${TV.fim} venceu` : TV.turno ? `Turno ${TV.turno}` : 'Início da partida'; };
  /* o que aparece no feed e no chat */
  function le(l, ao) {
    const p = l.split('|'), c = p[1];
    if (c === 'player' && p[3]) { TV.jog[p[2]] = p[3]; if (p[5]) TV.rat[p[2]] = p[5]; }
    else if (c === 'tier') q('#tvFmt').textContent = p[2];
    else if (c === 'turn') { TV.turno = +p[2]; if (ao) fim('#tvFeed', `<span class="otv-t">TURNO ${p[2]}</span>`); }
    else if (c === 'win') TV.fim = p[2];
    else if (c === 'c' || c === 'c:') { const o = c === 'c:' ? 1 : 0, m = p.slice(3 + o).join('|'); if (!m.startsWith('/')) fim('#tvChat', `<p><b>${esc(p[2 + o].trim())}:</b> <span class="m">${esc(m)}</span></p>`); }
    else if (!ao) return;
    else if (c === 'move') fim('#tvFeed', `<p>${esc(nome(p[2]))} usou <b>${esc(p[3])}</b></p>`);
    else if (c === 'switch' || c === 'drag') fim('#tvFeed', `<p>${esc(TV.jog[p[2].slice(0, 2)] || '')} mandou ${esc(p[3].split(',')[0])}</p>`);
    else if (c === 'faint') fim('#tvFeed', `<p>${esc(nome(p[2]))} desmaiou</p>`);
    else if (c === '-terastallize') fim('#tvFeed', `<p>${esc(nome(p[2]))} terastalizou: <b>${esc(p[3])}</b></p>`);
    else if (c === 'j' || c === 'J' || c === 'l' || c === 'L') return;
  }
  /* som só da transmissão: mudo fica salvo e não mexe no som das suas batalhas */
  let mudo = localStorage.getItem('orbe-tv-mudo') === '1';
  const somAplica = () => { const w = q('#tvF').contentWindow; try { if (mudo) w.BattleSound.setMute(true); else if (w.SD) w.SD.audio(); } catch (e) {}
    const b = q('#tvSom'); b.setAttribute('aria-pressed', mudo); b.title = mudo ? 'Ligar o som da transmissão' : 'Tirar o som da transmissão'; b.innerHTML = `<span class="ti ti-volume${mudo ? '-off' : ''}"></span>`; };
  const monta = () => { const s = sd(); if (!s) return; s.lado(TV.lado); s.nova(TV.sala, TV.L.filter(l => !l.startsWith('|request|'))); somAplica(); };
  function linhas(ls) {
    const novas = []; for (const l of ls) { if (!l || l.startsWith('|request|') || l.startsWith('|deinit')) continue; TV.L.push(l); novas.push(l); }
    const comeco = ls.some(l => l.startsWith('|init|'));
    novas.forEach(l => le(l, !comeco || l.startsWith('|turn|')));
    if (comeco) { q('#tvFeed').innerHTML = TV.turno ? `<span class="otv-t">ENTROU NO TURNO ${TV.turno}</span>` : ''; monta(); }
    else { const s = sd(); if (s) { novas.forEach(l => s.add(l)); if (mudo) somAplica(); } }
    placar();
  }
  const _b = batalha;
  batalha = function (sala, ls) { if (sala && sala === TV.sala) return linhas(ls); return _b(sala, ls); };
  window.assistir = sala => {
    if (TV.sala) sai();
    Object.assign(TV, {sala, L: [], pronto: false, lado: 'p1', jog: {}, rat: {}, turno: 0, fim: ''});
    q('#tvFeed').innerHTML = ''; q('#tvChat').innerHTML = ''; q('#tvFmt').textContent = ''; q('#tvVs').innerHTML = ''; q('#tvSt').textContent = 'Entrando na sala…';
    q('#tvExt').href = 'https://play.pokemonshowdown.com/' + sala;
    const f = q('#tvF'); f.onload = () => { TV.pronto = true; if (TV.L.length) monta(); }; f.src = 'sd-cena.html?v=23';
    podeEscrever(); if (typeof trPinta === 'function') trPinta(); dlg.showModal(); enviar('', '/join ' + sala);
  };
  function sai() { if (!TV.sala) return; try { enviar(TV.sala, '/leave'); } catch (e) {} TV.sala = ''; TV.pronto = false; q('#tvF').src = 'about:blank'; }
  /* escrever no chat da sala (precisa estar logado no Showdown) */
  const podeEscrever = () => { const ok = typeof EU !== 'undefined' && !!EU.logado; q('#tvTx').disabled = !ok; q('#tvTx').placeholder = ok ? 'Escreva no chat da sala…' : 'Entre na sua conta para escrever'; };
  q('#tvEnv').onsubmit = e => { e.preventDefault(); const i = q('#tvTx'), t = i.value.trim(); if (!t || !TV.sala) return; enviar(TV.sala, t); i.value = ''; };
  q('#tvX').onclick = () => dlg.close();
  q('#tvSom').onclick = () => { mudo = !mudo; localStorage.setItem('orbe-tv-mudo', mudo ? '1' : '0'); somAplica(); };
  somAplica();
  q('#tvLado').onclick = () => { TV.lado = TV.lado === 'p1' ? 'p2' : 'p1'; monta(); };
  dlg.addEventListener('close', sai);
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  /* painel Ao vivo: clicar assiste aqui (Ctrl/meio do mouse ainda abre no Showdown) */
  document.addEventListener('click', e => { const a = e.target.closest('#vivoL a[href*="pokemonshowdown.com/battle-"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault(); assistir(a.getAttribute('href').split('/').pop()); });
})();
