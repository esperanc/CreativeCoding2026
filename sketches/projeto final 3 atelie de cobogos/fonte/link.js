// link.js — o desenho inteiro no endereço da página (JavaScript puro, sem p5)
//
// O estado (opções da peça e até quatro módulos desenhados, com curvas e simetria) vira um
// JSON compacto, com números arredondados, codificado em base64url no "#d=" do endereço.
// Quem abre o link vê a mesma luminária. Na volta, nada é aceito sem validação: chaves
// desconhecidas são ignoradas, números ficam entre limites, e as listas têm tamanho máximo.

const Link = (() => {
  const P = typeof Peca !== "undefined" ? Peca : require("./peca.js");
  const D = typeof Desenhos !== "undefined" ? Desenhos : require("./desenhos.js");
  const LIMITES = { modulos: 4, vazados: 24, cantos: 40 };
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const numero = (v, a, b) => (typeof v === "number" && isFinite(v) ? Math.min(b, Math.max(a, v)) : null);

  // ------------------------------------------------------------ texto ↔ base64url (UTF-8)

  function paraBase64url(texto) {
    const bytes = new TextEncoder().encode(texto);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function deBase64url(s) {
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }

  // ------------------------------------------------------------ estado ↔ JSON compacto

  // Vazado: [[u, v, a, b], ...]: canto (u, v) e a curva do lado que sai dele (a, b; 0, 0 = reto)
  function compactar(estado) {
    return {
      v: 1,
      c: Object.fromEntries(Object.keys(P.OPCOES).map((k) => [k, estado.cfg[k]])),
      m: estado.modulos.slice(0, LIMITES.modulos).map((mod) => ({
        s: mod.sim,
        p: mod.polys.map((v) => v.p.map((q, i) => { const cv = v.c[i] || [0, 0]; return [r3(q[0]), r3(q[1]), r3(cv[0]), r3(cv[1])]; })),
      })),
      o: estado.origem || undefined,
    };
  }
  function expandir(obj) {
    if (!obj || typeof obj !== "object" || obj.v !== 1) return null;
    const cfg = P.normalizar(obj.c || {});
    const modulos = (Array.isArray(obj.m) ? obj.m : []).slice(0, LIMITES.modulos).map((mod) => {
      const sim = mod && Object.prototype.hasOwnProperty.call(D.SIMETRIAS, mod.s) ? mod.s : "nenhuma";
      const polys = (Array.isArray(mod && mod.p) ? mod.p : []).slice(0, LIMITES.vazados).map((lista) => {
        const pts = (Array.isArray(lista) ? lista : []).slice(0, LIMITES.cantos)
          .map((q) => (Array.isArray(q) ? [numero(q[0], 0, 1), numero(q[1], 0, 1), numero(q[2], -2, 2) || 0, numero(q[3], -2, 2) || 0] : null))
          .filter((q) => q && q[0] !== null && q[1] !== null);
        return { p: pts.map((q) => [q[0], q[1]]), c: pts.map((q) => (q[2] || q[3] ? [q[2], q[3]] : null)) };
      }).filter((v) => v.p.length >= 3);
      return { polys, sim };
    });
    const origem = typeof obj.o === "string" && obj.o.length < 20 ? obj.o : null;
    return { cfg, modulos, origem };
  }

  function codificar(estado) { return paraBase64url(JSON.stringify(compactar(estado))); }
  function decodificar(texto) {
    try { return expandir(JSON.parse(deBase64url(texto))); } catch (_) { return null; }
  }
  // Lê o "#d=..." de um endereço (ou do endereço atual)
  function lerDoEndereco(hash) {
    const m = /(?:^#|&)d=([A-Za-z0-9_-]+)/.exec(hash || "");
    return m ? decodificar(m[1]) : null;
  }

  return { LIMITES, codificar, decodificar, lerDoEndereco, compactar, expandir };
})();

if (typeof module === "object" && module.exports) module.exports = Link;
