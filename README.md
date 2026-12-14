# Faro Digital Studio

**Brand, web, and content. Built for momentum.**

[Faro Digital Studio](https://farodigitalstudio.com) is a responsive studio website showcasing branding, web development, digital systems, business development, commerce, and ongoing support. Dedicated project pages, practical planning tools, and a streamlined inquiry form connect the work to the next conversation.

**Version: 0.1.8**

## Features

- Enlarged lighthouse hero with visible original artwork, a broad Canvas light sweep, moving water, and subtle reflections
- Six service areas presented on dark glass cards with warm highlights and a slow light sweep
- Dark cartographic backgrounds with restrained contour movement and scroll-linked routes
- Four frosted project previews with animated optical covers that clear on hover or keyboard focus
- Dedicated case-study pages with project context and a single live-site link
- Compass self-assessment and a task-based Workflow planner with optional workload estimates
- Optional tool results included in Formspark inquiries, with validation and a honeypot
- Dark glass surfaces with a shared amber light cycle across services, portfolio cards, and the inquiry form
- Compact footer with email, Facebook, Instagram, and a single brand link back to the hero
- Responsive layouts, reduced-motion support, and static artwork fallbacks
- Hosting, maintenance, and ongoing care with individually scoped project quotes
- Google Analytics 4 on the homepage

## Services

- Web design and development
- Brand identity and creative
- Intake and digital systems
- Hosting and ongoing care
- Growth and business development
- Commerce, branded merchandise, and print-on-demand integrations

## Featured Work

- **Finest Finish Painting:** Local service presentation and estimate inquiries
- **Oddfield Productions:** Interactive event planning, cost modeling, and break-even exploration
- **The Rio Flows:** Movement brand, class registration, training pathways, and community signups
- **Ledger & Flow:** Professional services, credentials, and clear inquiry paths

## Interactive Tools

### Compass

A short self-assessment covering website usability, brand consistency, inquiries, visibility, and commerce. Answers produce practical next steps, with a distinction between areas that need improvement and areas worth checking. There is no numerical score or automated website diagnosis. Partial assessments are useful on their own.

### Workflow

A practical feature planner based on four common routines: answering repeat questions, collecting project details, arranging appointments, and taking orders. Selecting a task shows a relevant website approach and a concise set of supporting features.

An optional time check multiplies the number of occurrences by the minutes spent each time. Results use the visitor's selected week or month and describe the current workload. Numerical inputs start blank, and the recommendation works without them. The tool does not estimate revenue, project prices, or future time savings.

### Inquiry results

Tools run locally. Results join the inquiry only after the visitor selects **Include results in my inquiry**. The attachment includes answered Compass questions, the selected Workflow task, and any valid workload estimate. Attached results update as answers change and can be removed before submitting the existing Formspark form.

## Motion and Accessibility

- The lighthouse lighting follows a 12-second cycle, with Canvas rendering capped at approximately 30 frames per second
- The complete source artwork remains visible independently of JavaScript; Canvas adds water movement and a broad sweep aligned with the painted beam
- Services, portfolio cards, and the inquiry panel share the same light phase, which pauses when the tab is inactive or reduced motion is enabled
- Hero, service, portfolio, Approach, and inquiry animations pause when their observed areas are offscreen or the tab is inactive
- Cartographic routes respond to scroll only while their sections are visible
- Reduced-motion preferences stop decorative animation and retain static artwork
- Missing Canvas or observer support leaves the original hero artwork visible
- Portfolio previews reveal on keyboard focus as well as pointer hover
- Tool inputs have labels, validation feedback, and live result announcements

## Built With

- HTML, CSS, and vanilla JavaScript
- HTML Canvas 2D and SVG
- Bootstrap and Bootstrap Icons
- BootstrapMade Strategy template and existing vendor assets
- Formspark for project inquiries
- Google Analytics 4

No additional animation libraries or build step are required.

## Project Files

- `index.html` - Homepage, services, portfolio, tools, inquiry form, and footer
- `assets/css/main.css` - Visual styling, glass surfaces, preview effects, and responsive layouts
- `assets/js/main.js` - Navigation and existing template interactions
- `assets/js/faro-beacon.js` - Lighthouse scene, water movement, ambient visibility, and scroll-linked cartography
- `assets/js/faro-tools.js` - Compass recommendations, Workflow planning, and optional inquiry results
- `projects/` - Dedicated case-study pages for the four featured projects
- `assets/img/` - Brand artwork, original hero image, inquiry image, and portfolio screenshots
- `assets/vendor/` - Existing template libraries and icons

The beam coordinates match the lantern in the current 1536 × 1024 `hero.webp`. Replacing that artwork requires adjusting those coordinates. The original image remains the static fallback. The earlier external scene mask and floating `heroOverlay.webp` are no longer used on the homepage.

## Links

- **Website:** [farodigitalstudio.com](https://farodigitalstudio.com)
- **Contact:** [discover@farodigitalstudio.com](mailto:discover@farodigitalstudio.com)
