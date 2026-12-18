/* Arena: o campo de batalha é a cena do próprio Pokémon Showdown (sd-cena.html, num quadro isolado
   para o jQuery dele não brigar com o resto da página). Cada linha que chega do servidor vai
   para a cena, que anima com os tempos originais. O Registro mostra o log do próprio Showdown.
   Os botões de golpe, o chat e as calculadoras continuam os da Arena. */
(() => {
  const campo = document.getElementById('campo'); if (!campo) return;
  const fr = document.createElement('iframe');
  fr.className = 'sd-cena'; fr.src = 'sd-cena.html?v=22'; fr.title = 'Batalha'; fr.setAttribute('scrolling', 'no');
  campo.append(fr); campo.classList.add('sd'); window.SDCena = true;
  const LINHAS = {}; let pronto = false, mostrada = '', ladoAtual = '', logAntes = '', montagens = 0;
  const sd = () => pronto && fr.contentWindow && fr.contentWindow.SD;

  /* controle de som embaixo da cena: música, efeitos e volume (salvo; a música começa desligada) */
  let a = {mus: false, sfx: true, vol: 40}; try { a = Object.assign(a, JSON.parse(localStorage.getItem('orbe-sd-audio') || '{}')); } catch (e) {}
  const bar = document.createElement('div'); bar.className = 'sd-aud'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Som da batalha');
  const ico = (k, v) => `<i class="ti ti-${k === 'mus' ? 'music' : 'volume'}${v ? '' : '-off'}"></i>`;
  bar.innerHTML = `<span class="sd-aud-t">Som</span><button class="sdr-b" data-aud="mus" aria-pressed="${a.mus}" title="Música">${ico('mus', a.mus)}</button><button class="sdr-b" data-aud="sfx" aria-pressed="${a.sfx}" title="Efeitos sonoros">${ico('sfx', a.sfx)}</button><input type="range" min="0" max="100" value="${a.vol}" data-aud="vol" aria-label="Volume" title="Volume">`;
  /* o som agora fica nas Configurações (engrenagem); a barra não aparece mais */
  addEventListener('orbe-sd-audio', () => { const s = sd(); try { a = Object.assign(a, JSON.parse(localStorage.getItem('orbe-sd-audio') || '{}')); } catch (e) {} if (s) s.audio({mus: a.mus, sfx: a.sfx, vol: a.vol}); });
  /* botão de mudo na barra da batalha: desliga música e efeitos de uma vez; clicar de novo volta como estava */
  const mudoB = document.getElementById('bMudo'), mudoPinta = () => { if (!mudoB) return; const m = !a.mus && !a.sfx; mudoB.setAttribute('aria-pressed', String(m)); mudoB.title = m ? 'Ligar o som' : 'Tirar o som'; mudoB.innerHTML = `<span class="ti ti-volume${m ? '-off' : ''}"></span>`; };
  if (mudoB) mudoB.onclick = () => { const m = !a.mus && !a.sfx; let n;
    if (m) { try { n = JSON.parse(localStorage.getItem('orbe-sd-audio-antes') || 'null'); } catch (e) {} if (!n || (!n.mus && !n.sfx)) n = {mus: a.mus, sfx: true}; }
    else { localStorage.setItem('orbe-sd-audio-antes', JSON.stringify({mus: a.mus, sfx: a.sfx})); n = {mus: false, sfx: false}; }
    localStorage.setItem('orbe-sd-audio', JSON.stringify(Object.assign({}, a, n))); dispatchEvent(new Event('orbe-sd-audio')); };
  addEventListener('orbe-sd-audio', mudoPinta); mudoPinta();
  bar.addEventListener('click', e => { const b = e.target.closest('button[data-aud]'), s = sd(); if (!b || !s) return; const k = b.dataset.aud, v = b.getAttribute('aria-pressed') !== 'true'; s.audio({[k]: v}); b.setAttribute('aria-pressed', String(v)); b.innerHTML = ico(k, v); });
  bar.addEventListener('input', e => { const s = sd(); if (s && e.target.dataset.aud === 'vol') s.audio({vol: +e.target.value}); });

  /* pular animação: os botões aparecem só enquanto a cena ainda está animando */
  const pula = document.createElement('div'); pula.className = 'sd-pula'; pula.hidden = true;
  pula.innerHTML = '<button data-p="1" title="Pular a animação deste turno"><i class="ti ti-player-skip-forward"></i>Pular turno</button><button data-p="2" title="Pular todas as animações até agora"><i class="ti ti-player-track-next"></i>Pular tudo</button>';
  campo.append(pula);
  pula.addEventListener('click', e => { const b = e.target.closest('button[data-p]'), s = sd(); if (!b || !s || !s.pular) return; if (b.dataset.p === '1') s.pular(); else s.pularTudo(); });
  setInterval(() => { const s = sd(); let v = false; try { v = !!(s && s.animando && s.animando()); } catch (e) {} if (pula.hidden === v) pula.hidden = !v; }, 250);

  /* Registro: log do Showdown no lugar do log simples */
  const logV = document.getElementById('log'), logN = document.createElement('div');
  if (logV) { logN.className = 'log sd-log'; logN.id = 'sdlog'; logN.setAttribute('aria-live', 'polite'); logV.after(logN); logV.style.display = 'none'; }
  setInterval(() => { const s = sd(); if (!s || !logV) return; let h = ''; try { h = s.log(); } catch (e) { return; } if (h === logAntes) return; logAntes = h;
    const fim = logN.scrollHeight - logN.scrollTop - logN.clientHeight < 40; logN.innerHTML = h; if (fim) logN.scrollTop = logN.scrollHeight; }, 300);

  /* meu lado: pelo pedido do servidor ou pelo meu nome nas linhas |player| */
  const meuLado = sala => { const b = B[sala]; if (b && b.eu) return b.eu; const eu = nomeId(EU.nome || '');
    for (const l of LINHAS[sala] || []) { const p = l.split('|'); if (p[1] === 'player' && p[3] && nomeId(p[3]) === eu) return p[2]; } return ''; };
  /* monta a cena do zero já do lado certo (trocar o lado no meio da animação duplica efeitos) */
  const mostra = sala => { const s = sd(); if (!s || !sala) return; mostrada = sala; montagens++; ladoAtual = meuLado(sala); s.lado(ladoAtual || 'p1'); s.jogando && s.jogando(!!ladoAtual); s.nova(sala, LINHAS[sala] || []); logAntes = ''; placar(sala); meuReq(sala); };
  /* status completos do meu time (do pedido do servidor) para a dica do Showdown na cena */
  const meuReq = sala => { const s = sd(), b = B[sala]; if (s && s.meu && mostrada === sala && b && b.req && b.req.side) s.meu(b.req.side.pokemon); };
  /* placar contra este rival (replays + batalhas da Arena), mostrado no cartão do rival na cena */
  const placar = sala => { const s = sd(), b = B[sala]; if (!s || !s.info || !b || !window.Dossie) return;
    const op = Object.values(b.jog).find(n => nomeId(n) !== nomeId(EU.nome || '')); if (!op) return;
    let v = 0, d = 0; for (const x of Dossie.batalhas()) if (nomeId(x.op) === nomeId(op)) { if (x.res === 'V') v++; else if (x.res === 'D') d++; }
    s.info({vs: {v, d}}); };
  const confere = () => { if (salaAtiva && mostrada === salaAtiva) { const l = meuLado(salaAtiva); if (l && l !== ladoAtual) mostra(salaAtiva); } };
  /* se os scripts do Showdown não carregaram (rede caiu), a cena fica preta: tenta de novo até 3 vezes */
  let tentou = 0;
  fr.addEventListener('load', () => { let ok = false; try { ok = !!fr.contentWindow.SD; } catch (e) {}
    if (!ok && tentou < 3) { tentou++; setTimeout(() => { fr.src = 'sd-cena.html?v=22&t=' + tentou; }, 1500 * tentou); return; }
    pronto = true; if (salaAtiva && LINHAS[salaAtiva]) mostra(salaAtiva); });

  const _b = batalha;
  batalha = function (sala, linhas) {
    const L = LINHAS[sala] || (LINHAS[sala] = []), novas = [];
    for (const l of linhas) { const c = l.split('|')[1]; if (!l || c === 'request' || c === undefined) continue; L.push(l); novas.push(l); }
    const m0 = montagens; _b(sala, linhas); if (sala === salaAtiva) setTimeout(() => { placar(sala); if (linhas.some(l => l.startsWith('|request|'))) meuReq(sala); }, 0);
    if (montagens !== m0) return; // a cena acabou de ser montada com estas linhas; não repetir
    if (linhas.some(l => l.startsWith('|deinit'))) { delete LINHAS[sala]; if (mostrada === sala) mostrada = ''; return; }
    if (sala !== salaAtiva) return;
    if (mostrada !== sala) { mostra(sala); return; }
    const l = meuLado(sala); if (l && l !== ladoAtual) { mostra(sala); return; }
    const s = sd(); if (s) for (const x of novas) s.add(x);
  };
  const _d = desenharBatalha;
  desenharBatalha = function () { _d(); if (salaAtiva && mostrada !== salaAtiva && LINHAS[salaAtiva]) mostra(salaAtiva); else confere(); };
})();
