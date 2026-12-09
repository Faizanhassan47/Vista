/** Standard CT Hounsfield ranges for threshold presets (display aid, not a diagnosis). */
export const HU_TISSUE_PRESETS = [
  {
    id: 'air',
    label: 'Air',
    min: -1000,
    max: -990,
    rangeLabel: '−1000',
    use: 'Very low attenuation. A density filter, not an airway segmentation.',
  },
  {
    id: 'lung',
    label: 'Lung parenchyma',
    min: -950,
    max: -400,
    rangeLabel: '−950 to −400',
    use: 'Low-attenuation range often used for aerated lung. Not an automatic lung segmentation.',
  },
  {
    id: 'fat',
    label: 'Fat (adipose tissue)',
    min: -190,
    max: -30,
    rangeLabel: '−190 to −30',
    use: 'Body composition and visceral fat analysis',
  },
  {
    id: 'water',
    label: 'Water / CSF',
    min: 0,
    max: 15,
    rangeLabel: '0 to +15',
    use: 'Fluid collections, cysts, and brain ventricles',
  },
  {
    id: 'soft',
    label: 'Soft tissue & muscle',
    min: 10,
    max: 100,
    rangeLabel: '+10 to +100',
    use: 'A soft-tissue attenuation band. It does not identify a specific organ or fluid.',
  },
  {
    id: 'contrast',
    label: 'Higher soft tissue',
    min: 100,
    max: 400,
    rangeLabel: '+100 to +400',
    use: 'A higher attenuation band. It does not identify contrast, blood, or vessels.',
  },
  {
    id: 'cancellous',
    label: 'Cancellous (spongy) bone',
    min: 150,
    max: 400,
    rangeLabel: '+150 to +400',
    use: 'Inner bone structure and trabecular analysis',
  },
  {
    id: 'cortical',
    label: 'Cortical (dense) bone',
    min: 400,
    max: 2000,
    rangeLabel: '+400 to +2000',
    use: 'High attenuation often seen in dense bone. Other materials can share this range.',
  },
  {
    id: 'metal',
    label: 'Metal / implants',
    min: 3000,
    max: 8000,
    rangeLabel: '> +3000',
    use: 'Dental fillings, prosthetics, and artifact masking',
  },
];

export function findHuTissuePreset(id) {
  return HU_TISSUE_PRESETS.find((item) => item.id === id) || null;
}
