/**
 * Product feature flags. Keep feature code in place when disabled —
 * only hide entry points and user-facing mentions.
 */
export const COVER_LETTERS_ENABLED = false;

/** App home / overview page. When off, signed-in users land on My CVs. */
export const DASHBOARD_ENABLED = false;

/** Standalone AI Assistant hub. Coaching still exists inside the CV editor. */
export const AI_ASSISTANT_ENABLED = false;

/** Canonical post-auth landing path while Dashboard is hidden. */
export const APP_HOME_PATH = DASHBOARD_ENABLED ? "/dashboard" : "/cvs";
