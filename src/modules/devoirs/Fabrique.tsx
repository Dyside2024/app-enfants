import { useEffect, useMemo, useRef, useState } from 'react'
import type { Profil } from '../../stockage/db'
import { dire } from './sonsSyllabes'
import { auHasard, syllabesPossibles, type Son } from './contenu'
import { Seance, useConsigne, Verdict } from './Seance'

interface Question {
  consonne: Son
  voyelle: Son
}

function creer(vus: Set<string>): Question[] {
  const possibles = syllabesPossibles(vus)
  if (possibles.length < 3) return []
  return Array.from({ length: 6 }, () => auHasard(possibles))
}

function UneQuestion({ q, vus, terminer }: { q: Question; vus: Set<string>; terminer: (ok: boolean) => void }) {
  const possibles = useMemo(() => syllabesPossibles(vus), [vus])
  const consonnes = useMemo(() => [...new Map(possibles.map((p) => [p.consonne.id, p.consonne])).values()], [possibles])
  const voyelles = useMemo(() => [...new Map(possibles.map((p) => [p.voyelle.id, p.voyelle])).values()], [possibles])
  const [c, setC] = useState<Son | null>(null)
  const [v, setV] = useState<Son | null>(null)
  const [verdict, setVerdict] = useState<boolean | null>(null)
  const premierEssai = useRef(true)
  // Sorti juste après une erreur : rien ne doit se passer après.
  const encore = useRef(0)
  useEffect(() => () => clearTimeout(encore.current), [])
  const cible = q.consonne.id + q.voyelle.id

  useConsigne(() => dire(['Fabrique la syllabe :', { syllabe: cible }]), () => dire([{ syllabe: cible }]))

  const choisir = (son: Son, type: 'consonne' | 'voyelle') => {
    if (verdict === true) return
    const nc = type === 'consonne' ? son : c
    const nv = type === 'voyelle' ? son : v
    setC(nc)
    setV(nv)
    if (!nc || !nv) {
      // Une voyelle toute seule se dit bien ; une consonne seule, non.
      if (type === 'voyelle') dire([{ syllabe: son.id }])
      return
    }
    const faite = nc.id + nv.id
    if (faite === cible) {
      setVerdict(true)
      dire([{ syllabe: faite }, 'Bravo !'])
      terminer(premierEssai.current)
    } else {
      premierEssai.current = false
      setVerdict(false)
      dire(['Tu as fabriqué', { syllabe: faite }, 'Écoute encore :', { syllabe: cible }])
      encore.current = window.setTimeout(() => {
        setC(null)
        setV(null)
        setVerdict(null)
      }, 1800)
    }
  }

  return (
    <div className="dv-fabrique">
      <button className="dv-ecouter" onClick={() => dire([{ syllabe: cible }])}>🔊 Écoute</button>
      <div className="dv-cases">
        <span className={'dv-case' + (c ? ' pleine' : '')}>{c?.id ?? ''}</span>
        <span className={'dv-case voyelle' + (v ? ' pleine' : '')}>{v?.id ?? ''}</span>
      </div>
      <div className="dv-lettres">
        {consonnes.map((s) => (
          <button key={s.id} className={'dv-lettre' + (c?.id === s.id ? ' choisie' : '')} onClick={() => choisir(s, 'consonne')}>{s.id}</button>
        ))}
      </div>
      <div className="dv-lettres voyelles">
        {voyelles.map((s) => (
          <button key={s.id} className={'dv-lettre voyelle' + (v?.id === s.id ? ' choisie' : '')} onClick={() => choisir(s, 'voyelle')}>{s.id}</button>
        ))}
      </div>
      <Verdict bon={verdict} />
    </div>
  )
}

export function Fabrique({ profil, vus, onRetour }: { profil: Profil; vus: Set<string>; onRetour: () => void }) {
  return (
    <Seance
      profil={profil}
      exercice="fabrique"
      titre="Fabrique de syllabes"
      icone="🧩"
      creerQuestions={() => creer(vus)}
      rendre={(q, terminer) => <UneQuestion q={q} vus={vus} terminer={terminer} />}
      onRetour={onRetour}
    />
  )
}
