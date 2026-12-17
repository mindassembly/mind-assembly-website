import { getCollection } from 'astro:content';
export async function GET() {
  const articles = await getCollection('articles');
  return new Response(JSON.stringify(articles.map(({id, data}) => ({
    title: data.title, excerpt: data.excerpt, category: data.category,
    tags: data.tags ?? [], url: `/${data.section}/${id}/`
  }))), {headers: {'Content-Type': 'application/json; charset=utf-8'}});
}
