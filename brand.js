/* One brand per site. RFFX gets its own copy of this file, its own img/ and its own colours at the top of style.css. */
window.BRAND = {
  name: "TFXS", store: "tfxs", code: "TFXS", site: "theforexskyline.com",
  api: ["localhost", "127.0.0.1"].includes(location.hostname) ? "http://localhost:4000" : "https://api.theforexskyline.com",
  /* our own short link: short + CODE / broker. The server counts the visits from this day. */
  short: "https://theforexskyline.com/go/", since: "2026-12-29",
  help: { name: "John", tg: "JohnFromTfxs" },
  brokers: { AxiTrader: "Axi", PuPrime: "PU Prime", VTMarkets: "VT Markets", "VTMarkets Direct": "VT Markets", KudoTrade: "Kudo Trade" },
  robot: { name: "TITAN ULTIMATE", trades: "Gold" },
};
