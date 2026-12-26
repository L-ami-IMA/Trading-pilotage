"""Le logo de Cran (choisi par lui le 26/12) : l'anneau de l'Accueil ouvert en C, trois crans, une bougie dans l'ouverture.
Écrit les icônes à la racine et dans beta/. Usage : python3 outils/icones.py   (demande Chrome et playwright)
Tout le dessin tient dans le cercle de sûreté d'une icône « maskable » (80 % de la largeur) : Android peut la couper en rond."""
import math, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def arc(cx, cy, r, a, b):
    p = lambda t: (cx + r * math.cos(math.radians(t)), cy + r * math.sin(math.radians(t))); x, y = p(a); X, Y = p(b)
    return f'M{x:.1f} {y:.1f}A{r} {r} 0 0 1 {X:.1f} {Y:.1f}'
def logo(fond=True, coin=0, gras=1):
    segs = [(52, 125), (143.5, 216.5), (235, 308)]
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%" style="display:block"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b3356"/><stop offset="1" stop-color="#0a1322"/></linearGradient><linearGradient id="v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7df0c0"/><stop offset="1" stop-color="#2fb37e"/></linearGradient></defs>'
        + (f'<rect width="512" height="512" rx="{coin}" fill="url(#f)"/>' if fond else '')
        + f'<g transform="translate(256 256) scale({gras}) translate(-235 -256)">' + ''.join(f'<path d="{arc(238, 256, 138, a, b)}" fill="none" stroke="url(#v)" stroke-width="54"/>' for a, b in segs)
        + '<path d="M366 146V366" stroke="#fff" stroke-width="15" stroke-linecap="round"/><rect x="336" y="192" width="60" height="128" rx="13" fill="#fff"/></g></svg>')
# nom, taille, coins arrondis, agrandissement du dessin
L = [('cran-192.png', 192, 0, 1.08), ('cran-512.png', 512, 112, 1.08), ('cran-maskable-512.png', 512, 0, 1), ('cran-favicon.png', 48, 104, 1.32)]
if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        for n, s, c, g in L:
            p = b.new_page(viewport={'width': s, 'height': s}); p.set_content(f'<style>body{{margin:0;background:transparent}}</style>{logo(True, c, g)}'); im = p.screenshot(omit_background=True); p.close()
            for d in ('', 'beta'): open(os.path.join(ROOT, d, n), 'wb').write(im)
        b.close()
    print('icônes écrites :', ', '.join(x[0] for x in L))
