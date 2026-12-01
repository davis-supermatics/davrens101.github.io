"""Small, deterministic SVG renderers. Replay values are exact labels, not samples of a fitted curve."""
from fractions import Fraction
from html import escape
from textwrap import wrap


def svg(body, alt, height, width=720):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" '
            f'role="img" aria-label="{escape(alt, quote=True)}"><title>{escape(alt)}</title>{body}</svg>')


def label(value, x, y, size=20, weight=500, anchor='start'):
    return (f'<text x="{x}" y="{y}" fill="#19483d" font-family="system-ui,sans-serif" font-size="{size}" '
            f'font-weight="{weight}" text-anchor="{anchor}">{escape(value)}</text>')


def diagram(nodes):
    assert len(nodes) == 3
    boxes = []
    for i, value in enumerate(nodes):
        x = 22 + 236*i
        boxes.append(f'<rect x="{x}" y="37" width="204" height="152" rx="16" fill="{("#f8faf2", "#e6efe3", "#dcebe0")[i]}" stroke="#a9c4b6"/>')
        lines = wrap(value, width=17, break_long_words=False)
        for j, line in enumerate(lines):
            boxes.append(label(line, x + 102, 120 + (j - (len(lines)-1)/2)*24, 20, 650, 'middle'))
        if i < 2:
            boxes.append(f'<path d="M{x+210} 113h20m-6-6 6 6-6 6" stroke="#4d846f" stroke-width="2.5" fill="none"/>')
    return svg(''.join(boxes), ' → '.join(nodes), 226)


def replay_values(data, selections):
    """Find the selected exact values in the source transcript before charting."""
    rows = []
    for label_text, token, *_ in selections:
        pos = data.find(token)
        if pos == -1:
            raise ValueError(f'replay value not found: {label_text}: {token}')
        exact = data[pos:pos+len(token)]
        center = exact.lstrip('[').split()[0]
        rows.append((label_text, exact, float(Fraction(center))))
    return rows


def chart(values):
    """Chart committed replay output, with sign-aware proportional bars and unmodified labels."""
    if not values:
        raise ValueError('chart needs replay values')
    numbers = [row[2] for row in values]
    lo, hi = min(0, min(numbers)), max(0, max(numbers))
    span = hi - lo or 1
    left, extent = 24, 672
    zero = left - lo * extent / span
    body = []
    for i, (name, exact, number) in enumerate(values):
        y = 39 + 67*i
        end = left + (number - lo) * extent / span
        body.extend((label(name, left, y, 20, 610), label(exact, 696, y, 20, 610, 'end'),
                     f'<rect x="{left}" y="{y+12}" width="{extent}" height="13" rx="6" fill="#dfe9dc"/>',
                     f'<rect x="{min(zero,end):.3f}" y="{y+12}" width="{abs(end-zero):.3f}" height="13" rx="6" fill="#43836e"/>'))
    return svg(''.join(body), '; '.join(f'{name}: {value}' for name, value, _ in values), 32 + 67*len(values))


def lattice_art():
    points = []
    for y in range(5):
        for x in range(7):
            u, v = 45 + 68*x + 19*y, 55 + 49*y
            if x < 6:
                points.append(f'<path d="M{u} {v}h68"/>')
            if y < 4:
                points.append(f'<path d="M{u} {v}l19 49"/>')
            points.append(f'<circle cx="{u}" cy="{v}" r="3.5" fill="currentColor" stroke="none"/>')
    space = '<g fill="none" stroke="currentColor" opacity=".38">' + ''.join(points) + '</g>'
    pairing = ('<path d="M200 104C246 44 358 87 387 153S469 230 501 202" fill="none" stroke="currentColor" stroke-width="3"/>'
               '<g fill="#5b957b" stroke="#eff8ee" stroke-width="2"><circle cx="200" cy="104" r="10"/><circle cx="387" cy="153" r="10"/><circle cx="501" cy="202" r="10"/></g>')
    return svg(space + pairing, 'Schematic lattice with a highlighted path between sites; not a data plot.', 313, 600)
