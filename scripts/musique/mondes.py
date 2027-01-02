#!/usr/bin/env python3
"""
Fabrique la musique de chaque monde en 3D (content/musique/<monde>.mp3).

Airs inventés ici, donc aucun droit d'auteur. Instruments : banque de sons FluidR3 GM (licence MIT).
Mode d'emploi :  apt install fluidsynth fluid-soundfont-gm ffmpeg ; pip install numpy mido ; puis
    python3 scripts/musique/mondes.py            toutes les musiques
    python3 scripts/musique/mondes.py plage ski  seulement celles-là

La boucle est sans coupure, comme dans generer.py : la fin des dernières notes est repliée sur le début.
Reporter les durées affichées dans DUREES (src/ui/musique.ts). Chaque morceau signale aussi ses notes
longues qui frottent avec l'accord.
"""
import os
import subprocess
import sys
import tempfile

import mido
import numpy as np

import generer
from generer import SR, bruit, midi

SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
QUEUE = 4  # secondes calculées après la fin, repliées sur le début
DECALAGE = .1  # pour qu'une note puisse partir un peu avant le premier temps
ACCORDS = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), '6': (0, 4, 7, 9)}
# Numéros General MIDI
CELESTA, GLOCK, VIBRA, MARIMBA, XYLO = 8, 9, 11, 12, 13
ACCORDEON, HARMONICA, NYLON, FOLK = 21, 22, 24, 25
CONTREBASSE, VIOLON, PIZZ, HARPE, CORDES = 32, 40, 45, 46, 48
TUBA, COR, HAUTBOIS, BASSON, CLARINETTE, FLUTE, FLUTE_A_BEC, SIFFLET = 58, 60, 68, 70, 71, 73, 74, 78
BANJO, VIOLON_FOLK, TAMBOUR_ACIER = 105, 110, 114
# Percussions
CAISSE, BAGUETTE, CLAIRE, MAINS, CHARLEY = 36, 37, 38, 39, 42
TAMBOURIN, CONGA_MUETTE, CONGA, CONGA_GRAVE, MARACAS, CLAVES, BLOC_AIGU, BLOC_GRAVE, TRIANGLE, GRELOTS = 54, 62, 63, 64, 70, 75, 76, 77, 81, 83


def lire_accord(nom):
    r = nom[:2] if nom[1:2] in ('#', 'b') else nom[0]
    return midi(r + '0') % 12, ACCORDS[nom[len(r):]]


class Air:
    def __init__(self, nom, tempo, mesures, mesure=4, swing=0.0, graine=1):
        self.nom, self.noire, self.mesure, self.swing = nom, 60 / tempo, mesure, swing
        self.mesures = mesures
        self.duree = mesures * mesure * self.noire
        self.notes, self.pistes, self.grille = [], {}, []
        self.hasard = np.random.default_rng(graine)

    def piste(self, programme, pan=0, vol=100):
        """Réserve un instrument. pan de -1 (gauche) à 1 (droite)."""
        canal = [c for c in range(16) if c != 9][len(self.pistes)]
        self.pistes[canal] = (programme, int(64 + pan * 50), vol)
        return canal

    def note(self, canal, m, t, d, v):
        if self.swing and abs(t % 1 - .5) < .01:
            t, d = t + self.swing, max(.1, d - self.swing)
        jeu = self.hasard.normal(0, .005)
        self.notes.append((canal, m, t * self.noire + jeu, d * self.noire, int(np.clip(v + self.hasard.normal(0, 3), 1, 127))))

    def accords(self, texte, debut=0):
        """'C F:2 G:2' : un accord par mesure, sauf durée indiquée. Rend [(temps, durée, fondamentale, écarts)]."""
        suite, t = [], debut * self.mesure
        for mot in texte.split():
            a, _, d = mot.partition(':')
            d = float(d or self.mesure)
            suite.append((t, d, *lire_accord(a)))
            t += d
        assert t % self.mesure == 0
        self.grille += suite
        return suite

    def melodie(self, canal, texte, debut, v, octave=0, tenue=.93):
        t = debut * self.mesure
        for i, mesure in enumerate(texte.split('|')):
            t0 = t
            for mot in mesure.split():
                n, d = mot.split(':')
                d = float(d)
                if n != 'r':
                    appui = 7 if t == t0 else 0
                    self.note(canal, midi(n) + 12 * octave, t, d * tenue, v + appui)
                    self.verifier(n, t, d)
                t += d
            assert abs(t - t0 - self.mesure) < 1e-6, f'{self.nom}, mesure {debut + i + 1} fausse : {mesure}'

    def verifier(self, n, t, d):
        for a, da, r, ecarts in self.grille:
            if a <= t < a + da and d >= 1.5 * self.mesure / 4 and (midi(n) - r) % 12 not in ecarts:
                print(f'  {self.nom} : {n} ({d} temps) hors de l’accord, mesure {int(t // self.mesure) + 1}')

    def rangees(self, r, ecarts, bas):
        return sorted(bas + (r + e - bas) % 12 for e in ecarts)

    def plaquer(self, canal, suite, coups, bas, v, d=.4, gratte=0.0):
        """Joue l'accord à chaque coup (temps dans la mesure, force de 0 à 1)."""
        for t, da, r, e in suite:
            for b, f in coups:
                if b < da:
                    for k, n in enumerate(self.rangees(r, e, bas)):
                        self.note(canal, n, t + b + k * gratte, min(d, da - b), v * f)

    def arpege(self, canal, suite, motif, bas, v, pas=.5, d=1.0):
        """motif : rang de la note dans l'accord à chaque pas ('.' = rien)."""
        for t, da, r, e in suite:
            ns = self.rangees(r, e[:3], bas)
            ns += [n + 12 for n in ns]
            for j in range(int(da / pas)):
                c = motif[j % len(motif)]
                if c != '.':
                    self.note(canal, ns[int(c)], t + j * pas, d, v)

    def basse(self, canal, suite, coups, v, bas=36, d=.9):
        """coups : (temps, écart depuis la fondamentale)."""
        for t, da, r, _ in suite:
            for b, q in coups:
                if b < da:
                    self.note(canal, bas + (r - bas) % 12 + q, t + b, min(d, da - b), v)

    def frapper(self, son, debut, mesures, motif, v):
        """motif : une mesure, 'X' fort, 'x' normal, '-' léger, '.' rien."""
        pas = self.mesure / len(motif)
        for m in range(debut, debut + mesures):
            for j, c in enumerate(motif):
                if c != '.':
                    self.note(9, son, m * self.mesure + j * pas, .2, v * {'X': 1.2, 'x': 1, '-': .6}[c])

    def rendre(self, reverb=.9, part=.16):
        f = mido.MidiFile(ticks_per_beat=500)
        tr = mido.MidiTrack()
        f.tracks.append(tr)
        ev = []  # un tick = une milliseconde (tempo de 500 000 µs)
        for c, (prog, pan, vol) in self.pistes.items():
            ev.append((0, 0, mido.Message('program_change', program=prog, channel=c)))
            ev.append((0, 0, mido.Message('control_change', control=10, value=pan, channel=c)))
            ev.append((0, 0, mido.Message('control_change', control=7, value=vol, channel=c)))
        for c, m, t, d, v in self.notes:
            a = max(0, round((t + DECALAGE) * 1000))
            ev.append((a, 2, mido.Message('note_on', note=int(m), velocity=v, channel=c)))
            ev.append((a + max(30, round(d * 1000)), 1, mido.Message('note_off', note=int(m), channel=c)))
        ev.sort(key=lambda e: e[:2])
        avant = 0
        for t, _, msg in ev:
            tr.append(msg.copy(time=t - avant))
            avant = t
        tr.append(mido.MetaMessage('end_of_track', time=QUEUE * 1000))
        with tempfile.TemporaryDirectory() as d:
            f.save(d + '/a.mid')
            subprocess.run(['fluidsynth', '-ni', '-g', '0.4', '-R', '0', '-C', '0', '-r', str(SR), '-T', 'raw', '-O', 'float', '-F', d + '/a.raw', SF, d + '/a.mid'], check=True, capture_output=True)
            x = np.fromfile(d + '/a.raw', dtype=np.float32).reshape(-1, 2).astype(float)
        n = round(self.duree * SR)
        y = np.zeros((n, 2))
        for i in range(0, len(x), n):
            bout = x[i:i + n]
            y[:len(bout)] += bout
        y = np.roll(y, -round(DECALAGE * SR), axis=0)
        # Réverbération calculée « en rond », et très grave retiré (inutile sur un iPad).
        k = int(reverb * 2 * SR)
        t = np.arange(k) / SR
        s = np.fft.rfft(y, axis=0)
        freq = np.fft.rfftfreq(n, 1 / SR)
        for c in (0, 1):
            ir = np.zeros(n)
            ir[:k] = bruit(k / SR, 250, 4500)[:k] * np.exp(-t * 6.9 / (reverb * 2)) * np.minimum(t / .012, 1)
            ir /= np.sqrt((ir ** 2).sum())
            s[:, c] *= 1 + part * np.fft.rfft(ir)
        s *= (1 / (1 + (50 / np.maximum(freq, 1)) ** 4))[:, None]
        y = np.fft.irfft(s, n, axis=0)
        return y / np.abs(y).max() * .8


# ---------- Un air par monde ----------

def appartement():
    """Chez nous : guitare douce et vibraphone, tranquille et tendre."""
    m = Air('appartement', 88, 24)
    gui, vib, cla, bas, cor, glo = (m.piste(*p) for p in ((NYLON, -.35, 92), (VIBRA, .2, 118), (CLARINETTE, .15, 78), (CONTREBASSE, 0, 88), (CORDES, .3, 52), (GLOCK, .4, 50)))
    a = m.accords('G Em C D G Em Am:2 D:2 G')
    b = m.accords('C G Am Em C G Am D', 8)
    c = m.accords('G Em C D G Em Am:2 D:2 G', 16)
    m.arpege(gui, a + b + c, '02345432', 50, 62, d=1.4)
    m.basse(bas, a + b + c, ((0, 0), (2.5, 0)), 66, 31, 1.9)
    m.plaquer(cor, b + c, ((0, 1),), 55, 48, 3.9)
    air = 'D5:1 B4:.5 D5:.5 G5:2 | G5:.5 F#5:.5 E5:1 B4:2 | C5:1 E5:.5 G5:.5 E5:2 | D5:1.5 E5:.5 A4:2 | D5:1 B4:.5 D5:.5 G5:1.5 A5:.5 | B5:1 G5:1 E5:2 | C5:.5 E5:.5 A5:1 F#5:1 D5:1 | G5:3 r:1'
    m.melodie(vib, air, 0, 84)
    m.melodie(cla, 'E5:1.5 D5:.5 C5:1 E5:1 | D5:2 B4:2 | C5:1.5 B4:.5 A4:1 C5:1 | B4:3 r:1 | E5:1.5 F#5:.5 G5:1 E5:1 | D5:1 G5:1 B5:2 | A5:1 G5:.5 E5:.5 C5:1 E5:1 | D5:3 r:1', 8, 76)
    m.melodie(vib, air, 16, 84)
    m.melodie(glo, air, 16, 52)
    m.frapper(MARACAS, 8, 16, '-.x.-.x.', 26)
    return m


def ecole():
    """L'école : flûte à bec et xylophone, une comptine de cour de récréation."""
    m = Air('ecole', 120, 32, swing=.08)
    fl, xy, piz, tub, cla = (m.piste(*p) for p in ((FLUTE_A_BEC, .1, 84), (XYLO, .35, 122), (PIZZ, -.35, 92), (TUBA, 0, 70), (CLARINETTE, -.1, 84)))
    un, deux = 'C C F C Dm G C G', 'C C F C Dm G C:2 G:2 C'
    s = m.accords(un) + m.accords(deux, 8) + m.accords('F C G C F C D G', 16) + m.accords(deux, 24)
    m.basse(tub, s, ((0, 0), (2, -5)), 66, 36, .8)
    m.plaquer(piz, s, ((1, 1), (3, .9)), 60, 66, .3)
    debut = 'G5:.5 E5:.5 C5:.5 E5:.5 G5:1 G5:1 | A5:.5 G5:.5 E5:1 G5:2 | A5:.5 F5:.5 A5:.5 C6:.5 A5:1 F5:1 | G5:1 E5:1 C5:2 | D5:.5 F5:.5 A5:1 F5:1 D5:1 | G5:.5 F5:.5 D5:.5 B4:.5 G4:2 |'
    fin = 'C5:.5 E5:.5 G5:.5 E5:.5 D5:1 B4:1 | C5:2 r:2'
    m.melodie(fl, debut + 'C5:.5 E5:.5 G5:.5 E5:.5 C6:1 G5:1 | D5:1 B4:1 G4:1 r:1', 0, 82)
    m.melodie(xy, debut + fin, 8, 104)
    m.melodie(cla, 'A5:1 C6:1 A5:1 F5:1 | G5:1.5 E5:.5 C5:2 | B4:.5 D5:.5 G5:1 D5:1 B4:1 | C5:1 E5:1 G5:2 | A5:.5 A5:.5 C6:1 A5:.5 F5:.5 A5:1 | G5:1 E5:1 C5:1 E5:1 | F#5:.5 E5:.5 D5:1 F#5:1 A5:1 | G5:2 r:2', 16, 82, -1)
    m.melodie(xy, 'r:3 C6:.5 A5:.5 | r:3 G5:.5 E5:.5 | r:3 D6:.5 B5:.5 | r:3 G5:.5 C6:.5 | r:3 C6:.5 A5:.5 | r:3 G5:.5 E5:.5 | r:3 A5:.5 F#5:.5 | r:2 B5:.5 A5:.5 G5:.5 D5:.5', 16, 46)
    m.melodie(fl, debut + fin, 24, 82)
    m.melodie(xy, debut + fin, 24, 56)
    m.frapper(TAMBOURIN, 8, 24, '..x...x.', 40)
    m.frapper(MAINS, 24, 8, '..x...x.', 42)
    m.frapper(BLOC_AIGU, 16, 8, 'x..x..x.', 36)
    return m


def parc():
    """Le parc : une valse légère à la flûte et à la harpe, comme au manège."""
    m = Air('parc', 138, 48, 3)
    flu, hau, har, piz, bas, cor, glo = (m.piste(*p) for p in ((FLUTE, .1, 72), (HAUTBOIS, -.15, 78), (HARPE, .35, 84), (PIZZ, -.35, 82), (CONTREBASSE, 0, 84), (CORDES, -.2, 50), (GLOCK, .4, 56)))
    ga = 'F F Bb F Dm Gm C C F F Bb F Gm C F F'
    a = m.accords(ga)
    b = m.accords('Bb C Am Dm Gm C7 F F7 Bb C Am D7 Gm C7 F C7', 16)
    c = m.accords(ga, 32)
    s = a + b + c
    m.basse(bas, s, ((0, 0),), 70, 36, 1.2)
    m.plaquer(piz, a + c, ((1, 1), (2, .85)), 57, 60, .3)
    m.arpege(har, b, '012321', 53, 62, d=1.5)
    m.arpege(har, c, '012321', 53, 50, d=1.5)
    m.plaquer(cor, b + c, ((0, 1),), 55, 46, 2.9)
    air = 'C5:1 F5:1 A5:1 | C6:2 A5:1 | Bb5:1 D6:1 Bb5:1 | A5:3 | D5:1 F5:1 A5:1 | G5:2 Bb5:1 | A5:1 G5:1 E5:1 | C5:3 | C5:1 F5:1 A5:1 | C6:2 F5:1 | D5:1 F5:1 Bb5:1 | A5:2 F5:1 | Bb5:1 A5:1 G5:1 | E5:1 G5:1 C6:1 | F5:3 |'
    m.melodie(flu, air + 'r:1 A5:1 C6:1', 0, 82)
    m.melodie(hau, 'D5:2 Bb4:1 | C5:2 G4:1 | E4:1 A4:1 C5:1 | A4:3 | Bb4:2 G4:1 | E4:1 G4:1 Bb4:1 | A4:3 | C5:1 A4:1 F4:1 | D5:2 F5:1 | E5:2 C5:1 | C5:1 A4:1 E4:1 | F#4:1 A4:1 D5:1 | Bb4:2 D5:1 | C5:1 Bb4:1 G4:1 | F4:3 | r:3', 16, 78)
    m.melodie(flu, air + 'r:3', 32, 82)
    m.melodie(glo, air + 'r:3', 32, 52)
    m.frapper(TRIANGLE, 16, 32, 'x..', 24)
    return m


def poneys():
    """Le centre équestre : banjo, violon de campagne et petits sabots au trot."""
    m = Air('poneys', 116, 32, swing=.1)
    ban, vio, har, gui, bas = (m.piste(*p) for p in ((BANJO, -.4, 74), (VIOLON_FOLK, .15, 98), (HARMONICA, .1, 92), (FOLK, .4, 80), (CONTREBASSE, 0, 92)))
    a = m.accords('D D G D D Bm A A D D G D G A D D')
    b = m.accords('G D G D G D E A', 16)
    c = m.accords('D D G D G A D D', 24)
    s = a + b + c
    m.arpege(ban, s, '02413024', 57, 58, d=.45)
    m.plaquer(gui, s, ((1, 1), (3, 1)), 54, 62, .35, .012)
    m.basse(bas, s, ((0, 0), (2, -5)), 76, 38, .9)
    fin = 'F#5:.5 A5:.5 F#5:.5 E5:.5 D5:1 A4:1 | D5:.5 E5:.5 F#5:1 A5:2 | B5:.5 A5:.5 G5:.5 B5:.5 D6:1 B5:1 | A5:2 F#5:2 | G5:.5 F#5:.5 G5:.5 A5:.5 B5:1 G5:1 | A5:.5 G5:.5 E5:.5 C#5:.5 E5:1 A4:1 | D5:2 F#5:1 D5:1 | D5:2 r:2'
    m.melodie(vio, 'F#5:.5 A5:.5 F#5:.5 E5:.5 D5:1 A4:1 | D5:.5 E5:.5 F#5:1 A5:2 | B5:.5 A5:.5 G5:.5 B5:.5 D6:1 B5:1 | A5:3 r:1 | F#5:.5 A5:.5 F#5:.5 E5:.5 D5:1 A4:1 | B4:.5 D5:.5 F#5:1 D5:2 | C#5:.5 E5:.5 A5:1 E5:1 C#5:1 | E5:3 r:1 |' + fin, 0, 74)
    m.melodie(har, 'B4:1 D5:1 G5:2 | F#5:1.5 E5:.5 D5:2 | B4:1 D5:1 G5:1 B5:1 | A5:3 r:1 | B5:1.5 A5:.5 G5:2 | A5:1.5 F#5:.5 D5:2 | E5:.5 F#5:.5 G#5:1 B5:1 G#5:1 | A5:3 r:1', 16, 74)
    m.melodie(vio, fin, 24, 74)
    m.melodie(har, fin, 24, 52, -1)
    # Le trot : clip, clop.
    m.frapper(BLOC_AIGU, 0, 32, 'x.-.x.-.', 40)
    m.frapper(BLOC_GRAVE, 0, 32, '.x.-.x.-', 34)
    m.frapper(TAMBOURIN, 8, 24, '..x...x.', 34)
    return m


def plage():
    """La plage d'Antibes : tambours d'acier, marimba et maracas, au soleil."""
    m = Air('plage', 112, 32)
    aci, mar, uku, bas, flu = (m.piste(*p) for p in ((TAMBOUR_ACIER, .1, 118), (MARIMBA, -.35, 84), (NYLON, .4, 84), (CONTREBASSE, 0, 96), (FLUTE, -.1, 76)))
    un, deux = 'C F G C Am F G G', 'C F G C F G C C'
    s = m.accords(un) + m.accords(deux, 8) + m.accords('F C G Am F C D G', 16) + m.accords(deux, 24)
    m.plaquer(uku, s, ((0, .8), (1, 1), (1.5, .6), (2.5, .9), (3, 1), (3.5, .6)), 64, 58, .35, .014)
    m.arpege(mar, s, '0.2.31.2', 55, 60, d=.5)
    m.basse(bas, s, ((0, 0), (1.5, 7), (2, 0), (3, 7)), 76, 33, .6)
    debut = 'G5:1.5 E5:.5 G5:1 C6:1 | A5:1.5 F5:.5 A5:2 | B5:1.5 A5:.5 G5:1 D5:1 | E5:3 r:1 |'
    fin = debut + 'A5:1 C6:.5 A5:.5 F5:1 A5:1 | G5:1.5 B5:.5 D6:1 B5:1 | C6:2.5 G5:.5 E5:1 | C5:2 r:2'
    m.melodie(aci, debut + 'C5:1.5 E5:.5 A5:1 E5:1 | F5:1.5 A5:.5 C6:2 | B5:1.5 G5:.5 D5:1 G5:1 | G5:3 r:1 |' + fin, 0, 82)
    m.melodie(flu, 'C6:1.5 A5:.5 F5:2 | E5:1 G5:1 C6:2 | B5:1.5 G5:.5 D5:2 | C5:1 E5:1 A5:2 | A5:1.5 C6:.5 A5:1 F5:1 | G5:1.5 E5:.5 C5:2 | F#5:1 A5:1 D6:1 A5:1 | B5:2 G5:1 r:1', 16, 78)
    m.melodie(aci, fin, 24, 82)
    m.melodie(flu, fin, 24, 56)
    m.frapper(MARACAS, 0, 32, 'x-x-x-x-', 34)
    m.frapper(CONGA, 8, 24, '...x..x.', 48)
    m.frapper(CONGA_GRAVE, 8, 24, 'x....x..', 44)
    m.frapper(CLAVES, 16, 16, 'x..x..x...x.x...', 26)
    return m


def rue():
    """La rue de Paris : accordéon et guitares qui swinguent, le violon répond."""
    m = Air('rue', 152, 40, swing=.14)
    acc, vio, ga, gb, bas = (m.piste(*p) for p in ((ACCORDEON, .1, 98), (VIOLON, -.15, 108), (FOLK, -.45, 84), (NYLON, .45, 84), (CONTREBASSE, 0, 100)))
    un, deux, pont = 'C6 A7 Dm G7 C6 A7 D7 G7', 'C6 A7 Dm G7 Dm G7 C6 C6', 'Am E7 Am E7 F C6 D7 G7'
    s = m.accords(un) + m.accords(deux, 8) + m.accords(pont, 16) + m.accords(un, 24) + m.accords(deux, 32)
    for g in (ga, gb):
        m.plaquer(g, s, ((0, .7), (1, 1), (2, .7), (3, 1)), 55, 66, .24, .01)
    m.basse(bas, s, ((0, 0), (2, 7)), 82, 31, .9)
    tete = 'E5:1 G5:.5 A5:.5 G5:1 E5:1 | C#5:1.5 E5:.5 A5:2 | F5:1 A5:.5 D6:.5 A5:1 F5:1 | D5:1.5 F5:.5 B5:2 |'
    a1 = tete + 'C6:1 B5:.5 C6:.5 G5:1 E5:1 | C#5:.5 E5:.5 G5:.5 A5:.5 G5:1 E5:1 | F#5:1 A5:1 D5:1 F#5:1 | G5:3 r:1'
    a2 = tete + 'F5:.5 A5:.5 D6:1 C6:1 A5:1 | B5:.5 A5:.5 G5:.5 F5:.5 D5:1 B4:1 | C5:2.5 E5:.5 G5:1 | C6:2 r:2'
    m.melodie(acc, a1 + '|' + a2, 0, 80)
    m.melodie(vio, 'A5:2 C6:1 A5:1 | G#5:1.5 B5:.5 E5:2 | A5:1 C6:1 E6:1 C6:1 | B5:3 r:1 | A5:1.5 C6:.5 A5:1 F5:1 | G5:1.5 E5:.5 C5:2 | F#5:.5 A5:.5 C6:1 A5:1 F#5:1 | G5:3 r:1', 16, 78)
    m.plaquer(acc, [x for x in s if 16 * 4 <= x[0] < 24 * 4], ((0, 1),), 60, 46, 3.6)
    m.melodie(vio, a1, 24, 78)
    m.melodie(acc, a2, 32, 80)
    m.melodie(vio, a2, 32, 56, -1)
    m.frapper(CHARLEY, 8, 32, '..x...x.', 34)
    return m


def ski():
    """Les vacances au ski : célesta, grelots et cor, il neige doucement."""
    m = Air('ski', 126, 32)
    cel, glo, piz, cor, vio, bas = (m.piste(*p) for p in ((CELESTA, .15, 86), (GLOCK, .35, 50), (PIZZ, -.35, 86), (COR, -.1, 72), (CORDES, .2, 54), (CONTREBASSE, 0, 86)))
    un, deux = 'G Em C D G Bm C D', 'G Em C D C D G G'
    s1 = m.accords(un) + m.accords(deux, 8)
    s2 = m.accords('Em C G D Em C Am D', 16)
    s3 = m.accords(deux, 24)
    m.arpege(piz, s1 + s3, '02413142', 55, 58, d=.3)
    m.arpege(piz, s2, '0.2.3.2.', 55, 56, d=.3)
    m.basse(bas, s1 + s2 + s3, ((0, 0), (2, 0)), 68, 31, 1.2)
    m.plaquer(vio, s2 + s3, ((0, 1),), 55, 50, 3.9)
    debut = 'D5:1 G5:.5 A5:.5 B5:1 D6:1 | B5:2 G5:2 | E5:.5 G5:.5 C6:1 B5:1 G5:1 | A5:3 r:1 |'
    fin = debut + 'E5:1 G5:1 C6:1 E6:1 | D6:1 C6:.5 A5:.5 F#5:1 A5:1 | G5:3 r:1 | r:2 D5:.5 G5:.5 B5:.5 D6:.5'
    air = debut + 'D5:1 G5:.5 A5:.5 B5:1 D6:1 | D6:.5 B5:.5 F#5:1 B5:2 | C6:1 B5:.5 A5:.5 G5:1 E5:1 | F#5:2 D5:2 |' + fin
    m.melodie(cel, air, 0, 88)
    m.melodie(cor, 'E5:2 G5:2 | C6:3 B5:1 | B5:2 D5:2 | F#5:1 A5:3 | G5:2 B5:2 | E6:2 C6:2 | A5:1 C6:1 E6:1 C6:1 | D6:3 r:1', 16, 74, -1)
    m.melodie(cel, 'r:2 B5:1 E6:1 | r:2 G5:1 C6:1 | r:2 B5:1 D6:1 | r:2 F#5:1 D6:1 | r:2 B5:1 E6:1 | r:2 G5:1 C6:1 | r:4 | D6:.5 C6:.5 A5:.5 F#5:.5 D5:1 r:1', 16, 62)
    m.melodie(cel, fin, 24, 88)
    m.melodie(glo, fin, 24, 54)
    m.frapper(GRELOTS, 0, 32, 'x-X-x-X-', 38)
    return m


def dieppe():
    """Dieppe : une gigue de marins, petite flûte, accordéon du port et la guitare de Papi."""
    m = Air('dieppe', 324, 48, 6)
    flu, acc, vio, gui, bas = (m.piste(*p) for p in ((FLUTE, .15, 84), (ACCORDEON, -.25, 66), (VIOLON_FOLK, .25, 108), (FOLK, -.4, 90), (CONTREBASSE, 0, 92)))
    ga = 'G G C G Em C D D G G C G C D G G'
    a = m.accords(ga)
    b = m.accords('Em Em D D C G Am D Em Em D D C G Am:3 D:3 G', 16)
    c = m.accords(ga, 32)
    s = a + b + c
    m.plaquer(gui, s, ((0, 1), (2, .6), (3, .9), (5, .6)), 55, 62, .9, .03)
    m.basse(bas, s, ((0, 0), (3, 7)), 76, 31, 2)
    m.plaquer(acc, a[8:] + b, ((0, 1),), 55, 44, 5.6)
    tete = 'D5:2 G5:1 G5:1 A5:1 B5:1 | D6:3 B5:2 G5:1 | E5:2 G5:1 C6:1 B5:1 G5:1 | B5:3 D5:3 |'
    air = tete + 'E5:2 G5:1 B5:2 G5:1 | E5:1 F#5:1 G5:1 C6:2 G5:1 | A5:2 F#5:1 D5:1 E5:1 F#5:1 | A5:3 r:3 |' + tete + 'C6:2 B5:1 G5:2 E5:1 | F#5:1 G5:1 A5:1 D5:2 F#5:1 | G5:3 B5:2 A5:1 | G5:3 r:3'
    pont = 'B5:2 B5:1 E5:2 G5:1 | B5:1 A5:1 G5:1 E5:3 | A5:2 A5:1 D5:2 F#5:1 | A5:1 G5:1 F#5:1 D5:3 | E5:2 G5:1 C6:2 E6:1 | D6:3 B5:3 |'
    m.melodie(flu, air, 0, 82)
    m.melodie(vio, pont + 'C6:1 B5:1 A5:1 E5:2 A5:1 | F#5:3 A5:3 |' + pont + 'C6:1 B5:1 A5:1 F#5:2 A5:1 | G5:3 r:3', 16, 76)
    m.melodie(acc, air, 32, 78)
    m.melodie(flu, air, 32, 74)
    m.frapper(CONGA_GRAVE, 8, 40, 'x..x..', 46)
    m.frapper(CONGA_MUETTE, 8, 40, '..-..-', 40)
    m.frapper(TAMBOURIN, 16, 32, '...x..', 32)
    return m


def velo():
    """Sur le vélo de Papa, puis dans le train : on siffle en roulant."""
    m = Air('velo', 126, 32, swing=.07)
    sif, gui, uku, bas, glo = (m.piste(*p) for p in ((SIFFLET, .05, 72), (FOLK, -.4, 90), (NYLON, .4, 84), (CONTREBASSE, 0, 96), (GLOCK, .25, 118)))
    un, deux = 'A D A E F#m D E E', 'A D A E D E A A'
    s = m.accords(un) + m.accords(deux, 8) + m.accords('D A Bm F#m D A E E', 16) + m.accords(deux, 24)
    m.plaquer(gui, s, ((0, 1), (1, .8), (1.5, .6), (2, .9), (3, .8), (3.5, .6)), 52, 60, .42, .014)
    m.arpege(uku, s, '.3.4.5.4', 57, 58, d=.45)
    m.basse(bas, s, ((0, 0), (1.5, 0), (2, 7), (3, 0)), 76, 33, .7)
    debut = 'C#5:.5 E5:.5 A5:1 A5:.5 B5:.5 C#6:1 | B5:.5 A5:.5 F#5:1 A5:2 | C#5:.5 E5:.5 A5:1 C#6:1 A5:1 | B5:3 r:1 |'
    fin = debut + 'F#5:.5 A5:.5 D6:1 A5:1 F#5:1 | G#5:.5 A5:.5 B5:1 E5:1 G#5:1 | A5:3 r:1 | r:4'
    m.melodie(sif, debut + 'C#6:1 A5:.5 C#6:.5 F#5:2 | D5:.5 F#5:.5 A5:1 D6:1 A5:1 | G#5:1 B5:1 E5:1 G#5:1 | B5:3 r:1 |' + fin, 0, 76)
    m.melodie(glo, 'D6:1.5 C#6:.5 A5:2 | C#6:1.5 B5:.5 A5:1 E5:1 | D5:1 F#5:1 B5:2 | A5:1.5 C#6:.5 F#5:2 | F#5:1 A5:1 D6:1 A5:1 | C#6:1 A5:1 E5:2 | E5:.5 G#5:.5 B5:1 G#5:1 B5:1 | E5:3 r:1', 16, 88)
    m.melodie(sif, fin, 24, 76)
    m.melodie(glo, fin, 24, 38)
    m.frapper(MARACAS, 0, 32, '-.x.-.x.', 34)
    m.frapper(MAINS, 8, 8, '..x...x.', 36)
    m.frapper(MAINS, 24, 8, '..x...x.', 36)
    m.frapper(TAMBOURIN, 16, 8, '..x...x.', 34)
    return m


AIRS = {f.__name__: f for f in (appartement, ecole, parc, poneys, plage, rue, ski, dieppe, velo)}
generer.MORCEAUX.update({nom: lambda f=f: f().rendre() for nom, f in AIRS.items()})

if __name__ == '__main__':
    for nom in sys.argv[1:] or AIRS:
        generer.ecrire(nom)
