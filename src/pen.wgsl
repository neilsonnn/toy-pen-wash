// Color an existing mark with the wash under its nib. Work in the same
// display RGB as the paper. Blue felt picks up indigo, skin a warm umber,
// and an empty reserve leaves a neutral, slightly diluted charcoal.
fn penStain(base:vec3f, wet:vec3f, tint:f32) -> vec3f {
  let light=dot(wet,vec3f(.25,.63,.12));
  let hue=wet-light;
  let chroma=hue/(1.+2.4*abs(hue));
  let stain=base*(.61+.67*light)+.051*light+.51*chroma;
  return mix(base,clamp(stain,vec3f(.035),vec3f(.54)),tint);
}
