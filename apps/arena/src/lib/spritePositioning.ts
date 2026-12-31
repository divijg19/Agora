/**
 * Sprite Positioning Constants
 * Centralized values for setup silhouettes, transitions, and combat sprites
 */

// Setup Screen Silhouette Values
export const SETUP_HEIGHT_VH = 80;
export const SETUP_X_OFFSET_SELECTED = 250; // magnitude (left: -250, right: +250)
export const SETUP_X_OFFSET_IDLE = 50; // magnitude (left: -50, right: +50)
export const FIGHTER_ECONOMIST_Y_OFFSET_PERCENT = 4;

// Sprite Transition Bridge Values
export const TRANSITION_DURATION_MS = 600;
export const TRANSITION_INITIAL_X_OFFSET = 300;
export const TRANSITION_INITIAL_Y_VIEWPORT = "20vh";
export const TRANSITION_INITIAL_SCALE = 2.5;

/**
 * Calculate the bridge's starting Y position in pixels for a given viewport.
 * This keeps the transition's first frame proportional to the same screen size.
 */
export function getTransitionStartYPixels(viewportHeight: number): number {
  return Math.round(viewportHeight * 0.2);
}

/**
 * Get the sprite Y offset percentage for a fighter
 * @param fighterId - The fighter's ID
 * @returns "4%" for economist, "0%" for others
 */
export function getFighterYOffset(fighterId: string): string {
  return fighterId === "economist"
    ? `${FIGHTER_ECONOMIST_Y_OFFSET_PERCENT}%`
    : "0%";
}
