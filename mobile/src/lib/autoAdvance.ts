/* When a sign-up answer is complete enough to open the next question by
   itself. Pages where more can still be added (several sports, training
   days, an optional target weight) return null and wait for the button. */

import type { Draft, QuestionId } from '../components/onboarding/questions';

/** Long enough to see the answer land, and to swallow a double tap. */
export const BEAT = 250;
/** Weight can end in a decimal, so it waits for a pause in the typing. */
export const PAUSE = 1200;

// Lebanese numbers have a known length. Others vary, so they wait for Enter or the button.
const LEBANESE = /^(0?3\d{6}|[78]\d{7})$/;

/** Milliseconds to wait after `patch` before moving on, or null to stay. `draft` already holds the patch. */
export function advanceAfter(id: QuestionId, patch: Partial<Draft>, draft: Draft): number | null {
  switch (id) {
    case 'phone':
      return patch.phoneLocal != null && /^\+?961$/.test(draft.phoneCode.trim()) && LEBANESE.test(draft.phoneLocal.replace(/[\s-]/g, '')) ? BEAT : null;
    case 'birth_date':
      return patch.dobYear?.length === 4 && draft.dobDay && draft.dobMonth ? BEAT : null;
    case 'body': {
      const h = Number(draft.height.replace(',', '.'));
      const w = draft.weight.trim();
      const kg = Number(w.replace(',', '.'));
      return patch.weight != null && h >= 100 && h <= 250 && /\d$/.test(w) && kg >= 30 && kg <= 300 ? PAUSE : null;
    }
    case 'gender':
    case 'activity':
    case 'job':
    case 'goal':
    case 'diet':
      return BEAT;
    case 'location':
      // Home with equipment still has to say which equipment.
      return patch.train_location && patch.train_location !== 'home_equipment' ? BEAT : null;
    default:
      return null;
  }
}
