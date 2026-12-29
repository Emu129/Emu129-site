// Page « Boutique » : une vitrine de l'abonnement VIP et des services. Rien ne s'achète encore : tout y est « Non dispo ».
import { panel } from "./layout.mjs";

export const SUBSCRIPTIONS = ["1 semaine", "1 mois", "3 mois", "6 mois", "1 an"]
  .map((duration) => ({ title: duration, detail: "Abonnement VIP" }));

/** Les services de la boutique de Dofus qui ont un sens en 1.29 : ni visage, ni alliance. */
export const SERVICES = [
  { title: "Changement de nom", detail: "Un nouveau nom pour ton personnage" },
  { title: "Changement de sexe", detail: "Ton personnage passe d'un sexe à l'autre" },
  { title: "Changement de couleurs", detail: "Les trois couleurs de ton personnage" },
  { title: "Pack Nouvelle vie", detail: "Nom, sexe et couleurs d'un seul coup" },
  { title: "Changement de classe", detail: "Le même personnage dans une autre classe" },
  { title: "Changement de nom de guilde", detail: "Un nouveau nom pour ta guilde" },
  { title: "Transfert de serveur", detail: "Ton personnage change de serveur" },
  { title: "Transfert de compte", detail: "Ton personnage passe sur un autre compte" },
  { title: "Emplacement de personnage", detail: "Un personnage de plus sur ton compte" },
  { title: "Restauration de personnage", detail: "Retrouve un personnage supprimé" },
];

function shelf(offers) {
  return `<ul class="shop-shelf">${offers.map((offer) => `<li class="shop-offer">
  <strong>${offer.title}</strong>
  <span class="shop-detail">${offer.detail}</span>
  <span class="shop-unavailable">Non dispo</span>
</li>`).join("")}</ul>`;
}

export function shopPage() {
  return panel({
    title: "Boutique",
    className: "shop",
    body: `<p>La boutique ouvrira plus tard. En attendant, voici ce qu'elle proposera. Rien ne s'y paiera en argent réel.</p>
<h2 id="vip">Abonnement VIP</h2>
<p>Un joueur VIP a :</p>
<ul>
  <li>le <strong class="shop-vip">canal VIP</strong> du tchat, en bleu (<code>/v</code>) ;</li>
  <li>le titre <strong class="shop-vip">VIP</strong> en couleur au-dessus de son personnage, à choisir dans la fenêtre Titres.</li>
</ul>
${shelf(SUBSCRIPTIONS)}
<h2 id="services">Services</h2>
${shelf(SERVICES)}`,
  });
}
