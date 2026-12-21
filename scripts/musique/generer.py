#!/usr/bin/env python3
"""
Fabrique les musiques d'ambiance de l'app (content/musique/*.mp3).

Tout est composé et joué ici par calcul : aucun son extérieur, donc aucun droit d'auteur.
Mode d'emploi :  pip install numpy   (et avoir ffmpeg), puis
    python3 scripts/musique/generer.py            toutes les musiques
    python3 scripts/musique/generer.py dessin     une seule

Boucle sans coupure : le morceau est calculé « en rond » (la fin des notes déborde sur
le début), puis on ajoute MARGE secondes de part et d'autre. L'app boucle à l'intérieur,
entre MARGE et MARGE + durée (voir DUREES dans src/ui/musique.ts, à mettre à jour
avec les durées affichées par ce script si on change un tempo ou un nombre de mesures).
"""
import os
import subprocess
import sys

import numpy as np

SR = 44100
MARGE = 0.5
DOSSIER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'content', 'musique')
DEMI = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
hasard = np.random.default_rng(7)


def midi(nom):
    """'C4' = 60, 'F#5', 'Bb3'…"""
    n = DEMI[nom[0]]
    if nom[1] == '#':
        n += 1
    elif nom[1] == 'b':
        n -= 1
    return n + 12 * (int(nom[-1]) + 1)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


# ---------- Instruments : (fréquence, durée en secondes) -> son mono ----------

def temps(d):
    return np.arange(int(d * SR)) / SR


def bords(x, attaque=0.003, fin=0.03):
    a, f = max(1, int(attaque * SR)), max(1, int(fin * SR))
    x[:a] *= np.linspace(0, 1, a)
    x[-f:] *= np.linspace(1, 0, f)
    return x


def lame(partiels, chute):
    """Lame ou cloche : partiels (rapport, volume, vitesse de chute)."""
    def jouer(f, d):
        t = temps(chute * 3)
        x = sum(v * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k / chute) for r, v, k in partiels if f * r < 15000)
        return bords(x, 0.002, 0.1)
    return jouer


marimba = lame([(1, 1, 3), (3.93, .22, 9), (9.2, .05, 20)], .55)
kalimba = lame([(1, 1, 2.4), (2, .12, 4), (5.4, .10, 14), (8.1, .03, 25)], 1.3)
carillon = lame([(1, 1, 2.6), (2.76, .25, 5), (5.4, .10, 9)], 1.0)


def corde(f, d):
    """Petite guitare douce (ukulélé)."""
    t = temps(1.3)
    x = sum(np.sin(2 * np.pi * f * n * t) * np.exp(-t * (2.2 + 1.5 * n)) * abs(np.sin(n * .9)) / n ** 1.25
            for n in range(1, 9) if f * n < 12000)
    return bords(x, 0.003, 0.1)


def piano_doux(f, d):
    """Piano électrique feutré."""
    t = temps(d + 1.2)
    mod = .9 * np.exp(-t * 3) * np.sin(2 * np.pi * f * t)
    env = np.exp(-t * 1.0)
    x = (np.sin(2 * np.pi * f * t + mod) + .15 * np.sin(4 * np.pi * f * t) * np.exp(-t * 3)) * env
    return bords(x, 0.008, 0.6)


def nappe(f, d):
    """Nappe très douce qui arrive et repart lentement."""
    t = temps(d + 2.5)
    x = np.zeros(len(t))
    for ecart in (-.0025, 0, .0025):
        for n, v in ((1, 1), (2, .28), (3, .10)):
            x += v * np.sin(2 * np.pi * f * n * (1 + ecart) * t + hasard.uniform(0, 6.28))
    return bords(x / 3, 1.6, 2.4)


def flute(f, d):
    """Petit sifflet rond, avec un léger vibrato."""
    t = temps(d + .08)
    vib = .006 * np.minimum(t / .3, 1) * np.sin(2 * np.pi * 5.2 * t) / 5.2 * f
    ph = 2 * np.pi * f * t + 2 * np.pi * vib
    x = np.sin(ph) + .16 * np.sin(2 * ph) + .06 * np.sin(3 * ph)
    return bords(x * (.8 + .2 * np.exp(-t * 6)), .025, .07)


def rigolo(f, d):
    """Synthé de jeu vidéo, arrondi (seulement les premières harmoniques impaires)."""
    t = temps(d * .92 + .05)
    ph = 2 * np.pi * f * t + .03 * np.sin(2 * np.pi * 5.5 * t)
    x = sum(np.sin(n * ph) / n ** 1.35 for n in (1, 3, 5, 7) if f * n < 12000)
    return bords(x * (.55 + .45 * np.exp(-t * 7)), .005, .04)


def basse(f, d):
    t = temps(d * .9 + .06)
    x = np.sin(2 * np.pi * f * t) + .45 * np.sin(4 * np.pi * f * t) * np.exp(-t * 4) + .2 * np.sin(6 * np.pi * f * t) * np.exp(-t * 7)
    return bords(x * np.exp(-t * 1.6), .006, .05)


def pizz(f, d):
    t = temps(.5)
    x = sum(np.sin(2 * np.pi * f * n * t) * np.exp(-t * (7 + 3 * n)) / n for n in range(1, 6))
    return bords(x, .003, .08)


def bruit(d, bas, haut):
    """Bruit filtré entre deux fréquences."""
    n = int(d * SR)
    s = np.fft.rfft(hasard.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    s *= 1 / (1 + (bas / np.maximum(f, 1)) ** 4) / (1 + (f / haut) ** 4)
    x = np.fft.irfft(s, n)
    return x / np.abs(x).max()


def grosse_caisse():
    t = temps(.28)
    return bords(np.sin(2 * np.pi * (48 * t + 95 / 28 * (1 - np.exp(-28 * t)))) * np.exp(-t * 11), .001, .03)


def claquement():
    t = temps(.2)
    return bords(bruit(.2, 900, 5000) * np.exp(-t * 24) + .35 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 28), .001, .03)


def maracas():
    t = temps(.09)
    return bords(bruit(.09, 5000, 11000) * np.exp(-t * 45), .008, .02)


# ---------- La table de mixage, circulaire ----------

class Morceau:
    def __init__(self, tempo, mesures, swing=0.0):
        self.noire = 60 / tempo
        self.temps = mesures * 4
        self.n = round(self.temps * self.noire * SR)
        self.sec = np.zeros((self.n, 2))
        self.echo = np.zeros((self.n, 2))
        self.swing = swing

    def poser(self, x, t, vol, pan=0.0, echo=.2):
        # Swing : les contretemps arrivent un peu en retard.
        if self.swing and abs(t % 1 - .5) < .01:
            t += self.swing
        i = (int(t * self.noire * SR) + np.arange(len(x))) % self.n
        g = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)])
        y = x[:, None] * g * vol
        # Notes plus longues que la boucle : jamais le cas ici, l'addition directe suffit.
        self.sec[i] += y
        self.echo[i] += y * echo

    def note(self, instr, nom, t, d, vol, pan=0.0, echo=.2):
        m = midi(nom) if isinstance(nom, str) else nom
        self.poser(instr(hz(m), d * self.noire), t, vol * hasard.uniform(.9, 1.0), pan, echo)

    def melodie(self, instr, texte, t, vol, pan=0.0, echo=.3, octave=0):
        """'E5:1 -:.5 G5:.5' : note:durée en temps, '-' = silence, '|' = simple repère de mesure."""
        for mot in texte.replace('|', ' | ').split():
            if mot == '|':
                assert abs(t % 4) < 1e-6, f'mesure fausse avant le temps {t} : {texte}'
                continue
            nom, d = mot.split(':')
            d = float(d)
            if nom != '-':
                self.note(instr, midi(nom) + 12 * octave, t, d, vol, pan, echo)
            t += d
        return t

    def finir(self, reverb):
        # Réverbération : bruit qui s'éteint, appliqué « en rond » pour garder la boucle parfaite.
        n = min(self.n, int(reverb * 3 * SR))
        t = np.arange(n) / SR
        sortie = self.sec.copy()
        for c in (0, 1):
            ir = np.zeros(self.n)
            ir[:n] = bruit(n / SR, 200, 4500) * np.exp(-t * 6.9 / (reverb * 2)) * np.minimum(t / .015, 1)
            ir /= np.sqrt((ir ** 2).sum())
            sortie[:, c] += np.fft.irfft(np.fft.rfft(self.echo[:, c]) * np.fft.rfft(ir), self.n)
        # On retire le très grave, inutile sur un iPad.
        s = np.fft.rfft(sortie, axis=0)
        f = np.fft.rfftfreq(self.n, 1 / SR)
        s *= (1 / (1 + (45 / np.maximum(f, 1)) ** 4))[:, None]
        sortie = np.fft.irfft(s, self.n, axis=0)
        return sortie / np.abs(sortie).max() * .8


ACCORDS = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10),
           'add9': (0, 4, 7, 14), 'm9': (0, 3, 7, 14)}


def accord(nom):
    r = nom[:2] if len(nom) > 1 and nom[1] in '#b' else nom[0]
    return midi(r + '0') % 12, ACCORDS[nom[len(r):]]


def voix(nom, bas):
    """Les notes de l'accord, rangées à partir de `bas` (numéro midi)."""
    r, ecarts = accord(nom)
    return sorted(bas + (r + e - bas) % 12 for e in ecarts)


def grave(nom, bas=36):
    r, _ = accord(nom)
    return bas + (r - bas) % 12


# ---------- Les morceaux ----------

def accueil():
    """Accueil et menu : ukulélé et carillon, joyeux et tranquille."""
    m = Morceau(100, 16, swing=.08)
    grille = 'C Am F G C Em F G F G Em Am Dm G C G'.split()
    for i, a in enumerate(grille):
        t = i * 4
        for b, v in ((0, .30), (1.5, .17), (2, .24), (3, .17), (3.5, .15)):
            for k, n in enumerate(voix(a, 60)):
                m.note(corde, n, t + b + k * .025, 1, v, -.25 + k * .1, .2)
        m.note(basse, grave(a, 43), t, 1.6, .34, 0, .05)
        m.note(basse, grave(a, 43), t + 2, 1.4, .24, 0, .05)
        for b in range(8):
            m.poser(maracas(), t + b * .5, .035 if b % 2 else .06, .4, .1)
    m.melodie(carillon,
              'G5:1 E5:.5 G5:.5 C6:1 -:1 | A5:1 C6:.5 A5:.5 E5:1 -:1 | F5:.5 A5:.5 C6:1 A5:1 F5:1 | G5:2 -:2 |'
              'G5:1 E5:.5 G5:.5 C6:1 -:1 | B5:1 G5:.5 B5:.5 E5:1 -:1 | A5:.5 C6:.5 A5:1 F5:1 A5:1 | D5:2 -:2 |'
              'C6:1.5 A5:.5 F5:1 -:1 | B5:1.5 G5:.5 D5:1 -:1 | G5:1 E5:1 B5:1 G5:1 | A5:2 -:2 |'
              'D5:.5 F5:.5 A5:1 F5:1 D5:1 | G5:1 B5:1 D6:1 B5:1 | C6:2 G5:1 E5:1 | D5:2 -:2', 0, .22, .2, .4)
    return m.finir(.7)


def jeux():
    """Menu des jeux, paires, ballons, puzzle : marimba sautillant."""
    m = Morceau(116, 16, swing=.12)
    grille = 'G G C D G Em C D C D Bm Em Am D G D'.split()
    for i, a in enumerate(grille):
        t = i * 4
        r = grave(a, 43)
        for b, n in ((0, r), (1, r + 7), (2, r), (3, r + 7)):
            m.note(pizz, n, t + b, .5, .42 if b % 2 == 0 else .28, -.1, .1)
        for b in (.5, 1.5, 2.5, 3.5):
            for k, n in enumerate(voix(a, 59)):
                m.note(marimba, n, t + b, .5, .11, -.35 + k * .1, .2)
        for b in (1, 3):
            m.poser(claquement(), t + b, .05, .15, .3)
        for b in range(8):
            m.poser(maracas(), t + b * .5, .04 if b % 2 else .025, .4, .1)
    m.melodie(marimba,
              'D5:.5 G5:.5 B5:.5 G5:.5 D5:1 -:1 | D5:.5 G5:.5 B5:.5 D6:.5 B5:1 -:1 | C6:.5 B5:.5 C6:.5 G5:.5 E5:1 -:1 | A5:.5 F#5:.5 D5:.5 F#5:.5 A5:1 -:1 |'
              'D5:.5 G5:.5 B5:.5 G5:.5 D5:1 -:1 | E5:.5 G5:.5 B5:.5 E6:.5 B5:1 -:1 | C6:.5 G5:.5 E5:.5 G5:.5 C6:1 -:1 | D6:.5 C6:.5 A5:.5 F#5:.5 D5:1 -:1 |'
              '-:4 | -:4 | -:4 | -:4 |'
              'A5:.5 C6:.5 E6:.5 C6:.5 A5:1 -:1 | F#5:.5 A5:.5 D6:.5 A5:.5 F#5:1 -:1 | G5:.5 B5:.5 D6:.5 B5:.5 G5:1 D5:1 | F#5:1 A5:1 D5:1 -:1', 0, .42, .2, .25)
    m.melodie(flute,
              'E5:1.5 G5:.5 C6:2 | A5:1.5 F#5:.5 D5:2 | D5:1 F#5:1 B5:1 F#5:1 | G5:3 -:1', 32, .13, .1, .4)
    return m.finir(.4)


def course():
    """Course de voitures : rapide et entraînante, batterie et synthé."""
    m = Morceau(148, 24)
    grille = 'A A D E A F#m D E A A D E A F#m D E F#m D A E F#m D E E'.split()
    for i, a in enumerate(grille):
        t = i * 4
        r = grave(a, 40)
        for b in range(8):
            m.note(basse, r + (12 if b % 4 == 3 else 0), t + b * .5, .45, .36, 0, .03)
        v = voix(a, 64)
        for b in range(8):
            m.note(corde, v[(b * 2) % 3] + (12 if b % 3 == 0 else 0), t + b * .5, .5, .15, -.45, .2)
        for b in (0, 1.5, 2.5):
            for k, n in enumerate(voix(a, 57)):
                m.note(rigolo, n, t + b, .3, .035, .35 - k * .1, .15)
        for b in (0, 1, 2, 3):
            m.poser(grosse_caisse(), t + b, .42 if b % 2 == 0 else .3, 0, .02)
        for b in (1, 3):
            m.poser(claquement(), t + b, .17, .05, .2)
        for b in range(8):
            m.poser(maracas(), t + b * .5, .10 if b % 2 else .05, .3, .05)
        if i % 8 == 7:  # petit roulement avant de repartir
            for b in (2, 2.5, 3, 3.25, 3.5, 3.75):
                m.poser(claquement(), t + b, .08 + .03 * (b - 2), -.1, .2)
    a1 = 'E5:.5 A5:.5 C#6:.5 A5:.5 E5:1 A5:1 | C#6:.5 B5:.5 A5:.5 B5:.5 C#6:1 -:1 | D6:.5 C#6:.5 D6:.5 A5:.5 F#5:1 A5:1 | B5:1.5 G#5:.5 E5:1 -:1 |'
    a2 = 'E5:.5 A5:.5 C#6:.5 A5:.5 E5:1 A5:1 | C#6:.5 A5:.5 F#5:.5 A5:.5 C#6:1 -:1 | D6:.5 A5:.5 F#5:.5 A5:.5 D6:1 C#6:1 | B5:2 -:2 |'
    m.melodie(rigolo, a1 + a2, 0, .15, .1, .25)
    m.melodie(rigolo, a1 + a2, 32, .13, .1, .25)
    m.melodie(carillon, a1 + a2, 32, .07, -.2, .3, octave=0)
    m.melodie(flute,
              'C#6:1.5 A5:.5 F#5:2 | A5:1.5 F#5:.5 D5:2 | E5:1 A5:1 C#6:1 E6:1 | B5:3 -:1 |'
              'C#6:1.5 A5:.5 F#5:2 | D6:1.5 A5:.5 F#5:2 | E5:.5 G#5:.5 B5:.5 G#5:.5 E5:1 B5:1 | G#5:1 B5:1 E6:1 -:1', 64, .19, .1, .3)
    return m.finir(.35)


def saut():
    """Le grand saut : rebondissant, façon petit jeu vidéo."""
    m = Morceau(132, 16, swing=.06)
    grille = 'F F Bb C F Dm Bb C Bb C Am Dm Gm C F C'.split()
    for i, a in enumerate(grille):
        t = i * 4
        r = grave(a, 41)
        for b, n in ((0, r), (.5, r + 12), (1, r + 7), (1.5, r + 12), (2, r), (2.5, r + 12), (3, r + 7), (3.5, r + 12)):
            m.note(pizz, n, t + b, .4, .36 if b % 1 == 0 else .2, -.05, .05)
        for b in (.5, 1.5, 2.5, 3.5):
            for k, n in enumerate(voix(a, 60)):
                m.note(corde, n, t + b, .4, .10, -.4 + k * .1, .15)
        for b in (0, 2):
            m.poser(grosse_caisse(), t + b, .32, 0, .02)
        for b in (1, 3):
            m.poser(claquement(), t + b, .10, .1, .2)
        for b in range(8):
            m.poser(maracas(), t + b * .5, .06 if b % 2 else .035, .35, .05)
    m.melodie(rigolo,
              'C5:.5 F5:.5 A5:1 C6:.5 A5:.5 F5:1 | A5:.5 C6:.5 A5:.5 F5:.5 C5:1 -:1 | D5:.5 F5:.5 Bb5:1 D6:.5 Bb5:.5 F5:1 | G5:1 E5:.5 G5:.5 C6:1 -:1 |'
              'C5:.5 F5:.5 A5:1 C6:.5 A5:.5 F5:1 | D5:.5 F5:.5 A5:.5 D6:.5 A5:1 -:1 | Bb5:.5 D6:.5 Bb5:.5 F5:.5 D5:1 F5:1 | E5:1 G5:1 C5:1 -:1', 0, .12, .1, .25)
    m.melodie(marimba,
              'D6:.5 Bb5:.5 F5:.5 Bb5:.5 D6:1 -:1 | E6:.5 C6:.5 G5:.5 C6:.5 E6:1 -:1 | E6:.5 C6:.5 A5:.5 C6:.5 E6:1 -:1 | F6:.5 D6:.5 A5:.5 D6:.5 F6:1 -:1 |'
              'D6:.5 Bb5:.5 G5:.5 Bb5:.5 D6:1 -:1 | C6:.5 G5:.5 E5:.5 G5:.5 C6:1 E6:1 | F6:1 C6:1 A5:1 F5:1 | G5:1 E5:1 C5:1 -:1', 32, .36, .15, .3)
    return m.finir(.35)


def devoirs():
    """Devoirs : piano feutré, très calme, pour rester concentré."""
    m = Morceau(72, 12)
    grille = 'Dmaj7 Gmaj7 Dmaj7 Gmaj7 Bm7 Gmaj7 Em7 A7 Dmaj7 Bm7 Gmaj7 A'.split()
    for i, a in enumerate(grille):
        t = i * 4
        v = voix(a, 57)
        for k, n in enumerate(v):
            m.note(piano_doux, n, t + k * .03, 3.4, .13, -.3 + k * .2, .4)
            m.note(nappe, n, t, 3.6, .05, .3 - k * .2, .5)
        m.note(piano_doux, v[1], t + 2.5, 1.2, .06, -.1, .4)
        m.note(piano_doux, v[2], t + 3, 1, .06, .1, .4)
        m.note(basse, grave(a, 43), t, 3.2, .16, 0, .1)
    m.melodie(piano_doux,
              '-:2 F#5:1 A5:1 | B5:2 -:2 | -:2 A5:1 F#5:1 | D5:3 -:1 | -:2 D5:1 F#5:1 | G5:2 -:2 | -:2 G5:1 E5:1 | C#5:3 -:1 |'
              '-:2 A5:1 F#5:1 | D5:2 -:2 | -:2 B4:1 D5:1 | E5:3 -:1', 0, .11, .15, .5)
    return m.finir(1.2)


def dessin():
    """Dessin : très zen, nappes et kalimba, comme un petit nuage."""
    m = Morceau(60, 16)
    grille = 'Cadd9 Am9 Fmaj7 Cadd9 Am9 Fmaj7 Cadd9 G'.split()
    for i, a in enumerate(grille):  # un accord toutes les 2 mesures
        t = i * 8
        for k, n in enumerate(voix(a, 55)):
            m.note(nappe, n, t, 7, .17, -.5 + k * .33, .5)
        m.note(nappe, grave(a, 43), t, 7, .16, 0, .2)
        v = voix(a, 60)
        for b, k in ((0, 0), (1, 1), (2, 2), (4, 1), (5, 2)):
            m.note(kalimba, v[k], t + b, 1, .11, -.3 + k * .2, .5)
    # Gamme pentatonique : toutes les notes vont ensemble, rien ne surprend.
    m.melodie(kalimba,
              '-:2 E5:1 G5:1 | C6:2 -:2 | -:2 A5:1 G5:1 | E5:2 -:2 | -:2 A5:1 C6:1 | A5:2 -:2 | -:2 G5:1 E5:1 | D5:2 -:2 |'
              '-:2 C5:1 E5:1 | A5:2 -:2 | -:2 C6:1 A5:1 | G5:2 -:2 | -:2 E5:1 G5:1 | E5:2 -:2 | -:2 D5:1 G5:1 | D5:2 -:2', 0, .22, .2, .6)
    return m.finir(2.0)


MORCEAUX = {'accueil': accueil, 'jeux': jeux, 'course': course, 'saut': saut, 'devoirs': devoirs, 'dessin': dessin}


def ecrire(nom):
    x = MORCEAUX[nom]()
    marge = int(MARGE * SR)
    y = np.concatenate([x[-marge:], x, x[:marge]])
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
    # Toutes au même volume ressenti (-20 LUFS), mesuré puis corrigé d'un gain fixe (la boucle reste parfaite).
    entree = ['ffmpeg', '-hide_banner', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-']
    mesure = subprocess.run(entree + ['-af', 'ebur128', '-f', 'null', '-'], input=pcm, capture_output=True, check=True)
    lufs = float(mesure.stderr.decode().rsplit('I:', 1)[1].split('LUFS')[0])
    y = y * 10 ** ((-20 - lufs) / 20)
    if np.abs(y).max() > .98:
        y = np.tanh(y)
    pcm = (y * 32767).astype('<i2').tobytes()
    os.makedirs(DOSSIER, exist_ok=True)
    fichier = os.path.join(DOSSIER, nom + '.mp3')
    subprocess.run(entree + ['-c:a', 'libmp3lame', '-b:a', '96k', '-y', fichier], input=pcm, capture_output=True, check=True)
    print(f'{nom} : {len(x) / SR:.4f} s, {os.path.getsize(fichier) // 1024} Ko, crête {np.abs(y).max():.2f}, départ {lufs:.1f} LUFS')


if __name__ == '__main__':
    for nom in sys.argv[1:] or MORCEAUX:
        ecrire(nom)
