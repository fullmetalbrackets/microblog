import { getCollection } from 'astro:content';
import { marked } from 'marked';

const escapeHtml = (str) =>
	String(str)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');

const stripTags = (html) =>
	html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const truncate = (text, max) =>
	text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

const imageTypes = {
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	webp: 'image/webp',
	gif: 'image/gif',
	avif: 'image/avif',
	svg: 'image/svg+xml',
};

const imageMimeType = (url) => {
	const ext = new URL(url).pathname.split('.').pop()?.toLowerCase() ?? '';
	return imageTypes[ext] ?? 'image/jpeg';
};

export async function getFeedItems(context) {
	const posts = await getCollection('blog');
	const origin = new URL('/', context.site).origin;

	// Feed readers can't resolve root-relative URLs inside content
	const absolutize = (html) =>
		html.replace(/(src|href)="\/(?!\/)/g, `$1="${origin}/`);

	const sorted = posts.sort(
		(a, b) =>
			new Date(b.data.pubDate).valueOf() - new Date(a.data.pubDate).valueOf()
	);

	return Promise.all(
		sorted.map(async (post) => {
			const cleanBody = (post.body ?? '')
				// remove import statements
				.replace(/^import\s+.*$/gm, '')
				// extract YouTube ID from inside span wrapper and convert to link BEFORE span is stripped
				.replace(
					/<span[^>]*class=['"]yt['"][^>]*>\s*<YouTube\s+id=['"](?:https?:\/\/(?:www\.)?youtube\.com\/watch\?v=|https?:\/\/youtu\.be\/)?([a-zA-Z0-9_-]+)['"]\s*\/>\s*<\/span>/g,
					'\n[Watch on YouTube](https://www.youtube.com/watch?v=$1)\n'
				)
				// convert any remaining YouTube components not in a span
				.replace(
					/<YouTube\s+id=['"](?:https?:\/\/(?:www\.)?youtube\.com\/watch\?v=|https?:\/\/youtu\.be\/)?([a-zA-Z0-9_-]+)['"]\s*\/>/g,
					'[Watch on YouTube](https://www.youtube.com/watch?v=$1)'
				)
				// remove any remaining unknown JSX components
				.replace(/<[A-Z][^>]*\/?>/g, '')
				.replace(/<\/[A-Z][^>]*>/g, '')
				.trim();

			const html = absolutize(await marked.parse(cleanBody));

			const pubDate = new Date(post.data.pubDate);

			// timeZone: 'UTC' keeps titles identical on every machine
			const title = pubDate.toLocaleDateString('en-US', {
				year: 'numeric',
				month: 'long',
				day: 'numeric',
				timeZone: 'UTC',
			});

			const imageUrl = post.data.image
				? typeof post.data.image === 'string'
					? new URL(post.data.image, context.site).toString()
					: new URL(post.data.image.src, context.site).toString()
				: null;

			// alt text and URL are escaped so a quote in the alt can't break the tag
			const imageHtml = imageUrl
				? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(post.data.alt ?? '')}" />\n`
				: '';

			return {
				title,
				url: new URL(`/posts/${post.id}/`, context.site).toString(),
				pubDate,
				imageUrl,
				imageType: imageUrl ? imageMimeType(imageUrl) : null,
				summary: truncate(stripTags(html), 280) || post.data.alt || title,
				content: imageHtml + html,
			};
		})
	);
}