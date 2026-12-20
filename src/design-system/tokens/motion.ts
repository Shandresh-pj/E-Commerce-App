export const MOTION = {
  instant: { duration: 100 },
  press: { duration: 120, scale: 0.97 },
  fast: { duration: 200 },
  categorySwitch: { duration: 220, bezier: [0.22, 1, 0.36, 1] as const },
  standard: { duration: 300 },
  emphasis: { duration: 450 },
  modal: { duration: 350 },
  page: { duration: 400 },

  spring: {
    gentle: { damping: 15, stiffness: 120, mass: 1 },
    bouncy: { damping: 10, stiffness: 180, mass: 0.8 },
    stiff: { damping: 20, stiffness: 250, mass: 1.2 },
    sheet: { damping: 22, stiffness: 240, mass: 0.9 },
  },
} as const;

export type MotionDuration = keyof typeof MOTION;
