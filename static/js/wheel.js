// La roue des ogrines. Le serveur tire le lot et le crédite avant que la roue tourne : recharger la page n'y change rien.
(function () {
  var root = document.querySelector("[data-wheel]");
  if (!root) return;
  var el = Alaxar.el;
  var ogrines = window.AlaxarOgrines;
  var SVG = "http://www.w3.org/2000/svg";
  var COLORS = ["#f3e2ae", "#c9dc8d", "#9fc65a", "#f7c04a", "#f08a12", "#b3361c"];
  var TURNS = 6;
  var DURATION = 5000;
  var disc = root.querySelector("[data-disc]");
  var turn = root.querySelector("[data-turn]");
  var result = root.querySelector("[data-result]");
  var prizes = [];
  var angle = 0;
  var timer = null;

  function svg(tag, attributes, text) {
    var node = document.createElementNS(SVG, tag);
    Object.keys(attributes).forEach(function (key) { node.setAttribute(key, attributes[key]); });
    if (text) node.textContent = text;
    return node;
  }

  /** Des parts égales, pour qu'on lise chaque lot : les vraies chances sont écrites à côté. */
  function draw() {
    var part = 360 / prizes.length;
    var picture = svg("svg", { viewBox: "-100 -100 200 200" });
    prizes.forEach(function (prize, index) {
      var half = part / 2 * Math.PI / 180;
      var x = (98 * Math.sin(half)).toFixed(3);
      var y = (-98 * Math.cos(half)).toFixed(3);
      var slice = svg("g", { transform: "rotate(" + index * part + ")" });
      slice.appendChild(svg("path", { d: "M0 0L-" + x + " " + y + "A98 98 0 0 1 " + x + " " + y + "Z",
        fill: COLORS[index % COLORS.length], stroke: "#5a3a1a", "stroke-width": "1.5" }));
      slice.appendChild(svg("text", { y: "-62", "text-anchor": "middle", "font-size": "17", "font-weight": "bold",
        fill: index % COLORS.length === COLORS.length - 1 ? "#fff" : "#2e1c0c" }, Alaxar.number(prize.ogrines)));
      slice.appendChild(svg("image", { href: "/img/ogrine.svg", x: "-8", y: "-55", width: "16", height: "16" }));
      picture.appendChild(slice);
    });
    picture.appendChild(svg("image", { href: "/img/ogrine.svg", x: "-20", y: "-20", width: "40", height: "40" }));
    disc.appendChild(picture);
  }

  function showPrizes() {
    ogrines.fill(root.querySelector("[data-prizes]"), [Alaxar.table("wheel-prizes", ["Lot", "Chances"],
      prizes.map(function (prize) { return [ogrines.amount(prize.ogrines), prize.chance + " %"]; }))]);
  }

  function showBalance(balance) {
    ogrines.fill(root.querySelector("[data-wallet]"), ["Tu as ", ogrines.amount(balance), "."]);
  }

  function left(millis) {
    var minutes = Math.max(1, Math.ceil(millis / 60000));
    var hours = Math.floor(minutes / 60);
    return (hours ? hours + " h " : "") + (minutes % 60 || !hours ? minutes % 60 + " min" : "");
  }

  function waitUntil(end) {
    clearInterval(timer);
    var text = el("p", { className: "wheel-wait" });
    ogrines.fill(turn, [text]);
    function tick() {
      var millis = end - Date.now();
      if (millis <= 0) {
        clearInterval(timer);
        result.textContent = "";
        offer();
        return;
      }
      text.textContent = "Tour du jour déjà joué. Prochain tour dans " + left(millis).trim() + ".";
    }
    tick();
    timer = setInterval(tick, 10000);
  }

  function offer() {
    var play = el("button", { type: "button", className: "button wheel-play", text: "Lancer la roue" });
    play.addEventListener("click", function () {
      play.disabled = true;
      result.textContent = "";
      spin();
    });
    ogrines.fill(turn, [play]);
  }

  function spin() {
    return ogrines.api("POST", "/account/wheel").then(function (won) {
      if (won.error) {
        result.textContent = ogrines.errorText(won);
        return won.error === "already_spun" ? showTurn() : offer();
      }
      var end = Date.now() + won.waitMillis;
      animate(won.ogrines, function () {
        ogrines.fill(result, ["Tu gagnes ", ogrines.amount(won.ogrines), " !"]);
        showBalance(won.balance);
        waitUntil(end);
      });
    });
  }

  function animate(prize, done) {
    var index = prizes.findIndex(function (candidate) { return candidate.ogrines === prize; });
    var still = !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var duration = still ? 0 : DURATION;
    var part = 360 / prizes.length;
    // la part gagnante s'arrête sous la flèche, jamais pile sur un trait
    angle = Math.ceil(angle / 360) * 360 + TURNS * 360 - index * part + (Math.random() - 0.5) * part * 0.7;
    disc.style.transition = "transform " + duration + "ms cubic-bezier(.12,.7,.1,1)";
    disc.style.transform = "rotate(" + angle + "deg)";
    setTimeout(done, duration);
  }

  function showTurn() {
    return ogrines.api("GET", "/account/wheel").then(function (state) {
      if (state.error) {
        ogrines.fill(turn, [ogrines.errorText(state)]);
      } else if (state.waitMillis > 0) {
        waitUntil(Date.now() + state.waitMillis);
      } else {
        offer();
      }
    });
  }

  Promise.all([ogrines.api("GET", "/wheel"), window.AlaxarSession.ready]).then(function (answers) {
    if (answers[0].error) return;
    prizes = answers[0].prizes;
    root.querySelector("[data-wheel-closed]").hidden = true;
    root.querySelector("[data-wheel-open]").hidden = false;
    draw();
    showPrizes();
    if (!answers[1]) {
      ogrines.fill(turn, [el("a", { href: "/account/", text: "Connecte-toi" }), " pour jouer ton tour du jour."]);
      return;
    }
    ogrines.api("GET", "/account/ogrines").then(function (account) { if (!account.error) showBalance(account.balance); });
    return showTurn();
  });
})();
