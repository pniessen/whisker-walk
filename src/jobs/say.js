// THE JOB CARD'S NEXT-STEP LINE (the owner, 2026-12-10): one plain sentence for the open step, from the recipe's `kidSays`, put into the word table
// (id job.say.<job>.<step>) so a word set may say its own. {Act}/{act} is the one button on the device in her hands, {Jump}/{jump} the jump.
// A lazy file (the job runner's chunk).
import { sayPhrase, inputKind, padText } from './tools.js';

const BUTTONS = {
  keys: { act: 'press E', jump: 'press Space' },
  touch: { act: 'tap the button', jump: 'tap the paw' },
  pad: { act: 'press ⟦interact⟧', jump: 'press ⟦jump⟧' },
};

export function createStepSay(/** @type {{ id: string, steps: readonly { kidSays?: string }[] }} */ recipe, /** @type {HTMLElement | undefined} */ hudRoot) {
  const kind = () => /** @type {keyof typeof BUTTONS} */ (inputKind() === 'pad' ? 'pad' : hudRoot?.ownerDocument?.body?.classList?.contains('touch-mode') ? 'touch' : 'keys');
  let shown = kind();
  return {
    changed: () => kind() !== shown,
    line(/** @type {number} */ i) {
      shown = kind();
      const words = recipe.steps[i]?.kidSays;
      if (!words) return '';
      const buttons = BUTTONS[shown];
      return padText(sayPhrase(`job.say.${recipe.id}.${i}`, words).replace(/\{(act|jump)\}/gi, (_, /** @type {string} */ k) => {
        const text = buttons[/** @type {'act' | 'jump'} */ (k.toLowerCase())];
        return k[0] === k[0].toUpperCase() ? text[0].toUpperCase() + text.slice(1) : text;
      }));
    },
  };
}
