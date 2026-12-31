// Les ogrines, monnaie du compte : la Boutique, et « Mes ogrines » dans Mon compte. Un serveur plus ancien que cette page ne
// connaît pas ces adresses : la boutique reste alors fermée et le reste caché.
(function () {
  var el = Alaxar.el;
  var REASONS = { VIP: "Abonnement VIP" };
  var ERRORS = {
    not_enough_ogrines: "Il te manque des ogrines pour cet achat. Rien n'a été débité.",
    not_for_sale: "Cette offre n'est plus en vente.",
    already_unlimited: "Un maître du jeu est déjà VIP sans limite de temps.",
    not_logged_in: "Ta session a expiré : reconnecte-toi dans « Mon compte ».",
  };

  /** La réponse JSON, ou { error } : jamais d'exception. */
  function api(method, path) {
    return fetch("/api" + path, { method: method, credentials: "same-origin", headers: { Accept: "application/json" } })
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

  // ---------- Mon compte ----------
  function showAccount(section) {
    return api("GET", "/account/ogrines").then(function (account) {
      section.hidden = !!account.error;
      if (account.error) return;
      fill(section.querySelector("[data-wallet]"), ["Solde : ", amount(account.balance)]);
      fill(section.querySelector("[data-vip]"), [vipText(account.vip) + " ",
        el("a", { href: "/shop/", text: "Aller à la boutique" })]);
      fill(section.querySelector("[data-movements]"), account.movements.length ? [Alaxar.table("ogrine-movements",
        ["Date", "Raison", "Ogrines"], account.movements.map(function (movement) {
          var reason = REASONS[movement.reason] || movement.reason;
          return [new Date(movement.at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }),
            reason + (movement.detail ? " : " + movement.detail : ""),
            el("strong", { className: movement.amount > 0 ? "ogrine-gain" : "ogrine-spent",
              text: (movement.amount > 0 ? "+" : "−") + Alaxar.number(Math.abs(movement.amount)) })];
        }))] : [el("p", { className: "small", text: "Aucun mouvement pour l'instant." })]);
    });
  }

  window.AlaxarOgrines = { api: api, amount: amount, fill: fill, errorText: errorText, showAccount: showAccount };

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
