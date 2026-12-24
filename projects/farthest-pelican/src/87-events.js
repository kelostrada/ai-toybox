/* things happen in the drawing; lettering, captions and sound listen in */
const listeners = [], say = (what, x) => { for (const f of listeners) f(what, x); };
