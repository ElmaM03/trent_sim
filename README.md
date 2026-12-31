# Trent Sim

A walkable 3D Symons Campus, Trent University, in the browser. Unofficial and fan-made.

## Play on this computer

```bash
python3 tools/serve.py 5391
```

Then open http://localhost:5391. This includes the relay for online play, but only for this computer.

## Putting it online (Cloudflare, free plan)

Nothing needs installing on your computer. Cloudflare builds the site from GitHub.

1. Commit and push everything to GitHub.
2. Make a free account at https://dash.cloudflare.com.
3. Go to **Workers & Pages**, then **Create application**, and choose GitHub. Allow access to the `trent_sim` repository and select it.
4. Fill in the settings:
   - **Project name:** `trent-sim` (it must match `name` in `wrangler.jsonc`)
   - **Build command:** `sh tools/build.sh`
   - **Deploy command:** `npx wrangler deploy`
5. Press **Save and Deploy**. The game appears at an address ending in `workers.dev`.
6. Open it on two devices, talk to Remy on the bridge on one, and check that the other gets the invitation.

After that, every push to GitHub updates the site.
