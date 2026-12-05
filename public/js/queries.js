/**
 * Queries — the Week 14 database-query panel.
 *
 * It is deliberately separate from the single-item browser: the browser edits
 * the collection, while this panel runs read-only predefined queries and shows
 * the results in their own table. Query types and their parameters are defined
 * here and must match the allowlist in api/queries.php.
 */
var Queries = {
  // Each definition has a server query `type` and optional parameter inputs.
  // `build` renders the inputs; `read` collects their values for the request.
  DEFS: [
    { type: "all", label: "All games" },
    {
      type: "by_genre",
      label: "Filter by genre",
      params: [{ id: "qp-genre", kind: "genre", name: "genre" }],
    },
    { type: "multiplayer", label: "Multiplayer games only" },
    {
      type: "rating_above",
      label: "Rating at least…",
      params: [{ id: "qp-min", kind: "number", name: "min", value: 9, min: 0, max: 10, step: 0.1 }],
    },
    {
      type: "year_range",
      label: "Released between…",
      params: [
        { id: "qp-from", kind: "number", name: "from", value: 2010, min: 1970, max: 2100 },
        { id: "qp-to", kind: "number", name: "to", value: 2020, min: 1970, max: 2100 },
      ],
    },
    { type: "count_by_genre", label: "Count of games by genre" },
    { type: "avg_rating_by_genre", label: "Average rating by genre" },
  ],

  el: {},

  init: function () {
    this.el = {
      select: document.getElementById("query-select"),
      params: document.getElementById("query-params"),
      runBtn: document.getElementById("run-query-btn"),
      status: document.getElementById("query-status"),
      thead: document.getElementById("query-thead"),
      tbody: document.getElementById("query-tbody"),
    };

    var select = this.el.select;
    select.innerHTML = "";
    this.DEFS.forEach(function (def) {
      var opt = document.createElement("option");
      opt.value = def.type;
      opt.textContent = def.label;
      select.appendChild(opt);
    });

    var self = this;
    select.addEventListener("change", function () {
      self.renderParams();
    });
    this.el.runBtn.addEventListener("click", function () {
      self.run();
    });

    this.renderParams();
  },

  currentDef: function () {
    var type = this.el.select.value;
    return this.DEFS.find(function (d) {
      return d.type === type;
    });
  },

  /** Render the parameter inputs for the selected query type. */
  renderParams: function () {
    var container = this.el.params;
    container.innerHTML = "";
    var def = this.currentDef();
    if (!def || !def.params) return;

    def.params.forEach(function (p) {
      var input;
      if (p.kind === "genre") {
        input = document.createElement("select");
        Game.GENRES.forEach(function (g) {
          var opt = document.createElement("option");
          opt.value = g;
          opt.textContent = g;
          input.appendChild(opt);
        });
      } else {
        input = document.createElement("input");
        input.type = "number";
        if (p.value != null) input.value = p.value;
        if (p.min != null) input.min = p.min;
        if (p.max != null) input.max = p.max;
        if (p.step != null) input.step = p.step;
      }
      input.id = p.id;
      input.className = "query-param-input";
      container.appendChild(input);
    });
  },

  /** Collect parameter values for the request. */
  readParams: function (def) {
    var params = {};
    (def.params || []).forEach(function (p) {
      var input = document.getElementById(p.id);
      if (input) params[p.name] = input.value;
    });
    return params;
  },

  run: function () {
    var def = this.currentDef();
    var self = this;
    this.setStatus("Running query…", "");

    Api.runQuery(
      def.type,
      this.readParams(def),
      function (data) {
        self.renderResults(data);
        self.setStatus(data.count + " row(s) returned.", "success");
      },
      function (message) {
        self.clearTable();
        self.setStatus(message, "error");
      }
    );
  },

  /** Build the separate results table from columns + rows. */
  renderResults: function (data) {
    var thead = this.el.thead;
    var tbody = this.el.tbody;
    thead.innerHTML = "";
    tbody.innerHTML = "";

    var headRow = document.createElement("tr");
    data.columns.forEach(function (col) {
      var th = document.createElement("th");
      th.textContent = col;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);

    if (!data.rows.length) {
      var emptyRow = document.createElement("tr");
      var cell = document.createElement("td");
      cell.textContent = "No rows matched this query.";
      cell.colSpan = data.columns.length || 1;
      cell.style.textAlign = "center";
      emptyRow.appendChild(cell);
      tbody.appendChild(emptyRow);
      return;
    }

    data.rows.forEach(function (row) {
      var tr = document.createElement("tr");
      data.columns.forEach(function (col) {
        var td = document.createElement("td");
        var value = row[col];
        // Present the multiplayer tinyint as Yes/No for readability.
        if (col === "multiplayer") value = Game.toBoolean(value) ? "Yes" : "No";
        td.textContent = value == null ? "" : value;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  },

  clearTable: function () {
    this.el.thead.innerHTML = "";
    this.el.tbody.innerHTML = "";
  },

  setStatus: function (message, type) {
    this.el.status.textContent = message;
    this.el.status.className = "status-box " + (type || "");
  },
};
