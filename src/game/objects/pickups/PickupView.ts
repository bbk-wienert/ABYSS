import type Phaser from 'phaser';
import { ART_PIXEL_SIZE } from '@/shared/canon';
import type { EssenceOrbSize as OrbSize, EssenceRules } from '@/shared/content';
import { PLACEHOLDER_TEXTURE_KEYS } from '../../assets/placeholderTextures';
import { loadedGroup, type LoadedFrameGroup } from '../../assets/spriteFrames';
import type { PickupField, PickupKind } from '../../systems/pickupField';
import { orbSizeForValue } from '../../systems/progression';

/** Pickups lie on the ground: below actors of the same y. */
const PICKUP_DEPTH_OFFSET = -40;
const ORB_SIZES: readonly OrbSize[] = ['small', 'medium', 'large'];
const OTHER_TEXTURES: Readonly<Record<Exclude<PickupKind, 'essence'>, string>> = {
  heal_vial: PLACEHOLDER_TEXTURE_KEYS.healVial,
  spark_lure: PLACEHOLDER_TEXTURE_KEYS.sparkLure,
  lightshard: PLACEHOLDER_TEXTURE_KEYS.lightshard,
};

/**
 * Renders the pickup pool: one Image per slot, created on first use and kept.
 * Essence orbs use the `pickup_essence_orb_<size>` frames of the core atlas
 * (size from the orb value, animated), otherwise placeholders. Textures are
 * only switched when the slot's generation changes.
 */
export class PickupView {
  private readonly images: (Phaser.GameObjects.Image | null)[];
  private readonly seenGeneration: Int32Array;
  private readonly orbSize: (OrbSize | null)[];
  private readonly orbFrames: ReadonlyMap<OrbSize, LoadedFrameGroup>;
  private readonly scene: Phaser.Scene;
  private readonly field: PickupField;
  private readonly essenceRules: EssenceRules;
  private readonly animationFps: number;
  private animationFrame = 0;

  constructor(scene: Phaser.Scene, field: PickupField, essenceRules: EssenceRules, animationFps: number) {
    this.scene = scene;
    this.field = field;
    this.essenceRules = essenceRules;
    this.animationFps = animationFps;
    const capacity = field.slots.length;
    this.images = new Array<Phaser.GameObjects.Image | null>(capacity).fill(null);
    this.seenGeneration = new Int32Array(capacity).fill(-1);
    this.orbSize = new Array<OrbSize | null>(capacity).fill(null);
    const frames = new Map<OrbSize, LoadedFrameGroup>();
    for (const size of ORB_SIZES) {
      const group = loadedGroup(scene.textures, `pickup_essence_orb_${size}`);
      if (group !== undefined) {
        frames.set(size, group);
      }
    }
    this.orbFrames = frames;
  }

  /** `time` in game seconds (animation stops with pause and hit-stop). */
  sync(time: number): void {
    const animationFrame = Math.floor(time * this.animationFps);
    const advance = animationFrame !== this.animationFrame;
    this.animationFrame = animationFrame;
    const slots = this.field.slots;
    for (let index = 0; index < slots.length; index += 1) {
      const slot = slots[index];
      if (slot === undefined) {
        continue;
      }
      let image = this.images[index] ?? null;
      if (!slot.active) {
        if (image !== null && image.visible) {
          image.setVisible(false);
          this.seenGeneration[index] = -1;
        }
        continue;
      }
      if (image === null) {
        image = this.scene.add.image(0, 0, PLACEHOLDER_TEXTURE_KEYS.essence).setScale(ART_PIXEL_SIZE);
        this.images[index] = image;
      }
      if (this.seenGeneration[index] !== slot.generation) {
        this.seenGeneration[index] = slot.generation;
        this.applyTexture(index, image, slot.kind, slot.value, animationFrame);
        image.setVisible(true);
      } else if (advance && slot.kind === 'essence') {
        this.applyOrbFrame(index, image, animationFrame);
      }
      image.setPosition(slot.x, slot.y);
      image.setDepth(slot.y + PICKUP_DEPTH_OFFSET);
    }
  }

  destroy(): void {
    for (const image of this.images) {
      image?.destroy();
    }
    this.images.fill(null);
  }

  private applyTexture(index: number, image: Phaser.GameObjects.Image, kind: PickupKind, value: number, frame: number): void {
    if (kind !== 'essence') {
      this.orbSize[index] = null;
      image.setTexture(OTHER_TEXTURES[kind]);
      return;
    }
    const size = orbSizeForValue(value, this.essenceRules);
    this.orbSize[index] = size;
    if (!this.orbFrames.has(size)) {
      image.setTexture(PLACEHOLDER_TEXTURE_KEYS.essence);
      return;
    }
    this.applyOrbFrame(index, image, frame);
  }

  private applyOrbFrame(index: number, image: Phaser.GameObjects.Image, frame: number): void {
    const size = this.orbSize[index];
    const group = size === null || size === undefined ? undefined : this.orbFrames.get(size);
    if (group === undefined) {
      return;
    }
    // Offset per slot so orbs do not pulse in sync.
    const name = group.frames[(frame + index) % group.frames.length];
    if (name !== undefined) {
      image.setTexture(group.atlas, name);
    }
  }
}
