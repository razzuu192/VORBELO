export const LEGAL_DOCS = ["terms", "privacy", "ai", "cookies", "deletion", "copyright", "contact"] as const;
export type LegalDoc = (typeof LEGAL_DOCS)[number];

/**
 * A small text format, so lawyers and translators can edit documents without
 * touching components: "## " starts a heading, "- " a list item, anything else
 * is a paragraph. {{name}} is filled from configuration, or shown as a visible
 * [OWNER ACTION REQUIRED] marker when it is missing.
 */
export type LegalTexts = Record<LegalDoc, string>;

/** Date of the last change to any document. Update it with the text. */
export const LEGAL_UPDATED = "2026-12-22";
