/**
 * Game — the JavaScript class that represents a single item in the collection.
 *
 * Every plain object we receive from the server (JSON) is converted into a
 * Game instance so the rest of the app can rely on consistent data types
 * (numbers are numbers, the boolean is a real boolean, etc.).
 *
 * Required property types for the assignment item model:
 *   - two strings .......... title, platform
 *   - one number ........... releaseYear (int), rating (float)
 *   - one boolean .......... multiplayer
 *   - one category/enum .... genre (see Game.GENRES)
 *   - one image ............ image (stored as a filename, not the binary)
 */
class Game {
  constructor(data) {
    data = data || {};
    // id is the STABLE database identifier. It is null for a brand-new item
    // that has not been saved yet. It is NOT the collection position.
    this.id = data.id != null ? Number(data.id) : null;
    this.title = data.title != null ? String(data.title) : "";
    this.genre = data.genre != null ? String(data.genre) : "";
    this.platform = data.platform != null ? String(data.platform) : "";
    this.releaseYear = data.releaseYear != null ? parseInt(data.releaseYear, 10) : 0;
    this.rating = data.rating != null ? Number(data.rating) : 0;
    // Booleans can arrive as true/false, 1/0, or "true"/"false" from different
    // layers (JSON, PHP, MySQL). Normalize all of them to a real boolean.
    this.multiplayer = Game.toBoolean(data.multiplayer);
    this.image = data.image != null ? String(data.image) : "";
  }

  /** Build a Game from a parsed JSON object. */
  static fromJson(obj) {
    return new Game(obj);
  }

  /** Convert a mixed value (true/1/"true"/"on") into a real boolean. */
  static toBoolean(value) {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
    if (typeof value === "string") {
      var v = value.trim().toLowerCase();
      return v === "true" || v === "1" || v === "yes" || v === "on";
    }
    return false;
  }

  /** Plain object ready to be sent to the server as JSON. */
  toJson() {
    return {
      id: this.id,
      title: this.title,
      genre: this.genre,
      platform: this.platform,
      releaseYear: this.releaseYear,
      rating: this.rating,
      multiplayer: this.multiplayer,
      image: this.image,
    };
  }
}

// Allowed category values. Kept as an explicit allowlist (rather than being
// discovered dynamically) so the sort/filter UI and server validation agree.
Game.GENRES = [
  "Action-Adventure",
  "Battle Royale",
  "Metroidvania",
  "Party",
  "Platformer",
  "Sandbox",
  "Simulation",
  "Sports",
];

Game.PLATFORMS = ["PC", "Nintendo Switch", "PlayStation", "Xbox", "Mobile"];

// Fields the user may sort by, with the data type so the comparator picks the
// right comparison strategy. Defined manually for clear, safe behavior.
Game.SORTABLE_FIELDS = [
  { key: "title", label: "Title", type: "string" },
  { key: "genre", label: "Genre", type: "string" },
  { key: "platform", label: "Platform", type: "string" },
  { key: "releaseYear", label: "Release Year", type: "number" },
  { key: "rating", label: "Rating", type: "number" },
  { key: "multiplayer", label: "Multiplayer", type: "boolean" },
];
