export const COLORS = { background: '#101820', panel: '#18272b', border: '#293b3d', text: '#e9eee8', muted: '#82918e', gold: '#d4a85f', table: '#214c42', card: '#eff0e6', red: '#d44d58', ink: '#17242a' };
export const colorForSuit = (suit) => suit === '\u2665' || suit === '\u2666' ? COLORS.red : COLORS.ink;
