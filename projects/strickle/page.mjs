// The page's own scripts, loaded into Node. Each hangs one name on the global object, as it does in a browser.
export const SITE = new URL('../../public/strickle/', import.meta.url);
for (const f of ['fem', 'profile', 'tuner', 'voice', 'shapes', 'music']) await import(new URL(`js/${f}.js`, SITE));
export const { FEM, Profile, Tuner, Voice, SHAPES, Music } = globalThis;

export const typed = (s) => ({ r: Float64Array.from(s.r), z: Float64Array.from(s.z), t: Float64Array.from(s.t) });
export const round = (s) => Object.fromEntries(['r', 'z', 't'].map((k) => [k, Array.from(s[k], (v) => +v.toFixed(4))]));
