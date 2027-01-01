// Aperçu d'un personnage tel qu'il est en jeu (EMU129-449) : un petit film (static/swf/character-preview.swf, source dans
// tools/character-preview/) charge ses dessins dans les fichiers du client, et Ruffle le joue, comme la page du jeu.
// Ruffle (/ruffle/) et les dessins (/client/) viennent du client navigateur, que le site relaie.
(function () {
  var el = Alaxar.el;
  // Par dessin (classe et sexe), les numéros des couleurs de sa tête, de son corps et de son bas, puis ses couleurs d'origine :
  // la même table que PolychromeSpriteHandler.as, dans Emu129-client.
  var LOOKS = {
    10: [3, 1, 2, [0xFA952F, 0x406F96, 0x9E6124]], 11: [3, 1, 2, [0xFA952F, 0x406F96, 0x9E6124]],
    20: [2, 3, 1, [0x3E3C73, 0xFFD919, 0xFFCE8C]], 21: [2, 3, 1, [0x3E3C73, 0xFFD919, 0xFFCE8C]],
    30: [3, 1, 2, [0x675A43, 0xB47D01, 0xFFFFFF]], 31: [3, 1, 2, [0x675A43, 0xFF910B, 0xFFF5DF]],
    40: [2, 3, 1, [0x88532D, 0x9F59AA, 0xE0E6E9]], 41: [2, 3, 1, [0x646196, 0x646196, 0xFFCE8C]],
    50: [2, 3, 1, [0x8A8AAA, 0xFFBD10, 0x6557A8]], 51: [2, 3, 1, [0x8A8AAA, 0x6557A8, 0xFECA50]],
    60: [2, 3, 1, [0x5D75CF, 0xF55B24, 0xF7F0E3]], 61: [1, 3, 2, [0xF55B24, 0x5D75CF, 0xF7F0E3]],
    70: [2, 3, 1, [0xBFAC2B, 0x9E6124, 0xFFCE8C]], 71: [2, 3, 1, [0xE7C2D6, 0xBFAC2B, 0xFFCE8C]],
    80: [2, 3, 1, [0xF40B0B, 0xFE7E00, 0xFBF4CE]], 81: [2, 3, 1, [0xF40B0B, 0xFE7E00, 0xFBF4CE]],
    90: [1, 2, 3, [0xFF910B, 0xBFAC2B, 0xCA7015]], 91: [1, 2, 3, [0xFF910B, 0xBFAC2B, 0xCA7015]],
    100: [3, 2, 1, [0xF8E9CB, 0xC48A53, 0x88B526]], 101: [1, 3, 2, [0xA6BC03, 0xFFF5DF, 0x8E5740]],
    110: [2, 3, 1, [0x9E9354, 0xFF9E00, 0xFFCE8C]], 111: [2, 3, 1, [0x9E9354, 0xFF9E00, 0xFFCE8C]],
    120: [1, 3, 2, [0xB0351C, 0xF2C56A, 0x3A3D21]], 121: [1, 3, 2, [0xCD3D20, 0xF2C56A, 0xCD3D20]],
  };
  // Équipements visibles, dans l'ordre du client : arme, coiffe, cape, familier, bouclier (emplacements de community.js)
  var WORN = [1, 6, 7, 8, 15];
  var TURN = 8;
  var TIMEOUT = 30000;
  // La version du script (?v=…) est aussi celle du film
  var MOVIE = "/swf/character-preview.swf" + ((document.currentScript && document.currentScript.src.match(/\?.*$/)) || "");
  var loading;

  function look(breed, gender) {
    return LOOKS[String(breed) + gender];
  }

  /** Les couleurs d'origine d'une classe, dans l'ordre des trois couleurs du personnage. */
  function breedColors(breed, gender) {
    return look(breed, gender)[3];
  }

  function loadRuffle() {
    if (!loading) {
      loading = new Promise(function (resolve, reject) {
        window.RufflePlayer = window.RufflePlayer || {};
        // allowScriptAccess : la page commande le film. Il ne charge que des fichiers de ce site.
        window.RufflePlayer.config = { publicPath: "/ruffle/", polyfills: false, autoplay: "on", unmuteOverlay: "hidden",
          splashScreen: false, contextMenu: "off", letterbox: "off", wmode: "transparent", allowScriptAccess: true, logLevel: "error" };
        var script = el("script", { src: "/ruffle/ruffle.js" });
        script.addEventListener("load", resolve);
        script.addEventListener("error", function () {
          loading = null;
          reject(new Error("Ruffle is missing"));
        });
        document.head.appendChild(script);
      });
    }
    return loading;
  }

  /** Les fichiers des équipements visibles (« 16/41 ») d'un profil public, vides là où il ne porte rien. */
  function wornFiles(equipment) {
    return WORN.map(function (position) {
      var item = (equipment || []).filter(function (worn) { return worn.position === position; })[0];
      var match = item && /^items\/(\d+\/\d+)$/.exec(item.image || "");
      return match ? match[1] : "";
    }).join(",");
  }

  /**
   * @returns son élément, show({ breed, gender, equipment }, couleurs) et paint(couleurs), où -1 est la couleur de la classe
   */
  function create() {
    var stage = el("div", { className: "preview-stage", role: "img", "aria-label": "Aperçu du personnage" });
    var note = el("p", { className: "small preview-note", role: "status", text: "Chargement de l'aperçu…" });
    var left = el("button", { type: "button", className: "button button-small", "aria-label": "Tourner vers la gauche", text: "↶" });
    var right = el("button", { type: "button", className: "button button-small", "aria-label": "Tourner vers la droite", text: "↷" });
    var turns = el("div", { className: "preview-turns", hidden: true }, [left, right]);
    var node = el("div", { className: "character-preview" }, [stage, note, turns]);
    var direction = 1;
    var player = null;
    var who = null;
    var colors = null;
    var timer = setTimeout(fail, TIMEOUT);

    function fail() {
      clearTimeout(timer);
      player = null;
      Alaxar.clear(stage);
      stage.hidden = true;
      turns.hidden = true;
      note.hidden = false;
      note.textContent = "L'aperçu ne peut pas s'afficher ici. Le changement de couleurs marche quand même.";
    }
    function call() {
      if (!player) return;
      var movie = player.ruffle();
      movie.callExternalInterface.apply(movie, arguments);
    }
    function paint(chosen) {
      colors = chosen;
      if (!who) return;
      var drawn = look(who.breed, who.gender);
      var parts = drawn.slice(0, 3).map(function (zone) { return chosen[zone - 1] < 0 ? drawn[3][zone - 1] : chosen[zone - 1]; });
      call.apply(null, ["paint"].concat(chosen, parts));
    }
    function draw() {
      if (!who) return;
      paint(colors);
      call("show", String(who.breed) + who.gender, wornFiles(who.equipment));
    }
    function turn(step) {
      direction = (direction + step + TURN) % TURN;
      call("face", direction);
    }
    left.addEventListener("click", function () { turn(1); });
    right.addEventListener("click", function () { turn(-1); });

    loadRuffle().then(function () {
      if (!node.isConnected) return clearTimeout(timer);
      var movie = window.RufflePlayer.newest().createPlayer();
      // Appelées par le film. Un seul aperçu à la fois : le dernier ouvert.
      window.AlaxarPreview.onReady = function () {
        player = movie;
        draw();
      };
      window.AlaxarPreview.onShown = function () {
        clearTimeout(timer);
        note.textContent = "L'aperçu ne montre pas son équipement, car son profil n'est pas public.";
        note.hidden = !!who.equipment;
        turns.hidden = false;
      };
      window.AlaxarPreview.onFailed = fail;
      stage.appendChild(movie);
      return movie.ruffle().load({ url: MOVIE });
    }).catch(fail);

    return {
      node: node,
      paint: paint,
      show: function (character, chosen) {
        who = character;
        colors = chosen;
        draw();
      },
    };
  }

  window.AlaxarPreview = { create: create, breedColors: breedColors };
})();
