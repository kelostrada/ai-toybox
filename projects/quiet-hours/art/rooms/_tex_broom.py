"""What it says on the back of Mr. Osgood's embroidery. python3 rooms/_tex_broom.py  ->  tex/broom-back-en.png, broom-back-pl.png"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _tex_b import Paper

F = {'A': '.###. #...# #...# ##### #...# #...# #...#', 'B': '####. #...# #...# ####. #...# #...# ####.', 'C': '.###. #...# #.... #.... #.... #...# .###.', 'K': '#...# #..#. #.#.. ##... #.#.. #..#. #...#',
     'M': '#...# ##.## #.#.# #.#.# #...# #...# #...#', 'N': '#...# ##..# ##..# #.#.# #..## #..## #...#', 'O': '.###. #...# #...# #...# #...# #...# .###.', 'R': '####. #...# #...# ####. #.#.. #..#. #...#',
     'S': '.###. #...# #.... .###. ....# #...# .###.', 'W': '#...# #...# #...# #.#.# #.#.# ##.## #...#', 'Z': '##### ....# ...#. ..#.. .#... #.... #####'}


def back(lines, name):
    p = Paper(462, 330, '#f6ecd4', 0.03); q = 11
    for i in range(0, 462, 4): p.line([(i, 0), (i, 330)], '#e6d8ba', 0.8)
    for i in range(0, 330, 4): p.line([(0, i), (462, i)], '#e6d8ba', 0.8)

    def x(i, j, col):
        a, b = i * q + 2.2, j * q + 2.2; e = q - 1.6
        p.line([(a, b), (a + e - 2, b + e - 2)], col, 3.4); p.line([(a + e - 2, b), (a, b + e - 2)], col, 3.4)
    for r, w in enumerate(lines):
        at = 21 - (len(w) * 6 - 1) // 2 - (1 if len(w) % 2 == 0 else 0)
        for L in w:
            for j, row in enumerate(F[L].split()):
                for i, c in enumerate(row):
                    if c == '#': x(at + i, 3 + r * 8 + j, '#c8402f')
            at += 6
    for i in range(1, 41):
        for j in (1, 28): x(i, j, '#3f7f6a' if i % 3 else '#e0a93a')
    for j in range(2, 28):
        for i in (1, 40): x(i, j, '#3f7f6a' if j % 3 else '#e0a93a')
    # which way he went, and what he had on his feet
    A = ['..###..', '..###..', '..###..', '#######', '.#####.', '..###..', '...#...']
    for j, row in enumerate(A):
        for i, c in enumerate(row):
            if c == '#': x(18 + i, 20 + j, '#3f7f9f')
    S = ['.....##...', '....#ww#..', '########..', '##########', 'wwwwwwwwww']
    for ox, flip in ((5, 0), (28, 0)):
        for j, row in enumerate(S):
            for i, c in enumerate(row):
                if c != '.': x(ox + i, 21 + j, '#d9503a' if c == '#' else '#b9a98a' if j == 4 else '#8fa8c0')
    p.save(name)


if __name__ == '__main__': back(('BACK', 'SOON'), 'broom-back-en'); back(('ZARAZ', 'WRACAM'), 'broom-back-pl')
