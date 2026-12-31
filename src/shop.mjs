// Page « Boutique » : l'abonnement VIP et les services. Tout y est « Non dispo » jusqu'à ce que static/js/ogrines.js et
// services.js lisent les prix sur le serveur : une offre que le serveur ne vend pas le reste.
import { panel, shopTabs } from "./layout.mjs";
import { ICONS, crown } from "./shop-icons.mjs";

export const SUBSCRIPTIONS = [["week", "1 semaine"], ["month", "1 mois"], ["quarter", "3 mois"],
  ["half-year", "6 mois"], ["year", "1 an"]]
  .map(([id, duration], index) => ({ id: `vip/${id}`, title: duration, detail: "Abonnement VIP", icon: crown(index + 1) }));

/** Les services de la boutique de Dofus qui ont un sens en 1.29 : ni visage, ni alliance, ni transfert (il n'y a qu'un serveur). */
export const SERVICES = [
  { id: "service/name", title: "Changement de nom", detail: "Un nouveau nom pour ton personnage", icon: ICONS.name },
  { id: "service/gender", title: "Changement de sexe", detail: "Ton personnage passe d'un sexe à l'autre", icon: ICONS.gender },
  { id: "service/colors", title: "Changement de couleurs", detail: "Les trois couleurs de ton personnage", icon: ICONS.colors },
  { id: "service/new-life", title: "Pack Nouvelle vie", detail: "Nom, sexe et couleurs d'un seul coup", icon: ICONS.newLife },
  { id: "service/breed", title: "Changement de classe", detail: "Le même personnage dans une autre classe", icon: ICONS.breed },
  { id: "service/guild", title: "Changement de nom de guilde", detail: "Un nouveau nom pour ta guilde", icon: ICONS.guild },
  { id: "service/transfer", title: "Transfert de compte", detail: "Ton personnage passe sur un autre compte", icon: ICONS.account },
  { id: "service/slot", title: "Emplacement de personnage", detail: "Un personnage de plus sur ton compte", icon: ICONS.slot },
  { id: "service/restore", title: "Restauration de personnage", detail: "Retrouve un personnage supprimé", icon: ICONS.restore },
];

function shelf(offers, className) {
  return `<ul class="shop-shelf ${className}">${offers.map((offer) => `<li class="shop-offer"${offer.id ? ` data-offer="${offer.id}"` : ""}>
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
    body: `${shopTabs("shop")}
<div data-shop>
<p data-shop-closed>La boutique ouvrira plus tard. En attendant, voici ce qu'elle proposera. Rien ne s'y paiera en argent réel.</p>
<div data-shop-open hidden>
  <p>Tout se paie en <strong>ogrines</strong>, jamais en argent réel. Elles appartiennent à ton compte : tous tes personnages
  partagent le même solde. Elles se gagnent à la <a href="/wheel/">roue</a>, une fois par jour. Elles ne s'échangent pas entre joueurs et ne se changent pas en kamas.</p>
  <p class="ogrine-wallet" data-wallet></p>
</div>
<p class="account-message" data-message role="status" hidden></p>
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
<section class="service-panel" data-transfers hidden></section>
<section class="service-panel" data-service-form hidden></section>
${shelf(SERVICES, "shop-services")}
</div>`,
  });
}
