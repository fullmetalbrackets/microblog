import { SITE_DESCRIPTION, SITE_TITLE } from '@consts';
import { getFeedItems } from '../utils/feeditems.js';

export async function GET(context) {
	const items = await getFeedItems(context);

	const feed = {
		version: 'https://jsonfeed.org/version/1.1',
		title: SITE_TITLE,
		description: SITE_DESCRIPTION,
		home_page_url: new URL('/', context.site).toString(),
		feed_url: new URL('/feed.json', context.site).toString(),
		language: 'en-US',
		items: items.map((item) => ({
			id: item.url,
			url: item.url,
			title: item.title,
			summary: item.summary,
			content_html: item.content,
			date_published: item.pubDate.toISOString(),
			...(item.imageUrl && { image: item.imageUrl }),
		})),
	};

	return new Response(JSON.stringify(feed, null, 2), {
		headers: { 'Content-Type': 'application/feed+json; charset=utf-8' },
	});
}