# Star Skip

A self-contained neon arcade game with a hand-built, very hard Geometry Dash-inspired wave course and a single-jump runner mode. No powerups, double jump, backend, account, or paid API is required.

## Play locally

Open `index.html` in a browser, or run this from the project folder:

```sh
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Wave Trial

Hold **Space**, **Up Arrow**, **W**, or touch and hold the game area to rise diagonally. Release to fall. Thread all 17 alternating gates without touching a wall. One collision ends the attempt. Press **P** or **Escape** to pause.

Choose **Bot: test level playability** from the menu to run a deterministic bot through the actual level movement and collision rules. It reports **PLAYABLE** if it clears the finish and **NOT PLAYABLE** with its failure percentage otherwise.

## Runner mode

Use the mode button in the menu to switch to the runner. **Space**, **Up Arrow**, **W**, or a tap makes one jump; you can jump again only after landing on the floor or a block. There are no powerups or double jumps.

Best progress is saved in your browser on that device.

## Publish

Push the repository to GitHub and connect it to Vercel or GitHub Pages. This is a static site and needs no server-side build step.
