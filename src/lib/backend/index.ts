import { mockBackend } from "./mock";
import type { Backend } from "./types";

export type * from "./types";

/** True while the pages run on sample data instead of AWS. */
export const usingMocks = true;

export const backend: Backend = mockBackend;
