/* Várias batalhas ao mesmo tempo, como no Showdown:
   - abas em cima da tela de batalha (uma por batalha aberta), com aviso quando é a sua vez;
   - em tela larga, um painel ao lado com as outras batalhas ao vivo (cena do próprio Showdown, sem som);
   - uma batalha nova abre ao lado, sem tirar você da partida em andamento. Clicar numa batalha do lado traz ela para o centro. */
(() => {
  const vb = document.getElementById('vBatalha'); if (!vb) return;
  const abas = document.createElement('div'); abas.className = 'bt-abas'; abas.id = 'btAbas'; abas.setAttribute('role', 'tablist'); vb.prepend(abas);
  const lado = document.createElement('aside'); lado.className = 'bt-lado'; lado.id = 'btLado'; lado.setAttribute('aria-label', 'Outras batalhas'); vb.append(lado);
  const LIN = {}, MINI = {};
  const nome = k => { const b = B[k]; if (!b) return k; const j = Object.values(b.jog || {}); return j.length >= 2 ? j.join(' vs ') : (b.titulo || k.replace(/^battle-/, '')); };
  const suaVez = k => { const b = B[k]; return !!(b && b.req && !b.req.wait && !b.fim && !(b.escolha && b.escolha.length)); };
  const traz = k => { if (!B[k] || k === salaAtiva) return; salaAtiva = k; mostrar('batalha'); desenharBatalha(); desenha(); };

  /* batalha nova não rouba o centro de uma partida em andamento */
  const _b0 = batalha;
  batalha = function (sala, linhas) {
    const nova = !B[sala], antes = salaAtiva, ocupada = antes && B[antes] && !B[antes].fim;
    const L = LIN[sala] || (LIN[sala] = []), novas = [];
    for (const l of linhas) { const c = l.split('|')[1]; if (!l || c === 'request' || c === undefined) continue; L.push(l); novas.push(l); }
    _b0(sala, linhas);
    if (nova && ocupada && B[antes] && salaAtiva === sala) { salaAtiva = antes; desenharBatalha(); toast('Nova batalha aberta ao lado'); }
    if (linhas.some(l => l.startsWith('|deinit'))) delete LIN[sala];
    const m = MINI[sala]; if (m && m.ok && sala !== salaAtiva) { const w = m.f.contentWindow; try { for (const x of novas) w.SD.add(x); } catch (e) {} }
    desenha();
  };
  const _s = sair; sair = function (s) { _s(s); delete LIN[s]; desenha(); };
  const _d = desenharBatalha; desenharBatalha = function () { _d(); desenha(); };

  function mini(k) { let m = MINI[k]; if (m) return m;
    const el = document.createElement('button'); el.className = 'bt-mini'; el.dataset.k = k;
    el.innerHTML = '<span class="bt-mini-c"><iframe tabindex="-1" scrolling="no" title="Batalha ao lado"></iframe></span><span class="bt-mini-t"><b></b><small></small></span>';
    const f = el.querySelector('iframe'); m = MINI[k] = {el, f, ok: false};
    f.onload = () => { const w = f.contentWindow; try { w.SD.calmo && w.SD.calmo(); w.SD.nova(k, (LIN[k] || []).slice()); w.BattleSound.setMute(true); m.ok = true; } catch (e) {} };
    f.src = 'sd-cena.html?v=16'; return m; }

  /* no lobby: aviso com atalho de volta para as partidas abertas */
  const volta = document.createElement('div'); volta.className = 'bt-volta'; volta.hidden = true; (document.querySelector('#vLobby .lb-col[data-col="0"]') || document.getElementById('vLobby'))?.prepend(volta); /* dentro da 1ª coluna: não desmonta a grade do lobby */
  volta.onclick = e => { const x = e.target.closest('[data-x]'); if (x) { sair(x.dataset.x); return; } const b = e.target.closest('[data-k]'); if (b) { salaAtiva = b.dataset.k; mostrar('batalha'); desenharBatalha(); desenha(); } };
  function desenha() {
    const ks = Object.keys(B);
    $$('.tbat').forEach(x => x.classList.toggle('hide', !ks.length));
    if (!salaAtiva && ks.length) salaAtiva = ks[0];
    const vivas = ks.filter(k => !B[k].fim);
    volta.hidden = !vivas.length;
    volta.innerHTML = vivas.map(k => `<div class="bt-v"><button class="btn" data-k="${esc(k)}"><span class="ti ti-swords"></span>Voltar para a partida: <b translate="no">${esc(nome(k))}</b>${suaVez(k) ? ' <em>sua vez</em>' : ''}</button><button class="btn" data-x="${esc(k)}" title="Fechar esta partida" aria-label="Fechar esta partida"><span class="ti ti-x"></span></button></div>`).join('');
    abas.hidden = !ks.length;
    abas.innerHTML = ks.map(k => `<button role="tab" aria-selected="${k === salaAtiva}" data-k="${esc(k)}"${suaVez(k) && k !== salaAtiva ? ' class="vez"' : ''}><i class="ti ti-${B[k].fim ? 'flag' : 'swords'}"></i><span translate="no">${esc(nome(k))}</span>${suaVez(k) && k !== salaAtiva ? '<em>sua vez</em>' : ''}<i class="ti ti-x bt-x" data-x="${esc(k)}" title="${B[k].fim ? 'Fechar esta partida' : 'Desistir e fechar'}" aria-label="${B[k].fim ? 'Fechar' : 'Desistir e fechar'}"></i></button>`).join('');
    const outras = ks.filter(k => k !== salaAtiva);
    for (const k of Object.keys(MINI)) if (!outras.includes(k)) { MINI[k].el.remove(); delete MINI[k]; }
    vb.classList.toggle('com-lado', outras.length > 0);
    if (!outras.length) { lado.innerHTML = ''; return; }
    if (!lado.querySelector('.bt-lado-h')) lado.insertAdjacentHTML('afterbegin', '<p class="bt-lado-h"><i class="ti ti-layout-sidebar-right"></i>Outras batalhas <small>clique para jogar</small></p>');
    for (const k of outras) { const m = mini(k); if (!m.el.isConnected) lado.append(m.el);
      m.el.querySelector('b').textContent = nome(k); m.el.querySelector('small').textContent = B[k].fim ? 'Acabou' : suaVez(k) ? 'Sua vez!' : 'Turno ' + (B[k].turno || 0);
      m.el.classList.toggle('vez', suaVez(k)); }
  }
  abas.onclick = e => { const x = e.target.closest('[data-x]'); if (x) { e.stopPropagation(); const k = x.dataset.x; if (B[k] && !B[k].fim) { if (!confirm('Desistir desta partida?')) return; enviar(k, '/forfeit'); } sair(k); return; } const b = e.target.closest('[data-k]'); if (b) traz(b.dataset.k); };
  lado.onclick = e => { const b = e.target.closest('.bt-mini'); if (b) traz(b.dataset.k); };
  setInterval(() => { if (Object.keys(B).length) desenha(); }, 1500);
})();
