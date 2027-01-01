// Choix des trois couleurs d'un personnage (EMU129-449) : une teinte et une nuance à la souris, au doigt ou au clavier, ou un
// code hexa. Celui du navigateur n'accepte pas toujours de code, sous Windows notamment.
(function () {
  var el = Alaxar.el;
  var LABELS = ["Première couleur", "Deuxième couleur", "Troisième couleur"];
  var STEP = 0.02;

  function clamp(value) {
    return Math.min(1, Math.max(0, value));
  }

  /** « #FF2BD4 », « ff2bd4 » ou « #f2d » ; null si ce n'est pas une couleur. */
  function parseHex(text) {
    var digits = text.trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(digits)) digits = digits.replace(/./g, "$&$&");
    return /^[0-9a-f]{6}$/i.test(digits) ? parseInt(digits, 16) : null;
  }

  function hex(rgb) {
    return Alaxar.color(rgb).toUpperCase();
  }

  /** Teinte de 0 à 360, saturation et luminosité de 0 à 1. */
  function toHsv(rgb) {
    var r = (rgb >> 16 & 255) / 255, g = (rgb >> 8 & 255) / 255, b = (rgb & 255) / 255;
    var max = Math.max(r, g, b), range = max - Math.min(r, g, b);
    var hue = !range ? 0 : max === r ? (g - b) / range : max === g ? 2 + (b - r) / range : 4 + (r - g) / range;
    return { h: (hue * 60 + 360) % 360, s: max ? range / max : 0, v: max };
  }

  function toRgb(hsv) {
    function channel(offset) {
      var k = (offset + hsv.h / 60) % 6;
      return Math.round(255 * hsv.v * (1 - hsv.s * Math.max(0, Math.min(k, 4 - k, 1))));
    }
    return channel(5) << 16 | channel(3) << 8 | channel(1);
  }

  /**
   * @param colors   les trois couleurs, -1 pour celle de la classe
   * @param defaults les trois couleurs de la classe
   * @param onChange reçoit les trois couleurs à chaque changement
   */
  function create(colors, defaults, onChange) {
    var shown = colors.map(function (rgb, index) { return rgb < 0 ? defaults[index] : rgb; });
    var active = 0;
    var hsv = toHsv(shown[0]);
    var cursor = el("span", { className: "picker-cursor" });
    var area = el("div", { className: "picker-area", tabindex: "0", role: "slider", "aria-valuemin": "0", "aria-valuemax": "100" }, [cursor]);
    var hue = el("input", { type: "range", className: "picker-hue", min: "0", max: "359", "aria-label": "Teinte" });
    var rows = LABELS.map(function (label, index) {
      var swatch = el("button", { type: "button", className: "picker-swatch", "aria-label": "Choisir : " + label.toLowerCase() });
      var code = el("input", { type: "text", className: "picker-code", "aria-label": label + ", code hexa", spellcheck: "false",
        autocomplete: "off", placeholder: "#FF8800" });
      var own = el("input", { type: "checkbox" });
      own.checked = colors[index] < 0;
      swatch.addEventListener("click", function () { select(index); });
      code.addEventListener("focus", function () { select(index); });
      code.addEventListener("input", function () {
        var typed = code.value.trim().replace(/^#/, "");
        // Trois chiffres peuvent être le début de six : ils ne comptent qu'une fois la saisie finie
        if (typed.length === 6 && parseHex(typed) !== null) choose(index, parseHex(typed), true);
        else check(index);
      });
      code.addEventListener("change", function () { commit(index); });
      // Entrée valide le code, et ne paie pas
      code.addEventListener("keydown", function (event) {
        if (event.key !== "Enter") return;
        event.preventDefault();
        commit(index);
      });
      own.addEventListener("change", function () {
        if (own.checked) shown[index] = defaults[index];
        select(index);
        refresh(index);
        onChange(values());
      });
      return { swatch: swatch, code: code, own: own, node: el("div", { className: "picker-row" }, [swatch,
        el("div", { className: "picker-choice" }, [el("strong", { text: label }), code,
          el("label", { className: "service-default" }, [own, " celle de la classe"])])]) };
    });

    function values() {
      return rows.map(function (row, index) { return row.own.checked ? -1 : shown[index]; });
    }
    function check(index) {
      var valid = parseHex(rows[index].code.value) !== null;
      rows[index].code.setCustomValidity(valid ? "" : "Un code hexa a 6 chiffres ou lettres de A à F, comme #FF8800.");
      rows[index].code.setAttribute("aria-invalid", String(!valid));
      return valid;
    }
    function commit(index) {
      if (!check(index)) return;
      var rgb = parseHex(rows[index].code.value);
      if (rgb === shown[index]) refresh(index);
      else choose(index, rgb);
    }
    /** @param typing le code est en cours de saisie : on ne le réécrit pas sous le curseur */
    function refresh(index, typing) {
      var row = rows[index];
      row.swatch.style.backgroundColor = Alaxar.color(shown[index]);
      if (!typing) row.code.value = hex(shown[index]);
      check(index);
    }
    function paintPalette() {
      area.style.backgroundColor = "hsl(" + hsv.h + ", 100%, 50%)";
      cursor.style.left = hsv.s * 100 + "%";
      cursor.style.top = (1 - hsv.v) * 100 + "%";
      area.setAttribute("aria-label", "Nuance, " + LABELS[active].toLowerCase());
      area.setAttribute("aria-valuenow", String(Math.round(hsv.s * 100)));
      area.setAttribute("aria-valuetext", "Saturation " + Math.round(hsv.s * 100) + " %, luminosité " + Math.round(hsv.v * 100) + " %");
      hue.value = String(Math.round(hsv.h) % 360);
    }
    function follow() {
      var next = toHsv(shown[active]);
      // Un gris n'a pas de teinte : on garde la dernière
      hsv = { h: next.s ? next.h : hsv.h, s: next.s, v: next.v };
      paintPalette();
    }
    function select(index) {
      active = index;
      rows.forEach(function (row, other) {
        row.node.classList.toggle("active", other === index);
        row.swatch.setAttribute("aria-pressed", String(other === index));
      });
      follow();
    }
    function choose(index, rgb, typing) {
      shown[index] = rgb;
      rows[index].own.checked = false;
      refresh(index, typing);
      if (index === active) follow();
      onChange(values());
    }
    /** Une nuance de la palette : la teinte et la place du curseur restent celles choisies, sans arrondi. */
    function mix(next) {
      hsv = next;
      shown[active] = toRgb(hsv);
      rows[active].own.checked = false;
      refresh(active);
      paintPalette();
      onChange(values());
    }

    function point(event) {
      var box = area.getBoundingClientRect();
      mix({ h: hsv.h, s: clamp((event.clientX - box.left) / box.width), v: clamp(1 - (event.clientY - box.top) / box.height) });
    }
    area.addEventListener("pointerdown", function (event) {
      if (event.button) return;
      area.setPointerCapture(event.pointerId);
      point(event);
    });
    area.addEventListener("pointermove", function (event) {
      if (area.hasPointerCapture(event.pointerId)) point(event);
    });
    area.addEventListener("keydown", function (event) {
      var move = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, STEP], ArrowDown: [0, -STEP] }[event.key];
      if (!move) return;
      event.preventDefault();
      mix({ h: hsv.h, s: clamp(hsv.s + move[0]), v: clamp(hsv.v + move[1]) });
    });
    hue.addEventListener("input", function () { mix({ h: Number(hue.value), s: hsv.s, v: hsv.v }); });

    rows.forEach(function (row, index) { refresh(index); });
    select(0);
    return {
      node: el("div", { className: "color-picker" }, rows.map(function (row) { return row.node; })
        .concat(el("div", { className: "picker-palette" }, [area, hue]))),
      values: values,
    };
  }

  window.AlaxarColors = { create: create };
})();
