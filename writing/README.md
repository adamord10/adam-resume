# Publishing on /writing

The site builds Markdown into static pages on Vercel. Run the commands below in PowerShell from the project root, with Node.js and Git installed. Run `npm ci` once after cloning.

**This repository is public.** Keep private work, including figures and revisions, in `drafts/`. Git and Vercel ignore that directory. Never force-add it. Everything pushed to GitHub, including a branch or pull request, is public. Setting `draft: true` hides an article from the site but cannot hide a file in Git history. Keep private assets out of `public/` too.

## Start and preview

Choose a permanent URL slug made of lowercase letters, numbers and single hyphens. The slug `opengraph-image` is reserved. Replace `my-title` in these commands with your slug.

```powershell
npm run draft -- my-title
npm run preview
```

Edit `drafts/my-title/index.md`. The command copies the [article template](../docs/article-template.md), fills in today's date and refuses to overwrite a draft. Open [the local index](http://127.0.0.1:3000/writing) or [the article](http://127.0.0.1:3000/writing/my-title). Refresh after saving. The terminal shows the port if 3000 is busy.

Preview listens on this computer only. A local draft takes precedence over a published version with the same slug, even when the draft file says `draft: false`. The ordinary `npm run dev` and production builds read only `writing/`. Stop preview with Ctrl+C before running a different server or build.

## Choose where the piece appears

Keep the YAML between the two `---` lines at the top. The page adds the title, so start the body with text or a `##` heading.

| Field | What to enter |
| --- | --- |
| `title` | The title in quotes. |
| `date` | Publication date in `YYYY-MM-DD`. This sets the displayed date and sort order. A future date won't delay publication. |
| `section` | `essay` for a developed piece or `note` for Notes & Explorations. |
| `category` | Mathematics, AI, Entrepreneurship, Philosophy, General, or any new label. Filters appear once two categories exist. |
| `featured` | Set to `true` to pin a piece above regular pieces in its section. Both groups sort newest first. Set to `false` to unpin. |
| `draft` | Start with `true`. Only files under `writing/` with `draft: false` appear in the public site. |
| `description` | Optional short summary for the list and social previews. Remove the leading `#` to use it. |

## Math, figures and code

Use Markdown headings, links, lists, footnotes, fenced code and tables. Inline math uses `$x^2$`. Put display math between lines containing only `$$`. KaTeX renders both at build time.

````markdown
$$
\frac{d}{dx}x^2=2x
$$

```tangent-plot
```

![Diagram showing the construction](diagram.svg)

| Input | Output |
| ---: | ---: |
| 2 | 4 |

```ts
const square = (x: number) => x * x
```
````

Save figures next to `index.md`, with simple filenames like `diagram.svg`. Supported formats include SVG, PNG, JPEG, WebP, AVIF and GIF. Every image in the published folder gets a URL, even if the article doesn't link to it.

The empty `tangent-plot` fence inserts an interactive graph. To add a different visualization, create a component beside [TangentPlot](../src/components/Writing/TangentPlot.tsx) and map a new fence name in the [article renderer](../src/app/writing/%5Bslug%5D/page.tsx). Markdown does not execute arbitrary HTML or scripts.

## Publish

1. Review the draft, date and every file in its folder. Remove any private material from the folder. Set `draft: false` and stop preview.
2. Move the folder into `writing/` on a new branch. Check the public page locally.

   ```powershell
   git switch -c publish/my-title
   Move-Item -LiteralPath drafts/my-title -Destination writing/
   npm run dev
   ```

3. Check `/writing/my-title` and `/writing`. Stop the server, then test, inspect the staged files and push.

   ```powershell
   npm test
   npm run build
   git add -- writing/my-title
   git diff --cached --stat
   git diff --cached -- writing/my-title/index.md
   git commit -m "Publish my-title"
   git push -u origin HEAD
   ```

4. Open a [pull request](https://github.com/adamord10/adam-resume/compare) into the repository's default branch (`claude/portfolio-website-prd-in3b7t` when this guide was written). Check the Vercel preview and merge. The existing integration deploys the merged site. The permanent link is `https://adam-resume.vercel.app/writing/my-title`.

## Update or feature an existing article

For a public edit, change `writing/my-title/index.md` in place on a new branch. To feature it, change only `featured` to `true`. Keep the folder name to preserve the URL. Check with `npm run dev` and follow the same test, commit, push and merge steps.

For a private revision, run `npm run draft -- my-title`. It copies the published article and its figures into `drafts/my-title/`. Preview there. When ready, set `draft: false`, then copy only the finished files back into the existing folder.

```powershell
Copy-Item -LiteralPath drafts/my-title/index.md -Destination writing/my-title/index.md
```

Copy any changed figures by name too. Check the public version with `npm run dev`. Once verified, move the old private copy out of `drafts/` to prevent it from overriding later previews.
