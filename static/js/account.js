// Pages « Mon compte » et « Administration » : elles parlent à l'API des comptes du serveur (/api/), qui garde la
// session dans un cookie HttpOnly. Les données reçues ne passent jamais par innerHTML.
(function () {
  var accountRoot = document.querySelector("[data-account-page]");
  var adminRoot = document.querySelector("[data-admin-page]");
  if (!accountRoot && !adminRoot) return;
  var root = accountRoot || adminRoot;

  var BREEDS = ["", "Féca", "Osamodas", "Enutrof", "Sram", "Xélor", "Ecaflip", "Eniripsa", "Iop", "Crâ", "Sadida",
    "Sacrieur", "Pandawa"];
  var ERRORS = {
    invalid_credentials: "Nom de compte ou mot de passe incorrect.",
    banned: "Ce compte est banni.",
    too_many_attempts: "Trop d'essais : réessaie dans un quart d'heure.",
    not_logged_in: "Ta session a expiré : reconnecte-toi.",
    not_game_master: "Réservé aux maîtres du jeu.",
    wrong_password: "Le mot de passe actuel est incorrect.",
    invalid_password: "Le mot de passe doit faire au moins 4 caractères.",
    invalid_username: "Nom de compte invalide : lettres, chiffres, - et _ seulement (32 au plus).",
    username_taken: "Ce nom de compte est déjà pris.",
    invalid_nickname: "Pseudo invalide : 3 à 20 caractères, en commençant par une lettre.",
    nickname_taken: "Ce pseudo est déjà pris.",
    invalid_game_master_level: "Le niveau de maître du jeu va de 0 à 10.",
    not_allowed_on_self: "Impossible sur ton propre compte.",
    account_not_found: "Ce compte n'existe plus.",
    password_mismatch: "Les deux nouveaux mots de passe ne sont pas identiques.",
    unreachable: "Le serveur de jeu ne répond pas. Réessaie dans un moment.",
  };
  // Retour de la connexion par Authelia (OpenID Connect) : /account/?oidc_error=<code>
  var OIDC_ERRORS = {
    no_game_account: "Aucun compte du jeu ne porte ton nom d'utilisateur Authelia. Demande à un maître du jeu de le créer.",
    not_in_group: "Ton compte Authelia n'a pas accès au jeu.",
    banned: "Ce compte est banni.",
    invalid_username: "Ton nom d'utilisateur Authelia ne peut pas servir de nom de compte du jeu (lettres, chiffres, - et _).",
    invalid_state: "La connexion a expiré ou a été ouverte dans un autre navigateur : recommence.",
    access_denied: "Connexion annulée.",
    account_creation_failed: "Impossible de créer ton compte du jeu (pseudo déjà pris ?). Demande à un maître du jeu.",
    provider_unavailable: "Authelia ne répond pas. Réessaie dans un moment.",
    provider_error: "La connexion par Authelia a échoué. Recommence.",
  };

  function api(method, path, body) {
    var options = { method: method, credentials: "same-origin", headers: { Accept: "application/json" } };
    if (body !== undefined) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
    return fetch("/api" + path, options).then(function (response) {
      if (response.status === 204) return { ok: true, status: 204, data: null };
      return response.json().then(function (data) {
        return { ok: response.ok, status: response.status, data: data };
      }, function () {
        return { ok: false, status: response.status, data: { error: response.status >= 500 ? "unreachable" : "" } };
      });
    }, function () {
      return { ok: false, status: 0, data: { error: "unreachable" } };
    });
  }

  function errorText(result) {
    var code = result.data && result.data.error;
    return ERRORS[code] || "Une erreur est survenue (" + result.status + ").";
  }

  var messageBox = root.querySelector("[data-message]");
  function say(text, isError) {
    messageBox.textContent = text;
    messageBox.className = "account-message " + (isError ? "account-error" : "account-success");
    messageBox.hidden = !text;
  }

  function show(name) {
    root.querySelectorAll("[data-view]").forEach(function (view) {
      view.hidden = view.getAttribute("data-view") !== name;
    });
  }

  function formValues(form) {
    var values = {};
    new FormData(form).forEach(function (value, key) { values[key] = value; });
    return values;
  }

  function cell(row, text) {
    var td = document.createElement("td");
    td.textContent = text;
    row.appendChild(td);
    return td;
  }

  function button(label, onClick, secondary) {
    var element = document.createElement("button");
    element.type = "button";
    element.className = "button button-small" + (secondary ? " button-secondary" : "");
    element.textContent = label;
    element.addEventListener("click", onClick);
    return element;
  }

  // Empêche un double envoi pendant que la requête du formulaire est en cours.
  function onSubmit(form, handler) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var submit = form.querySelector("[type=submit]");
      submit.disabled = true;
      Promise.resolve(handler(formValues(form))).then(function () { submit.disabled = false; },
        function () { submit.disabled = false; });
    });
  }

  // Page réservée demandée sans être connecté en maître du jeu : nginx renvoie ici avec ?next=<page>.
  function nextPage() {
    var next = new URLSearchParams(window.location.search).get("next");
    return next && /^\/wiki\/admin\//.test(next) ? next : null;
  }

  // ---------- Mon compte ----------
  function loadAccount() {
    return api("GET", "/account").then(function (result) {
      if (result.status === 401) {
        show("login");
        return;
      }
      if (!result.ok) {
        say(errorText(result), true);
        show("login");
        return;
      }
      var data = result.data;
      root.querySelector('[data-field="username"]').textContent = data.account.username;
      root.querySelector('[data-field="nickname"]').textContent = data.account.nickname;
      root.querySelector('[data-field="rank"]').textContent = data.account.gameMaster
        ? "Maître du jeu (niveau " + data.account.gameMasterLevel + ")" : "Joueur";
      root.querySelector("[data-game-master-only]").hidden = !data.account.gameMaster;
      root.querySelector('[data-field-input="secretQuestion"]').value = data.secretQuestion || "";

      var tbody = root.querySelector("[data-characters] tbody");
      tbody.textContent = "";
      data.characters.forEach(function (character) {
        var row = document.createElement("tr");
        cell(row, character.name);
        cell(row, BREEDS[character.breed] || "?");
        cell(row, String(character.level));
        tbody.appendChild(row);
      });
      root.querySelector("[data-characters]").hidden = data.characters.length === 0;
      root.querySelector("[data-no-characters]").hidden = data.characters.length !== 0;
      show("account");
    });
  }

  // Bouton « Se connecter avec Authelia », seulement si le serveur a la connexion OpenID Connect. Le serveur ramène
  // ensuite sur la page demandée (wiki des maîtres du jeu) ou ici.
  function setUpOidc() {
    api("GET", "/oidc").then(function (result) {
      if (!result.ok || !result.data || !result.data.enabled) return;
      var link = root.querySelector("[data-oidc-link]");
      if (result.data.label) link.textContent = result.data.label;
      link.href = "/api/oidc/login?next=" + encodeURIComponent(nextPage() || "/account/");
      root.querySelector("[data-oidc]").hidden = false;
    });
  }

  function setUpAccountPage() {
    onSubmit(root.querySelector('[data-form="login"]'), function (values) {
      return api("POST", "/session", { username: values.username, password: values.password }).then(function (result) {
        if (!result.ok) {
          say(errorText(result), true);
          return;
        }
        say("", false);
        root.querySelector('[data-form="login"]').reset();
        if (nextPage() && result.data.gameMaster) {
          window.location.assign(nextPage());
          return;
        }
        return loadAccount();
      });
    });

    root.querySelector('[data-action="logout"]').addEventListener("click", function () {
      api("DELETE", "/session").then(function () {
        say("Tu es déconnecté.", false);
        show("login");
      });
    });

    var passwordForm = root.querySelector('[data-form="password"]');
    onSubmit(passwordForm, function (values) {
      if (values.newPassword !== values.confirmPassword) {
        say(ERRORS.password_mismatch, true);
        return;
      }
      return api("POST", "/account/password", { currentPassword: values.currentPassword,
        newPassword: values.newPassword }).then(function (result) {
        if (!result.ok) {
          say(errorText(result), true);
          return;
        }
        passwordForm.reset();
        say("Mot de passe changé. Utilise le nouveau en jeu dès maintenant.", false);
      });
    });

    var secretForm = root.querySelector('[data-form="secret"]');
    onSubmit(secretForm, function (values) {
      return api("POST", "/account/secret", { currentPassword: values.currentPassword, question: values.question,
        answer: values.answer }).then(function (result) {
        if (!result.ok) {
          say(errorText(result), true);
          return;
        }
        secretForm.querySelector('[name="answer"]').value = "";
        secretForm.querySelector('[name="currentPassword"]').value = "";
        say("Question secrète enregistrée.", false);
      });
    });

    if (nextPage()) say("Cette page du wiki est réservée aux maîtres du jeu : connecte-toi avec un compte maître du jeu.", true);
    var oidcError = new URLSearchParams(window.location.search).get("oidc_error");
    if (oidcError) say(OIDC_ERRORS[oidcError] || OIDC_ERRORS.provider_error, true);
    setUpOidc();
    loadAccount();
  }

  // ---------- Administration ----------
  var accounts = [];
  var me = null;

  function renderAccounts() {
    var query = root.querySelector("[data-filter]").value.trim().toLowerCase();
    var tbody = root.querySelector("[data-accounts] tbody");
    tbody.textContent = "";
    accounts.filter(function (account) {
      return !query || account.username.indexOf(query) !== -1 || account.nickname.toLowerCase().indexOf(query) !== -1;
    }).forEach(function (account) {
      var row = document.createElement("tr");
      if (account.banned) row.className = "account-banned";
      cell(row, String(account.id));
      cell(row, account.username);
      cell(row, account.nickname);
      cell(row, String(account.characterCount));

      var levelCell = cell(row, "");
      var level = document.createElement("input");
      level.type = "number";
      level.min = "0";
      level.max = "10";
      level.value = String(account.gameMasterLevel);
      level.className = "level-input";
      level.setAttribute("aria-label", "Niveau de maître du jeu de " + account.username);
      levelCell.appendChild(level);
      levelCell.appendChild(button("OK", function () {
        update(account, "/game-master-level", { level: Number(level.value) },
          "Niveau de maître du jeu de " + account.username + " : " + level.value + ".");
      }, true));

      cell(row, account.banned ? "Banni" : "Actif");

      var actions = cell(row, "");
      if (!me || account.id !== me.id) {
        actions.appendChild(button(account.banned ? "Débannir" : "Bannir", function () {
          update(account, "/banned", { banned: !account.banned },
            account.username + (account.banned ? " est débanni." : " est banni et déconnecté du jeu."));
        }, !account.banned));
      }
      var reset = document.createElement("details");
      reset.className = "password-reset";
      var summary = document.createElement("summary");
      summary.textContent = "Mot de passe";
      reset.appendChild(summary);
      var field = document.createElement("input");
      field.type = "password";
      field.autocomplete = "new-password";
      field.placeholder = "Nouveau mot de passe";
      field.setAttribute("aria-label", "Nouveau mot de passe de " + account.username);
      reset.appendChild(field);
      reset.appendChild(button("Changer", function () {
        update(account, "/password", { password: field.value },
          "Mot de passe de " + account.username + " changé.");
      }));
      actions.appendChild(reset);
      tbody.appendChild(row);
    });
  }

  function update(account, path, body, success) {
    return api("POST", "/admin/accounts/" + account.id + path, body).then(function (result) {
      if (!result.ok) {
        say(errorText(result), true);
        if (result.status === 401 || result.status === 403) show("denied");
        return;
      }
      say(success, false);
      return loadAccounts();
    });
  }

  function loadAccounts() {
    return api("GET", "/admin/accounts").then(function (result) {
      if (!result.ok) {
        if (result.status !== 401 && result.status !== 403) say(errorText(result), true);
        show("denied");
        return;
      }
      accounts = result.data;
      renderAccounts();
      show("admin");
    });
  }

  function setUpAdminPage() {
    root.querySelector("[data-filter]").addEventListener("input", renderAccounts);
    var createForm = root.querySelector('[data-form="create"]');
    onSubmit(createForm, function (values) {
      return api("POST", "/admin/accounts", {
        username: values.username, password: values.password, nickname: values.nickname,
        gameMasterLevel: Number(values.gameMasterLevel || 0), secretQuestion: values.secretQuestion,
        secretAnswer: values.secretAnswer,
      }).then(function (result) {
        if (!result.ok) {
          say(errorText(result), true);
          return;
        }
        createForm.reset();
        say("Compte " + result.data.username + " créé.", false);
        return loadAccounts();
      });
    });

    api("GET", "/session").then(function (result) {
      if (!result.ok) {
        if (result.status !== 401) say(errorText(result), true);
        show("denied");
        return;
      }
      me = result.data;
      if (!me.gameMaster) {
        show("denied");
        return;
      }
      loadAccounts();
    });
  }

  if (!window.fetch) {
    say("Ce navigateur est trop ancien pour cette page.", true);
    return;
  }
  if (accountRoot) setUpAccountPage();
  else setUpAdminPage();
})();
