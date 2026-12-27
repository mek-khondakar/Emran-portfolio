# MD. Emran Khondakar (mek.emran) — Personal Portfolio

**[Visit my mek.emran portfolio](https://mek-khondakar.github.io/Emran-portfolio/)** · [GitHub profile](https://github.com/mek-khondakar)

A personal portfolio presenting my education, skills, web development journey, projects and professional contact links.

## Desktop preview

![Desktop screenshot of the live portfolio](docs/desktop-preview.jpg)

*Captured from the live site in a desktop browser.*

## Featured projects

| Project | Description | Live demo | Source |
| --- | --- | --- | --- |
| Chayer Mor (Cashfolio) | Small-business accounting and cashflow tracker | [Open demo](https://mek-khondakar.github.io/cashfolio/) | [Repository](https://github.com/mek-khondakar/cashfolio) |
| My Money Tracker | Student budgeting, daily expenses and personal finances | [Open demo](https://mek-khondakar.github.io/wallet-tracker/) | [Repository](https://github.com/mek-khondakar/wallet-tracker) |
| Gradefolio | Credit-weighted GPA and CGPA with semester history and CSV export | [Open demo](https://mek-khondakar.github.io/cgpa-calculator/) | [Repository](https://github.com/mek-khondakar/cgpa-calculator) |
| AlgoLab | Step-by-step sorting, binary search, stacks and queues | [Open demo](https://mek-khondakar.github.io/algorithm-visualizer/) | [Repository](https://github.com/mek-khondakar/algorithm-visualizer) |
| Messmate | Shared meal costs and monthly balances in Bangladeshi taka | [Open demo](https://mek-khondakar.github.io/bachelor-mess-manager/) | [Repository](https://github.com/mek-khondakar/bachelor-mess-manager) |
| Campus Desk | Assignments, class schedules, exams and course attendance | [Open demo](https://mek-khondakar.github.io/university-student-manager/) | [Repository](https://github.com/mek-khondakar/university-student-manager) |
| Web Development Practice | Early HTML and CSS exercises | [Open demo](https://mek-khondakar.github.io/web-development-practice/) | [Repository](https://github.com/mek-khondakar/web-development-practice) |
| Emergency Directory | Simulated JavaScript coursework | [Open demo](https://mek-khondakar.github.io/emergency-directory-demo/) | [Repository](https://github.com/mek-khondakar/emergency-directory-demo) |
| Flower Shop | Responsive storefront coursework | [Open demo](https://mek-khondakar.github.io/flower-shop-website/) | [Repository](https://github.com/mek-khondakar/flower-shop-website) |
| Dark Landing Page | Responsive landing-page coursework | [Open demo](https://mek-khondakar.github.io/dark-landing-page/) | [Repository](https://github.com/mek-khondakar/dark-landing-page) |

Both finance demos provide Bengali and English interfaces and responsive layouts. Please use sample data: the apps store entries locally in the browser.

## Repository structure

- `index.html`, `style.css`, `script.js` — original personal portfolio, maintained and updated.
- `apps/chayer-mor/index.html` — business finance demo.
- `apps/my-money-tracker/index.html` — personal finance demo.
- `v2/index.html` — [alternative portfolio design](https://mek-khondakar.github.io/Emran-portfolio/v2/), kept separate.
- Existing portrait and CV assets — used by the portfolio.

## Local preview

Clone or download the repository and open `index.html` in a browser, preferably using a local static server. No build tools are required. Some icons, fonts and report-export features use external resources.

## Responsive layout and projects

Portraits retain their original framing, with the hero code panel below the portrait on phones and tablets. The project grid uses compact cards and adapts from one to four columns. Once there are more than four projects, the first four stay visible and the other cards can be revealed or collapsed with an accessible, animated control. A [responsive layout preview](https://mek-khondakar.github.io/Emran-portfolio/docs/layout-preview.html) includes an isolated 11-card test fixture.

The theme switch uses a glass-style sliding indicator with animated sun and moon icons. Primary action buttons use subtle animated icon capsules. The controls preserve keyboard operation and respect the system reduced-motion preference.

The top navigation uses a single elastic, glowing current-section highlight that follows tab activation and scrolling, preserves the mobile menu, and respects reduced motion.

Run `node --test tests/*.test.js` to check project disclosure, interaction behavior, navigation animation geometry and contact submission flow.

## Technology

HTML, CSS, JavaScript, browser LocalStorage and GitHub Pages.

## Contact

Use the social and professional links listed on the [portfolio contact section](https://mek-khondakar.github.io/Emran-portfolio/#contact), or submit the contact form. The contact card uses two diagonal glass corner accents and a brief sending animation. It is deliberately excluded from scroll-reveal animations, so a direct link to #contact always shows the form and contact details immediately. The animated confirmation page also preserves the selected theme. Reduced-motion users skip the animation delay. The form uses FormSubmit’s documented HTTPS AJAX endpoint with the existing honeypot and no explicit CAPTCHA disabling. HTTP and JSON acceptance must both succeed before a green check and the animated confirmation page appear; errors and an 18-second response deadline restore the form without discarding its fields. There is no automatic retry. If the service asks for a spam check, the visitor can explicitly continue with the original native verification form. Without JavaScript, the original native HTTPS POST remains available. The visitor’s email is used for Reply-To and their subject as the email subject. The confirmation page does not prove inbox delivery. The new contact recipient is mek.khondakar@gmail.com. Because FormSubmit requires activation when the recipient changes, the mailbox owner must activate the new endpoint via its first confirmation email and verify a subsequent test submission. FormSubmit may retain submitted messages for up to 30 days; see its [documentation](https://formsubmit.co/documentation).
