import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Inclua apenas os arquivos que o navegador usa e as licenças das fontes.
const assets = [
  'app.js', 'demo.js', 'styles.css', 'lobbito.svg', 'favicon.ico',
  'capa.webp', 'arena.jpg', 'manrope.woff2', 'barlow-condensed.woff2',
];
const source = new URL('../public/', import.meta.url);
const site = '_site';
const original = await readFile(new URL('index.html', source), 'utf8');
const guide = await readFile(new URL('./pages-guide.html', import.meta.url), 'utf8');
const pageUrl = 'https://dennerewerton.github.io/FF-Salas-API/';
// A confirmação do Search Console pertence apenas ao repositório que a configurou.
const verification = process.env.GOOGLE_SITE_VERIFICATION;
if (verification && !/^[A-Za-z0-9_-]+$/.test(verification)) {
  throw new Error('GOOGLE_SITE_VERIFICATION deve conter somente o valor do atributo content.');
}
const image = new URL('compartilhar.jpg', pageUrl).href;
const page = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  url: pageUrl,
  name: original.match(/<title>([^<]+)<\/title>/)[1],
  description: original.match(/<meta name="description" content="([^"]+)"/)[1],
  inLanguage: 'pt-BR',
  image,
  relatedLink: 'https://api.lobbito.com.br/',
  mainEntity: {
    '@type': 'WebApplication',
    name: 'Demonstração da Lobbito API para Free Fire',
    url: pageUrl,
    browserRequirements: 'JavaScript',
    featureList: ['Simulação de salas personalizadas', 'Resultados de exemplo', 'Consulta de perfil fictício por ID'],
  },
};
const html = original
  .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-demo-only>')
  .replace('<meta charset="utf-8">', `<meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
  <link rel="canonical" href="${pageUrl}">
  ${verification ? `<meta name="google-site-verification" content="${verification}">` : ''}
  <meta name="robots" content="index,follow,max-image-preview:large">
  <meta property="og:url" content="${pageUrl}">
  <link rel="preload" as="image" href="capa.webp" fetchpriority="high">`)
  .replace(/<meta property="og:image" content="[^"]+">/, `<meta property="og:image" content="${image}">`)
  .replace('</head>', `  <script type="application/ld+json">${JSON.stringify(page)}</script>\n</head>`)
  .replace('<!-- pages-guide -->', guide.trim())
  .replace(/<form id="connection-form"[^>]*>[\s\S]*?<\/form>/, '');

if (!html.includes('data-demo-only') || html.includes('id="api-key"') || html.includes('id="connection-form"')) {
  throw new Error('A página pública deve conter somente a demonstração, sem formulário de chave.');
}
await mkdir(site, { recursive: true });
for (const file of assets) await copyFile(new URL(file, source), join(site, file));
for (const file of ['LICENSE-barlowcondensed.txt', 'LICENSE-manrope.txt', 'compartilhar.jpg']) {
  await copyFile(new URL('../docs/' + file, import.meta.url), join(site, file));
}
await writeFile(join(site, 'index.html'), html);
await writeFile(join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${pageUrl}</loc></url>
</urlset>
`);
