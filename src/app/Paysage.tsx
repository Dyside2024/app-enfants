const ETOILES = [
  [6, 12], [17, 30], [27, 8], [38, 22], [52, 6], [61, 27], [71, 12], [93, 34], [46, 40], [10, 48], [88, 52],
]

const ARBRES = [[343, 160, 46], [408, 188, 34], [973, 144, 48]]
const BRINS = [[70, 372], [190, 330], [262, 420], [420, 318], [520, 392], [640, 350], [742, 430], [830, 352], [930, 398], [1060, 340], [1140, 410]]
const FLEURS: [number, number, string][] = [[118, 396, '#fff4cf'], [232, 362, '#ff9db8'], [330, 440, '#ffd84d'], [470, 350, '#ffffff'], [588, 424, '#ff9db8'], [690, 372, '#ffd84d'], [792, 396, '#ffffff'], [884, 446, '#ff9db8'], [1000, 366, '#ffd84d'], [1100, 446, '#ffffff']]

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
        <path className="lumiere" d="M0 190Q180 40 400 150T820 110T1200 170V190Q1010 60 820 134T400 176Q180 70 0 216Z" />
        <path className="milieu" d="M0 270Q250 130 560 240T1200 190V500H0Z" />
        <path className="lumiere" d="M0 270Q250 130 560 240T1200 190V212Q880 390 560 266T0 300Z" />
        <circle className="fumee" cx="879" cy="76" r="11" />
        <circle className="fumee b" cx="879" cy="76" r="11" />
        <circle className="fumee c" cx="879" cy="76" r="11" />
        <g>
          <path className="ombre" d="M796 214h118l26 12H812z" />
          <path className="toit" d="M870 80h18v34h-18z" />
          <path className="mur" d="M806 128h92v92h-92z" />
          <path className="ombre" d="M806 132h92v12h-92zM878 144h20v76h-20z" />
          <path className="toit" d="M790 132 852 76l62 56z" />
          <path className="lumiere" d="M790 132 852 76l8 7-54 49z" />
          <path className="porte" d="M842 172h22v48h-22z" />
          <path className="fenetre" d="M816 146h20v20h-20zM870 146h20v20h-20z" />
        </g>
        <g className="arbres">
          {ARBRES.map(([x, y, r]) => (
            <g key={x} className="arbre">
              <path className="tronc" d={`M${x - r * 0.15} ${y + r * 0.6}h${r * 0.3}l${r * 0.06} ${r * 1.12}h${-r * 0.42}z`} />
              <circle cx={x - r * 0.42} cy={y + r * 0.24} r={r * 0.62} />
              <circle cx={x + r * 0.45} cy={y + r * 0.2} r={r * 0.6} />
              <circle cx={x} cy={y - r * 0.16} r={r * 0.82} />
              <path className="ombre" d={`M${x - r} ${y + r * 0.3}a${r * 0.62} ${r * 0.62} 0 0 0 ${r} ${r * 0.38}a${r * 0.6} ${r * 0.6} 0 0 0 ${r * 1.02}-${r * 0.6}q-${r * 0.9} ${r * 0.62}-${r * 2.02} ${r * 0.22}z`} />
              <circle className="lumiere" cx={x - r * 0.24} cy={y - r * 0.42} r={r * 0.44} />
            </g>
          ))}
        </g>
        <path className="pres" d="M0 340Q300 220 640 290T1200 280V500H0Z" />
        <path className="lumiere" d="M0 340Q300 220 640 290T1200 280V300Q980 370 640 314T0 368Z" />
        <path className="brins" d={BRINS.map(([x, y]) => `M${x} ${y}q-2-9-8-13M${x} ${y}v-17M${x} ${y}q2-9 8-13`).join('')} />
        <g className="fleurs">
          {FLEURS.map(([x, y, c]) => (
            <circle key={x} cx={x} cy={y} r="6" fill={c} />
          ))}
        </g>
      </svg>
    </div>
  )
}
