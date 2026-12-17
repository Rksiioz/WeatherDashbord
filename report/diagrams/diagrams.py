# Draws the report figures as SVG: architecture.svg (fig. 1.2) and pipeline.svg (fig. 2.1).
# Same content as the .mmd files, which GitHub renders in README.
# Usage: python diagrams.py <out_dir>
# PNG for the report: open the SVG in Chrome headless with --force-device-scale-factor=2 --screenshot.
import sys, os

FONT = "font-family='Segoe UI, Arial, sans-serif'"
NODE = "fill='#eef3fb' stroke='#3b5b92' stroke-width='1.6'"
GROUP = "fill='#fafafa' stroke='#888' stroke-width='1.2' stroke-dasharray='0'"
DB = "fill='#fff6e5' stroke='#b07d1e' stroke-width='1.6'"


def svg(w, h, body):
    return f"""<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='0 0 {w} {h}'>
<defs><marker id='a' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='8' markerHeight='8' orient='auto-start-reverse'>
<path d='M0,0 L10,5 L0,10 z' fill='#333'/></marker></defs>
<rect width='100%' height='100%' fill='white'/>
{body}
</svg>
"""


def box(x, y, w, h, lines, style=NODE, r=8, size=16, bold_first=False):
    out = [f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{r}' {style}/>"]
    n = len(lines)
    lh = size + 4
    y0 = y + h / 2 - (n - 1) * lh / 2 + size * 0.35
    for i, t in enumerate(lines):
        weight = "600" if (bold_first and i == 0) else "400"
        out.append(f"<text x='{x + w / 2}' y='{y0 + i * lh}' text-anchor='middle' font-size='{size}' font-weight='{weight}' {FONT} fill='#111'>{t}</text>")
    return "\n".join(out)


def group(x, y, w, h, label):
    return (f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='10' {GROUP}/>"
            f"<text x='{x + 12}' y='{y + 22}' font-size='15' font-weight='600' {FONT} fill='#444'>{label}</text>")


def arrow(points, label=None, lx=None, ly=None, dashed=False, anchor="middle"):
    d = " ".join(f"{'M' if i == 0 else 'L'}{px},{py}" for i, (px, py) in enumerate(points))
    dash = " stroke-dasharray='6 5'" if dashed else ""
    out = [f"<path d='{d}' fill='none' stroke='#333' stroke-width='1.6'{dash} marker-end='url(#a)'/>"]
    if label:
        out.append(f"<text x='{lx}' y='{ly}' text-anchor='{anchor}' font-size='14' {FONT} fill='#333' paint-order='stroke' stroke='white' stroke-width='4'>{label}</text>")
    return "\n".join(out)


def architecture():
    b = []
    b.append(box(30, 50, 170, 70, ["Розробник"]))
    b.append(box(290, 50, 190, 70, ["GitHub", "репозиторій"], DB))
    b.append(box(580, 50, 240, 70, ["GitHub Actions", "test → publish"]))
    b.append(box(950, 50, 190, 70, ["Docker Hub"], DB))
    b.append(arrow([(200, 85), (288, 85)], "git push", 244, 76))
    b.append(arrow([(480, 85), (578, 85)]))
    b.append(arrow([(820, 85), (948, 85)], "docker push", 884, 76))

    b.append(group(470, 200, 420, 420, "Машина розгортання"))
    b.append(box(510, 245, 340, 70, ["Self-hosted runner", "deploy.sh"]))
    b.append(group(510, 370, 340, 225, "Контейнер weather-dashboard"))
    b.append(box(550, 410, 260, 60, ["NGINX"]))
    b.append(box(550, 510, 260, 60, ["Статичні файли", "Vue SPA"]))
    b.append("<line x1='680' y1='470' x2='680' y2='510' stroke='#333' stroke-width='1.6'/>")
    b.append(arrow([(680, 315), (680, 368)], "compose pull / up", 690, 347, anchor="start"))
    b.append(arrow([(780, 120), (780, 243)], "задача deploy", 790, 190, anchor="start"))
    b.append(arrow([(1045, 120), (1045, 280), (852, 280)], "pull", 1055, 200, dashed=True, anchor="start"))

    b.append(box(30, 405, 180, 70, ["Браузер", "користувача"]))
    b.append(arrow([(210, 428), (548, 428)], "/, /assets/", 335, 420))
    b.append(arrow([(210, 455), (548, 455)], "/api/geocoding, /api/forecast", 335, 478))
    b.append(box(1010, 405, 200, 70, ["Open-Meteo API"], DB))
    b.append(arrow([(810, 440), (1008, 440)], "HTTPS", 940, 432))
    return svg(1240, 650, "\n".join(b))


def pipeline():
    b = []
    b.append(box(40, 25, 280, 60, ["push / pull request у main"]))
    b.append(arrow([(180, 85), (180, 128)]))

    b.append(group(40, 130, 1060, 110, "Задача test · ubuntu-latest"))
    xs = [70, 330, 590, 850]
    labels = [["npm ci"], ["ESLint"], ["Vitest + покриття"], ["vite build"]]
    for x, l in zip(xs, labels):
        b.append(box(x, 165, 220, 55, l))
    for x in xs[:-1]:
        b.append(arrow([(x + 220, 192), (x + 258, 192)]))

    b.append(arrow([(180, 240), (180, 308)], "лише push у main", 192, 280, anchor="start"))

    b.append(group(40, 310, 1060, 120, "Задача publish · ubuntu-latest"))
    xs = [70, 420, 770]
    labels = [["docker build", "кеш gha"], ["smoke-тест", "/healthz, /"], ["docker push", ":sha, :latest"]]
    for x, l in zip(xs, labels):
        b.append(box(x, 345, 290, 65, l))
    for x in xs[:-1]:
        b.append(arrow([(x + 290, 377), (x + 348, 377)]))

    b.append(arrow([(180, 430), (180, 498)]))

    b.append(group(40, 500, 1060, 210, "Задача deploy · self-hosted"))
    b.append(box(70, 570, 220, 65, ["deploy.sh &lt;sha&gt;"]))
    # decision diamond
    cx, cy, rw, rh = 460, 602, 120, 62
    b.append(f"<polygon points='{cx},{cy - rh} {cx + rw},{cy} {cx},{cy + rh} {cx - rw},{cy}' {NODE}/>")
    b.append(f"<text x='{cx}' y='{cy - 4}' text-anchor='middle' font-size='16' {FONT}>контейнер</text>")
    b.append(f"<text x='{cx}' y='{cy + 16}' text-anchor='middle' font-size='16' {FONT}>healthy?</text>")
    b.append(arrow([(290, 602), (338, 602)]))
    b.append(box(720, 530, 340, 60, ["записати тег у .deployed_tag"]))
    b.append(box(720, 620, 340, 75, ["відкат до попереднього тегу", "задача = failure"]))
    b.append(arrow([(cx + rw, cy), (680, cy), (680, 560), (718, 560)], "так", 650, 575))
    b.append(arrow([(680, cy), (680, 657), (718, 657)], "ні", 650, 645))
    return svg(1140, 735, "\n".join(b))


out = sys.argv[1]
for name, fn in (("architecture", architecture), ("pipeline", pipeline)):
    with open(os.path.join(out, name + ".svg"), "w", encoding="utf-8", newline="\n") as f:
        f.write(fn())
print("ok")
