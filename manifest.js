const CATALOGS = [
  {
    type: "series",
    id: "ao-latest",
    name: "AnimesOnline - Lançamentos",
    extra: [{ name: "skip" }]
  },
  {
    type: "series",
    id: "ao-popular",
    name: "AnimesOnline - Populares",
    extra: [{ name: "skip" }]
  },
  {
    type: "series",
    id: "ao-airing",
    name: "AnimesOnline - Em Exibição",
    extra: [{ name: "skip" }]
  },
  {
    type: "movie",
    id: "ao-movies",
    name: "AnimesOnline - Filmes",
    extra: [{ name: "skip" }]
  },
  {
    type: "series",
    id: "ao-genre-acao",
    name: "AnimesOnline - Ação",
    extra: [{ name: "skip" }]
  },
  {
    type: "series",
    id: "ao-genre-aventura",
    name: "AnimesOnline - Aventura",
    extra: [{ name: "skip" }]
  },
  {
    type: "series",
    id: "ao-genre-romance",
    name: "AnimesOnline - Romance",
    extra: [{ name: "skip" }]
  },
  {
    type: "series",
    id: "ao-genre-comedia",
    name: "AnimesOnline - Comédia",
    extra: [{ name: "skip" }]
  },
  {
    type: "series",
    id: "ao-genre-fantasia",
    name: "AnimesOnline - Fantasia",
    extra: [{ name: "skip" }]
  },
  {
    type: "series",
    id: "ao-genre-sobrenatural",
    name: "AnimesOnline - Sobrenatural",
    extra: [{ name: "skip" }]
  },
  {
    type: "series",
    id: "ao-genre-ecchi",
    name: "AnimesOnline - Ecchi",
    extra: [{ name: "skip" }]
  },
  {
    type: "series",
    id: "ao-genre-drama",
    name: "AnimesOnline - Drama",
    extra: [{ name: "skip" }]
  }
];

const manifest = {
  id: "com.stremio.animesonline",
  version: "1.0.0",
  name: "AnimesOnline",
  description: "Assista animes do AnimesOnline.cloud diretamente no Stremio. Catálogos com lançamentos, populares, filmes e gêneros.",
  logo: "https://animesonline.cloud/wp-content/uploads/2020/01/cropped-favicon-192x192.png",
  background: "https://animesonline.cloud/wp-content/uploads/2023/01/bg.jpg",
  resources: ["catalog", "meta", "stream"],
  types: ["series", "movie"],
  catalogs: CATALOGS,
  behaviorHints: {
    adult: false,
    p2p: false
  }
};

module.exports = manifest;
