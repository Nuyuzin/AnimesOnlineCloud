const axios = require("axios");
const axiosRetry = require("axios-retry").default || require("axios-retry");
const cheerio = require("cheerio");
const NodeCache = require("node-cache");

const BASE_URL = "https://animesonline.cloud";
const cache = new NodeCache({ stdTTL: 3600, checkperiod: 600 });

const http = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
    Referer: BASE_URL
  }
});

axiosRetry(http, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (err) =>
    axiosRetry.isNetworkOrIdempotentRequestError(err) ||
    (err.response && err.response.status >= 500)
});

async function fetchPage(url) {
  const cached = cache.get(url);
  if (cached) return cached;
  const { data } = await http.get(url);
  cache.set(url, data);
  return data;
}

function slugFromUrl(url) {
  return url
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/\/$/, "")
    .replace(/^\//, "")
    .replace(/\//g, "__");
}

function urlFromSlug(slug) {
  return "/" + slug.replace(/__/g, "/") + "/";
}

function parseAnimeCards($, selector) {
  const results = [];
  $(selector).each((_, el) => {
    const $el = $(el);
    const anchor =
      $el.is("a") ? $el : $el.find("a[href*='/']").first();
    const href = anchor.attr("href") || "";
    if (!href || href.includes("categoria") || href.includes("genero") || href.includes("temporada")) return;

    const title =
      $el.find(".title, .entry-title, h2, h3, .nome, .titulo").first().text().trim() ||
      anchor.attr("title") ||
      anchor.text().trim();

    const img =
      $el.find("img").first().attr("data-src") ||
      $el.find("img").first().attr("src") ||
      "";

    const rating =
      $el.find(".rating, .nota, .score, .imdb").first().text().trim() || undefined;

    if (!title || !href) return;

    const id = "ao:" + slugFromUrl(href);
    results.push({ id, title, href, img, rating });
  });
  return results;
}

function stremioMeta(item, type) {
  return {
    id: item.id,
    type,
    name: item.title,
    poster: item.img || undefined,
    posterShape: "poster",
    background: item.img || undefined,
    imdbRating: item.rating || undefined,
    description: item.description || undefined,
    genres: item.genres || undefined,
    year: item.year || undefined
  };
}

async function getLatestAnime(skip = 0) {
  const page = Math.floor(skip / 20) + 1;
  const cacheKey = `latest:${page}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const url = page > 1 ? `/page/${page}/` : `/`;
  const html = await fetchPage(url);
  const $ = cheerio.load(html);

  let items = parseAnimeCards($,
    ".post-thumbnail, .listinha .item, article.TPost, .flw-item, .film_list-wrap .flw-item, .anime-list .item, .anipost, .elanimes-grid .elanime"
  );

  if (!items.length) {
    items = parseAnimeCards($, "article");
  }

  const result = items.map((i) => stremioMeta(i, "series")).filter((m) => m.name);
  cache.set(cacheKey, result);
  return result;
}

async function getPopularAnime(skip = 0) {
  const page = Math.floor(skip / 20) + 1;
  const cacheKey = `popular:${page}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const url = page > 1 ? `/mais-vistos/page/${page}/` : `/mais-vistos/`;
  try {
    const html = await fetchPage(url);
    const $ = cheerio.load(html);
    let items = parseAnimeCards($, "article, .TPost, .flw-item, .anipost");
    if (!items.length) {
      items = parseAnimeCards($, ".item");
    }
    const result = items.map((i) => stremioMeta(i, "series")).filter((m) => m.name);
    cache.set(cacheKey, result);
    return result;
  } catch {
    return getLatestAnime(skip);
  }
}

async function getAiringAnime(skip = 0) {
  const page = Math.floor(skip / 20) + 1;
  const cacheKey = `airing:${page}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const url = page > 1 ? `/em-exibicao/page/${page}/` : `/em-exibicao/`;
  try {
    const html = await fetchPage(url);
    const $ = cheerio.load(html);
    let items = parseAnimeCards($, "article, .TPost, .flw-item, .anipost, .item");
    const result = items.map((i) => stremioMeta(i, "series")).filter((m) => m.name);
    if (result.length) {
      cache.set(cacheKey, result);
      return result;
    }
  } catch {
    // fallback
  }
  return getLatestAnime(skip);
}

async function getMoviesAnime(skip = 0) {
  const page = Math.floor(skip / 20) + 1;
  const cacheKey = `movies:${page}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const candidates = [
    `/filmes/page/${page}/`,
    `/categoria/filmes/page/${page}/`,
    `/genero/filme/page/${page}/`,
    `/filmes-animes/page/${page}/`
  ];

  for (const url of candidates) {
    try {
      const html = await fetchPage(url);
      const $ = cheerio.load(html);
      let items = parseAnimeCards($, "article, .TPost, .flw-item, .anipost, .item");
      if (items.length) {
        const result = items.map((i) => stremioMeta(i, "movie")).filter((m) => m.name);
        cache.set(cacheKey, result);
        return result;
      }
    } catch {
      continue;
    }
  }
  return [];
}

const GENRE_MAP = {
  "ao-genre-acao": "acao",
  "ao-genre-aventura": "aventura",
  "ao-genre-romance": "romance",
  "ao-genre-comedia": "comedia",
  "ao-genre-fantasia": "fantasia",
  "ao-genre-sobrenatural": "sobrenatural",
  "ao-genre-ecchi": "ecchi",
  "ao-genre-drama": "drama"
};

async function getGenreAnime(catalogId, skip = 0) {
  const genre = GENRE_MAP[catalogId];
  if (!genre) return [];

  const page = Math.floor(skip / 20) + 1;
  const cacheKey = `genre:${genre}:${page}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const candidates = [
    `/genero/${genre}/page/${page}/`,
    `/categoria/${genre}/page/${page}/`,
    `/generos/${genre}/page/${page}/`
  ];

  for (const url of candidates) {
    try {
      const html = await fetchPage(url);
      const $ = cheerio.load(html);
      let items = parseAnimeCards($, "article, .TPost, .flw-item, .anipost, .item");
      if (items.length) {
        const result = items.map((i) => stremioMeta(i, "series")).filter((m) => m.name);
        cache.set(cacheKey, result);
        return result;
      }
    } catch {
      continue;
    }
  }
  return [];
}

async function getAnimeMeta(slug) {
  const cacheKey = `meta:${slug}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const relUrl = urlFromSlug(slug);
  const html = await fetchPage(relUrl);
  const $ = cheerio.load(html);

  const title =
    $("h1.entry-title, h1.titulo, h1.title, .anime-title h1, .elanime-title, h1").first().text().trim() ||
    $("title").text().split("|")[0].trim();

  const poster =
    $(".poster img, .capa img, .thumb img, .anime-image img, .entry-thumb img").first().attr("data-src") ||
    $(".poster img, .capa img, .thumb img, .anime-image img, .entry-thumb img").first().attr("src") ||
    $("meta[property='og:image']").attr("content") ||
    "";

  const background =
    $("meta[property='og:image']").attr("content") || poster;

  const description =
    $(".sinopse p, .entry-content p, .synopsis p, .descricao p, .anime-sinopse p").first().text().trim() ||
    $("meta[name='description']").attr("content") ||
    "";

  const genres = [];
  $(".genero a, .genres a, .categorias a, .genre a").each((_, el) => {
    const g = $(el).text().trim();
    if (g) genres.push(g);
  });

  const year =
    $(".ano, .year, .data, .lancamento").first().text().replace(/\D/g, "").trim() || undefined;

  const episodes = await scrapeEpisodes($, slug);

  const isMovie = episodes.length <= 1 &&
    ($(".genero a, .genres a").text().toLowerCase().includes("filme") ||
     $(".categorias a").text().toLowerCase().includes("filme") ||
     title.toLowerCase().includes("filme") ||
     title.toLowerCase().includes("movie"));

  const type = isMovie ? "movie" : "series";

  const meta = {
    id: "ao:" + slug,
    type,
    name: title,
    poster: poster || undefined,
    posterShape: "poster",
    background: background || undefined,
    description: description || undefined,
    genres: genres.length ? genres : undefined,
    year: year ? parseInt(year) : undefined,
    videos: type === "series" ? episodes : undefined
  };

  cache.set(cacheKey, meta, 1800);
  return meta;
}

async function scrapeEpisodes($, slug) {
  const episodes = [];

  const epSelectors = [
    ".episodios li, .episodelist li",
    ".ep-list li, .episodio-lista li",
    "ul.episodios li",
    ".eplister ul li",
    ".scroll-eps li",
    ".elanimes-episodes li",
    "li[data-number]"
  ];

  let found = false;
  for (const sel of epSelectors) {
    const $eps = $(sel);
    if ($eps.length > 0) {
      $eps.each((_, el) => {
        const $ep = $(el);
        const anchor = $ep.find("a").first();
        const href = anchor.attr("href") || "";
        if (!href) return;

        const numText =
          $ep.find(".numerando, .num, .ep-num, .episode-number").first().text().trim() ||
          $ep.attr("data-number") ||
          anchor.text().trim();

        const epMatch = numText.match(/(\d+)\s*[-x]\s*(\d+)/);
        const season = epMatch ? parseInt(epMatch[1]) : 1;
        const episode = epMatch
          ? parseInt(epMatch[2])
          : parseInt(numText.replace(/\D/g, "")) || episodes.length + 1;

        const epTitle =
          $ep.find(".episodiotitle, .ep-title, .title").first().text().trim() ||
          `Episódio ${episode}`;

        const thumb =
          $ep.find("img").first().attr("data-src") ||
          $ep.find("img").first().attr("src") ||
          undefined;

        const epSlug = slugFromUrl(href);
        episodes.push({
          id: `ao:${slug}:${season}:${episode}`,
          title: epTitle,
          season,
          episode,
          thumbnail: thumb,
          streams: [{ url: `stremio://ao:${slug}:${season}:${episode}` }],
          _href: href
        });
      });
      if (episodes.length > 0) {
        found = true;
        break;
      }
    }
  }

  if (!found) {
    const linkPattern = /\/(?:ep|episodio|episode|assistir)[^"' ]*/gi;
    const relUrl = urlFromSlug(slug);
    const matches = [...$.html().matchAll(linkPattern)];
    const seen = new Set();
    matches.forEach((m) => {
      const href = m[0];
      if (seen.has(href)) return;
      seen.add(href);
      const epNum = parseInt(href.match(/(\d+)\/?$/)?.[1] || "0");
      if (epNum > 0) {
        const epSlug = slugFromUrl(href);
        episodes.push({
          id: `ao:${slug}:1:${epNum}`,
          title: `Episódio ${epNum}`,
          season: 1,
          episode: epNum,
          _href: BASE_URL + href
        });
      }
    });
  }

  episodes.sort((a, b) =>
    a.season !== b.season ? a.season - b.season : a.episode - b.episode
  );

  return episodes;
}

async function getStreams(stremioId) {
  const cacheKey = `streams:${stremioId}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const parts = stremioId.replace(/^ao:/, "").split(":");

  let epHref;
  if (parts.length >= 3) {
    const [slug, season, episode] = parts;
    epHref = await findEpisodeUrl(slug, parseInt(season), parseInt(episode));
  } else {
    epHref = urlFromSlug(parts[0]);
  }

  if (!epHref) return [];

  const streams = await extractStreamsFromPage(epHref);
  cache.set(cacheKey, streams, 900);
  return streams;
}

async function findEpisodeUrl(slug, season, episode) {
  try {
    const metaHtml = await fetchPage(urlFromSlug(slug));
    const $ = cheerio.load(metaHtml);

    const allLinks = [];
    $("a[href]").each((_, el) => {
      const href = $(el).attr("href") || "";
      if (href.includes(slug.replace(/__/g, "/").split("/")[0])) {
        allLinks.push(href);
      }
    });

    const epSelectors = [
      ".episodios li a",
      ".ep-list li a",
      ".eplister ul li a",
      ".scroll-eps li a"
    ];

    let epLinks = [];
    for (const sel of epSelectors) {
      $(sel).each((_, el) => {
        epLinks.push($(el).attr("href") || "");
      });
      if (epLinks.filter(Boolean).length > 0) break;
    }

    epLinks = epLinks.filter(Boolean);

    if (epLinks.length > 0) {
      const targetIdx = epLinks.length - episode;
      if (targetIdx >= 0 && targetIdx < epLinks.length) return epLinks[targetIdx];
      if (episode - 1 < epLinks.length) return epLinks[episode - 1];
      return epLinks[0];
    }

    const candidates = [
      `/${slug.replace(/__/g, "/")}-episodio-${episode}/`,
      `/${slug.replace(/__/g, "/")}-ep-${episode}/`,
      `/${slug.replace(/__/g, "/")}/episodio-${episode}/`,
      `/${slug.replace(/__/g, "/")}/ep${episode}/`
    ];

    for (const c of candidates) {
      try {
        await http.head(c);
        return c;
      } catch {
        continue;
      }
    }
  } catch (e) {
    console.error("findEpisodeUrl error:", e.message);
  }
  return null;
}

async function extractStreamsFromPage(href) {
  const streams = [];

  try {
    const html = await fetchPage(href);
    const $ = cheerio.load(html);

    const iframeSrc = $("iframe[src*='http'], iframe[data-src*='http']")
      .map((_, el) => $(el).attr("data-src") || $(el).attr("src"))
      .get()
      .filter(Boolean);

    for (const src of iframeSrc) {
      if (src.includes("mixdrop")) {
        const id = src.match(/mixdrop\.[^/]+\/(?:e|f)\/([^/?]+)/)?.[1];
        if (id) streams.push({ title: "MixDrop", url: `https://mixdrop.ag/e/${id}`, behaviorHints: { notWebReady: true } });
      } else if (src.includes("streamtape")) {
        streams.push({ title: "StreamTape", url: src, behaviorHints: { notWebReady: true } });
      } else if (src.includes("player") || src.includes("embed") || src.includes("watch")) {
        streams.push({ title: "Player Online", url: src, behaviorHints: { notWebReady: true } });
      } else {
        streams.push({ title: "Assistir Online", url: src, behaviorHints: { notWebReady: true } });
      }
    }

    $("source[src]").each((_, el) => {
      const src = $(el).attr("src");
      const label = $(el).attr("label") || $(el).attr("size") || "Auto";
      if (src && src.includes(".m3u8")) {
        streams.push({ title: `HLS ${label}`, url: src });
      } else if (src && (src.includes(".mp4") || src.includes(".mkv"))) {
        streams.push({ title: `MP4 ${label}`, url: src });
      }
    });

    const html2 = $.html();
    const m3u8Matches = html2.match(/["']([^"']+\.m3u8[^"']*)['"]/g) || [];
    m3u8Matches.forEach((m) => {
      const url = m.replace(/['"]/g, "");
      if (!streams.find((s) => s.url === url)) {
        streams.push({ title: "HLS Stream", url });
      }
    });

    const mp4Matches = html2.match(/["']([^"']+\.mp4[^"']*)['"]/g) || [];
    mp4Matches.forEach((m) => {
      const url = m.replace(/['"]/g, "");
      if (!streams.find((s) => s.url === url)) {
        streams.push({ title: "MP4 Stream", url });
      }
    });

    const jwpMatch = html2.match(/jwplayer[^;]*?file\s*:\s*["']([^"']+)['"]/i);
    if (jwpMatch) {
      const url = jwpMatch[1];
      if (!streams.find((s) => s.url === url)) {
        streams.push({ title: "JWPlayer", url });
      }
    }

    const videoJsMatch = html2.match(/data-setup[^>]*>[^<]*src[^:]*:\s*["']([^"']+)['"]/i);
    if (videoJsMatch) {
      const url = videoJsMatch[1];
      if (!streams.find((s) => s.url === url)) {
        streams.push({ title: "VideoJS", url });
      }
    }
  } catch (e) {
    console.error("extractStreamsFromPage error:", e.message);
  }

  return streams;
}

module.exports = {
  getLatestAnime,
  getPopularAnime,
  getAiringAnime,
  getMoviesAnime,
  getGenreAnime,
  getAnimeMeta,
  getStreams
};
