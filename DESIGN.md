# Trent campus: design plan

Status: walkable autumn version built; Faryon Bridge, Bata Library, the Student Centre, the Athletics Centre, Wenjack Theatre (all of Tier 1), Otonabee, Champlain, Lady Eaton and Peter Gzowski Colleges (with the Nozhem theatre and Benedict Gathering Space), the Science Complex, and the DNA and Life & Health Sciences Buildings (all of Tier 2), the Environmental Sciences Building the Chemical Sciences Building and Justin Chiu Stadium (all of Tier 3) , Alumni House, Mackenzie House, the Child Care Centre, the Camp Kawartha Environment Centre, the Peterborough Rowing Club, the Archaeological Research Centre the Stan Adamson Power House with its dam, and the Forensics Crime Scene Facility (all of Tier 4) modelled, other buildings still plain blocks. Items marked **OPEN** need an answer from Elma first.

## The brief
- **Campus:** Trent University, Symons Campus, Peterborough, Ontario
- **Look and feel (Elma's words):** "cozy but accurate"
  - Midday, autumn, Breath of the Wild-style shading. See "Look" below.
- **What the player does (Elma's words):** "Walk, run and jump around"
- **Something only Trent has:** **OPEN** (optional)
- **Phones:** yes, touch controls and lighter graphics from the start
- **Host:** Netlify, as a static site (Elma's suggestion)
- **Name:** Trent Sim (chosen by Elma). It is set in `index.html` and `src/title.js`, marked NAME. The title screen says it is unofficial and fan-made; keep that line, because the name includes "Trent".

## Area (confirmed by Elma)
- Walkable box: south 44.3493, west -78.3052, north 44.3638, east -78.2800 (about 2.0 x 1.6 km)
- Origin (0, 0, 0): west end of the Faryon Bridge, 44.35835, -78.2897. +x east, +z south, metres, 1:1.
- Land outside the box is distant scenery only.
- Map: `docs/proposed-area.png` (blue = walkable, pink = Trent's 2021 land boundary)

## Buildings
Positions come from Trent's public building layer and were checked against 2025 LiDAR.

| Tier | Places | Treatment |
|---|---|---|
| 1 | Student Centre, Bata Library, Athletics Centre, Wenjack Theatre | Hand-modelled first |
| 2 | Otonabee, Champlain, Gzowski (Enwayaang), Lady Eaton, Science Complex, DNA Building and Life & Health Sciences | Hand-modelled |
| 3 | Environmental Science, Chemical Sciences, Faryon Bridge, Justin Chiu Stadium, Nozhem, Benedict Gathering Space | Hand-modelled |
| 4 | Alumni House, Child Care, Camp Kawartha Environment Centre, Rowing Club, Archaeological Research Centre, Crime Scene Facility, Mackenzie House, Power House | Measured shape, simpler detail |

- Faryon Bridge moves up to the first batch: it is how the player crosses the river.
- **Settled:** the old Crime Scene House (44.36156, -78.2837) is gone (flat in the 2025 scan). Its replacement, the Forensics Crime Scene Facility at 2141 East Bank Drive, is map building `w1301085427`, beside Otonabee College.
- **Not on the map:** the Power House. It is placed from the raw scan and the aerial view, and registered under `PLACES` in `src/landmarks/index.js`.

## Data
| What | Source | Terms |
|---|---|---|
| Ground and surface height, 1 m | NRCan HRDEM, Ontario Central East 2025 | Open Government Licence - Canada (confirm wording before launch) |
| Raw LiDAR points, ~13 pulses/m2, leaf-off | Ontario Central East 2025, on NRCan's public server | same |
| Paths, roads, land cover, names | OpenStreetMap | ODbL, visible credit required |
| Building names, footprints | Trent MaDGIC ArcGIS layers (public) | **No licence stated.** Used for checking only until Trent says yes |

### Accuracy measured so far
- Trent footprints vs LiDAR: no overall shift; 82% of 44 buildings within 1 m.
- OSM footprints vs LiDAR: no overall shift; 76% of 101 buildings within 1 m.
- Draft trees from the raw points: 22,615 in the walkable box, 2.5 m and taller (`data-raw/trees-draft.csv`).
  Power lines, bridge and building edges are filtered out. Not checked against photos: some crowns are probably
  split or merged, a few poles may remain, and LiDAR does not give species.
- Raw files: `data-raw/lidar-2025/` (six tiles, 650 MB). Never deploy this folder.
- The raw points do not label trees. Class 1 (unclassified) holds trees, poles and wires together.
- Coordinates: convert the raw tiles with **EPSG:2958**, not 26917. The wrong one shifts everything about 1 m.

## Rules
- Real first, then cozy: never move or resize a real thing for looks. Cozy comes from light, colour and detail.
- Budgets: about 10 ms per frame on a laptop, at most 20k triangles and 3 draw calls per landmark.
- Photos are reference only. No imported third-party models, no official logo or seal.

## Run it
`python3 tools/serve.py 5391`, then open http://localhost:5391/

## Rebuild the data
`uv run --with rasterio,numpy,scipy,pyproj,shapely,laspy,lazrs,affine tools/bake_trees.py` (then the same for `bake_world.py`).

## First version: measured
- Data the game loads: under 1 MB before compression. World: 388 building pieces, about 22,800 trees.
- Frame time in the desktop browser pane: usually 2-3 ms, two readings near 8 ms. Not yet tested on a real phone.
- Automated walks pass: bridge to Bata's riverside path and back, plaza to Champlain and back, bridge to the east bank.

## Known gaps
- Buildings without a landmark model are plain blocks with one roof height and made-up windows.
- Evergreen or leafy is a guess from how much laser light passed through each tree. Species are unknown.
- Grass and fields are mostly one colour: the map has little detail there.
- three.js loads from unpkg.com. Bundle it before launch.

## Look (chosen by the user, their words)
> "mid day, autumn. can you do shading like legend of zelda breath of the wild?" and earlier: "cozy but accurate"

- Reading: mid-October around noon. Cel shading (lit or shade with a tight edge), cool blue shade, warm sun, hazy horizon,
  swaying grass, bright leaf colours. The technique is inspired by that game; no Nintendo characters, art or names.
- All colours and light live in `src/look.js`. Shadows `src/shadow.js`, grass `src/grass.js`, walker `src/character.js`.
- Leaf colours are a plausible mix: species are unknown.

## Paths and roads: how they are placed
- Cause of the first version's errors: every path was one fixed width along a hand-drawn map line, up to ~3 m off.
- Now `tools/bake_intensity.py` maps LiDAR brightness (pavement dark, grass bright), and `tools/bake_paving.py` measures both
  edges of every path from it. Output: `data/paving.png`. Run after `bake_world.py`.
- Central campus against Trent's own paving survey (checking only, no licence stated): overlap 62% -> 71%,
  survey pavement found 80% -> 90%, share of ours that is real 93% -> 91%.
- About half of the edge points are seen on both sides; the rest (trees, walls, junctions) use the usual width of that path.
- Walk test: 78 of 80 longer paths can be walked end to end. Blocked at (-162, 40) and (213, 141), next to buildings.
- Corrections from ClassFind's photo walks (https://www.classfind.com/trent, reference only) and an overlay of the game's path edges on the aerial view. Aerial positions sit about 0.85 m west and 1.15 m north of the scan. Heights: raw 2025 scan.
  - Plaza in front of Environmental Sciences: `tools/forecourt.py` (walkable shapes) and `src/landmarks/forecourt.js` (drawing) hold the same numbers; change both together. Two flights of steps, sunken entrance court with steps and ramp, glass porch, walk past the chimney.
  - Wide steps by Bata Library and either side of Wenjack Theatre: `tools/widesteps.py`, written to `stairs`, `walls` and plazas with `c` (concrete) in world.json, drawn by `src/decks.js`. Bata's lower plaza is two levels, 5.42 and 6.36.
  - `tools/bake_paving.py`: Otonabee forecourt and drop-off, bus loop, DNA Building's east parking row, brick walks at Otonabee, Champlain and Science/Wenjack.
  - Champlain's walks (aerial view for outlines, 2025 scan for heights, Street View from the parking lot, ClassFind for the pavers under the pergola): paving in `tools/bake_paving.py`, broad stair, Great Hall walk and river steps in `tools/widesteps.py`, low walls and handrails in `champlain.js`. The plain building beside them is three blocks (5.3, 11.4, 13.1 m). Guesses: handrail positions, bollard positions, low-wall thickness, paver colours in the shade. The traffic island, crosswalk and lane dashes on West Bank Drive and the accessible stalls by Alumni House follow the aerial view and Street View; the island's sign is simplified to a blank panel.
  - Best guesses: the residence door on the west side of Gzowski's passage; where the steps beside Bata's covered walkway join the lower plaza; the steps from Champlain's forecourt up to Alumni House's garden. Not compared this way: areas away from the centre.
  - Walk test: 11 routes both ways; 42 of 46 mapped paths in the centre. The four stops, (-88, -33), (80, -24), (213, 141) and (-76, -101), are the same as before these changes.
  - Wenjack Theatre's entrance (ClassFind `bridgetowenjack`, `bridgetowenjack2`, scan): five steps down across the science courtyard, brick at 5.7 m, wide steps up to a 6.28 m landing, glass doors in the corner by the hall, planter. The terrace is a real 8.1 m floor with an 8.7 m parapet and two flights. Edges and heights are in `tools/widesteps.py`; walls, doors and the terrace floor are in `wenjack.js`. The planting is a guess.
  - Sunshade beside Environmental Sciences: two thin tiers of slats with tops at 9.9 and 9.2 m (scan), floor 6.45 m. It used to be a solid ledge 2.2 m above the floor.
  - Chemical Sciences: nobody can get under the deck, its stairs or its ramp (one solid shaped like the deck, top 6.6 m, below anyone standing on it). `DECK_EDGE` in `chem.js` must match `_deck` in `bake_world.py`. Lawns are walkable at 7.24 m, with real planter walls by the walk.
  - Gzowski's north slab is open underneath (ClassFind `bridgetogzowski`, 3 and 5; scan): u 25.5 to 37.3 m along the slab, floor 6.86 m, one column mid-way on a 5.9 m grid. East side (camera of `bridgetogzowski` solved from its two columns): the wall stands at u 35.6 m; sheet metal with sideways waves over a gravel bed, then glass with golden double doors, and a framed glass screen from the wall to the rear column with a bicycle rack behind it. Notices are blank sheets; the screen's glass is not drawn so you can see through it. North face: louvres west of the passage, glass gap above, dining hall glazed to the ground. Brick path from Otonabee with two globe lamps. The space under the landing, stairs and the terrace's closed end is solid. A second passage runs under the east slab just north of the low classroom wing (`bridgetogzowski5`, the mapped footpath and the scan agree): 5.9 m between columns, u -8.9 to -3, floor 6.96 m; glass lobby on the north side, glass corner and blue ribbed metal on the south. The lobby's doors, and where glass turns to metal inside, are guesses.
  - Science courtyard (ClassFind `bridgetoscience2`, 3, `bridgetowenjack2`): glass leaves under the hood, a side door between the two piers at brick level, and the 1992 part's own entrance (Physics): four metal steps from 5.7 to 6.4 m, black glass doors, dark grey box above, timber panels.
  - GO bus stop east of Gzowski (`src/landmarks/busstop.js`, place name "GO Bus Stop"): the scan had joined a shelter and a parked coach into one block (`l212_147`). Shelter roof 11.2 x 4.8 m, coach 13.4 m, both placed from the scan; lamp, pad and brick sidewalk from the aerial view. Glass sides, doorways, benches and the coach's details are guesses; no logos or route text.
  - `NODES` in `tools/widesteps.py` sets single ground heights where the 4 m grid smeared a wall or steps.
- The pond at (206, 270) is a cattail marsh in the photo and scan, so it is drawn as marsh.


## Landmarks modelled
Code: `src/landmarks/` (`kit.js` holds shared shapes). About 140,000 triangles and 43 draw calls in total. Photos were viewed as reference only, none are in the project.

| Landmark | Measured | From photos and drawings | Inferred |
|---|---|---|---|
| Faryon Bridge | deck line and height (LiDAR) | leg shape, steel panels, curved lamps (Trent heritage site); 182 ft span | leg thickness, exact footing and lamp spots |
| Bata Library | outline, roof 17.6 m, tower 25 m, skylight slope (LiDAR) | eight corners, window bands, eaves, fins (OAA plan, section and river photo; Trent archive plaza photo) | window spacing, exact door sizes |
| University Court | walkway and wedge heights (LiDAR) | fins under the walkway (Trent archive plaza photo) | fin spacing; you cannot walk on top yet |
| Student Centre | outline, two roof levels, ground heights (LiDAR); walks, patios, stalls (aerial view) | folded concrete, glass, balcony (architects' elevations, ArchDaily photos); every door, the recessed main entrance, west court, porch and outside stair (architects' ground floor plan) | mullion and fin spacing, door handles, height of the west court's wall |
| Athletics Centre | Outline (OSM), roof levels (LiDAR) | Copper box, glass lobby and loft, tan block walls, canopy, rowing wing, roof plant (Tom Arban photos and architects' sections, ArchDaily 117443, 2010) | North and east walls, small windows, exact mullion spacing |
| Wenjack Theatre | Outline (OSM), roof heights and folds (LiDAR, aerial view) | Foyer roof, eaves, glass, louvred vent tower and board-marked concrete (1969 photo, taken when the foyer was new with the Chemistry Building; roof is grey metal today, not shingle) | The hall behind the foyer: walls, piers, windows, doors |
| Otonabee College | Outlines (OSM), roof slopes, dormers, storeys (LiDAR), skylights and roof colours (aerial view) | Residences' back: red roof, block piers, low windows, red doors, ribbed dormers. Hall's east side: pale base, terrace, cedar and glass (1970s photo). Hall's low glazed west side (patio photo). Architect's words on block and cedar | Residences' three-storey west face, the Link's middle heights (trees hide it), end walls, tall block's windows |
| Champlain College (two quads, Bell Tower, pergola, Great Hall) | Every wall step and roof level, tower slab heights, pergola line, buttress and roof-light spacing (raw LiDAR points; the map outline is about 1 m too far west) | Window stacks on pale sills, slit windows, tower ledges, pergola piers and struts, hall buttresses and folded roof | Exact window counts, hall's west side windows and plaza doors, link building north of the hall |
| Lady Eaton College (two wings, commons, covered walkways, entrance bridge) | Wing outlines, all roof heights, clerestory, skylight positions, covered walkway routes and heights, entrance ramp (raw LiDAR points; commons outline from the map) | Vertical board-marked concrete, stacked windows at the zigzags, tall slit window, dark glass under a pale fascia, slanted bridge parapets on green brackets, globe lamps | Exact window counts, east side windows, walkway pier spacing, canopy posts. **No drum-shaped lecture hall found** in the scan, aerial view, photos or college history: OPEN, ask Elma which building was meant |
| Peter Gzowski College / Enwayaang, Nozhem theatre, Benedict Gathering Space | Both slabs, penthouse, low wings, terraces, landing, stairs, retaining walls, theatre roof slope, steel fin lines and heights (raw LiDAR points) | Yellow walls with scattered windows (courtyard sides, row by row), dark ends and trim, glass band, balconies, glass lounge, end stairs, rusting steel fins, white ribbed theatre | Road-side windows, low wing fronts, theatre doors (not found, left out), glass behind the terraces |
| Science Complex | Block plan, roof levels, flue towers, sloped white 1992 roof (raw LiDAR points, aerial view); brick plaza (aerial view) | Plaza doors, steps and hood, stacked corner windows, stair and flue tower, upright board marks (one recent photo, three from 1968-69) | North and east windows, glass stair hall, glazed end of the 1992 part, service yard details |
| DNA Building, Life & Health Sciences Building, research greenhouse | Outlines (map), roof levels, main roof plant, stacks, greenhouse roof shape (raw LiDAR points, aerial view) | Pale metal panels over dark block, window bands, both west entrances, glass entrance hall, louvred roof screens, lattice stack, glass greenhouse (Trent Heritage, Stephenson Engineering and D.M. Wills photos) | East and north sides, loading bay, exact pane counts, duct routes, bench and bike rack positions |
| Environmental Sciences Building, garden glasshouse | Wings, stepped eaves, drum, leaning cone, exhaust stacks, triangular roof, beam, chimney, both raised walkways and the north stairs (raw LiDAR points, aerial view) | Dragon head: slate roof, concrete beam, brick chimney, metal flames; drum with glass band; stack housings; rooftop vegetable garden (architect, Trent Heritage, campus map, Carrot City photos) | Window layout, doors, north service blocks, glass lean-to details, which crops grow where |
| Chemical Sciences Building (glass hall, wedge, three lab boxes, planted deck, courtyard) | Folded roof, wedge, boxes, stacks, skylights, deck, courtyard floor and ramp heights (raw LiDAR points, aerial view) | Glass hall, ribbed metal folds over ribbon windows, leaning metal boxes, courtyard stairs, ramp (architect via ArchDaily, Trent Heritage) | Window spacing, doors, north walls, planting, rooftop equipment |
| Justin Chiu Stadium (turf, track, grandstand, press box, scoreboard, light masts, stone edge, fences, shed) | Grandstand rows, press box, scoreboard outline, masts, goals, stone edge, shed (raw LiDAR points); line markings, track, fence routes, bleacher plan (aerial view) | Turf and white, yellow and blue line colours (game photos in Trent's 2023 Baggataway Cup PDF) | Scoreboard face, press-box windows and colour, roof railing, fence detail, shed doors. Midfield crest left out (no official logos) |
| Alumni House (slabs, chimney, slate roofs, glass peak, two courtyards, raised lawn) | Walls, roof planes and heights, glass peak, garden walls, stepped beds (raw LiDAR points); paving, skylight, picnic tables (aerial view) | Glazing, rafters, timber bands, front door, ivy, fence and terrace wall (Trent Alumni and Trent Heritage photos, drawing of the Master's Lodge) | South side windows and door, garage door, inner courtyard glass, window spacing, ivy colours by wall |
| Mackenzie House (square two-storey house, two low wings, landings, walk, lamps) | Outlines, roof planes, eaves, skylight, chimneys (raw LiDAR points; the map outline was 1 to 2 m off and lacked the north-west wing); walk, lamps, picnic tables (aerial view) | None: **no photo found** | All walls: brick and siding, colours, windows, doors, porches **OPEN: ask Elma or find a photo** |
| Child Care Centre (stone road wall, stucco blocks, chimney, skylight boxes, timber canopy, play yards) | Block outlines, roof heights, chimney, shelter (raw LiDAR points); walks, yards, playhouse and toy positions (aerial view) | Teeple Architects' three exterior and two interior photos: road front, entrance, living-room glass | Back and side windows, trellises' detail, stone-by-stone pattern, long shed's height and walls, fence only where the aerial shows it **OPEN** |
| Camp Kawartha Environment Centre (swept metal roof, living roof, thatched porch, curved bay, yard) | Roof planes, porch, bay, both solar trackers, mast (raw LiDAR points; the map outline was turned about 30 degrees); drive, garden, stone seats, yurt, greenhouse, sheds (aerial view) | Camp and builders' photos: front, porch, south side, gables; interior photos for the bay's five windows | East and west windows and door, some front windows, yurt and shed details; sign left blank on purpose; the green-roofed pavilion to the south-west is still a plain block **OPEN** |
| Peterborough Rowing Club (gabled boathouse, launching dock, finger docks, river wall, boats) | Roof, ridge, eaves, dock heights (raw LiDAR points); vents, apron, track, parking lot, docks, river wall, shells, boat trailer, bins, shed, fire pit (aerial view) | Club's own indoor photo only: concrete-block wall, white and green oars. **No photo of the outside was found** | All doors and windows, gable siding, green trim, outside wall finish; no crest or sign drawn; the red-roofed building next door is still a plain block **OPEN** |
| Archaeological Research Centre (three green gabled roofs round a flat-roofed middle) | Every roof edge, ridge, slope and level (raw LiDAR points; the big east wing stands about 3 degrees off the rest); roof colours, court, path, kerb, boulders, picnic table (aerial view) | **No photo of the outside was found**; Trent's digital collections list one, but the page needs a login | All walls, doors, windows, their colours, the entrance canopy and the rooftop boxes; no sign drawn **OPEN** |
| Stan Adamson Power House and dam (1921 yellow-brick turbine hall) | Outline, roof, river levels (a drop of about 3 m), intake deck, dam, piers, walls (raw LiDAR points); bays, grates, yard, rails, stop logs, boom, open spillway bays, gravel lot (aerial view) | Five arched windows a side, one at each end, dark cornice, concrete base, railings, deck (photos by Maple Reinders, Peterborough Utilities, Trent Heritage) | Exact window sizes, south door, substation details, closed-bay timber, use of the old west-bank foundation, open gates; the roof-top frame in older photos is not in the 2025 scan, so it is left out |
| Forensics Crime Scene Facility (two wedge-roofed wings and a red link; Canada's first certified zero-carbon building) | Both roof planes, link, canopy, awnings, court fence (raw LiDAR points); 112 solar panels, matching Trent's published count, court, parking, stone bed (aerial view) | East front, white boards over charred black wood, red frames, entrance (Trent's drone photo) | North, west and court windows and doors, garage door, fence colour; no sign or parking symbols drawn |

- University Court was mapped as buildings, which had put boxes with windows on the plaza. They are gone.
- The plaza by Bata was raised 19 cm in `bake_world.py` so grass no longer shows through the paving.
- Checks: bridge both ways, plaza to Bata's door, 35 of 36 nearby paths (the blocked one is the known spot at (-162, 40)).
- Speed: 3.5 to 5 ms per frame at 2433x1520, 1.4 to 3.4 ms at phone size on this computer. Not tried on a real phone.

Fixed in the bake while modelling these: walkways beside a wall no longer climb to roof height (two by Wenjack and the Environmental Sciences Centre), pale concrete terraces are paved, and six flat roofs are no longer drawn as gables.
The path at (-269, 362) is mapped just inside the rowing wing's wall, so walk beside it. The path at (121, -49) ends at a railing above a drop of nearly 4 m.
Speed at 2433x1520, once the graphics chip is warm: Athletics Centre 3.9 ms, river side 4.3, Otonabee road side 5.3, Otonabee hall 3.9. Earlier 9 to 18 ms readings were the chip waking from idle, so run `toolkit.bench()` until it settles before trusting it. Trees are about half the cost; landmarks do not measurably add any.
Otonabee walk test: 8 of 9 paths; the blocked one is the known spot at (213, 141).
Champlain walk test: all 12 nearby mapped paths reach their end, and all 30 raised walkways and stairs work both ways. Speed at 2560x1600 once warm: courtyard 7.5 ms, river side 7.0, pergola 6.1; phone size 8.4.

Lady Eaton walk test: 9 of 10 path runs (5 paths, both ways) reach their end; the tenth starts on top of the entrance plaza above a real 4 m wall. All 31 raised walkways and stairs work both ways. Speed at 2433x1520 once warm: 6.6 to 6.7 ms; phone size 2.6 ms.

Gzowski walk test: 71 of 72 deck runs on campus pass (36 decks, both ways); the other runs into the glass lounge standing on the terrace, which you walk around. The mapped path through the building (x 187 to 199, z 94) is indoors, so blocked. The path at x 212 runs through the shed at z 147. Ground under the terraces is lowered in the bake because the 4 m grid cannot hold vertical retaining walls. Speed once warm: 5.0 to 6.8 ms.

Science Complex walk test: the door steps work both ways, all other deck runs are as before (73 of 74), and 9 of 11 nearby paths work both ways. The other two each stop in one direction at the raised walkway along the plaza.

DNA and Life & Health Sciences walk test: all 13 nearby mapped paths work both ways, both entrances can be reached, walls stop you, and deck runs are as before (73 of 74). Speed at 1280x800 once warm: 3.6 to 4.8 ms; phone size about 2 ms. Both forecourts are paved by hand in `tools/bake_paving.py`.

Chemical Sciences: the deck, courtyard and ramp are walkable `own` plazas and decks (not drawn by decks.js); the 4 m ground grid is lowered under them in `tools/bake_world.py`. Aerial positions are shifted (+0.85, +1.15) m onto the scan. Walk test: both upper walks, ramp and courtyard stairs work both ways, 11 wall checks at running speed hold, 86 of 88 deck runs pass (the other two run indoors). 23 of 26 path runs nearby pass; 159 and 160 meet a raised walkway 4 m up, 288 ends at Gzowski. Speed once warm: 4.6 to 6.2 ms; phone size about 4 ms.

Stadium: track and turf are one level surface (`flats` in world.json, written by `tools/bake_world.py`): `heightAt` returns it, the terrain shader is cut away under it, and `src/landmarks/stadium.js` draws it with a painted picture. The three flights of steps and 14 seat rows are walkable `own` decks and plazas. Walk test: steps, aisles, seats and a full lap work; fences, rails, press box and goals stop you, also when running. 92 of 94 deck runs pass (the other two run indoors elsewhere), 33 of 34 path runs nearby (path 35 starts above a real 4 m wall at Lady Eaton). 5 to 8 ms per frame, 2 ms at phone size. The athletics site refuses automated viewing, so its stadium photos were not seen.

Alumni House: `src/landmarks/alumni.js`; courtyard brick, sidewalk and garden path are painted in `tools/bake_paving.py`. Walk test: front door, brick courtyard, terrace, sidewalk and garden path work; 11 wall checks at running speed hold; 21 of 22 path runs nearby (path 286 ends at a Champlain door). 5 to 9 ms per frame, 2 to 4 ms at phone size. The inner courtyard is closed on all sides, as in the scan.

Mackenzie House: `src/landmarks/mackenzie.js`; walk in `tools/bake_paving.py`, porch and side-door landings (own plazas) in `tools/bake_world.py`. Walk test: both doors and the way round work, 8 wall checks at running speed hold, 8 of 8 path runs nearby. 5 to 7 ms per frame, about 2 ms at phone size.

Child Care Centre: `src/landmarks/childcare.js`; walks and yards in `tools/bake_paving.py`. Walk test: entrance, road front, garden and both yards work, 11 wall checks at running speed hold, 14 of 14 path runs nearby. 4 to 8 ms per frame; phone size checked.

Camp Kawartha: `src/landmarks/kawartha.js`; gravel drive in `tools/bake_paving.py`, its mown verges in `src/ground.js` (paths outside mown grass are drawn as dirt). Walk test: drive, porch, right round the building, yard and seats work, 11 wall checks at running speed hold. 5 to 10 ms per frame at eye level, 2 to 3 ms at phone size. From 22 m up behind the yard, looking over the whole campus, 11 ms: the same with the model switched off, so the cost is the forest and campus.

Rowing Club: `src/landmarks/rowing.js`; docks and river wall are walkable platforms in `tools/bake_world.py`, which also moves the map's shoreline out to the real bank (tucked under the dock edges, or a sliver of water blocks the step); apron, track and lot in `tools/bake_paving.py`; boat lawn in `src/ground.js`. Walk test: apron, track, lot, right round the building, river wall and all five docks work both ways; 13 wall and boat checks at running speed hold, and the water's edge stops you at the river wall, launching dock and first finger dock. 5 to 9 ms per frame, 2 to 4 ms at phone size.

Archaeological Research Centre: `src/landmarks/archaeology.js`; court and path in `tools/bake_paving.py`. Walk test: path, entrance court and right round the building work both ways, 14 checks at running speed hold, all 5 mapped paths nearby work both ways. 6 to 8 ms per frame, 2 to 6 ms at phone size.

Environmental Sciences walk test: brick promenade, new north stairs and walkway, terrace, and the ground under the south walkway all work, both ways where tested. 84 of 86 deck runs pass; the others run into the Gzowski lounge and out of the porch, which are indoors. Paths 158 to 160 start under or on the raised walkways, above a 4 m drop. Speed at 1280x800 once warm: 4.4 to 7.0 ms; phone size about 2 ms. The ground under the walkways is lowered in `tools/bake_world.py`.

Trent describes this building as a dragon: head and flames at the plaza, wings, and a staircase inside as its ribcage. A candidate for the Trent-only touch.
Walkway heights (`tools/bake_world.py`): one that never rises 2 m above the ground is laid on it, and one that jumps up a storey is passing under a roof, so it stays low. The scan also took the Bell Tower and pergola for trees; a landmark can set `building.clear` to remove such trees.
`src/landmarks/blocks.js` turns rectangles with heights into merged walls, roofs and collision outlines: use it for other stepped buildings.

Power House: `src/landmarks/powerhouse.js` works in metres across (u, upstream) and along (v, south) the dam. `tools/bake_world.py` drops the ground under it, moves the river edges tight against it, and adds the walkable deck, dam, yard and apron. The real site is restricted; in the game two gaps in the fence are open so the dam can be crossed. Walk tests: apron, intake deck and dam both ways, 15 running stops at walls, rails, open water and fences. 7 to 10 ms on the laptop, 1 to 8 ms at phone size.
Rotary Greenway Trail bridge: its deck was about 0.8 m too high (the 1 m surface caught the railings) and its west end stopped short of the bank. Now set from the raw scan, bank to bank, walked both ways.

Forensics Crime Scene Facility: `src/landmarks/forensics.js`. Walk tests: front door, parking, garage and a loop round the building both ways, 11 running stops, 7 mapped paths both ways. 5 to 10 ms on the laptop, 2 to 4 ms at phone size. The training court is fenced on every side, so it is seen from above only.

## Title, map and place names
- One typeface (Vollkorn, from Google Fonts), one paper colour, one ink, one rust button colour. Colours are at the top of the styles in `index.html`; the map's own colours are at the top of `src/map.js`.
- `src/title.js`: title screen over a slow flyover of six places (`STOPS`). It holds still for people who ask their device for less motion.
- `src/map.js`: the campus painted once, then used for the turning minimap (you in the middle, facing up) and the full map (M, or tap the minimap; drag, scroll or pinch; Esc closes). Walking pauses while it is open.
- `src/places.js`: the 28 place names and which bank they are on. A banner greets you at each place, not again for 90 seconds; the label under the minimap always says where you are. Blackburn Hall and the Athletics Centre are on the West Bank (checked against the river).
- `?play` on the address skips the title while testing. Font and three.js still load from the web: bundle both before launch.

## Street View pass (December 25, 2026)
Every building and area on the list was compared with Google Street View from the same camera spots, by eye only: no Google image or data is in the game. Most of its imagery is from July 2011; Nassau Mills Road, West Bank Drive, Child Care and the west side of Chemical Sciences are from August 2024. The Student Centre and the Forensics facility are newer than the imagery (checked again: the views by the Student Centre's lot are from July 2011, before it was built), Camp Kawartha's building is out of sight of the road, and the Power House was not checked.
- **Rebuilt from it:** Archaeology (squared-log wings, grey-green boards), Gzowski's road side (white tower, glass joint, blank low wing, open ground floor), Blackburn Hall (`blackburn.js`, was a plain block), the brick house by the Rowing Club, Otonabee hall's south and north-east ends with the retaining wall, Science's north and east windows, the lot side of Environmental Sciences, the Athletics Centre's north entrance, Mackenzie House's additions, Alumni House's garage doors, Lady Eaton's blank west end and footbridge pier.
- **Campus-wide:** yellow road centre lines (`buildRoadLines`), pines where Street View shows them (`PINES` in `trees.js`), greyer concrete and paths.
- **Still guessed:** walls Street View cannot see, Blackburn's inner sides, and which parts changed after 2011. Not done: the Athletics Centre's south plaza.

## Lines, lamps and Bata's ledges (December 25, 2026)
- **Data:** `src/landmarks/marks-data.js` holds the stall lines, road edge lines and lamps, traced from the aerial view (reference only) and the 2025 LiDAR. It was produced by one-off scripts, so edit it by hand.
- **Stalls and road lines** (`buildRoadLines` in `blackburn.js`): stalls are yellow, white at the east end of the visitor lot. Lines hidden under parked cars continue the row's spacing. White edge lines only where the aerial view shows them; they follow the paved edge and stop at junctions and lots.
- **Lamps** (`lamps.js`): curled globe lamps on roads and paths, taller single or twin lights in lots. Each has a small solid, and trees the scan mistook for them are cleared. Lamps that belong to a building stay in that building's file.
- **Bata's ledges** (`court.js`, `tools/widesteps.py`): one continuous wall line round the big stairs, walkway, ramp and diagonal steps, from ClassFind photos and the LiDAR.
- **Symbols, stripes, arrows:** `HATCHES`, `SYMBOLS`, `ARROWS` and `BARS` in `marks-data.js`, read by hand off the aerial view (23 accessible stalls, 36 striped areas, 14 arrows, 5 stop lines). Stripe angle and spacing inside each area are generic, and which way a symbol faces follows its stall. Paint hidden by cars or trees is missing.
- **Bata's passage:** replaced on December 27, see below.
- **Raised floors are solid from the side:** `under()` in `decks.js`. `player.js` tests it at the height of the ground you would step onto, not your current height, or you can climb a slope into a floor. Low walls count too. Any new drawn floor above the terrain needs an `own_plazas` entry in `bake_world.py`, or feet sink through it.
- **Distances:** all 45 buildings over 70 m2 were compared with the 2025 LiDAR surface by sliding one over the other in 0.5 m steps (33 fit within 1 m; the other 12 were checked by eye on the aerial view, and one, the shed `l286_-66`, was turned about 40 degrees and is fixed).
- **Guessed:** which way some lamps lean, and lamps hidden under trees may be missing.

## Bata's entrances, open walkway and fences (December 27, 2026)
- **Sources (looked at only):** Google's own Street View here is from July 2011. Newer visitor 360 photos: upper plaza May 2016, Faryon Bridge October 2016, lower plaza July 2018. Nothing newer found near Bata.
- **Walkway** (`walkway()` in `court.js`): a deck at 7.42 on two rows of columns 3.4 m apart, open below. One flight runs from the lower plaza (5.42) to a landing at 2.5, then three low steps and a brick ramp to the street.
- **Upper landing:** flat at 7.42 with an open space under it. The 2025 scan shows it about 1 m lower and rough, probably mid-repair; the photos, the aerial view and the walls beside it agree on 7.42.
- **Fences:** plaza rails inside a plaza's `nb` boxes (set in `bake_world.py`) are skipped by `decks.js`; `court.js` draws the concrete parapets and the black picket fence there. Handrails run the full length of each flight.
- **Doors** (`bata.js`): the plaza corner, the walkway's south end, and the south-west entrance with steps and a ramp. The campus store front is in `court.js`.
- **Guessed:** door sizes, the ramp's length, the closed room under the landing, the store's side walls, the colours of the plaques.
- **Known:** one mapped path stops at (-75.1, 74) because the map line runs through a real column; you walk round it.

## Champlain's passages and Lady Eaton's terrace and doors (December 27, 2026)
- **Sources (looked at only):** ClassFind's photos, placed by the order they appear in each room's directions; Google Street View of Lady Eaton's plaza (July 2011); the aerial view; the 2025 scan for heights and gaps.
- **Position fix:** Champlain's south college and low wing stood 1 m too far south. Sliding the model over the scan gave the best fit at 1 m north (the north college already fitted).
- **Champlain passages** (`NORTH_CUTS`, `SOUTH_CUTS` in `champlain.js`; `blocks(rects, cuts)` opens the collision outline): I/J alley under the tower to the walled court; K/L, a dead end with a door; the lawn path to the north quad; the south-east corner to the south quad. Ceiling 3.75.
- **Champlain doors:** in each passage, the Great Hall's double doors on four steps, raised beds by the south quad's west door.
- **Lady Eaton** (`widesteps.py`, `eaton.js`): brick terrace at 4.93 and 5.37 above the parking lot, stair from the lot, five wide steps to the entrance plaza (6.29), concrete parapets, planters, main entrance doors, a door at each covered walk, brick under the walks, slabs across the quad.
- **Guessed:** the inside route of the lawn and south-east passages (both ends are known), door sizes, sign panels (left blank), planter outlines, exact slab positions, which wall edge holds each wing door.
- **Not added:** the entrance to seminar room M2 (ClassFind's champlain14; place not found), the small canopied door by the stairs beside the Great Hall, the short ramp beside Lady Eaton's wide steps.

## Otonabee's entrances, north plaza and paths (December 27, 2026)
- **Sources (looked at only):** ClassFind's photos, Google Street View (July 2011), the aerial view for edges, the 2025 scan for heights.
- **Position fix:** the hall's south wing and the block beside it stood 1 m too far south (map outline); moved to the scan's wall line. One Science Complex corner by the landing moved back 2 m.
- **West:** main doors, sloping concrete apron (6.7 to 7.4), curved cedar planter, stepped planters, smaller door at the garden walk.
- **North:** glazed entrance in the link beside Wenjack (`wenjack.js`), brick plaza, sloping concrete vent, steps and a door at the Science Complex, gable windows. The map's grass circle was wrong: it is one paved lot with six accessible stalls and striped areas. Science sidewalk moved up to 5 m onto its real line.
- **South:** gable windows, glass bay with a door, bicycle racks, retaining wall, two steps and the wing's blue door, walled stairwell (closed off).
- **Residences:** two walks from the sidewalk, brick patio at the entrance, asphalt path along the south row, walls round the sunken court.
- **Guessed:** door sizes, the door in the south glass bay, the Science landing's door, plant positions, which way the accessible symbols face, the sign (left blank).
- **Not added:** the fenced yard by the residences in Street View 2011 (not sure it is still there), the stairwell's steps and roof.
- **Tests:** 18 of 18 routes both ways, walking and running; every mapped path near the college; 280 mapped paths across campus finish, 7 stop, none near Otonabee. No spot drops you under the ground. 7 to 10 ms per frame on the laptop, 3 to 4 ms at phone size.

## Finer look and students (December 30, 2026)

**Asked for:** procedural noise, normal and roughness maps, ambient occlusion, HDRI sky, soft shadows, planar reflections, subsurface scattering, particles, volumetric light, sprint motion blur, and students to talk to. The cel-shaded split between sun and shade stays; the new detail sits on top of it.

- **Surface detail** (`surface.js`): four seamless noise tiles made on the graphics card at start-up (grain, soil, ripples, fibres), each holding a normal map, height and roughness. No image files.
- **Occlusion:** a campus-wide map drawn from the scanned trees and building outlines darkens ground under crowns and beside walls. Computers also get screen-space occlusion in corners.
- **Sky light** (`sky.js`): the game's own painted sky rendered as an HDR light probe. It is not a photographed HDRI. It tints the shade and feeds reflections.
- **Shadows** (`look.js`, `shadow.js`): soft with distance; the blur is wider than real life, on purpose. Grass and phones use a simpler version. People's shadows are worked out from their shape.
- **Reflections** (`reflect.js`): true mirrors for the nearest stretch of water and the nearest large wall of glass; everything else reflects the sky probe. Phones mirror water only.
- **Light through leaves, grass and skin:** approximations, not full subsurface scattering.
- **After the scene** (`post.js`): occlusion, sunbeams marched through the shadow map, sprint blur (your character stays sharp; off when the system asks for reduced motion).
- **Particles** (`particles.js`): falling leaves only where trees were scanned, dust in sunbeams, leaves kicked up when sprinting.
- **Students** (`crowd.js`, `students.js`, `talk.js`): 30 walkers on the mapped paths near you (12 on phones) and 11 who stand and talk. All names and lines are invented; edit them in `students.js`.
- **Speed:** about 12 to 17 ms per frame at 1280 x 847 on a laptop in Low Power Mode (the old look: 4 to 10 ms), 7 to 8 ms at phone size. If frames run slow the game lowers sharpness, then effects, and puts them back if that does not help.

## Building materials and wear (December 30, 2026)

**Asked for:** layered PBR maps on the buildings (albedo, normal, roughness, height), no visible tiling, localized wear and decals, clean architectural scale, and loading the player does not notice.

- **Maps** (`materials.js`): nine materials drawn on the graphics card, no image files: smooth concrete, rubble-aggregate concrete, board-marked concrete, brick (20 x 6.7 cm), wood, metal, roof gravel, concrete block (40 x 20 cm) and shingles. Each has colour, height, normal, roughness and crevice shading. Colour is relative: every wall keeps its own researched colour.
- **Which wall gets what** (`landmarks/kit.js`, `madeOf`): from the surface kind the model already had, then a list of its colours. Ordinary buildings (`buildings.js`) are assigned concrete, block, boards or wood by building id, which is a guess.
- **No visible repeats** (`look.js`, `WALL`): the pattern shifts by whole bricks or blocks between patches, over slow tone changes tens of metres wide.
- **Wear, all invented, not surveyed:** rain streaks below edges and sills, dirt and damp at the ground, moss on shaded walls, bleached wood, puddle marks on flat roofs, and one-off cracks, repairs, rust runs and lichen. Fixed by position, so they stay put.
- **Up close:** joints and stones recede within 14 m (computers only). Beyond 42 m walls skip the normal map, faded in from 26 m.
- **Loading:** a small copy is ready before the first frame; the sharp one (1024, phones 512) is drawn one strip a frame, then faded in over 3 seconds. Frame times did not change while this ran.
- **Tests:** 47 landmarks build; 280 mapped paths finish and 46 stop, same as before. Timed back to back with the old version in Low Power Mode: 19.8 against 18.7 ms on average over five spots. Phone size 6 to 9 ms. Not tried on a real phone.

## Ground, grass, trees and speed (December 30, 2026)

- **Ground:** `materials.js` has four more procedural layers: turf (10), fallen leaves in true colour (11), asphalt (12) and bark (13). `terrain.js` uses them with the existing brick, concrete and gravel. Soil shows along path edges, dirt gathers on path edges, and real leaf shapes lie under the crowns within 45 m. `TURF` in `look.js` tints the lawn and the blades alike, so they match.
- **Grass:** `grass.js` lays 5.5 m patches around the walker. Patches off screen or with no grass are not drawn. Close patches (15 m) add finer, curved blades; far tufts thin out and widen. Shade is worked out at each root.
- **Trees:** `settle()` in `trees.js` lifts a crown until its low branches clear the slope or raised floor under it. The treetop stays at its measured height. The few that still cannot clear are drawn narrower. Eleven scan points with no height are dropped. The same test covers stairs, plazas and walkways up to the treetop: a tree whose trunk or crown would cut through one is moved up to 4 m to open ground (`place()`), and trees in low raised beds stand on the bed. Trees have three levels: full (40 m), middle (170 m) and simple.
- **Faryon Bridge:** the parapets are the deck's grey. This was the user's request, not a measurement.
- **Speed:** opaque things are drawn nearest first, mirrors off screen are not redrawn, static groups skip their matrix updates, the ground is not worked out under the river, and open sun needs one shadow read. The game is limited by pixels, not triangles. Tried and dropped: a coarse summary of the shadow map (no reliable gain).
- **Timing:** `bench()` misleads in Low Power Mode, because the graphics chip slows down between synced frames. Time runs of 40 frames with one sync at the end, and alternate the versions.
- The grass, leaf, asphalt and bark patterns are invented. Only positions and tree heights are measured.
- **Ground under floors:** `makeHeightField` presses the 4 m ground grid down (65 cm at most per step) where it broke up through a plaza laid over it. Steps and floors mostly set into a slope are left alone.

## Rowing race and passport (December 31, 2026)
- **Start:** talk to Wren (invented) by the Rowing Club's launching dock at (-164, 592). Crossed oars mark the spot on both maps, and you can click them to go there.
- **Course** (`race.js`): 500 m down the middle of the river, from just downstream of the club to 55 m short of the origin, before Faryon Bridge. The river's line comes from the map; lanes, buoys and flags are made up.
- **Rowing:** Space only (the Row button or right half of the screen on phones). Press as the marker reaches the green, which jumps to a new spot after every stroke, at the user's request. Thrust does not depend on where it lands, so luck does not decide a race. Perfect is within 0.13 s, good within 0.3 s, too soon nearly stops the boat, so mashing loses. The boat follows three quarters of each bend by itself.
- **Balance** (simulated rowers): near-perfect about 1:25, average about 1:38. Crews: learn-to-row about 1:57, club about 1:40, varsity about 1:28. Change `LEVEL` to tune.
- **Online** (`net.js`): through the game's own relay (see Online play). Up to 4 boats, club crew fills empty lanes. Twelve public rooms, or a private one by link (`?row=code`). The first in hands out lanes; if they leave the lobby, the next takes over. Names come from a fixed list.
- **Passport** (`passport.js`): one stamp per named place, four deeds, and the mascots below. All 29 places earn a golden toque and scarf. Stamps and the best time live in the browser's own storage.

## Mascot hunt (December 31, 2026)
- **Asked for:** six college mascots hiding on campus, hints from the people you meet, something fun to say when found, and Finn the Fox as an unannounced extra.
- **Who and where** (`mascots.js`, `MASCOTS`): Ottie under the Bata end of Faryon Bridge, BAMM in the woods south of Gzowski, Dr. Toad by the Environmental Sciences glasshouse, the Happy Box behind the Archaeology Centre, Tucker in the raised garden by Alumni House, Pax on the top row of the grandstand, Finn behind the Power House. All spots are invented and reachable on foot.
- **Looks:** original low-poly shapes after photos on Trent's college pages. No crests, logos or imported images. Dr. Toad's cap and Tucker's acorn are additions.
- **Hints:** each named student knows one mascot (`HINTS`), with a clearer second answer (`CLEAR`). Once theirs is found, and for passers-by, it is a random one still hiding (`VAGUE`). Nobody ever mentions Finn.
- **Lines** are written for the game, not quotes. A few use facts from the college pages (majors, BAMM's arrival in 2004).
- **Passport:** six more stamps, 39 in all. All six earn Pax's crown. Finn is not counted and only gets a card once found.
- They are guests in `crowd.js`, so turning, talking and bumping work as for students; `mascots.js` draws them, and only within 150 m (90 m on phones).

## Map travel and key labels (December 31, 2026)
- **Asked for:** [P] beside Passport and [M] beside the map on laptops, and clicking a building on the map to go there.
- Every named place has a `go` spot and a `look` direction in `places.js`, picked from ground that can be walked to from the bridge, then checked by eye. Grey unnamed buildings are not clickable.
- Arriving counts as a visit, so the passport stamps it if the spot is within the place's usual 12 m.

## Bridge sides, rowing momentum and light (December 31, 2026)
- **Bridge sides:** `hem()` in `decks.js` keeps your middle 0.56 m inside Faryon Bridge's edge, so shoulders and backpack clear the parapet. `railed()` keeps the camera inside the walls or above them. Faryon Bridge only.
- **Momentum** (`race.js`, `TEMPO`), tuned at the user's request: each perfect stroke adds 15% of the starting speed to the marker, up to 2.5 times (10 in a row). A good stroke holds the speed; early or late resets it. The green is slightly tighter in time as you speed up, and the boat gets up to 20% more push. Simulated: near-perfect about 1:18 to 1:27, average about 1:34 to 1:41, which replaces the balance times above.
- **Splashes** (`createSpray` in `boat.js`): drops from blades and bow, one draw call.
- **Race blur** (`post.js`): grows with boat speed and momentum; your boat stays sharp. Off when the system asks for reduced motion.
- **Sunbeams:** strongest where light breaks through shade, a thin veil over open ground, so the sky stays blue. `uShaft` sets the strength.
- **Colour grading** (`grade()` in `post.js`): warmer light, cooler shade, richer muted colours, soft contrast, faint vignette. `uGrade` 0 turns it off. Skipped, like all of `post.js`, at quality 0.
- **Cost:** old and new `post.js` alternated in the same scene, on mains power: within 0.3 ms per frame at 2000 x 1250 and at phone size.

## Late for Class

- **Where:** Remy (invented) stands mid-bridge on the left as you walk toward Bata. Talking to them opens a game; everyone else on campus gets an invitation (Y / N or tap). Joining teleports you to the brick plaza between Bata and Champlain.
- **Course of a game** (`src/campus.js`, `src/late.js`): 20 s wait, building named, 5 s countdown with everyone held still, then race by any path. Finish is within 6 m of the walls or 4 m of the door. 15 buildings, 200 to 620 m on foot, all checked reachable. No map teleporting or flying during a race. Ends after 180 s, or 60 s after the first arrival.
- **Computer runners** fill up to four. They follow a real walking route (`src/nav.js`) at about 6.3 to 7.8 m/s.
- **Punch:** E or R, or the Punch button. Reach 2.2 m, in front only. 0.3 s stun with recoil and stars, then 1.2 s when you cannot be hit again.
- **Reward:** the winner gets 60 s of flight, counted only in the air. 16 m/s, 34 with Shift, ceiling about 110 m. You can land on roofs.
- **Network:** through the relay (see Online play), 24 to a campus. One visitor's browser keeps the game; if it leaves, another takes over. A runner who drops out has 12 s to come back. With no connection the game runs with computer runners.
- **Cost:** no measurable change per frame against the version before it (5.6 to 6.8 ms at 2000 x 1250).

## Online play

- **Why:** the first version connected players' browsers directly (PeerJS), so a technical player could see others' network addresses. Now everyone talks only to a relay, at the user's request.
- **Parts:** `server/room.js` (the rules of a room), `server/worker.js` (Cloudflare), `tools/relay.py` (the same rules for playing locally, used by `serve.py`), `src/line.js` (the browser's side). Change `room.js` and `relay.py` together: a scripted conversation through both gave identical output.
- **What it does:** passes messages, batches positions about 11 times a second, picks a host who has the game on screen, limits message size and rate, refuses other websites. It stores nothing and never tells a player anything about another except a random number.
- **Who still sees addresses:** Cloudflare, as any web host does, and unpkg, which serves three.js.
- **Dropouts:** browsers retry after 1, 2, 4 s and so on. A race survives a server restart. A hidden tab leaves after 5 minutes.
- **Free plan, read December 31, 2026:** 100,000 requests a day, with 20 incoming messages counted as one, and 13,000 GB-s a day of open rooms. That is roughly 60 hours of moving players a day, and about 28 room-hours. After that online play stops until 00:00 UTC. The arithmetic is an estimate, not measured on Cloudflare.
