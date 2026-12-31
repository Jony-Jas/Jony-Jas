# How this profile works

`profile.json` holds the links and the projects. Change it, push it, and the pictures are drawn again within a minute or two.

- **Icons:** `globe`, `linkedin`, `instagram`, `twitter`, `x`, `behance`, `spotify`, `github`, `facebook`, `mail`, `medium`, `youtube`, `dribbble`, `figma`, `phone`, `whatsapp`
- **Surfboards:** `sunset`, `wave`, `classic`, `palm`, `retro`, `reef`
- A project text has room for about 100 characters. Two projects stand side by side, so an even number looks best.

The numbers come from GitHub itself. `update.mjs` reads my public commits once a day, `draw.mjs` draws them. There is no tracker, no secret and nothing to install.

- **What counts:** my commits on the main branch of my own public repositories, in Indian time. Forks and private repositories do not.
- **My year:** the days on which I changed at least one file of a language in the last twelve months.

To try it at home: `GITHUB_TOKEN=$(gh auth token) node stats/update.mjs`
