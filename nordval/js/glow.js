import * as T from 'three';
/** Light that is added to the picture. The alpha channel tells the reflection pass how wet the road is, so glowing things must leave it alone:
    plain additive blending raised it and turned the whole quad behind the tail lamps into a mirror. */
export const GLOW = { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
