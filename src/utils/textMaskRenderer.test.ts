import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_TEXT_MASK_CONFIG,
  TEXT_MASK_MAX_PANELS,
  addTextMaskPanel,
  getActiveTextMaskRegions,
  normalizeTextMaskConfig,
  removeTextMaskRegion,
  selectTextMaskRegion,
  setTextMaskPanelCount,
  updateTextMaskRegion,
  type TextMaskConfig,
} from "./textMaskHelpers";

describe("Multi-panel TextMaskConfig helpers", () => {
  it("normalizes legacy single-panel TextMaskConfig without regions array", () => {
    const legacy: TextMaskConfig = {
      enabled: true,
      xPct: 48,
      yPct: 85,
      widthPct: 70,
      heightPct: 14,
      blurStrength: 24,
      featherPct: 28,
      opacity: 0.9,
      positionPreset: "bottom",
    };

    const norm = normalizeTextMaskConfig(legacy);
    assert.equal(norm.regions.length, 1);
    assert.equal(norm.activeRegionId, "mask-1");
    assert.equal(norm.regions[0].xPct, 48);
    assert.equal(norm.regions[0].blurStrength, 24);
    assert.equal(getActiveTextMaskRegions(legacy).length, 1);
  });

  it("supports switching to 1, 2, and 3 panels with non-overlapping default slots", () => {
    let cfg = setTextMaskPanelCount(DEFAULT_TEXT_MASK_CONFIG, 2);
    assert.equal(cfg.enabled, true);
    assert.equal(cfg.regions.length, 2);
    assert.equal(cfg.activeRegionId, "mask-2");
    assert.equal(cfg.regions[0].positionPreset, "bottom");
    assert.equal(cfg.regions[1].positionPreset, "top");

    cfg = setTextMaskPanelCount(cfg, 3);
    assert.equal(cfg.regions.length, 3);
    assert.equal(cfg.activeRegionId, "mask-3");
    assert.equal(cfg.regions[2].positionPreset, "lower-mid");

    const active = getActiveTextMaskRegions(cfg);
    assert.equal(active.length, 3);
  });

  it("preserves custom coordinates of existing panels when growing or shrinking", () => {
    let cfg = setTextMaskPanelCount(DEFAULT_TEXT_MASK_CONFIG, 1);
    cfg = updateTextMaskRegion(cfg, "mask-1", {
      xPct: 33,
      yPct: 80,
      blurStrength: 30,
      positionPreset: "custom",
    });

    cfg = setTextMaskPanelCount(cfg, 3);
    assert.equal(cfg.regions[0].xPct, 33);
    assert.equal(cfg.regions[0].yPct, 80);
    assert.equal(cfg.regions[0].blurStrength, 30);

    cfg = setTextMaskPanelCount(cfg, 1);
    assert.equal(cfg.regions.length, 1);
    assert.equal(cfg.regions[0].xPct, 33);
    assert.equal(cfg.activeRegionId, "mask-1");
  });

  it("adds panels up to TEXT_MASK_MAX_PANELS and removes specific panels cleanly", () => {
    let cfg: TextMaskConfig = { ...DEFAULT_TEXT_MASK_CONFIG, enabled: true };
    for (let i = 0; i < TEXT_MASK_MAX_PANELS + 2; i++) {
      cfg = addTextMaskPanel(cfg);
    }
    const norm = normalizeTextMaskConfig(cfg);
    assert.equal(norm.regions.length, TEXT_MASK_MAX_PANELS);

    const afterSelect = selectTextMaskRegion(norm, "mask-2");
    assert.equal(afterSelect.activeRegionId, "mask-2");

    const afterRemove = removeTextMaskRegion(afterSelect, "mask-2");
    assert.equal(afterRemove.regions.length, TEXT_MASK_MAX_PANELS - 1);
    assert.equal(
      afterRemove.regions.some((r) => r.id === "mask-2"),
      false
    );
  });

  it("returns empty active regions when master enabled is false", () => {
    const cfg = setTextMaskPanelCount(DEFAULT_TEXT_MASK_CONFIG, 3);
    const disabled: TextMaskConfig = { ...cfg, enabled: false };
    assert.equal(getActiveTextMaskRegions(disabled).length, 0);
  });
});
