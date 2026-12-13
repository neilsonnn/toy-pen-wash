import {fitMeasurements} from "./figure-fit.js"
// Studio and the procedural model share the same editable measurements.
// Widths are measured across the whole body, distances in centimetres.
export const measures=[
  ['shoulders','Shoulder span',25.8,24,28,.1],
  ['rib','Rib cage',22.6,21,24,.1],
  ['waist','Waist width',20.3,18.8,22,.1],
  ['hips','Hip width',29.6,28.8,31.4,.1],
  ['arm','Arm fullness',1,.92,1.08],
  ['calf','Calf fullness',1,.90,1.12],
  ['hem','Hem height',51,44,56,.5],
  ['cut','Open back',1,.76,1.16],
  ['strap','Strap width',1,.76,1.18],
  ['fold','Fabric folds',1,.15,1.4],
]
export const portraitMeasures=[
  ['jaw','Jaw width',1,.84,1.16],
  ['cheek','Cheek width',1,.94,1.06],
  ['nose','Nose profile',1,.65,1.35],
  ['eyes','Eye size',1,.88,1.1],
  ['spacing','Eye spacing',1,.92,1.08],
  ['fringeLength','Fringe length',1,.78,1.1],
  ['fringeWidth','Fringe width',1,.84,1.06],
  ['tailLength','Ponytail length',1,.55,1.35],
  ['tailVolume','Ponytail volume',1,.78,1.2],
  ['crownVolume','Crown volume',1,.96,1.09],
]
export const dressSections=[['Body & dress',measures],['Face & hair',portraitMeasures]]
export function pattern(values) {
  return fitMeasurements(dressSections,values)
}
