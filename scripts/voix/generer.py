"""
Fabrique les voix enregistrées de l'app (content/voix/*.mp3).

L'app ne fait plus parler la voix de l'iPad quand une phrase a déjà son MP3 :
ce script repère toutes les phrases connues d'avance (histoires, devoirs,
consignes écrites dans le code, liste-extras.txt) et fabrique celles qui
n'ont pas encore de fichier. Il ne refait jamais un fichier déjà présent.

Voix : Kyutai Pocket TTS, modèle « french_24l » (libre, gratuit, sans compte).

Installation (une fois) :
    python3 -m venv .venv-voix
    .venv-voix/bin/pip install pocket-tts "tokenizers<1" scipy faster-whisper num2words
Utilisation, depuis la racine du projet (ffmpeg doit être installé) :
    .venv-voix/bin/python scripts/voix/generer.py            # fabrique ce qui manque
    .venv-voix/bin/python scripts/voix/generer.py --liste    # montre seulement ce qui manque
    .venv-voix/bin/python scripts/voix/generer.py --nettoyer # range aussi les MP3 devenus inutiles
    .venv-voix/bin/python scripts/voix/generer.py --controler # réécoute les MP3 existants et refait les ratés
    (ajouter --phrases pour ne réécouter que les phrases : la reconnaissance vocale juge mal les mots isolés)

Chaque son est réécouté par une reconnaissance vocale (Whisper) : si la voix a bafouillé,
le script recommence (jusqu'à 6 fois) et garde la meilleure prise. --sans-controle pour s'en passer.

Le nom de chaque fichier est une empreinte du texte : la même règle est écrite
dans src/ui/voixEnregistrees.ts (fonction cle). Les deux doivent rester identiques.
"""
from __future__ import annotations

import glob
import json
import os
import re
import subprocess
import sys
import tempfile
import unicodedata

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DOSSIER = os.path.join(RACINE, 'content', 'voix')
LANGUE = 'french_24l'
# Un peu plus lent que la voix normale, pour des enfants (1 = vitesse normale).
TEMPO = 0.9


# ---------- Règle commune avec l'app (src/ui/voixEnregistrees.ts) ----------

def normaliser(texte: str) -> str:
    t = unicodedata.normalize('NFC', texte).replace("'", '’')
    return re.sub(r'\s+', ' ', t).strip()


def cle(texte: str) -> str:
    """Empreinte FNV-1a 32 bits du texte normalisé, en hexadécimal (8 caractères)."""
    h = 0x811C9DC5
    for octet in normaliser(texte).encode('utf-8'):
        h ^= octet
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f'{h:08x}'


def phrases_de(texte: str) -> list[str]:
    """Découpe en phrases, comme l'app : après . ! ? … suivis d'un espace."""
    return [p for p in re.split(r'(?<=[.!?…])\s+', normaliser(texte)) if p]


# ---------- Collecte des textes ----------

def ecrit(syl: str) -> str:
    return re.sub(r'[|{}]', '', syl)


def mot_propre(mot: str) -> str:
    """Comme le lecteur d'histoires : on enlève ce qui n'est pas une lettre au début et à la fin."""
    return re.sub(r'^[\W\d_]+|[\W\d_]+$', '', mot)


def depuis_histoires(textes: set[str]) -> None:
    for f in glob.glob(os.path.join(RACINE, 'content', 'histoires', '*', 'histoire.json')):
        h = json.load(open(f, encoding='utf-8'))
        if h.get('titre'):
            textes.add(h['titre'])  # dit par le puzzle des histoires
        for p in h.get('pages', []):
            # Le haut-parleur de Liam lit toute la page, phrase par phrase.
            for ph in phrases_de(p.get('voix') or p.get('texte') or ''):
                textes.add(ph)
            if (p.get('toucher') or {}).get('consigne'):
                textes.add(p['toucher']['consigne'])
            # Le lecteur lit chaque mot touché.
            for mot in (p.get('syllabes') or p.get('texte') or '').split():
                m = mot_propre(ecrit(mot))
                if m:
                    textes.add(m)
            for c in p.get('choix', []) or []:
                if c.get('dit'):
                    textes.add(c['dit'])


def depuis_devoirs(textes: set[str]) -> None:
    d = os.path.join(RACINE, 'content', 'devoirs')

    def charger(nom):
        chemin = os.path.join(d, nom)
        return json.load(open(chemin, encoding='utf-8')) if os.path.exists(chemin) else {}

    mots = charger('mots.json')
    for m in mots.get('mots', []) if isinstance(mots, dict) else []:
        if m.get('syl'):
            textes.add(ecrit(m['syl']))
            textes.add(ecrit(m['syl'].split('|')[0]))  # « Écoute le début : vé. »
    # Le tambour : chaque mot tout seul.
    for m in charger('tambour.json').get('mots', []):
        textes.add(ecrit(m['syl']))
    for ph in charger('phrases.json').get('phrases', []):
        textes.add(ecrit(ph))
    for h in charger('petites-histoires.json').get('histoires', []):
        if h.get('titre'):
            textes.add(ecrit(h['titre']))
        for ph in h.get('phrases', []):
            textes.add(ecrit(ph))
        for q in h.get('questions', []):
            textes.add(q['question'])
            for c in q.get('choix', []):
                textes.add(c['texte'])
    # Petits problèmes de maths : chaque phrase avec tous les nombres possibles (mêmes limites que Maths.tsx).
    for p in charger('problemes.json').get('problemes', []):
        if p.get('b1'):
            textes.add(p['b1'])
        for ph in p.get('phrases', []):
            if '{b}' in ph:
                textes.update(ph.replace('{b}', str(b)) for b in range(2, 10))
            elif '{a}' in ph:
                textes.update(ph.replace('{a}', str(a)) for a in range(2, 16))
            else:
                textes.add(ph)
    # Le son caché : chaque son et sa consigne.
    for son in charger('sons.json').get('sons', []):
        for champ in ('id', 'consigne'):
            if son.get(champ):
                textes.add(son[champ])
    # Doubles et moitiés (Maths.tsx).
    for n in range(1, 11):
        textes.add(f'Le double de {n}, c’est combien ?')
        textes.add(f'La moitié de {2 * n}, c’est combien ?')


CHAINE = r"""'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`"""
APPELS = re.compile(r'\b(?:parler|parlerPuis|dire)\(')
CHAMPS = re.compile(r'\b(?:dit|nom|titre|message|consigne|explication|question|texte)\s*[:=]\s*\{?\s*(' + CHAINE + ')')


def extraire_appel(source: str, debut: int) -> str:
    """Le contenu entre parenthèses d'un appel, en sautant les chaînes."""
    niveau, i = 1, debut
    while i < len(source) and niveau:
        c = source[i]
        if c in '\'"`':
            m = re.compile(CHAINE).match(source, i)
            i = m.end() if m else i + 1
            continue
        niveau += c == '('
        niveau -= c == ')'
        i += 1
    return source[debut:i - 1]


def ajouter_litteral(lit: str, textes: set[str]) -> None:
    corps = lit[1:-1].replace("\\'", "'").replace('\\"', '"')
    if '${' in corps:
        # Morceau variable : on garde seulement les phrases entières autour.
        bouts = re.split(r'\$\{[^}]*\}', corps)
        for b, bout in enumerate(bouts):
            phrases = phrases_de(bout)
            if b > 0 and phrases:
                phrases = phrases[1:]  # suite d'un morceau variable
            for ph in phrases:
                if re.search(r'[.!?…]$', ph) and not (b < len(bouts) - 1 and bout.rstrip().endswith(ph) and not bout.endswith((' ', ' '))):
                    textes.add(ph)
        # Et chaque morceau fixe tout seul (« Tu as gagné », « étoiles ») : l'app dit les phrases
        # qui changent morceau par morceau, sans jamais passer par la voix de l'appareil.
        for bout in bouts:
            for morceau in re.split(r'(?<=[.!?…])\s+|\s*[,:;]\s*', bout):
                morceau = re.sub(r'^[\s.!?…«»"“”()—–-]+|[\s«»"“”()—–-]+$', '', morceau)
                morceau = re.sub(r'\s+[.!?…]+$', '', morceau)
                if re.search(r'[A-Za-zÀ-ÿ]', morceau) and len(morceau) > 1:
                    textes.add(morceau)
        return
    if re.search(r'[A-Za-zÀ-ÿ]', corps):
        textes.add(corps)


def sans_commentaires(source: str) -> str:
    """Enlève les commentaires du code (en gardant les chaînes, qui peuvent contenir // ou /*)."""
    motif = re.compile(CHAINE + r'|/\*.*?\*/|//[^\n]*', re.S)
    return motif.sub(lambda m: m.group(0) if m.group(0)[0] in '\'"`' else ' ', source)


def depuis_code(textes: set[str]) -> None:
    for f in glob.glob(os.path.join(RACINE, 'src', '**', '*.ts*'), recursive=True):
        source = sans_commentaires(open(f, encoding='utf-8').read())
        for m in APPELS.finditer(source):
            for lit in re.findall(CHAINE, extraire_appel(source, m.end())):
                ajouter_litteral(lit, textes)
        for m in CHAMPS.finditer(source):
            ajouter_litteral(m.group(1), textes)
        # Toute autre phrase écrite dans le code (passée à repondre(), rangée dans une variable…).
        for m in re.finditer(CHAINE, source):
            lit = m.group(0)
            if ' ' in lit and not re.search(r'Emoji|\dpx|textarea|[a-z][A-Z]', lit) and re.search(r'[A-Za-zÀ-ÿ]{2}', lit) and re.search(r'[.!?…,:](?:\s|\$|.$)', lit[1:]):
                ajouter_litteral(lit, textes)


def depuis_coloriages(textes: set[str]) -> None:
    """Le nom de chaque coloriage (balise <title>), dit quand on veut le débloquer avec des étoiles."""
    for f in glob.glob(os.path.join(RACINE, 'content', 'coloriages', '*.svg')):
        m = re.search(r'<title>([^<]*)</title>', open(f, encoding='utf-8').read())
        if m and m.group(1).strip():
            nom = m.group(1).strip()
            textes.add(nom)
            textes.add(nom[0].lower() + nom[1:])


def depuis_extras(textes: set[str]) -> None:
    """liste-extras.txt : une phrase par ligne, avec des modèles.
    {prenom} est remplacé par chaque prénom de la ligne « @prenoms », {n:2-20} par chaque nombre de 2 à 20
    (on peut en mettre plusieurs : {a:1-9} plus {b:1-9})."""
    chemin = os.path.join(os.path.dirname(__file__), 'liste-extras.txt')
    lignes = [l.strip() for l in open(chemin, encoding='utf-8')]
    prenoms = [p.strip() for l in lignes if l.startswith('@prenoms') for p in l[len('@prenoms'):].split(',') if p.strip()]
    textes.update(prenoms)
    # Les nombres tout seuls, pour les scores et les calculs.
    textes.update(str(n) for n in range(0, 101))
    for ligne in lignes:
        if not ligne or ligne.startswith(('#', '@')):
            continue
        faits = [ligne]
        while any('{' in f for f in faits):
            suite = []
            for f in faits:
                m = re.search(r'\{(\w+)(?::(\d+)-(\d+))?\}', f)
                if not m:
                    suite.append(f.replace('{', '').replace('}', ''))
                    continue
                valeurs = prenoms if m.group(1) == 'prenom' else [str(n) for n in range(int(m.group(2)), int(m.group(3)) + 1)]
                suite.extend(f[:m.start()] + v + f[m.end():] for v in valeurs)
            faits = suite
        textes.update(faits)


def tous_les_textes() -> dict[str, str]:
    textes: set[str] = set()
    depuis_histoires(textes)
    depuis_devoirs(textes)
    depuis_code(textes)
    depuis_coloriages(textes)
    depuis_extras(textes)
    # On ne garde que ce qui contient une lettre, et pas les noms de fichiers ou de classes.
    propres = {normaliser(t) for t in textes}
    propres = {t for t in propres if (re.search(r'[A-Za-zÀ-ÿ]', t) or re.fullmatch(r'\d+', t)) and not re.search(r'[/\\<>{}=_#@]|\.(svg|png|mp3|json|css)$', t)}
    propres = {t for t in propres if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)+', t)}
    return {cle(t): t for t in sorted(propres)}


# ---------- Fabrication ----------

# Consignes du « Son caché » que la voix lirait lettre par lettre : on lui donne la prononciation.
PRONONCE = {
    'le son oi': 'le son oua',
    'le son gn': 'le son gne',
    'le son ill': 'le son ille',
}


def a_dire(texte: str) -> str:
    """Le texte tel que la voix doit le lire : les nombres en toutes lettres (« 37 » → « trente-sept »),
    car la voix Kyutai lit très mal les chiffres. Le nom du fichier reste celui du texte écrit."""
    from num2words import num2words
    texte = PRONONCE.get(texte, texte)
    texte = re.sub(r'(?<!\d)1 (?=(étoile|minute|seconde|syllabe|fois|barre|pomme|fleur|voiture|carte)\b)', 'une ', texte)
    texte = re.sub(r'\d+', lambda m: num2words(int(m.group(0)), lang='fr'), texte)
    # « 21 lignes » : vingt et une.
    return re.sub(r'\bun (?=lignes?\b)', 'une ', texte)


def lettres(texte: str) -> str:
    """Seulement les lettres, sans accents ni espaces : « Le chat dort » et « Le Chador » se ressemblent."""
    t = unicodedata.normalize('NFKD', texte.lower())
    return re.sub(r'[^a-z]', '', ''.join(c for c in t if not unicodedata.combining(c)))


class Controleur:
    """Réécoute un son avec une reconnaissance vocale (Whisper) et note sa ressemblance avec le texte (0 à 1)."""

    def __init__(self):
        from faster_whisper import WhisperModel
        self.modele = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=1 if os.environ.get('PART') else 0)

    def note(self, texte: str, audio16k) -> float:
        segments, _ = self.modele.transcribe(audio16k, language='fr', beam_size=1)
        return self.ressemblance(texte, ' '.join(s.text for s in segments))

    def ressemblance(self, texte: str, entendu: str) -> float:
        import difflib
        return difflib.SequenceMatcher(None, lettres(a_dire(texte)), lettres(a_dire(entendu))).ratio()

    def mots(self, audio16k) -> list[tuple[str, float, float]]:
        """Les mots entendus, avec leur début et leur fin en secondes."""
        segments, _ = self.modele.transcribe(audio16k, language='fr', beam_size=1, word_timestamps=True)
        return [(m.word, m.start, m.end) for s in segments for m in s.words]


def mp3_en_16k(chemin: str):
    import numpy as np
    brut = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', chemin, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'],
                          capture_output=True, check=True).stdout
    return np.frombuffer(brut, dtype=np.float32)


def brut_en_16k(audio, taux: int):
    import numpy as np
    brut = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(taux), '-ac', '1', '-i', '-',
                           '-f', 'f32le', '-ar', '16000', '-'], input=audio.tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(brut, dtype=np.float32)


# Phrase dite avant un texte court, puis coupée (voir fabriquer).
PORTEUR = 'Écoute bien. '


def est_court(texte: str) -> bool:
    """Un mot, un nombre, une syllabe, un bout de phrase : Kyutai bafouille souvent dessus."""
    return len(texte.split()) <= 3 or len(lettres(a_dire(texte))) < 14


# Une voix neuronale peut bafouiller : on refait jusqu'à ESSAIS fois et on garde la meilleure prise.
ESSAIS = 6
BONNE_NOTE = 0.85


def fabriquer(manquants: dict[str, str], controleur: Controleur | None) -> dict[str, float]:
    os.environ.setdefault('HF_HUB_DISABLE_XET', '1')
    import numpy as np
    import scipy.io.wavfile as wav
    from pocket_tts.main import get_default_voice_for_language
    from pocket_tts.models.tts_model import TTSModel

    modele = TTSModel.load_model(language=LANGUE)
    etat = modele.get_state_for_audio_prompt(get_default_voice_for_language(LANGUE, None, None))
    taux = modele.config.mimi.sample_rate
    notes: dict[str, float] = {}
    with tempfile.TemporaryDirectory() as tmp:
        for n, (k, texte) in enumerate(manquants.items(), 1):
            meilleure, meilleure_note = None, -1.0
            for essai in range(ESSAIS if controleur else 1):
                note = None
                if controleur and est_court(texte):
                    # Texte court : Kyutai le dit mal tout seul. On lui fait dire « Écoute bien. <texte> »,
                    # puis on coupe dans le silence entre les deux phrases.
                    audio = modele.generate_audio(etat, PORTEUR + a_dire(texte)).numpy().astype(np.float32)
                    mots = controleur.mots(brut_en_16k(audio, taux))
                    if len(mots) < 3:
                        continue
                    coupe = (mots[1][2] + mots[2][1]) / 2
                    audio = audio[int(coupe * taux):]
                    note = controleur.ressemblance(texte, ' '.join(m[0] for m in mots[2:]))
                else:
                    audio = modele.generate_audio(etat, a_dire(texte)).numpy().astype(np.float32)
                crete = float(np.abs(audio).max()) or 1.0
                pcm = (audio / crete * 0.9 * 32767).astype(np.int16)
                w = os.path.join(tmp, f'{k}.wav')
                wav.write(w, taux, pcm)
                # Coupe les silences du début et de la fin, ralentit un peu, MP3 mono léger.
                filtre = (
                    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
                    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
                    f'atempo={TEMPO},apad=pad_dur=0.08'
                )
                sortie = os.path.join(tmp, f'{k}-{essai}.mp3')
                subprocess.run(
                    ['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-af', filtre, '-ac', '1', '-ar', '24000',
                     '-b:a', '40k', sortie],
                    check=True,
                )
                if note is None:
                    note = controleur.note(texte, mp3_en_16k(sortie)) if controleur else 1.0
                if note > meilleure_note:
                    meilleure, meilleure_note = sortie, note
                if note >= BONNE_NOTE:
                    break
            if meilleure is None:
                print(f'[{n}/{len(manquants)}] RATÉ {texte}', flush=True)
                continue
            os.replace(meilleure, os.path.join(DOSSIER, k + '.mp3'))
            notes[k] = round(meilleure_note, 2)
            print(f'[{n}/{len(manquants)}] {meilleure_note:.2f} {texte}', flush=True)
    return notes


def main() -> None:
    os.makedirs(DOSSIER, exist_ok=True)
    textes = tous_les_textes()
    presents = {os.path.basename(f)[:-4] for f in glob.glob(os.path.join(DOSSIER, '*.mp3'))}
    manquants = {k: t for k, t in textes.items() if k not in presents}
    inutiles = sorted(presents - set(textes))
    print(f'{len(textes)} textes connus, {len(presents)} déjà enregistrés, {len(manquants)} à fabriquer, {len(inutiles)} inutiles.')

    # Liste lisible de ce que contient chaque fichier (pratique pour vérifier).
    ancien = {}
    liste = os.path.join(DOSSIER, 'textes.json')
    if os.path.exists(liste):
        ancien = json.load(open(liste, encoding='utf-8'))

    if '--liste' in sys.argv:
        for t in manquants.values():
            print('  ', t)
        return
    if '--nettoyer' in sys.argv:
        for k in inutiles:
            os.remove(os.path.join(DOSSIER, k + '.mp3'))
        print(f'{len(inutiles)} fichiers inutiles retirés.')
    # Pour aller plus vite sur une machine à plusieurs cœurs : PART=1/4, PART=2/4… dans 4 fenêtres.
    if os.environ.get('PART'):
        i, n = (int(x) for x in os.environ['PART'].split('/'))
        manquants = dict(list(manquants.items())[i - 1::n])
        ordre = sorted(textes)
        PART_OK = lambda k: ordre.index(k) % n == i - 1  # noqa: E731
    else:
        PART_OK = lambda k: True  # noqa: E731
    if os.environ.get('PART'):
        import torch
        torch.set_num_threads(1)
    controleur = None if '--sans-controle' in sys.argv else Controleur()
    if '--controler' in sys.argv:
        # Réécoute les sons déjà faits et refait ceux qui semblent ratés.
        a_refaire = {}
        for k in sorted(presents & set(textes)):
            if '--phrases' in sys.argv and ' ' not in textes[k]:
                continue  # la reconnaissance vocale juge mal les mots isolés
            if PART_OK(k) and controleur.note(textes[k], mp3_en_16k(os.path.join(DOSSIER, k + '.mp3'))) < BONNE_NOTE:
                a_refaire[k] = textes[k]
        print(f'{len(a_refaire)} sons à refaire.', flush=True)
        manquants = {**manquants, **a_refaire}
    if manquants:
        notes = fabriquer(manquants, controleur)
        douteux = {textes[k]: v for k, v in notes.items() if v < 0.6}
        if douteux:
            print('Sons encore douteux (à écouter) :', json.dumps(douteux, ensure_ascii=False, indent=1))

    presents = {os.path.basename(f)[:-4] for f in glob.glob(os.path.join(DOSSIER, '*.mp3'))}
    tout = {**ancien, **textes}
    with open(liste, 'w', encoding='utf-8') as f:
        json.dump({k: tout[k] for k in sorted(presents) if k in tout}, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
