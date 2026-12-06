// @ts-check
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { summerTheatre } from './src/data/summer-theatre.mjs';

const standardMarkdown = satteri();
const theatreMarkdown = satteri({
  features: { smartPunctuation: false },
  hastPlugins: [summerTheatre],
});

export default defineConfig({
  site: 'https://skylarmmy.github.io/',
  output: 'static',
  markdown: {
    processor: {
      ...standardMarkdown,
      async createRenderer(options) {
        const standard = await standardMarkdown.createRenderer(options);
        const theatre = await theatreMarkdown.createRenderer(options);
        return {
          render(content, context) {
            const frontmatter = context?.frontmatter;
            return frontmatter?.medium === 'writing' && frontmatter.layout === 'summer-theatre'
              ? theatre.render(content, context)
              : standard.render(content, context);
          },
        };
      },
    },
  },
});
