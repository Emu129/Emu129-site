// Connexion du client de bureau (EMU129-90). Le relais du client ouvre /desktop-login/?port=<port>&state=<state> :
// la page demande un jeton de jeu à usage unique avec la session du site. Sans session, elle passe par Authelia, qui
// ramène ici. Elle renvoie ensuite le nom du compte et le jeton au relais, qui n'écoute que sur 127.0.0.1.
(function () {
  var root = document.querySelector("[data-desktop-login]");
  if (!root) return;
  var messageBox = root.querySelector("[data-message]");

  function fail(text) {
    messageBox.textContent = text;
    messageBox.className = "account-message account-error";
  }

  var params = new URLSearchParams(window.location.search);
  var port = Number(params.get("port"));
  var state = params.get("state") || "";
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || !/^[A-Za-z0-9_-]{16,128}$/.test(state)) {
    fail("Lien de connexion invalide : relance le client.");
    return;
  }

  function post(path) {
    return fetch("/api" + path, { method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { Accept: "application/json" } });
  }

  // session.js essaie d'abord la connexion silencieuse : un joueur connu d'Authelia ne quitte pas la page.
  window.AlaxarSession.ready.then(function () {
    return post("/session/play-token");
  }).then(function (response) {
    if (response.status === 401) {
      return fetch("/api/oidc", { credentials: "same-origin" }).then(function (oidc) {
        return oidc.ok ? oidc.json() : {};
      }).then(function (settings) {
        if (!settings.enabled) {
          fail("La connexion par Authelia n'est pas activée sur ce serveur : utilise ton mot de passe du jeu.");
          return;
        }
        window.location.replace("/api/oidc/login?next="
          + encodeURIComponent(window.location.pathname + window.location.search));
      });
    }
    if (!response.ok) {
      fail("Le serveur de jeu ne répond pas. Réessaie dans un moment.");
      return;
    }
    return response.json().then(function (data) {
      if (!data.username || !data.token) {
        fail("Le serveur n'a pas donné de jeton : relance le client.");
        return;
      }
      messageBox.textContent = "Connecté : le jeu s'ouvre.";
      window.location.replace("http://127.0.0.1:" + port + "/callback?state=" + encodeURIComponent(state)
        + "&username=" + encodeURIComponent(data.username) + "&token=" + encodeURIComponent(data.token));
    });
  }, function () {
    fail("Le serveur de jeu ne répond pas. Réessaie dans un moment.");
  });
})();
