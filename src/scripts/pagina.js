import { menos, reduz, clamp, lerp, easeInOut, esc } from './util.js';
import { heroi, ligar, desligar, medir, quadro, estaRodando } from './agua.js';

  /* =================== Revelação ao rolar (uma vez) =================== */
  const rvs = [...document.querySelectorAll('.rv')];
  const obsRv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); obsRv.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  rvs.forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight) el.classList.add('in'); else obsRv.observe(el);
  });

  /* =================== Rotina espalhada → um cadastro =================== */
  const trilhoRotina = document.getElementById('trilhoRotina');
  const palco = document.getElementById('palco');
  const janela = document.getElementById('janela');
  const slots = [...janela.querySelectorAll('.slot')];
  const pecas = [...palco.querySelectorAll('.peca')];
  const legA = palco.querySelector('.legenda-palco .a'), legB = palco.querySelector('.legenda-palco .b');
  const espalhado = [
    { x: -.2, y: -.24, r: -9, s: 1.04 },
    { x: .22, y: -.2, r: 7, s: 1.02 },
    { x: -.18, y: .22, r: 5, s: 1.03 },
    { x: .2, y: .26, r: -6, s: 1.05 }
  ];
  let finais = [];
  function medirPalco() {
    const pr = palco.getBoundingClientRect();
    janela.style.opacity = 1; janela.style.transform = 'none';
    finais = slots.map(s => { const r = s.getBoundingClientRect(); return { x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height }; });
    pecas.forEach((p, i) => { const f = finais[i]; Object.assign(p.style, { left: f.x + 'px', top: f.y + 'px', width: f.w + 'px', height: f.h + 'px' }); });
    pintarRotina();
  }
  function progressoRotina() {
    if (reduz()) return 1;
    const r = trilhoRotina.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  }
  function pintarRotina() {
    if (!finais.length) return;
    const p = progressoRotina();
    const PW = palco.offsetWidth, PH = palco.offsetHeight;
    pecas.forEach((el, i) => {
      const f = finais[i], e = espalhado[i];
      const ini = .1 + i * .06, fim = ini + .48;
      const k = easeInOut(clamp((p - ini) / (fim - ini)));
      const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
      const ox = PW / 2 + e.x * PW * 1.45 - cx, oy = PH / 2 + e.y * PH * 1.4 - cy;
      const tx = lerp(ox, 0, k), ty = lerp(oy, 0, k), rot = lerp(e.r, 0, k), sc = lerp(e.s, 1, k);
      el.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      const m = clamp((p - (fim - .12)) / .16);
      el.children[0].style.opacity = 1 - m;
      el.children[1].style.opacity = m;
      el.children[2].style.opacity = 1 - clamp(m * 1.6);
      el.style.zIndex = 2;
    });
    const j = clamp((p - .42) / .25);
    janela.style.opacity = j;
    janela.style.transform = `scale(${lerp(.96, 1, easeInOut(j)).toFixed(3)})`;
    const lb = clamp((p - .72) / .12);
    legA.style.opacity = 1 - lb; legB.style.opacity = lb;
  }

  /* =================== Cartões empilhados =================== */
  const cartoes = [...document.querySelectorAll('.cartao')];
  function pintarPilha() {
    if (reduz()) return;
    cartoes.forEach((c, i) => {
      const prox = cartoes[i + 1];
      if (!prox) { c.style.transform = ''; c.style.setProperty('--sombra', 0); return; }
      const rc = c.getBoundingClientRect(), rp = prox.getBoundingClientRect();
      const cobre = clamp((rc.bottom - rp.top) / rc.height);
      c.style.transform = `scale(${(1 - cobre * .05).toFixed(4)})`;
      c.style.setProperty('--sombra', (cobre * .28).toFixed(3));
    });
  }

  /* =================== Laço de rolagem =================== */
  let pedido = false;
  function aoRolar() {
    if (pedido) return; pedido = true;
    requestAnimationFrame(() => {
      pedido = false;
      pintarRotina(); pintarPilha();
      const coberto = scrollY > heroi.offsetHeight + 40;
      if (coberto) desligar(); else if (!document.hidden) ligar();
    });
  }
  addEventListener('scroll', aoRolar, { passive: true });
  const topo = document.querySelector('.topo');
  const compactar = () => topo.classList.toggle('compacto', scrollY > 60);
  addEventListener('scroll', compactar, { passive: true }); compactar();
  addEventListener('resize', () => { medirPalco(); pintarPilha(); });
  document.fonts && document.fonts.ready.then(() => { medir(); medirPalco(); });
  setTimeout(() => { medir(); if (!estaRodando()) quadro(performance.now()); }, 1600);
  medirPalco();

  /* =================== Faixa de palavras: pausa fora da tela =================== */
  const pausaFora = (el) => new IntersectionObserver(es => es.forEach(e => el.classList.toggle('parada', !e.isIntersecting))).observe(el);
  pausaFora(document.getElementById('faixa'));
  pausaFora(document.getElementById('final'));

  /* =================== Trilho da nota =================== */
  const trilho = document.getElementById('trilhoNota');
  const estacoes = [...trilho.querySelectorAll('.estacao')];
  const doc = document.getElementById('notaDoc');
  const st = document.getElementById('notaSt');
  const lTr = trilho.querySelector('.linha-trilho'), lCh = trilho.querySelector('.linha-cheia');
  const status = ['XML do fornecedor', 'Entrou no depósito', 'NFC-e autorizada', 'Lançada no razão'];
  const vertical = () => innerWidth <= 820;
  function pos(i) {
    const tr = trilho.getBoundingClientRect(), pr = estacoes[i].querySelector('.ponto').getBoundingClientRect();
    return { x: pr.left - tr.left + pr.width / 2, y: pr.top - tr.top + pr.height / 2 };
  }
  function medirTrilho() {
    const a = pos(0), b = pos(3);
    if (vertical()) { [lTr, lCh].forEach(l => { Object.assign(l.style, { height: (b.y - a.y) + 'px', width: '', top: a.y + 'px', left: (a.x - 1) + 'px' }); }); }
    else { [lTr, lCh].forEach(l => { Object.assign(l.style, { width: (b.x - a.x) + 'px', height: '', top: '', left: '' }); }); }
  }
  function colocar(i, animar) {
    const p = pos(i), base = pos(0);
    let tf;
    if (vertical()) tf = 'none';
    else tf = `translate3d(${(p.x - base.x - 11).toFixed(1)}px,0,0)`;
    const enche = vertical() ? `scaleY(${i / 3})` : `scaleX(${i / 3})`;
    if (animar && !reduz()) {
      doc.animate([{ transform: getComputedStyle(doc).transform === 'none' ? 'translate3d(0,0,0)' : getComputedStyle(doc).transform }, { transform: tf }], { duration: 620, easing: 'cubic-bezier(.77,0,.175,1)', fill: 'forwards' });
      lCh.animate([{ transform: getComputedStyle(lCh).transform }, { transform: enche }], { duration: 620, easing: 'cubic-bezier(.77,0,.175,1)', fill: 'forwards' });
    } else {
      doc.getAnimations().forEach(a => a.cancel()); lCh.getAnimations().forEach(a => a.cancel());
      doc.style.transform = tf; lCh.style.transform = enche;
    }
    estacoes.forEach((e, k) => e.classList.toggle('acesa', k <= i));
    setTimeout(() => {
      st.textContent = status[i];
      if (!reduz()) st.animate([{ opacity: 0, filter: 'blur(2px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 220, easing: 'ease-out' });
    }, animar ? 380 : 0);
  }
  // Loop: a nota anda pelas 4 etapas, segura no fim, volta ao começo e repete enquanto a seção está na tela.
  const PASSO_NOTA = 1150, SEGURA_FIM = 2600, VOLTA_MS = 520;
  let timers = [], notaVisivel = false;
  const limparNota = () => { timers.forEach(clearTimeout); timers = []; };
  function cicloNota() {
    limparNota();
    if (reduz()) { colocar(3, false); return; }
    colocar(0, false);
    doc.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    [1, 2, 3].forEach((i, k) => timers.push(setTimeout(() => colocar(i, true), 900 + k * PASSO_NOTA)));
    const fim = 900 + 2 * PASSO_NOTA + 620 + SEGURA_FIM;
    timers.push(setTimeout(() => {
      doc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
      lCh.animate([{ transform: getComputedStyle(lCh).transform }, { transform: vertical() ? 'scaleY(0)' : 'scaleX(0)' }], { duration: VOLTA_MS, easing: 'cubic-bezier(.77,0,.175,1)', fill: 'forwards' });
      estacoes.forEach((e, k) => e.classList.toggle('acesa', k === 0));
    }, fim));
    timers.push(setTimeout(() => { if (notaVisivel) cicloNota(); }, fim + VOLTA_MS + 80));
  }
  medirTrilho(); colocar(0, false);
  new IntersectionObserver(es => {
    const v = es[0].isIntersecting;
    if (v && !notaVisivel) { notaVisivel = true; cicloNota(); }
    else if (!v && notaVisivel) { notaVisivel = false; limparNota(); }
  }, { threshold: .35 }).observe(trilho);
  addEventListener('resize', () => { medirTrilho(); const acesas = estacoes.filter(e => e.classList.contains('acesa')).length - 1; colocar(Math.max(0, acesas), false); });

  /* =================== Recursos: tour pelas telas reais =================== */
  // O cursor vai até cada ponto, "clica" e a tela aproxima ali; a nota correspondente acende ao lado.
  const ZOOM = 1.65, PASSO_MS = 4200;
  const abasTelas = [...document.querySelectorAll('.telas-abas [role="tab"]')];
  const paineisTelas = abasTelas.map((b) => document.getElementById(b.getAttribute('aria-controls')));
  const tour = { painel: -1, ponto: 0, timer: null, visivel: false, livre: false, pausado: false };

  function partes(p) {
    const el = paineisTelas[p];
    return {
      el,
      vista: el.querySelector('.tela-vista'),
      zoom: el.querySelector('.tela-zoom'),
      pontos: [...el.querySelectorAll('.tela-camada[data-camada="0"] .tela-ponto')],
      notas: [...el.querySelectorAll('.tela-nota')],
      camadas: [...el.querySelectorAll('.tela-camada')],
      trocas: [...el.querySelectorAll('.tela-troca')],
      clique: el.querySelector('.tela-clique'),
      rotulo: el.querySelector('.tela-rotulo')
    };
  }
  function afastar(P) { P.zoom.style.transform = 'scale(1)'; P.zoom.style.setProperty('--inv', 1); }
  function irAoPonto(k, imediato) {
    const P = partes(tour.painel);
    if (!P.pontos.length) return;
    tour.ponto = (k + P.pontos.length) % P.pontos.length;
    const alvo = P.pontos[tour.ponto], x = +alvo.dataset.x, y = +alvo.dataset.y;
    P.notas.forEach((n, i) => n.classList.toggle('ativa', i === tour.ponto));
    P.pontos.forEach((n, i) => n.classList.toggle('ativo', i === tour.ponto));
    P.vista.style.setProperty('--cx', x + '%'); P.vista.style.setProperty('--cy', y + '%');
    if (reduz()) return;
    afastar(P);
    clearTimeout(tour.zoomT);
    tour.zoomT = setTimeout(() => {
      P.clique.classList.remove('vai'); void P.clique.offsetWidth; P.clique.classList.add('vai');
      P.zoom.style.transformOrigin = `${x}% ${y}%`;
      P.zoom.style.transform = `scale(${ZOOM})`;
      P.zoom.style.setProperty('--inv', (1 / ZOOM).toFixed(3));
    }, imediato ? 80 : 850);
  }
  function agendar() {
    clearInterval(tour.timer);
    if (reduz() || !tour.visivel || tour.livre || tour.pausado) return;
    tour.timer = setInterval(() => irAoPonto(tour.ponto + 1), PASSO_MS);
  }
  function mostrarCamada(P, c) {
    P.camadas.forEach((el) => el.classList.toggle('ativa', +el.dataset.camada === c));
    P.trocas.forEach((el) => el.classList.toggle('ativa', +el.dataset.camada === c));
    const cam = P.camadas.find((el) => +el.dataset.camada === c);
    if (P.rotulo && cam) P.rotulo.textContent = cam.dataset.rotulo;
    tour.livre = c !== 0;
    P.vista.classList.toggle('livre', tour.livre);
    P.notas.forEach((n) => n.classList.toggle('ativa', false));
    afastar(P);
    if (!tour.livre) irAoPonto(0, true);
    agendar();
  }
  function escolherPainel(i, animar) {
    if (i === tour.painel && !animar) return;
    abasTelas.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    paineisTelas.forEach((p, k) => { p.hidden = k !== i; });
    tour.painel = i;
    const P = partes(i);
    if (animar && !reduz()) { P.el.classList.remove('entra'); void P.el.offsetWidth; P.el.classList.add('entra'); }
    if (P.trocas.length) mostrarCamada(P, 0); else { tour.livre = false; P.vista.classList.remove('livre'); irAoPonto(0, true); agendar(); }
    const aba = abasTelas[i];
    if (aba.parentElement.scrollWidth > aba.parentElement.clientWidth) aba.parentElement.scrollTo({ left: aba.offsetLeft - 12, behavior: reduz() ? 'auto' : 'smooth' });
  }
  abasTelas.forEach((b, i) => b.addEventListener('click', () => escolherPainel(i, true)));
  abasTelas[0]?.parentElement.addEventListener('keydown', (e) => {
    const i = abasTelas.indexOf(document.activeElement); if (i < 0) return;
    let n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % abasTelas.length;
    if (e.key === 'ArrowLeft') n = (i - 1 + abasTelas.length) % abasTelas.length;
    if (n !== null) { e.preventDefault(); abasTelas[n].focus(); escolherPainel(n, true); }
  });
  paineisTelas.forEach((el, i) => {
    el.querySelectorAll('.tela-nota').forEach((n) => n.addEventListener('click', () => {
      const P = partes(i);
      if (tour.livre && P.trocas.length) mostrarCamada(P, 0);
      irAoPonto(+n.dataset.k, true); agendar();
    }));
    el.querySelectorAll('.tela-troca').forEach((t) => t.addEventListener('click', () => mostrarCamada(partes(i), +t.dataset.camada)));
    const vista = el.querySelector('.tela-vista');
    vista.addEventListener('pointerenter', () => { tour.pausado = true; agendar(); });
    vista.addEventListener('pointerleave', () => { tour.pausado = false; agendar(); });
  });
  if (abasTelas.length) {
    new IntersectionObserver((es) => { tour.visivel = es[0].isIntersecting; agendar(); }, { threshold: 0.35 })
      .observe(document.querySelector('.telas-abas').parentElement);
    escolherPainel(0, false);
  }

  /* =================== Conversa do WhatsApp =================== */
  const msgs = [...document.querySelectorAll('#conversa .msg')];
  const digitando = document.getElementById('digitando');
  let zapTimers = [];
  function tocarZap() {
    zapTimers.forEach(clearTimeout); zapTimers = [];
    if (reduz()) { msgs.forEach(m => m.classList.remove('escondida')); digitando.classList.remove('on'); return; }
    msgs.forEach(m => { m.classList.add('escondida'); m.classList.remove('entra'); });
    let t = 300;
    msgs.forEach(m => {
      const doAgente = m.classList.contains('agente');
      if (doAgente) {
        zapTimers.push(setTimeout(() => { m.parentElement.appendChild(digitando); digitando.classList.add('on'); }, t));
        t += 950;
      }
      zapTimers.push(setTimeout(() => { if (doAgente) digitando.classList.remove('on'); m.classList.remove('escondida'); m.classList.add('entra'); }, t));
      t += doAgente ? 900 : 650;
    });
  }
  const zap = document.getElementById('mao');
  /* encaixa a tela do celular na perspectiva da foto (cantos medidos na foto de 1000 x 1500) */
  const telaCel = document.getElementById('telaCel');
  const CANTOS = [[419, 223], [775, 212], [765, 1022], [391, 1027]];
  function homografia(src, dst) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
    for (let i = 0; i < 8; i++) {
      let p = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
      for (let r = i + 1; r < 8; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < 8; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
    }
    const h = new Array(8);
    for (let i = 7; i >= 0; i--) { let t = b[i]; for (let c = i + 1; c < 8; c++) t -= A[i][c] * h[c]; h[i] = t / A[i][i]; }
    const [a1, b1, c1, d1, e1, f1, g1, h1] = h;
    return `matrix3d(${a1},${d1},0,${g1},${b1},${e1},0,${h1},0,0,1,0,${c1},${f1},0,1)`;
  }
  function encaixar() {
    const k = document.getElementById('maoCena').clientWidth / 1000; if (!k) return;
    telaCel.style.transform = homografia([[0, 0], [390, 0], [390, 844], [0, 844]], CANTOS.map(([x, y]) => [x * k, y * k]));
  }
  encaixar();
  if (window.ResizeObserver) new ResizeObserver(encaixar).observe(document.getElementById('maoCena')); else addEventListener('resize', encaixar);
  if (zap.getBoundingClientRect().top > innerHeight && !reduz()) {
    msgs.forEach(m => m.classList.add('escondida'));
    const obsZap = new IntersectionObserver(es => { if (es[0].isIntersecting) { tocarZap(); obsZap.disconnect(); } }, { threshold: .45 });
    obsZap.observe(zap);
  }
  document.getElementById('repetirZap')?.addEventListener('click', tocarZap);

  /* =================== Planos: mensal ou anual =================== */
  const seg = document.getElementById('seg');
  seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const c = b.dataset.ciclo; if (seg.dataset.ciclo === c) return;
    seg.dataset.ciclo = c;
    seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === b));
    document.querySelectorAll('[data-m]').forEach(el => {
      el.textContent = c === 'anual' ? el.dataset.a : el.dataset.m;
      if (!reduz()) { el.classList.remove('trocando'); void el.offsetWidth; el.classList.add('trocando'); }
    });
  });
  seg.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const alvo = document.getElementById(e.key === 'ArrowLeft' ? 'cicloMensal' : 'cicloAnual');
    alvo.focus(); alvo.click();
  });

  /* =================== Dúvidas =================== */
  document.querySelectorAll('#faq details').forEach((d) => {
    const s = d.querySelector('summary'), resp = d.querySelector('.resp');
    s.addEventListener('click', (e) => {
      if (reduz()) return;
      e.preventDefault();
      resp.getAnimations().forEach((a) => a.cancel());
      if (!d.open) {
        d.open = true;
        const h = resp.scrollHeight;
        resp.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' });
      } else {
        const h = resp.scrollHeight;
        const a = resp.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 180, easing: 'cubic-bezier(.23,1,.32,1)' });
        a.onfinish = () => { d.open = false; };
      }
    });
  });

  menos.addEventListener && menos.addEventListener('change', () => location.reload());
