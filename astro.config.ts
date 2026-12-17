import {
  defineConfig,
  envField,
  fontProviders,
  svgoOptimizer,
} from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { rehypeHeadingIds, unified } from "@astrojs/markdown-remark";
import rehypeCallouts from "rehype-callouts";
import {
  transformerNotationDiff,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from "@shikijs/transformers";
import { transformerFileName } from "./src/utils/transformers/fileName";
import { rehypeTableWrapper } from "./src/utils/rehypeTableWrapper";
import {
  inlineTocDeprecation,
  rehypeInlineToc,
} from "./src/utils/rehypeInlineToc";
import partytown from "@astrojs/partytown";
import config from "./astro-paper.config";

export default defineConfig({
  site: config.site.url,
  integrations: [
    mdx(),
    sitemap({
      filter: page =>
        config.features?.showArchives !== false || !/\/archives\/?$/.test(page),
    }),
    inlineTocDeprecation(),
    // Google Analytics runs in a web worker, per AstroPaper wiki "Integrations".
    partytown({ config: { forward: ["dataLayer.push"] } }),
  ],
  // Must match `site.lang` in astro-paper.config.ts. Layout and useTranslations
  // read Astro.currentLocale first, so `site.lang` alone still renders "en".
  i18n: {
    locales: ["ko"],
    defaultLocale: "ko",
    routing: {
      prefixDefaultLocale: false,
    },
  },
  markdown: {
    // Deprecated: the theme no longer uses remark-toc or remark-collapse. They
    // stay in package.json so a customised config importing them still builds,
    // and are removed in v8.
    processor: unified({
      rehypePlugins: [
        rehypeHeadingIds,
        rehypeInlineToc,
        rehypeCallouts,
        rehypeTableWrapper,
      ],
    }),
    shikiConfig: {
      themes: { light: "min-light", dark: "night-owl" },
      defaultColor: false,
      wrap: false,
      transformers: [
        transformerFileName({ style: "v2", hideDot: false }),
        transformerNotationHighlight(),
        transformerNotationWordHighlight(),
        transformerNotationDiff({ matchAlgorithm: "v3" }),
      ],
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  fonts: [
    {
      // Korean coverage, as the "Issue with Non-Latin Characters" section of
      // AstroPaper's dynamic OG image doc advises. The cssVariable stays the
      // same so Layout.astro and theme.css need no change.
      //
      // Pages get Astro's default format, woff2, for which Google splits
      // Noto Sans KR into about 120 unicode-range slices. A browser then
      // downloads only the slices that hold the characters on the page. The
      // template's ["woff", "ttf"] is there for Satori, which cannot read
      // woff2, but with Korean it sent every visitor two whole files of about
      // 2.9 MB each. OG images read the "--font-og" entry below instead.
      name: "Noto Sans KR",
      cssVariable: "--font-google-sans-code",
      provider: fontProviders.google(),
      fallbacks: ["monospace"],
      weights: [400, 700],
      // The template asks for "italic" too, but Noto Sans KR has no italic:
      // Astro warns about it on every build and serves only normal anyway.
      styles: ["normal"],
    },
    {
      // The same font in formats Satori reads, for og.png.ts and
      // index.png.ts only. No <Font> tag renders this cssVariable, so its
      // @font-face never reaches a page and browsers never download it
      // (Astro docs, "<Font />" and "fontData").
      name: "Noto Sans KR",
      cssVariable: "--font-og",
      provider: fontProviders.google(),
      weights: [400, 700],
      styles: ["normal"],
      formats: ["woff", "ttf"],
    },
  ],
  env: {
    schema: {
      PUBLIC_GOOGLE_SITE_VERIFICATION: envField.string({
        access: "public",
        context: "client",
        optional: true,
      }),
    },
  },
  experimental: {
    svgOptimizer: svgoOptimizer(),
  },
});
