# Open City Sandbox

Browser-rendered 3D open-world prototype for this exe.dev VM.

The VM only serves static files. Rendering happens in the browser through WebGL, so it works without a server GPU.

## Tech

- Three.js: browser 3D rendering.
- cannon-es: rigid-body physics and collision.
- Plain HTML/CSS/JS: no Node install or build step.
- Python HTTP server: local static hosting.

## Run

```bash
python3 -m http.server 8080 --bind 0.0.0.0
```

Open the exe.dev HTTPS URL for this VM, or locally open:

```text
http://localhost:8080
```

## Controls

- `WASD` or arrow keys: drive/fly.
- `Shift`: boost in car.
- `Space`: handbrake in car.
- `Space` / `Shift`: climb/descend in helicopter or plane.
- `1`: car.
- `2`: helicopter.
- `3`: plane.
- `4`: on foot.
- `R`: start the checkpoint race.
- `T`: start the courier pickup/dropoff mission.
- `J` or mouse click: fire.
- `B`: buy ammunition when near the sporting range counter.
- `G`: buy fuel when near a service-station pump.
- `F`: trigger a test incident for police response.

## Current Slice

- Generated city grid with roads, raised lane reflectors, directional lane arrows, potholes/asphalt cracks/repair patches, intersection stop bars, curb ramps, tactile crossing pads, pedestrian crossing signals/live countdown displays, signal-aware crosswalk waiting pads/push buttons/crossing crowd, overhead street-name signs, readable speed-limit/one-way/no-parking regulatory signs, road wear, drains, manholes, sidewalks, windowed buildings, facade trim/entrances/fire escapes/balconies/AC units, rooftop mechanical details, storefronts with neon signage/display windows, visible shop interior displays, checkout counters/register screens/card readers/price tags, awnings, outdoor cafe tables/chairs/umbrellas/menu boards/planters, sidewalk vendor cart with readable menu/food display/awning, bus shelters with readable route maps and waiting rider queue/luggage plus staged buses with open boarding doors, stepwell, handrails, farebox, and tap reader, bike racks with parked bicycles, benches, detailed collidable hydrants with staged impact water geysers/droplets/puddle, bins, mailboxes, cones, parking meters with readable paid/expired displays and citation tickets, alley clutter with graffiti/dumpster/trash bags/cardboard/steam grates, wind-blown newspapers/flyers/leaves, active roadwork scene with steel plates/barricades/warning lights/cones/lane-closed notice/hardhat crew/animated jackhammer and shovel/dust puffs, detailed roadside service garage with readable fuel price and pump displays plus cash fuel purchase, convenience-store ice freezer/product rack/propane cage, air/vac machines, hoses, squeegee bucket, and towel rack, ER entrance with ambulance-only loading bay/gurney/oxygen bottles/bollards/pulsing beacons, fire station with readable bay signage/garage doors/keep-clear apron/hose rack/lockers, bank branch with readable ATM signage/screens, night-drop box, teller window, security cameras/lights, armored cash truck, queue ropes, cash cart, and parking markings, roadside motel with readable room numbers/vacancy signage/office/pool rules/balcony rail/vending/laundry/guest parking/parked cars, public park with readable park/rules/trail-map signs, basketball court/hoops, skate ramps/rail, animated fountain, benches, picnic tables, lamps, bins, and trees, storm-drain flood channel with culvert grates/pipes, warning/outfall signs, chain-link fencing, ladders, shallow animated water, maintenance truck, cones, and sandbags, auto impound yard with readable release/fee/gate signage, tow truck, wrecked tagged cars, tire stacks, plate rack, hold-lane markings, cones, and perimeter fencing, sporting range/weapon shop with readable safety signage, display cases, wall racks, rental counter, ammo/safety crates, target lanes, animated target lights, pylon sign, parking markings, and collisions, police precinct with readable sally-port signage/booking entrance/evidence table/police-only apron/parked cruiser, city hall civic plaza with readable directory/notice board/flags/fountain/access ramp/security bollards, residential block with houses/driveways/garages/address plaques/mailboxes/bins/fences/hedges/parked driveway cars, industrial loading yard with warehouse bays/trailer/containers/forklift/pallets/barrels/fence/lights/hazard markings, freight rail spur with rails/ties/crossing signals/animated lowering gate arms/bells/readable warning panels/gate-tip lamps/boxcar/tanker/switch stand/speed sign, beachfront boardwalk with lifeguard tower/kiosk/rules sign/umbrellas/chairs/towels/surfboards/volleyball net/shower/flags/swim buoys, detailed airport runway numbers/taxiway signs/helipad props/rotating beacon/approach lights, airplane/helicopter navigation/strobe lights, marina docks/cleats/bollards/mooring ropes/boats/buoys, boats with navigation lights, animated boat wakes/waterfront ripples/shoreline foam, forested hills, mountain rocks/trails/guardrails/trail markers, layered mountain faces, snow caps, bridge, tower, palms, signs, readable lit billboards with border bulbs, neon nightlife venue with marquee/queue/bouncer props, streetlights, and moving clouds.
- Drivable car with boost, handbrake, tire smoke, skid marks, camera impact, body roll/pitch feedback, opening side doors on exit, night headlight beams, brake/reverse/turn lights, front/side/rear indicator meshes, crash-state hazard lights, rainy tire spray, rain-active windshield wipers, driver/dashboard/steering wheel/readable speed/fuel gauge needles/readable plate/mirror/tailpipe/spoked steering rim/hub/motion-blur wheel detail meshes, idle exhaust puffs, collision spark/debris bursts, visible damage marks, crumpled bumper/headlight/glass damage details, deployed airbags, glass/lens/body crash debris, crash warning triangles/flares, critical engine fire/glow, fluid leak puddles, damage smoke, and physics collision against buildings, ramps, seawall, pedestrians, traffic, and police cars.
- Helicopter and plane modes with skids, rotor blur, rotor downwash dust, police searchlight footprint with red/blue pursuit beacons, propeller, wingtip wake vapor, windows, gear, and landing lights.
- On-foot player mode.
- Visible player weapon model plus on-foot camera view model with finite ammunition, cash-based range restock, sanctioned range target hits, recoil feedback, ejected brass casings, hitscan firing, tracer, muzzle flash, persistent bullet impact marks, and non-graphic target reaction.
- Ambient traffic vehicles with car/van/taxi/bus/ambulance/fire-engine variants, working traffic lights, brake-light feedback while stopped, and blinking turn indicators during staged/AI turns.
- Parked street vehicles with collision.
- Cash, repair, and nitro pickups.
- Garage repair/refill zone.
- Pedestrians with varied clothing, backpacks, phones/headphones, rain umbrellas, animated limbs, panic sprint/raised-arm flee reactions, collision reactions, deterministic vehicle-impact verification, sidewalk/crosswalk walking behavior, and a signal-aware crosswalk showcase with stopped traffic.
- Wanted level, police pursuit with readable police livery/unit markings, push bars, pulsing cruiser searchlight beams/ground pools, pulsing red/blue rooftop glow, wet-road siren reflections, physical cruiser-contact fines/vehicle damage/sparks/debris, cash penalties, and cash rewards.
- High wanted levels can spawn staffed police roadblocks with officer stop-paddle props, police cruiser blockade props, portable floodlights/light pools, readable stop/detour boards, caution tape, barriers, pulsing flares, and functional spike strips that shred tires, slow the car, damage vehicle health, and throw sparks/rubber debris.
- High wanted levels deploy a police helicopter with a visible searchlight, navigation lights, and flashing red/blue pursuit beacons.
- Wanted heat screen pulse when police are alerted.
- Time-of-day clock with dynamic lighting/fog changes and a night moon/star layer.
- Night mode includes visible streetlight glow pools.
- Rain/storm weather with wet-road material changes, reflective road sheen patches, falling rain, road splash rings, pedestrian umbrellas, tire spray, visible road puddles, branching lightning bolts, and brief storm-flash lighting.
- Timed checkpoint race mission with animated checkpoint beam/arrow, race flag props, physical checkpoint gantry/timing board, and completion/best-time tracking.
- Courier mission with pickup/dropoff route and physical package/scanner marker props.
- Story mission with contact/stash marker props, briefing dialogue panel, stash recovery, wanted escalation, escape objective, and payout.
- In-world route guidance line and pulsing ground chevrons for active objectives.
- HUD with wanted stars, road-grid radar, mission status, speed, cash, ammunition, health, nitro, fuel, and vehicle state.
- Browser smoke test hooks and screenshot-based verification.

## Verify

Install browser test dependencies once:

```bash
python3 -m venv .venv
.venv/bin/pip install --upgrade pip playwright
.venv/bin/python -m playwright install chromium
```

Run the smoke test while the server is active:

```bash
.venv/bin/python tools/browser_smoke.py http://127.0.0.1:8080/ cycle-163 hydrant
```

The smoke test opens the game in headless Chromium, runs in-page game checks, verifies the WebGL canvas is nonblank, and writes:

```text
artifacts/cycle-163-browser-smoke-report.json
artifacts/cycle-163-smoke.png
```

It also runs a deterministic deep gameplay check that collects a cash pickup and completes the courier mission.

The focused hydrant shot also samples WebGL pixels inside the geyser area and saves the live game-canvas buffer so the screenshot reflects the rendered water plume.

Each run also appends screenshot/report metadata to:

```text
artifacts/cycle-manifest.json
```

This is a browser-first technical slice, not a finished game engine.
