import { ShaderChunk } from 'three'

/*
 * Les ombres des jeux en 3D, comme dans la vraie vie : nettes au pied d'un objet, de plus en plus floues quand ce qui
 * les fait est haut. (L'appartement et les mondes ont la leur, réglée au centimètre : voir eclairage.ts.)
 */
const LECTURES = /shadow = \(\s*texture\( shadowMap[\s\S]*?\) \* 0\.2;/

/** À appeler avant de fabriquer la première matière. Une seule fois suffit, pour toutes les scènes. */
export function adoucirLesOmbres() {
  ShaderChunk.shadowmap_pars_fragment = ShaderChunk.shadowmap_pars_fragment.replace(LECTURES, `
    // Y a-t-il, tout autour, quelque chose de nettement plus haut ?
    vec3 plusHaut = vec3( shadowCoord.xy, shadowCoord.z - 0.018 );
    float libre = 0.0;
    for ( int i = 0; i < 3; i ++ ) libre += texture( shadowMap, plusHaut + vec3( vogelDiskSample( i, 3, phi ) * radius * 3.0, 0.0 ) );
    radius *= mix( 2.6, 0.9, libre / 3.0 );
    shadow = 0.0;
    for ( int i = 0; i < 6; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 6, phi ) * radius, shadowCoord.z ) );
    shadow /= 6.0;`)
}
adoucirLesOmbres()
