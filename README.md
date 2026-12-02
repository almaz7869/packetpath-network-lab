# PacketPath — Interactive Network Lab

PacketPath is a small, browser-only networking project for learning two practical ideas: how a packet crosses a typical home-to-internet route and how an IPv4 subnet is divided into addresses.

## Try it

Open the live demo at **https://almaz7869.github.io/packetpath-network-lab/**. No account, API key, installation, or network access from the app is required.

## What you can do

- Change the source address, destination address, and protocol in the packet journey simulator.
- Step through the device, home router, ISP edge, transit networks, and destination server. Play, pause, replay, or select a hop.
- Enter an IPv4 address and adjust the prefix from `/0` to `/32` to calculate the network, subnet mask, broadcast address, host count, and host range.
- Copy the subnet summary and use the quick OSI layer reference.

## Run locally

Open `index.html` in a modern browser, or serve this folder with any static file server. The app uses plain HTML, CSS, and JavaScript and has no build step or external runtime dependencies.

## How it works

The subnet calculator converts IPv4 addresses to 32-bit integers with JavaScript `BigInt`, applies the prefix mask, and derives network, broadcast, and host range values. `/31` point-to-point networks and `/32` single-host routes receive special handling. The journey view is an educational simulation, not an actual packet capture or traceroute; it does not send traffic and real routes vary.

## Publish on GitHub Pages

The repository includes `.github/workflows/pages.yml`. After pushing to `main`, choose **Settings → Pages → GitHub Actions** once if the repository has not used Pages before. The workflow publishes the static files on each push to `main`.

## Project files

- `index.html` — accessible app structure and content
- `styles.css` — responsive visual design
- `app.js` — packet route simulation and subnet calculations
- `.github/workflows/pages.yml` — GitHub Pages deployment
