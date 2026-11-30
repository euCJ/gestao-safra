import { menos, reduz, clamp, lerp, easeInOut, esc } from './util.js';
import { AREAS, IC } from '../data/areas.js';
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
  let timers = [];
  function tocarNota() {
    timers.forEach(clearTimeout); timers = [];
    if (reduz()) { colocar(3, false); return; }
    colocar(0, false);
    [1, 2, 3].forEach((i, k) => timers.push(setTimeout(() => colocar(i, true), 700 + k * 1150)));
  }
  medirTrilho(); colocar(0, false);
  const obsTrilho = new IntersectionObserver(es => { if (es[0].isIntersecting) { tocarNota(); obsTrilho.disconnect(); } }, { threshold: .55 });
  obsTrilho.observe(trilho);
  document.getElementById('repetirNota').addEventListener('click', tocarNota);
  addEventListener('resize', () => { medirTrilho(); const acesas = estacoes.filter(e => e.classList.contains('acesa')).length - 1; colocar(Math.max(0, acesas), false); });

  /* =================== Recursos: o sistema para clicar =================== */
  const sisLado = document.getElementById('sisLado'), sisConteudo = document.getElementById('sisConteudo'), sisNotas = document.getElementById('sisNotas');
  const celula = v => {
    if (!Array.isArray(v)) return v === 'Autorizada' ? `<span class="sis-chip">${esc(v)}</span>` : esc(v);
    const [txt, tipo, n] = v;
    const corpoCel = /^(Autorizada|Recusada|Enviando)/.test(txt) ? `<span class="sis-chip ${tipo}">${esc(txt)}</span>` : esc(txt);
    return corpoCel + (n ? `<span class="marca-n">${n}</span>` : '');
  };
  function telaHTML(a) {
    const kpis = a.kpis.map(([k, v], i) => `<div class="sis-kpi${a.id === 'peixe' && i === 3 ? ' forte' : ''}"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('');
    const graf = a.grafico ? `<div class="mini-graf"><svg viewBox="0 0 600 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 85 C 120 80, 220 64, 330 46 S 500 12, 600 6" fill="none" stroke="#B9C3B5" stroke-width="1.5" stroke-dasharray="4 5" vector-effect="non-scaling-stroke"/><path d="M0 86 C 90 82, 170 72, 250 58 S 360 36, 400 30" fill="none" stroke="#2C7862" stroke-width="2.6" vector-effect="non-scaling-stroke"/></svg></div>` : '';
    const th = a.cols.map((c, i) => `<th class="${i >= 2 ? 'r' : ''}${i === 1 ? ' esconde' : ''}">${esc(c)}</th>`).join('');
    const tb = a.linhas.map(l => `<tr>${l.map((v, i) => `<td class="${i >= 2 ? 'r' : ''}${i === 1 ? ' esconde' : ''}">${celula(v)}</td>`).join('')}</tr>`).join('');
    return `<div class="sis-topo"><div><b>${esc(a.titulo)}</b><small>${esc(a.sub)}</small></div><span class="sis-chip">Dados de exemplo</span></div>
      <div class="sis-kpis">${kpis}</div>${graf}
      <div class="tabela-wrap"><table class="tabela"><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table></div>`;
  }
  const notasHTML = a => a.notas.map(([t, p], i) => `<div class="sis-nota"><b><span class="marca-n">${i + 1}</span>${esc(t)}</b><p>${esc(p)}</p></div>`).join('');
  const sisBotoes = AREAS.map((a, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'area-' + a.id; b.setAttribute('aria-controls', 'sisConteudo');
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[a.ic]}</svg>${esc(a.nome)}`;
    b.addEventListener('click', () => escolherArea(i, true)); sisLado.appendChild(b); return b;
  });
  sisLado.addEventListener('keydown', e => {
    const i = sisBotoes.indexOf(document.activeElement); if (i < 0) return;
    let n = null;
    if (['ArrowDown', 'ArrowRight'].includes(e.key)) n = (i + 1) % sisBotoes.length;
    if (['ArrowUp', 'ArrowLeft'].includes(e.key)) n = (i - 1 + sisBotoes.length) % sisBotoes.length;
    if (n !== null) { e.preventDefault(); sisBotoes[n].focus(); escolherArea(n, true); }
  });
  let areaAtual = -1;
  function escolherArea(i, animar) {
    if (i === areaAtual) return; areaAtual = i;
    sisBotoes.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    sisConteudo.setAttribute('aria-labelledby', sisBotoes[i].id);
    sisConteudo.innerHTML = telaHTML(AREAS[i]); sisNotas.innerHTML = notasHTML(AREAS[i]);
    if (sisLado.scrollWidth > sisLado.clientWidth) sisLado.scrollTo({ left: sisBotoes[i].offsetLeft - 8, behavior: animar && !reduz() ? 'smooth' : 'auto' });
    if (animar && !reduz()) [sisConteudo, sisNotas].forEach(el => { el.classList.remove('trocando'); void el.offsetWidth; el.classList.add('trocando'); });
  }
  escolherArea(4, false);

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
