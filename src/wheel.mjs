// Page « Roue » : un tour par jour, qui donne des ogrines. static/js/wheel.js lit les lots sur le serveur et dessine la roue ;
// c'est le serveur qui tire le lot.
import { panel, shopTabs } from "./layout.mjs";

export function wheelPage() {
  return panel({
    title: "Roue des ogrines",
    className: "wheel",
    body: `${shopTabs("wheel")}
<div data-wheel>
<p data-wheel-closed>La roue n'est pas encore ouverte. Reviens bientôt !</p>
<div data-wheel-open hidden>
  <p>Un tour gratuit par compte et par jour. Il revient à minuit, heure de Paris, et un tour non joué est perdu.</p>
  <div class="wheel-game">
    <div class="wheel-frame">
      <span class="wheel-pointer" aria-hidden="true"></span>
      <div class="wheel-disc" data-disc aria-hidden="true"></div>
    </div>
    <div class="wheel-side">
      <p class="ogrine-wallet" data-wallet></p>
      <div data-turn></div>
      <p class="wheel-result" data-result role="status"></p>
      <h2>Les lots</h2>
      <div data-prizes></div>
    </div>
  </div>
</div>
</div>`,
  });
}
