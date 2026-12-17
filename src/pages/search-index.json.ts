import { getCollection } from 'astro:content';
import members from '../data/people.json';
import { projects } from '../data/programme';

export async function GET() {
  const articles = await getCollection('articles');
  const articleEntries = articles
    .sort((a, b) => Number(b.data.featured) - Number(a.data.featured) || a.data.title.localeCompare(b.data.title))
    .map(article => ({
      id: `${article.data.section}/${article.id}`,
      type: article.data.section === 'library' ? 'Library' : 'Research',
      title: article.data.title,
      category: article.data.category,
      level: article.data.level,
      minutes: article.data.minutes,
      excerpt: article.data.excerpt,
      url: `/${article.data.section}/${article.id}/`
    }));

  const pageEntries = [
    { id: 'page/home', type: 'Page', title: 'Home — Mind Assembly', category: 'Publication', excerpt: 'Independent, student-led psychology collective.', url: '/' },
    { id: 'page/about', type: 'Page', title: 'About Mind Assembly', category: 'Collective', excerpt: 'Why we exist, questions beyond the label, knowledge and community.', url: '/about.html' },
    { id: 'page/explore', type: 'Page', title: 'Psychology Library & Research', category: 'Archive', excerpt: 'Browse readings, classic studies and research methods.', url: '/explore/' },
    { id: 'page/people', type: 'Page', title: 'Our People', category: 'Directory', excerpt: 'Members and portfolios behind Mind Assembly.', url: '/people.html' },
    { id: 'page/events', type: 'Page', title: 'Events & Discussions', category: 'Programme', excerpt: 'Journal clubs, academic conversations and past events.', url: '/events/' },
    { id: 'page/projects', type: 'Page', title: 'Projects & Research', category: 'Programme', excerpt: 'Ongoing inquiries, essays and community outputs.', url: '/projects/' },
    { id: 'page/ear', type: 'Page', title: 'Ear — Listening Space', category: 'Wellbeing', excerpt: 'A free, one-to-one listening space for adults 18 and older.', url: '/ear/' },
    { id: 'page/mood', type: 'Page', title: 'Mood & Reflection', category: 'Wellbeing', excerpt: 'A private personal check-in and reflection space.', url: '/mood/' },
    { id: 'page/join', type: 'Page', title: 'Get Involved', category: 'Collective', excerpt: 'Join discussions, contribute writing or propose a project.', url: '/join.html' },
    { id: 'page/contact', type: 'Page', title: 'Contact', category: 'Collective', excerpt: 'Start a conversation or reach Mind Assembly online.', url: '/contact.html' },
    { id: 'page/faq', type: 'Page', title: 'Frequently Asked Questions', category: 'Guide', excerpt: 'Clarity on Mind Assembly, contributions and privacy.', url: '/faq.html' },
    { id: 'page/learning', type: 'Page', title: 'Learning Pathways', category: 'Guide', excerpt: 'Guided sequences through the psychology library.', url: '/learning/' },
    { id: 'page/editorial', type: 'Page', title: 'Editorial Standards', category: 'Policy', excerpt: 'How readings are drafted, reviewed and sourced.', url: '/editorial/' },
    { id: 'page/privacy', type: 'Page', title: 'Privacy Notice', category: 'Policy', excerpt: 'How Mind Assembly handles data and browser storage.', url: '/privacy/' }
  ];

  const projectEntries = projects.map(project => ({
    id: `project/${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    type: 'Project',
    title: project.title,
    category: project.category,
    excerpt: project.description,
    url: project.outputs?.[0]?.url || '/projects/'
  }));

  const memberEntries = members.map(member => ({
    id: `person/${member.slug}`,
    type: 'Member',
    title: member.name,
    category: member.role || 'Mind Assembly member',
    excerpt: member.interests || member.bio || 'View member portfolio.',
    url: `/people/${member.slug}/`
  }));

  return new Response(
    JSON.stringify({
      generated: new Date().toISOString(),
      items: [...articleEntries, ...projectEntries, ...memberEntries, ...pageEntries]
    }),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600'
      }
    }
  );
}
