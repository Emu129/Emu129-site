// Dessins de la boutique, dans l'esprit du jeu : aplats colorés et contour brun. Le cadre rond est fait par la feuille de style.
const INK = "#3b2210";

const icon = (body) => `<svg class="shop-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" `
  + `fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

const character = (x, y, color, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">
  <path d="M-10 13c0-8 4-12 10-12s10 4 10 12z" fill="${color}"/><circle cy="-6" r="7" fill="#f7cfa0"/>
  <path d="M-7-6c0-6 3-9 7-9s7 3 7 9c-3-1-5-3-6-5-2 3-5 4-8 5z" fill="#7a4a1e"/></g>`;

const star = (x, y, size) => `<path transform="translate(${x} ${y}) scale(${size})" stroke-width="${1.4 / size}"
  d="M0-5 1.5-1.6 5-1.4 2.3 1 3.1 4.6 0 2.7-3.1 4.6-2.3 1-5-1.4-1.5-1.6z" fill="#fff3a8"/>`;

const arrow = (d, color) => `<path d="${d}" stroke="${INK}" stroke-width="6"/><path d="${d}" stroke="${color}" stroke-width="2.6"/>`;

/** La couronne de l'abonnement, avec une étoile de plus à chaque durée. */
export function crown(stars) {
  const first = 24 - (stars - 1) * 4;
  return icon(`<path d="M8 32 5 13l10 7 9-13 9 13 10-7-3 19z" fill="#ffc928"/>
<path d="M10.5 29 9 20l7 4 8-11v16z" fill="#ffe27a" stroke="none"/>
<circle cx="5" cy="12" r="2.5" fill="#e8413a"/><circle cx="24" cy="7" r="3" fill="#4f8dff"/><circle cx="43" cy="12" r="2.5" fill="#e8413a"/>
<path d="M8 28h32v5H8z" fill="#f09a1a"/>
${Array.from({ length: stars }, (_, index) => star(first + index * 8, 40, 0.8)).join("")}`);
}

export const ICONS = {
  name: icon(`<path d="M9 8h23l6 6v27H9z" fill="#fff6dc"/><path d="M14 17h13M14 23h16M14 29h8" stroke="#b08a55"/>
<path d="m21 38 2-8L38 13l6 5-15 17z" fill="#4f8dff"/><path d="m21 38 2-8 6 5z" fill="#f7cfa0"/>`),
  gender: icon(`<circle cx="18" cy="20" r="9" stroke="${INK}" stroke-width="8"/><path d="M18 29v13M12 36h12" stroke="${INK}" stroke-width="8"/>
<circle cx="29" cy="24" r="9" stroke="${INK}" stroke-width="8"/><path d="m35.5 17.5 7-8M35 8.500h8v8" stroke="${INK}" stroke-width="8"/>
<circle cx="29" cy="24" r="9" stroke="#5aa2ff" stroke-width="4"/><path d="m35.5 17.5 7-8M35 8.500h8v8" stroke="#5aa2ff" stroke-width="4"/>
<circle cx="18" cy="20" r="9" stroke="#ff7fb0" stroke-width="4"/><path d="M18 29v13M12 36h12" stroke="#ff7fb0" stroke-width="4"/>`),
  colors: icon(`<path d="M24 7C12 7 5 15 5 25s8 16 17 16c4 0 5-2 4-5s0-6 4-6h6c5 0 7-3 7-7C43 14 35 7 24 7z" fill="#e0a45c"/>
<circle cx="14" cy="21" r="3.6" fill="#e8413a"/><circle cx="23" cy="14.5" r="3.6" fill="#ffc928"/><circle cx="33" cy="18" r="3.6" fill="#4f8dff"/>
<circle cx="15" cy="31" r="3.6" fill="#79c22b"/>`),
  newLife: icon(`<path d="M8 22h32v19H8z" fill="#e8413a"/><path d="M5 15h38v8H5z" fill="#ff6a55"/><path d="M20 15h8v26h-8z" fill="#ffc928"/>
<path d="M24 15c-4-10-14-10-13-4 1 4 8 4 13 4zM24 15c4-10 14-10 13-4-1 4-8 4-13 4z" fill="#ffc928"/>`),
  breed: icon(`<path d="M6 8c7 3 13 3 20 0 2 13-1 24-10 28C7 32 4 21 6 8z" fill="#fff6dc"/><path d="M11 18h3M18 18h3M12 26c3 3 6 3 8 0"/>
<path d="M23 14c7 3 13 3 20 0 2 13-1 24-10 28-9-4-12-15-10-28z" fill="#f08a12"/><path d="m27 23 4 2M39 23l-4 2M29 34c2-3 6-3 8 0"/>`),
  guild: icon(`<path d="M10 5v38" stroke-width="4"/><path d="M12 8h29l-6 11 6 11H12z" fill="#7b4fc4"/>
<path d="M19 13h11v7c0 4-3 6-5.5 7-2.5-1-5.5-3-5.5-7z" fill="#ffc928"/>`),
  account: icon(`${character(13, 27, "#4f8dff")}${character(36, 27, "#79c22b", 0.9)}${arrow("M15 7.500h17M27.5 3.500l5 4-5 4", "#ffc928")}`),
  slot: icon(`${character(19, 26, "#f08a12", 1.25)}<circle cx="36" cy="34" r="9" fill="#79c22b"/><path d="M36 29v10M31 34h10" stroke="#fff" stroke-width="3"/>`),
  restore: icon(`${character(24, 27, "#b58cf0", 0.95)}${arrow("M9.5 34A18 18 0 1 0 8 17M7 8.500v9.500h9.5", "#79c22b")}`),
};
