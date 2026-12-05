export const categories = [
  { id: 'writing', title: 'writing', illustration: 'illustrations/writing.svg' },
  { id: 'photography', title: 'photography', illustration: 'illustrations/photography.svg' },
  { id: 'video', title: 'video', illustration: 'illustrations/video.svg' },
  { id: 'animation', title: 'animation', illustration: 'illustrations/animation.svg' },
  { id: '3d', title: '3d', illustration: 'illustrations/3d.svg' },
  { id: 'metal', title: 'metal', illustration: 'illustrations/metal.svg' },
  { id: 'drawing', title: 'drawing', illustration: 'illustrations/drawing.svg' },
  { id: 'sewing', title: 'sewing', illustration: 'illustrations/sewing.svg' },
] as const;

export type Category = (typeof categories)[number];
