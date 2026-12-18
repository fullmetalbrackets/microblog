import { getCollection } from 'astro:content';
import { marked } from 'marked';

export async function getFeedItems(context) {
	const posts = await getCollection('blog');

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

			const html = await marked.parse(cleanBody);

			const pubDate = new Date(post.data.pubDate);

			const title = pubDate.toLocaleDateString('en-US', {
				year: 'numeric',
				month: 'long',
				day: 'numeric',
			});

			const imageUrl = post.data.image
				? typeof post.data.image === 'string'
					? new URL(post.data.image, context.site).toString()
					: new URL(post.data.image.src, context.site).toString()
				: null;

			const imageHtml = imageUrl
				? `<img src="${imageUrl}" alt="${post.data.alt ?? ''}" />\n`
				: '';

			return {
				title,
				url: new URL(`/posts/${post.id}/`, context.site).toString(),
				pubDate,
				imageUrl,
				content: imageHtml + html,
			};
		})
	);
}