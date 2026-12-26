# Inkfall

A voxel ninja adventure for the browser, drawn like a woodblock print. Mine, build and craft across six realms, meet wardens, villagers and Carillon the bell dragon by day, and face ink spirits and the five Lampeaters by night. If they catch you, the kind dead of the Spectral Land will see you home.

## Play it locally

There is no build step. Serve the folder and open http://localhost:8765:

```bash
python3 -m http.server 8765
```

An internet connection is needed, because three.js and the fonts load from the web.

## The world

| Place | What it is | Shrine skill |
|---|---|---|
| Petalreach | Blossom hills | Glide by holding Space |
| Rimestep | Snowy ridges and blue ice | Throwing stars that freeze |
| Kilnfold | Stepped clay mesas | A dash that leaves fire |
| Reedmere | Marsh and bamboo | Running on water |
| Arclight | High-tech harbour city | Arc hook |
| Whispering Woods | Old forest around a hollow tree, with bridges and lantern moths | Spirits do not notice you until you are close |
| Spectral Land | Moonlit islands where you go when you die | None, but three ghosts will light your way back |

Each shrine asks for local materials and four ink drops, which night spirits leave behind.

Carillon, the bell dragon, rests in Hearthbell by day and flies off at dusk. Walk up and press R to ride her. Light the four old shrines and she comes when you call, by day.

## The Lampeaters

Five old spirits, one of each, out only at night. A beaten one flees until the next night and leaves 6 ink and 3 starstone.

| Name | Realm | Watch for |
|---|---|---|
| Dame Bramble, the Thorn Queen | Petalreach | Roots that burst up inside red rings |
| Old Shiver, the Cold Hunger | Rimestep | A long lunge, and ice that slows you |
| Brother Kiln, the War Furnace | Kilnfold | Falling fire pots and a heavy stomp |
| Grandfather Gulp, the Drowning Mouth | Reedmere | Great leaps, and a tongue that drags you in |
| The Quiet Guest, the Last Face You See | Whispering Woods | It vanishes and unfolds behind you |

Arclight has none. All five get faster when badly hurt.

## Controls

| Key | Action |
|---|---|
| WASD | Move |
| Space | Jump, and again in midair |
| Shift | Dash |
| Left mouse | Strike, or hold to gather |
| Right mouse | Place block |
| F | Throw star |
| G | Arc hook, once learned |
| R | Ride the dragon, or step off |
| E | Talk, ring the bell, make an offering, use a gate |
| C | Satchel and crafting |
| Q | Eat a rice cake |
| V | Change camera |
| M | Mute |
| Esc or P | Pause |

Touch controls appear on phones and tablets. Your world is saved in the browser you play in.

## Code

- `world.js`: terrain, realms, structures, block meshing, shaders, physics
- `actors.js`: people, robots, moths, ghosts, spirits, the dragon, particles
- `game.js`: sky, sound, player, crafting, quests, gates, HUD, main loop
- `index.html`, `style.css`: page and interface
