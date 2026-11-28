import { readFileSync, writeFileSync, readdirSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, 'docs');
const origin = 'https://alex1245532353123.github.io';
const brand = 'Таблицы для работы';
const description = 'Графики смен, рабочие часы и другие задачи небольших команд. Объясняем на примерах, которые можно повторить в Excel.';
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const formatDate = stamp => new Intl.DateTimeFormat('ru-RU',{day:'numeric', month:'long',year:'numeric', timeZone:'Asia/Yekaterinburg'}).format(new Date(stamp));
const entries = readdirSync(join(root, 'articles')).filter(name => name.endsWith('.json')).map(name => {
  const slug = name.slice(0,-5);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Недопустимый адрес статьи: '+slug);
  const meta = JSON.parse(readFileSync(join(root,'articles',name),'utf8').replace(/^\uFEFF/,''));
  const text = readFileSync(join(root,'articles',slug+'.txt'),'utf8').trim().replaceAll('\r','');
  const [title, ...body] = text.split(/\n\s*\n/);
  const stamp = Date.parse(meta.published);
  if (!title || title.includes('\n') || !body.length || !Number.isFinite(stamp) || !meta.summary || !meta.alt) throw new Error('Проверьте текст и описание: '+slug);
  const image = '/assets/'+slug+'.png';
  const length = statSync(join(out,image)).size;
  if (!length) throw new Error('Пустая обложка: '+slug);
  return {slug,title,body,stamp,image,length,url:'/articles/'+slug+'/',...{alt:meta.alt,summary:meta.summary}};
}).sort((a,b)=>b.stamp-a.stamp || a.slug.localeCompare(b.slug));
if (!entries.length) throw new Error('Добавьте статью');
function shell(title, path, summary, image, content) {
  return '<!doctype html><html lang="ru"><head><meta charset="utf-8">'+(path==='/'?'<meta name="zen-verification" content="QsOr8g3TAseleQGhcI8pZFah4LKpoZIvEsYbBOw3lUxAcVK1fak4OCDo8aM1hcCQ" />':'')+'<meta name="viewport" content="width=device-width, initial-scale=1"><title>'+escape(title)+'</title><meta name="description" content="'+escape(summary)+'"><link rel="canonical" href="'+origin+path+'"><meta property="og:title" content="'+escape(title)+'"><meta property="og:description" content="'+escape(summary)+'"><meta property="og:image" content="'+origin+image+'"><link rel="alternate" type="application/rss+xml" href="/rss/tables.xml" title="'+brand+'"><link rel="icon" href="/assets/avatar.png"><link rel="stylesheet" href="/style.css"></head><body><header><a class="brand" href="/"><img src="/assets/avatar.png" alt="" width="42" height="42">'+brand+'</a><nav aria-label="Навигация"><a href="/#articles">Статьи</a><a href="/rss/tables.xml">RSS</a></nav></header><main>'+content+'</main><footer><a class="brand" href="/">'+brand+'</a><a href="/rss/tables.xml">RSS-лента</a></footer></body></html>';
}
const paragraphs = entry => entry.body.map(p=>'<p>'+escape(p)+'</p>').join('\n');
for (const entry of entries) {
  const page = '<article><a class="back" href="/#articles">Все статьи</a><div class="dateline">'+formatDate(entry.stamp)+'</div><h1>'+escape(entry.title)+'</h1><img class="cover" src="'+entry.image+'" alt="'+escape(entry.alt)+'"><div class="prose">'+paragraphs(entry)+'</div></article>';
  const folder = join(out,'articles',entry.slug);
  mkdirSync(folder,{recursive:true});
  writeFileSync(join(folder,'index.html'),shell(entry.title+' · '+brand,entry.url,entry.summary,entry.image,page));
}
const cards = entries.map(e=>'<a class="card" href="'+e.url+'"><img src="'+e.image+'" alt=""><div class="card-info"><div class="dateline">'+formatDate(e.stamp)+'</div><h2>'+escape(e.title)+'</h2><p>'+escape(e.summary)+'</p><span class="action">Читать статью</span></div></a>').join('');
const home = '<section class="intro"><h1>Таблицы<br>для работы</h1><p>'+description+'</p></section><section id="articles" aria-label="Статьи">'+cards+'</section>';
writeFileSync(join(out,'index.html'),shell(brand,'/',description,entries[0].image,home));
const items = entries.slice(0,500).map(e=>{
  const url = origin+e.url, img = origin+e.image;
  const html = '<figure><img src="'+img+'" alt="'+escape(e.alt)+'"></figure>'+paragraphs(e);
  return '<item><title>'+escape(e.title)+'</title><link>'+url+'</link><guid isPermaLink="true">'+url+'</guid><pubDate>'+new Date(e.stamp).toUTCString()+'</pubDate><description>'+escape(e.summary)+'</description><category>format-article</category><enclosure url="'+img+'" type="image/png" length="'+e.length+'"/><media:rating scheme="urn:simple">nonadult</media:rating><content:encoded><![CDATA['+html.replaceAll(']]>',']]]]><![CDATA[>')+']]></content:encoded></item>';
}).join('\n');
mkdirSync(join(out,'rss'),{recursive:true})
writeFileSync(join(out,'rss','tables.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>'+brand+'</title><link>'+origin+'/</link><description>'+description+'</description><language>ru</language><atom:link href="'+origin+'/rss/tables.xml" rel="self" type="application/rss+xml"/><lastBuildDate>'+new Date(entries[0].stamp).toUTCString()+'</lastBuildDate>'+items+'</channel></rss>\n');
console.log('Статей в ленте: '+entries.length);
