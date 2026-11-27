/**
 * Node-based regression tests for the DOM-free logic modules (Game model and
 * Collection navigation / search / sort). Run with:  node tests/logic.test.js
 *
 * These modules are plain scripts that attach to the global scope, so we read
 * the source and evaluate it here rather than using module imports.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

// Build a shared sandbox and load the two browser scripts into it. The files
// are concatenated and run in a single scope so Collection can see Game (a
// `class` declaration is lexically scoped and is not attached to the global),
// then both are exported onto the sandbox object for the tests to use.
const sandbox = {};
vm.createContext(sandbox);
const sources = ["public/js/models/Game.js", "public/js/collection.js"]
  .map((rel) => fs.readFileSync(path.join(__dirname, "..", rel), "utf8"))
  .join("\n");
vm.runInContext(
  sources + "\nthis.Game = Game; this.Collection = Collection;",
  sandbox,
  { filename: "logic-modules" }
);
const { Game, Collection } = sandbox;

let passed = 0;
let failed = 0;
function check(name, condition) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error("  FAIL: " + name);
  }
}

function seed() {
  const raw = JSON.parse(
    fs.readFileSync(path.join(__dirname, "..", "database/seed.json"), "utf8")
  );
  Collection.setGames(raw.map((o) => Game.fromJson(o)));
  Collection.goFirst();
}

// --- Game model ---
(() => {
  const g = Game.fromJson({
    id: "5",
    title: "Test",
    releaseYear: "2020",
    rating: "8.5",
    multiplayer: 1,
  });
  check("id coerced to number", g.id === 5);
  check("releaseYear parsed to int", g.releaseYear === 2020);
  check("rating parsed to float", g.rating === 8.5);
  check("multiplayer 1 -> true", g.multiplayer === true);
  check("toBoolean('false') -> false", Game.toBoolean("false") === false);
  check("toBoolean('true') -> true", Game.toBoolean("true") === true);
})();

// --- Navigation + boundaries ---
(() => {
  seed();
  check("initial count 10", Collection.count() === 10);
  check("starts at index 0", Collection.index === 0);
  check("isFirst at start", Collection.isFirst() === true);
  Collection.goPrevious();
  check("goPrevious clamps at first", Collection.index === 0);
  Collection.goLast();
  check("goLast -> index 9", Collection.index === 9);
  check("isLast at end", Collection.isLast() === true);
  Collection.goNext();
  check("goNext clamps at last", Collection.index === 9);
  Collection.goFirst();
  Collection.goNext();
  check("goNext moves forward", Collection.index === 1);
})();

// --- Position search (one-based, validation) ---
(() => {
  seed();
  check("search valid position 5", Collection.goToPosition("5").ok && Collection.index === 4);
  check("search empty rejected", Collection.goToPosition("").ok === false);
  check("search non-integer rejected", Collection.goToPosition("3.5").ok === false);
  check("search text rejected", Collection.goToPosition("abc").ok === false);
  check("search 0 out of range", Collection.goToPosition("0").ok === false);
  check("search 11 out of range", Collection.goToPosition("11").ok === false);
  check("search negative rejected", Collection.goToPosition("-2").ok === false);
})();

// --- Sorting (type-aware, keeps selection) ---
(() => {
  seed();
  Collection.sort("title", true);
  check("string sort ascending", Collection.games[0].title === "Among Us");
  Collection.sort("title", false);
  check("string sort descending", Collection.games[0].title === "The Legend of Zelda: Breath of the Wild");
  Collection.sort("rating", false);
  check("number sort desc -> highest first", Collection.games[0].rating === 9.7);
  Collection.sort("releaseYear", true);
  check("number sort asc -> oldest first", Collection.games[0].releaseYear === 2006);
  Collection.sort("multiplayer", true);
  check("boolean sort asc -> false first", Collection.games[0].multiplayer === false);

  // Selection follows the same game by id across a sort.
  seed();
  Collection.selectById(7); // Zelda
  const before = Collection.current().id;
  Collection.sort("title", true);
  check("selection preserved across sort", Collection.current().id === before);
})();

// --- Empty + single-item collections ---
(() => {
  Collection.setGames([]);
  check("empty isEmpty", Collection.isEmpty() === true);
  check("empty current() null", Collection.current() === null);
  check("empty search rejected", Collection.goToPosition("1").ok === false);

  Collection.setGames([Game.fromJson({ id: 1, title: "Solo" })]);
  Collection.goFirst();
  check("single isFirst && isLast", Collection.isFirst() && Collection.isLast());
})();

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed === 0 ? 0 : 1);
