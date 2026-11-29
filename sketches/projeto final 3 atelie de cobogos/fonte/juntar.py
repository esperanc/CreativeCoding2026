"""Junta os módulos de fonte/ num sketch.js único, que roda sozinho (editor do p5.js, p5front...).
Uso: python fonte/juntar.py   (gera ../sketch.js)"""
from pathlib import Path
AQUI = Path(__file__).parent
ORDEM = ["desenhos", "acervo", "peca", "malha", "link", "sala", "editor", "painel", "sketch"]
partes = ["// Ateliê de Cobogós — arquivo gerado por fonte/juntar.py a partir dos módulos de fonte/.\n"
          "// Não edite aqui: edite os módulos e rode o juntar.py de novo.\n"]
for nome in ORDEM:
    partes.append(f"\n// {'=' * 70}\n// {nome}.js\n// {'=' * 70}\n\n" + (AQUI / f"{nome}.js").read_text(encoding="utf-8"))
(AQUI.parent / "sketch.js").write_text("".join(partes), encoding="utf-8")
print("sketch.js gerado")
