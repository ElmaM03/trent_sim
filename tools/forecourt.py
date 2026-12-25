# The brick plaza between Faryon Bridge and the Environmental Sciences Building, measured in the raw 2025 scan and checked
# against ClassFind's photos. bake_world.py makes these shapes walkable; src/landmarks/forecourt.js draws the same ones.
lerp = lambda a, b, t: tuple(p + (q - p) * t for p, q in zip(a, b))
PLAZA = [(26.9, -15.7), (29.4, -17.1), (30.3, -16.6), (31.5, -17.4), (31, -20.8), (50.2, -24.7), (55.6, -25.7), (55.6, -23.9), (56, -21.2), (55.2, -19), (55.5, -16.9), (55.9, -14.95), (46.4, -13.15), (41, -6.75), (31.5, -6.6)]
COURT = [(55.6, -25.7), (57, -24.2), (58.9, -22), (64.3, -16.3), (68.1, -20.2), (71.2, -20), (72.6, -17.2), (70, -14.3), (61.8, -14.2), (61.2, -15.95), (60.7, -17.6), (56.7, -17.1), (56.7, -19), (56, -21.2), (55.6, -23.9)]
UP, LOW, MID, FOOT = 7.05, 6.43, 4.92, 2.95
WEST = [(61.8, -14.2, 6.43), (62.5, -11.6, 6.5), (63.5, -8.4, 6.72), (64.7, -6.8, 6.8), (66.6, -5.5, 6.86), (68.2, -3.2, 7.06)]   # the walk past the chimney: its two edges
EAST = [(70, -14.3, 6.43), (68.4, -11.6, 6.5), (67.2, -9, 6.72), (67.6, -7.5, 6.8), (69.3, -6.4, 6.86), (71.1, -4.7, 7.06)]
def bands(a0, a1, b0, b1, y0, y1, n):   # n strips from edge a to edge b
    return [([lerp(a0, b0, i / n), lerp(a1, b1, i / n), lerp(a1, b1, (i + 1) / n), lerp(a0, b0, (i + 1) / n)], round(y0 + (y1 - y0) * (i + 1) / (n + 1), 3)) for i in range(n)]
UPPER = bands((41, -6.75), (46.4, -13.15), (46.3, -6.25), (53.6, -14.5), UP, MID, 12)
LOWER = bands((46.8, -6.1), (60.9, -15.4), (47.9, -3), (62.4, -9.2), MID, FOOT, 11)
LANDING = [(46.3, -6.25), (53.6, -14.5), (61.2, -15.95), (60.9, -15.4), (46.8, -6.1)]
DOORSTEPS = bands((55.2, -19), (55.5, -16.9), (56.7, -19), (56.7, -17.1), UP, LOW, 3)
RAMP = bands((55.5, -16.9), (55.9, -14.95), (60.7, -17.6), (61.2, -15.95), UP, LOW, 10)
WALK = [s for i in range(5) for s in bands(WEST[i][:2], EAST[i][:2], WEST[i + 1][:2], EAST[i + 1][:2], WEST[i][2], WEST[i + 1][2], 4)]
JOIN = [(68.2, -3.2), (71.1, -4.7), (71.4, -4.2), (68.7, -2.1)]
BAND = [(26.55, -15.5), (31.1, -6.4), (31.5, -6.6), (26.9, -15.7)]
FLOORS = [(PLAZA, UP), (BAND, UP), (JOIN, 7.07), (COURT, LOW), (LANDING, MID), *UPPER, *LOWER, *DOORSTEPS, *RAMP, *WALK]
OUTLINE = [(26.9, -15.7), (31, -20.8), (50.2, -24.7), (57, -24.2), (68.1, -20.2), (71, -16), (68.4, -11.6), (67.6, -7.5), (71.1, -4.7), (68.8, 5.5), (67, 5.5), (67.2, -3.2), (62.4, -9.2), (47.9, -3), (46.3, -6.25), (31.5, -6.6)]
