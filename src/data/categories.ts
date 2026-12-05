export const categories = [
  { id: 'writing', title: 'Writing', illustration: 'illustrations/writing.svg' },
  { id: 'photography', title: 'Photography', illustration: 'illustrations/photography.svg' },
  { id: 'video', title: 'Video', illustration: 'illustrations/video.svg' },
  { id: 'animation', title: 'Animation', illustration: 'illustrations/animation.svg' },
  { id: '3d', title: '3D', illustration: 'illustrations/3d.svg' },
  { id: 'metal', title: 'Metal', illustration: 'illustrations/metal.svg' },
  { id: 'drawing', title: 'Drawing', illustration: 'illustrations/drawing.svg' },
  { id: 'sewing', title: 'Sewing', illustration: 'illustrations/sewing.svg' },
] as const;

export type Category = (typeof categories)[number];
