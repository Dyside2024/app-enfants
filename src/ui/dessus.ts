/**
 * Ce qui est posé par-dessus la 3D (flèche, tête de l'enfant, carte de la quête) : une bulle glissée dessous ne se touche plus.
 * Les places sont relues deux fois par seconde seulement, pour ne pas ralentir l'image.
 */
const SELECTEUR = '.bouton-retour, .changer-enfant, .ap-raccourcis button, .ap-quete[data-pose], .mo-quete[data-pose]'
const RELIRE = 500

export class Dessus {
  private zones: DOMRect[] = []
  private lu = -Infinity

  /** Le bas de ce qui cache un rond posé là (en points de l'écran), ou 0 si rien ne le cache. */
  cache(x: number, y: number, rayon: number): number {
    const t = performance.now()
    if (t - this.lu > RELIRE) {
      this.lu = t
      this.zones = [...document.querySelectorAll(SELECTEUR)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0)
    }
    let bas = 0
    for (const r of this.zones) if (x + rayon > r.left && x - rayon < r.right && y + rayon > r.top && y - rayon < r.bottom) bas = Math.max(bas, r.bottom)
    return bas
  }

  /** La hauteur où poser une bulle pour qu'on puisse la toucher : juste sous ce qui la cachait. `proche` : la grosse bulle. */
  sous(x: number, y: number, proche: boolean): number {
    const bas = proche ? this.cache(x, y - 36, 45) : this.cache(x, y, 22)
    return bas ? bas + (proche ? 94 : 40) : y
  }
}
