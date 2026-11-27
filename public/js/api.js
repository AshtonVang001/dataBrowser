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
};
