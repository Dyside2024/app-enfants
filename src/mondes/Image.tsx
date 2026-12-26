import { image, type ImageId } from './images'

/** Une image à toucher, comprise sans lire. */
export function Image({ id }: { id: ImageId }) {
  return <svg viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: image(id) }} />
}
