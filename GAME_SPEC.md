# Open City Sandbox Spec

## Product Line

Build an original browser-rendered 3D open-world crime/action sandbox. Do not copy names, maps, characters, UI, brands, mission text, audio, or assets from any existing commercial game.

## Runtime Target

- Client: modern desktop/mobile browser with WebGL 2.
- Host: exe.dev VM serving static files over HTTP/HTTPS.
- Rendering: client browser GPU.
- Server GPU requirement: none.
- Build step: none for the first vertical slice.

## Engine Choice

- Rendering: Three.js.
- Physics: cannon-es.
- Language: JavaScript for the first slice, TypeScript later if the project grows.
- Asset pipeline: procedural geometry first, glTF later.

## Core Systems

### WORLD-001: City

The world contains a navigable city with roads, sidewalks, buildings, waterfront, airport, hills, and mountains.

Acceptance:
- Player can drive through a road grid.
- Buildings are visible and block the car.
- Buildings include entrances, trim, balconies, AC units, and fire-escape style facade details.
- Terrain landmarks are visible from normal driving distance, with forested hills, rock outcrops, dirt trails, guardrail details, trail marker posts/signage, layered mountain faces, and snow caps.
- Waterfront includes marina docks with cleats, bollards, mooring ropes, moored boats with navigation lights, boat wake details, bobbing buoys, animated water ripples, shoreline foam, and seawall collision.
- Waterfront includes a beachfront boardwalk area with lifeguard tower, kiosk, beach rules sign, umbrellas, lounge chairs, towels, surfboard rack, volleyball net, shower, warning flags, swim buoys, and collision on larger structures.
- Streets include crosswalks, directional lane-arrow markings, stop bars, curb ramps, tactile crossing pads, pedestrian crossing signals/live countdown displays, signal-aware crosswalk waiting pads/push buttons/crossing crowds, overhead street-name signs, streetlights, palms/signage, moving traffic, animated sky/clouds, and landmark silhouettes.
- City landmark signage includes readable lit billboards with original ad copy, support posts, and border bulbs.
- Nightlife blocks include a readable neon venue marquee, entrance doors, queue ropes, waiting patrons, bouncer/ID check, posters, speakers, and light beams.
- Intersections include visible traffic signals.
- Traffic vehicles show brake-light feedback when stopped at signals or paused near intersections, and use blinking indicators around staged/AI turns.
- Airport areas include runway threshold markings, readable runway numbers, taxiway signs, edge lights, approach light masts, threshold lights, a rotating beacon tower, helipad markings, windsock, fuel tanks, service carts, and airplane/helicopter navigation/strobe lights.
- Street level includes storefronts, neon signage/display windows, visible shop interior displays, checkout counters with register screens/card readers/receipts/price tags, awnings, outdoor cafe tables/chairs/umbrellas/menu boards/planters, and parked vehicles with collision.
- Street level includes a roadside service station with canopy, pumps, readable price/pump displays, nozzle handles, signage, paid cash fuel refill, convenience-store ice freezer/product rack/crates/propane cage, air/vac car-care machines, hoses, pressure display, squeegee bucket, towel rack, service lift, tool chest, tire stacks, oil drums, floor stain, and collision.
- Street level includes a hospital ER entrance with readable emergency signage, ambulance-only bay markings, gurney, oxygen bottles, bollards, canopy lights, and pulsing emergency beacons.
- Street level includes a fire station with readable station signage, numbered garage bay doors, keep-clear apron markings, hose rack, turnout lockers, lamps, flag, and collision.
- Street level includes a bank branch with readable bank/ATM signage, ATM screens/keypads/card slots, lobby hours, night-drop box, teller/cash desk window, security cameras/lights, protective bollards, queue ropes, customer parking markings, armored cash truck, cash cart, and collision on the building, ATMs, truck, and cart.
- Street level includes a roadside motel/strip-mall style block with readable motel and vacancy signage, room numbers, exterior doors/windows, balcony railings, office window, stairs, pool with rules sign/chairs, vending/ice/laundry machines, guest parking markings, parked cars, and collision on the building, machines, sign pylon, and cars.
- Street level includes a public park with readable park/rules/trail-map signage, paths, basketball court with hoops, skate ramps/rail, animated fountain water, benches, picnic tables, lamps, trash bins, trees, and collision on signs, hoops, and skate ramps.
- Street level includes storm-drain/flood-channel infrastructure with concrete channel walls, shallow animated water, culvert pipes and grates, warning/outfall/depth signage, chain-link fencing and gate, access ladders, maintenance truck, cones, sandbags, and collision on channel walls, gate, and truck.
- Street level includes an auto impound/tow yard with readable impound/release/fee/gate signage, office trailer, tow truck with boom and hook, wrecked tagged cars, tire stacks, plate rack, hold-lane markings, cones, perimeter fencing, and collision on the office, gate, tow truck, and wrecks.
- Street level includes a sporting range/weapon shop with readable range/safety/rental signage, display cases, compact weapon props, wall racks, check-in counter, lane headers, divider stalls, target carrier cables, paper target boards, animated target lights, ammo/safety crates, pylon sign, marked parking, bollards, parked cars, and collision on the building, counter, backstop, sign pylon, and cars.
- Street level includes a police precinct with readable precinct/sally-port signage, booking entrance, police-only apron markings, evidence table props, bollards, security camera, parked marked cruiser, and collision.
- Street level includes a city hall civic plaza with readable civic signage, services directory, public notice board, steps, accessible ramp, security bollards, benches, planters, flags, animated fountain water, and collision.
- Street level includes residential blocks with individual houses, garages, address plaques, porch lights, driveways, mailboxes, trash/recycling bins, fences, hedges, yard signage, driveway parked cars, and collision.
- Street level includes an industrial loading yard with readable warehouse signage, marked loading bay doors, trailer, stacked freight containers, forklift, pallets, barrels, safety bollards, fence, yard lights, hazard markings, and collision.
- Street level includes a freight rail spur and crossing with rails, ties, ballast, road crossing pad, animated warning signals, lowering gate arms, gate-tip lamps, bell housings, readable train warning panels, crossbuck signage, boxcar, tanker car, switch stand, rail speed sign, and collision on rail cars.
- Street level includes bus shelters with readable route maps and waiting rider queues with phones, bags, and luggage, staged boarding buses with open doors, stepwell, handrails, farebox, and tap reader, sidewalk vendor carts with menus and food displays, bike racks with parked bicycles, benches, detailed collidable hydrants with impact-triggered geyser/droplet/puddle effects, bins, mailboxes, parking meters with readable paid/expired status displays and citation tickets, graffiti walls, dumpsters, trash bags, cardboard boxes, steam grates, wind-blown newspapers/flyers/leaves, speed-limit/one-way/no-parking regulatory signs, and cones; larger props have collision.
- Roads include a roadwork scene with steel plates, barricades, warning lights, cones, readable lane-closed notice, hardhat crew workers, animated jackhammer/shovel tools, dust puffs, and collision on larger pieces.
- Roads include surface wear, potholes, branching asphalt cracks, repair patches, raised reflectors/cat's-eye markers, drains, manholes, and sidewalk seams.
- Building rooftops include HVAC, vents, tanks, and antenna details.
- Time-of-day lighting and HUD clock update continuously.
- Night sky includes a visible moon and star layer.
- Night lighting includes streetlight glow pools and darker fog/background.
- Rain/storm weather can darken/wet roads, render reflective road sheen patches, render falling raindrops, show road splash rings, show road puddles, make pedestrians open umbrellas, render branching lightning bolts, and briefly flash storm lighting.

Test:
- Load scene.
- Assert at least 40 building blockers exist.
- Assert at least 100 street/landmark/detail objects exist.
- Focus the bank shot and assert at least 150 bank detail objects exist with no active route chevrons.
- Focus the motel shot and assert at least 150 motel detail objects exist with no active route chevrons.
- Focus the park shot and assert at least 130 park detail objects exist with no active route chevrons.
- Focus the storm-drain shot and assert at least 150 drain detail objects exist with no active route chevrons.
- Focus the storm weather shot and assert rain, wet-road reflections, visible lightning detail, a live lightning bolt, and no active route chevrons.
- Focus the billboard shot and assert readable billboard count, lit detail objects, and no active route chevrons.
- Focus the nightlife shot and assert venue detail objects and no active route chevrons.
- Focus the crosswalk shot and assert signal-aware detail, an open walk signal, live countdown displays, stopped traffic, active crossing pedestrians, and no active route chevrons.
- Focus the transit-stop shot and assert readable bus-stop detail, route map detail, staged boarding riders, open bus doors, bus stepwell/farebox detail, and no active route chevrons.
- Focus the litter shot and assert wind-blown newspaper/flyer/leaf detail, animated drift, and no active route chevrons.
- Focus the impound shot and assert at least 150 impound detail objects exist with no active route chevrons.
- Focus the weapon-range shot and assert at least 170 range detail objects exist with no active route chevrons.
- Drive into a building and assert the car does not pass fully through it.

### VEHICLE-001: Car

The player starts in a car with arcade handling and rigid-body collisions.

Acceptance:
- Car accelerates, brakes, reverses, and turns.
- Car supports boost, handbrake, tire smoke, and camera impact feedback.
- Hard braking/handbrake turns leave visible skid marks and smoke puffs.
- Car body visually rolls/pitches under steering, throttle, and braking.
- Car has brake, reverse, and turn signal visual feedback.
- Vehicle models include front, side, and rear amber indicator meshes.
- Cars create visible tire spray while moving through rain.
- Cars show headlight lamps and beams at night or in rain.
- Cars animate windshield wipers when rain is active.
- Cars include mirrors, readable license plates, dashboard/steering wheel/seat details, working speed/fuel gauge needles, steering/spinning spoked wheel rims/hubs with speed motion blur, bumpers, glass accents, door seams, tailpipes with idle exhaust puffs, and driver silhouettes.
- Player vehicle doors visibly open when exiting to on-foot mode and close when returning to vehicle mode.
- Damaged vehicles emit smoke, leak fluid puddles, flash hazard lights, shed glass/lens/body crash debris, show crash warning triangles/flares, show a critical engine fire/glow, and show damaged state with visible scrapes, cracked glass, broken headlight covers, deployed airbags, and crumpled bumper/hood details.
- High-speed collisions create visible spark and debris bursts.
- Car collides with buildings, ramps, pedestrians, and police cars.
- Speed is reflected in the HUD.

Test:
- Apply throttle for 3 seconds.
- Assert position changed by more than 15 meters.
- Drive into static box.
- Assert car is blocked or strongly slowed.
- Focus the wheel detail shot and assert player wheel trim, wheel spin, front-wheel steering angle, motion blur, and no active route chevrons.

### VEHICLE-002: Aircraft

The player can switch to helicopter and plane modes.

Acceptance:
- Helicopter can move horizontally and change altitude.
- Plane can move faster and remain airborne.
- Aircraft include visible details such as helicopter skids/rotor blur/downwash dust/navigation and strobe lights/police searchlight footprint with red/blue pursuit beacons and plane propeller/wingtip wake vapor/windows/gear/navigation and strobe lights.
- Camera follows active vehicle.

Test:
- Switch to helicopter.
- Hold climb for 2 seconds.
- Assert altitude increased.
- Switch to plane.
- Assert forward motion continues.

### PLAYER-001: On Foot

The player can leave vehicles and move through the city on foot.

Acceptance:
- Pressing `4` switches to on-foot mode.
- On-foot player moves with WASD/arrow keys.
- Camera follows the player at pedestrian scale.
- Weapon firing targets from the pedestrian position.
- Player avatar carries a visible weapon while on foot.
- On-foot aiming shows a camera-space weapon view model.
- Switching back to car restores vehicle control.

Test:
- Switch to foot mode.
- Assert player avatar is visible and HUD says On Foot.
- Switch back to car.
- Assert car control mode is restored.

### POLICE-001: Wanted And Pursuit

Crimes increase wanted level and spawn police units that chase the player.

Acceptance:
- Wanted level increases after weapon discharge or pedestrian impact.
- Police units spawn outside immediate player position.
- Police units move toward the player.
- Police contact can penalize cash.
- Police cruiser contact creates visible bumper sparks/debris, shakes the camera, reduces vehicle health, and slows the player car.
- Police vehicles include readable livery/unit markings, push bars, spotlights, and flashing pursuit light feedback with visible red/blue rooftop glow.
- Police cruiser spotlights create visible translucent searchlight beams and ground pools during wanted pursuits.
- The police precinct can be staged with a parked marked cruiser to verify law-enforcement city infrastructure.
- Police vehicles cast red/blue siren reflections on wet roads during rainy pursuits.
- Wanted heat produces visible screen-edge pulse feedback.
- High wanted levels can deploy staffed roadblocks ahead of the player with officer stop-paddle props, police cruiser blockade props, portable floodlights/light pools, readable stop/detour boards, caution tape, visible barriers, flares, and functional spike strips that damage tires, slow the car, reduce vehicle health, and throw sparks/rubber debris.
- High wanted levels deploy a police helicopter with a visible cone, ground searchlight footprint, navigation lights, and flashing red/blue pursuit beacons over the player.

Test:
- Trigger incident.
- Assert wanted level > 0.
- Wait 5 seconds.
- Assert at least one police unit exists and its distance to player decreased.

### PED-001: Pedestrians

Pedestrians wander through the city and react to collisions.

Acceptance:
- Pedestrians are visible in the city.
- Pedestrians have varied clothing, visible backpacks/phones/headphones/umbrellas, and animated arms/legs while walking.
- Most pedestrians follow sidewalk/crosswalk-style movement rather than pure random wandering.
- A staged crosswalk scene includes waiting pads, push-button poles, open walk signal state, live countdown display values, pedestrians actively crossing, and traffic stopped at the approach.
- Nearby pedestrians panic and flee with raised-arm sprint animation after staged crime/wanted incidents.
- Pedestrians collide with the player car.
- High-speed impact marks pedestrian as downed and increases wanted level.
- Browser impact scenario deterministically verifies vehicle impact state changes.

Test:
- Run focused crosswalk smoke shot and assert crosswalk pedestrians, active crossing count, open signal state, live countdown values, stopped traffic, and no route chevrons.
- Spawn pedestrian in front of car.
- Drive at target speed.
- Assert pedestrian state changes to downed.
- Assert wanted level increases.

### COMBAT-001: Fire

The player can fire a simple hitscan weapon.

Acceptance:
- Firing creates a visible tracer.
- On-foot firing shows the weapon, muzzle flash, and tracer from the weapon-hand position.
- Firing kicks the camera-space weapon with recoil feedback and ejects a visible brass casing.
- Firing consumes finite ammunition and refuses to fire when ammunition is empty.
- Firing creates persistent non-graphic bullet impact marks on nearby surfaces.
- Firing at sporting range targets creates visible target hit feedback without raising wanted level.
- Hitting a pedestrian or police unit changes its state.
- Firing raises wanted level.

Test:
- Aim at test target.
- Fire.
- Assert target receives hit event.
- Assert ammunition count decreased.
- Assert recoil and a visible spent casing are produced.
- Assert tracer appears and expires.
- Focus the range practice shot and assert a target hit is recorded, ammunition decreases, and wanted level remains zero.

### MISSION-001: Race

The player can start and complete a checkpoint race.

Acceptance:
- Race marker appears.
- Race marker has visible beam/arrow feedback.
- Race marker includes physical flag/tire props plus a checkpoint gantry with a checkered banner and timing board.
- Race HUD includes elapsed time and completion records last/best time.
- Reaching marker advances to next checkpoint.
- Completing all checkpoints pays cash reward.

Test:
- Start race.
- Teleport or drive through all checkpoints.
- Assert cash increases by reward amount.

### MISSION-002: Courier

The player can start a courier mission, collect a package, and deliver it across the city.

Acceptance:
- Courier marker appears at pickup.
- Courier marker includes a physical package/scanner prop.
- Active objective route is visible in-world with chevrons.
- Entering pickup marker switches objective to dropoff.
- Entering dropoff marker pays cash and refills nitro.

Test:
- Start courier job.
- Assert mission state is active.
- Move through pickup and dropoff.
- Assert cash reward is applied.

### MISSION-003: Story - First Heat

The player can run a short story mission with staged objectives and police heat.

Acceptance:
- Story starts at a contact marker.
- Story markers include physical contact/stash props.
- Active story phases show a compact briefing dialogue panel with speaker and objective text.
- Contact step advances to stash recovery.
- Stash recovery raises wanted heat and switches to escape.
- Escape objective completes the mission, pays cash, and refills nitro.
- Story objectives drive the route guide while active.

Test:
- Start story mission.
- Move through contact, stash, and escape targets.
- Assert phase progression, wanted escalation, completion, and reward payout.

### ECON-001: Pickups And Garage

The city contains cash, nitro, and repair pickups plus a garage service zone, a paid range restock, and a paid fuel refill.

Acceptance:
- Cash pickups increase cash.
- Nitro pickups refill nitro.
- Repair pickups or garage zone restore vehicle health.
- Buying ammunition at the sporting range counter deducts cash and increases weapon ammunition.
- Buying fuel at the service-station pumps deducts cash and refills the fuel tank.
- Pickups appear on radar and disappear after collection.

Test:
- Assert at least 8 pickups spawn.
- Collect one pickup of each type.
- Assert the matching resource changes.
- Focus the range purchase shot and assert cash decreases by $90 while ammunition increases.
- Focus the fuel purchase shot and assert cash decreases by $65 while fuel reaches full.
- Assert the service-station shot exposes convenience-store detail props.

### TRAFFIC-001: Signals

Traffic lights animate on a citywide timing cycle and traffic cars respond near intersections.

Acceptance:
- At least 40 traffic signal props exist.
- Signals visibly switch red/yellow/green.
- Traffic vehicles stop near red approaches and resume when clear.
- Ambient traffic includes visually distinct car, van, taxi, city bus, ambulance, and fire-engine variants with readable route signage or emergency livery.
- Transit-stop staging can place a bus at a shelter with route signage, open boarding doors, and riders lined up at the door.
- Ambulance traffic can be staged at the hospital ER bay for screenshot verification.
- Fire-engine traffic can be staged with ladder, hose reels, pump panels, side compartments, and roof beacons visible.
- Fire-engine traffic can be staged outside the fire station to verify the station frontage and apron.
- City hall plaza can be staged for screenshot verification with at least 95 civic detail props and no objective route chevrons.
- Residential block can be staged for screenshot verification with at least 120 neighborhood detail props, driveway parked vehicles, and no objective route chevrons.
- Industrial yard can be staged for screenshot verification with at least 150 warehouse/freight detail props and no objective route chevrons.
- Beachfront can be staged for screenshot verification with at least 120 beach/boardwalk detail props and no objective route chevrons.
- Rail spur can be staged for screenshot verification with at least 120 rail/freight crossing detail props, at least 16 active gate/bell/warning panel details, two lowered crossing arms, two gate-tip warning lights, a deterministic raised-to-lowered gate motion check, and no objective route chevrons.

Test:
- Load scene and assert traffic signal count.
- Run smoke test after activating an objective and assert route guide visibility.

### TRAFFIC-002: Parked Vehicles

The city includes static parked vehicles that improve street density and act as obstacles.

Acceptance:
- At least 12 parked vehicles spawn.
- Parked vehicles are visible near curbs.
- Parked vehicles have collision bodies.

Test:
- Load scene and assert parked vehicle count.
- Drive into a parked vehicle and assert player car is blocked or slowed.

### UI-001: HUD And Radar

The HUD keeps the player oriented during driving, combat, and missions.

Acceptance:
- HUD shows cash, wanted level, vehicle/mode, speed, ammunition, health, nitro, fuel, mission text, clock, and weather.
- Radar shows nearby pickups, traffic, police, objectives, and the local road grid.
- Radar road grid renders as wide road bands with centerlines.

Test:
- Load scene and assert radar road grid line count.
- Activate an objective and assert mission/radar objective visibility.

## Reward Function For Agents

Primary reward:
- Maximize passing acceptance tests.
- Maximize observable visual/playability quality after the basic tests pass.

Completion rule:
- A feature is not complete unless it has implementation, observable behavior, and a reproducible test or manual verification note.
- A polish pass is not complete unless it improves both the scene and the interaction feel.

Failure rule:
- Do not claim the whole game is finished because one slice runs.
- Do not mark speculative features complete.

## Browser Smoke Verification

The project includes `tools/browser_smoke.py`.

Acceptance:
- Opens `/?smoke=1` in headless Chromium.
- Waits for the in-page smoke hook to pass.
- Asserts scene object counts, blockers, pedestrians, traffic, wanted level, aircraft switching, and race activation.
- Reads WebGL pixels and fails if the canvas is blank or visually uniform.
- Runs a deterministic deep gameplay check for cash pickup collection and courier completion.
- Can run a focused range purchase shot that verifies the ammunition restock transaction and saved screenshot.
- Can run a focused range practice shot that verifies target hits, ammunition use, view weapon visibility, and zero wanted heat.
- Can run a focused weapon-effects shot that verifies recoil, tracer visibility, casing ejection, and target impact.
- Can run a focused fuel purchase shot that verifies service-station detail, fuel refill, cash deduction, and saved screenshot.
- Can run a focused cockpit shot that verifies player interior detail, dashboard gauges, and moving speed/fuel needles.
- Can run a focused police-contact shot that verifies wanted heat, cruiser contact, fines, vehicle damage, and visible collision debris.
- Can run a focused police-spotlight shot that verifies active cruiser searchlight beams/pools during a wanted pursuit.
- Can run a focused pedestrian-panic shot that verifies wanted heat, affected pedestrians, and active flee reactions.
- Can run a focused hydrant shot that activates the impact geyser, samples WebGL water pixels, and saves the live game-canvas buffer.
- Can run a focused damage shot that verifies visible damage marks, crumpled parts, deployed airbags, crash hazard lights, crash debris, warning triangles/flares, critical engine fire/glow, fluid leak puddles, and smoke.
- Saves a screenshot and JSON report in `artifacts/`.

## Next Milestones

1. Add deterministic browser-based smoke tests.
2. Replace simple car controller with proper wheel/raycast vehicle behavior.
3. Add streaming world chunks and larger map generation.
4. Add mission scripting format.
5. Add glTF asset loading and art direction pass.
6. Add save/load.
7. Add audio and radio system.
8. Add in-browser debug/test dashboard.
