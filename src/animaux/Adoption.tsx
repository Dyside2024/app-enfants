import { useState } from 'react'
import { createPortal } from 'react-dom'
import { jouerCri, jouerPop } from '../ui/bruitages'
import { ANIMAUX } from './animaux'
import { Coche, Dessin, Fleche } from './Dessin'
import { COLLIERS } from './dessinsColliers'
import type { Choix, EcranAnimal } from './ecrans'
import { LIBRES } from './etat'
import { imageCollier } from './images'
import { nomAuHasard } from './noms'
import { usePanneau } from './usePanneau'
import { vignette } from './vignettes'

const ETAPES = ['animal', 'couleur', 'collier', 'nom', 'oui'] as const

/** Créer son animal : lequel (un de ceux qu'il n'a pas encore), sa couleur, son collier, son nom. On le voit en vrai derrière. */
export default function Adoption({ vue }: { vue: Extract<EcranAnimal, { sorte: 'adoption' }> }) {
  const { commencer, vrai } = usePanneau()
  const pris = vue.deja.map((a) => a.nom)
  const [n, setN] = useState(0)
  const [choix, setChoix] = useState<Choix | null>(null)
  const [nom, setNom] = useState(() => nomAuHasard(...pris))
  const etape = ETAPES[n]
  const prendre = (c: Choix) => {
    setChoix(c)
    vue.montrer(c)
    jouerPop()
  }
  const propre = nom.trim().replace(/\s+/g, ' ')
  const suite = () => {
    if (etape !== 'oui') return setN(n + 1)
    vue.adopter(choix!, propre)
  }
  return createPortal(
    <div className="an-adoption" data-etape={etape} onPointerDownCapture={commencer}>
      <div className="an-points" aria-hidden>{ETAPES.slice(0, 4).map((e, i) => <i key={e} className={i < n ? 'fait' : i === n ? 'ici' : ''} />)}</div>
      {etape === 'animal' && (
        <div className="an-grille dix">
          {Object.entries(ANIMAUX).map(([id, a]) => {
            // Ceux qu'il a déjà restent là, avec leur couleur et leur nom : on voit ceux qui manquent.
            const ami = vue.deja.find((q) => q.id === id)
            if (ami) return (
              <button key={id} data-muet className="ami" aria-label={`${ami.nom}, déjà à la maison`} onClick={vrai(() => jouerCri(id))}>
                <img src={vignette(id, ami.teinte)} alt="" />
                <b>{ami.nom}</b>
                <i aria-hidden><Coche /></i>
              </button>
            )
            return <button key={id} data-muet className={choix?.id === id ? 'choisi' : ''} aria-label={a.nom} onClick={vrai(() => {
              prendre({ id, teinte: 0, collier: choix?.collier ?? 'rouge' })
              jouerCri(id)
            })}>
              <img src={vignette(id, 0)} alt="" />
              <b>{a.nom}</b>
            </button>
          })}
        </div>
      )}
      {etape === 'couleur' && choix && (
        <div className="an-grille trois">
          {ANIMAUX[choix.id].teintes.map(([t], i) => (
            <button key={t} data-muet className={choix.teinte === i ? 'choisi' : ''} aria-label={t} onClick={vrai(() => prendre({ ...choix, teinte: i }))}>
              <img src={vignette(choix.id, i)} alt="" />
              <b>{t}</b>
            </button>
          ))}
        </div>
      )}
      {etape === 'collier' && choix && (
        <div className="an-grille six">
          {LIBRES.map((c) => (
            <button key={c} data-muet className={choix.collier === c ? 'choisi' : ''} aria-label={COLLIERS[c].nom} onClick={vrai(() => prendre({ ...choix, collier: c }))}>
              <svg viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: imageCollier(c) }} />
            </button>
          ))}
        </div>
      )}
      {etape === 'nom' && (
        <form className="an-nom" onSubmit={(e) => {
          e.preventDefault()
          ;(document.activeElement as HTMLElement | null)?.blur()
        }}>
          <input value={nom} maxLength={14} aria-label="Le nom de ton animal" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" onChange={(e) => setNom(e.target.value)} onFocus={(e) => e.target.select()} />
          <button type="button" data-muet aria-label="Un autre nom" onClick={vrai(() => {
            setNom(nomAuHasard(nom, ...pris))
            jouerPop()
          })}><Dessin id="de" /></button>
        </form>
      )}
      {etape === 'oui' && (
        <div className="an-oui">
          <b>{propre}</b>
          <p>Ton ami pour toujours ?</p>
        </div>
      )}
      <div className="an-suite">
        {n > 0 && <button className="non" aria-label="Revenir" onClick={vrai(() => setN(n - 1))}><Fleche gauche /></button>}
        {choix && (etape !== 'nom' || propre) && (
          <button className={'oui' + (etape === 'oui' ? ' coeur' : '')} aria-label={etape === 'oui' ? "L'adopter" : 'Continuer'} onClick={vrai(suite)}>
            {etape === 'oui' ? <Dessin id="coeur" /> : etape === 'nom' ? <Coche /> : <Fleche />}
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}
