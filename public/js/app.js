/**
 * app.js — application entry point.
 *
 * Responsibilities: initialize the UI, load the collection over AJAX, and wire
 * up the event listeners that connect user actions to the Collection + UI.
 * It holds no DOM or data logic of its own; it coordinates the other modules.
 */
var App = {
  sortAscending: true,

  init: function () {
    UI.cache();
    UI.populateSelects();
    this.bindEvents();
    this.loadCollection();
  },

  /** Load the original collection via an XHR GET of the JSON file (Stage 2). */
  loadCollection: function () {
    UI.setStatus("Loading games…", "");
    Api.getSeedJson(
      function (rawArray) {
        // Convert each plain JSON object into a Game instance.
        var games = rawArray.map(function (obj) {
          return Game.fromJson(obj);
        });
        Collection.setGames(games);
        Collection.goFirst();
        UI.renderAll();
        UI.setStatus(games.length + " games loaded successfully.", "success");
      },
      function (message) {
        Collection.setGames([]);
        UI.renderAll();
        UI.setStatus(message, "error");
      }
    );
  },

  bindEvents: function () {
    var e = UI.el;

    // --- Navigation ---
    e["first-btn"].addEventListener("click", function () {
      Collection.goFirst();
      UI.renderAll();
    });
    e["prev-btn"].addEventListener("click", function () {
      Collection.goPrevious();
      UI.renderAll();
    });
    e["next-btn"].addEventListener("click", function () {
      Collection.goNext();
      UI.renderAll();
    });
    e["last-btn"].addEventListener("click", function () {
      Collection.goLast();
      UI.renderAll();
    });

    // --- Position search ---
    e["search-btn"].addEventListener("click", function () {
      App.doSearch();
    });
    e["search-input"].addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") App.doSearch();
    });

    // --- Sorting ---
    e["sort-btn"].addEventListener("click", function () {
      App.doSort();
    });
    e["toggle-btn"].addEventListener("click", function () {
      App.sortAscending = !App.sortAscending;
      e["toggle-btn"].textContent = App.sortAscending
        ? "Order: Ascending"
        : "Order: Descending";
    });
  },

  doSearch: function () {
    UI.clearStatus();
    var result = Collection.goToPosition(UI.el["search-input"].value);
    if (!result.ok) {
      UI.setStatus(result.message, "error");
      return;
    }
    UI.renderAll();
    var game = Collection.current();
    UI.setStatus(
      "Showing position " + (Collection.index + 1) + ": " + game.title,
      "success"
    );
  },

  doSort: function () {
    if (Collection.isEmpty()) {
      UI.setStatus("Nothing to sort — the collection is empty.", "error");
      return;
    }
    var fieldKey = UI.el["sort-select"].value;
    Collection.sort(fieldKey, this.sortAscending);
    UI.renderAll();
    var label = Game.SORTABLE_FIELDS.find(function (f) {
      return f.key === fieldKey;
    }).label;
    UI.setStatus(
      "Sorted by " + label + " (" +
        (this.sortAscending ? "ascending" : "descending") + ").",
      "success"
    );
  },
};

document.addEventListener("DOMContentLoaded", function () {
  App.init();
});
