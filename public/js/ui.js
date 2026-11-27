/**
 * UI — all DOM reading and rendering lives here.
 *
 * Keeping the DOM code in one module means app.js can focus on wiring events
 * and coordinating the Collection, without touching element ids directly.
 *
 * Untrusted text (titles, genres) is written with textContent / value, never
 * innerHTML, so user data can never inject HTML.
 */
var UI = {
  // Base directory for all images (covers and uploads are stored relative
  // to this, e.g. "covers/minecraft.png" or "uploads/abc123.png").
  IMG_BASE: "img/",

  /** Cache element references once the DOM is ready. */
  el: {},
  cache: function () {
    var ids = [
      "game-image", "f-title", "f-genre", "f-platform", "f-releaseYear",
      "f-rating", "f-multiplayer", "position-indicator",
      "first-btn", "prev-btn", "next-btn", "last-btn",
      "search-input", "search-btn", "sort-select", "sort-btn", "toggle-btn",
      "status-box", "games-tbody",
    ];
    for (var i = 0; i < ids.length; i++) {
      this.el[ids[i]] = document.getElementById(ids[i]);
    }
  },

  /** Fill the genre, platform and sort-by dropdowns from the model lists. */
  populateSelects: function () {
    this._fillOptions(this.el["f-genre"], Game.GENRES);
    this._fillOptions(this.el["f-platform"], Game.PLATFORMS);

    var sortSelect = this.el["sort-select"];
    sortSelect.innerHTML = "";
    Game.SORTABLE_FIELDS.forEach(function (field) {
      var opt = document.createElement("option");
      opt.value = field.key;
      opt.textContent = field.label;
      sortSelect.appendChild(opt);
    });
  },

  _fillOptions: function (select, values) {
    select.innerHTML = "";
    values.forEach(function (value) {
      var opt = document.createElement("option");
      opt.value = value;
      opt.textContent = value;
      select.appendChild(opt);
    });
  },

  /** Render the single-item browser (form fields, image, position, nav). */
  renderCurrent: function () {
    var game = Collection.current();
    var e = this.el;

    if (!game) {
      // Empty collection: clear the form and disable navigation.
      e["f-title"].value = "";
      e["f-genre"].value = "";
      e["f-platform"].value = "";
      e["f-releaseYear"].value = "";
      e["f-rating"].value = "";
      e["f-multiplayer"].checked = false;
      e["game-image"].removeAttribute("src");
      e["game-image"].alt = "No game selected";
      e["position-indicator"].textContent = "No games in the collection.";
      this._setNavDisabled(true, true);
      return;
    }

    e["f-title"].value = game.title;
    e["f-genre"].value = game.genre;
    e["f-platform"].value = game.platform;
    e["f-releaseYear"].value = game.releaseYear;
    e["f-rating"].value = game.rating;
    e["f-multiplayer"].checked = game.multiplayer;

    this.setImage(game.image, game.title);

    // One-based position for the user.
    e["position-indicator"].textContent =
      "Game " + (Collection.index + 1) + " of " + Collection.count();

    // Disable First/Previous at the start, Next/Last at the end.
    this._setNavDisabled(Collection.isFirst(), Collection.isLast());
  },

  /** Point the cover <img> at an image path, with a graceful fallback. */
  setImage: function (imagePath, title) {
    var img = this.el["game-image"];
    img.alt = title ? "Cover of " + title : "Game cover";
    if (imagePath) {
      img.src = this.IMG_BASE + imagePath;
    } else {
      img.removeAttribute("src");
    }
    // If the file is missing, hide the broken-image icon.
    img.onerror = function () {
      img.removeAttribute("src");
    };
  },

  _setNavDisabled: function (disableBack, disableForward) {
    this.el["first-btn"].disabled = disableBack;
    this.el["prev-btn"].disabled = disableBack;
    this.el["next-btn"].disabled = disableForward;
    this.el["last-btn"].disabled = disableForward;
  },

  /** Rebuild the full collection table, highlighting the current row. */
  renderTable: function () {
    var tbody = this.el["games-tbody"];
    tbody.innerHTML = "";

    if (Collection.isEmpty()) {
      var row = document.createElement("tr");
      var cell = document.createElement("td");
      cell.textContent = "No games to display.";
      cell.colSpan = 7;
      cell.style.textAlign = "center";
      row.appendChild(cell);
      tbody.appendChild(row);
      return;
    }

    Collection.games.forEach(function (game, i) {
      var row = document.createElement("tr");
      if (i === Collection.index) row.className = "current";

      UI._appendCell(row, i + 1); // one-based position
      UI._appendCell(row, game.title);
      UI._appendCell(row, game.genre);
      UI._appendCell(row, game.platform);
      UI._appendCell(row, game.releaseYear);
      UI._appendCell(row, game.rating.toFixed(1));
      UI._appendCell(row, game.multiplayer ? "Yes" : "No");

      // Clicking a row selects that game in the browser.
      row.addEventListener("click", function () {
        Collection.index = i;
        UI.renderCurrent();
        UI.renderTable();
      });

      tbody.appendChild(row);
    });
  },

  _appendCell: function (row, value) {
    var cell = document.createElement("td");
    cell.textContent = value; // safe: never interprets HTML
    row.appendChild(cell);
  },

  /** Render everything that depends on collection state. */
  renderAll: function () {
    this.renderCurrent();
    this.renderTable();
  },

  // --- Status messages ---------------------------------------------------
  setStatus: function (message, type) {
    var box = this.el["status-box"];
    box.textContent = message;
    box.className = "status-box " + (type || "");
  },

  clearStatus: function () {
    this.setStatus("", "");
  },
};
