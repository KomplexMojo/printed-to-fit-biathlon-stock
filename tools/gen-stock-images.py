#!/usr/bin/env python3
"""Stock-area images for the sizing steps: the reference build (print-design out/b1, left-handed) seen from the
cheek side, with the area each measurement shapes in orange. Painter's-algorithm render of the part STLs, no GUI.

    python3 tools/gen-stock-images.py ~/Documents/GitHub/print-design/designs/biathlon-stock/b123d/out/b1 img/stock

Needs numpy, trimesh, matplotlib, pillow. Positions below are the b1 values (trigger X 0, LOP 355, hand stop 350,
harness 400, hand width 80); re-check them if the reference build changes.
"""
import sys
from pathlib import Path

import matplotlib
import numpy as np
import trimesh

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.collections import PolyCollection  # noqa: E402
from matplotlib.patches import Rectangle  # noqa: E402

PARTS = ["rear_stock", "main_body", "forestock", "hand_stop", "grip_guard", "standing_block", "bungee_clamp", "bolt_caps"]
GREY, ORANGE, INK = np.array([0.80, 0.79, 0.76]), np.array([0.976, 0.45, 0.086]), "#c2410c"
CAM = (-0.45, 0.6, 0.85)   # iso view: from behind, above, cheek side


def project(v, view):
    if view == "right":
        return v[:, [0, 1]], v[:, 2], np.array([0, 0, 1.0])
    cam = np.array(CAM) / np.linalg.norm(CAM)
    r = np.cross([0, 1.0, 0], cam)
    r /= np.linalg.norm(r)
    return np.c_[v @ r, v @ np.cross(cam, r)], v @ cam, cam


def render(meshes, out, view="right", hl=None, clip=None, xlim=None, ylim=None, dims=(), labels=(), ticks=(), w=6.0):
    polys, cols, hcols, hls, depth = [], [], [], [], []
    for p, m in meshes.items():
        P, dep, vn = project(m.vertices, view)
        n, c, tri = m.face_normals, m.triangles_center, P[m.faces]
        keep = (n @ vn) > -0.05
        light = vn + np.array([0.25, 0.5, 0.2])
        lam = np.clip(n @ (light / np.linalg.norm(light)), 0, 1)
        h = np.broadcast_to(np.asarray(hl(p, c, n) if hl else False, bool), (len(c),))
        polys.append(tri[keep]); depth.append(dep[m.faces].mean(1)[keep]); hls.append(h[keep])
        cols.append(np.clip(GREY * (0.45 + 0.55 * lam)[:, None], 0, 1)[keep])
        hcols.append(np.clip(ORANGE * (0.55 + 0.45 * lam)[:, None], 0, 1)[keep])
    polys, cols, hcols, hls, depth = map(np.concatenate, (polys, cols, hcols, hls, depth))
    if clip is None:
        cols[hls] = hcols[hls]
    o = np.argsort(depth)
    xs = xlim or (polys[:, :, 0].min() - 10, polys[:, :, 0].max() + 10)
    ys = ylim or (polys[:, :, 1].min() - 10, polys[:, :, 1].max() + 10)
    fig = plt.figure(figsize=(w, w * (ys[1] - ys[0]) / (xs[1] - xs[0])), dpi=110)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.add_collection(PolyCollection(polys[o], facecolors=cols[o], edgecolors=cols[o], linewidths=0.15))
    if clip is not None:            # orange only inside a box, drawn over the grey (side views: nothing in front)
        oh = o[hls[o]]
        pc = PolyCollection(polys[oh], facecolors=hcols[oh], edgecolors=hcols[oh], linewidths=0.15)
        ax.add_collection(pc)
        box = Rectangle((clip[0], clip[2]), clip[1] - clip[0], clip[3] - clip[2], fill=False, lw=0)
        ax.add_patch(box)
        pc.set_clip_path(box)
    for x, txt in ticks:
        ax.plot([x, x], [ys[0] + 4, ys[1] - 4], color="#475569", lw=1, ls=(0, (3, 3)))
        ax.text(x + 3, ys[0] + 6, txt, ha="left", va="bottom", color="#334155", fontsize=9)
    for x0, x1, y, txt in dims:
        ax.annotate("", (x0, y), (x1, y), arrowprops=dict(arrowstyle="<|-|>", color=INK, lw=1.6, shrinkA=0, shrinkB=0))
        for x in (x0, x1):
            ax.plot([x, x], [y - 6, y + 6], color=INK, lw=1.2)
        ax.text((x0 + x1) / 2, y + 4, txt, ha="center", va="bottom", color="#9a3412", fontsize=11, fontweight="bold",
                bbox=dict(boxstyle="round,pad=0.2", fc="white", ec="none", alpha=0.85))
    for x, y, txt in labels:
        ax.text(x, y, txt, ha="center", va="center", color="#9a3412", fontsize=11, fontweight="bold",
                bbox=dict(boxstyle="round,pad=0.25", fc="white", ec="#fdba74", alpha=0.9))
    ax.set_xlim(*xs); ax.set_ylim(*ys); ax.set_aspect("equal"); ax.axis("off")
    fig.savefig(out, dpi=110, facecolor="white")
    plt.close(fig)
    from PIL import Image
    Image.open(out).convert("RGB").quantize(128).save(out)


def main(build, outdir):
    meshes = {p: trimesh.load(Path(build) / f"{p}.stl") for p in PARTS}
    O = Path(outdir)
    O.mkdir(parents=True, exist_ok=True)
    X, Y, Z = (lambda c: c[:, 0]), (lambda c: c[:, 1]), (lambda c: c[:, 2])
    T = [(0, "trigger")]
    R = lambda name, **kw: render(meshes, O / f"{name}.png", **kw)
    R("stock-side", view="iso", w=7, hl=lambda p, c, n:
      ((p == "rear_stock") & (n[:, 2] > 0.6) & (Y(c) > -25) & (X(c) > -420) & (X(c) < -150))
      | ((p == "forestock") & (np.abs(Z(c)) > 26)))
    R("stock-palm", hl=lambda p, c, n: p == "grip_guard", clip=(-150, -72, -170, -60),
      xlim=(-150, 90), ylim=(-170, 10), w=4.5, labels=[(-45, -158, "palm swell")])
    R("stock-handrise", hl=lambda p, c, n: p == "forestock", clip=(255, 351, -100, -38),
      xlim=(180, 500), ylim=(-100, 20), dims=[(270, 350, 8, "one hand width")])
    R("stock-grip", hl=lambda p, c, n: p == "grip_guard", clip=(-150, -32, -170, -60),
      xlim=(-150, 90), ylim=(-170, 10), w=4.5, labels=[(-45, -158, "grip girth")])
    R("stock-cheek", hl=lambda p, c, n: p == "rear_stock", clip=(-425, -150, -13, 60),
      xlim=(-460, -60), ylim=(-90, 60), labels=[(-280, 48, "comb height")])
    R("stock-lop", hl=lambda p, c, n: p == "rear_stock", clip=(-470, -335, -200, 100),
      dims=[(-355, 0, 52, "length of pull")], ylim=(-170, 75), w=7, ticks=T)
    R("stock-handstop", hl=lambda p, c, n: p == "hand_stop", xlim=(-20, 500), ylim=(-110, 40),
      dims=[(0, 350, 20, "trigger to hand stop")], ticks=T)
    R("stock-harness", hl=lambda p, c, n: (p == "forestock") & (Z(c) > 26), xlim=(-20, 500), ylim=(-110, 40),
      dims=[(0, 400, 20, "trigger to harness anchor")], ticks=T)


if __name__ == "__main__":
    main(*sys.argv[1:3])
