/**
 * Collection — holds the array of Game objects and the "current position"
 * state for the single-item browser.
 *
 * Positions: the UI shows ONE-BASED positions to the user (e.g. "5 / 10"),
 * but internally everything is a ZERO-BASED array index. The id of a game is a
 * separate, stable database identifier and must never be confused with its
 * position in this array (the position changes when the array is sorted,
 * filtered, inserted into, or deleted from).
 */
var Collection = {
  games: [],   // array of Game instances
  index: 0,    // zero-based index of the currently displayed game

  /** Replace the whole collection (e.g. after loading from the server). */
  setGames: function (games) {
    this.games = games;
    // Clamp the current index so it always points at a valid game.
    if (this.index >= this.games.length) {
      this.index = Math.max(0, this.games.length - 1);
    }
  },

  isEmpty: function () {
    return this.games.length === 0;
  },

  count: function () {
    return this.games.length;
  },

  /** The game currently being displayed, or null if the collection is empty. */
  current: function () {
    if (this.isEmpty()) return null;
    return this.games[this.index];
  },

  // --- Navigation --------------------------------------------------------
  goFirst: function () {
    this.index = 0;
  },

  goLast: function () {
    this.index = Math.max(0, this.games.length - 1);
  },

  goPrevious: function () {
    if (this.index > 0) this.index--;
  },

  goNext: function () {
    if (this.index < this.games.length - 1) this.index++;
  },

  isFirst: function () {
    return this.index <= 0;
  },

  isLast: function () {
    return this.index >= this.games.length - 1;
  },

  /**
   * Jump to a ONE-BASED position typed by the user.
   * Returns { ok: true } on success or { ok: false, message } on bad input.
   */
  goToPosition: function (rawInput) {
    var text = String(rawInput).trim();
    if (text === "") {
      return { ok: false, message: "Enter a position to search for." };
    }
    // Reject non-integers (e.g. "3.5", "abc", "2x").
    if (!/^-?\d+$/.test(text)) {
      return { ok: false, message: "Position must be a whole number." };
    }
    var position = parseInt(text, 10); // one-based
    if (position < 1 || position > this.games.length) {
      return {
        ok: false,
        message:
          "Position out of range. Enter a number between 1 and " +
          this.games.length + ".",
      };
    }
    this.index = position - 1; // convert to zero-based
    return { ok: true };
  },

  /** Move the current pointer to the game with the given database id. */
  selectById: function (id) {
    for (var i = 0; i < this.games.length; i++) {
      if (this.games[i].id === Number(id)) {
        this.index = i;
        return true;
      }
    }
    return false;
  },

  // --- Sorting -----------------------------------------------------------
  /**
   * Sort the collection in place by a field key and direction.
   * Uses the field's declared type (Game.SORTABLE_FIELDS) to compare safely.
   * Keeps the SAME game selected after sorting by remembering its id.
   */
  sort: function (fieldKey, ascending) {
    var field = Game.SORTABLE_FIELDS.find(function (f) {
      return f.key === fieldKey;
    });
    if (!field) return;

    var selectedId = this.current() ? this.current().id : null;

    this.games.sort(function (a, b) {
      var result = Collection._compare(a[fieldKey], b[fieldKey], field.type);
      return ascending ? result : -result;
    });

    // Restore the pointer to the same game by id, if it still exists.
    if (selectedId != null) {
      this.selectById(selectedId);
    }
  },

  /** Type-aware comparator returning negative / zero / positive. */
  _compare: function (a, b, type) {
    if (type === "string") {
      return String(a).localeCompare(String(b));
    }
    if (type === "boolean") {
      // false (0) sorts before true (1) when ascending.
      return (a ? 1 : 0) - (b ? 1 : 0);
    }
    // number
    return Number(a) - Number(b);
  },
};
