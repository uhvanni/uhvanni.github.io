// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  site: 'https://ne-ko.io',
  // lets the build download roblox thumbnails into the site
  image: { domains: ['tr.rbxcdn.com'] },
  // stands in for comic sans on devices without it (iphones, android)
  fonts: [{
    provider: fontProviders.google(),
    name: 'Comic Relief',
    cssVariable: '--font-comic-relief',
    weights: [700],
    styles: ['normal'],
    subsets: ['latin'],
    fallbacks: ['cursive'],
  }],
});