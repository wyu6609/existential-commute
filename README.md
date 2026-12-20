# The Existential Commute

[Play in your browser](https://wyu6609.github.io/existential-commute/)

Monday, 8:58:30 AM. The office is 1.3 miles away. Get Pearl there before standup with some fuel, a working car and at least a shred of sanity.

The white 2022 Toyota RAV4 Hybrid SE AWD is the original procedural Three.js model from [Pearl Garage](https://github.com/wyu6609/pearl-garage). This standalone arcade game uses its lights, steering, driver, instrument panel, mirrors, hybrid audio and traffic.

## Driving

| Action | Keyboard | Touch |
| --- | --- | --- |
| Change lane | Left / Right or A / D | Tap either arrow |
| Accelerate | Hold Up or W | Hold Gas |
| Slow down | Hold Down or S | Hold Brake |
| Toggle cockpit in 3D | C | Camera |
| Pause or resume | P or Escape | Pause or Resume |
| Toggle audio | M | Speaker |
| Answer a dilemma | 1 or 2 | Tap an answer |

Release the pedals to cruise at 40 mph. Passing slower traffic takes planning. Start your lane change before reaching a bumper. Pearl waits if the other lane is occupied, so brake and try again when there is a gap.

Each run draws three dilemmas from ten. The clock freezes while you choose. Watch each option's cost and benefit. Hold Gas again after you choose. Coffee restores sanity, bills add cash and potholes hurt less below 40 mph. Finishing with spare time and resources earns a bonus.

Earn a point per metre, 100 for a clean pass and 50 per pickup. Potholes cost 40 points. A collision costs 125 points plus health, sanity and cash. Try the same route again to improve, or start a new commute to reshuffle the traffic and dilemmas. The results screen includes an optional spoken reflection.

## Running locally

Use Node.js 22 and npm.

```sh
npm ci
npm test
npm run dev
```

Build with `npm run build` and check the production version using `npm run preview`. GitHub Pages serves the committed `docs/` folder on `main`. Relative asset paths allow subdirectory hosting.

The default 3D view uses WebGL 2. Choose 2D on the title screen for a lighter overhead view with the same simulation. The game switches automatically when WebGL is unavailable. The best score, sound and graphics preferences stay in this browser. No sign-in or game server is needed.

## Credits

The skyline, title artwork and scenarios were created for this game. The cover and overhead images are renders of Pearl. See [audio credits](public/audio/CREDITS.txt) for CC0 sound sources and synthetic narration, [Three.js license](public/THREE-LICENSE.txt), [Barlow](public/fonts/OFL-barlow.txt) and [DM Sans](public/fonts/OFL.txt).
