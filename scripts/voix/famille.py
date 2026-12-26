"""
Fabrique les voix de Papa et Maman dans l'appartement (content/voix-famille/<qui>-<empreinte>.mp3).

Les phrases sont dans content/voix-famille/phrases.json, rangées par personnage puis par moment.
Le nom du fichier contient le personnage : deux personnages peuvent dire la même phrase, chacun avec sa voix.
Pas de voix pour les enfants (demande des parents).

Modèle libre Kyutai TTS 1.6B (CC BY 4.0). Les voix viennent de vrais lecteurs français (corpus CML-TTS, CC BY 4.0),
choisies à l'oreille par les parents : ne pas les changer sans leur demander.

Installation : la même que generer.py, plus `pip install moshi`. Environ 45 secondes par phrase sans carte graphique.
    .venv-voix/bin/python scripts/voix/famille.py            # fabrique ce qui manque, range ce qui ne sert plus
    .venv-voix/bin/python scripts/voix/famille.py --refaire  # refait tout (après un changement de voix)
"""
from __future__ import annotations

import glob
import json
import os
import subprocess
import sys
import tempfile

os.environ.setdefault('HF_HUB_DISABLE_XET', '1')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generer import Controleur, RACINE, brut_en_16k, cle  # noqa: E402

DOSSIER = os.path.join(RACINE, 'content', 'voix-famille')
VOIX = {
    'papa': 'cml-tts/fr/4482_3103_000063-0001_enhanced.wav',
    'maman': 'cml-tts/fr/5207_3078_000031-0002_enhanced.wav',
}
ESSAIS = 6
BONNE_NOTE = 0.97


class Voix:
    def __init__(self):
        import torch
        from moshi.models.loaders import CheckpointInfo
        from moshi.models.tts import DEFAULT_DSM_TTS_REPO, TTSModel

        infos = CheckpointInfo.from_hf_repo(DEFAULT_DSM_TTS_REPO)
        self.modele = TTSModel.from_checkpoint_info(infos, n_q=32, temp=0.6, device='cpu', dtype=torch.bfloat16)
        self.taux = self.modele.mimi.sample_rate
        self.pretes = {q: self.modele.make_condition_attributes([self.modele.get_voice_path(v)], cfg_coef=2.0) for q, v in VOIX.items()}

    def dire(self, qui: str, texte: str):
        import numpy as np
        import torch

        m = self.modele
        with torch.no_grad():
            r = m.generate([m.prepare_script([texte.replace('’', "'")], padding_between=1)], [self.pretes[qui]])
            with m.mimi.streaming(1):
                sons = [m.mimi.decode(f[:, 1:, :]).float().numpy()[0, 0] for f in r.frames[m.delay_steps:]]
        return np.clip(np.concatenate(sons), -1, 1).astype(np.float32)


def enregistrer(voix: Voix, controleur, qui: str, texte: str, sortie: str) -> float:
    """Refait la phrase jusqu'à une prise bien comprise, puis coupe les silences et égalise le volume."""
    import numpy as np
    import scipy.io.wavfile as wav

    meilleure, mieux = None, -1.0
    for _ in range(ESSAIS):
        audio = voix.dire(qui, texte)
        note = controleur.note(texte, brut_en_16k(audio, voix.taux))
        if note > mieux:
            meilleure, mieux = audio, note
        if mieux >= BONNE_NOTE:
            break
    with tempfile.TemporaryDirectory() as tmp:
        w = os.path.join(tmp, 'a.wav')
        wav.write(w, voix.taux, (meilleure * 32767).astype(np.int16))
        filtre = (
            'silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
            'silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
            'loudnorm=I=-17:TP=-1.5,aresample=24000,apad=pad_dur=0.08'
        )
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-af', filtre, '-ac', '1', '-ar', '24000', '-b:a', '64k', sortie], check=True)
    return mieux


def main() -> None:
    phrases = json.load(open(os.path.join(DOSSIER, 'phrases.json'), encoding='utf-8'))
    voulus = {f'{qui}-{cle(t)}.mp3': (qui, t) for qui, moments in phrases.items() for liste in moments.values() for t in liste}
    for f in glob.glob(os.path.join(DOSSIER, '*.mp3')):
        if os.path.basename(f) not in voulus:
            os.remove(f)
    a_faire = {n: v for n, v in voulus.items() if '--refaire' in sys.argv or not os.path.exists(os.path.join(DOSSIER, n))}
    print(f'{len(voulus)} phrases, {len(a_faire)} à fabriquer.', flush=True)
    if not a_faire:
        return
    voix, controleur = Voix(), Controleur()
    for nom, (qui, texte) in a_faire.items():
        note = enregistrer(voix, controleur, qui, texte, os.path.join(DOSSIER, nom))
        print(f'{note:.2f} {qui} : {texte}', flush=True)


if __name__ == '__main__':
    main()
