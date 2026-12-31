import { image, type ImageId } from '../mondes/images'

/** Une image de l'app, dans une bulle ou une carte. */
export const Dessin = ({ id }: { id: ImageId }) => <svg viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: image(id) }} />
export const Croix = () => <svg viewBox="0 0 64 64" aria-hidden><path d="M17 17l30 30M47 17L17 47" stroke="#fff" strokeWidth="10" strokeLinecap="round" /></svg>
export const Coche = () => <svg viewBox="0 0 64 64" aria-hidden><path d="M13 34l13 13 26-30" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
export const Fleche = ({ gauche }: { gauche?: boolean }) => <svg viewBox="0 0 64 64" aria-hidden><path d={gauche ? 'M40 12L20 32l20 20' : 'M24 12l20 20-20 20'} stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
