// Fixed rosters for the scorer picker. Names here must match the `player`
// fields referenced by conditions in records.json exactly.

export type TeamMeta = {
  key: "home" | "away";
  name: string;
  short: string;
  flag: string; // emoji flag
  roster: string[];
};

export const HOME: TeamMeta = {
  key: "home",
  name: "Spain",
  short: "ESP",
  flag: "🇪🇸",
  roster: [
    "Lamine Yamal",
    "Nico Williams",
    "Álvaro Morata",
    "Dani Olmo",
    "Mikel Oyarzabal",
    "Pedri",
    "Ferran Torres",
  ],
};

export const AWAY: TeamMeta = {
  key: "away",
  name: "Argentina",
  short: "ARG",
  flag: "🇦🇷",
  roster: [
    "Lionel Messi",
    "Julián Álvarez",
    "Lautaro Martínez",
    "Ángel Di María",
    "Enzo Fernández",
    "Nicolás González",
  ],
};

export const TEAMS = { home: HOME, away: AWAY };
