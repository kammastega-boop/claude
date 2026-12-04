# claude

An interactive, fan-made jelly Clawd in a warm 3D studio. Built with three.js,
Vite and dependency-free spring physics. Clawd is the Claude Code mascot and
belongs to Anthropic. This scene is unofficial and is not affiliated with or
endorsed by Anthropic.

## Run

Requires Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. No API keys, accounts, fonts, CDN assets or
external services are required at runtime.

## Controls

- Drag the background to orbit; scroll or pinch to zoom.
- Tap or click Clawd to poke it. Drag Clawd to pull the jelly, then release.
- Focus the canvas and press Space to poke with the keyboard.
- The camera stops auto-rotating on first interaction.
- Reduced motion disables automatic camera rotation, breathing and hops.

## Check and build

```sh
npm test
npm run build
npm run preview
```

Vitest checks spring stability, settling and overshoot, volume scale, planted
feet and the mascot's shape. CI uses Node 22 and runs tests and the production
build on every pull request and push to main. No separate lint or type-check
commands are configured. `dist/` uses relative paths and can be hosted under
any sub-path. Deployment is intentionally not configured.

## Repeatable captures

Open `/?time=2` to freeze time, stop auto-rotation and disable the animation loop.
In the browser console:

```js
jellyClawd.view('front'); // also 'three-quarter', 'close' or 'rear'
jellyClawd.poke(1, 0.4);
jellyClawd.advance(1 / 60); // advance a frozen scene by one frame
```

Use the same viewport and time for matching captures. Headless Chromium needs
WebGL enabled, for example `--use-angle=swiftshader --enable-unsafe-swiftshader`.
On devices without WebGL, a plain fallback message replaces the canvas.
