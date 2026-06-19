const express = require("express");
const cors = require("cors");
const manifest = require("./src/manifest");
const {
  getLatestAnime,
  getPopularAnime,
  getAiringAnime,
  getMoviesAnime,
  getGenreAnime,
  getAnimeMeta,
  getStreams
} = require("./src/scraper");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.redirect("/manifest.json");
});

app.get("/manifest.json", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.json(manifest);
});

app.get("/catalog/:type/:id.json", handleCatalog);
app.get("/catalog/:type/:id/skip=:skip.json", handleCatalog);

async function handleCatalog(req, res) {
  const { type, id } = req.params;
  const skip = parseInt(req.params.skip || req.query.skip || "0");

  try {
    let metas = [];

    switch (id) {
      case "ao-latest":
        metas = await getLatestAnime(skip);
        break;
      case "ao-popular":
        metas = await getPopularAnime(skip);
        break;
      case "ao-airing":
        metas = await getAiringAnime(skip);
        break;
      case "ao-movies":
        metas = await getMoviesAnime(skip);
        break;
      default:
        if (id.startsWith("ao-genre-")) {
          metas = await getGenreAnime(id, skip);
        }
        break;
    }

    metas = metas.filter((m) => m.type === type);

    res.setHeader("Cache-Control", "max-age=3600, stale-while-revalidate=600");
    res.json({ metas });
  } catch (err) {
    console.error(`[catalog/${type}/${id}] Error:`, err.message);
    res.json({ metas: [] });
  }
}

app.get("/meta/:type/:id.json", async (req, res) => {
  const { type, id } = req.params;

  try {
    const slug = id.replace(/^ao:/, "");
    const meta = await getAnimeMeta(slug);

    if (!meta) {
      return res.status(404).json({ err: "not found" });
    }

    res.setHeader("Cache-Control", "max-age=1800, stale-while-revalidate=300");
    res.json({ meta });
  } catch (err) {
    console.error(`[meta/${type}/${id}] Error:`, err.message);
    res.status(500).json({ err: "internal error" });
  }
});

app.get("/stream/:type/:id.json", async (req, res) => {
  const { type, id } = req.params;

  try {
    const streams = await getStreams(id);

    if (!streams.length) {
      return res.json({
        streams: [
          {
            title: "Sem stream disponível",
            url: "https://animesonline.cloud",
            behaviorHints: { notWebReady: true }
          }
        ]
      });
    }

    res.setHeader("Cache-Control", "max-age=900, stale-while-revalidate=60");
    res.json({ streams });
  } catch (err) {
    console.error(`[stream/${type}/${id}] Error:`, err.message);
    res.json({ streams: [] });
  }
});

app.get("/health", (_, res) => res.json({ status: "ok", addon: manifest.name }));

const PORT = process.env.PORT || 7000;
app.listen(PORT, () => {
  console.log(`\n🎌 ${manifest.name} Stremio Addon rodando!`);
  console.log(`   → Local:    http://localhost:${PORT}/manifest.json`);
  console.log(`   → Para instalar no Stremio, use a URL acima\n`);
});
