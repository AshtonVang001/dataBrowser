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
    Queries.init();
    this.loadCollection();
  },

  /**
   * Load the collection from the PHP API via XHR GET (the API returns the same
   * JSON the client then turns into Game instances). The earlier Stage 2
   * direct-GET of the static data/games.json file is preserved in git history
   * and still available as Api.getSeedJson() for demonstration.
   */
  loadCollection: function (afterId) {
    UI.setStatus("Loading games…", "");
    Api.fetchGames(
      function (rawArray) {
        App.applyGames(rawArray);
        if (afterId != null && Collection.selectById(afterId)) {
          // keep the just-saved item selected
        } else {
          Collection.goFirst();
        }
        UI.renderAll();
        UI.setMode("view");
        UI.setStatus(Collection.count() + " games loaded.", "success");
      },
      function (message) {
        App.applyGames([]);
        UI.renderAll();
        UI.setMode("view");
        UI.setStatus(message, "error");
      }
    );
  },

  /** Convert plain objects from the server into Game instances. */
  applyGames: function (rawArray) {
    var games = rawArray.map(function (obj) {
      return Game.fromJson(obj);
    });
    Collection.setGames(games);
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

    // --- Create / edit / delete ---
    e["insert-btn"].addEventListener("click", function () {
      App.startInsert();
    });
    e["edit-btn"].addEventListener("click", function () {
      App.startEdit();
    });
    e["delete-btn"].addEventListener("click", function () {
      App.doDelete();
    });
    e["save-btn"].addEventListener("click", function () {
      App.doSave();
    });
    e["cancel-btn"].addEventListener("click", function () {
      App.doCancel();
    });
    e["image-input"].addEventListener("change", function () {
      UI.previewSelectedImage();
    });
  },

  // --- CRUD actions --------------------------------------------------------
  startInsert: function () {
    UI.clearStatus();
    UI.setMode("insert");
    UI.prepareInsertForm();
  },

  startEdit: function () {
    if (Collection.isEmpty()) return;
    UI.clearStatus();
    UI.setMode("edit");
    UI.renderCurrent(); // fields already show the current game; just enable
  },

  doCancel: function () {
    UI.clearStatus();
    UI.setMode("view");
    UI.renderAll();
    UI.setStatus("Changes discarded.", "");
  },

  doSave: function () {
    var form = UI.readForm();

    // Light client-side check; the server performs full validation too.
    if (form.title === "") {
      UI.setStatus("Title is required.", "error");
      return;
    }

    // Build the object to save. In edit mode we carry the current id.
    var payload = {
      id: UI.mode === "edit" && Collection.current() ? Collection.current().id : null,
      title: form.title,
      genre: form.genre,
      platform: form.platform,
      releaseYear: form.releaseYear,
      rating: form.rating,
      multiplayer: form.multiplayer,
    };

    UI.setStatus("Saving…", "");
    Api.saveGame(
      payload,
      UI.selectedImageFile(),
      function (saved) {
        // Reload from the server so the collection matches the source of truth.
        App.loadCollection(saved.id);
        UI.setStatus('Saved "' + saved.title + '".', "success");
      },
      function (message) {
        UI.setStatus(message, "error");
      }
    );
  },

  doDelete: function () {
    var game = Collection.current();
    if (!game) return;

    if (!window.confirm('Delete "' + game.title + '"? This cannot be undone.')) {
      return;
    }

    UI.setStatus("Deleting…", "");
    Api.deleteGame(
      game.id,
      function () {
        App.loadCollection();
        UI.setStatus('Deleted "' + game.title + '".', "success");
      },
      function (message) {
        UI.setStatus(message, "error");
      }
    );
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
