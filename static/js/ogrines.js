// Les ogrines, monnaie du compte : la Boutique, et « Mes ogrines » dans Mon compte. Un serveur plus ancien que cette page ne
// connaît pas ces adresses : la boutique reste alors fermée et le reste caché.
(function () {
  var el = Alaxar.el;
  var REASONS = { VIP: "Abonnement VIP", ADMINISTRATION: "Administration", WHEEL: "Roue", CHARACTER_SERVICE: "Service" };
  var ERRORS = {
    not_enough_ogrines: "Il te manque des ogrines pour cet achat. Rien n'a été débité.",
    not_for_sale: "Cette offre n'est plus en vente.",
    already_unlimited: "Un maître du jeu est déjà VIP sans limite de temps.",
    balance_too_low: "Ce compte n'a pas autant d'ogrines : rien n'est retiré.",
    invalid_ogrine_amount: "Le montant va de 1 à 1 000 000.",
    invalid_motive: "Donne un motif, de 100 caractères au plus.",
    account_not_found: "Ce compte n'existe plus.",
    forbidden: "Cette action est réservée aux maîtres du jeu.",
    character_in_game: "Ce personnage est en jeu : déconnecte-le, puis recommence. Rien n'a été débité.",
    character_not_found: "Ce personnage n'existe plus.",
    invalid_name: "Ce nom n'est pas permis : 2 à 20 lettres sans accent, un tiret au plus. Rien n'a été débité.",
    name_taken: "Ce nom est déjà pris. Rien n'a été débité.",
    invalid_breed: "Choisis une autre classe que la sienne.",
    account_full: "Tu n'as plus d'emplacement de personnage libre sur ce serveur.",
    bound_items: "Ce personnage porte un objet lié au compte. Range-le d'abord à la banque.",
    receiver_not_found: "Aucun autre compte ne porte ce pseudo.",
    transfer_not_found: "Cette proposition n'existe plus.",
    sender_cannot_pay: "Celui qui donne ce personnage n'a plus assez d'ogrines.",
    not_guild_leader: "Ce personnage ne mène plus la guilde.",
    no_more_slots: "Tu as déjà acheté tous les emplacements en vente sur ce serveur.",
    already_spun: "Tu as déjà joué ton tour du jour.",
    not_logged_in: "Ta session a expiré : reconnecte-toi dans « Mon compte ».",
  };

  /** La réponse JSON, ou { error } : jamais d'exception. */
  function api(method, path, body) {
    var options = { method: method, credentials: "same-origin", headers: { Accept: "application/json" } };
    if (body) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
    return fetch("/api" + path, options)
      .then(function (response) {
        return response.json().then(function (data) {
          return response.ok ? data : { error: data.error || "unknown" };
        });
      }).catch(function () { return { error: "unreachable" }; });
  }

  function errorText(result) {
    return ERRORS[result.error] || "Le serveur ne répond pas. Réessaie dans un moment.";
  }

  /** « 1 000 » suivi de la pièce. */
  function amount(value) {
    return el("span", { className: "ogrines" }, [Alaxar.number(value),
      el("img", { src: "/img/ogrine.svg", alt: "ogrines", width: "20", height: "20" })]);
  }

  function fill(node, children) {
    Alaxar.clear(node);
    children.forEach(function (child) {
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
  }

  function day(date) {
    return new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  }

  function vipText(vip) {
    if (vip.remainingMillis < 0) return "Tu es VIP sans limite de temps.";
    return vip.active ? "Tu es VIP jusqu'au " + day(Date.now() + vip.remainingMillis) + "."
      : "Tu n'es pas VIP en ce moment.";
  }

  /** L'historique ; seule l'administration montre qui a donné ou retiré. */
  function movements(rows, withAuthor) {
    if (!rows.length) return el("p", { className: "small", text: "Aucun mouvement pour l'instant." });
    return Alaxar.table("ogrine-movements", ["Date", "Raison", "Ogrines"].concat(withAuthor ? ["Auteur"] : []),
      rows.map(function (movement) {
        var reason = REASONS[movement.reason] || movement.reason;
        return [new Date(movement.at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }),
          reason + (movement.detail ? " : " + movement.detail : ""),
          el("strong", { className: movement.amount > 0 ? "ogrine-gain" : "ogrine-spent",
            text: (movement.amount > 0 ? "+" : "−") + Alaxar.number(Math.abs(movement.amount)) })]
          .concat(withAuthor ? [movement.author || "Le joueur"] : []);
      }));
  }

  // ---------- Mon compte ----------
  function showAccount(section) {
    return api("GET", "/account/ogrines").then(function (account) {
      section.hidden = !!account.error;
      if (account.error) return;
      fill(section.querySelector("[data-wallet]"), ["Solde : ", amount(account.balance)]);
      fill(section.querySelector("[data-vip]"), [vipText(account.vip) + " ",
        el("a", { href: "/shop/", text: "Aller à la boutique" }), " ou ", el("a", { href: "/wheel/", text: "lancer la roue" })]);
      fill(section.querySelector("[data-movements]"), [movements(account.movements, false)]);
    });
  }

  window.AlaxarOgrines = { api: api, amount: amount, fill: fill, errorText: errorText, movements: movements,
    showAccount: showAccount };

  // ---------- Boutique ----------
  var shop = document.querySelector("[data-shop]");
  if (!shop) return;
  var wallet = shop.querySelector("[data-wallet]");
  var messageBox = shop.querySelector("[data-message]");

  function say(text, isError) {
    messageBox.textContent = text;
    messageBox.className = "account-message " + (isError ? "account-error" : "account-success");
    messageBox.hidden = !text;
  }

  function button(label, onClick, secondary) {
    var node = el("button", { type: "button", className: "button button-small" + (secondary ? " button-secondary" : ""),
      text: label });
    node.addEventListener("click", onClick);
    return node;
  }

  function showWallet(account) {
    fill(wallet, account ? ["Tu as ", amount(account.balance), ". " + vipText(account.vip)]
      : [el("a", { href: "/account/", text: "Connecte-toi" }), " pour voir ton solde et acheter."]);
  }

  /** Après un achat : le message, et le nouveau solde. */
  window.AlaxarOgrines.shopMessage = function (text, refused) {
    say(text, !!refused);
    refreshWallet();
    if (messageBox.scrollIntoView) messageBox.scrollIntoView({ block: "center" });
  };

  function refreshWallet() {
    return api("GET", "/account/ogrines").then(function (account) { showWallet(account.error ? null : account); });
  }

  /** Le bas d'une carte : le prix, puis le bouton. L'achat demande une confirmation, sur la carte elle-même. */
  function sell(card, price, signedIn, buy) {
    var till = el("div", { className: "shop-till" });
    card.replaceChild(till, card.querySelector(".shop-unavailable, .shop-till"));
    function offer() {
      fill(till, [amount(price)].concat(signedIn ? [button("Acheter", confirm)] : []));
    }
    function confirm() {
      say("", false);
      var yes = button("Confirmer", function () {
        till.querySelectorAll("button").forEach(function (node) { node.disabled = true; });
        buy().then(offer);
      });
      fill(till, [amount(price), yes, button("Annuler", offer, true)]);
      yes.focus();
    }
    offer();
  }

  function buyVip(offer) {
    return api("POST", "/shop/vip/" + offer.id).then(function (receipt) {
      if (receipt.error) {
        say(errorText(receipt), true);
        return refreshWallet();
      }
      say("Merci ! Tu es VIP jusqu'au " + day(receipt.expiresAt) + ". En jeu, reconnecte-toi pour en profiter.", false);
      return refreshWallet();
    });
  }

  Promise.all([api("GET", "/shop"), window.AlaxarSession.ready]).then(function (results) {
    var offers = results[0];
    var signedIn = !!results[1];
    if (offers.error || !offers.vip) return;
    shop.querySelector("[data-shop-closed]").hidden = true;
    shop.querySelector("[data-shop-open]").hidden = false;
    offers.vip.forEach(function (offer) {
      var card = shop.querySelector('[data-offer="vip/' + offer.id + '"]');
      if (card) sell(card, offer.price, signedIn, function () { return buyVip(offer); });
    });
    return signedIn ? refreshWallet() : showWallet(null);
  });
})();
