import type { Ref } from 'react'
import type { Rencontre } from './famille/famille'
import { image, type ImageId } from './famille/images'
import type { Jeu } from './famille/jeux'

/* Les images à toucher près d'un personnage : une petite bulle quand on s'approche, puis trois ou quatre grosses images. */

export function Dessin({ id }: { id: ImageId }) {
  return <svg viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: image(id) }} />
}

export function BulleParler({ ref, chat, onToucher }: { ref: Ref<HTMLButtonElement>; chat: boolean; onToucher: () => void }) {
  return (
    <button ref={ref} className="ap-parler" aria-label={chat ? 'Alma' : 'Parler'} onClick={onToucher}>
      <span><Dessin id={chat ? 'patte' : 'parler'} /></span>
    </button>
  )
}

export function Choix({ ref, rencontre, demande, onChoisir, onVerrou }: { ref: Ref<HTMLDivElement>; rencontre: Rencontre; demande?: string; onChoisir: (j: Jeu) => void; onVerrou: (j: Jeu) => void }) {
  return (
    <div ref={ref} className="ap-choix">
      {rencontre.jeux.map((j, i) => {
        const ferme = rencontre.verrous?.includes(j.id)
        return (
          <button key={j.id} className={ferme ? 'verrouille' : j.id === demande ? 'demande' : ''} style={{ animationDelay: `${i * 60}ms` }} aria-label={j.nom + (ferme ? ', verrouillé' : '')} onClick={() => (ferme ? onVerrou(j) : onChoisir(j))}>
            <Dessin id={j.image} />
            {ferme && <span className="ap-cadenas"><Dessin id="cadenas" /></span>}
          </button>
        )
      })}
    </div>
  )
}
