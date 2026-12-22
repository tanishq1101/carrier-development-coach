/** Kept apart from the engine so the interview room can show them without the question bank reaching the browser. */

export type Dimension = "specificity" | "structure" | "insight" | "signal";

export const DIMENSIONS: Record<Dimension, string> = {
  specificity: "Specifics",
  structure: "Structure",
  insight: "Reasoning",
  signal: "Answering the question",
};

/** How a fix starts when it only lists the missing points. */
export const NOT_COVERED = "You didn't cover: ";
