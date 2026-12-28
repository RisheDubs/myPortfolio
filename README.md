# Portfolio

My portfolio site. Plain HTML, CSS and JavaScript with no framework, no build step and no third-party requests. It is served from a private S3 bucket through CloudFront with Origin Access Control.

![Home page: my name in large serif type behind my portrait](docs/screenshots/home.jpg)

## Screenshots


| | |
|---|---|
| ![The hero turns into a resume poster as you scroll](docs/screenshots/home-poster.jpg) **Home, scrolled.** The hero turns into a resume poster. | ![Achievement tiles with the main numbers](docs/screenshots/achievements.jpg) **Achievements.** The numbers I can stand behind. |
| ![Statement section with the four steps I work through](docs/screenshots/statement.jpg) **How I work.** Design, build, ship, watch. | ![A wall of screens showing each project](docs/screenshots/projects.jpg) **Now showing.** Working projects first, in-progress ones after. |
| ![Project write-up for the AI Resume Analyzer](docs/screenshots/work.jpg) **Work.** A write-up for each project. | ![Give Back the Sun showcase page](docs/screenshots/game.jpg) **Game.** Give Back the Sun, playable in the browser. |
| ![Journey page with experience and credentials](docs/screenshots/journey.jpg) **Journey.** Experience, skills and credentials. | |



On a phone:

<p>
  <img src="docs/screenshots/phone-home.jpg" width="280" alt="Home page on a phone">
  <img src="docs/screenshots/phone-projects.jpg" width="280" alt="Project screens on a phone">
</p>


## Structure

```
portfolio/
├── site/                  # everything that gets uploaded
│   ├── index.html         # Me: who I am, achievements, glimpses of every project
│   ├── work.html          # project write-ups, working first, in progress last
│   ├── game.html          # Give Back the Sun showcase
│   ├── journey.html       # experience, toolbox, education, credentials
│   ├── 404.html
│   ├── assets/            # site.css, site.js, fonts, images
│   └── play/index.html    # Give Back the Sun (one self-contained file)
├── infra/template.yaml    # CloudFormation: S3 + CloudFront + index rewrite function
├── scripts/
│   ├── serve.mjs          # local preview
│   └── deploy.ps1         # create or update the stack, upload, refresh the cache
└── docs/screenshots/      # the pictures in this README, not uploaded
```

## The photo

The home page portrait is `site/assets/img/portrait.webp` (1280×1920, transparent background) with a smaller `portrait-640.webp`. The original photo and full-size cut-outs are kept in a local `_photo/` folder that is not in this repository and is not uploaded. To change the photo, replace both files and remake `assets/img/og.jpg` (a 1200×630 capture of the home page).

## Preview locally

```
node scripts/serve.mjs
```

Then open http://localhost:7895.

## Deploy by hand

Upload everything **inside** `site/` to the root of the S3 bucket, keeping the folders (`assets/`, `play/`), so that `index.html` sits at the top level of the bucket. Nothing outside `site/` is uploaded. In CloudFront, set the default root object to `index.html` and send 403 and 404 errors to `/404.html` with a 404 status.

## Deploy with the script

Sign in to AWS first (`aws configure` or `aws sso login`), then:

```
powershell -ExecutionPolicy Bypass -File scripts\deploy.ps1
```

Add `-Profile <name>` to use a named profile. The script prints the live address when it finishes. The first run creates the CloudFront distribution and takes about five minutes. Later runs only upload files and refresh the cache.

## How it is set up

- The bucket blocks all public access and is encrypted. Only this CloudFront distribution can read it.
- HTTP redirects to HTTPS. Responses carry AWS's managed security headers.
- A CloudFront Function turns folder addresses such as `/play/` into `/play/index.html`. The site's own links point at `play/index.html`, so it also works without the function.
- Missing pages return `404.html` with a real 404 status.
- HTML is never cached by browsers, CSS and JS for ten minutes, images and fonts for a week.

## Design

Colours: three only, set once at the top of `site/assets/site.css`. Bone `#EEE9DF` (backgrounds), Ink `#1B1A18` (text and dark sections), Doom green `#2F8049` (accent: one italic word per heading, dots, underlines, hover). Every other tone is one of the three at a lower opacity. The green is not used for small text.

Fonts: Instrument Serif (headings), Geist (body and buttons) and Geist Mono (labels).

## Third-party parts

The three fonts are under the SIL Open Font License and are self-hosted. The game uses [three.js](https://threejs.org) (MIT).
