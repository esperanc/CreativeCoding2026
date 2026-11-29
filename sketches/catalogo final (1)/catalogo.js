// ─────────────────────────────────────────────────────────────
//  catalogo.js — o sistema de informação do museu (parte 3)
//
//  · busca no acervo (texto livre + filtros por verbo, material, época)
//  · índice de assuntos (cabeçalhos com remissivas para os objetos)
//  · "ver também" (relações entre objetos por vocabulário em comum)
//  · arranjos da sala (ordem de entrada, CDI, material, época)
//  · exportação da ficha (PNG) e do objeto (STL)
// ─────────────────────────────────────────────────────────────

const PALAVRAS_VAZIAS = new Set(['para', 'entre', 'quem', 'como', 'mais', 'muito', 'sobre', 'depois', 'antes',
  'nunca', 'ainda', 'pela', 'pelo', 'pelas', 'pelos', 'dele', 'dela', 'esta', 'este', 'isso', 'aquele', 'aquela',
  'embora', 'chega', 'foi']);

function normalizar(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
function termos(s) {
  return normalizar(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !PALAVRAS_VAZIAS.has(w));
}
// radical simples: corta plurais e terminações comuns para "chuva"≈"chuvas", "manhã"≈"manhãs"
function radical(w) {
  return w.replace(/(oes|aes|ais|eis|ns|s)$/, '').replace(/(ca|co)$/, 'c').slice(0, 7);
}

// texto completo de um item, já normalizado, para a busca livre
function textoDoItem(it) {
  const f = it.ficha;
  return normalizar([f.tombo, f.classe, f.denominacao, f.area, f.material, f.epoca, f.procedencia, f.estado,
    f.uso, f.notas.join(' '), f.assuntos.join(' '), f.doador, it.d.complemento, it.d.verbo].join(' '));
}

// ─────────────────────────────── busca

function buscar(q) {
  const palavras = normalizar(q.texto || '').split(/\s+/).filter(Boolean);
  const achados = [];
  itens.forEach((it, i) => {
    if (q.verbo && it.d.verbo !== q.verbo) return;
    if (q.material && it.d.material !== q.material) return;
    if (q.epoca && it.d.epoca !== q.epoca) return;
    if (q.assunto && !it.ficha.assuntos.some((a) => cabecalho(a) === q.assunto || a === q.assunto)) return;
    if (palavras.length) {
      const t = textoDoItem(it);
      if (!palavras.every((p) => t.includes(p))) return;
    }
    achados.push(i);
  });
  return achados;
}

// ─────────────────────────────── índice de assuntos
// "Saudade — Medição" gera o cabeçalho "Saudade" com a subdivisão "Medição".

function cabecalho(a) { return a.split(' — ')[0]; }

function indiceAssuntos() {
  const mapa = new Map();
  itens.forEach((it, i) => {
    for (const a of it.ficha.assuntos) {
      const h = cabecalho(a);
      if (!mapa.has(h)) mapa.set(h, new Set());
      mapa.get(h).add(i);
    }
  });
  return [...mapa.entries()]
    .map(([h, s]) => ({ cabecalho: h, itens: [...s] }))
    .sort((a, b) => normalizar(a.cabecalho).localeCompare(normalizar(b.cabecalho)));
}

// ─────────────────────────────── ver também

function verTambem(i, max = 3) {
  const a = itens[i];
  const ra = new Set(termos(a.d.complemento).map(radical));
  const ma = a.obj.motivos || {};
  const pont = [];
  itens.forEach((b, j) => {
    if (j === i) return;
    let s = 0;
    const motivo = [];
    const comum = termos(b.d.complemento).map(radical).filter((w) => ra.has(w));
    if (comum.length) { s += 3 * comum.length; motivo.push('mesmo assunto'); }
    if (b.d.verbo === a.d.verbo) { s += 2; motivo.push('mesma função'); }
    if (b.d.material === a.d.material) { s += 1; motivo.push('mesmo material'); }
    if (b.d.epoca === a.d.epoca) { s += 1; motivo.push('mesma época'); }
    const mb = b.obj.motivos || {};
    for (const k of ['agua', 'luz', 'tempo']) if (ma[k] && mb[k]) { s += 1.5; motivo.push({ agua: 'água', luz: 'luz', tempo: 'tempo' }[k]); }
    if (s >= 1) pont.push({ j, s, motivo: [...new Set(motivo)].slice(0, 2).join(', ') });
  });
  return pont.sort((x, y) => y.s - x.s).slice(0, max);
}

// ─────────────────────────────── arranjos da sala
// Devolve a ordem física dos itens nos pedestais.

const ARRANJOS = {
  entrada: { nome: 'ordem de entrada', chave: (it) => it.d.numero },
  cdi: { nome: 'classificação (CDI)', chave: (it) => it.ficha.classe.split('.').map((n) => n.padStart(4, '0')).join('.') + '|' + String(it.d.numero).padStart(5, '0') },
  material: { nome: 'material', chave: (it) => normalizar(it.d.material) + '|' + String(it.d.numero).padStart(5, '0') },
  epoca: { nome: 'época', chave: (it) => String(EPOCAS.indexOf(it.d.epoca)).padStart(2, '0') + '|' + String(it.d.numero).padStart(5, '0') },
};

function ordemDoArranjo(nome) {
  const k = ARRANJOS[nome].chave;
  return itens.map((it, i) => [i, k(it)])
    .sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0))
    .map(([i]) => i);
}

// ─────────────────────────────── medição
// As dimensões da ficha são medidas na malha real do objeto (a mesma
// que vai para o STL), e não estimadas pelas peças: o museu mede o que expõe.

function medirObjeto(obj) {
  const g = buildGeometry(() => desenharObjeto(obj, 0));
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const v of g.vertices) {
    const c = [v.x, v.y, v.z];
    for (let k = 0; k < 3; k++) { if (c[k] < mn[k]) mn[k] = c[k]; if (c[k] > mx[k]) mx[k] = c[k]; }
  }
  freeGeometry(g);
  if (mn[0] > mx[0]) return; // malha vazia: mantém a estimativa
  const cm = (k) => Math.max(1, Math.round((mx[k] - mn[k]) / 4));
  obj.dims = { a: cm(1), l: cm(0), p: cm(2) };
  obj.altura = mx[1] - mn[1];
  obj.largura = Math.max(mx[0] - mn[0], mx[2] - mn[2]);
  obj.centroY = (mn[1] + mx[1]) / 2;
}

// ─────────────────────────────── exportação

function nomeDeArquivo(it) {
  return ('CNE-' + String(it.d.numero).padStart(4, '0') + '-' + normalizar(it.ficha.denominacao))
    .replace(/[^a-z0-9-]+/gi, '-').replace(/-+/g, '-').slice(0, 70);
}

// O objeto vira uma única malha (buildGeometry) e é salvo em STL,
// em milímetros e com o eixo Z para cima, como os fatiadores esperam.
function exportarSTL(it) {
  const g = buildGeometry(() => {
    push();
    rotateX(-Math.PI / 2);   // y do p5 (para baixo) → z para cima
    scale(2.5);              // 4 unidades = 1 cm → 1 unidade = 2,5 mm
    desenharObjeto(it.obj, 0);
    pop();
  });
  baixar(new Blob([stlBinario(g, 'Catalogo do que Nao Existe')], { type: 'model/stl' }), nomeDeArquivo(it) + '.stl');
  freeGeometry(g);
}

// STL binário: cabeçalho de 80 bytes, nº de triângulos e, para cada um,
// normal + 3 vértices (float32) + 2 bytes de atributo
function stlBinario(g, titulo) {
  const tris = g.faces.length;
  const buf = new ArrayBuffer(84 + tris * 50), dv = new DataView(buf);
  for (let i = 0; i < 80; i++) dv.setUint8(i, i < titulo.length ? titulo.charCodeAt(i) & 0x7f : 32);
  dv.setUint32(80, tris, true);
  let o = 84;
  for (const [a, b, c] of g.faces) {
    const A = g.vertices[a], B = g.vertices[b], C = g.vertices[c];
    const n = p5.Vector.cross(p5.Vector.sub(B, A), p5.Vector.sub(C, A)).normalize();
    for (const v of [n, A, B, C]) { dv.setFloat32(o, v.x, true); dv.setFloat32(o + 4, v.y, true); dv.setFloat32(o + 8, v.z, true); o += 12; }
    dv.setUint16(o, 0, true); o += 2;
  }
  return buf;
}

function baixar(blob, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// A ficha é redesenhada num canvas 2D, como uma ficha de papel pautado, e baixada em PNG.
function exportarFichaPNG(it, relacionados) {
  const f = it.ficha, W = 900, M = 60, LH = 30, colLabel = 190;
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  const fonte = (size, estilo = '') => `${estilo} ${size}px "Courier New", Courier, monospace`;

  const quebrar = (txt, font, largura) => {
    ctx.font = font;
    const out = [];
    for (const par of String(txt).split('\n')) {
      let linha = '';
      for (const w of par.split(' ')) {
        const t = linha ? linha + ' ' + w : w;
        if (ctx.measureText(t).width > largura && linha) { out.push(linha); linha = w; } else linha = t;
      }
      out.push(linha);
    }
    return out;
  };
  const campos = [
    ['MATERIAL', f.material], ['DIMENSÕES', f.dimensoes], ['ÉPOCA', f.epoca], ['PROCEDÊNCIA', f.procedencia],
    ['CONSERVAÇÃO', f.estado], ['MODO DE USO', f.uso], ['NOTAS', f.notas.join('\n')],
    ['ASSUNTOS', f.assuntos.map((a, i) => `${i + 1}. ${a}`).join('\n')],
    ['VER TAMBÉM', relacionados.length ? relacionados.map((r) => `${itens[r.j].ficha.tombo} — ${itens[r.j].ficha.denominacao}`).join('\n') : '—'],
    ['DOAÇÃO', `${f.doador}, ${f.entrada}`],
  ];
  const titulo = quebrar(f.denominacao, fonte(30, 'bold'), W - 2 * M);
  const blocos = campos.map(([k, v]) => [k, quebrar(v, fonte(21), W - 2 * M - colLabel)]);
  const H = 140 + titulo.length * 38 + 50 + blocos.reduce((h, [, ls]) => h + ls.length * LH + 10, 0) + 90;

  cv.width = W; cv.height = H;
  ctx.fillStyle = '#f4ecdb'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(70,110,170,.18)'; ctx.lineWidth = 1.5;
  for (let y = 140; y < H - 40; y += LH) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(190,40,40,.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 110); ctx.lineTo(W, 110); ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.font = fonte(26, 'bold'); ctx.fillStyle = '#2b241c'; ctx.textAlign = 'left'; ctx.fillText(f.tombo, M, 70);
  ctx.fillStyle = '#8c2a22'; ctx.textAlign = 'right'; ctx.fillText('CDI ' + f.classe, W - M, 70);
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  let y = 140;
  ctx.fillStyle = '#2b241c'; ctx.font = fonte(30, 'bold');
  for (const l of titulo) { ctx.fillText(l, M, y); y += 38; }
  ctx.font = fonte(21, 'italic'); ctx.fillStyle = '#64594c'; ctx.fillText(f.area, M, y + 4); y += 50;
  for (const [k, ls] of blocos) {
    ctx.font = fonte(16, 'bold'); ctx.fillStyle = '#6e604e'; ctx.fillText(k, M, y + 4);
    ctx.font = fonte(21); ctx.fillStyle = '#2b241c';
    for (const l of ls) { ctx.fillText(l, M + colLabel, y); y += LH; }
    y += 10;
  }
  ctx.fillStyle = '#1e1b1f'; ctx.beginPath(); ctx.arc(W / 2, H - 40, 13, 0, Math.PI * 2); ctx.fill();
  ctx.font = fonte(14); ctx.fillStyle = '#8c806e'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
  ctx.fillText('Catálogo do que Não Existe', W - M, H - 20);
  cv.toBlob((blob) => baixar(blob, nomeDeArquivo(it) + '.png'), 'image/png');
}
