import { reduz, clamp, lerp } from './util.js';

  /* =================== Herói: o viveiro visto de cima =================== */
  const heroi = document.getElementById('heroi');
  const cvA = document.getElementById('agua');
  const cvF = document.getElementById('flutua');
  const fx = cvF.getContext('2d');
  const fundo = document.createElement('canvas'), fg = fundo.getContext('2d');
  const chao = document.createElement('canvas'), cg = chao.getContext('2d');
  const dicaTxt = document.getElementById('dicaTxt'), tratoG = document.getElementById('tratoG');
  const mqToque = matchMedia('(hover: none)');
  const textoDica = () => { if (!gramas) dicaTxt.textContent = mqToque.matches ? 'Toque na água para fazer o trato' : 'Passe o mouse na água e clique para fazer o trato'; };
  mqToque.addEventListener && mqToque.addEventListener('change', textoDica);
  let W = 0, H = 0, FS = 1, rodando = false, ultimo = 0, gramas = 0, proxSuperficie = 0;
  const t0 = performance.now();
  const peixes = [], racao = [], gotas = [], folhas = [];
  const mouse = { x: -999, y: -999, vx: 0, vy: 0, t: 0 };
  const PASSO_SIM = 1 / 120; let simAcc = 0;
  const ultimaGota = { x: -999, y: -999 };

  // ---- WebGL: simulação da lâmina d'água (altura e velocidade) ----
  let glOk = false;
  try { const teste = document.createElement('canvas').getContext('webgl2'); glOk = !!(teste && teste.getExtension('EXT_color_buffer_float')); } catch (e) { glOk = false; }
  const gl = glOk ? cvA.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false }) : null;
  if (gl) gl.getExtension('EXT_color_buffer_float'); else { glOk = false; cvA.hidden = true; }

  const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
  const FS_SIM = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D s; uniform vec2 px; uniform vec4 gotas[8]; uniform int n; uniform float asp;
void main(){
  vec4 i = texture(s, uv);
  for (int k = 0; k < 8; k++) {
    if (k >= n) break;
    vec2 d = uv - gotas[k].xy; d.x *= asp;
    float r = length(d) / gotas[k].z;
    if (r < 1.) i.r += gotas[k].w * (.5 + .5 * cos(r * 3.14159265));
  }
  float m = (texture(s, uv - vec2(px.x, 0.)).r + texture(s, uv + vec2(px.x, 0.)).r + texture(s, uv - vec2(0., px.y)).r + texture(s, uv + vec2(0., px.y)).r) * .25;
  i.g += (m - i.r) * 2.;
  i.g *= .986;
  i.r += i.g;
  i.r *= .997;
  o = i;
}`;
  const FS_VER = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D s; uniform sampler2D f; uniform vec2 px; uniform float t; uniform vec2 res;
float caus(vec2 p, float tm){
  vec2 i = p; float c = 1.; float inten = .005;
  for (int n = 0; n < 4; n++) {
    float tt = tm * (1. - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1. / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.; c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.), 0., 1.);
}
void main(){
  float hl = texture(s, uv - vec2(px.x, 0.)).r, hr = texture(s, uv + vec2(px.x, 0.)).r;
  float hd = texture(s, uv - vec2(0., px.y)).r, hu = texture(s, uv + vec2(0., px.y)).r;
  vec3 n = normalize(vec3((hl - hr) * 26., (hd - hu) * 26., 1.));
  vec2 ruv = clamp(uv + n.xy * .05, 0., 1.);
  vec3 c = texture(f, ruv).rgb;
  vec2 cp = uv * vec2(res.x / res.y, 1.) * 4.2 + n.xy * 1.6;
  float k = caus(cp - 250., t * .42);
  c += vec3(1., .94, .72) * k * .2;
  vec3 L = normalize(vec3(-.35, .55, 1.));
  float sp = pow(max(dot(reflect(-L, n), vec3(0., 0., 1.)), 0.), 140.);
  c += sp * vec3(1., .96, .85) * 1.1;
  c += clamp((1. - n.z) * 9., 0., 1.) * vec3(.6, .74, .66) * .12;
  vec2 q = uv - .5; c *= 1. - dot(q, q) * .55;
  o = vec4(c, 1.);
}`;
  let progSim = null, progVer = null, texS = [], fbS = [], texF = null, simW = 0, simH = 0, lido = 0;
  const U = {};
  function compilar(vs, fsrc) {
    const p = gl.createProgram();
    for (const [tipo, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fsrc]]) {
      const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  function paramTex() {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function iniciarGL() {
    progSim = compilar(VS, FS_SIM); progVer = compilar(VS, FS_VER);
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    texF = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texF); paramTex();
    for (const nome of ['s', 'px', 'gotas', 'n', 'asp']) U['sim_' + nome] = gl.getUniformLocation(progSim, nome);
    for (const nome of ['s', 'f', 'px', 't', 'res']) U['ver_' + nome] = gl.getUniformLocation(progVer, nome);
  }
  function alocarSim() {
    simH = 230; simW = Math.round(clamp(230 * W / H, 120, 560));
    texS.forEach(t => gl.deleteTexture(t)); fbS.forEach(f => gl.deleteFramebuffer(f)); texS = []; fbS = [];
    for (let i = 0; i < 2; i++) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, simW, simH, 0, gl.RGBA, gl.HALF_FLOAT, null); paramTex();
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      texS.push(t); fbS.push(f);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); lido = 0;
  }
  const loteGotas = new Float32Array(32);
  function passoSim(lista) {
    gl.useProgram(progSim); gl.viewport(0, 0, simW, simH);
    loteGotas.fill(0); const n = Math.min(8, lista.length);
    for (let i = 0; i < n; i++) loteGotas.set(lista[i], i * 4);
    gl.uniform4fv(U.sim_gotas, loteGotas); gl.uniform1i(U.sim_n, n);
    gl.uniform2f(U.sim_px, 1 / simW, 1 / simH); gl.uniform1f(U.sim_asp, simW / simH);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texS[lido]); gl.uniform1i(U.sim_s, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbS[1 - lido]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    lido = 1 - lido;
  }
  function renderGL(t) {
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texF);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fundo);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cvA.width, cvA.height);
    gl.useProgram(progVer);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texS[lido]); gl.uniform1i(U.ver_s, 0);
    gl.uniform1i(U.ver_f, 1);
    gl.uniform2f(U.ver_px, 1 / simW, 1 / simH); gl.uniform1f(U.ver_t, t); gl.uniform2f(U.ver_res, W, H);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // ---- O fundo do viveiro (pintado uma vez por tamanho) ----
  function semente(n) { return () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; }; }
  function desenharChao() {
    const w = chao.width, h = chao.height, s = FS, r = semente(42);
    const g = cg.createRadialGradient(w * .58, h * .42, 0, w * .58, h * .42, Math.max(w, h) * .8);
    g.addColorStop(0, '#3A7A5F'); g.addColorStop(.55, '#25563F'); g.addColorStop(1, '#143A2B');
    cg.fillStyle = g; cg.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      cg.fillStyle = r() < .5 ? `rgba(150,160,100,${.03 + r() * .05})` : `rgba(8,30,20,${.04 + r() * .07})`;
      cg.beginPath(); cg.ellipse(r() * w, r() * h, (20 + r() * 130) * s, (14 + r() * 80) * s, r() * Math.PI, 0, Math.PI * 2); cg.fill();
    }
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h, rr = (5 + r() * 18) * s;
      cg.fillStyle = `rgba(70,96,78,${.35 + r() * .3})`;
      cg.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, q = rr * (.75 + r() * .4); k ? cg.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * .8) : cg.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q * .8); } cg.closePath(); cg.fill();
      cg.fillStyle = 'rgba(190,210,170,.12)'; cg.beginPath(); cg.ellipse(x - rr * .25, y - rr * .25, rr * .4, rr * .25, -.5, 0, Math.PI * 2); cg.fill();
    }
    cg.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      cg.strokeStyle = `rgba(48,40,26,${.3 + r() * .2})`; cg.lineWidth = (2 + r() * 3) * s;
      const x = r() * w, y = r() * h, a = r() * Math.PI, l = (80 + r() * 160) * s;
      cg.beginPath(); cg.moveTo(x, y); cg.quadraticCurveTo(x + Math.cos(a + .4) * l * .5, y + Math.sin(a + .4) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); cg.stroke();
    }
    for (let i = 0; i < 14; i++) {
      cg.save(); cg.translate(r() * w, r() * h); cg.rotate(r() * Math.PI * 2);
      cg.fillStyle = `rgba(120,108,52,${.22 + r() * .2})`; const l = (16 + r() * 20) * s;
      cg.beginPath(); cg.ellipse(0, 0, l, l * .32, 0, 0, Math.PI * 2); cg.fill(); cg.restore();
    }
  }

  // ---- Peixes vistos de cima: tambaqui (escuro, largo) e matrinxã (prateado) ----
  const PERFIL = [.52, .84, .98, 1, .96, .86, .72, .56, .4, .27, .17];
  const COR = {
    tambaqui: { lado: '#56645B', costas: '#26332E', nad: '#2E2722' },
    matrinxa: { lado: '#B3BDB7', costas: '#6F7D77', nad: '#28322E' }
  };
  function novoPeixe(i) {
    const esp = i % 3 === 2 ? 'matrinxa' : 'tambaqui';
    const len = esp === 'tambaqui' ? lerp(115, 160, Math.random()) : lerp(90, 125, Math.random());
    const N = PERFIL.length, seg = len / (N - 1);
    const x = 80 + Math.random() * (W - 160), y = 80 + Math.random() * (H - 160), ang = Math.random() * Math.PI * 2;
    const pts = Array.from({ length: N }, (_, k) => ({ x: x - Math.cos(ang) * seg * k, y: y - Math.sin(ang) * seg * k }));
    return { esp, len, seg, larg: len * (esp === 'tambaqui' ? .2 : .15), pts, ang, vel: 36, fase: Math.random() * 9, vag: ang, prof: Math.random() * .65, amp: len * .065 };
  }
  function moverPeixes(dt) {
    const m = 100, agora = performance.now();
    const rapido = Math.hypot(mouse.vx, mouse.vy) > 260 && agora - mouse.t < 120;
    for (const f of peixes) {
      const h = f.pts[0];
      f.vag += (Math.random() - .5) * dt * 3.2;
      let ax = Math.cos(f.vag), ay = Math.sin(f.vag);
      let alvo = null, dmin = 460;
      for (const r of racao) { if (r.comida) continue; const d = Math.hypot(r.x - h.x, r.y - h.y); if (d < dmin) { dmin = d; alvo = r; } }
      let velAlvo = f.esp === 'tambaqui' ? 30 : 42, giro = 1.7;
      if (alvo) {
        ax += (alvo.x - h.x) / dmin * 3.2; ay += (alvo.y - h.y) / dmin * 3.2; velAlvo *= 2.1; giro = 3.8;
        if (dmin < f.larg * .9 + 6) comer(alvo, f);
      }
      const dm = Math.hypot(mouse.x - h.x, mouse.y - h.y);
      if (rapido && dm < 160) { ax += (h.x - mouse.x) / dm * 4.5; ay += (h.y - mouse.y) / dm * 4.5; velAlvo *= 2.8; giro = 5; }
      if (h.x < m) ax += (m - h.x) / m * 3; if (h.x > W - m) ax -= (h.x - (W - m)) / m * 3;
      if (h.y < m) ay += (m - h.y) / m * 3; if (h.y > H - m) ay -= (h.y - (H - m)) / m * 3;
      for (const o of peixes) {
        if (o === f) continue;
        const dx = h.x - o.pts[0].x, dy = h.y - o.pts[0].y, d = Math.hypot(dx, dy);
        if (d < 70 && d > 0) { ax += dx / d * (70 - d) / 70 * 1.6; ay += dy / d * (70 - d) / 70 * 1.6; }
      }
      let dif = Math.atan2(ay, ax) - f.ang; dif = Math.atan2(Math.sin(dif), Math.cos(dif));
      f.ang += clamp(dif, -giro * dt, giro * dt);
      f.vel += (velAlvo - f.vel) * Math.min(1, dt * 2);
      h.x += Math.cos(f.ang) * f.vel * dt; h.y += Math.sin(f.ang) * f.vel * dt;
      f.fase += dt * (5 + f.vel * .09);
      for (let k = 1; k < f.pts.length; k++) {
        const a = f.pts[k - 1], b = f.pts[k], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        b.x = a.x + dx / d * f.seg; b.y = a.y + dy / d * f.seg;
      }
    }
  }
  function corpo(P, ox, oy) {
    const s = FS, N = P.length, h = P[0];
    fg.beginPath();
    fg.moveTo((h.x + h.dx * h.w * .95 + ox) * s, (h.y + h.dy * h.w * .95 + oy) * s);
    for (let k = 0; k < N; k++) fg.lineTo((P[k].x + P[k].nx * P[k].w + ox) * s, (P[k].y + P[k].ny * P[k].w + oy) * s);
    for (let k = N - 1; k >= 0; k--) fg.lineTo((P[k].x - P[k].nx * P[k].w + ox) * s, (P[k].y - P[k].ny * P[k].w + oy) * s);
    fg.closePath();
  }
  function desenharPeixe(f) {
    const N = f.pts.length, P = [], s = FS, c = COR[f.esp];
    for (let k = 0; k < N; k++) {
      const a = f.pts[Math.max(0, k - 1)], b = f.pts[Math.min(N - 1, k + 1)];
      let dx = a.x - b.x, dy = a.y - b.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const nx = -dy, ny = dx, und = Math.sin(f.fase - k * .6) * f.amp * (k / N);
      P.push({ x: f.pts[k].x + nx * und, y: f.pts[k].y + ny * und, dx, dy, nx, ny, w: f.larg * PERFIL[k] });
    }
    const sombra = 5 + (1 - f.prof) * 9;
    fg.fillStyle = 'rgba(4,18,12,.3)'; corpo(P, sombra, sombra * 1.25); fg.fill();
    // nadadeiras: cauda e peitorais
    const tl = P[N - 1], flap = Math.sin(f.fase - N * .6) * f.larg * .55;
    fg.fillStyle = c.nad; fg.globalAlpha = .92;
    fg.beginPath();
    fg.moveTo(tl.x * s, tl.y * s);
    fg.lineTo((tl.x - tl.dx * f.larg * 1.35 + tl.nx * (f.larg * .95 + flap)) * s, (tl.y - tl.dy * f.larg * 1.35 + tl.ny * (f.larg * .95 + flap)) * s);
    fg.lineTo((tl.x - tl.dx * f.larg * .75 + tl.nx * flap * .5) * s, (tl.y - tl.dy * f.larg * .75 + tl.ny * flap * .5) * s);
    fg.lineTo((tl.x - tl.dx * f.larg * 1.35 - tl.nx * (f.larg * .95 - flap)) * s, (tl.y - tl.dy * f.larg * 1.35 - tl.ny * (f.larg * .95 - flap)) * s);
    fg.closePath(); fg.fill();
    const pf = P[3], ab = Math.sin(f.fase * 1.3) * .35;
    for (const lado of [1, -1]) {
      fg.save(); fg.translate((pf.x + pf.nx * pf.w * .85 * lado) * s, (pf.y + pf.ny * pf.w * .85 * lado) * s);
      fg.rotate(Math.atan2(pf.dy, pf.dx) + lado * (2.25 + ab));
      fg.beginPath(); fg.ellipse(f.larg * .36 * s, 0, f.larg * .42 * s, f.larg * .15 * s, 0, 0, Math.PI * 2); fg.fill(); fg.restore();
    }
    fg.globalAlpha = 1;
    // corpo, com o dorso mais escuro no meio
    fg.fillStyle = c.lado; corpo(P, 0, 0); fg.fill();
    fg.save(); corpo(P, 0, 0); fg.clip();
    fg.strokeStyle = c.costas; fg.lineCap = 'round'; fg.lineJoin = 'round'; fg.lineWidth = f.larg * .95 * s;
    fg.beginPath(); fg.moveTo(P[0].x * s, P[0].y * s); for (let k = 1; k < N; k++) fg.lineTo(P[k].x * s, P[k].y * s); fg.stroke();
    fg.strokeStyle = 'rgba(255,255,255,.08)'; fg.lineWidth = f.larg * .25 * s;
    fg.beginPath(); fg.moveTo((P[1].x + P[1].nx * P[1].w * .55) * s, (P[1].y + P[1].ny * P[1].w * .55) * s); for (let k = 2; k < N - 3; k++) fg.lineTo((P[k].x + P[k].nx * P[k].w * .55) * s, (P[k].y + P[k].ny * P[k].w * .55) * s); fg.stroke();
    fg.restore();
    fg.fillStyle = '#0B1511';
    for (const lado of [1, -1]) { fg.beginPath(); fg.arc((P[1].x + P[1].nx * P[1].w * .78 * lado) * s, (P[1].y + P[1].ny * P[1].w * .78 * lado) * s, Math.max(1.2, f.larg * .09) * s, 0, Math.PI * 2); fg.fill(); }
    if (f.prof > .05) { fg.globalAlpha = f.prof * .6; fg.fillStyle = '#224F3C'; corpo(P, 0, 0); fg.fill(); fg.globalAlpha = 1; }
  }

  // ---- Ração e folhas boiando ----
  function formatar(g) { return g < 1000 ? `${g} g` : `${(g / 1000).toFixed(2).replace('.', ',')} kg`; }
  function comer(r, f) {
    r.comida = true; r.fim = performance.now();
    f.prof = Math.max(0, f.prof - .2);
    gotas.push([r.x / W, 1 - r.y / H, .022, .016]);
    gramas += 25; tratoG.textContent = formatar(gramas) + ' lançados';
    if (gramas === 25) dicaTxt.textContent = 'Trato lançado no Viveiro 03, como faz o agente do WhatsApp';
  }
  function jogarRacao(x, y) {
    gotas.push([x / W, 1 - y / H, .05, .045]);
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2, d = 6 + Math.random() * 32, v = 14 + Math.random() * 22;
      racao.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v, nasc: performance.now(), comida: false, fim: 0, f: Math.random() * 6 });
    }
  }
  function criarFolhas() {
    const n = W < 700 ? 3 : 5;
    for (let i = 0; i < n; i++) folhas.push({ x: Math.random() * W, y: Math.random() * H, a: Math.random() * Math.PI * 2, l: 26 + Math.random() * 22, vx: (Math.random() - .5) * 6, vy: (Math.random() - .5) * 4, va: (Math.random() - .5) * .08 });
  }
  function moverSuperficie(dt, t) {
    const agora = performance.now();
    for (let i = racao.length - 1; i >= 0; i--) {
      const r = racao[i];
      r.x += r.vx * dt; r.y += r.vy * dt; r.vx *= .96; r.vy *= .96;
      if (r.comida && agora - r.fim > 250) racao.splice(i, 1);
      else if (!r.comida && agora - r.nasc > 16000) racao.splice(i, 1);
    }
    for (const fo of folhas) {
      const dm = Math.hypot(fo.x - mouse.x, fo.y - mouse.y);
      if (dm < 90 && agora - mouse.t < 150) { fo.vx += (fo.x - mouse.x) / dm * 30 * dt; fo.vy += (fo.y - mouse.y) / dm * 30 * dt; }
      fo.x += fo.vx * dt; fo.y += fo.vy * dt; fo.a += fo.va * dt; fo.vx *= .995; fo.vy *= .995;
      if (fo.x < -60) fo.x = W + 50; if (fo.x > W + 60) fo.x = -50; if (fo.y < -60) fo.y = H + 50; if (fo.y > H + 60) fo.y = -50;
    }
    if (t > proxSuperficie && peixes.length) {
      const f = peixes[Math.floor(Math.random() * peixes.length)];
      gotas.push([f.pts[0].x / W, 1 - f.pts[0].y / H, .018, .01]);
      proxSuperficie = t + 1.2 + Math.random() * 1.6;
    }
  }
  function desenharSuperficie(t) {
    const agora = performance.now();
    for (const fo of folhas) {
      fx.save(); fx.translate(fo.x, fo.y); fx.rotate(fo.a);
      fx.fillStyle = 'rgba(0,0,0,.22)'; fx.beginPath(); fx.ellipse(5, 7, fo.l, fo.l * .3, 0, 0, Math.PI * 2); fx.fill();
      fx.fillStyle = '#7C8A3E'; fx.beginPath(); fx.ellipse(0, 0, fo.l, fo.l * .3, 0, 0, Math.PI * 2); fx.fill();
      fx.strokeStyle = 'rgba(40,50,20,.5)'; fx.lineWidth = 1; fx.beginPath(); fx.moveTo(-fo.l * .9, 0); fx.lineTo(fo.l * .9, 0); fx.stroke();
      fx.restore();
    }
    for (const r of racao) {
      const idade = (agora - r.nasc) / 1000;
      const alfa = r.comida ? 1 - clamp((agora - r.fim) / 250) : clamp(idade * 6) * (1 - clamp((idade - 14) / 2));
      if (alfa <= 0) continue;
      const bob = Math.sin(t * 3 + r.f) * .6;
      fx.globalAlpha = alfa;
      fx.fillStyle = 'rgba(0,0,0,.3)'; fx.beginPath(); fx.arc(r.x + 2.5, r.y + 3.5 + bob, 3.4, 0, Math.PI * 2); fx.fill();
      fx.fillStyle = '#8A5A2B'; fx.beginPath(); fx.arc(r.x, r.y + bob, 3.4, 0, Math.PI * 2); fx.fill();
      fx.fillStyle = '#C79157'; fx.beginPath(); fx.arc(r.x - 1, r.y - 1 + bob, 1.3, 0, Math.PI * 2); fx.fill();
    }
    fx.globalAlpha = 1;
  }

  // ---- Medidas e quadro ----
  function medir() {
    heroi.style.top = Math.min(0, innerHeight - heroi.offsetHeight) + 'px';
    const r = heroi.getBoundingClientRect();
    const mudou = Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1;
    W = r.width; H = r.height;
    if (!mudou && chao.width) return;
    const dprA = Math.min(devicePixelRatio || 1, 1.25), dprF = Math.min(devicePixelRatio || 1, 2);
    cvA.width = Math.round(W * dprA); cvA.height = Math.round(H * dprA);
    cvF.width = Math.round(W * dprF); cvF.height = Math.round(H * dprF); fx.setTransform(dprF, 0, 0, dprF, 0, 0);
    FS = Math.min(1, 1100 / W);
    fundo.width = chao.width = Math.round(W * FS); fundo.height = chao.height = Math.round(H * FS);
    desenharChao();
    if (glOk) {
      try { if (!progSim) iniciarGL(); alocarSim(); }
      catch (e) { console.warn('Água em WebGL indisponível:', e); glOk = false; cvA.hidden = true; }
    }
    if (!peixes.length) { const n = W < 700 ? 5 : 8; for (let i = 0; i < n; i++) peixes.push(novoPeixe(i)); }
    if (!folhas.length) criarFolhas();
    peixes.forEach(f => f.pts.forEach(p => { p.x = clamp(p.x, 0, W); p.y = clamp(p.y, 0, H); }));
    folhas.forEach(fo => { fo.x = clamp(fo.x, 0, W); fo.y = clamp(fo.y, 0, H); });
    racao.length = 0;
  }
  function quadro(agora) {
    const t = (agora - t0) / 1000, dt = Math.min(.05, (agora - (ultimo || agora)) / 1000); ultimo = agora;
    if (!reduz()) { moverPeixes(dt); moverSuperficie(dt, t); }
    fg.drawImage(chao, 0, 0);
    peixes.slice().sort((a, b) => b.prof - a.prof).forEach(desenharPeixe);
    fx.clearRect(0, 0, W, H);
    if (glOk) {
      // passo fixo: 120 passos por segundo em qualquer tela (60, 90, 120 ou 144 Hz)
      simAcc = Math.min(simAcc + dt, 1 / 15);
      let passos = 0;
      while (simAcc >= PASSO_SIM && passos < 6) {
        passoSim(passos === 0 ? gotas.splice(0, 8) : passos === 1 ? gotas.splice(0, 8) : []);
        simAcc -= PASSO_SIM; passos++;
      }
      if (gotas.length > 24) gotas.splice(0, gotas.length - 24);
      renderGL(t);
    } else {
      gotas.length = 0;
      fx.drawImage(fundo, 0, 0, W, H);
    }
    desenharSuperficie(t);
  }
  function laco(agora) { if (!rodando) return; quadro(agora); requestAnimationFrame(laco); }
  function ligar() { if (rodando || reduz()) return; rodando = true; ultimo = 0; simAcc = 0; requestAnimationFrame(laco); }
  function desligar() { rodando = false; }

  heroi.addEventListener('pointermove', e => {
    const r = heroi.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, agora = performance.now();
    const dtm = agora - mouse.t;
    if (mouse.t && dtm < 200 && dtm > 0) { mouse.vx = (x - mouse.x) / dtm * 1000; mouse.vy = (y - mouse.y) / dtm * 1000; } else { mouse.vx = mouse.vy = 0; }
    mouse.x = x; mouse.y = y; mouse.t = agora;
    if (e.pointerType === 'mouse' && !reduz()) {
      // uma gota a cada 12 px percorridos, com força pelo trecho andado: igual em qualquer taxa de eventos
      const d = Math.hypot(x - ultimaGota.x, y - ultimaGota.y);
      if (d > 60) { ultimaGota.x = x; ultimaGota.y = y; }
      else if (d >= 12) { gotas.push([x / W, 1 - y / H, .028, -Math.min(.04, .006 + d / 800)]); ultimaGota.x = x; ultimaGota.y = y; }
    }
  });
  heroi.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
  heroi.addEventListener('click', e => {
    if (e.target.closest('a,button,.ciclo') || reduz()) return;
    const r = heroi.getBoundingClientRect();
    jogarRacao(e.clientX - r.left, e.clientY - r.top);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) desligar(); else if (scrollY < heroi.offsetHeight + 40) ligar(); });

  textoDica();
  medir();
  if (reduz()) { for (let i = 0; i < 2; i++) quadro(t0 + 3000 + i * 16); } else ligar();
  // sempre que a janela ou o herói mudarem de tamanho, refaz a água, o fundo e a área do mouse
  let tmoHeroi;
  const remedir = () => { clearTimeout(tmoHeroi); tmoHeroi = setTimeout(() => { medir(); if (!rodando) quadro(performance.now()); }, 120); };
  addEventListener('resize', remedir);
  addEventListener('orientationchange', remedir);
  if (window.ResizeObserver) new ResizeObserver(remedir).observe(heroi);


export { heroi, ligar, desligar, medir, quadro };
export const estaRodando = () => rodando;
