# 🎌 AnimesOnline — Addon para Stremio

Addon não oficial para o Stremio que permite assistir animes do [AnimesOnline.cloud](https://animesonline.cloud/) diretamente no Stremio, com episódios organizados por temporada.

---

## ✨ Funcionalidades

- 📺 **Séries com episódios separados** — cada episódio aparece individualmente, não como um único item
- 🎬 **Filmes** — anime filmes em catálogo separado
- 🗂️ **Catálogos diversificados:**
  - Lançamentos
  - Populares
  - Em Exibição
  - Filmes
  - Ação, Aventura, Romance, Comédia, Fantasia, Sobrenatural, Ecchi, Drama
- ⚡ Cache inteligente para carregamento rápido
- 🔄 Retry automático em caso de falhas de rede

---

## 🚀 Como Hospedar

### Opção 1 — Render.com (Recomendado, Gratuito)

1. Faça fork ou upload deste repositório no GitHub
2. Acesse [render.com](https://render.com) e crie uma conta gratuita
3. Clique em **New → Web Service**
4. Conecte seu repositório GitHub
5. As configurações já estão no `render.yaml` — clique em **Deploy**
6. Após o deploy, copie a URL do serviço (ex: `https://stremio-animesonline.onrender.com`)
7. Instale no Stremio adicionando: `https://seu-servico.onrender.com/manifest.json`

### Opção 2 — Railway.app (Gratuito)

1. Acesse [railway.app](https://railway.app)
2. Clique em **New Project → Deploy from GitHub repo**
3. Selecione este repositório
4. O Railway detecta automaticamente Node.js e faz o deploy
5. Copie a URL gerada e adicione `/manifest.json` no final
6. Instale no Stremio

### Opção 3 — Heroku

1. Instale a [Heroku CLI](https://devcenter.heroku.com/articles/heroku-cli)
2. Execute:
```bash
heroku create meu-addon-animesonline
git push heroku main
```
3. Acesse `https://meu-addon-animesonline.herokuapp.com/manifest.json`

### Opção 4 — Local (para testes)

```bash
npm install
npm start
```

Acesse: `http://localhost:7000/manifest.json`

Para instalar no Stremio localmente, use: `http://SEU_IP_LOCAL:7000/manifest.json`

---

## 📲 Como Instalar no Stremio

1. Abra o Stremio
2. Vá em **Configurações → Addons**
3. Clique em **+ Addon**
4. Cole a URL do seu addon hospedado: `https://seu-servico.onrender.com/manifest.json`
5. Clique em **Instalar**

Ou acesse a URL do manifest no navegador enquanto o Stremio está aberto — ele vai perguntar se deseja instalar.

---

## 🛠️ Estrutura do Projeto

```
stremio-addon/
├── index.js          # Servidor Express + endpoints do addon
├── src/
│   ├── manifest.js   # Definição dos catálogos e tipos
│   └── scraper.js    # Scraping do AnimesOnline.cloud
├── package.json
├── Procfile          # Para Heroku
├── render.yaml       # Para Render.com
└── README.md
```

---

## 📡 Endpoints

| Endpoint | Descrição |
|---|---|
| `GET /manifest.json` | Manifesto do addon |
| `GET /catalog/:type/:id.json` | Lista de animes |
| `GET /meta/:type/:id.json` | Metadados + lista de episódios |
| `GET /stream/:type/:id.json` | Links de stream |
| `GET /health` | Status do servidor |

---

## ⚠️ Aviso Legal

Este addon é um projeto de código aberto não oficial e não tem afiliação com o AnimesOnline.cloud ou Stremio. Destina-se apenas para uso pessoal e educacional.

---

## 🐛 Problemas Conhecidos

- Alguns hosts de vídeo (ex: MixDrop, StreamTape) exigem o **Stremio Desktop** ou **Android** para funcionar — a versão web do Stremio pode não reproduzir todos os links
- O site fonte pode alterar sua estrutura HTML, exigindo atualização dos seletores no `scraper.js`
- Se um anime não carregar episódios, o site pode usar uma estrutura diferente — abra uma issue no GitHub

---

## 🔧 Personalização

Para adicionar novos catálogos de gênero, edite:
- `src/manifest.js` — adicione o catálogo no array `CATALOGS`
- `src/scraper.js` — adicione o slug do gênero no objeto `GENRE_MAP`
