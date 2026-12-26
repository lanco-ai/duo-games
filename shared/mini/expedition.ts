// Public, seat-safe additions to mini views for the eight expedition boards.
// Only marks and effects are sent. Face-down pieces never enter this type.
export interface Expedition {
  stage: 0 | 1 | 2;
  title: string;
  rule: string;
  event: string;
  marks: number[];
  secondary?: number[];
  last?: number[];
  // For gift selection: target cell -> full effect. Omit unavailable locks.
  seals?: Record<number, number[]>;
  hand?: number;
  source?: number;
  routes?: Record<number, number[]>;
  // Geometry only. In dark chess this contains covered cell indices, not faces.
  covered?: number[][];
  links?: Record<number, number[]>;
}
