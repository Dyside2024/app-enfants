import { Component, type ReactNode } from 'react'

/** Une panne pendant l'affichage de la 3D ne doit jamais laisser un écran vide. */
export class Filet extends Component<{ secours: () => void; children: ReactNode }, { panne: boolean }> {
  state = { panne: false }
  static getDerivedStateFromError = () => ({ panne: true })
  componentDidCatch() {
    this.props.secours()
  }
  render() {
    return this.state.panne ? null : this.props.children
  }
}
