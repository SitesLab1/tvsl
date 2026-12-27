// Monta as páginas do site a partir de dados.json. Uso: node tools/gerar.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
const base = resolve(import.meta.dirname, '..'), saida = join(base, 'site');
const D = JSON.parse(readFileSync(join(base, 'dados.json'), 'utf8')), S = D.site;
const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const seguro = s => { if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) throw new Error('Endereço inválido: ' + s); return s; };
const tempo = s => `${Math.floor(s / 60)}min${String(Math.round(s % 60)).padStart(2, '0')}`;
const dia = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
const novelas = D.novelas.filter(n => n.publicada).map(n => ({ ...n, partes: n.temporadas.flatMap(t => t.partes.filter(p => p.publicada).map(p => ({ ...p, temporada: t.numero }))) })).filter(n => n.partes.length);
const reservados = ['novelas', 'novidades', 'privacidade', 'painel', 'img', 'videos', 'fontes', 'legendas'];
if (!novelas.length) throw new Error('O site precisa de pelo menos uma novela com uma parte publicada.');
if (new Set(novelas.map(n => n.slug)).size < novelas.length) throw new Error('Duas novelas estão com o mesmo endereço.');
for (const n of novelas) { seguro(n.slug); if (reservados.includes(n.slug)) throw new Error('Nome reservado: ' + n.slug); n.partes.forEach(p => seguro(p.slug)); }
const csp = "default-src 'self'; img-src 'self' data:; media-src 'self' https:; object-src 'none'; base-uri 'self'; form-action 'self'";
// páginas de novelas que saíram do site ou mudaram de endereço
for (const d of readdirSync(saida, { withFileTypes: true })) if (d.isDirectory() && !reservados.includes(d.name)) rmSync(join(saida, d.name), { recursive: true });
const paginas = [];
const icones = [
  ['Instagram da TVSL', S.instagram, '<g fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/></g><circle cx="17.2" cy="6.8" r="1.3"/>'],
  ['TikTok da TVSL', S.tiktok, '<path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>'],
  ['Mandar e-mail', 'mailto:' + S.email, '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 7 8.5-7"/></g>']
];
function grava(caminho, { titulo, descricao, imagem = 'img/compartilhar.jpg', imagemAlt = 'Estúdio da TVSL com cinco telas ligadas', corpo, classe = '', dados = [], indexar = true, extra = '' }) {
  const r = caminho === '404.html' ? new URL(S.endereco).pathname : '../'.repeat(caminho.split('/').length - 1), url = S.endereco + caminho.replace(/index\.html$/, '');
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${e(titulo)}</title>
<meta name="description" content="${e(descricao)}">
${indexar ? `<link rel="canonical" href="${e(url)}">` : '<meta name="robots" content="noindex">'}
<meta name="theme-color" content="#10161f">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="TVSL">
<meta property="og:title" content="${e(titulo)}">
<meta property="og:description" content="${e(descricao)}">
<meta property="og:url" content="${e(url)}">
<meta property="og:image" content="${e(S.endereco + imagem)}">
<meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${e(imagemAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="icon" href="${r}img/marca/icone-32.png" sizes="32x32" type="image/png"><link rel="icon" href="${r}img/marca/icone.png" sizes="256x256" type="image/png"><link rel="apple-touch-icon" href="${r}img/marca/icone.png">
<link rel="preload" href="${r}fontes/anybody.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}estilo.css">
${dados.map(d => `<script type="application/ld+json">${json({ '@context': 'https://schema.org', ...d })}</script>`).join('\n')}
</head>
<body class="${classe}" data-raiz="${r}">
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<header class="topo">${classe.includes('interna') ? `<a class="voltar" href="${r}" data-voltar><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m7-7-7 7 7 7"/></svg>Voltar</a>` : ''}<a class="marca" href="${r || './'}" aria-label="TVSL, página inicial"><img src="${r}img/marca/tvsl.webp" width="640" height="414" alt="TVSL"><span>TV Sites Lab</span></a>
<nav aria-label="Principal"><a href="${r}novelas/">Novelas</a><a href="${r}novidades/">Novidades</a><a class="so-largo" href="${r}#seu-negocio">Quero um site</a></nav></header>
<main id="conteudo">
${corpo(r)}
</main>
<footer class="rodape"><div class="sofa" aria-hidden="true"></div><div class="rodape-texto"><p><strong>TVSL</strong>, a TV Sites Lab. Novelinhas curtas para assistir de graça.</p>
<ul><li><a href="${e(S.instagram)}">Instagram da TVSL</a></li><li><a href="${e(S.tiktok)}">TikTok da TVSL</a></li><li><a href="${e(S.sitesLab)}">Site feito pela Sites Lab</a></li><li><a href="${r}privacidade/">Privacidade e direitos</a></li></ul></div>
<p class="miudo">Histórias fictícias. Personagens e cenas criados com inteligência artificial.</p></footer>
<ul class="flutua" aria-label="Fale com a TVSL">${icones.map(([n, h, d]) => `<li><a href="${e(h)}" aria-label="${n}" title="${n}"${h.startsWith('mailto:') ? ' data-email' : ' target="_blank" rel="noopener"'}><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg></a></li>`).join('')}</ul>
<script src="${r}site.js" defer></script>${extra}
</body>
</html>
`;
  const f = join(saida, caminho); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); if (indexar) paginas.push(url);
}
const luz = (r, v, c = '') => `<canvas class="luz ${c}" width="24" height="16" aria-hidden="true"${v ? ` data-luz="${r}${e(v)}"` : ''}></canvas>`;
const foto = (r, larga, alta, alt = '', extra = '') => `<picture>${alta ? `<source media="(max-width:600px)" srcset="${r}${e(alta)}">` : ''}<img src="${r}${e(larga)}" alt="${e(alt)}"${extra}></picture>`;
const cartaoParte = (r, n, p, i) => `<li><a class="parte" href="${r}${n.slug}/${p.slug}/" data-parte="${n.slug}/${p.slug}"><img src="${r}${e(p.capa)}" width="936" height="1664" loading="lazy" alt=""><span class="parte-texto"><b>Parte ${i + 1}: ${e(p.titulo)}</b><span>${tempo(p.segundos)}</span><i class="visto" hidden></i></span></a></li>`;
const cartaz = (r, n, topo) => `<section class="cartaz${topo ? ' solo' : ''}" aria-labelledby="t-cartaz" data-cartaz><div class="cartaz-cenas" aria-hidden="true">${n.partes.slice(0, 6).map((p, i) => `<div class="cena${i ? '' : ' ativa'}">${foto(r, p.cena || p.capa, p.cenaEmPe, '', i ? ' loading="lazy"' : '')}</div>`).join('')}</div><div class="cartaz-corpo"><div class="cartaz-texto">${topo ? `<h1 id="t-cartaz">${e(n.titulo)}</h1>` : `<h2 id="t-cartaz">Em cartaz: ${e(n.titulo)}</h2>`}<p>${e(n.resumo)}</p>${topo ? `<a class="botao" href="${r}${n.slug}/${n.partes[0].slug}/" data-continuar="${n.slug}">Assistir à Parte 1</a>` : `<a href="${r}${n.slug}/">Ver a página da novela</a>`}</div>${partes(r, n)}</div></section>`;
const cartaoNovela = (r, n) => `<a class="novela" href="${r}${n.slug}/">${foto(r, n.partes[0].cena || n.capa, n.partes[0].cenaEmPe)}<span><b>${e(n.titulo)}</b><span>${n.partes.length} ${n.partes.length > 1 ? 'partes' : 'parte'}, ${tempo(n.partes.reduce((s, p) => s + p.segundos, 0))} no total</span><span>${e(n.resumo)}</span></span></a>`;
const partes = (r, n) => n.temporadas.length > 1 ? n.temporadas.map(t => `<h3>Temporada ${t.numero}</h3><ul class="partes">${n.partes.filter(p => p.temporada === t.numero).map((p, i) => cartaoParte(r, n, p, i)).join('')}</ul>`).join('') : `<ul class="partes">${n.partes.map((p, i) => cartaoParte(r, n, p, i)).join('')}</ul>`;
const quem = (r, n) => n.personagens?.length ? `<section class="elenco" aria-labelledby="t-elenco"><div class="palco" data-elenco>${luz(r, n.partes.at(-1).trecho)}<i class="foco" aria-hidden="true"></i><h2 id="t-elenco">Quem é quem na história</h2><div class="fila">${n.personagens.map((p, i) => `<button type="button" class="pessoa" aria-pressed="${i === 0}" data-i="${i}"><img src="${r}${e(p.imagem)}" loading="lazy" alt="${e(p.nome)}"><span class="ficha"><b>${e(p.nome)}</b><span>${e(p.texto)}</span></span></button>`).join('')}</div></div></section>` : '';
const proxima = r => `<section class="proxima" id="proxima" aria-labelledby="t-prox"><div class="cortina" aria-hidden="true">${luz(r, 'videos/trechos/parte-1.mp4')}<i></i><i></i></div><div class="proxima-texto"><h2 id="t-prox">Próxima história</h2><p>${e(D.proxima.texto)}</p><p class="quando" data-previsao="${e(D.proxima.previsao)}">Em breve</p><div class="acoes"><button type="button" class="botao" data-avisar hidden>Quero ser avisado</button><a class="botao claro" href="${e(S.instagram)}">Seguir no Instagram</a></div></div></section>`;
const n0 = novelas[0];
// as três telas do meio: as partes da novela em cartaz e, se faltar, as das outras
const naParede = novelas.flatMap(n => n.partes.map((p, i) => ({ nome: n === n0 ? `Parte ${i + 1}` : `${n.titulo}, parte ${i + 1}`, acao: 'Assistir', href: `${n.slug}/${p.slug}/`, capa: p.capa, trecho: p.trecho }))).slice(0, 3);
const casos = [
  ['negocio-1', 'A cliente procura', 'A Sônia procura a Nanda no celular e não aparece nada.', 'Sônia olha para o celular, decepcionada'],
  ['negocio-2', 'Outra pessoa responde', 'Ela liga para o salão, e a Verônica conta a versão dela.', 'Verônica fala ao telefone enquanto Téo escuta, assustado'],
  ['negocio-3', 'O site mostra quem é você', 'Quem procura encontra o seu nome, o seu trabalho e o seu contato.', 'Nanda atende o telefone sorrindo, no salão dela']
];
// início
grava('index.html', {
  titulo: 'TVSL: novelinhas curtas para assistir de graça', descricao: 'A TV Sites Lab faz novelinhas em partes curtas. Entre no estúdio, escolha uma tela e assista de graça, sem cadastro.', classe: 'inicio',
  dados: [{ '@type': 'Organization', name: 'TVSL', alternateName: 'TV Sites Lab', url: S.endereco, logo: S.endereco + 'img/marca/icone.png', sameAs: [S.instagram, S.tiktok] }],
  corpo: r => `<div class="entrada"><section class="estudio" aria-labelledby="t-inicio" data-estudio><div class="camera"><div class="cenario"><picture><source media="(max-width:760px)" srcset="${r}img/estudio-em-pe.webp"><img class="fundo" src="${r}img/estudio-deitado.webp" alt="" fetchpriority="high"></picture>${luz(r, '', 'luz-estudio')}
<ul class="telas">${[...naParede, { nome: 'Próxima história', acao: 'Ver quando sai', href: '#proxima', capa: 'img/capas/proxima.webp', trecho: '' }, { nome: 'Um site para o seu negócio', acao: 'Conhecer', href: '#seu-negocio', capa: 'img/capas/sites-lab.webp', trecho: 'videos/trechos/sites-lab.mp4' }].map((t, i) => `<li class="tela t${i}"><a href="${r}${t.href}"><img src="${r}${e(t.capa)}" alt="">${t.trecho ? `<video muted loop playsinline preload="none" data-trecho="${r}${e(t.trecho)}" aria-hidden="true" tabindex="-1"></video>` : ''}${i ? '' : '<span class="no-ar">No ar</span>'}<span class="convite"><b>${e(t.nome)}</b><span>${t.acao}</span></span></a></li>`).join('')}</ul></div></div>
<div class="chamada"><h1 id="t-inicio">Novelinhas para assistir agora</h1><p>A TVSL conta histórias em partes curtas, de graça e sem cadastro. Toque numa tela para entrar.</p><div class="acoes"><a class="botao" href="${r}${n0.slug}/${n0.partes[0].slug}/" data-continuar>Assistir à Parte 1</a><a class="botao claro" href="#seu-negocio">Quero um site</a></div></div></section></div>
${cartaz(r, n0)}
${quem(r, n0)}
${proxima(r)}
<section class="negocio aberto" id="seu-negocio" aria-labelledby="t-neg"><div class="prende"><div class="cenas">${casos.map(([a, t, d, alt], i) => `<div role="tabpanel" id="cena${i}" aria-labelledby="aba${i}" class="cena${i ? '' : ' ativa'}">${foto(r, `img/cenas/${a}.webp`, `img/cenas/${a}-em-pe.webp`, alt, ' loading="lazy"')}<p class="legenda"><b>${t}</b><span>${d}</span></p></div>`).join('')}</div>
<div class="negocio-texto"><div class="negocio-topo"><h2 id="t-neg">E se fosse o seu negócio?</h2><p>A Nanda tem 50 anos de profissão, e quem procurou por ela na internet não achou nada. Acontece com muita gente que trabalha bem.</p></div><div class="abas" role="tablist" aria-label="O que acontece quando procuram por você" aria-orientation="vertical">${casos.map(([, t, d], i) => `<button type="button" role="tab" id="aba${i}" aria-controls="cena${i}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}><b>${t}</b><span>${d}</span></button>`).join('')}</div><div class="negocio-fim"><a class="botao" href="${e(S.sitesLab)}">Pedir meu site</a><p class="miudo">Quem faz é a Sites Lab, a mesma equipe da TVSL.</p></div></div></div></section>
<section class="sobre" aria-labelledby="t-sobre"><div><h2 id="t-sobre">Que TV é essa?</h2><p>A TVSL é uma televisão da internet. A gente escreve e produz novelinhas para ver no celular, em partes de um a dois minutos, e publica aqui, no Instagram e no TikTok. Quem oferece é a Sites Lab, que cria sites para todo tipo de negócio.</p></div>
<div><details><summary>Precisa pagar ou se cadastrar?</summary><p>Não. É só tocar e assistir.</p></details><details><summary>Quando sai a próxima história?</summary><p>A previsão fica na parte “Próxima história”, nesta página. Se mudar, a gente atualiza lá.</p></details><details><summary>As pessoas da história existem?</summary><p>Não. As histórias são inventadas, e os personagens e as cenas são criados com inteligência artificial.</p></details></div></section>`
});
// catálogo
grava('novelas/index.html', { titulo: 'Novelas da TVSL', descricao: 'Todas as novelinhas da TVSL, para assistir de graça.', classe: 'interna',
  corpo: r => `<section class="catalogo"><h1>Novelas da TVSL</h1><div class="busca"><label for="busca">Procurar por nome, personagem ou tema</label><input id="busca" type="search" autocomplete="off"></div><p class="nada" role="status" hidden>Nenhuma novela com esse nome. Tente o nome de um personagem.</p><ul class="cartoes">${novelas.map(n => `<li data-busca="${e([n.titulo, n.resumo, ...(n.temas || []), ...(n.personagens || []).map(p => p.nome)].join(' '))}">${cartaoNovela(r, n)}</li>`).join('')}</ul></section>${proxima(r)}` });
// novelas e partes
for (const n of novelas) {
  const outras = novelas.filter(x => x !== n).sort((a, b) => (b.temas || []).filter(t => n.temas?.includes(t)).length - (a.temas || []).filter(t => n.temas?.includes(t)).length).slice(0, 3);
  const rel = r => outras.length ? `<section class="relacionadas"><h2>Outras histórias para assistir</h2><ul class="cartoes">${outras.map(o => `<li>${cartaoNovela(r, o)}</li>`).join('')}</ul></section>` : '';
  grava(`${n.slug}/index.html`, { titulo: `${n.titulo}, novelinha da TVSL`, descricao: n.resumo, imagem: n.partes[0].compartilhar, imagemAlt: `Cena de ${n.titulo}`, classe: 'interna',
    corpo: r => `${cartaz(r, n, true)}${quem(r, n)}${rel(r)}` });
  n.partes.forEach((p, i) => {
    const prox = n.partes[i + 1], url = `${S.endereco}${n.slug}/${p.slug}/`;
    const vd = { '@type': 'VideoObject', name: `${n.titulo}, Parte ${i + 1}: ${p.titulo}`, description: p.resumo, thumbnailUrl: S.endereco + p.capa, contentUrl: /^https:/.test(p.video) ? p.video : S.endereco + p.video, duration: `PT${Math.floor(p.segundos / 60)}M${Math.round(p.segundos % 60)}S`, inLanguage: 'pt-BR' };
    if (p.data) vd.uploadDate = p.data + 'T12:00:00-03:00';
    grava(`${n.slug}/${p.slug}/index.html`, { titulo: `${n.titulo}, Parte ${i + 1}: ${p.titulo} | TVSL`, descricao: p.resumo, imagem: p.compartilhar, imagemAlt: `Cena da Parte ${i + 1} de ${n.titulo}`, classe: 'interna assistir', dados: p.data ? [vd] : [],
      corpo: r => `<section class="sala" data-episodio="${i}"><div class="tv">${luz(r, '')}<div class="visor"><video controls playsinline preload="none" poster="${r}${e(p.capa)}" width="720" height="1280" src="${/^https:/.test(p.video) ? e(p.video) : r + e(p.video)}">${p.legenda ? `<track kind="captions" srclang="pt-BR" label="Português" src="${r}${e(p.legenda)}">` : ''}</video><button type="button" class="tocar" aria-label="Assistir" hidden><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></i></button>
<div class="depois" hidden><div data-segue${prox ? '' : ' hidden'}><p><b>Parte <span data-numero>${i + 2}</span> em <span data-conta>5</span></b></p><button type="button" class="botao" data-seguir>Assistir agora</button><button type="button" class="botao claro" data-cancelar>Ficar aqui</button></div><div data-final${prox ? ' hidden' : ''}><p><b>${n.slug === 'ninguem-vai-te-achar' ? 'A Nanda foi encontrada. E o seu negócio?' : 'Fim da história. E o seu negócio, já tem site?'}</b></p><a class="botao" href="${e(S.sitesLab)}">Pedir meu site</a><button type="button" class="botao claro" data-rever>Ver de novo</button></div></div></div></div>
<div class="sobre-parte"><p class="volta"><a href="${r}${n.slug}/">${e(n.titulo)}</a></p><div class="ficha-parte" aria-live="polite"><h1>Parte ${i + 1}: ${e(p.titulo)}</h1><p data-resumo>${e(p.resumo)}</p><p class="miudo" data-noar${p.data ? '' : ' hidden'}>${p.data ? `No ar desde ${dia(p.data)}` : ''}</p></div><nav aria-label="Partes da novela"><ol class="numeros">${n.partes.map((x, k) => `<li><a href="${r}${n.slug}/${x.slug}/"${k === i ? ' aria-current="page"' : ''} aria-label="Parte ${k + 1}: ${e(x.titulo)}">${k + 1}</a></li>`).join('')}</ol></nav><div class="acoes"><button type="button" class="botao claro" data-compartilhar="${e(url)}" data-titulo="${e(n.titulo)}, Parte ${i + 1}">Mandar para alguém</button><a class="botao claro" href="${e(S.instagram)}">Seguir no Instagram</a></div><p class="aviso" role="status"></p></div><script type="application/json" data-partes>${json(n.partes.map((x, k) => ({ id: `${n.slug}/${x.slug}`, pagina: `${r}${n.slug}/${x.slug}/`, aba: `${n.titulo}, Parte ${k + 1}: ${x.titulo} | TVSL`, titulo: `Parte ${k + 1}: ${x.titulo}`, resumo: x.resumo, noar: x.data ? `No ar desde ${dia(x.data)}` : '', video: /^https:/.test(x.video) ? x.video : r + x.video, capa: r + x.capa, legenda: x.legenda ? r + x.legenda : '', url: `${S.endereco}${n.slug}/${x.slug}/`, nome: `${n.titulo}, Parte ${k + 1}` })))}</script></section>${rel(r)}` });
  });
}
// novidades
const nov = [...D.novidades].sort((a, b) => b.data.localeCompare(a.data));
grava('novidades/index.html', { titulo: 'Novidades da TVSL', descricao: 'Estreias e bastidores das novelinhas da TVSL.', classe: 'interna', corpo: r => `<section class="novidades"><h1>Novidades da TVSL</h1>${nov.map(x => `<article id="${seguro(x.slug)}">${x.imagem ? foto(r, x.imagem, x.imagemEmPe) : ''}<p class="miudo"><time datetime="${e(x.data)}">${dia(x.data)}</time></p><h2>${e(x.titulo)}</h2><p>${e(x.texto)}</p>${x.link ? `<a href="${/^https:/.test(x.link) ? e(x.link) : r + e(x.link)}">Assistir</a>` : ''}</article>`).join('') || '<p>Ainda não há novidades. As estreias aparecem primeiro no Instagram.</p>'}</section>${proxima(r)}` });
// privacidade
grava('privacidade/index.html', { titulo: 'Privacidade e direitos | TVSL', descricao: 'O que o site da TVSL guarda e de quem são as histórias.', classe: 'interna', corpo: r => `<section class="texto"><h1>Privacidade e direitos</h1><h2>O que fica guardado</h2><p>O site anota no seu próprio aparelho em que ponto você parou de assistir. Essa anotação não é enviada para nós. Para apagar, limpe os dados do site no navegador.</p><p>Não pedimos cadastro e não usamos cookies de propaganda.${S.codigoAcessos ? ' Contamos as visitas com o Cloudflare Web Analytics, que não usa cookies.' : ''}${S.codigoAvisos ? ' Se você aceitar receber avisos, o envio é feito pelo OneSignal, e dá para desligar quando quiser nas configurações do navegador.' : ''}</p><p>O site fica hospedado no GitHub, que pode registrar dados técnicos do acesso, como o endereço de internet do aparelho.</p><h2>De quem são as histórias</h2><p>Roteiros, vídeos e marca são da TVSL. Pode mandar o link para quem quiser. Para usar um vídeo em outro lugar, fale com a gente pelo <a href="${e(S.instagram)}">Instagram</a>.</p><p>As histórias são fictícias. Qualquer semelhança com pessoas ou negócios reais é coincidência.</p></section>` });
grava('404.html', { titulo: 'Página não encontrada | TVSL', descricao: 'Esta página não existe.', classe: 'interna', indexar: false, corpo: r => `<section class="texto"><h1>Essa tela está fora do ar</h1><p>O endereço mudou ou foi digitado errado.</p><a class="botao" href="${r}">Voltar ao estúdio</a></section>` });
writeFileSync(join(saida, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paginas.map(u => `<url><loc>${e(u)}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(saida, 'llms.txt'), `# TVSL\n\n> A TVSL (TV Sites Lab) publica novelinhas curtas, em partes, para assistir de graça e sem cadastro. Quem oferece é a Sites Lab, que cria sites para todo tipo de negócio.\n\n## Novelas\n${novelas.map(n => `- [${n.titulo}](${S.endereco}${n.slug}/): ${n.resumo}\n${n.partes.map((p, i) => `  - [Parte ${i + 1}: ${p.titulo}](${S.endereco}${n.slug}/${p.slug}/): ${p.resumo}`).join('\n')}`).join('\n')}\n\n## Mais\n- [Todas as novelas](${S.endereco}novelas/)\n- [Novidades](${S.endereco}novidades/)\n- [Instagram](${S.instagram})\n- [TikTok](${S.tiktok})\n- [Sites Lab](${S.sitesLab})\n`);
writeFileSync(join(saida, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${S.endereco}sitemap.xml\n`);
// o painel sem chave só recebe as capas que já estão no site
writeFileSync(join(saida, 'painel/dados.js'), `window.TVSL=${json({ repositorio: S.repositorio, telas: naParede.map(t => t.capa) })};\n`);
// arquivos citados que não existem
const faltam = new Set(); for (const n of novelas) { for (const f of [n.capa, ...n.partes.flatMap(p => [p.video, p.capa, p.trecho, p.legenda, p.cena, p.cenaEmPe, p.compartilhar]), ...(n.personagens || []).map(p => p.imagem)]) if (f && !/^https:/.test(f) && !existsSync(join(saida, f))) faltam.add(f); }
console.log(`${paginas.length} páginas`, faltam.size ? 'FALTAM: ' + [...faltam].join(', ') : 'arquivos ok');
if (faltam.size && process.env.ESTRITO) { console.error('Faltam arquivos: ' + [...faltam].join(', ')); process.exit(1); }
