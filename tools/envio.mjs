// Recebe um envio do painel (galho envio/<id>), converte os arquivos, monta o site e grava em main.
// Uso, no GitHub: ENVIO=envio/<id> node tools/envio.mjs monta | fim | falhou
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, cpSync, rmSync, statSync, readdirSync, openSync, closeSync, writeSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path'; import { tmpdir } from 'node:os';
const roda = (c, a, o = {}) => execFileSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'], ...o }).trim(), git = (...a) => roda('git', a);
const galho = process.env.ENVIO || '', acao = process.argv[2], ERRO = join(tmpdir(), 'tvsl-erro.txt');
if (!/^envio\/[a-z0-9]{8}$/.test(galho)) throw new Error('Envio inválido');
const id = galho.slice(6), LIMITE = 950e6;
git('config', 'user.name', 'Painel TVSL'); git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com');
const ff = (...a) => { try { roda('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a]); } catch (e) { console.error(e.stderr); throw new Error('Um dos arquivos não pôde ser convertido. Confira se ele abre normalmente e envie de novo.'); } };
const arquivos = d => existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? arquivos(join(d, x.name)) : [join(d, x.name)]) : [];
const apaga = g => { try { git('push', 'origin', '--delete', g); } catch {} };

function monta() {
  git('fetch', 'origin', 'main'); const recado = git('log', '-1', '--format=%B');
  if (git('rev-parse', 'HEAD^:dados.json') !== git('rev-parse', 'origin/main:dados.json')) throw new Error('Outra pessoa publicou enquanto este envio estava a caminho. Atualize o painel e refaça a mudança.');
  const tmp = mkdtempSync(join(tmpdir(), 'tvsl-')), D = JSON.parse(readFileSync('dados.json', 'utf8')), pasta = `envios/${id}`, lista = existsSync(pasta) ? JSON.parse(readFileSync(join(pasta, 'lista.json'), 'utf8')) : [];
  if (lista.length) cpSync(pasta, tmp, { recursive: true });
  git('checkout', '-f', '-B', 'main', 'origin/main'); rmSync('envios', { recursive: true, force: true });
  // junta os pedaços e confere o tamanho
  const chegou = new Map(); for (const a of lista) {
    if (!/^[a-z0-9]{8}$/.test(a.id) || !/^[a-z0-9]{1,5}$/.test(a.ext)) throw new Error('Arquivo com nome inválido.');
    const f = join(tmp, `${a.id}.${a.ext}`), w = openSync(f, 'w'); for (let i = 0; i < a.pedacos; i++) writeSync(w, readFileSync(join(tmp, `${a.id}-${i}`))); closeSync(w);
    if (statSync(f).size !== a.tamanho) throw new Error('Um arquivo chegou incompleto. Envie de novo.'); chegou.set('envio:' + a.id, { f, id: a.id }); }
  const novo = v => { if (!String(v || '').startsWith('envio:')) return null; if (!chegou.has(v)) throw new Error('Falta um arquivo do envio. Envie de novo.'); return chegou.get(v); };
  const para = c => { mkdirSync(dirname('site/' + c), { recursive: true }); return 'site/' + c; };
  const webp = (de, c, vf, ...antes) => { ff(...antes, '-i', de, '-frames:v', '1', '-vf', vf, '-c:v', 'libwebp', '-quality', '82', para(c)); return c; };
  const cheia = (w, h, y = .5) => `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}:(iw-ow)/2:(ih-oh)*${y}`, ate = w => `scale='min(${w},iw)':-2`, emPe = "crop='min(iw,ih*0.8)':ih:'max(0,min(iw-ow,iw*0.72-ow/2))':0,scale='min(1080,iw)':-2";
  const larga = (o, campo, pe, nome) => { const a = novo(o[campo]); if (!a) return null; o[campo] = webp(a.f, `img/cenas/${nome}-e${a.id}.webp`, ate(2200)); o[pe] = webp(a.f, `img/cenas/${nome}-em-pe-e${a.id}.webp`, emPe); return a; };
  for (const n of D.novelas) {
    for (const p of n.temporadas.flatMap(t => t.partes)) {
      const nome = `${n.slug}-${p.slug}`, v = novo(p.video); let mudouCapa = false;
      if (v) { const c = `videos/${n.slug}/${p.slug}-e${v.id}.mp4`;
        ff('-i', v.f, '-map', '0:v:0', '-map', '0:a:0?', '-map_metadata', '-1', '-vf', "scale=w='if(gt(iw,ih),-2,min(720,iw))':h='if(gt(iw,ih),min(720,ih),-2)'", '-fpsmax', '30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '112k', '-ac', '2', '-movflags', '+faststart', para(c));
        p.video = c; const s = +roda('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', 'site/' + c]); p.segundos = Math.round(s);
        p.trecho = `videos/trechos/${nome}-e${v.id}.mp4`; ff('-ss', String(Math.min(8, s * .1)), '-t', '5', '-i', 'site/' + c, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', para(p.trecho));
        if (!p.capa) { p.capa = webp('site/' + c, `img/capas/${nome}-e${v.id}.webp`, cheia(936, 1664), '-ss', String(s * .15)); mudouCapa = true; } }
      const c = novo(p.capa); if (c) { p.capa = webp(c.f, `img/capas/${nome}-e${c.id}.webp`, cheia(936, 1664)); mudouCapa = true; }
      const l = larga(p, 'cena', 'cenaEmPe', nome); if (l || (mudouCapa && !p.cena)) { p.compartilhar = `img/compartilhar/${nome}-e${l?.id || c?.id || v.id}.jpg`; ff('-i', l ? l.f : 'site/' + p.capa, '-frames:v', '1', '-vf', cheia(1200, 630, .18), '-q:v', '3', para(p.compartilhar)); }
      const s = novo(p.legenda); if (s) { p.legenda = `legendas/${nome}-e${s.id}.vtt`; ff('-i', s.f, para(p.legenda)); }
    }
    for (const x of n.personagens || []) { const a = novo(x.imagem); if (a) x.imagem = webp(a.f, `img/personagens/${n.slug}-e${a.id}.webp`, ate(800)); }
    n.capa ||= n.temporadas.flatMap(t => t.partes)[0]?.capa || '';
  }
  for (const x of D.novidades) larga(x, 'imagem', 'imagemEmPe', 'novidade');
  if (JSON.stringify(D).includes('"envio:')) throw new Error('Um arquivo foi colocado num campo que o site não conhece.');
  // arquivos do painel que nenhuma das últimas versões usa (as do "Desfazer") saem do site
  const usados = JSON.stringify(D) + git('log', '-6', '--format=%H', '--', 'dados.json').split('\n').filter(Boolean).map(h => git('show', `${h}:dados.json`)).join('');
  for (const f of ['site/img', 'site/videos', 'site/legendas'].flatMap(arquivos)) if (/-e[a-z0-9]{8}\.\w+$/.test(f) && !usados.includes(f.replaceAll('\\', '/').slice(5))) rmSync(f);
  writeFileSync('dados.json', JSON.stringify(D, null, 2) + '\n');
  try { console.log(roda(process.execPath, ['tools/gerar.mjs'], { env: { ...process.env, ESTRITO: '1' } })); } catch (e) { console.error(e.stderr); throw new Error(/Error: (.+)/.exec(e.stderr)?.[1] || /Faltam arquivos.+/.exec(e.stderr)?.[0] || 'O site não pôde ser montado.'); }
  const peso = arquivos('site').reduce((s, f) => s + statSync(f).size, 0); if (peso > LIMITE) throw new Error('O site chegou ao limite de espaço. Apague uma parte antiga antes de enviar outra.');
  git('add', '-A'); git('commit', '--allow-empty', '-m', recado); git('push', 'origin', 'main'); rmSync(tmp, { recursive: true, force: true });
}
try {
  if (acao === 'monta') monta();
  else if (acao === 'fim') apaga(galho);
  else if (acao === 'falhou') { const m = process.env.MOTIVO || (existsSync(ERRO) ? readFileSync(ERRO, 'utf8') : 'O envio não terminou. Tente publicar de novo.'); git('fetch', 'origin', 'main'); git('checkout', '-f', '--detach', 'origin/main'); git('commit', '--allow-empty', '-m', m); git('push', '-f', 'origin', `HEAD:refs/heads/falhou/${id}`); apaga(galho); }
  else throw new Error('Ação desconhecida');
} catch (e) { console.error(e); writeFileSync(ERRO, /^Command failed/.test(e.message) ? 'O envio não terminou. Tente publicar de novo.' : e.message); process.exit(1); }
