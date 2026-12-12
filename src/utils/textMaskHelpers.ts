export type TextMaskPositionPreset = "bottom" | "lower-mid" | "top" | "custom";

export interface TextMaskRegion {
  id: string;
  enabled: boolean;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  blurStrength: number;
  featherPct: number;
  opacity: number;
  positionPreset: TextMaskPositionPreset;
}

export interface TextMaskConfig {
  enabled: boolean;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  blurStrength: number;
  featherPct: number;
  opacity: number;
  positionPreset: TextMaskPositionPreset;
  regions?: TextMaskRegion[];
  activeRegionId?: string;
}

export const TEXT_MASK_PRESETS: Array<{
  key: Exclude<TextMaskPositionPreset, "custom">;
  label: string;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
}> = [
  { key: "bottom", label: "ក្រោម (អក្សរដើម)", xPct: 50, yPct: 87, widthPct: 78, heightPct: 12 },
  { key: "lower-mid", label: "ក្រោមកណ្តាល", xPct: 50, yPct: 77, widthPct: 74, heightPct: 13 },
  { key: "top", label: "លើ (ចំណងជើង)", xPct: 50, yPct: 12, widthPct: 72, heightPct: 11 },
];

export const TEXT_MASK_MAX_PANELS = 6;

const TEXT_MASK_DEFAULT_SLOTS: Array<{
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  positionPreset: TextMaskPositionPreset;
}> = [
  { xPct: 50, yPct: 87, widthPct: 78, heightPct: 12, positionPreset: "bottom" },
  { xPct: 50, yPct: 12, widthPct: 72, heightPct: 11, positionPreset: "top" },
  { xPct: 50, yPct: 73, widthPct: 74, heightPct: 11, positionPreset: "lower-mid" },
  { xPct: 50, yPct: 26, widthPct: 64, heightPct: 10, positionPreset: "custom" },
  { xPct: 50, yPct: 50, widthPct: 60, heightPct: 10, positionPreset: "custom" },
  { xPct: 24, yPct: 18, widthPct: 36, heightPct: 9, positionPreset: "custom" },
];

export function createDefaultTextMaskRegion(
  index: number,
  overrides?: Partial<TextMaskRegion>
): TextMaskRegion {
  const slot =
    TEXT_MASK_DEFAULT_SLOTS[index] ??
    TEXT_MASK_DEFAULT_SLOTS[index % TEXT_MASK_DEFAULT_SLOTS.length];
  return {
    id: `mask-${index + 1}`,
    enabled: true,
    xPct: slot.xPct,
    yPct: slot.yPct,
    widthPct: slot.widthPct,
    heightPct: slot.heightPct,
    blurStrength: 20,
    featherPct: 30,
    opacity: 0.96,
    positionPreset: slot.positionPreset,
    ...overrides,
  };
}

export const DEFAULT_TEXT_MASK_CONFIG: TextMaskConfig = {
  enabled: false,
  xPct: 50,
  yPct: 87,
  widthPct: 78,
  heightPct: 12,
  blurStrength: 20,
  featherPct: 30,
  opacity: 0.96,
  positionPreset: "bottom",
  regions: [createDefaultTextMaskRegion(0)],
  activeRegionId: "mask-1",
};

function syncTopLevelTextMaskFields(
  config: TextMaskConfig,
  regions: TextMaskRegion[],
  activeRegionId: string
): TextMaskConfig & { regions: TextMaskRegion[]; activeRegionId: string } {
  const primary = regions[0] ?? createDefaultTextMaskRegion(0);
  return {
    ...config,
    xPct: primary.xPct,
    yPct: primary.yPct,
    widthPct: primary.widthPct,
    heightPct: primary.heightPct,
    blurStrength: primary.blurStrength,
    featherPct: primary.featherPct,
    opacity: primary.opacity,
    positionPreset: primary.positionPreset,
    regions,
    activeRegionId,
  };
}

export function normalizeTextMaskConfig(
  config?: TextMaskConfig | null
): TextMaskConfig & { regions: TextMaskRegion[]; activeRegionId: string } {
  if (!config) {
    const first = createDefaultTextMaskRegion(0);
    return syncTopLevelTextMaskFields(DEFAULT_TEXT_MASK_CONFIG, [first], first.id);
  }

  const rawRegions =
    Array.isArray(config.regions) && config.regions.length > 0
      ? config.regions
      : [
          {
            id: "mask-1",
            enabled: true,
            xPct: config.xPct,
            yPct: config.yPct,
            widthPct: config.widthPct,
            heightPct: config.heightPct,
            blurStrength: config.blurStrength,
            featherPct: config.featherPct,
            opacity: config.opacity,
            positionPreset: config.positionPreset,
          },
        ];

  const seenIds = new Set<string>();
  const regions: TextMaskRegion[] = rawRegions
    .slice(0, TEXT_MASK_MAX_PANELS)
    .map((r, idx) => {
      let id =
        typeof r.id === "string" && r.id.trim() ? r.id.trim() : `mask-${idx + 1}`;
      while (seenIds.has(id)) {
        id = `mask-${idx + 1}-${seenIds.size + 1}`;
      }
      seenIds.add(id);
      return {
        id,
        enabled: r.enabled !== false,
        xPct: Number.isFinite(r.xPct) ? r.xPct : 50,
        yPct: Number.isFinite(r.yPct) ? r.yPct : 87,
        widthPct: Number.isFinite(r.widthPct) ? r.widthPct : 78,
        heightPct: Number.isFinite(r.heightPct) ? r.heightPct : 12,
        blurStrength: Number.isFinite(r.blurStrength) ? r.blurStrength : 20,
        featherPct: Number.isFinite(r.featherPct) ? r.featherPct : 30,
        opacity: Number.isFinite(r.opacity) ? r.opacity : 0.96,
        positionPreset: r.positionPreset || "custom",
      };
    });

  const activeRegionId =
    config.activeRegionId && regions.some((r) => r.id === config.activeRegionId)
      ? config.activeRegionId
      : regions[0].id;

  return syncTopLevelTextMaskFields(config, regions, activeRegionId);
}

export function getActiveTextMaskRegions(
  config?: TextMaskConfig | null
): TextMaskRegion[] {
  if (!config || !config.enabled) return [];
  return normalizeTextMaskConfig(config).regions.filter((r) => r.enabled);
}

export function setTextMaskPanelCount(
  config: TextMaskConfig,
  count: number
): TextMaskConfig & { regions: TextMaskRegion[]; activeRegionId: string } {
  const targetCount = Math.min(TEXT_MASK_MAX_PANELS, Math.max(1, Math.round(count)));
  const norm = normalizeTextMaskConfig(config);
  const prevLen = norm.regions.length;
  const nextRegions: TextMaskRegion[] = [];

  for (let i = 0; i < targetCount; i++) {
    if (i < prevLen) {
      nextRegions.push({ ...norm.regions[i], enabled: true });
    } else {
      const existingIds = new Set(nextRegions.map((r) => r.id));
      let nextId = `mask-${i + 1}`;
      let suffix = i + 1;
      while (existingIds.has(nextId)) {
        suffix += 1;
        nextId = `mask-${suffix}`;
      }
      nextRegions.push(createDefaultTextMaskRegion(i, { id: nextId }));
    }
  }

  const nextActiveId =
    targetCount > prevLen
      ? nextRegions[targetCount - 1].id
      : nextRegions.some((r) => r.id === norm.activeRegionId)
      ? norm.activeRegionId
      : nextRegions[0].id;

  return syncTopLevelTextMaskFields(
    { ...norm, enabled: true },
    nextRegions,
    nextActiveId
  );
}

export function addTextMaskPanel(
  config: TextMaskConfig
): TextMaskConfig & { regions: TextMaskRegion[]; activeRegionId: string } {
  const norm = normalizeTextMaskConfig(config);
  if (norm.regions.length >= TEXT_MASK_MAX_PANELS) {
    return { ...norm, enabled: true };
  }
  return setTextMaskPanelCount(norm, norm.regions.length + 1);
}

export function updateTextMaskRegion(
  config: TextMaskConfig,
  regionId: string,
  patch: Partial<TextMaskRegion>
): TextMaskConfig & { regions: TextMaskRegion[]; activeRegionId: string } {
  const norm = normalizeTextMaskConfig(config);
  const nextRegions = norm.regions.map((r) =>
    r.id === regionId ? { ...r, ...patch, id: r.id } : r
  );
  return syncTopLevelTextMaskFields(norm, nextRegions, regionId);
}

export function selectTextMaskRegion(
  config: TextMaskConfig,
  regionId: string
): TextMaskConfig & { regions: TextMaskRegion[]; activeRegionId: string } {
  const norm = normalizeTextMaskConfig(config);
  const exists = norm.regions.some((r) => r.id === regionId);
  return syncTopLevelTextMaskFields(
    norm,
    norm.regions,
    exists ? regionId : norm.activeRegionId
  );
}

export function removeTextMaskRegion(
  config: TextMaskConfig,
  regionId: string
): TextMaskConfig & { regions: TextMaskRegion[]; activeRegionId: string } {
  const norm = normalizeTextMaskConfig(config);
  if (norm.regions.length <= 1) {
    return { ...norm, enabled: false };
  }
  const idx = norm.regions.findIndex((r) => r.id === regionId);
  const nextRegions = norm.regions.filter((r) => r.id !== regionId);
  const nextActiveId =
    norm.activeRegionId === regionId
      ? nextRegions[Math.max(0, Math.min(idx, nextRegions.length - 1))].id
      : norm.activeRegionId;
  return syncTopLevelTextMaskFields(norm, nextRegions, nextActiveId);
}
