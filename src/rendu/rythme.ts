/*
 * Combien d'images par seconde ? Dessiner la 3D est ce qui chauffe l'appareil et vide la batterie. Quand la vue bouge ou
 * que l'enfant joue : 60. Quand il est immobile et ne touche à rien : 30, l'œil ne voit que de petits gestes.
 * Quand plus personne n'a touché l'écran depuis deux minutes : 20. Le moindre toucher ramène tout de suite à 60.
 */
const VIF = 60
const CALME = 30
const VEILLE = 20
/** Combien de temps (ms) on reste à 60 après un toucher : en marchant ou en regardant, puis pendant un jeu. */
const APRES_TOUCHER = 4000
const APRES_JEU = 20_000
const ENDORMI = 120_000

let touche = performance.now()
const noter = () => {
  touche = performance.now()
}
for (const sorte of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) window.addEventListener(sorte, noter, { capture: true, passive: true })

export class Rythme {
  private derniere = -Infinity

  /** `mouvement` : la vue bouge. `jeu` : une activité est en cours. */
  static voulu(mouvement: boolean, jeu = false): number {
    const depuis = performance.now() - touche
    if (mouvement || depuis < (jeu ? APRES_JEU : APRES_TOUCHER)) return VIF
    return depuis > ENDORMI ? VEILLE : CALME
  }

  /** À appeler à chaque passage de l'écran (`t` : l'heure donnée par requestAnimationFrame) : faut-il dessiner cette fois ? */
  passe(t: number, voulu = VIF): boolean {
    // Quelques millisecondes de marge : l'écran n'est jamais parfaitement régulier.
    if (t - this.derniere < 1000 / voulu - 4) return false
    this.derniere = t
    return true
  }
}
