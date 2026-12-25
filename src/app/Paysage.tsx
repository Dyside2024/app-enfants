const ETOILES = [
  [6, 12], [17, 30], [27, 8], [38, 22], [52, 6], [61, 27], [71, 12], [93, 34], [46, 40], [10, 48], [88, 52],
]

/** Le paysage derrière l'accueil et le menu. Ses couleurs suivent l'heure (accueil.css, data-moment). */
export function Paysage() {
  return (
    <div className="paysage" aria-hidden>
      {ETOILES.map(([x, y]) => (
        <i key={x} className="paysage-etoile" style={{ left: `${x}%`, top: `${y}%` }} />
      ))}
      <i className="paysage-astre" />
      <svg className="paysage-nuage un" viewBox="0 0 200 90"><path d="M30 86a28 28 0 0 1-2-56 44 44 0 0 1 82-10 34 34 0 0 1 50 24 21 21 0 0 1 8 42z" /></svg>
      <svg className="paysage-nuage deux" viewBox="0 0 200 90"><path d="M30 86a28 28 0 0 1-2-56 44 44 0 0 1 82-10 34 34 0 0 1 50 24 21 21 0 0 1 8 42z" /></svg>
      <svg className="paysage-collines" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMax slice">
        <path className="loin" d="M0 190Q180 40 400 150T820 110T1200 170V500H0Z" />
        <path className="milieu" d="M0 270Q250 130 560 240T1200 190V500H0Z" />
        <g>
          <path className="mur" d="M806 128h92v92h-92z" />
          <path className="toit" d="M790 132 852 76l62 56z" />
          <path className="porte" d="M842 172h22v48h-22z" />
          <path className="fenetre" d="M816 146h20v20h-20zM870 146h20v20h-20z" />
        </g>
        <g className="arbres">
          <path className="tronc" d="M336 190h14v44h-14zM402 206h12v36h-12zM966 176h14v44h-14z" />
          <circle cx="343" cy="160" r="42" />
          <circle cx="408" cy="184" r="32" />
          <circle cx="973" cy="144" r="44" />
        </g>
        <path className="pres" d="M0 340Q300 220 640 290T1200 280V500H0Z" />
      </svg>
    </div>
  )
}
