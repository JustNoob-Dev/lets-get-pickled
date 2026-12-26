// Data-driven Illustrated Court Stages & Perspective Alignment Config
// Adding a new stage only requires one entry here + its image in assets/backgrounds/!

export const DEFAULT_COURT_ALIGNMENT = {
  farBaselineV:  0.443, // 255px on 1024x576
  farKitchenV:   0.524, // 302px
  netFloorV:     0.576, // 332px (z = 0)
  netTopV:       0.486, // 280px
  nearKitchenV:  0.646, // 372px
  nearBaselineV: 0.898, // 517px
  farLeftU:      0.354, // 362px
  farRightU:     0.646, // 662px
  nearLeftU:     0.088, //  90px
  nearRightU:    0.912, // 934px
  netLeftU:      0.258, // 264px
  netRightU:     0.742, // 760px
  centerU:       0.500, // 512px
};

export const STAGES = [
  {
    id: 'barangay_day',
    name: 'Brgy. Covered Court (Day)',
    shortName: 'Barangay Day',
    subtitle: 'Sunny Afternoon · Drifting Clouds',
    image: './assets/backgrounds/barangay_day.jpg',
    timeOfDay: 'afternoon',
    filter: 'none',
    ambient: 'clouds',
    courtAlignment: { ...DEFAULT_COURT_ALIGNMENT },
  },
  {
    id: 'barangay_fiesta_night',
    name: 'Brgy. Fiesta Night',
    shortName: 'Fiesta Night',
    subtitle: 'Evening Lights · Flickering String Lights',
    image: './assets/backgrounds/barangay_day.jpg',
    timeOfDay: 'evening',
    filter: 'brightness(0.62) saturate(1.18) hue-rotate(-14deg) contrast(1.08)',
    ambient: 'lights',
    courtAlignment: { ...DEFAULT_COURT_ALIGNMENT },
  },
];

export function getStageById(id) {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}
