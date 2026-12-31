// Les ogrines d'un compte, dans l'administration : solde, historique avec l'auteur, don et retrait.
(function () {
  var el = Alaxar.el;
  var ogrines = window.AlaxarOgrines;
  var panel = document.querySelector("[data-account-ogrines]");

  function field(label, attributes) {
    var input = el("input", attributes);
    return { input: input, node: el("label", {}, [label + " ", input]) };
  }

  /** Montre les ogrines d'un compte. `say(text, isError)` écrit le message de la page. */
  function open(account, say) {
    var path = "/admin/accounts/" + account.id + "/ogrines";
    return ogrines.api("GET", path).then(function (result) {
      if (result.error) {
        panel.hidden = true;
        say(ogrines.errorText(result), true);
        return;
      }
      var amount = field("Montant", { type: "number", name: "amount", min: "1", max: "1000000", required: "" });
      var motive = field("Motif, montré au joueur", { name: "motive", maxlength: "100", required: "", autocomplete: "off" });
      var give = el("button", { type: "submit", className: "button", text: "Donner" });
      var withdraw = el("button", { type: "submit", className: "button button-secondary", text: "Retirer" });
      var form = el("form", { className: "account-form account-form-wide" }, [amount.node, motive.node, give, withdraw]);
      var sign = 1;
      give.addEventListener("click", function () { sign = 1; });
      withdraw.addEventListener("click", function () { sign = -1; });
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var value = Number(amount.input.value);
        var direction = sign;
        give.disabled = withdraw.disabled = true;
        ogrines.api("POST", path, { amount: direction * value, motive: motive.input.value }).then(function (answer) {
          give.disabled = withdraw.disabled = false;
          if (answer.error) {
            say(ogrines.errorText(answer), true);
            return;
          }
          say(Alaxar.number(value) + " ogrines " + (direction > 0 ? "données à " : "retirées à ") + account.username + ".",
            false);
          return open(account, say);
        });
      });
      ogrines.fill(panel, [el("h3", { text: "Ogrines de " + account.username }),
        el("p", {}, ["Solde : ", ogrines.amount(result.balance)]), form, ogrines.movements(result.movements, true)]);
      panel.hidden = false;
      return panel;
    });
  }

  window.AlaxarAdminOgrines = { open: open };
})();
