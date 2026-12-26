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

export function Choix({ ref, rencontre, demande, onChoisir }: { ref: Ref<HTMLDivElement>; rencontre: Rencontre; demande?: string; onChoisir: (j: Jeu) => void }) {
  return (
    <div ref={ref} className="ap-choix">
      {rencontre.jeux.map((j, i) => (
        <button key={j.id} className={j.id === demande ? 'demande' : ''} style={{ animationDelay: `${i * 60}ms` }} aria-label={j.nom} onClick={() => onChoisir(j)}>
          <Dessin id={j.image} />
        </button>
      ))}
    </div>
  )
}
