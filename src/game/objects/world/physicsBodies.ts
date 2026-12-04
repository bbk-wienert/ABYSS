import Phaser from 'phaser';

type ArcadeObject = Phaser.Physics.Arcade.Image | Phaser.Physics.Arcade.Sprite;

/** The dynamic Arcade body of an object created via `physics.add.*`; throws otherwise. */
export function requireDynamicBody(object: ArcadeObject): Phaser.Physics.Arcade.Body {
  const body = object.body;
  if (!(body instanceof Phaser.Physics.Arcade.Body)) {
    throw new Error('Expected a dynamic Arcade body');
  }
  return body;
}

/**
 * Gives an Arcade game object a circular body of `radiusU` world units centred
 * on its origin (its x/y – the feet pivot for character frames), independent of texture size and display scale (Arcade body
 * sizes and offsets are in unscaled texture pixels).
 */
export function setCircleBody(object: ArcadeObject, radiusU: number): void {
  const scale = Math.abs(object.scaleX) > 0 ? Math.abs(object.scaleX) : 1;
  const sourceRadius = radiusU / scale;
  requireDynamicBody(object).setCircle(sourceRadius, object.displayOriginX - sourceRadius, object.displayOriginY - sourceRadius);
}
