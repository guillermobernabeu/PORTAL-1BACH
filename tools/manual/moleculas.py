"""Dibuja en zigzag las moléculas del manual de formulación y las guarda en moleculas.json (nombre -> SVG).

Uso: pip install rdkit && python3 tools/manual/moleculas.py
Solo hace falta si se añade o se cambia una molécula. Los triples van en zigzag, como en los apuntes de clase.
Después de la SMILES se puede poner cuántos sextos de vuelta girar el dibujo y si se refleja, p. ej. ("CCO", 1, True).
"""
import json, math, os
from rdkit import Chem
from rdkit.Chem import rdDepictor
from rdkit.Geometry import Point2D

M = {
    # 13 · hidrocarburos
    "2,3-dimetilpentano": "CC(C)C(C)CC", "3-etilpentano": "CCC(CC)CC", "1-buteno": "C=CCC", "1,3-butadieno": "C=CC=C",
    "2-pentino": "CC#CCC", "1-penten-4-ino": "C=CCC#C", "3-hepten-5-ino": "CCC=CC#CC", "3-metil-1-hexeno": "C=CC(C)CCC",
    "metilciclohexano": "CC1CCCCC1", "ciclopentano": "C1CCCC1", "ciclohexeno": "C1=CCCCC1", "4-etilciclohexeno": "CCC1CCC=CC1",
    "benceno": "c1ccccc1", "tolueno": "Cc1ccccc1", "o-dimetilbenceno": "Cc1ccccc1C", "m-dimetilbenceno": "Cc1cccc(C)c1",
    "p-dimetilbenceno": "Cc1ccc(C)cc1", "nitrobenceno": "c1ccccc1[N+](=O)[O-]", "clorobenceno": "Clc1ccccc1", "fenol": "Oc1ccccc1",
    # 14 · grupos funcionales
    "2-pentanol": "CC(O)CCC", "1-propanol": "OCCC", "etilmetil éter": "CCOC", "butanal": "O=CCCC", "2-pentanona": "CC(=O)CCC",
    "ácido propanoico": "CCC(=O)O", "butanoato de etilo": "CCCC(=O)OCC", "acetato de metilo": "CC(=O)OC", "propanamida": "CCC(=O)N",
    "N-metiletanamida": "CC(=O)NC", "etilmetilamina": "CCNC", "2-butanamina": "CC(N)CC", "cianuro de etilo": "CCC#N", "2-cloropropano": "CC(Cl)C",
    # 15 · varios grupos
    "5-amino-4-etil-1-hepten-3-ol": "C=CC(O)C(CC)C(N)CC", "4-hidroxi-2-pentanona": "CC(=O)CC(O)C", "3-oxobutanal": "O=CCC(=O)C",
    "ácido 2-hidroxipropanoico": "CC(O)C(=O)O", "3-amino-2-butanol": "CC(O)C(N)C", "3-aminopentanamida": "CCC(N)CC(=O)N",
    # 16 · nombres especiales
    "etileno": "C=C", "acetileno": "C#C", "cloroformo": "ClC(Cl)Cl", "cloruro de vinilo": "C=CCl", "metanol": "CO", "etanol": "CCO",
    "2-propanol": "CC(O)C", "glicerina": "OCC(O)CO", "anilina": "Nc1ccccc1", "acetona": "CC(=O)C", "metanal": "C=O", "etanal": "CC=O",
    "benzaldehído": "O=Cc1ccccc1", "ácido fórmico": "C(=O)O", "ácido acético": "CC(=O)O", "ácido oxálico": "OC(=O)C(=O)O",
    "ácido benzoico": "OC(=O)c1ccccc1", "formiato": "C(=O)O*", "acetato": "CC(=O)O*", "benzoato": "O=C(O*)c1ccccc1",
    "formamida": "C(=O)N", "acetamida": "CC(=O)N", "benzamida": "NC(=O)c1ccccc1", "cianuro de metilo": "CC#N",
    "TNT": "Cc1c([N+](=O)[O-])cc([N+](=O)[O-])cc1[N+](=O)[O-]", "naftaleno": "c1ccc2ccccc2c1",
}
GRUPO_NO2 = Chem.MolFromSmarts("[N+](=O)[O-]")


def cadena(m):
    """La cadena más larga; si empatan, la que no acaba en un =O (así el C=O queda vertical)."""
    n = m.GetNumAtoms(); cs = [Chem.GetShortestPath(m, i, j) for i in range(n) for j in range(n) if i != j]
    doble_o = lambda c: sum(1 for a, b in ((c[0], c[1]), (c[-1], c[-2])) if m.GetAtomWithIdx(a).GetAtomicNum() == 8 and m.GetBondBetweenAtoms(a, b).GetBondTypeAsDouble() == 2)
    carb = lambda c: sum(m.GetAtomWithIdx(i).GetAtomicNum() == 6 for i in c)
    return max(cs, key=lambda c: (len(c), carb(c), -doble_o(c), -c[0], -c[-1]))


def coordenadas(m, giro, espejo):
    """Coordenadas con los triples doblados (zigzag) y el dibujo tumbado, con los grupos hacia arriba."""
    if all(a.IsInRing() for a in m.GetAtoms()) and m.GetNumAtoms() == 5:   # pentágono apoyado en un lado
        return [(math.sin(a) / 1.176, -math.cos(a) / 1.176) for a in (2 * math.pi * k / 5 for k in range(5))]
    rw = Chem.RWMol(m)
    for b in rw.GetBonds():
        if b.GetBondType() == Chem.BondType.TRIPLE:
            b.SetBondType(Chem.BondType.SINGLE)
    for a in rw.GetAtoms():
        a.SetNoImplicit(False)
    q = rw.GetMol(); q.UpdatePropertyCache(strict=False); Chem.FastFindRings(q)
    anillo = m.GetRingInfo().NumRings() > 0
    fijos = {} if anillo else {i: Point2D(n * math.cos(math.pi / 6), .5 * (n % 2)) for n, i in enumerate(cadena(m))}   # cadena principal en horizontal
    rdDepictor.Compute2DCoords(q, canonOrient=anillo, bondLength=1.0, **({"coordMap": fijos} if len(fijos) > 2 else {}))
    c = q.GetConformer(); P = [(c.GetAtomPosition(i).x, -c.GetAtomPosition(i).y) for i in range(q.GetNumAtoms())]
    bs = [(b.GetBeginAtomIdx(), b.GetEndAtomIdx()) for b in m.GetBonds()]
    # ángulo base: que los enlaces caigan en 30°, 90°, 150°
    ref = next((b for b in bs if anillo and not m.GetBondBetweenAtoms(*b).IsInRing()), bs[0])
    dx, dy = P[ref[1]][0] - P[ref[0]][0], P[ref[1]][1] - P[ref[0]][1]
    base = math.radians(30) - math.atan2(dy, dx) if anillo or len(P) < 3 else 0
    if len(P) == 2: base -= math.radians(30)
    mejor = None
    for k in range(6) if anillo or len(P) < 3 else (0, 3):
        for e in (1, -1):
            a = base + k * math.pi / 3
            R = [((x * math.cos(a) - y * math.sin(a)) * e, x * math.sin(a) + y * math.cos(a)) for x, y in P]
            w = max(p[0] for p in R) - min(p[0] for p in R); h = max(p[1] for p in R) - min(p[1] for p in R)
            het = [R[t.GetIdx()][1] for t in m.GetAtoms() if t.GetAtomicNum() != 6]; cy = sum(p[1] for p in R) / len(R)
            if anillo:  # el sustituyente del primer átomo, hacia arriba
                s = 10 * (R[ref[1]][1] - R[ref[0]][1]) * (1 if not m.GetAtomWithIdx(ref[0]).IsInRing() else -1) + (w * .01) if ref and not m.GetBondBetweenAtoms(*ref).IsInRing() else w
            else:
                s = w - h - (sum(het) / len(het) - cy) * .3 if het else w - h
            s += .01 * (R[-1][0] - R[0][0])
            if mejor is None or s > mejor[0] + 1e-6: mejor = (s, R)
    R = mejor[1]
    if giro or espejo:
        a = giro * math.pi / 3; R = [((x * math.cos(a) - y * math.sin(a)) * (-1 if espejo else 1), x * math.sin(a) + y * math.cos(a)) for x, y in R]
    return R


def etiqueta(m, a, R):
    n, h = a.GetSymbol(), a.GetTotalNumHs()
    if n == "*": return "R'", 1
    if n == "N" and h == 1 and a.GetDegree() == 2:
        arriba = sum(R[v.GetIdx()][1] for v in a.GetNeighbors()) / 2 > R[a.GetIdx()][1]
        return "N", 2 if arriba else 3
    if n == "C": return None, 0
    izq = all(R[v.GetIdx()][0] > R[a.GetIdx()][0] + .1 for v in a.GetNeighbors())   # HO–, H2N– si cuelga por la izquierda
    hh = "" if not h else "H" + ("₂" if h == 2 else "")
    return (hh + n, -1) if izq else (n + hh, 1)


def svg(smi, giro=0, espejo=False, L=26):
    m = Chem.MolFromSmiles(smi); R = coordenadas(m, giro, espejo); out = []
    nitro = {}
    for n, o1, o2 in m.GetSubstructMatches(GRUPO_NO2): nitro[n] = (o1, o2)
    quita = {o for v in nitro.values() for o in v}
    P = [(x * L, y * L) for x, y in R]; et = {}
    for a in m.GetAtoms():
        i = a.GetIdx()
        if i in quita: continue
        if i in nitro:
            v = next(x for x in a.GetNeighbors() if x.GetIdx() not in quita).GetIdx(); et[i] = ("O₂N", -1) if P[i][0] < P[v][0] - 3 else ("NO₂", 1)
        else:
            t, lado = etiqueta(m, a, R)
            if t: et[i] = (t, lado)
    xs, ys = [], []
    def linea(x1, y1, x2, y2):
        xs.extend((x1, x2)); ys.extend((y1, y2)); out.append(f"M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}")
    ri = m.GetRingInfo(); arom = [r for r in ri.AtomRings() if all(m.GetAtomWithIdx(i).GetIsAromatic() for i in r)]
    centro = lambda r: (sum(P[i][0] for i in r) / len(r), sum(P[i][1] for i in r) / len(r))
    for b in m.GetBonds():
        i, j = b.GetBeginAtomIdx(), b.GetEndAtomIdx()
        if i in quita or j in quita: continue
        (x1, y1), (x2, y2) = P[i], P[j]; d = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / d, (y2 - y1) / d
        ci, cj = (8.5 if i in et else 0), (8.5 if j in et else 0)
        x1 += ux * ci; y1 += uy * ci; x2 -= ux * cj; y2 -= uy * cj; nx, ny = -uy, ux; t = b.GetBondType()
        if t == Chem.BondType.TRIPLE:
            for o in (-3.6, 0, 3.6): linea(x1 + nx * o, y1 + ny * o, x2 + nx * o, y2 + ny * o)
        elif t == Chem.BondType.DOUBLE:
            r = next((r for r in ri.AtomRings() if i in r and j in r), None); extremo = m.GetAtomWithIdx(i).GetDegree() == 1 or m.GetAtomWithIdx(j).GetDegree() == 1
            if (i in et or j in et) and extremo or m.GetNumAtoms() == 2:
                for o in (-2, 2): linea(x1 + nx * o, y1 + ny * o, x2 + nx * o, y2 + ny * o)
            else:   # segunda raya hacia dentro del anillo o hacia el resto de la cadena
                if r: cx, cy = centro(r)
                else:
                    v = [P[k.GetIdx()] for q in (i, j) for k in m.GetAtomWithIdx(q).GetNeighbors() if k.GetIdx() not in (i, j)]; cx, cy = sum(p[0] for p in v) / len(v), sum(p[1] for p in v) / len(v)
                s = 1 if (cx - x1) * nx + (cy - y1) * ny > 0 else -1; linea(x1, y1, x2, y2); o = 4 * s; linea(x1 + nx * o + ux * 3, y1 + ny * o + uy * 3, x2 + nx * o - ux * 3, y2 + ny * o - uy * 3)
        else: linea(x1, y1, x2, y2)
    extra = "".join(f'<circle cx="{centro(r)[0]:.1f}" cy="{centro(r)[1]:.1f}" r="{L * .55:.1f}"/>' for r in arom)
    txt = ""
    for i, (t, lado) in et.items():
        x, y = P[i]; an = 9.6 * len(t.replace("₂", "")) + (5 if "₂" in t else 0); x0 = x - 5 if lado > 0 else x + 5
        if lado > 1:   # N con la H encima (2) o debajo (3)
            yh = y - 13 if lado == 2 else y + 13; xs.extend((x - 6, x + 6)); ys.extend((yh - 7, yh + 7)); txt += f'<text x="{x - 5:.1f}" y="{yh + 4.8:.1f}">H</text>'; lado = 1
        txt += f'<text x="{x0:.1f}" y="{y + 4.8:.1f}"{"" if lado > 0 else " text-anchor=" + chr(34) + "end" + chr(34)}>{t}</text>'
        xs.extend((x0, x0 + an * lado)); ys.extend((y - 7, y + 7))
    a, b, w, h = min(xs) - 2, min(ys) - 2, max(xs) - min(xs) + 4, max(ys) - min(ys) + 4
    return f'<svg class="mol" viewBox="{a:.1f} {b:.1f} {w:.1f} {h:.1f}" width="{w:.1f}" height="{h:.1f}"><path d="{"".join(out)}"/>{extra}{txt}</svg>'


if __name__ == "__main__":
    s = {k: svg(*(v if isinstance(v, tuple) else (v,))) for k, v in M.items()}
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "moleculas.json"), "w", encoding="utf-8") as f: json.dump(s, f, ensure_ascii=False, indent=0)
    print(len(s), "moléculas")
