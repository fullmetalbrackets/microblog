import { SITE_DESCRIPTION, SITE_TITLE } from '@consts';
import { getFeedItems } from '../utils/feeditems.js';

const escapeXml = (str) =>
	String(str)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');

export async function GET(context) {
	const items = await getFeedItems(context);

	const siteUrl = new URL('/', context.site).toString();
	const feedUrl = new URL('/atom.xml', context.site).toString();
	const updated = (items[0]?.pubDate ?? new Date()).toISOString();

	const entries = items
		.map(
			(item) => `  <entry>
    <title>${escapeXml(item.title)}</title>
    <link href="${escapeXml(item.url)}" rel="alternate" type="text/html" />
    <id>${escapeXml(item.url)}</id>
    <published>${item.pubDate.toISOString()}</published>
    <updated>${item.pubDate.toISOString()}</updated>
    <summary>${escapeXml(item.summary)}</summary>
    <content type="html">${escapeXml(item.content)}</content>${
			item.imageUrl
				? `\n    <link rel="enclosure" type="${escapeXml(item.imageType)}" href="${escapeXml(item.imageUrl)}" />`
				: ''
		}
  </entry>`
		)
		.join('\n');

	const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(SITE_TITLE)}</title>
  <subtitle>${escapeXml(SITE_DESCRIPTION)}</subtitle>
  <link href="${escapeXml(feedUrl)}" rel="self" type="application/atom+xml" />
  <link href="${escapeXml(siteUrl)}" rel="alternate" type="text/html" />
  <id>${escapeXml(siteUrl)}</id>
  <updated>${updated}</updated>
  <author>
    <name>${escapeXml(SITE_TITLE)}</name>
  </author>
${entries}
</feed>
`;

	return new Response(xml, {
		headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' },
	});
}