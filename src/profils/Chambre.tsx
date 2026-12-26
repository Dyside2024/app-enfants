/** La chambre des enfants, derrière la garde-robe. Ses couleurs suivent l'heure (garde-robe.css, data-moment). */
export function Chambre() {
  return (
    <div className="paysage chambre" aria-hidden>
      <svg viewBox="0 0 1200 800" preserveAspectRatio="xMinYMax slice">
        <path className="ch-mur" d="M0-900h1200V640H0z" />
        <g className="ch-motif">
          {Array.from({ length: 40 }, (_, i) => (
            <circle key={i} cx={60 + (i % 8) * 150 + (Math.floor(i / 8) % 2) * 75} cy={-330 + Math.floor(i / 8) * 110} r="7" />
          ))}
          {Array.from({ length: 24 }, (_, i) => (
            <circle key={i} cx={60 + (i % 8) * 150 + (Math.floor(i / 8) % 2) * 75} cy={220 + Math.floor(i / 8) * 110} r="7" />
          ))}
        </g>
        <path className="ch-sol" d="M0 640h1200v900H0z" />
        <path className="ch-lames" d="M0 690h1200M0 752h1200M0 830h1200M180 640v50M520 640v50M900 640v50M60 690v62M400 690v62M760 690v62M1090 690v62M250 752v78M640 752v78M980 752v78" />
        <path className="ch-plinthe" d="M0 622h1200v20H0z" />

        {/* La fenêtre, avec la tour Eiffel au loin */}
        <g transform="translate(590 180)">
          <path className="ch-ciel" d="M0 0h230v270H0z" />
          <circle className="ch-astre" cx="62" cy="58" r="24" />
          <path className="ch-tour" d="M150 78l-5 62-10 42-20 48h16q19-34 38 0h16l-20-48-10-42zM141 140h18v7h-18zM130 184h40v8h-40z" />
          <path className="ch-toits" d="M0 270v-46l14-18h46l14 18v-10h40v14l16-20h48l14 20v-12h38v54z" />
          <path className="ch-blanc" d="M-14-14h258v298H-14zM0 0v270h108V0zM122 0v270h108V0z" fillRule="evenodd" />
          <path className="ch-blanc" d="M-28 280h286v18H-28z" />
          <path className="ch-rideau" d="M-62-34H20Q24 120-20 300h-42zM292-34h-82Q206 120 250 300h42z" />
          <path className="ch-bois" d="M-80-46h390v12H-80z" />
        </g>

        {/* Le lit superposé blanc */}
        <g>
          <path className="ch-ombre" d="M22 648h468v14H22z" />
          <path className="ch-creux" d="M46 250h420v360H46z" />
          <path className="ch-rose" d="M46 318q0-24 26-24h394v72H46z" />
          <path className="ch-jaune" d="M52 300q0-26 28-26h54q28 0 28 26v14H52z" />
          <path className="ch-bleu" d="M46 530q0-24 26-24h394v72H46z" />
          <path className="ch-jaune" d="M52 512q0-26 28-26h54q28 0 28 26v14H52z" />
          <g className="ch-lapin"><circle cx="408" cy="268" r="24" /><ellipse cx="398" cy="232" rx="8" ry="24" /><ellipse cx="418" cy="232" rx="8" ry="24" /></g>
          <path className="ch-blanc" d="M24 200h26v450H24zM462 200h26v450h-26zM36 348h440v34H36zM36 566h440v36H36zM36 250h330v16H36z" />
          <path className="ch-blanc" d="M356 236h14v412h-14zM432 236h14v412h-14zM360 420h80v13h-80zM360 480h80v13h-80zM360 540h80v13h-80z" />
          <path className="ch-lignes" d="M36 382h440M36 602h440M356 382v184M446 382v184" />
        </g>

        {/* L'étagère et le coffre à jouets */}
        <g transform="translate(930 330)">
          <path className="ch-blanc" d="M0 0h230v310H0z" />
          <path className="ch-creux" d="M14 14h202v84H14zM14 112h202v84H14zM14 210h202v88H14z" />
          <path className="ch-rose" d="M26 34h18v64H26zM80 28h16v70H80zM150 126h18v70h-18z" />
          <path className="ch-bleu" d="M46 24h16v74H46zM98 40h20v58H98zM170 134h16v62h-16z" />
          <path className="ch-jaune" d="M64 38h14v60H64zM132 132h16v64h-16z" />
          <circle className="ch-ballon" cx="176" cy="70" r="28" />
          <path className="ch-bois" d="M30 146h70v50H30zM30 236h170v62H30z" />
        </g>

        <ellipse className="ch-tapis" cx="300" cy="742" rx="330" ry="50" />
        <ellipse className="ch-tapis petit" cx="300" cy="742" rx="250" ry="36" />

        {/* La guirlande */}
        <path className="ch-fil" d="M0 96Q150 176 300 110T600 100T900 104T1200 90" />
        <g className="ch-fanions">
          {[[40, 116], [110, 138], [180, 142], [250, 128], [330, 98], [410, 76], [490, 72], [570, 90], [650, 114], [730, 128], [810, 124], [880, 107], [960, 88], [1040, 78], [1120, 80]].map(([x, y]) => (
            <path key={x} d={`M${x - 22} ${y}h44l-22 46z`} />
          ))}
        </g>
      </svg>
    </div>
  )
}
