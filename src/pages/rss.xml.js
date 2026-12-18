import rss from '@astrojs/rss';
import { SITE_DESCRIPTION, SITE_TITLE } from '@consts';
import { getFeedItems } from '../utils/feeditems.js';

export async function GET(context) {
	const items = await getFeedItems(context);

	return rss({
		title: SITE_TITLE,
		description: SITE_DESCRIPTION,
		site: context.site,
		items: items.map((item) => ({
			title: item.title,
			description: item.summary,
			content: item.content,
			link: item.url,
			pubDate: item.pubDate,
			...(item.imageUrl && {
				enclosure: {
					url: item.imageUrl,
					type: item.imageType,
					length: 0,
				},
			}),
		})),
	});
}