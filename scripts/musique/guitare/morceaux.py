import sys
from jouer import Morceau, mixer
ROCK = dict(k='x...x..xx...x...'.replace('xx','x.'), s='....X.......X...', h='x.x.x.x.x.x.x.x.')
DUR = dict(k='x..x..x.x..x..x.', s='....X.......X...', o='x...x...x...x...')
DOUX = dict(k='x.......x.......', x='....x.......x...', h='x.x.x.x.x.x.x.x.')
VITE = dict(k='x...x...x...x...', s='..X...X...X...X.', h='x.x.x.x.x.x.x.x.')

def frere():
    m = Morceau(100); b = m.baguettes()
    T = 'C4 D4 E4 C4 C4 D4 E4 C4 | E4 F4 G4:2 E4 F4 G4:2 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 | C4 G3 C4:2 C4 G3 C4:2'
    A = 'C C F:2 C:2 F:2 C:2 C C C:1 G:1 C:2 C:1 G:1 C:2'
    I = 'C:4 F:2 G:2'
    m.batterie(b, 2, ROCK); m.puissance(b, I, 'x.x.x.xx'); m.basse(b, I); b += 8
    m.batterie(b, 8, ROCK); m.puissance(b, A, 'X...X...', 80); m.basse(b, A, 'x.x.x.x.'); m.nappe(b, A, 'orgue'); b = m.melodie(b, T)
    J = 'F:4 C:4 G:4 C:2 G:2'
    m.batterie(b, 4, DUR); m.puissance(b, J, 'x.xxx.xx'); m.basse(b, J)
    b = m.melodie(b, 'A4:1 C5:1 A4:2 G4:1 E4:1 G4:2 | D4 E4 F4 D4 E4:2 G4:2')
    # le canon : l'orgue suit la guitare, deux mesures plus tard
    m.batterie(b, 8, ROCK); m.puissance(b, A, 'x.x.x.xx'); m.basse(b, A); m.melodie(b + 8, T.split('|')[0] + T.split('|')[1] + T.split('|')[2], 88, 1, 'orgue')
    b = m.melodie(b, T, oct=1)
    m.puissance(b, 'C:4', 'L.......'); m.basse(b, 'C:4', 'L.......'); m.batterie(b, 1, dict(k='x...............'), False); m.melodie(b, 'C5:4')
    mixer('1-frere-jacques', m, vol=dict(orgue=.8))

def etoile():
    m = Morceau(88); b = 0
    T = 'C4 C4 G4 G4 A4 A4 G4:2 | F4 F4 E4 E4 D4 D4 C4:2 |'; U = 'G4 G4 F4 F4 E4 E4 D4:2 | G4 G4 F4 F4 E4 E4 D4:2 |'
    A = 'C C F:2 C:2 F:2 C:2 G:2 C:2 '.replace('C C', 'C:4 '); B = 'C:2 F:2 C:2 G:2 C:2 F:2 C:2 G:2 '
    m.nappe(b, 'C:4 F:2 G:2', 'cloches', 6, 90, '01231232'); m.nappe(b, 'C:4 F:2 G:2', v=50); b += 8
    m.nappe(b, A + B, 'cloches', 6, 78, '01231232'); m.nappe(b, A + B); m.basse(b, A + B, 'L...L...', 80); m.batterie(b, 8, DOUX, v=76); b = m.melodie(b, T + U, 92)
    m.batterie(b, 4, ROCK); m.puissance(b, A, 'X...X...', 84); m.nappe(b, A, 'cloches', 6, 74, '01231232'); m.nappe(b, A); m.basse(b, A, 'x..xx.x.'); b = m.melodie(b, T, oct=1)
    m.batterie(b, 4, ROCK); m.puissance(b, B, 'X...X...', 84); m.nappe(b, B, v=70); m.basse(b, B, 'x..xx.x.'); b = m.melodie(b, U, oct=1)
    m.batterie(b, 4, DUR); m.puissance(b, A, 'X...X...', 92); m.nappe(b, A, v=76); m.nappe(b, A, 'cloches', 6, 74, '01231232'); m.basse(b, A, 'xxxxxxxx'); b = m.melodie(b, T, oct=1)
    m.puissance(b, 'C:4', 'L.......'); m.basse(b, 'C:4', 'L.......'); m.nappe(b, 'C:4'); m.n('bat', 49, b, 1, 90); m.melodie(b, 'C5:4')
    mixer('2-petite-etoile', m, 7)

def clair():
    m = Morceau(112); b = m.baguettes()
    T = 'C4 C4 C4 D4 E4:2 D4:2 C4 E4 D4 D4 C4:4 |'; U = 'D4 D4 D4 D4 A3:2 A3:2 D4 C4 B3 A3 G3:4 |'
    A = 'C:4 C:2 G:2 C:2 G:2 C:4 '; B = 'G:4 A m'.replace('A m', 'Am:4') + ' G:2 D:2 G:4 '
    R = dict(k='........x.......', x='........x.......', h='x.x-x.x-x.x-x.x-', s='................')
    def reg(b, S, v=92):
        n = 4 * (len(S.split()) and 1); m.nappe(b, S, 'orgue', 5, v, '.x.x.x.x'); m.nappe(b, S, 'seche', 5, v, '.x.x.x.x'); m.basse(b, S, 'x.x53.x.')
    m.batterie(b, 4, R, v=108); reg(b, A); b += 16
    m.batterie(b, 8, R, False, 108); reg(b, A + A); b = m.melodie(b, T + T)
    m.batterie(b, 4, R, v=108); reg(b, B); b = m.melodie(b, U, oct=0)
    m.batterie(b, 4, R, v=108); reg(b, A); b = m.melodie(b, T)
    for S, X in ((A, T), (B, U), (A, T)):
        m.batterie(b, 4, ROCK); m.puissance(b, S, 'x.x.x.xx'); m.basse(b, S); m.nappe(b, S, 'orgue'); b = m.melodie(b, X, oct=1)
    m.puissance(b, 'C:4', 'L.......'); m.basse(b, 'C:4', 'L.......'); m.n('bat', 49, b, 1, 100); m.n('bat', 36, b, 1, 100); m.melodie(b, 'C5:4')
    mixer('3-au-clair-de-la-lune', m, 8)

def vent():
    m = Morceau(168); b = m.baguettes()
    V = 'G3 E4 D4 C4 G3:3 G3 G3 E4 D4 C4 A3:4 A3 F4 E4 D4 B3:4 G4 G4 F4 D4 E4:4 | G3 E4 D4 C4 G3:4 G3 E4 D4 C4 A3:3 A3 A3 F4 E4 D4 G4 G4 G4 G4 A4 G4 F4 D4 C4:2 G4:2 |'
    VA = 'C C C F F G G C C C C F F G G C'
    R = 'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 E4 D4 D4 E4 D4:2 G4:2 | E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 G4 G4 F4 D4 C4:4 |'
    RA = 'C C C C F C D G C C C C F C G C'
    G = dict(m='x...x...x...x...')
    m.batterie(b, 4, {**VITE, **G}); m.puissance(b, 'C C F G', 'xxxxxxxx'); m.basse(b, 'C C F G'); b += 16
    m.batterie(b, 16, {**VITE, **G}); m.puissance(b, VA, '--------', 84); m.basse(b, VA); b = m.melodie(b, V)
    m.batterie(b, 16, {**VITE, **G}); m.puissance(b, RA, 'xxxxxxxx'); m.basse(b, RA); m.nappe(b, RA, 'cloches', 6, 70, '01230123'); b = m.melodie(b, R)
    m.batterie(b, 16, {**VITE, **G}); m.puissance(b, RA, 'xxxxxxxx', 104); m.basse(b, RA, 'x8x8x8x8'); m.nappe(b, RA, 'cloches', 6, 74, '01230123'); b = m.melodie(b, R, oct=1)
    m.puissance(b, 'C:4', 'L.......'); m.basse(b, 'C:4', 'L.......'); m.n('bat', 49, b, 1, 105); m.n('bat', 36, b, 1, 105); m.melodie(b, 'C5:4')
    mixer('4-vive-le-vent', m, 9)

def joie():
    m = Morceau(120); b = m.baguettes()
    X = 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 '; T1 = X + 'E4:1.5 D4:.5 D4:2 |'; T2 = X + 'D4:1.5 C4:.5 C4:2 |'
    P = 'D4 D4 E4 C4 D4 E4:.5 F4:.5 E4 C4 D4 E4:.5 F4:.5 E4 D4 C4 D4 G3:2 |'
    A1 = 'C G C:4 G:4 '; A2 = 'C G C:4 G:2 C:2 '; B = 'G:2 C:2 G:2 C:2 G:2 E:2 A:1 D:1 G:2 '
    I = 'C:4 G:4 A:4 F:2 G:2'
    m.batterie(b, 4, DUR); m.puissance(b, I, 'x.xxx.xx', 104); m.basse(b, I); b += 16
    m.batterie(b, 8, ROCK); m.puissance(b, A1 + A2, 'X...X...', 84); m.basse(b, A1 + A2, 'x.x.x.x.'); b = m.melodie(b, T1 + T2)
    m.batterie(b, 8, ROCK); m.puissance(b, B + A2, '-.--x.--', 96); m.basse(b, B + A2); m.nappe(b, B + A2, 'choeur', v=70); b = m.melodie(b, P + T2)
    m.batterie(b, 8, DUR); m.puissance(b, B + A2, 'x.xxx.xx', 104); m.basse(b, B + A2); m.nappe(b, B + A2, 'choeur', v=84); m.nappe(b, B + A2, 'nappe', 6, 70); b = m.melodie(b, P + T2, oct=1)
    m.puissance(b, 'C:4', 'L.......', 108); m.basse(b, 'C:4', 'L.......'); m.nappe(b, 'C:4', 'choeur', v=84); m.n('bat', 49, b, 1, 108); m.n('bat', 36, b, 1, 108); m.melodie(b, 'C5:4')
    mixer('5-hymne-a-la-joie', m, 10)

def cancan():
    m = Morceau(138); b = m.baguettes(); e = ':.5 '
    c = lambda s: ' '.join(x + ':.5' for x in s.split()) + ' '
    T1 = 'C4:2 ' + c('D4 F4 E4 D4') + 'G4 G4 ' + c('G4 A4 E4 F4') + 'D4 D4 ' + c('D4 F4 E4 D4 C4 C5 B4 A4 G4 F4 E4 D4')
    T2 = 'C4:2 ' + c('D4 F4 E4 D4') + 'G4 G4 ' + c('G4 A4 E4 F4') + 'D4 D4 ' + c('D4 F4 E4 D4 C4 G4 D4 E4') + 'C4:2 '
    A = 'C:2 G:2 C:4 G:4 C:2 G:2 C:2 G:2 C:4 G:4 C:1 G:1 C:2 '
    I = 'C:4 G:4 C:4 G:4'
    m.batterie(b, 4, VITE); m.nappe(b, I, 'orgue', 5, 84, '.x.x.x.x'); m.basse(b, I, 'x.5.x.5.'); m.nappe(b, 'r:14 G:2', 'cuivres', 5, 90, 'xxxx'); b += 16
    m.batterie(b, 8, VITE); m.nappe(b, A, 'orgue', 5, 84, '.x.x.x.x'); m.basse(b, A, 'x.5.x.5.'); b = m.melodie(b, T1 + T2)
    P = 'F:4 C:4 G:4 C:4 F:4 C:4 D:4 G:4'
    m.batterie(b, 8, ROCK); m.puissance(b, P, 'x.xxx.xx', 90); m.basse(b, P); m.nappe(b, P, 'cuivres', 5, 80, 'x.....x.')
    b = m.melodie(b, 'A4 C5 A4 F4 G4:2 E4:2 F4 D4 B3 D4 E4:2 C4:2 A4 C5 A4 F4 G4:2 E4:2 F#4 A4 F#4 D4 G4:4')
    m.batterie(b, 8, VITE); m.puissance(b, A, '.x.x.x.x', 92); m.basse(b, A); m.nappe(b, A, 'cuivres', 5, 84, '.x.x.x.x'); b = m.melodie(b, T1 + T2, oct=1)
    m.puissance(b, 'C:4', 'L.......', 108); m.basse(b, 'C:4', 'L.......'); m.nappe(b, 'C:4', 'cuivres', v=90); m.n('bat', 49, b, 1, 108); m.n('bat', 36, b, 1, 108); m.melodie(b, 'C6:4')
    mixer('6-cancan', m, 9)

def roi():
    c = lambda s: ' '.join(x if ':' in x else x + ':.5' for x in s.split()) + ' '
    T1 = c('A3 B3 C4 D4 E4 C4 E4:1 D#4 B3 D#4:1 D4 Bb3 D4:1 A3 B3 C4 D4 E4 C4 E4 A4 G4 E4 C4 E4 G4:2')
    T1b = c('A3 B3 C4 D4 E4 C4 E4:1 D#4 B3 D#4:1 D4 Bb3 D4:1 A3 B3 C4 D4 E4 C4 E4 A4 G4 E4 C4 E4 A4:2')
    T2 = c('E4 F#4 G#4 A4 B4 G#4 B4:1 C5 G#4 C5:1 B4 G#4 B4:1 E4 F#4 G#4 A4 B4 G#4 B4:1 C5 G#4 C5:1 B4:2')
    A1 = 'Am:4 B:2 Bb:2 Am:4 C:4 '; A1b = 'Am:4 B:2 Bb:2 Am:4 C:2 Am:2 '; A2 = 'E:4 E:4 E:4 E:4 '
    m = Morceau(96, (24, 88, 164)); b = 4
    for i in range(4): m.n('bat', 42, i, .2, 60)
    m.basse(0, 'Am:4', 'x...5...', 84)
    m.basse(b, A1 + A1b, 'x.5.x.5.', 84); m.batterie(b, 8, dict(h='x...x...x...x...', k='x.......x.......'), v=70); m.nappe(b, A1 + A1b, 'nappe', 4, 60, 'x...x...'); b = m.melodie(b, T1 + T1b, 84)
    m.batterie(b, 4, ROCK, v=86); m.puissance(b, A2, '--------', 84); m.basse(b, A2, 'x.5.x.5.'); b = m.melodie(b, T2, 96)
    m.batterie(b, 4, ROCK, v=94); m.puissance(b, A1, '--------', 96); m.basse(b, A1); m.nappe(b, A1, 'nappe', 5, 70, 'x.x.x.x.'); b = m.melodie(b, T1, 100)
    m.batterie(b, 4, DUR, v=104); m.puissance(b, A1b, 'x-xxx-xx', 104); m.basse(b, A1b); m.nappe(b, A1b, 'choeur', 5, 86); b = m.melodie(b, T1b, 108, 1)
    m.batterie(b, 4, VITE, v=108); m.puissance(b, A2, 'xxxxxxxx', 108); m.basse(b, A2); m.nappe(b, A2, 'choeur', 5, 90); b = m.melodie(b, T2, 110, 0)
    m.batterie(b, 4, VITE, v=112); m.puissance(b, A1b, 'xxxxxxxx', 112); m.basse(b, A1b); m.nappe(b, A1b, 'choeur', 5, 94); m.nappe(b, A1b, 'cuivres', 5, 90, 'x.x.x.x.'); b = m.melodie(b, T1b, 112, 1)
    for i in (0, 2, 4):                                              # les trois coups de la fin
        m.puissance(b + i, 'A:1', 'x.', 115); m.basse(b + i, 'A:1', 'x.', 112); m.n('bat', 49, b + i, 1, 115); m.n('bat', 36, b + i, 1, 115); m.melodie(b + i, 'A4:1')
    b += 6; m.puissance(b, 'A:4', 'L.......', 115); m.basse(b, 'A:4', 'L.......', 112); m.nappe(b, 'Am:4', 'choeur', 5, 94); m.n('bat', 49, b, 1, 118); m.n('bat', 36, b, 1, 118); m.melodie(b, 'A5:4')
    mixer('7-roi-de-la-montagne', m, 10)

def alma():
    m = Morceau(126, swing=.64); b = m.baguettes()
    B = 'A:4 A:4 A:4 A:4 D:4 D:4 A:4 A:4 E:4 D:4 A:4 E:4'
    R = lambda r: r
    q1 = 'A4:.5 C5:.5 D5 E5 D5:.5 C5:.5 A4:2 r:2 '; q2 = 'A4:.5 C5:.5 D5 E5 G5:.5 E5:.5 D5:2 r:2 '
    q3 = 'D5:.5 F5:.5 G5 A5 G5:.5 F5:.5 D5:2 r:2 '; q4 = 'E5 E5 G5:.5 E5:.5 D5 D5 D5 F5:.5 D5:.5 C5 A4:.5 C5:.5 A4 G4 A4 E4:2 r:2 '
    S = dict(k='x.....x.x.....x.', s='....X.......X...', h='x.x.x.x.x.x.x.x.')
    m.batterie(b, 4, S); m.puissance(b, 'A:16', 'x.x.x.xx', 100); m.basse(b, 'A:16', 'x.35x.65'); b += 16
    m.batterie(b, 12, S); m.puissance(b, B, 'x.x.x.x.', 84); m.basse(b, B, 'x356x653'); b = m.melodie(b, q1 + q2 + q3 + q1 + q4)
    m.batterie(b, 12, S); m.puissance(b, B, 'x.x.x.xx', 96); m.basse(b, B, 'x3568653'); m.nappe(b, B, 'orgue', 5, 78, '.x..x...')
    b = m.melodie(b, 'E5:.5 G5:.5 A5 G5 E5 A5:3 r:1 E5:.5 G5:.5 A5 C6 A5 G5:2 E5:2 F5:.5 G5:.5 A5 G5 F5 D5:3 r:1 A4:.5 C5:.5 D5 E5 G5 A5:2 r:2 B5:.5 B5:.5 G5 E5 B5 A5:.5 A5:.5 F5 D5 A5 G5:.5 E5:.5 D5 C5 E5 A4:4')
    m.puissance(b, 'A:4', 'L.......', 108); m.basse(b, 'A:4', 'L.......'); m.n('bat', 49, b, 1, 108); m.n('bat', 36, b, 1, 108); m.melodie(b, 'A5:4')
    mixer('8-le-rock-d-alma', m, 9)

T = dict(frere=frere, etoile=etoile, clair=clair, vent=vent, joie=joie, cancan=cancan, roi=roi, alma=alma)
for k in sys.argv[1:] or T: T[k]()
