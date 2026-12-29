// La session du site, sur toutes les pages (EMU129-333). window.AlaxarSession.ready donne le compte connecté, ou null.
// Sans session, le site demande à Authelia, dans un cadre caché, si le joueur y est déjà connecté : si oui le serveur
// ouvre la session, sinon rien ne se voit. Une seule tentative par visite, et aucune après « Se déconnecter » tant que
// le joueur ne s'est pas reconnecté lui-même.
(function () {
  var TRIED_KEY = "alaxar.silentLoginTried";
  var LOGGED_OUT_KEY = "alaxar.loggedOut";
  var SILENT_LOGIN_TIMEOUT = 5000;

  // Le stockage peut être refusé (navigation privée, réglage du navigateur).
  function stored(storage, key) {
    try { return window[storage].getItem(key) !== null; } catch (error) { return false; }
  }

  // Vrai si la marque est bien gardée : sans elle, chaque page referait une tentative.
  function store(storage, key) {
    try {
      window[storage].setItem(key, "1");
      return true;
    } catch (error) { return false; }
  }

  function forget(storage, key) {
    try { window[storage].removeItem(key); } catch (error) { /* rien à oublier */ }
  }

  function get(path) {
    return fetch(path, { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" } })
      .then(function (response) { return response.ok ? response.json() : null; })
      .catch(function () { return null; });
  }

  function currentAccount() {
    return get("/api/session").then(function (account) {
      if (account) forget("localStorage", LOGGED_OUT_KEY);
      return account;
    });
  }

  // Le cadre finit toujours sur une page vide du site, ou sur une page d'Authelia que le navigateur refuse d'afficher.
  function silentLogin() {
    return new Promise(function (resolve) {
      var frame = document.createElement("iframe");
      var timer = setTimeout(end, SILENT_LOGIN_TIMEOUT);
      function end() {
        clearTimeout(timer);
        frame.removeEventListener("load", end);
        frame.remove();
        resolve();
      }
      frame.hidden = true;
      frame.title = "Connexion";
      frame.setAttribute("aria-hidden", "true");
      frame.addEventListener("load", end);
      frame.src = "/api/oidc/login?silent=true";
      document.body.appendChild(frame);
    });
  }

  function start() {
    return currentAccount().then(function (account) {
      if (account || stored("localStorage", LOGGED_OUT_KEY) || stored("sessionStorage", TRIED_KEY)) return account;
      return get("/api/oidc").then(function (settings) {
        // Un serveur plus ancien n'annonce pas silentLogin : il afficherait la page d'Authelia.
        if (!settings || !settings.enabled || !settings.silentLogin) return null;
        if (!store("sessionStorage", TRIED_KEY)) return null;
        return silentLogin().then(currentAccount);
      });
    });
  }

  window.AlaxarSession = {
    ready: start(),
    /** À appeler quand le joueur se déconnecte : le site ne le reconnecte plus tout seul. */
    loggedOut: function () { store("localStorage", LOGGED_OUT_KEY); },
  };
})();
