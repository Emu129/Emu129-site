// Page « Boutique » : une vitrine de l'abonnement VIP et des services. Rien ne s'achète encore : tout y est « Non dispo ».
import { panel } from "./layout.mjs";
import { ICONS, crown } from "./shop-icons.mjs";

export const SUBSCRIPTIONS = ["1 semaine", "1 mois", "3 mois", "6 mois", "1 an"]
  .map((duration, index) => ({ title: duration, detail: "Abonnement VIP", icon: crown(index + 1) }));

/** Les services de la boutique de Dofus qui ont un sens en 1.29 : ni visage, ni alliance, ni transfert (il n'y a qu'un serveur). */
export const SERVICES = [
  { title: "Changement de nom", detail: "Un nouveau nom pour ton personnage", icon: ICONS.name },
  { title: "Changement de sexe", detail: "Ton personnage passe d'un sexe à l'autre", icon: ICONS.gender },
  { title: "Changement de couleurs", detail: "Les trois couleurs de ton personnage", icon: ICONS.colors },
  { title: "Pack Nouvelle vie", detail: "Nom, sexe et couleurs d'un seul coup", icon: ICONS.newLife },
  { title: "Changement de classe", detail: "Le même personnage dans une autre classe", icon: ICONS.breed },
  { title: "Changement de nom de guilde", detail: "Un nouveau nom pour ta guilde", icon: ICONS.guild },
  { title: "Transfert de compte", detail: "Ton personnage passe sur un autre compte", icon: ICONS.account },
  { title: "Emplacement de personnage", detail: "Un personnage de plus sur ton compte", icon: ICONS.slot },
  { title: "Restauration de personnage", detail: "Retrouve un personnage supprimé", icon: ICONS.restore },
];

function shelf(offers, className) {
  return `<ul class="shop-shelf ${className}">${offers.map((offer) => `<li class="shop-offer">
  <span class="shop-medal">${offer.icon}</span>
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
  <li>le <strong class="shop-vip">canal VIP</strong> du tchat, en bleu (<code>/v</code>) : tout le monde le lit, seuls les VIP y écrivent ;</li>
  <li>sa <strong class="shop-vip">banque</strong> ouverte de n'importe où, par le bouton de l'inventaire ou <code>/banque</code>, au même prix qu'au guichet ;</li>
  <li>la <strong class="shop-vip">liste des zaaps</strong> ouverte de n'importe où, par le bouton Zaaps du « + » ou <code>/zaap</code>, vers les zaaps déjà découverts et au prix normal ;</li>
  <li>le titre <strong class="shop-vip">VIP</strong> en couleur au-dessus de son personnage, à choisir dans la fenêtre Titres.</li>
</ul>
${shelf(SUBSCRIPTIONS, "shop-subscriptions")}
<h2 id="services">Services</h2>
${shelf(SERVICES, "shop-services")}`,
  });
}
