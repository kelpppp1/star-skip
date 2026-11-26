# Star Skip

A self-contained neon platform runner. Jump onto standable blocks and floating platforms, dodge spike clusters and spinning saws, and collect stars or a one-hit shield. No build step, backend, account, or paid API is required.

## Play locally

Open `index.html` in a browser, or from this folder run:

```sh
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Controls

- **Space**, **Up Arrow**, or **W**: jump (double jump available)
- **P** or **Escape**: pause
- **Touch**: tap the game area to jump

Blocks are standable, and small blocks can be stepped onto. Falling onto a floating platform lets you jump again. A cyan shield pickup protects you from one hit.

Your best distance is saved in the browser on that device.

## Publish

Create a new, empty GitHub repository, then from this folder run `./upload.sh` and paste its HTTPS URL. At Git's password prompt, use a GitHub personal access token with access to that repository; never put the token in a file or chat.

After the push completes, import the repository into Vercel or enable GitHub Pages. Since this is a static game, the default deployment settings are enough.
