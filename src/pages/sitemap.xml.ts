import { getCollection } from 'astro:content';
import { studios } from '../data/studios.mjs';
import { issues, projects } from '../data/programme';
import members from '../data/people.json';

export async function GET({ site }) {
  const articles = await getCollection('articles');
  const paths = [
    '/', '/about', '/people', '/explore/', '/join', '/faq', '/contact',
    '/events/', '/projects/', '/studios/', ...studios.map(s => `/studios/${s.slug}/`), '/ear/', '/small-rooms/', '/unanswered-questions/',
    ...projects.flatMap(project => (project.outputs ?? []).map(output => output.url).filter(url => url.startsWith('/projects/'))),
    ...members.filter(member => 'bio' in member).map(member => `/people/${member.slug}/`), '/editorial/', '/editorial-board/', '/privacy/', '/learning/', '/knowledge/', '/assembly-review/',
    ...articles.map(article => `/${article.data.section}/${article.id}/`),
    ...issues.map(issue => `/assembly-review/${issue.slug}/`)
  ];
  const urls = [...new Set(paths)].map(path => `<url><loc>${new URL(path, site).href}</loc></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' }
  });
}
