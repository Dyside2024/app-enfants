"""Les notes à toucher dans le jeu de guitare, tirées de la mélodie de chaque morceau.

    apt install fluidsynth fluid-soundfont-gm ffmpeg ; pip install numpy scipy mido
    python3 scripts/musique/guitare/morceaux.py [frere vent …]   joue les morceaux (content/guitare/*.mp3)
    python3 scripts/musique/guitare/partitions.py                écrit src/appartement/concert/partitions.json

On garde les temps forts, assez espacés pour les doigts de chacun ; une note qui monte va vers la droite.
"""
import json, os
from glob import glob
ICI = os.path.dirname(os.path.abspath(__file__))
S = os.environ.get('SORTIE', '/tmp/guitare')
SORTIE = os.path.join(ICI, '..', '..', '..', 'src', 'appartement', 'concert', 'partitions.json')
FLAMMES = [1, 1, 2, 2, 3, 3, 4, 4]
# Le plus petit écart entre deux notes (s), selon la difficulté du morceau. Le début est toujours plus calme.
ECART = dict(liam=[1.15, 1.0, .85, .75], chloe=[.8, .53, .5, .42])
VOIES = dict(liam=3, chloe=4)
DEBUT_CALME = 1.35
LONGUE = 1.0

def poids(b, d):
    p = 4 if b % 4 == 0 else 3 if b % 2 == 0 else 2 if b % 1 == 0 else 1 if b % .5 == 0 else 0
    return p + (1 if d >= 1.5 else 0) + min(.5, d / 8)

def partition(notes, duree, flammes, qui):
    ecart, voies = ECART[qui][flammes - 1], VOIES[qui]
    debut, fin = notes[0][0], notes[-1][0]
    mini = lambda t: ecart * (DEBUT_CALME if t < debut + (fin - debut) / 3 else 1)
    prises = []
    for n in sorted(notes, key=lambda n: (-poids(n[3], n[1]), n[0])):
        if all(abs(n[0] - p[0]) >= mini(min(n[0], p[0])) - .01 for p in prises): prises.append(n)
    # La dernière note, tenue, finit toujours le morceau.
    prises = [p for p in prises if p is notes[-1] or fin - p[0] >= mini(p[0])]
    if notes[-1] not in prises: prises.append(notes[-1])
    prises.sort()
    sortie, voie = [], None
    for i, (t, d, h, b) in enumerate(prises):
        autour = sorted({p[2] for p in prises[max(0, i - 5):i + 6]})
        but = round(autour.index(h) / max(1, len(autour) - 1) * (voies - 1))
        if voie is not None:
            avant = prises[i - 1][2]
            if h == avant: but = voie
            elif but == voie: but = voie + (1 if h > avant else -1)
        voie = max(0, min(voies - 1, but))
        libre = (prises[i + 1][0] if i + 1 < len(prises) else duree) - t
        tenue = min(d * .9, libre - .4)
        note = [t, voie]
        if d >= LONGUE and tenue >= .7: note.append(round(tenue, 2))
        sortie.append(note)
    # Deux doigts à la fois : seulement pour Chloé, à la fin des morceaux difficiles.
    if qui == 'chloe' and flammes >= 3:
        plus, dernier = [], -9
        for i, n in enumerate(sortie[:-1]):
            t = n[0]
            if t < debut + (fin - debut) * .6 or t - dernier < 3.4 or prises[i][3] % 4 or len(n) > 2: continue
            if min(t - sortie[i - 1][0], sortie[i + 1][0] - t) < .55: continue
            plus.append([t, (n[1] + 2) % voies]); dernier = t
        sortie = sorted(sortie + plus)
    return sortie

if __name__ == '__main__':
    tout = {}
    for f, k in zip(sorted(glob(S + '/[1-8]-*.json')), FLAMMES):
        m = json.load(open(f)); nom = os.path.basename(f)[:-5]
        tout[nom] = dict(duree=m['duree'], **{q: partition(m['notes'], m['duree'], k, q) for q in VOIES})
        for q in VOIES:
            p = tout[nom][q]; ts = sorted({n[0] for n in p}); e = [b - a for a, b in zip(ts, ts[1:])]
            v = [sum(n[1] == i for n in p) for i in range(VOIES[q])]
            suite = pire = 1
            for a, b in zip(p, p[1:]):
                suite = suite + 1 if a[1] == b[1] else 1; pire = max(pire, suite)
            print(f"{nom:24}{q:6} {len(p):3} notes, écart {min(e):.2f} à {max(e):.2f} s, voies {v}, même voie {pire} fois, longues {sum(len(n) > 2 for n in p)}, doubles {len(p) - len(ts)}")
    json.dump(tout, open(SORTIE, 'w'), separators=(',', ':'))
