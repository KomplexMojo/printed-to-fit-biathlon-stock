# Regenerates img/fig3-hand.svg, fig4-head.svg, fig7-rifle.svg from the fit form generator (build_diagram.py in the project files,
# reference/measurement-diagram/), keeping only the measurements the app asks and showing the new letters (NEW map).
import re, sys
src = open('/mnt/project-files/reference/measurement-diagram/build_diagram.py').read()
src = src[:src.index('GROUPS = {"Body"')]
def drop(s, *needles):
    for n in needles:
        assert src_has(s, n), n
        s = s.replace(n, '')
    return s
def src_has(s, n): return s.count(n) == 1
cut = [
 # fig3: drop F, H, K, L, N
 'extl(150, 145, 282, 145); ',
 '    dim(276, 432, 276, 145, "F")\n',
 '    extl(96, 282, 112, 282); extl(96, idx_dist, 112, idx_dist)\n    dim(100, 282, 100, idx_dist, "H")\n',
 '    ring(173, 322, 70, 9, "K", 173, 344)\n',
 '    ring(173, 462, 40, 7, "L", 226, 474)\n',
 '    dot(104, 386); dot(58, 296)\n    dim(104, 386, 58, 296, "N", off=-30)\n',
 # fig4: drop S, Q, R
 '''    add(f'<circle cx="125" cy="120" r="19" fill="none" stroke="{ACC}" stroke-width="1.5" stroke-dasharray="4 3"/>')\n    badge(94, 82, "S"); leader(101, 89, 112, 106)\n''',
 '    extl(125, 114, 125, 76); extl(175, 114, 175, 76)\n    dim(125, 80, 175, 80, "Q")\n',
 '    extl(cx, 178, cx, 236); extl(125, 128, 125, 236)\n    dim(cx, 230, 125, 230, "R", bshift=(-30, 0))\n',
 # fig7: drop AB, AD, AC, AF, AE, AJ
 '''    ct = P(-230, 84)\n    dim(ct[0], by, ct[0], ct[1], "AB", bshift=(-22, 0))\n    note(P(-322, 84)[0], ct[1] - 22, "cheek piece (comb top)", "start", 10)\n''',
 '''    extl(heel[0] - 2, heel[1], xd - 4, heel[1]); extl(toe[0] - 2, toe[1], xd - 4, toe[1])\n    dim(xd, heel[1], xd, toe[1], "AD")\n''',
 '    dot(*cpt)\n', '    extl(cpt[0], cpt[1], xc - 4, cpt[1])\n    dim(xc, by, xc, cpt[1], "AC")\n',
 '    dot(*hk)\n', '    extl(hk[0], hk[1], xf - 4, hk[1])\n    dim(xf, by, xf, hk[1], "AF")\n',
 '''    add(f'<line x1="{xf-6}" y1="{by}" x2="{heel[0]}" y2="{by}" stroke="{INK}" stroke-width="1" stroke-dasharray="9 4 2 4"/>')\n''',
 ', (-390, -128, r2)',
 '    dim(P(-390, 0)[0], r2, P(-342, 0)[0], r2, "AE", bshift=(0, 0))\n',
 '''    add(f'<ellipse cx="{hc[0]}" cy="{hc[1]}" rx="30" ry="12" fill="none" stroke="{ACC}" stroke-width="1.5" stroke-dasharray="4 3"/>')\n    dot(*hc, 3)\n''',
 '    extl(trig[0], P(0, 30)[1], trig[0], ya - 6); extl(hc[0], hc[1] - 12, hc[0], ya - 6)\n    dim(trig[0], ya, hc[0], ya, "AJ")\n',
 '    note(hc[0] - 28, hc[1] + 30, "standing support hand (centre)", "start", 10)\n',
 '    hk2 = P(-392, -132); note(hk2[0] - 4, hk2[1] + 12, "hook", "end", 10)\n',
]
for n in cut:
    assert src.count(n) == 1, n[:70]
    src = src.replace(n, '')
NEW = {"T":"A","G":"B","J":"C","M":"D","P":"E","AA":"F","AG":"G","AH":"H","AI":"J"}
# v1.9: AI (rear harness, letter J) is no longer asked; its dimension and label are cut from fig7 below.
AI_CUT = [r'<line x1="235\.9" y1="241\.2" x2="235\.9" y2="297\.0"[^>]*/>', r'<line x1="235\.9" y1="291\.0" x2="395\.0" y2="291\.0"[^>]*/>',
          r'<circle cx="315\.4" cy="291\.0"[^>]*/>', r'<text x="315\.4" y="295\.4"[^>]*>J</text>',
          r'<text x="247\.9" y="234\.3"[^>]*>rear harness</text>', r'<text x="247\.9" y="246\.3"[^>]*>connector</text>']
# G stops at the hand stop's rear (trigger-side) face, where the stock puts it, not the muzzle side.
AG_REAR = [('x1="643.6" y1="241.2" x2="643.6"', 'x1="630.3" y1="241.2" x2="630.3"'), ('x2="643.6" y2="291.0"', 'x2="630.3" y2="291.0"'),
           ('cx="519.3" cy="291.0"', 'cx="512.7" cy="291.0"'), ('x="519.3" y="295.4"', 'x="512.7" y="295.4"'),
           ('>hand-stop</text>', '>hand-stop rear face</text>')]
src = src.replace('def badge(x, y, label, r=None):\n', 'def badge(x, y, label, r=None):\n    label = NEW.get(label, label)\n', 1)
g = {"NEW": NEW, "__name__": "gen"}
sys.argv = ['x', '/dev/null']
exec(src, g)
assert g['USE_REMAP'] is False
for name, fn, vb in (("fig3-hand", "fig3", (20, 0, 290, 525)), ("fig4-head", "fig4", (0, 40, 300, 284)), ("fig7-rifle", "fig7", (0, 30, 960, 305))):
    g[fn]()
    s = g['svg'](g['out'], vb)
    s = re.sub(r' style="width:[^"]*"', '', s)
    if name == "fig7-rifle":
        for q in AI_CUT:
            s, k = re.subn(q, '', s)
            assert k == 1, q
        for a, b in AG_REAR:
            assert s.count(a) == 1, a
            s = s.replace(a, b)
    open(f'/tmp/figs/{name}.svg', 'w').write(s)
    print(name, sorted(set(re.findall(r'font-weight="700" fill="#fff">([A-Z]{1,2})<', s))))
