import { getCollection } from 'astro:content';
import { concepts } from '../data/knowledge.mjs';
import members from '../data/people.json';
import { projects } from '../data/programme';
import { DOMAIN_COLORS, countWords, estimateReadingMinutes } from '../lib/reading-meta';

export { DOMAIN_COLORS };

export async function GET() {
  const articles = await getCollection('articles');
  const articleEntries = articles
    .sort((a, b) => Number(b.data.featured) - Number(a.data.featured) || a.data.title.localeCompare(b.data.title))
    .map((article, idx) => {
      const words = countWords(article.body || '');
      const minutes = estimateReadingMinutes(article.body || '');
      return {
        id: `${article.data.section}/${article.id}`,
        code: `MA·${String(idx + 1).padStart(2, '0')}`,
        type: article.data.section === 'library' ? 'Library' : 'Research',
        section: article.data.section,
        title: article.data.title,
        category: article.data.category,
        color: DOMAIN_COLORS[article.data.category] || '#B84327',
        level: article.data.level,
        words,
        minutes,
        listedMinutes: article.data.minutes,
        featured: article.data.featured,
        tags: article.data.tags ?? [],
        author: article.data.author ?? null,
        published: article.data.published ? article.data.published.toISOString().slice(0, 10) : null,
        updated: article.data.updated ? article.data.updated.toISOString().slice(0, 10) : null,
        sourceCount: article.data.sources?.length ?? 0,
        excerpt: article.data.excerpt,
        url: `/${article.data.section}/${article.id}/`
      };
    });

  const pageEntries = [
    { id: 'page/home', type: 'Page', title: 'Mind Assembly — Home', category: 'Platform', color: '#B84327', excerpt: 'Psychology is a conversation. Student-led psychology collective, library, and interactive platform.', url: '/' },
    { id: 'page/studios', type: 'Studio', title: 'Interactive Psychology Studios', category: 'Interactive', color: '#254E7A', excerpt: 'Seven educational activities: memory, framing, assumptions, social judgments, statistical power, correlation, and Stroop attention.', url: '/studios/' },
    { id: 'studio/memory', type: 'Studio', title: 'Did you really see that word?', category: 'Memory', color: '#254E7A', excerpt: 'Try a word recognition demo about reconstructive memory and false memories.', url: '/studios/#memory-demo' },
    { id: 'studio/framing', type: 'Studio', title: 'Same facts, different feeling', category: 'Decision-making', color: '#254E7A', excerpt: 'Experience how framing equivalent outcomes can affect choices.', url: '/studios/#framing-demo' },
    { id: 'studio/rule', type: 'Studio', title: 'Can you prove yourself wrong?', category: 'Critical thinking', color: '#254E7A', excerpt: 'A hidden-rule puzzle about confirmation bias and testing assumptions.', url: '/studios/#rule-demo' },
    { id: 'studio/context', type: 'Studio', title: 'The story behind the behaviour', category: 'Social psychology', color: '#254E7A', excerpt: 'Explore attribution and social judgments by revealing situational context.', url: '/studios/#context-demo' },
    { id: 'page/explore', type: 'Page', title: 'Psychology Library', category: 'Archive', color: '#1F6346', excerpt: 'Searchable, typo-tolerant catalogue with shareable filters, accurate reading times, and domain views.', url: '/explore/' },
    { id: 'page/learning', type: 'Page', title: 'Learning Pathways', category: 'Guide', color: '#1F6346', excerpt: 'Guided sequences through the psychology library.', url: '/learning/' },
    { id: 'page/about', type: 'Page', title: 'About Mind Assembly', category: 'Collective', color: '#B84327', excerpt: 'Why we exist, questions beyond the label, knowledge and community.', url: '/about.html' },
    { id: 'page/people', type: 'Page', title: 'Our People', category: 'Directory', color: '#254E7A', excerpt: 'Members and portfolios behind Mind Assembly.', url: '/people.html' },
    { id: 'page/events', type: 'Page', title: 'Events & Discussions', category: 'Programme', color: '#A36A15', excerpt: 'Journal clubs, academic conversations and past events.', url: '/events/' },
    { id: 'page/projects', type: 'Page', title: 'Projects & Research', category: 'Programme', color: '#A36A15', excerpt: 'Ongoing inquiries, essays and community outputs.', url: '/projects/' },
    { id: 'page/ear', type: 'Page', title: 'Ear — Listening Space', category: 'Wellbeing', color: '#1E5C52', excerpt: 'A free, one-to-one listening space for adults 18 and older.', url: '/ear/' },
    { id: 'page/mood', type: 'Page', title: 'Mood & Reflection', category: 'Wellbeing', color: '#8E3557', excerpt: 'A private personal check-in and reflection tool.', url: '/mood/' },
    { id: 'page/join', type: 'Page', title: 'Get Involved', category: 'Collective', color: '#B84327', excerpt: 'Join discussions, contribute writing or propose a project.', url: '/join.html' },
    { id: 'page/contact', type: 'Page', title: 'Contact', category: 'Collective', color: '#B84327', excerpt: 'Start a conversation or reach Mind Assembly online.', url: '/contact.html' },
    { id: 'page/faq', type: 'Page', title: 'Frequently Asked Questions', category: 'Guide', color: '#4B5866', excerpt: 'Clarity on Mind Assembly, contributions and privacy.', url: '/faq.html' },
    { id: 'page/editorial', type: 'Page', title: 'Editorial Standards', category: 'Policy', color: '#4B5866', excerpt: 'How readings are drafted, reviewed and sourced.', url: '/editorial/' },
    { id: 'page/privacy', type: 'Page', title: 'Privacy Notice', category: 'Policy', color: '#4B5866', excerpt: 'How Mind Assembly handles data and browser storage.', url: '/privacy/' }
  ];

  const projectEntries = projects.map(project => ({
    id: `project/${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    type: 'Project',
    title: project.title,
    category: project.category,
    color: '#A36A15',
    excerpt: project.description,
    url: project.outputs?.[0]?.url || '/projects/'
  }));

  const memberEntries = members.map(member => ({
    id: `person/${member.slug}`,
    type: 'Member',
    title: member.name,
    category: member.role || 'Collective member',
    color: '#254E7A',
    excerpt: member.interests || member.bio || 'View member portfolio.',
    url: `/people/${member.slug}/`
  }));

  return new Response(
    JSON.stringify({
      generated: new Date().toISOString(),
      domains: DOMAIN_COLORS,
      items: [...articleEntries, ...projectEntries, ...memberEntries, ...pageEntries, ...concepts.map(c => ({ id: `concept/${c.id}`, type: 'Concept', title: c.title, category: c.category, color: '#1F6346', excerpt: c.explanation, url: `/knowledge/#${c.id}` }))]
    }),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600'
      }
    }
  );
}
