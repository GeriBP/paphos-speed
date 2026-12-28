# Aphrodite Speed

A 3D driving game on the real streets of Paphos, Cyprus. It runs in the browser, on computers and phones, with nothing to install.

![The harbour street](shots/harbour-street.jpg)

Drive from the harbour to the old town and up to Konia, get out and walk, race computer cars or friends, tune your car in the garages, play paintball, set a lap time on the circuit, and look out for the pelican.

## Install and run

You need git, [Node.js](https://nodejs.org/) 22.13 or newer, and an internet connection (three.js and the fonts come from the web).

```
git clone https://github.com/alexenc/paphos-speed.git
cd paphos-speed
npm start
```

Then open http://localhost:8123/. There is nothing else to install and no build step: change a file and reload the page. Any other static web server works too.

## Playing with friends

Alone, the game needs no server. Playing together needs the small relay in [`server/`](server/), which passes messages between the players. From the main folder:

```
cd server
npm ci
npm run build
npm start
```

Open http://localhost:8080/, press Friends and share the four-letter code, or open a public game that everybody sees on the start screen. [server/README.md](server/README.md) also explains how to put the game on your own server.

## Where things are

| File | What it does |
| --- | --- |
| `index.html`, `style.css`, `main.js` | the page, the controls and the game loop |
| `world.js`, `cells.js` | the map, drawn from the JSON files |
| `physics.js`, `drift.js`, `tune.js` | how the cars drive; `SPECS` in `physics.js` holds the real numbers |
| `garage.js` | the list of cars; each model has its own file (`sti.js`, `cayman.js`, …) |
| `kit.js`, `real.js`, `facade.js`, `custom.js` | the buildings |
| `gfx.js`, `post.js`, `sea.js`, `trees.js` | light, picture effects, water and plants |
| `net.js`, `multi.js` | playing together |
| `quests.js`, `race.js`, `radar.js`, `circuit.js`, `paintball.js` | quests, races, speed traps, the circuit and paintball |
| `news.js` | what is new, on the start screen |
| `server/` | the relay for playing together, the compiled version and the scripts for a server |
| `art/` | scripts that paint the textures and skies |
| `build.py` | made the first map files from Overture Maps data |

`real.js` refers to buildings by their place in `buildings.json`, so add new ones at the end and never reorder the file.

## Working on it

Changes come in through pull requests. Make a branch or a fork, and open a pull request to `main`; @alexenc approves and merges.

Working with a coding agent? Point it to [AGENTS.md](AGENTS.md). It has the tests, the map of the code and the traps, and it is just as useful for people.

## Licence and credits

The code and the artwork made for the game are under the [MIT licence](LICENSE). The map data keeps its own licences.

Map: © OpenStreetMap contributors and Overture Maps Foundation. All sources, licences and trademark notes are in [CREDITS.md](CREDITS.md).
