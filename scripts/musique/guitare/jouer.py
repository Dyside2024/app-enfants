"""Musiques du jeu de guitare : airs du domaine public (ou inventés), arrangés et joués ici.
Banque de sons : FluidR3 GM (licence MIT). Deux pistes par morceau : l'accompagnement et la guitare de l'enfant,
qui se tait un instant quand une note est ratée. Mode d'emploi : voir partitions.py."""
import json, os, subprocess, sys
import mido, numpy as np
from scipy import signal
SR = 44100
SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
ICI = os.path.dirname(os.path.abspath(__file__))
CONTENU = os.path.join(ICI, '..', '..', '..', 'content', 'guitare'); os.makedirs(CONTENU, exist_ok=True)
# Les mélanges à écouter et les notes de chaque morceau (lues par partitions.py) : hors du dépôt.
S = os.environ.get('SORTIE', '/tmp/guitare'); os.makedirs(S, exist_ok=True)
D = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def midi(n):
    k = D[n[0]] + n.count('#') - n[1:].count('b')
    return k + 12 * (int(n[-1]) + 1)
def lire(t):
    """'C4 D4:2 r:1 E4+G4' -> [(notes, temps, durée)]"""
    out, b = [], 0
    for m in t.replace('|', ' ').split():
        n, _, d = m.partition(':'); d = float(d or 1)
        if n != 'r': out.append(([midi(x) for x in n.split('+')], b, d))
        b += d
    return out, b

class Morceau:
    def __init__(s, bpm, rampe=None, swing=0):
        s.bpm, s.rampe, s.swing = bpm, rampe, swing; s.p = {}; s.t = 0; s.lead = []
    def sec(s, b):
        if s.swing:
            e, f = divmod(b, 1); f = f * 2 * s.swing if f <= .5 else s.swing + (f - .5) * 2 * (1 - s.swing); b = e + f
        if not s.rampe: return b * 60 / s.bpm
        b0, b1, v1 = s.rampe; v0 = s.bpm
        if b <= b0: return b * 60 / v0
        k = (v1 - v0) / (b1 - b0); x = min(b, b1) - b0
        return b0 * 60 / v0 + 60 / k * np.log(1 + k * x / v0) + max(0, b - b1) * 60 / v1
    def n(s, piste, m, b, d, v): s.p.setdefault(piste, []).append((m, s.sec(b), s.sec(b + d), int(max(1, min(127, v)))))
    def melodie(s, b0, t, v=105, oct=0, piste='lead', tenue=.94, jeu=True):
        l, d = lire(t)
        for ns, b, dd in l:
            for m in ns: s.n(piste, m + 12 * oct, b0 + b, dd * tenue, v + (6 if b % 4 == 0 else 0))
            if piste == 'lead' and jeu: s.lead.append((b0 + b, dd, ns[0] + 12 * oct))
        return b0 + d
    # batterie : une ligne par fût, 16 pas par mesure
    def batterie(s, b0, mesures, motif, fin=True, v=100, tm=4):
        F = dict(k=36, s=38, h=42, o=46, r=51, c=49, t=45, u=48, f=41, x=37, m=54, p=39)
        for i in range(mesures):
            der = fin and i == mesures - 1
            for f, l in motif.items():
                for j, c in enumerate(l):
                    pas = tm / len(l)
                    if c == '.' or (der and j * pas >= tm - 1 and f in 'sho'): continue
                    s.n('bat', F[f], b0 + i * tm + j * pas, .2, v * (1.12 if c == 'X' else .55 if c == '-' else .88))
            if der:
                for j, f in enumerate('sutf'): s.n('bat', F[f], b0 + (i + 1) * tm - 1 + j * .25, .2, v * (.85 + .07 * j))
        s.n('bat', 49, b0, 1, v)
    def accords(s, b0, suite, fait):
        """suite : 'C:4 F:2 G5:2' ; fait(b, durée, fondamentale, mineur)"""
        b = b0
        for m in suite.replace('|', ' ').split():
            a, _, d = m.partition(':'); d = float(d or 4); mi = a.endswith('m'); a = a.rstrip('m')
            if a != 'r': fait(b, d, D[a[0]] + a.count('#') - a[1:].count('b'), mi)
            b += d
        return b
    # accompagnements
    def puissance(s, b0, suite, motif='x.x.x.x.', v=96):
        """accords de guitare saturée ; motif en croches : x tenu court, X long, - étouffé"""
        def f(b, d, r, mi):
            m = 40 + (r - 4) % 12
            if m > 48: m -= 0
            for j in range(int(round(d * 2))):
                c = motif[(int(round((b - b0) * 2)) + j) % len(motif)]
                if c == '.': continue
                lon = {'X': 2.0, 'x': .46, '-': .22, 'L': d}[c]
                for g, dec in (('rytG', 0), ('rytD', .012)):
                    for q in (0, 7, 12): s.n(g, m + q, b + j * .5 + dec, min(lon, d - j * .5) * .96, v * (.7 if c == '-' else 1) - q * .5)
        return s.accords(b0, suite, f)
    def basse(s, b0, suite, motif='xxxxxxxx', v=98, haut='.' * 8):
        def f(b, d, r, mi):
            m = 28 + (r - 4) % 12
            for j in range(int(round(d * 2))):
                i = int(round((b - b0) * 2)) + j; c = motif[i % len(motif)]
                if c == '.': continue
                q = {'x': 0, '5': 7, '8': 12, '3': 3 if mi else 4, 'L': 0, '6': 9}[c]
                s.n('basse', m + q, b + j * .5, (min(4, d - j * .5) if c == 'L' else .46), v)
        return s.accords(b0, suite, f)
    def nappe(s, b0, suite, piste='nappe', oct=5, v=62, motif=None):
        def f(b, d, r, mi):
            ns = sorted(12 * oct + (r + q) % 12 for q in (0, 3 if mi else 4, 7))
            if not motif: return [s.n(piste, m, b, d * .98, v) for m in ns]
            for j in range(int(round(d * 2))):
                c = motif[(int(round((b - b0) * 2)) + j) % len(motif)]
                if c == 'x': [s.n(piste, m, b + j * .5, .24, v) for m in ns]
                elif c.isdigit(): s.n(piste, (ns + [ns[0] + 12])[int(c)], b + j * .5, .9, v)
        return s.accords(b0, suite, f)
    def baguettes(s, b0=0):
        for i in range(4): s.n('bat', 37, b0 + i, .2, 115)
        return b0 + 4

PROG = dict(lead=27, rytG=27, rytD=26, basse=34, nappe=48, orgue=18, piano=0, cuivres=61, seche=25, cloches=9, choeur=52)
def rendre_piste(nom, notes, duree):
    f = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); f.tracks.append(tr)
    tr.append(mido.MetaMessage('set_tempo', tempo=480000))          # un tick = une milliseconde
    ch = 9 if nom == 'bat' else 0
    ev = [(0, 0, mido.Message('program_change', program=0 if nom == 'bat' else PROG[nom], channel=ch))]
    for m, a, z, v in notes:
        ev += [(int(a * 1000), 2, mido.Message('note_on', note=m, velocity=v, channel=ch)), (int(z * 1000), 1, mido.Message('note_off', note=m, channel=ch))]
        if nom == 'lead' and z - a > .45:                            # vibrato sur les notes tenues
            for t in np.arange(a + .25, z, .012): ev.append((int(t * 1000), 1, mido.Message('pitchwheel', pitch=int(900 * min(1, (t - a - .25) * 4) * np.sin(2 * np.pi * 5.4 * (t - a - .25))))))
            ev.append((int(z * 1000) + 1, 0, mido.Message('pitchwheel', pitch=0)))
    ev.sort(key=lambda e: e[:2]); t0 = 0
    for t, _, m in ev: tr.append(m.copy(time=t - t0)); t0 = t
    c = f'{S}/_{os.getpid()}_{nom}'; f.save(c + '.mid')
    subprocess.run(['fluidsynth', '-ni', '-g', '0.6', '-R', '0', '-C', '0', '-r', str(SR), '-T', 'raw', '-O', 'float', '-F', c + '.raw', SF, c + '.mid'], check=True, capture_output=True)
    x = np.fromfile(c + '.raw', dtype=np.float32).reshape(-1, 2).T.astype(float); os.remove(c + '.raw'); os.remove(c + '.mid')
    n = int(duree * SR); y = np.zeros((2, n)); k = min(n, x.shape[1]); y[:, :k] = x[:, :k]
    return y
def bi(x, f, t, o=2): return signal.sosfilt(signal.butter(o, f, t, fs=SR, output='sos'), x)
def cloche(x, f, g, q=1):
    a = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / 2 / q
    b = np.array([1 + al * a, -2 * np.cos(w), 1 - al * a]); c = np.array([1 + al / a, -2 * np.cos(w), 1 - al / a]); return signal.lfilter(b / c[0], c / c[0], x)
def ampli(x, gain):
    x = x.mean(0); x = x / (np.abs(x).max() + 1e-9); x = cloche(bi(x, 110, 'high'), 800, 5, .8)
    y = signal.resample_poly(x, 4, 1); y = np.tanh(y * gain + .15) - np.tanh(.15); y = np.tanh(y * 1.6)
    y = signal.resample_poly(y, 1, 4)[:len(x)]
    y = bi(bi(y, 85, 'high'), 4600, 'low', 4); y = cloche(cloche(cloche(y, 2300, 4, 1), 420, -3, 1), 130, 2, 1)
    return y / (np.sqrt(np.mean(y[np.abs(y) > .01] ** 2)) + 1e-9) * .12
rng = np.random.default_rng(3)
IR = np.stack([rng.standard_normal(int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2) for _ in 'gd']); IR = np.stack([bi(bi(i, 300, 'high'), 5500, 'low') for i in IR]); IR /= np.sqrt((IR ** 2).sum(1, keepdims=True))
def salle(x, w): return x + w * np.stack([signal.fftconvolve(x[i], IR[i])[:x.shape[1]] for i in (0, 1)])
def pan(m, p): return np.stack([m * np.cos((p + 1) * np.pi / 4), m * np.sin((p + 1) * np.pi / 4)]) * 1.41
def norme(x, r):
    e = np.abs(x).max(0); a = x[:, e > .02 * e.max()]; return x / (np.sqrt(np.mean(a ** 2)) + 1e-9) * r
VOL = dict(bat=.15, basse=.12, nappe=.045, orgue=.055, piano=.07, cuivres=.06, seche=.07, cloches=.05, choeur=.05)
def mixer(nom, m, gain=9, vol={}, ryt=.62):
    fin = max(z for l in m.p.values() for _, _, z, _ in l) + 2.2
    acc = np.zeros((2, int(fin * SR))); lead = None
    for p, l in m.p.items():
        x = rendre_piste(p, l, fin)
        if p == 'lead':
            y = ampli(x, gain); r = pan(y, 0)
            t = .5 * 60 / m.bpm * 1.5; k = int(t * SR); e = np.zeros_like(r)
            e[0, k:] = y[:-k] * .22; e[1, 2 * k:] = y[:-2 * k] * .14
            lead = salle(r + e, .16) * 1.05
        elif p in ('rytG', 'rytD'): acc += salle(pan(ampli(x, 6), -.75 if p == 'rytG' else .75), .06) * ryt * vol.get('ryt', 1)
        elif p == 'basse': acc += np.tanh(norme(x, .12) * 2.2) / 2.2 * vol.get(p, 1)
        else: acc += salle(norme(x, VOL[p]), .10 if p == 'bat' else .22) * vol.get(p, 1)
    r0 = lambda x: np.sqrt(np.mean(x ** 2)); lead *= r0(acc) / r0(lead) * 10 ** (-.6 / 20)   # la guitare de l'enfant devant
    tout = acc + lead; g = .8 / np.percentile(np.abs(tout), 99.7)
    lim = lambda x: np.where(np.abs(x) < .7, x, np.sign(x) * (.7 + .27 * np.tanh((np.abs(x) - .7) / .27)))
    f = np.ones(tout.shape[1]); q = int(1.2 * SR); f[-q:] = np.linspace(1, 0, q) ** 2
    for sortie, x, canaux, debit in ((f'{S}/{nom}.mp3', tout, 2, '160k'), (f'{CONTENU}/{nom}-accompagnement.mp3', acc, 2, '96k'), (f'{CONTENU}/{nom}-guitare.mp3', lead, 1, '64k')):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-ac', str(canaux), '-b:a', debit, sortie], input=(lim(x * g) * f).T.astype(np.float32).tobytes(), check=True)
    notes = [[round(float(m.sec(b)), 3), round(float(m.sec(b + d) - m.sec(b)), 3), n, b] for b, d, n in sorted(m.lead)]
    json.dump(dict(duree=round(tout.shape[1] / SR, 4), notes=notes), open(f'{S}/{nom}.json', 'w'))
    if os.environ.get('NIVEAUX'): print('   crête de la somme', np.abs(lim(acc * g) + lim(lead * g)).max().round(2))
    r = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    print(f'{nom}: {fin:.0f} s, {len(m.lead)} notes, niveau {r(lim(tout*g)):.1f} dB, guitare/accomp {r(lead)-r(acc):+.1f} dB, limité {np.mean(np.abs(tout*g)>.7)*100:.1f} %')
