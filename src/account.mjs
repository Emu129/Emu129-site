// Pages « Mon compte » et « Administration » : des coquilles statiques que static/js/account.js remplit en parlant
// à l'API des comptes du serveur Emu129 (/api/, relayée par le nginx de l'image Docker).
import { panel } from "./layout.mjs";

const NOSCRIPT = `<noscript><p class="account-message account-error">Cette page a besoin de JavaScript.</p></noscript>`;

export function accountPage() {
  return panel({
    title: "Mon compte",
    className: "account",
    body: `<div data-account-page>
${NOSCRIPT}
<p class="account-message" data-message hidden></p>

<section data-view="login" hidden>
  <p>Connecte-toi avec le nom de compte et le mot de passe que tu utilises en jeu.</p>
  <form class="account-form" data-form="login">
    <label>Nom de compte <input name="username" autocomplete="username" required maxlength="32"></label>
    <label>Mot de passe <input name="password" type="password" autocomplete="current-password" required></label>
    <button class="button" type="submit">Se connecter</button>
  </form>
  <div class="account-oidc" data-oidc hidden>
    <p class="small">ou, sans mot de passe du jeu :</p>
    <p><a class="button button-secondary" href="/api/oidc/login" data-oidc-link>Se connecter avec Authelia</a></p>
  </div>
  <p class="small">Pas encore de compte ? Demande à un maître du jeu de t'en créer un.</p>
  <p class="small">Mot de passe oublié ? Un maître du jeu peut t'en donner un nouveau.</p>
</section>

<section data-view="account" hidden>
  <ul class="account-facts">
    <li><span>Compte</span> <strong data-field="username"></strong></li>
    <li><span>Pseudo</span> <strong data-field="nickname"></strong></li>
    <li><span>Rang</span> <strong data-field="rank"></strong></li>
  </ul>
  <p class="cta-row">
    <a class="button button-secondary" href="/admin/" data-game-master-only hidden>Administration</a>
    <button class="button" type="button" data-action="logout">Se déconnecter</button>
  </p>

  <h2>Mes personnages</h2>
  <div class="table-scroll"><table data-characters>
    <thead><tr><th>Nom</th><th>Classe</th><th>Niveau</th><th data-server-column hidden>Serveur</th><th data-profile-column hidden>Profil public</th></tr></thead>
    <tbody></tbody>
  </table></div>
  <p class="small">Le profil public montre l'équipement porté, les métiers et les succès du personnage, jamais ton compte.
  Masqué, il disparaît tout de suite ; le personnage garde sa place au ladder.</p>
  <p class="small" data-no-characters hidden>Aucun personnage pour l'instant : crée-le en jeu.</p>

  <section data-ogrines hidden>
    <h2 id="ogrines">Mes ogrines</h2>
    <p class="ogrine-wallet" data-wallet></p>
    <p data-vip></p>
    <div class="table-scroll" data-movements></div>
  </section>

  <h2>Changer de mot de passe</h2>
  <form class="account-form" data-form="password">
    <label>Mot de passe actuel <input name="currentPassword" type="password" autocomplete="current-password" required></label>
    <label>Nouveau mot de passe <input name="newPassword" type="password" autocomplete="new-password" required minlength="4"></label>
    <label>Encore une fois <input name="confirmPassword" type="password" autocomplete="new-password" required minlength="4"></label>
    <button class="button" type="submit">Changer</button>
  </form>

  <h2>Question secrète</h2>
  <p class="small">Le jeu la pose pour supprimer un personnage de haut niveau.</p>
  <form class="account-form" data-form="secret">
    <label>Question <input name="question" maxlength="100" data-field-input="secretQuestion"></label>
    <label>Réponse <input name="answer" maxlength="100" autocomplete="off"></label>
    <label>Mot de passe actuel <input name="currentPassword" type="password" autocomplete="current-password" required></label>
    <button class="button" type="submit">Enregistrer</button>
  </form>
</section>
</div>`,
  });
}

export function adminPage() {
  return panel({
    title: "Administration",
    className: "account admin",
    meta: `<a href="/account/">Mon compte</a>`,
    body: `<div data-admin-page>
${NOSCRIPT}
<p class="account-message" data-message hidden></p>

<section data-view="denied" hidden>
  <p>Cette page est réservée aux maîtres du jeu. <a href="/account/">Connecte-toi</a> avec un compte maître du jeu.</p>
</section>

<section data-view="admin" hidden>
  <h2>Créer un compte</h2>
  <form class="account-form account-form-wide" data-form="create">
    <label>Nom de compte <input name="username" required maxlength="32" pattern="[A-Za-z0-9_\\-]{1,32}" autocomplete="off"
      title="Lettres, chiffres, - et _"></label>
    <label>Mot de passe <input name="password" type="password" required minlength="4" autocomplete="new-password"></label>
    <label>Pseudo <input name="nickname" required minlength="3" maxlength="20" pattern="[A-Za-z][A-Za-z0-9_\\-]{2,19}"
      title="3 à 20 caractères, en commençant par une lettre"></label>
    <label>Niveau de maître du jeu <input name="gameMasterLevel" type="number" min="0" max="10" value="0"></label>
    <label>Question secrète <input name="secretQuestion" maxlength="100"></label>
    <label>Réponse <input name="secretAnswer" maxlength="100" autocomplete="off"></label>
    <button class="button" type="submit">Créer le compte</button>
  </form>

  <h2>Comptes</h2>
  <input class="command-filter" type="search" data-filter placeholder="Chercher un compte ou un pseudo…"
    aria-label="Chercher un compte">
  <table data-accounts>
    <thead><tr><th>#</th><th>Compte</th><th>Pseudo</th><th>Persos</th><th>MJ</th><th>État</th><th>Actions</th></tr></thead>
    <tbody></tbody>
  </table>
  <section data-account-ogrines hidden></section>

  <div data-world-server></div>
  <h2 id="bots">Bots</h2>
  <p class="small">Des personnages joués par le serveur, pour animer les cartes. Chaque serveur de jeu a ses réglages.</p>
  <div data-bots></div>

  <h2 id="guildes">Guildes</h2>
  <form class="account-form account-form-wide" data-form="guild">
    <label>Nom de la guilde <input name="name" required maxlength="30" autocomplete="off"></label>
    <label>Meneur (nom du personnage) <input name="leader" required maxlength="20" autocomplete="off"
      list="admin-character-names"></label>
    <button class="button" type="submit">Fonder la guilde</button>
  </form>
  <p class="small">Le blason est choisi parmi ceux encore libres. Les changements se voient tout de suite en jeu.</p>
  <div data-guilds></div>
  <p class="small" data-no-guilds hidden>Aucune guilde pour l'instant.</p>

  <h2 id="personnages">Personnages</h2>
  <input class="command-filter" type="search" data-character-filter
    placeholder="Chercher un personnage, un compte ou une guilde…" aria-label="Chercher un personnage">
  <div class="table-scroll">
    <table data-admin-characters>
      <thead><tr><th>Personnage</th><th>Compte</th><th>Classe</th><th>Guilde</th><th>Niveau</th><th>Camp</th>
        <th>Grade</th></tr></thead>
      <tbody></tbody>
    </table>
  </div>
  <p class="small">Baisser un niveau remet les caractéristiques et les sorts à zéro. Changer de camp y fait repartir de
    zéro ; un neutre n'a pas de grade.</p>
  <datalist id="admin-character-names"></datalist>
</section>
</div>`,
  });
}

// Connexion du client de bureau (EMU129-90) : le relais du client ouvre cette page dans le navigateur avec le port où
// il écoute sur 127.0.0.1 et un state aléatoire. static/js/desktop-login.js obtient un jeton de jeu avec la session du
// site (en passant par Authelia si besoin), puis le renvoie au relais.
export function desktopLoginPage() {
  return panel({
    title: "Connexion du client",
    className: "account",
    body: `<div data-desktop-login>
${NOSCRIPT}
<p class="account-message" data-message>Connexion du client de bureau en cours…</p>
<p class="small">Le jeu s'ouvre tout seul une fois connecté. Tu pourras ensuite fermer cet onglet.</p>
</div>`,
  });
}
