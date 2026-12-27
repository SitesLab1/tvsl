(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], raiz = document.body.dataset.raiz;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)'), estreito = matchMedia('(max-width:760px)');
  document.documentElement.classList.add('js');
  // aberto por duplo clique: as pastas precisam do index.html
  if (location.protocol === 'file:') $$('a[href]').forEach(a => { const h = a.getAttribute('href'); if (/^(https?:|#|mailto:)/.test(h)) return; const [c, f] = h.split('#'); if (c === '' || c.endsWith('/')) a.setAttribute('href', c + 'index.html' + (f ? '#' + f : '')); });
  const guarda = { ler() { try { return JSON.parse(localStorage.getItem('tvsl') || '{}'); } catch { return {}; } }, por(k, v) { try { const d = guarda.ler(); d[k] = v; d.ultimo = k; localStorage.setItem('tvsl', JSON.stringify(d)); } catch {} } };
  const visto = guarda.ler();
  $$('[data-parte]').forEach(a => { const v = visto[a.dataset.parte]; if (!v) return; const b = $('.visto', a); b.hidden = false; b.style.setProperty('--p', Math.min(100, v.t / v.d * 100) + '%'); });
  const cont = $('[data-continuar]');
  if (cont && visto.ultimo && visto[visto.ultimo] && (!cont.dataset.continuar || visto.ultimo.startsWith(cont.dataset.continuar + '/'))) {
    const links = $$('[data-parte]'); let i = links.findIndex(a => a.dataset.parte === visto.ultimo); const v = visto[visto.ultimo];
    if (i >= 0) { const fim = v.t / v.d > .95; if (fim && links[i + 1]) i++; if (!(fim && i === links.length - 1 && links[i].dataset.parte === visto.ultimo)) { cont.href = links[i].href; cont.textContent = (fim ? 'Assistir: ' : 'Continuar: ') + $('b', links[i]).textContent.split(':')[0]; } }
  }
  // luz da tela: pinta uma cópia minúscula do vídeo e espalha a cor pelo ambiente
  const luz = (tela, video) => { if (calmo.matches || !tela) return; const p = tela.getContext('2d'); let id = 0;
    const pinta = () => { if (video.readyState > 1 && !document.hidden) { p.globalAlpha = .12; p.drawImage(video, 0, 0, 24, 16); } };
    new IntersectionObserver(([x]) => { clearInterval(id); if (x.isIntersecting) { id = setInterval(pinta, 50); if (tela.dataset.luz) { if (!video.src) video.src = tela.dataset.luz; video.play().catch(() => {}); } } else if (tela.dataset.luz) video.pause(); }, { rootMargin: '80px' }).observe(tela); };
  $$('[data-luz]').forEach(c => { const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; luz(c, v); });
  // estúdio
  const est = $('[data-estudio]');
  if (est) {
    const telas = $$('.tela', est), cen = $('.cenario', est); let ativa = 0, visivel = true;
    if (!calmo.matches) { est.classList.add('acende'); setTimeout(() => est.classList.remove('acende'), 1500); }
    const toca = () => telas.forEach((t, i) => { const v = $('video', t); if (!v) return; const sim = visivel && !document.hidden && !calmo.matches && (!estreito.matches || i === ativa); if (sim) { if (!v.src) v.src = v.dataset.trecho; v.onplaying = () => v.classList.add('toca'); v.play().catch(() => {}); } else { v.pause(); if (estreito.matches) v.classList.remove('toca'); } });
    const arruma = () => { let k = 0; telas.forEach((t, i) => { t.classList.toggle('ativa', i === ativa); if (i !== ativa) t.style.setProperty('--k', k++); }); toca(); };
    luz($('.luz-estudio', est), $('video', telas[0]));
    arruma(); estreito.addEventListener('change', arruma); document.addEventListener('visibilitychange', toca);
    new IntersectionObserver(([x]) => { visivel = x.isIntersecting; toca(); }, { threshold: .1 }).observe(est);
    telas.forEach((t, i) => $('a', t).addEventListener('click', ev => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; const a = ev.currentTarget, h = a.getAttribute('href');
      if (estreito.matches && i !== ativa) { ev.preventDefault(); ativa = i; arruma(); return; }
      if (h.includes('#') || calmo.matches) return; ev.preventDefault(); if (est.classList.contains('entrando')) return;
      const c = cen.getBoundingClientRect(), r = t.getBoundingClientRect(), e = est.getBoundingClientRect(), z = Math.min(e.height / r.height, e.width / r.width, 4), cx = r.left + r.width / 2 - c.left, cy = r.top + r.height / 2 - c.top;
      cen.style.transformOrigin = '0 0'; cen.style.transform = `translate(${e.width / 2 - (c.left - e.left) - cx * z}px,${e.height / 2 - (c.top - e.top) - cy * z}px) scale(${z})`; est.classList.add('entrando'); setTimeout(() => location.href = a.href, 600);
    }));
    addEventListener('pageshow', () => { est.classList.remove('entrando'); cen.style.transform = ''; });
    let x0 = null, y0; cen.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    cen.addEventListener('touchend', e => { if (x0 === null || !estreito.matches) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { ativa = (ativa + (dx < 0 ? 1 : -1) + telas.length) % telas.length; arruma(); } x0 = null; }, { passive: true });
  }
  // rolagem: a câmera se aproxima da tela central e a cortina abre; subindo, tudo volta
  const camera = $('.camera'), chamada = $('.chamada'), cortina = $('.cortina'); let quadro = 0;
  const rola = () => { quadro = 0; const h = innerHeight;
    if (camera) { const q = estreito.matches ? 0 : Math.min(1, Math.max(0, scrollY / (h * .45))); camera.style.transform = q ? `scale(${1 + q * q * .7})` : ''; chamada.style.opacity = Math.max(0, 1 - q * 1.7); }
    if (cortina) { const c = cortina.getBoundingClientRect(); cortina.style.setProperty('--abre', Math.min(1, Math.max(0, (h * .75 - c.top) / (h * .75))).toFixed(3)); } };
  if (calmo.matches) cortina?.style.setProperty('--abre', 1); else { addEventListener('scroll', () => { quadro ||= requestAnimationFrame(rola); }, { passive: true }); addEventListener('resize', rola); rola(); }
  // em cartaz: a cena grande acompanha a parte escolhida
  $$('[data-cartaz]').forEach(c => { const cenas = $$('.cena', c), cs = $$('.parte', c), mostra = i => { if (!cenas[i]) return; cenas.forEach((x, k) => x.classList.toggle('ativa', k === i)); cs.forEach((x, k) => x.classList.toggle('mostra', k === i)); }; cs.forEach((a, i) => { a.addEventListener('pointerenter', () => mostra(i)); a.addEventListener('focus', () => mostra(i)); }); mostra(0); });
  // personagens
  const el = $('[data-elenco]');
  if (el) { const p = $$('.pessoa', el), fila = $('.fila', el), foco = $('.foco', el), escolhe = i => { p.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); const a = p[i].getBoundingClientRect(), e = el.getBoundingClientRect(); foco.style.setProperty('--fx', a.left - e.left + a.width / 2 + 'px'); }; escolhe(0); addEventListener('resize', () => escolhe(p.findIndex(b => b.getAttribute('aria-pressed') === 'true')));
    p.forEach((b, i) => { b.addEventListener('click', () => { escolhe(i); if (fila.scrollWidth > fila.clientWidth + 4) fila.scrollTo({ left: b.offsetLeft - (fila.clientWidth - b.offsetWidth) / 2, behavior: calmo.matches ? 'auto' : 'smooth' }); }); b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = p[(i + d + p.length) % p.length]; n.focus(); n.click(); } }); });
    let q; fila.addEventListener('scroll', () => { cancelAnimationFrame(q); q = requestAnimationFrame(() => { if (fila.scrollWidth <= fila.clientWidth + 4) return; const m = fila.scrollLeft + fila.clientWidth / 2; escolhe(p.reduce((a, b, i) => Math.abs(b.offsetLeft + b.offsetWidth / 2 - m) < Math.abs(p[a].offsetLeft + p[a].offsetWidth / 2 - m) ? i : a, 0)); }); }, { passive: true }); }
  // previsão: passou da hora, volta para "Em breve"
  $$('[data-previsao]').forEach(q => { const d = new Date(q.dataset.previsao); if (isNaN(d) || d < new Date()) return; q.textContent = 'Previsão: ' + d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' }) + ', às ' + d.toLocaleTimeString('pt-BR', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).replace(':00', 'h').replace(/^0/, ''); });
  // seu negócio: a seção fica presa e a rolagem passa as três cenas; com movimento reduzido ou tela muito baixa, as cenas ficam abertas em sequência
  const neg = $('.negocio');
  if (neg) { const pr = $('.prende', neg), abas = $$('[role=tab]', neg), cenas = $$('.cena', neg), N = abas.length; let atual = -1, larg = 0, q = 0;
    const medida = () => { const c = getComputedStyle(neg), t = parseFloat(c.paddingTop), y = neg.getBoundingClientRect().top + scrollY + t; return { y, curso: neg.offsetHeight - t - parseFloat(c.paddingBottom) - pr.offsetHeight }; };
    const mostra = k => { if (k === atual) return; atual = k; abas.forEach((x, n) => { x.setAttribute('aria-selected', n === k); x.tabIndex = n === k ? 0 : -1; cenas[n].classList.toggle('ativa', n === k); if (n === k) cenas[n].removeAttribute('aria-hidden'); else cenas[n].setAttribute('aria-hidden', 'true'); }); };
    const passa = () => { q = 0; if (neg.classList.contains('aberto')) return; const { y, curso } = medida(), v = Math.min(1, Math.max(0, (scrollY - y) / curso)) * N; mostra(Math.min(N - 1, Math.floor(v))); abas.forEach((x, n) => x.style.setProperty('--p', Math.min(1, Math.max(0, v - n)).toFixed(3))); };
    const arma = () => { const abre = calmo.matches || innerHeight < 520; neg.classList.toggle('aberto', abre); atual = -1; if (abre) cenas.forEach(x => x.removeAttribute('aria-hidden')); else passa(); };
    const vai = k => { const { y, curso } = medida(); scrollTo({ top: y + curso * (k + .15) / N, behavior: 'smooth' }); };
    abas.forEach((b, n) => { b.addEventListener('click', () => vai(n)); b.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const k = (n + d + N) % N; abas[k].focus({ preventScroll: true }); vai(k); } }); });
    // no celular a barra do navegador muda a altura durante a rolagem: só rearma quando a largura muda
    const redim = () => { if (innerWidth !== larg) { larg = innerWidth; arma(); } else passa(); };
    calmo.addEventListener('change', arma); addEventListener('resize', redim); addEventListener('scroll', () => { q ||= requestAnimationFrame(passa); }, { passive: true }); redim(); }
  // episódio: as partes trocam na mesma página, como canal de TV
  const sala = $('[data-episodio]');
  if (sala) { const ps = JSON.parse($('[data-partes]', sala).textContent), v = $('video', sala), visor = $('.visor', sala), tocar = $('.tocar', sala), fim = $('.depois', sala), c = $('[data-compartilhar]', sala), av = $('.aviso', sala), nums = $$('.numeros a', sala); let at = +sala.dataset.episodio, conta, ult = 0, vez = 0, trocando = false; luz($('.luz', sala), v);
    const dorme = t => new Promise(k => setTimeout(k, t));
    v.addEventListener('loadedmetadata', () => { const i = guarda.ler()[ps[at].id]; if (i && i.t > 3 && i.t / i.d < .95) v.currentTime = i.t; });
    const salva = () => { if (v.duration) guarda.por(ps[at].id, { t: Math.round(v.currentTime), d: Math.round(v.duration) }); };
    v.addEventListener('timeupdate', () => { if (!trocando && Math.abs(v.currentTime - ult) > 4) { ult = v.currentTime; salva(); } });
    // botão de play: parado, a imagem inteira é clicável; em pausa, só o círculo, para a barra do vídeo continuar livre
    const parado = () => { v.controls = false; tocar.className = 'tocar inteiro'; tocar.hidden = false; }; parado();
    const toca = () => v.play().catch(() => { if (v.paused && !trocando) tocar.hidden = false; });
    tocar.addEventListener('click', () => { const foco = document.activeElement === tocar; toca(); if (foco) v.focus({ preventScroll: true }); });
    const para = () => { clearInterval(conta); fim.hidden = true; };
    v.addEventListener('play', () => { para(); v.controls = true; tocar.hidden = true; });
    v.addEventListener('pause', () => { if (trocando) return; salva(); if (!v.ended) { tocar.className = 'tocar'; tocar.hidden = false; } });
    const troca = async (i, { segue = false } = {}) => { if (i === at || !ps[i]) return; const m = ++vez, p = ps[i], tocava = segue || !v.paused; if (!trocando) salva(); trocando = true; v.pause(); para(); sala.classList.add('trocando');
      try { history.replaceState(null, '', p.pagina); } catch {}
      at = i; const im = new Image(); im.src = p.capa; await Promise.all([dorme(calmo.matches ? 0 : 270), Promise.race([im.decode().catch(() => {}), dorme(900)])]); if (m !== vez) return;
      ult = 0; $$('track', v).forEach(t => t.remove()); v.poster = p.capa; v.src = p.video; if (p.legenda) { const t = document.createElement('track'); Object.assign(t, { kind: 'captions', srclang: 'pt-BR', label: 'Português', src: p.legenda }); v.append(t); }
      document.title = p.aba; $('h1', sala).textContent = p.titulo; $('[data-resumo]', sala).textContent = p.resumo; const na = $('[data-noar]', sala); na.textContent = p.noar; na.hidden = !p.noar; av.textContent = '';
      nums.forEach((x, k) => k === i ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')); c.dataset.compartilhar = p.url; c.dataset.titulo = p.nome;
      const u = i === ps.length - 1; $('[data-segue]', fim).hidden = u; $('[data-final]', fim).hidden = !u; $('[data-numero]', fim).textContent = i + 2;
      parado(); trocando = false; sala.classList.remove('trocando'); if (tocava) toca(); };
    nums.forEach((x, k) => x.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); troca(k); }));
    (window.requestIdleCallback || setTimeout)(() => ps.forEach(p => { new Image().src = p.capa; }));
    v.addEventListener('ended', () => { salva(); tocar.hidden = true; if (document.fullscreenElement) document.exitFullscreen(); if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen(); fim.hidden = false; if (at === ps.length - 1) return; let s = 5; const n = $('[data-conta]', fim); n.textContent = s; clearInterval(conta); conta = setInterval(() => { n.textContent = --s; if (s <= 0) troca(at + 1, { segue: true }); }, 1000); });
    $('[data-seguir]', fim).addEventListener('click', () => troca(at + 1, { segue: true })); $('[data-cancelar]', fim).addEventListener('click', () => { para(); tocar.className = 'tocar'; tocar.hidden = false; }); $('[data-rever]', fim).addEventListener('click', () => { v.currentTime = 0; toca(); });
    c.addEventListener('click', async () => { const url = c.dataset.compartilhar; try { if (navigator.share) await navigator.share({ title: c.dataset.titulo, url }); else { await navigator.clipboard.writeText(url); av.textContent = 'Link copiado. Agora é só colar na conversa.'; } } catch (e) { if (e.name !== 'AbortError') av.textContent = 'Não deu para copiar. O link é ' + url; } }); }
  // ícones flutuantes: saem da frente do vídeo, dos botões e dos links do rodapé
  const flu = $('.flutua');
  if (flu) { const em = $('[data-email]', flu); if (matchMedia('(hover:hover) and (pointer:fine)').matches) { em.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(em.getAttribute('href').slice(7)); em.target = '_blank'; em.rel = 'noopener'; }
    const alvos = $$('.visor,.botao,.parte,.rodape li a'); let q = 0; const livre = () => { q = 0; const f = flu.getBoundingClientRect(); flu.classList.toggle('sai', alvos.some(x => { const a = x.getBoundingClientRect(); return a.width && a.left < f.right && a.right > f.left && a.top < f.bottom + 6 && a.bottom > f.top - 6; })); };
    addEventListener('scroll', () => { q ||= requestAnimationFrame(livre); }, { passive: true }); addEventListener('resize', livre); addEventListener('load', livre); livre(); }
  // busca
  const bu = $('#busca'); if (bu) { const lim = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); bu.addEventListener('input', () => { let n = 0; $$('[data-busca]').forEach(l => { const ok = lim(l.dataset.busca).includes(lim(bu.value.trim())); l.hidden = !ok; n += ok; }); $('.nada').hidden = n > 0; }); }
  // entradas: entram ao descer e recuam ao subir
  const io = new IntersectionObserver(xs => xs.forEach(x => { if (x.isIntersecting) x.target.classList.add('dentro'); else if (x.boundingClientRect.top > 0) x.target.classList.remove('dentro'); }), { rootMargin: '0px 0px -8% 0px' });
  // títulos entram linha por linha
  const titulos = calmo.matches ? [] : $$('main h2').filter(h => !h.closest('.texto,.novidades'));
  titulos.forEach(h => { const ps = h.textContent.split(' '); h.textContent = ''; ps.forEach((w, i) => { const s = document.createElement('span'); s.className = 'palavra'; s.textContent = w; h.append(s, i < ps.length - 1 ? ' ' : ''); }); });
  const linhas = () => titulos.forEach(h => { let y = null, l = -1; [...h.children].forEach(s => { if (s.offsetTop !== y) { y = s.offsetTop; l++; } s.style.setProperty('--l', l); }); }); linhas(); addEventListener('resize', linhas);
  titulos.forEach(h => io.observe(h));
  const entra = (s, passo) => $$(s).forEach((x, i) => { x.classList.add('surge'); if (passo) x.style.setProperty('--i', i); io.observe(x); });
  entra('.inicio .cartaz-texto>:not(h2),.proxima-texto>:not(h2),.negocio-topo>p,.sobre>div>p'); entra('.inicio .partes>li', 1); entra('.pessoa', 1); entra('.abas'); entra('.sobre details', 1);
})();
