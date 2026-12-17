// Umbriago calculation module: pure functions, no side effects.
// Derived values (poäng, contest winners, running score, warnings) are
// calculated from a Round here and never stored (SPEC.md §6).

export * from './types.ts';
export * from './strokes.ts';
export * from './hole.ts';
export * from './round.ts';
export * from './settlement.ts';
