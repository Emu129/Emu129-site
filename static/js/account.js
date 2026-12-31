// Pages « Mon compte » et « Administration » : elles parlent à l'API des comptes du serveur (/api/), qui garde la
// session dans un cookie HttpOnly. Les données reçues ne passent jamais par innerHTML.
(function () {
  var accountRoot = document.querySelector("[data-account-page]");
  var adminRoot = document.querySelector("[data-admin-page]");
  if (!accountRoot && !adminRoot) return;
  var root = accountRoot || adminRoot;

  var BREEDS = Alaxar.BREEDS;
  var ALIGNMENTS = [[0, "Neutre"], [1, "Bonta"], [2, "Brâkmar"], [3, "Mercenaire"]];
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
    guild_not_found: "Cette guilde n'existe plus.",
    character_not_found: "Aucun personnage ne porte ce nom.",
    not_a_member: "Ce personnage n'a pas de guilde.",
    already_in_guild: "Ce personnage a déjà une guilde.",
    invalid_guild_name: "Ce nom de guilde n'est pas accepté par le jeu.",
    guild_name_taken: "Ce nom de guilde est déjà pris.",
    guild_full: "Cette guilde est complète : monte son niveau pour faire de la place.",
    leader_stays: "Un meneur garde son rang et ses droits : nomme d'abord un autre meneur.",
    invalid_rank: "Ce rang n'existe pas.",
    invalid_level: "Le niveau va de 1 à 200.",
    invalid_alignment: "Ce camp n'existe pas.",
    invalid_grade: "Le grade va de 1 à 10.",
    neutral: "Un personnage neutre n'a pas de grade : donne-lui d'abord un camp.",
    fighting: "Ce personnage est en combat : réessaie quand il aura fini.",
    password_mismatch: "Les deux nouveaux mots de passe ne sont pas identiques.",
    bots_invalid_population: "Le nombre de bots, la proportion ou la limite sort de ce que le serveur accepte.",
    bots_invalid_hours: "Chaque heure demande une part de 0 à 100 %.",
    bots_invalid_weight: "Un poids va de 0 à 100.",
    bots_invalid_help: "Les chances de venir aider et de jouer en bande vont de 0 à 100 %.",
    bots_invalid_trade: "Les achats par jour vont de 0 à 5 000.",
    bots_invalid_frequency: "Les messages par heure vont de 0 à 600.",
    bots_invalid_phrase: "Une phrase fait 200 caractères au plus, sans lien ni chevrons, et il y en a 200 au plus par sujet.",
    bots_invalid_watch: "Le journal garde de 20 à 1 000 actions par bot, et les bots ouvrent de 0 à 50 tickets par jour.",
    bots_invalid_growth: "La vitesse d'expérience des bots va de 1 à 1 000 %.",
    bots_invalid_levels: "Les niveaux vont de 1 à 200, le plus bas d'abord.",
    bots_no_zone: "Donne un poids à au moins une zone.",
    bots_no_activity: "Donne un poids à au moins une activité.",
    bots_no_breed: "Choisis au moins une classe.",
    game_server_offline: "Ce serveur de jeu est arrêté.",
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

  /** Comme api, mais sur le serveur de jeu choisi. */
  function gameApi(method, path, body) {
    return Alaxar.gameApi(path).then(function (address) { return api(method, address.replace(/^\/api/, ""), body); });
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
    return Promise.all([api("GET", "/account"), Alaxar.servers()]).then(function (results) {
      var result = results[0];
      // Avec plusieurs serveurs de jeu, le tableau dit où vit chaque personnage.
      var serverNames = results[1].length < 2 ? null : {};
      if (serverNames) results[1].forEach(function (server) { serverNames[server.id] = server.name; });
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
        if (serverNames) cell(row, serverNames[character.server] || "?");
        cell(row, "").setAttribute("data-profile", character.server + "/" + character.name);
        tbody.appendChild(row);
      });
      loadProfiles(tbody, data.characters);
      window.AlaxarOgrines.showAccount(root.querySelector("[data-ogrines]"));
      root.querySelector("[data-server-column]").hidden = !serverNames;
      root.querySelector("[data-characters]").hidden = data.characters.length === 0;
      root.querySelector("[data-no-characters]").hidden = data.characters.length !== 0;
      show("account");
    });
  }

  /** La page publique de chaque personnage, et la case qui la masque ; chaque serveur de jeu a les siens. */
  function loadProfiles(tbody, characters) {
    var column = root.querySelector("[data-profile-column]");
    column.hidden = true;
    var cells = {};
    tbody.querySelectorAll("[data-profile]").forEach(function (td) {
      td.hidden = true;
      cells[td.getAttribute("data-profile")] = td;
    });
    var ids = characters.map(function (character) { return character.server; })
      .filter(function (id, index, all) { return id && all.indexOf(id) === index; });
    ids.forEach(function (id) {
      // Un serveur arrêté, ou plus ancien que cette page, ne répond pas : la colonne reste cachée.
      var path = "/servers/" + id + "/account/characters";
      api("GET", path).then(function (result) {
        if (!result.ok || !result.data.length) return;
        column.hidden = false;
        Object.keys(cells).forEach(function (key) { cells[key].hidden = false; });
        result.data.forEach(function (profile) {
          var td = cells[id + "/" + profile.name];
          if (td) renderProfile(td, id, path, profile);
        });
      });
    });
  }

  function renderProfile(td, server, path, profile) {
    var name = encodeURIComponent(profile.name);
    td.textContent = "";
    td.appendChild(profile.hidden ? document.createTextNode("Masqué ")
      : Alaxar.el("a", { href: "/characters/" + server + "/" + name + "/", text: "Voir" }));
    td.appendChild(document.createTextNode(" "));
    var toggle = button(profile.hidden ? "Montrer" : "Masquer", function () {
      toggle.disabled = true;
      api("PUT", path + "/" + name, { hidden: !profile.hidden }).then(function (result) {
        toggle.disabled = false;
        if (!result.ok) {
          say(errorText(result), true);
          return;
        }
        profile.hidden = !profile.hidden;
        say("", false);
        renderProfile(td, server, path, profile);
      });
    }, true);
    toggle.setAttribute("aria-label", toggle.textContent + " le profil de " + profile.name);
    td.appendChild(toggle);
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
      api("DELETE", "/session").then(function (result) {
        if (!result.ok) {
          say(errorText(result), true);
          return;
        }
        window.AlaxarSession.loggedOut();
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

    var oidcError = new URLSearchParams(window.location.search).get("oidc_error");
    if (oidcError) say(OIDC_ERRORS[oidcError] || OIDC_ERRORS.provider_error, true);
    setUpOidc();
    // La session peut s'ouvrir toute seule par Authelia (session.js) : on attend de savoir avant de montrer la page.
    window.AlaxarSession.ready.then(function (me) {
      if (nextPage() && me && me.gameMaster) {
        window.location.replace(nextPage());
        return;
      }
      if (nextPage() && !oidcError) {
        say("Cette page du wiki est réservée aux maîtres du jeu : connecte-toi avec un compte maître du jeu.", true);
      }
      loadAccount();
    });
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
      actions.appendChild(button("Ogrines", function () {
        window.AlaxarAdminOgrines.open(account, say).then(function (panel) {
          if (panel && panel.scrollIntoView) panel.scrollIntoView({ block: "nearest" });
        });
      }));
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

  // Un choix (niveau, rang…) et son bouton « OK ».
  function choice(parent, field, label, onApply) {
    field.className = "level-input";
    field.setAttribute("aria-label", label);
    parent.appendChild(field);
    parent.appendChild(button("OK", function () { onApply(field.value); }, true));
  }

  function numberInput(min, max, value) {
    var field = document.createElement("input");
    field.type = "number";
    field.min = String(min);
    field.max = String(max);
    field.value = String(value);
    return field;
  }

  function textInput(maxLength, placeholder) {
    var field = document.createElement("input");
    field.maxLength = maxLength;
    field.placeholder = placeholder;
    return field;
  }

  function select(options, value) {
    var field = document.createElement("select");
    options.forEach(function (option) {
      var element = document.createElement("option");
      element.value = String(option[0]);
      element.textContent = option[1];
      field.appendChild(element);
    });
    field.value = String(value);
    return field;
  }

  // Le premier clic demande confirmation, le deuxième agit : pas de fenêtre du navigateur.
  function confirmButton(label, question, onConfirm) {
    var armed = false;
    var element = button(label, function () {
      if (armed) {
        onConfirm();
        return;
      }
      armed = true;
      element.textContent = question;
      setTimeout(function () {
        armed = false;
        element.textContent = label;
      }, 4000);
    });
    return element;
  }

  // ---------- Administration : guildes ----------
  var guilds = [];
  var openGuilds = {};

  function changeWorld(method, path, body, success) {
    return gameApi(method, "/admin" + path, body).then(function (result) {
      if (!result.ok) {
        say(errorText(result), true);
        messageBox.scrollIntoView({ block: "nearest" });
        if (result.status === 401 || result.status === 403) show("denied");
        return false;
      }
      say(success, false);
      return loadWorld().then(function () { return true; });
    });
  }

  function renderGuildMember(tbody, member) {
    var path = "/guilds/members/" + member.id;
    var row = document.createElement("tr");
    cell(row, member.name + (member.online ? " (en jeu)" : ""));
    cell(row, String(member.level));
    choice(cell(row, ""), select(Alaxar.GUILD_RANKS, member.rank), "Rang de " + member.name, function (rank) {
      changeWorld("POST", path + "/rank", { rank: Number(rank) }, "Rang de " + member.name + " changé.");
    });
    var rights = cell(row, member.leader ? "Tous (meneur)" : "");
    if (!member.leader) {
      rights.appendChild(button(member.allRights ? "Retirer tous les droits" : "Donner tous les droits", function () {
        changeWorld("POST", path + "/rights", { all: !member.allRights }, "Droits de " + member.name + " changés.");
      }, true));
    }
    cell(row, "").appendChild(confirmButton("Exclure", "Vraiment exclure ?", function () {
      changeWorld("DELETE", path, undefined, member.name + " n'est plus dans la guilde.");
    }));
    tbody.appendChild(row);
  }

  function renderGuild(guild) {
    var path = "/guilds/" + guild.id;
    var block = document.createElement("details");
    block.className = "admin-guild";
    block.open = Boolean(openGuilds[guild.id]);
    block.addEventListener("toggle", function () { openGuilds[guild.id] = block.open; });
    var summary = document.createElement("summary");
    summary.textContent = guild.name + " : niveau " + guild.level + ", " + guild.members.length + " / "
      + guild.maxMembers + " membres";
    block.appendChild(summary);

    var actions = document.createElement("div");
    actions.className = "admin-guild-actions";
    choice(actions, numberInput(1, 200, guild.level), "Niveau de " + guild.name, function (level) {
      changeWorld("POST", path + "/level", { level: Number(level) }, guild.name + " passe au niveau " + level + ".");
    });
    var name = textInput(30, "Nouveau nom");
    actions.appendChild(name);
    name.setAttribute("aria-label", "Nouveau nom de " + guild.name);
    actions.appendChild(button("Renommer", function () {
      changeWorld("POST", path + "/name", { name: name.value }, guild.name + " s'appelle maintenant " + name.value + ".");
    }, true));
    var newcomer = textInput(20, "Personnage");
    newcomer.setAttribute("list", "admin-character-names");
    newcomer.setAttribute("aria-label", "Personnage à faire entrer dans " + guild.name);
    actions.appendChild(newcomer);
    actions.appendChild(button("Faire entrer", function () {
      changeWorld("POST", path + "/members", { character: newcomer.value },
        newcomer.value + " entre dans " + guild.name + ".");
    }, true));
    actions.appendChild(button(guild.sizeWaived ? "Exiger le nombre de membres" : "Dispenser du nombre de membres",
      function () {
        changeWorld("POST", path + "/size-waiver", { waived: !guild.sizeWaived }, guild.name
          + (guild.sizeWaived ? " doit à nouveau réunir assez de membres." : " est dispensée du nombre de membres."));
      }, true));
    actions.appendChild(confirmButton("Dissoudre", "Vraiment dissoudre ?", function () {
      changeWorld("DELETE", path, undefined, "La guilde " + guild.name + " est dissoute.");
    }));
    block.appendChild(actions);

    var scroll = document.createElement("div");
    scroll.className = "table-scroll";
    var table = document.createElement("table");
    var head = document.createElement("tr");
    ["Membre", "Niveau", "Rang", "Droits", ""].forEach(function (title) {
      var th = document.createElement("th");
      th.textContent = title;
      head.appendChild(th);
    });
    table.appendChild(document.createElement("thead")).appendChild(head);
    var tbody = table.appendChild(document.createElement("tbody"));
    guild.members.forEach(function (member) { renderGuildMember(tbody, member); });
    scroll.appendChild(table);
    block.appendChild(scroll);
    return block;
  }

  function renderGuilds() {
    var list = root.querySelector("[data-guilds]");
    list.textContent = "";
    guilds.forEach(function (guild) { list.appendChild(renderGuild(guild)); });
    root.querySelector("[data-no-guilds]").hidden = guilds.length !== 0;
  }

  // ---------- Administration : personnages ----------
  var characters = [];

  function renderCharacters() {
    var query = root.querySelector("[data-character-filter]").value.trim().toLowerCase();
    var tbody = root.querySelector("[data-admin-characters] tbody");
    tbody.textContent = "";
    characters.filter(function (character) {
      return !query || [character.name, character.username, character.guild || ""].some(function (text) {
        return text.toLowerCase().indexOf(query) !== -1;
      });
    }).forEach(function (character) {
      var path = "/characters/" + character.id;
      var row = document.createElement("tr");
      cell(row, character.name + (character.online ? " (en jeu)" : ""));
      cell(row, character.username);
      cell(row, BREEDS[character.breed] || "?");
      cell(row, character.guild || "");
      choice(cell(row, ""), numberInput(1, 200, character.level), "Niveau de " + character.name, function (level) {
        changeWorld("POST", path + "/level", { level: Number(level) }, character.name + " passe au niveau " + level + ".");
      });
      choice(cell(row, ""), select(ALIGNMENTS, character.alignment), "Camp de " + character.name, function (alignment) {
        changeWorld("POST", path + "/alignment", { alignment: Number(alignment) },
          "Camp de " + character.name + " changé.");
      });
      var grade = cell(row, "");
      if (character.alignment !== 0) {
        choice(grade, numberInput(1, 10, character.grade), "Grade de " + character.name, function (value) {
          changeWorld("POST", path + "/grade", { grade: Number(value) }, character.name + " passe au grade " + value + ".");
        });
      }
      tbody.appendChild(row);
    });
  }

  function renderCharacterNames() {
    var names = document.getElementById("admin-character-names");
    names.textContent = "";
    characters.forEach(function (character) {
      var option = document.createElement("option");
      option.value = character.name;
      names.appendChild(option);
    });
  }

  function loadWorld() {
    return Promise.all([gameApi("GET", "/admin/guilds"), gameApi("GET", "/admin/characters")]).then(function (results) {
      var failed = results.filter(function (result) { return !result.ok; })[0];
      if (failed) {
        // Rien de l'autre serveur ne reste affiché : un bouton agirait sur le mauvais.
        guilds = [];
        characters = [];
        renderGuilds();
        renderCharacters();
        renderCharacterNames();
        say(errorText(failed), true);
        return;
      }
      guilds = results[0].data;
      characters = results[1].data;
      renderGuilds();
      renderCharacters();
      renderCharacterNames();
    });
  }

  function setUpAdminPage() {
    root.querySelector("[data-character-filter]").addEventListener("input", renderCharacters);
    var guildForm = root.querySelector('[data-form="guild"]');
    onSubmit(guildForm, function (values) {
      return changeWorld("POST", "/guilds", { name: values.name, leader: values.leader },
        "La guilde " + values.name + " est fondée, menée par " + values.leader + ".").then(function (done) {
        if (done) guildForm.reset();
      });
    });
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

    var bots = AlaxarBots.setUp(root.querySelector("[data-bots]"), { gameApi: gameApi, say: say, errorText: errorText,
      confirmButton: confirmButton });
    function loadServer() {
      return Promise.all([loadWorld(), bots.load()]);
    }

    window.AlaxarSession.ready.then(function () { return api("GET", "/session"); }).then(function (result) {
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
      loadAccounts().then(function () {
        return Alaxar.serverPicker(root.querySelector("[data-world-server]"), loadServer);
      }).then(loadServer);
    });
  }

  if (!window.fetch) {
    say("Ce navigateur est trop ancien pour cette page.", true);
    return;
  }
  if (accountRoot) setUpAccountPage();
  else setUpAdminPage();
})();
