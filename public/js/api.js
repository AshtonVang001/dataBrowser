/**
 * Api — the single place that talks to the server.
 *
 * All AJAX uses XMLHttpRequest (XHR), as required by the assignment
 * (fetch() is intentionally NOT used). Keeping every request here means the
 * rest of the app never duplicates request logic.
 *
 * STAGE 2 (Week 9): the browser retrieves the original collection by issuing
 * a direct XHR GET for the static JSON file. Later stages add methods that
 * talk to the PHP API instead, but this direct-GET method is kept so the
 * Week 9 requirement stays demonstrable.
 */
var Api = {
  SEED_URL: "data/games.json",
  API_URL: "api/games.php",
  QUERY_URL: "api/queries.php",

  /**
   * Issue a GET request for the original JSON collection file.
   * onSuccess receives the parsed array of plain objects.
   * onError receives a human-readable message.
   */
  getSeedJson: function (onSuccess, onError) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", this.SEED_URL, true); // true = asynchronous

    xhr.onreadystatechange = function () {
      // readyState 4 = request complete.
      if (xhr.readyState !== 4) return;

      if (xhr.status === 200) {
        try {
          var data = JSON.parse(xhr.responseText);
          onSuccess(data);
        } catch (e) {
          onError("The server returned data that is not valid JSON.");
        }
      } else {
        onError("Could not load data (HTTP " + xhr.status + ").");
      }
    };

    // Fires when the network request itself fails (server down, offline, ...).
    xhr.onerror = function () {
      onError("Network error. Make sure the local server is running.");
    };

    xhr.send();
  },

  /**
   * Shared XHR helper for the JSON API. Parses the standard
   * { success, data } / { success, error } envelope and routes to the right
   * callback. Used by every CRUD request so this logic is never duplicated.
   */
  _send: function (method, url, body, onSuccess, onError) {
    var xhr = new XMLHttpRequest();
    xhr.open(method, url, true);

    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      var parsed = null;
      try {
        parsed = JSON.parse(xhr.responseText);
      } catch (e) {
        parsed = null;
      }
      if (parsed && parsed.success) {
        onSuccess(parsed.data);
      } else if (parsed && parsed.error) {
        onError(parsed.error.message);
      } else {
        onError("Request failed (HTTP " + xhr.status + ").");
      }
    };

    xhr.onerror = function () {
      onError("Network error. Make sure the local server is running.");
    };

    xhr.send(body);
  },

  /** GET the full collection from the API (returns array of plain objects). */
  fetchGames: function (onSuccess, onError) {
    this._send("GET", this.API_URL, null, onSuccess, onError);
  },

  /**
   * Create (no id) or update (with id) a game. Sends multipart form data so an
   * optional image File can be uploaded in the same request.
   */
  saveGame: function (game, imageFile, onSuccess, onError) {
    var fd = new FormData();
    fd.append("action", game.id ? "update" : "create");
    if (game.id) fd.append("id", game.id);
    fd.append("title", game.title);
    fd.append("genre", game.genre);
    fd.append("platform", game.platform);
    fd.append("releaseYear", game.releaseYear);
    fd.append("rating", game.rating);
    fd.append("multiplayer", game.multiplayer ? "1" : "0");
    if (imageFile) fd.append("image", imageFile);
    this._send("POST", this.API_URL, fd, onSuccess, onError);
  },

  /** Delete a game by its stable database id. */
  deleteGame: function (id, onSuccess, onError) {
    var fd = new FormData();
    fd.append("action", "delete");
    fd.append("id", id);
    this._send("POST", this.API_URL, fd, onSuccess, onError);
  },

  /** Run a predefined database query (Stage 5) with optional parameters. */
  runQuery: function (type, params, onSuccess, onError) {
    var qs = "type=" + encodeURIComponent(type);
    params = params || {};
    Object.keys(params).forEach(function (key) {
      qs += "&" + encodeURIComponent(key) + "=" + encodeURIComponent(params[key]);
    });
    this._send("GET", this.QUERY_URL + "?" + qs, null, onSuccess, onError);
  },
};
