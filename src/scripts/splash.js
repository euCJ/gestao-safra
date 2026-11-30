import { clamp, lerp } from './util.js';

  /* =================== Splash 3D (uma vez por visita) =================== */
  (function splash() {
    const raiz = document.documentElement, sp = document.getElementById('splash');
    if (!raiz.classList.contains('com-splash')) { sp.remove(); return; }
    let fechado = false, comecou = false, parar = () => {};
    function fechar() {
      if (fechado) return; fechado = true;
      sp.classList.add('sai'); raiz.classList.remove('segura');
      setTimeout(() => { try { parar(); } catch (e) {} raiz.classList.remove('com-splash'); sp.remove(); }, 820);
    }
    sp.addEventListener('click', fechar);
    addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') fechar(); });
    setTimeout(() => { if (!comecou) fechar(); }, 2800);
    // three.js vem do próprio site, num arquivo separado que só baixa quando o splash vai aparecer
    import('three').then((T) => {
      if (fechado) return;
      try { parar = cena3d(T, sp.querySelector('canvas'), fechar, () => sp.classList.add('marca-on')); comecou = true; sp.classList.add('pronto'); }
      catch (e) { console.warn('Splash 3D indisponível:', e); fechar(); }
    }).catch(fechar);
  })();

  function cena3d(T, cv, fim, marca) {
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(innerWidth, innerHeight, false);
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .95;
    const lin = h => new T.Color(h).convertSRGBToLinear();
    const cena = new T.Scene(), cor = new T.Color('#0A2119');
    cena.background = cor; cena.fog = new T.Fog(cor, 9, 21);

    // estúdio para os reflexos: caixa escura com três luzes de recorte
    const pm = new T.PMREMGenerator(R), estudio = new T.Scene();
    estudio.add(new T.Mesh(new T.BoxGeometry(30, 30, 30), new T.MeshBasicMaterial({ color: lin('#10271E'), side: T.BackSide })));
    const caixaLuz = (c, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); estudio.add(m); };
    caixaLuz(new T.Color(3.2, 2.9, 2.3), 0, 12, 5, 12, 6);
    caixaLuz(new T.Color(.9, 1.1, 1), -12, 4, 6, 6, 9);
    caixaLuz(new T.Color(1.6, 1.1, .45), 11, 3, -7, 6, 6);
    const ambiente = pm.fromScene(estudio, .04).texture;
    cena.environment = ambiente;
    const sol = new T.DirectionalLight(lin('#FFE6B0'), 1.1); sol.position.set(3, 7, 5); cena.add(sol);
    const contra = new T.PointLight(lin('#F7D27A'), 1.6, 12); contra.position.set(-2.5, 2.4, -2.5); cena.add(contra);

    // a marca do Gestão Safra: losango em relevo com a arte vetorizada na frente
    const marcaG = new T.Group();
    const losango = new T.Shape(), R0 = 1.12, rc = .14;
    const cant = [[0, R0], [R0, 0], [0, -R0], [-R0, 0]];
    for (let i = 0; i < 4; i++) {
      const [x, y] = cant[i], [px, py] = cant[(i + 3) % 4], [nx, ny] = cant[(i + 1) % 4];
      const ax = x + (px - x) * rc / R0 * .7, ay = y + (py - y) * rc / R0 * .7, bx = x + (nx - x) * rc / R0 * .7, by = y + (ny - y) * rc / R0 * .7;
      i ? losango.lineTo(ax, ay) : losango.moveTo(ax, ay);
      losango.quadraticCurveTo(x, y, bx, by);
    }
    losango.closePath();
    const geoL = new T.ExtrudeGeometry(losango, { depth: .28, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 6, curveSegments: 24 });
    geoL.translate(0, 0, -.2);
    const tela = document.createElement('canvas'); tela.width = tela.height = 1024;
    const tc = tela.getContext('2d'); tc.fillStyle = '#151A12'; tc.fillRect(0, 0, 1024, 1024);
    const tex = new T.CanvasTexture(tela); tex.encoding = T.sRGBEncoding; tex.anisotropy = R.capabilities.getMaxAnisotropy();
    const escala = 1 / (2 * R0 * 1.02); tex.repeat.set(escala, escala); tex.offset.set(.5, .5);
    const simb = document.getElementById('logoSafra');
    if (simb) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1152 1152" width="1024" height="1024">${simb.innerHTML}</svg>`;
      const img = new Image();
      img.onload = () => { tc.drawImage(img, 0, 0, 1024, 1024); tex.needsUpdate = true; };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    const frenteM = new T.MeshPhysicalMaterial({ map: tex, emissive: new T.Color(1, 1, 1), emissiveMap: tex, emissiveIntensity: .32, roughness: .36, metalness: 0, clearcoat: 1, clearcoatRoughness: .16 });
    const ladoM = new T.MeshPhysicalMaterial({ color: lin('#151A12'), roughness: .45, clearcoat: .6, clearcoatRoughness: .25 });
    marcaG.add(new T.Mesh(geoL, [frenteM, ladoM]));
    marcaG.scale.setScalar(.9); cena.add(marcaG);

    // a água do viveiro, com anéis quando a marca rompe a superfície
    const SEG = 150, TAM = 28;
    const aguaGeo = new T.PlaneGeometry(TAM, TAM, SEG, SEG); aguaGeo.rotateX(-Math.PI / 2);
    const pos = aguaGeo.attributes.position, base = Float32Array.from(pos.array);
    cena.add(new T.Mesh(aguaGeo, new T.MeshPhysicalMaterial({ color: lin('#0B2C21'), roughness: .1, metalness: .05, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .9 })));
    const aneis = [];
    const altura = (x, z, t) => {
      let y = Math.sin(x * .55 + t * .9) * .03 + Math.sin(z * .75 - t * .7) * .025 + Math.sin((x + z) * 1.3 + t * 1.6) * .008;
      for (const a of aneis) {
        const idade = t - a; if (idade < 0) continue;
        const d = Math.hypot(x, z) - idade * 2.3;
        y += .17 * Math.exp(-idade * .75) * Math.exp(-d * d * .8) * Math.cos(d * 4.4);
      }
      return y;
    };

    // gotas que escorrem da placa
    const NG = 40, gotasM = new T.InstancedMesh(new T.SphereGeometry(.034, 10, 8), new T.MeshPhysicalMaterial({ color: lin('#CFE7DC'), roughness: .04, clearcoat: 1, transparent: true, opacity: .85 }), NG);
    gotasM.instanceMatrix.setUsage(T.DynamicDrawUsage); cena.add(gotasM);
    const gd = [], tmp = new T.Object3D();
    for (let i = 0; i < NG; i++) { gd.push({ vivo: false }); tmp.scale.setScalar(0); tmp.updateMatrix(); gotasM.setMatrixAt(i, tmp.matrix); }
    const soltar = () => gd.forEach(g => { const a = Math.random() * Math.PI * 2, r = .5 + Math.random() * .6; Object.assign(g, { vivo: true, x: Math.cos(a) * r, y: .1 + Math.random() * .4, z: Math.sin(a) * r * .5, vx: Math.cos(a) * (.6 + Math.random()), vy: 1.6 + Math.random() * 1.8, vz: Math.sin(a) * (.4 + Math.random() * .8) }); });

    const cam = new T.PerspectiveCamera(34, innerWidth / innerHeight, .1, 60);
    const ajuste = () => { const a = innerWidth / innerHeight; return a < 1 ? 1 / (a * 1.35) : 1; };
    let k = ajuste();
    const camIni = new T.Vector3(0, 7.8, 5.2), olharIni = new T.Vector3(0, 0, 0), olharFim = new T.Vector3(0, .62, 0), alvo = new T.Vector3();
    const camFim = () => new T.Vector3(0, 1.6 * k, 9.4 * k);
    const e3 = x => 1 - Math.pow(1 - x, 3), eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    let rompeu = false, marcou = false, rodando = true, ult = 0;
    const tIni = performance.now();
    function quadro(agora) {
      if (!rodando) return;
      const t = (agora - tIni) / 1000, dt = Math.min(.05, (agora - (ult || agora)) / 1000); ult = agora;
      const sobe = e3(clamp((t - .2) / 1.3));
      const y = lerp(-1.9, 1.15, sobe) + (t > 1.5 ? Math.sin((t - 1.5) * 2) * .04 : 0);
      marcaG.position.y = y;
      marcaG.rotation.x = lerp(-Math.PI / 2, 0, eio(clamp((t - .25) / 1.35)));
      marcaG.rotation.y = lerp(-.55, 0, eio(clamp((t - .25) / 1.6))) + (t > 1.6 ? Math.sin((t - 1.6) * 1.3) * .06 : 0);
      if (!rompeu && y > -.15) { rompeu = true; aneis.push(t, t + .22, t + .46); soltar(); }
      const kk = eio(clamp(t / 1.9));
      cam.position.lerpVectors(camIni, camFim(), kk); alvo.lerpVectors(olharIni, olharFim, kk); cam.lookAt(alvo);
      for (let i = 0; i < pos.count; i++) pos.array[i * 3 + 1] = altura(base[i * 3], base[i * 3 + 2], t);
      pos.needsUpdate = true; aguaGeo.computeVertexNormals();
      gd.forEach((g, i) => {
        if (g.vivo) { g.vy -= 7.5 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; if (g.y < altura(g.x, g.z, t) - .05) g.vivo = false; }
        tmp.position.set(g.x || 0, g.y || 0, g.z || 0); tmp.scale.setScalar(g.vivo ? 1 : 0); tmp.updateMatrix(); gotasM.setMatrixAt(i, tmp.matrix);
      });
      gotasM.instanceMatrix.needsUpdate = true;
      if (!marcou && t > 1.35) { marcou = true; marca(); }
      if (t > 3) fim();
      R.render(cena, cam);
      requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
    const aoRedimensionar = () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); k = ajuste(); };
    addEventListener('resize', aoRedimensionar);
    return () => { rodando = false; removeEventListener('resize', aoRedimensionar); ambiente.dispose(); pm.dispose(); R.dispose(); };
  }



