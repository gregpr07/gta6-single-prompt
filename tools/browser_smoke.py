#!/usr/bin/env python3
import base64
import json
import sys
from pathlib import Path
from datetime import datetime, timezone

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright


def main() -> int:
    url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8080/"
    label = sys.argv[2] if len(sys.argv) > 2 else "open-city"
    shot_mode = sys.argv[3] if len(sys.argv) > 3 else None
    if "?" in url:
        smoke_url = f"{url}&smoke=1"
    else:
        smoke_url = f"{url}?smoke=1"

    artifacts = Path("artifacts")
    artifacts.mkdir(exist_ok=True)
    screenshot_path = artifacts / f"{label}-smoke.png"
    report_path = artifacts / f"{label}-browser-smoke-report.json"
    manifest_path = artifacts / "cycle-manifest.json"
    browser_errors = []

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            headless=True,
            args=[
                "--no-sandbox",
                "--enable-webgl",
                "--ignore-gpu-blocklist",
                "--use-gl=swiftshader",
            ],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
        page.on("pageerror", lambda error: browser_errors.append(str(error)))
        page.on(
            "console",
            lambda message: browser_errors.append(f"{message.type}: {message.text}")
            if message.type == "error"
            else None,
        )

        page.goto(smoke_url, wait_until="networkidle", timeout=60000)
        try:
            page.wait_for_function(
                "document.documentElement.dataset.smoke === 'pass'",
                timeout=30000,
            )
        except PlaywrightTimeoutError:
            status = page.evaluate("document.documentElement.dataset.smoke || 'missing'")
            raise RuntimeError(f"browser smoke test did not pass; status={status}") from None

        state = page.evaluate("window.__OPEN_CITY_TEST__.getState()")
        pixels = page.evaluate(
            """
            () => {
              const canvas = document.querySelector('#game');
              const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
              if (!gl) return { ok: false, reason: 'no webgl context' };
              const width = canvas.width;
              const height = canvas.height;
              const data = new Uint8Array(width * height * 4);
              gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);
              let samples = 0;
              let nonBlack = 0;
              let colorVariation = 0;
              let last = -1;
              for (let i = 0; i < data.length; i += 512) {
                const value = data[i] + data[i + 1] + data[i + 2];
                samples += 1;
                if (value > 18) nonBlack += 1;
                if (last >= 0) colorVariation += Math.abs(value - last);
                last = value;
              }
              return {
                ok: nonBlack > samples * 0.2 && colorVariation > samples * 2,
                width,
                height,
                samples,
                nonBlack,
                colorVariation
              };
            }
            """
        )

        shot_state = None
        if shot_mode:
            shot_wait_ms = 350
            shot_focus_state = {}
            if shot_mode == "damage":
                page.evaluate("window.__OPEN_CITY_TEST__.forceDamage()")
            elif shot_mode == "roadblock":
                page.evaluate("window.__OPEN_CITY_TEST__.forceHighWanted()")
                page.evaluate("window.__OPEN_CITY_TEST__.focusRoadblock()")
            elif shot_mode == "spikes":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusSpikeStrip()") or {}
                shot_wait_ms = 120
            elif shot_mode == "rain":
                page.evaluate("window.__OPEN_CITY_TEST__.forceRain()")
                page.wait_for_timeout(650)
            elif shot_mode == "storm":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusStorm()") or {}
                shot_wait_ms = 140
            elif shot_mode == "wetroad":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusWetRoad()") or {}
                shot_wait_ms = 180
            elif shot_mode == "night":
                page.evaluate("window.__OPEN_CITY_TEST__.focusNight()")
            elif shot_mode == "car":
                page.evaluate("window.__OPEN_CITY_TEST__.setMode('car')")
            elif shot_mode == "steer":
                page.evaluate("window.__OPEN_CITY_TEST__.setMode('car')")
                page.keyboard.down("ArrowUp")
                page.keyboard.down("ArrowLeft")
                page.wait_for_timeout(900)
                page.keyboard.up("ArrowLeft")
                page.keyboard.up("ArrowUp")
            elif shot_mode == "skid":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusSkid()") or {}
                shot_wait_ms = 120
            elif shot_mode == "foot":
                page.evaluate("window.__OPEN_CITY_TEST__.setMode('foot')")
            elif shot_mode == "exit":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusVehicleExit()") or {}
            elif shot_mode == "plates":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusLicensePlates()") or {}
                shot_wait_ms = 80
            elif shot_mode == "wipers":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusWindshieldWipers()") or {}
                shot_wait_ms = 140
            elif shot_mode == "cockpit":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusVehicleInterior()") or {}
                shot_wait_ms = 80
            elif shot_mode == "wheels":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusWheelDetails()") or {}
                shot_wait_ms = 80
            elif shot_mode == "street":
                page.evaluate("window.__OPEN_CITY_TEST__.focusUrbanProps()")
            elif shot_mode == "hydrant":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusHydrantSpray()") or {}
                shot_wait_ms = 120
            elif shot_mode == "litter":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusWindLitter()") or {}
                shot_wait_ms = 120
            elif shot_mode == "billboard":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusBillboards()") or {}
                shot_wait_ms = 100
            elif shot_mode == "nightlife":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusNightlifeVenue()") or {}
                shot_wait_ms = 100
            elif shot_mode == "storefront":
                page.evaluate("window.__OPEN_CITY_TEST__.focusStorefronts()")
            elif shot_mode == "roadpaint":
                page.evaluate("window.__OPEN_CITY_TEST__.focusRoadPaint()")
            elif shot_mode == "streetsigns":
                page.evaluate("window.__OPEN_CITY_TEST__.focusStreetSigns()")
            elif shot_mode == "meters":
                page.evaluate("window.__OPEN_CITY_TEST__.focusParkingMeters()")
            elif shot_mode == "intersection":
                page.evaluate("window.__OPEN_CITY_TEST__.focusIntersection()")
            elif shot_mode == "crosswalk":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusCrosswalkBehavior()") or {}
                shot_wait_ms = 160
            elif shot_mode == "combat":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusCombat()") or {}
                shot_wait_ms = 80
            elif shot_mode == "airport":
                page.evaluate("window.__OPEN_CITY_TEST__.focusAirport()")
            elif shot_mode == "heliwash":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusHeliDownwash()") or {}
                shot_wait_ms = 120
            elif shot_mode == "planewake":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusPlaneWake()") or {}
                shot_wait_ms = 120
            elif shot_mode == "story":
                page.evaluate("window.__OPEN_CITY_TEST__.focusStoryMission()")
            elif shot_mode == "peds":
                page.evaluate("window.__OPEN_CITY_TEST__.focusPedestrians()")
            elif shot_mode == "pedpanic":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusPedestrianPanic()") or {}
                shot_wait_ms = 140
            elif shot_mode == "umbrellas":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusRainPedestrians()") or {}
                shot_wait_ms = 160
            elif shot_mode == "impact":
                page.evaluate("window.__OPEN_CITY_TEST__.focusImpact()")
            elif shot_mode == "waterfront":
                page.evaluate("window.__OPEN_CITY_TEST__.focusWaterfront()")
            elif shot_mode == "beach":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusBeachfront()") or {}
            elif shot_mode == "terrain":
                page.evaluate("window.__OPEN_CITY_TEST__.focusTerrain()")
            elif shot_mode == "facade":
                page.evaluate("window.__OPEN_CITY_TEST__.focusFacade()")
            elif shot_mode == "policeheli":
                page.evaluate("window.__OPEN_CITY_TEST__.focusPoliceHeli()")
            elif shot_mode == "policelights":
                page.evaluate("window.__OPEN_CITY_TEST__.focusPoliceLights()")
            elif shot_mode == "policespotlight":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusPoliceSpotlights()") or {}
                shot_wait_ms = 140
            elif shot_mode == "policecontact":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusPoliceContact()") or {}
                shot_wait_ms = 120
            elif shot_mode == "wetsirens":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusWetPoliceLights()") or {}
                shot_wait_ms = 160
            elif shot_mode == "traffic":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusTrafficStop()") or {}
            elif shot_mode == "taxi":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusTaxiTraffic()") or {}
            elif shot_mode == "motorcycle":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusMotorcycleTraffic()") or {}
                shot_wait_ms = 120
            elif shot_mode == "bus":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusBusTraffic()") or {}
            elif shot_mode == "transit":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusTransitStop()") or {}
                shot_wait_ms = 120
            elif shot_mode == "ambulance":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusAmbulanceTraffic()") or {}
            elif shot_mode == "firetruck":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusFireTruckTraffic()") or {}
            elif shot_mode == "firestation":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusFireStation()") or {}
            elif shot_mode == "precinct":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusPolicePrecinct()") or {}
            elif shot_mode == "civic":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusCivicPlaza()") or {}
            elif shot_mode == "suburb":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusSuburbanBlock()") or {}
            elif shot_mode == "industrial":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusIndustrialYard()") or {}
            elif shot_mode == "rail":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusRailSpur()") or {}
            elif shot_mode == "bank":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusBankBranch()") or {}
            elif shot_mode == "motel":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusMotelStrip()") or {}
            elif shot_mode == "park":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusCityPark()") or {}
            elif shot_mode == "drain":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusStormDrain()") or {}
            elif shot_mode == "impound":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusImpoundYard()") or {}
            elif shot_mode == "range":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusWeaponRange()") or {}
            elif shot_mode == "rangebuy":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.runRangePurchaseTest()") or {}
            elif shot_mode == "rangepractice":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusRangePractice()") or {}
            elif shot_mode == "weaponfx":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusRangePractice()") or {}
            elif shot_mode == "fuel":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.runFuelPurchaseTest()") or {}
            elif shot_mode == "hospital":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusHospitalEmergency()") or {}
            elif shot_mode == "turnsignals":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusTrafficIndicators()") or {}
                shot_wait_ms = 80
            elif shot_mode == "exhaust":
                page.evaluate("window.__OPEN_CITY_TEST__.focusExhaust()")
            elif shot_mode == "debris":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusCollisionDebris()") or {}
            elif shot_mode == "construction":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusConstruction()") or {}
                shot_wait_ms = 140
            elif shot_mode == "station":
                page.evaluate("window.__OPEN_CITY_TEST__.focusServiceStation()")
            elif shot_mode == "radar":
                shot_focus_state = page.evaluate("window.__OPEN_CITY_TEST__.focusRadar()") or {}
            elif shot_mode == "race":
                page.evaluate("window.__OPEN_CITY_TEST__.focusRace()")
            else:
                page.evaluate("(mode) => window.__OPEN_CITY_TEST__.setMode(mode)", shot_mode)
            page.wait_for_timeout(shot_wait_ms)
            shot_state = page.evaluate("window.__OPEN_CITY_TEST__.getState()")
            shot_state.update(shot_focus_state)
            if shot_mode == "combat":
                if shot_state.get("shotsFired", 0) < 1:
                    raise RuntimeError("combat shot mode did not fire")
                if shot_state.get("downedPedestrians", 0) < 1:
                    raise RuntimeError("combat shot mode did not hit pedestrian")
                if not shot_state.get("weaponViewVisible"):
                    raise RuntimeError("combat shot mode did not show weapon view model")
                if shot_state.get("bulletImpactMarksCreated", 0) < 4:
                    raise RuntimeError("combat shot mode did not create bullet impact marks")
                if shot_state.get("bulletImpactDetails", 0) < 12:
                    raise RuntimeError("combat shot mode did not expose bullet impact detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("combat shot mode left objective chevrons visible")
            if shot_mode == "story":
                if not shot_state.get("storyActive"):
                    raise RuntimeError("story shot mode did not activate story")
                if shot_state.get("storyPhase") != "contact":
                    raise RuntimeError("story shot mode did not focus contact phase")
                if shot_state.get("missionMarkerDetails", 0) < 15:
                    raise RuntimeError("story shot mode did not expose mission marker details")
                if shot_state.get("missionMarkerPropsVisible", 0) < 1:
                    raise RuntimeError("story shot mode did not show mission marker prop")
                if not shot_state.get("storyBriefingVisible"):
                    raise RuntimeError("story shot mode did not show briefing panel")
                if "Meet" not in shot_state.get("storyBriefingTitle", ""):
                    raise RuntimeError("story shot mode did not show contact briefing title")
            if shot_mode == "storefront":
                if shot_state.get("signageDetails", 0) < 120:
                    raise RuntimeError("storefront shot mode did not expose neon signage details")
                if shot_state.get("storeInteriorDetails", 0) < 280:
                    raise RuntimeError("storefront shot mode did not expose shop interior displays")
                if shot_state.get("storeCheckoutDetails", 0) < 100:
                    raise RuntimeError("storefront shot mode did not expose checkout counter details")
                if shot_state.get("sidewalkCafeDetails", 0) < 300:
                    raise RuntimeError("storefront shot mode did not expose sidewalk cafe detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("storefront shot mode left objective chevrons visible")
            if shot_mode == "impact":
                if shot_state.get("downedPedestrians", 0) < 1:
                    raise RuntimeError("impact shot mode did not down a pedestrian")
                if shot_state.get("wanted", 0) < 2:
                    raise RuntimeError("impact shot mode did not raise wanted heat")
            if shot_mode == "peds":
                if shot_state.get("pedestrianAccessoryDetails", 0) < 90:
                    raise RuntimeError("pedestrian shot mode did not expose accessory detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("pedestrian shot mode left objective chevrons visible")
            if shot_mode == "billboard":
                if shot_state.get("billboardDetails", 0) < 90:
                    raise RuntimeError("billboard shot mode did not expose enough billboard detail")
                if shot_state.get("readableBillboards", 0) < 3:
                    raise RuntimeError("billboard shot mode did not expose readable billboards")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("billboard shot mode left objective chevrons visible")
            if shot_mode == "nightlife":
                if shot_state.get("nightlifeDetails", 0) < 50:
                    raise RuntimeError("nightlife shot mode did not expose enough venue detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("nightlife shot mode left objective chevrons visible")
            if shot_mode == "pedpanic":
                if shot_state.get("wanted", 0) < 2:
                    raise RuntimeError("pedestrian panic shot mode did not stage wanted heat")
                if shot_state.get("panicAffected", 0) < 6:
                    raise RuntimeError("pedestrian panic shot mode did not affect enough pedestrians")
                if shot_state.get("panickingPedestrians", 0) < 6:
                    raise RuntimeError("pedestrian panic shot mode did not keep pedestrians panicking")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("pedestrian panic shot mode left objective chevrons visible")
            if shot_mode == "umbrellas":
                if not shot_state.get("rainActive"):
                    raise RuntimeError("umbrella shot mode did not enable rain")
                if shot_state.get("umbrellaDetails", 0) < 250:
                    raise RuntimeError("umbrella shot mode did not expose umbrella detail")
                if shot_state.get("umbrellasVisible", 0) < 6:
                    raise RuntimeError("umbrella shot mode did not show staged umbrellas")
                if shot_state.get("rainSplashesVisible", 0) < 35:
                    raise RuntimeError("umbrella shot mode did not show rain splashes")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("umbrella shot mode left objective chevrons visible")
            if shot_mode == "airport":
                if shot_state.get("aircraftDetails", 0) < 25:
                    raise RuntimeError("airport shot mode did not expose aircraft details")
                if shot_state.get("airportLightingDetails", 0) < 35:
                    raise RuntimeError("airport shot mode did not expose beacon and approach lighting")
                if shot_state.get("planeNavLightDetails", 0) < 8 or shot_state.get("activePlaneNavLights", 0) < 8:
                    raise RuntimeError("airport shot mode did not expose airplane navigation/strobe lights")
                if shot_state.get("runwayMarkingDetails", 0) < 8:
                    raise RuntimeError("airport shot mode did not expose runway markings")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("airport shot mode left objective chevrons visible")
            if shot_mode == "heliwash":
                if shot_state.get("aircraftDetails", 0) < 25:
                    raise RuntimeError("helicopter downwash shot mode did not expose aircraft details")
                if shot_state.get("heliNavLightDetails", 0) < 8 or shot_state.get("activeHeliNavLights", 0) < 8:
                    raise RuntimeError("helicopter downwash shot mode did not expose helicopter navigation/strobe lights")
                if shot_state.get("heliDownwashPuffsCreated", 0) < 30:
                    raise RuntimeError("helicopter downwash shot mode did not create enough downwash puffs")
                if shot_state.get("heliDownwashDetailsCreated", 0) < 30:
                    raise RuntimeError("helicopter downwash shot mode did not expose downwash detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("helicopter downwash shot mode left objective chevrons visible")
            if shot_mode == "planewake":
                if shot_state.get("vehicle") != "Plane":
                    raise RuntimeError("plane wake shot mode did not switch to plane")
                if shot_state.get("aircraftDetails", 0) < 25:
                    raise RuntimeError("plane wake shot mode did not expose aircraft details")
                if shot_state.get("planeWakePuffsCreated", 0) < 30:
                    raise RuntimeError("plane wake shot mode did not create enough wake puffs")
                if shot_state.get("planeWakeDetailsCreated", 0) < 30:
                    raise RuntimeError("plane wake shot mode did not expose wake detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("plane wake shot mode left objective chevrons visible")
            if shot_mode == "intersection":
                if shot_state.get("intersectionDetails", 0) < 250:
                    raise RuntimeError("intersection shot mode did not expose curb/stop-line details")
                if shot_state.get("crossingSignalDetails", 0) < 120:
                    raise RuntimeError("intersection shot mode did not expose pedestrian crossing signals")
                if shot_state.get("crossingCountdownDetails", 0) < 40:
                    raise RuntimeError("intersection shot mode did not expose crossing countdown displays")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("intersection shot mode left objective chevrons visible")
            if shot_mode == "crosswalk":
                if shot_state.get("crosswalkBehaviorDetails", 0) < 30:
                    raise RuntimeError("crosswalk shot mode did not expose signal-aware crosswalk detail")
                if shot_state.get("crosswalkPedestrians", 0) < 8:
                    raise RuntimeError("crosswalk shot mode did not stage enough pedestrians")
                if shot_state.get("crosswalkActivePedestrians", 0) < 6:
                    raise RuntimeError("crosswalk shot mode did not move enough pedestrians into the crosswalk")
                if not shot_state.get("crosswalkSignalWalkOpen"):
                    raise RuntimeError("crosswalk shot mode did not stage an open walk signal")
                if shot_state.get("liveCountdownDisplays", 0) < 40:
                    raise RuntimeError("crosswalk shot mode did not expose live countdown displays")
                if shot_state.get("walkCountdownDisplays", 0) < 20:
                    raise RuntimeError("crosswalk shot mode did not mark enough walk countdowns open")
                if shot_state.get("focusedCountdownValue") not in (1, 2, 3):
                    raise RuntimeError("crosswalk shot mode did not show a deterministic live countdown value")
                if shot_state.get("trafficBraking", 0) < 1:
                    raise RuntimeError("crosswalk shot mode did not stage stopped traffic")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("crosswalk shot mode left objective chevrons visible")
            if shot_mode == "roadpaint":
                if shot_state.get("laneMarkingDetails", 0) < 80:
                    raise RuntimeError("road paint shot mode did not expose lane direction arrows")
                if shot_state.get("roadDamageDetails", 0) < 35:
                    raise RuntimeError("road paint shot mode did not expose potholes and asphalt cracks")
                if shot_state.get("roadReflectorDetails", 0) < 200:
                    raise RuntimeError("road paint shot mode did not expose raised road reflectors")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("road paint shot mode left objective chevrons visible")
            if shot_mode == "streetsigns":
                if shot_state.get("streetSignDetails", 0) < 250:
                    raise RuntimeError("street sign shot mode did not expose overhead street signs")
                if shot_state.get("regulatorySignDetails", 0) < 160:
                    raise RuntimeError("street sign shot mode did not expose regulatory traffic signs")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("street sign shot mode left objective chevrons visible")
            if shot_mode == "meters":
                if shot_state.get("parkingMeterDetails", 0) < 200:
                    raise RuntimeError("parking meter shot mode did not expose curb meters")
                if shot_state.get("parkingMeterStatusDetails", 0) < 250:
                    raise RuntimeError("parking meter shot mode did not expose paid/expired display details")
                if shot_state.get("parkingTicketDetails", 0) < 100:
                    raise RuntimeError("parking meter shot mode did not expose citation ticket details")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("parking meter shot mode left objective chevrons visible")
            if shot_mode == "policeheli":
                if not shot_state.get("policeHeliVisible"):
                    raise RuntimeError("police helicopter shot mode did not show helicopter")
                if shot_state.get("heliSearchlightDetails", 0) < 5:
                    raise RuntimeError("police helicopter shot mode did not expose searchlight detail")
                if not shot_state.get("heliSearchlightVisible"):
                    raise RuntimeError("police helicopter shot mode did not show ground searchlight")
                if shot_state.get("policeHeliLightDetails", 0) < 12:
                    raise RuntimeError("police helicopter shot mode did not expose pursuit beacon details")
                if shot_state.get("activePoliceHeliLights", 0) < 10:
                    raise RuntimeError("police helicopter shot mode did not show active pursuit lights")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("police helicopter shot mode left objective chevrons visible")
            if shot_mode == "policelights":
                if shot_state.get("policeDetails", 0) < 10:
                    raise RuntimeError("police lights shot mode did not expose pursuit details")
                if shot_state.get("policeLiveryDetails", 0) < 20:
                    raise RuntimeError("police lights shot mode did not expose readable police livery details")
                if shot_state.get("activeSirenGlows", 0) < 1:
                    raise RuntimeError("police lights shot mode did not show active siren glow")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("police lights shot mode left objective chevrons visible")
            if shot_mode == "policespotlight":
                if shot_state.get("policeSpotlightDetails", 0) < 4:
                    raise RuntimeError("police spotlight shot mode did not expose spotlight detail")
                if shot_state.get("activePoliceSpotlights", 0) < 2:
                    raise RuntimeError("police spotlight shot mode did not show active searchlights")
                if shot_state.get("activeSirenGlows", 0) < 1:
                    raise RuntimeError("police spotlight shot mode did not keep siren glow active")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("police spotlight shot mode left objective chevrons visible")
            if shot_mode == "policecontact":
                if shot_state.get("wanted", 0) < 3:
                    raise RuntimeError("police contact shot mode did not keep wanted heat active")
                if shot_state.get("policeContactsCreated", 0) < 1:
                    raise RuntimeError("police contact shot mode did not create a contact event")
                if shot_state.get("collisionDebrisSpawned", 0) < 10:
                    raise RuntimeError("police contact shot mode did not create enough bumper debris")
                if shot_state.get("collisionDebrisVisible", 0) < 8:
                    raise RuntimeError("police contact shot mode did not keep debris visible")
                if shot_state.get("cashDelta", 0) != -75:
                    raise RuntimeError("police contact shot mode did not apply the fine")
                if shot_state.get("healthDelta", 0) >= 0:
                    raise RuntimeError("police contact shot mode did not damage the vehicle")
                if shot_state.get("activeSirenGlows", 0) < 1:
                    raise RuntimeError("police contact shot mode did not show active siren glow")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("police contact shot mode left objective chevrons visible")
            if shot_mode == "wetsirens":
                if not shot_state.get("rainActive"):
                    raise RuntimeError("wet siren shot mode did not enable rain")
                if shot_state.get("policeReflectionDetails", 0) < 2:
                    raise RuntimeError("wet siren shot mode did not expose reflection detail")
                if shot_state.get("activeSirenReflections", 0) < 1:
                    raise RuntimeError("wet siren shot mode did not show active siren reflections")
                if shot_state.get("wetRoadReflectionsVisible", 0) < 80:
                    raise RuntimeError("wet siren shot mode did not show wet road reflections")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("wet siren shot mode left objective chevrons visible")
            if shot_mode == "roadblock":
                if shot_state.get("roadblocks", 0) < 1:
                    raise RuntimeError("roadblock shot mode did not show roadblock")
                if shot_state.get("roadblockDetails", 0) < 18:
                    raise RuntimeError("roadblock shot mode did not include spike-strip details")
                if shot_state.get("roadblockSignDetails", 0) < 4:
                    raise RuntimeError("roadblock shot mode did not expose stop/detour sign details")
                if shot_state.get("roadblockCruisersVisible", 0) < 2:
                    raise RuntimeError("roadblock shot mode did not show police cruiser blockade props")
                if shot_state.get("roadblockCruiserDetails", 0) < 14:
                    raise RuntimeError("roadblock shot mode did not expose police cruiser blockade details")
                if shot_state.get("roadblockOfficersVisible", 0) < 2:
                    raise RuntimeError("roadblock shot mode did not show staffed officer props")
                if shot_state.get("roadblockOfficerDetails", 0) < 20:
                    raise RuntimeError("roadblock shot mode did not expose staffed officer details")
                if shot_state.get("roadblockFloodlightsVisible", 0) < 2:
                    raise RuntimeError("roadblock shot mode did not show portable floodlight props")
                if shot_state.get("roadblockFloodlightDetails", 0) < 16:
                    raise RuntimeError("roadblock shot mode did not expose portable floodlight details")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("roadblock shot mode left objective chevrons visible")
            if shot_mode == "spikes":
                if shot_state.get("roadblocks", 0) < 1:
                    raise RuntimeError("spike strip shot mode did not show roadblock")
                if shot_state.get("spikeStripHitsCreated", 0) < 1:
                    raise RuntimeError("spike strip shot mode did not trigger tire damage")
                if shot_state.get("spikeStripDetailsCreated", 0) < 18:
                    raise RuntimeError("spike strip shot mode did not create enough sparks/rubber detail")
                if shot_state.get("spikeStripSparks", 0) < 14:
                    raise RuntimeError("spike strip shot mode did not keep sparks visible")
                if shot_state.get("tireDamageTimer", 0) <= 0:
                    raise RuntimeError("spike strip shot mode did not mark tire damage active")
                if shot_state.get("health", 100) >= 96:
                    raise RuntimeError("spike strip shot mode did not damage vehicle health")
                if shot_state.get("speedAfterSpike", 99) > 8:
                    raise RuntimeError("spike strip shot mode did not slow the car")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("spike strip shot mode left objective chevrons visible")
            if shot_mode == "rain":
                if shot_state.get("puddlesVisible", 0) < 35:
                    raise RuntimeError("rain shot mode did not show puddles")
                if shot_state.get("rainSplashesVisible", 0) < 45:
                    raise RuntimeError("rain shot mode did not show splash rings")
            if shot_mode == "storm":
                if not shot_state.get("rainActive"):
                    raise RuntimeError("storm shot mode did not enable rain")
                if shot_state.get("lightningDetails", 0) < 4:
                    raise RuntimeError("storm shot mode did not expose lightning detail")
                if shot_state.get("lightningBoltsVisible", 0) < 1:
                    raise RuntimeError("storm shot mode did not keep a lightning bolt visible")
                if shot_state.get("wetRoadReflectionsVisible", 0) < 80:
                    raise RuntimeError("storm shot mode did not show wet road reflections")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("storm shot mode left objective chevrons visible")
            if shot_mode == "skid":
                if shot_state.get("skidMarksCreated", 0) < 12:
                    raise RuntimeError("skid shot mode did not create enough skid marks")
                if shot_state.get("tireSmokePuffsCreated", 0) < 20:
                    raise RuntimeError("skid shot mode did not create enough tire smoke")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("skid shot mode left objective chevrons visible")
            if shot_mode == "exit":
                if not shot_state.get("footVisible"):
                    raise RuntimeError("exit shot mode did not show player on foot")
                if shot_state.get("vehicle") != "On Foot":
                    raise RuntimeError("exit shot mode did not switch HUD to foot mode")
                if shot_state.get("vehicleDoorDetails", 0) < 80:
                    raise RuntimeError("exit shot mode did not expose vehicle door detail")
                if shot_state.get("playerOpenDoors", 0) < 1:
                    raise RuntimeError("exit shot mode did not open a vehicle door")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("exit shot mode left objective chevrons visible")
            if shot_mode == "plates":
                if shot_state.get("licensePlateDetails", 0) < 60:
                    raise RuntimeError("license plate shot mode did not expose enough plate details")
                if shot_state.get("playerLicensePlates", 0) < 2:
                    raise RuntimeError("license plate shot mode did not expose player plates")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("license plate shot mode left objective chevrons visible")
            if shot_mode == "wipers":
                if not shot_state.get("rainActive"):
                    raise RuntimeError("wiper shot mode did not enable rain")
                if shot_state.get("windshieldWiperDetails", 0) < 60:
                    raise RuntimeError("wiper shot mode did not expose enough wiper details")
                if shot_state.get("activeWindshieldWipers", 0) < 2:
                    raise RuntimeError("wiper shot mode did not activate player wipers")
                if shot_state.get("rainSplashesVisible", 0) < 35:
                    raise RuntimeError("wiper shot mode did not show rain splashes")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("wiper shot mode left objective chevrons visible")
            if shot_mode == "cockpit":
                if shot_state.get("vehicleInteriorDetails", 0) < 300:
                    raise RuntimeError("cockpit shot mode did not expose enough interior details")
                if shot_state.get("playerInteriorDetails", 0) < 8:
                    raise RuntimeError("cockpit shot mode did not expose player cockpit detail")
                if shot_state.get("vehicleDashboardDetails", 0) < 20:
                    raise RuntimeError("cockpit shot mode did not expose dashboard gauge details")
                if shot_state.get("playerDashboardGauges", 0) < 2:
                    raise RuntimeError("cockpit shot mode did not expose player speed/fuel gauges")
                if shot_state.get("dashboardNeedleSpread", 0) < 0.1:
                    raise RuntimeError("cockpit shot mode did not move gauge needles")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("cockpit shot mode left objective chevrons visible")
            if shot_mode == "wheels":
                if shot_state.get("wheelTrimDetails", 0) < 300:
                    raise RuntimeError("wheel shot mode did not expose enough rim/hub details")
                if shot_state.get("playerWheelTrim", 0) < 8:
                    raise RuntimeError("wheel shot mode did not expose player wheel trim")
                if shot_state.get("playerWheelSpin", 0) < 0.8:
                    raise RuntimeError("wheel shot mode did not spin player wheels")
                if shot_state.get("playerFrontWheelSteer", 0) < 0.12:
                    raise RuntimeError("wheel shot mode did not steer front wheels")
                if shot_state.get("playerWheelMotionBlurs", 0) < 2:
                    raise RuntimeError("wheel shot mode did not show wheel motion blur")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("wheel shot mode left objective chevrons visible")
            if shot_mode == "wetroad":
                if not shot_state.get("rainActive"):
                    raise RuntimeError("wet road shot mode did not enable rain")
                if shot_state.get("wetRoadDetails", 0) < 80:
                    raise RuntimeError("wet road shot mode did not expose road reflection detail")
                if shot_state.get("wetRoadReflectionsVisible", 0) < 80:
                    raise RuntimeError("wet road shot mode did not show reflective road patches")
                if shot_state.get("tireSprayPuffs", 0) < 12:
                    raise RuntimeError("wet road shot mode did not show tire spray")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("wet road shot mode left objective chevrons visible")
            if shot_mode == "night":
                if shot_state.get("headlightDetails", 0) < 80:
                    raise RuntimeError("night shot mode did not expose headlight details")
                if shot_state.get("headlightBeamsVisible", 0) < 2:
                    raise RuntimeError("night shot mode did not show headlight beams")
                if shot_state.get("nightSkyDetails", 0) < 80:
                    raise RuntimeError("night shot mode did not expose moon/star details")
                if not shot_state.get("moonVisible") or not shot_state.get("starsVisible"):
                    raise RuntimeError("night shot mode did not show moon and stars")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("night shot mode left objective chevrons visible")
            if shot_mode == "terrain":
                if shot_state.get("terrainDetails", 0) < 220:
                    raise RuntimeError("terrain shot mode did not expose mountain detail")
                if shot_state.get("mountainDetails", 0) < 40:
                    raise RuntimeError("terrain shot mode did not expose layered mountain detail")
                if shot_state.get("trailMarkerDetails", 0) < 20:
                    raise RuntimeError("terrain shot mode did not expose trail marker details")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("terrain shot mode left objective chevrons visible")
            if shot_mode == "facade":
                if shot_state.get("facadeFixtureDetails", 0) < 150:
                    raise RuntimeError("facade shot mode did not expose balcony/ac fixture detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("facade shot mode left objective chevrons visible")
            if shot_mode == "street":
                if shot_state.get("streetClutterDetails", 0) < 40:
                    raise RuntimeError("street shot mode did not expose alley clutter and steam detail")
                if shot_state.get("streetVendorDetails", 0) < 25:
                    raise RuntimeError("street shot mode did not expose sidewalk vendor detail")
                if shot_state.get("transitQueueDetails", 0) < 25:
                    raise RuntimeError("street shot mode did not expose transit stop queue detail")
                if shot_state.get("busRouteMapDetails", 0) < 12:
                    raise RuntimeError("street shot mode did not expose transit route maps")
                if shot_state.get("bikeRackDetails", 0) < 60:
                    raise RuntimeError("street shot mode did not expose bike rack details")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("street shot mode left objective chevrons visible")
            if shot_mode == "litter":
                if shot_state.get("windLitterDetails", 0) < 24:
                    raise RuntimeError("litter shot mode did not expose enough wind-blown street litter")
                if shot_state.get("windLitterAnimated", 0) < 18:
                    raise RuntimeError("litter shot mode did not animate enough litter pieces")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("litter shot mode left objective chevrons visible")
            if shot_mode == "hydrant":
                hydrant_overlay_pixels = page.evaluate(
                    """
                    () => {
                      const canvas = document.querySelector("#hydrant-effect");
                      if (!canvas) return { ok: false, reason: "missing hydrant overlay canvas" };
                      const ctx = canvas.getContext("2d");
                      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
                      let visible = 0;
                      let samples = 0;
                      for (let i = 0; i < data.length; i += 32) {
                        samples += 1;
                        if (data[i + 3] > 12 && data[i] + data[i + 1] + data[i + 2] > 120) visible += 1;
                      }
                      return { ok: visible > 450, visible, samples, width: canvas.width, height: canvas.height };
                    }
                    """
                )
                hydrant_overlay_dom = page.evaluate(
                    """
                    () => {
                      const plume = document.querySelector("#hydrant-effect-plume");
                      if (!plume) return { ok: false, reason: "missing hydrant plume element" };
                      const rect = plume.getBoundingClientRect();
                      const style = getComputedStyle(plume);
                      return {
                        ok: style.display !== "none" && Number.parseFloat(style.opacity || "0") > 0.35 && rect.width > 50 && rect.height > 120,
                        display: style.display,
                        opacity: Number.parseFloat(style.opacity || "0"),
                        left: Math.round(rect.left),
                        top: Math.round(rect.top),
                        width: Math.round(rect.width),
                        height: Math.round(rect.height)
                      };
                    }
                    """
                )
                hydrant_webgl_pixels = page.evaluate(
                    """
                    () => {
                      const canvas = document.querySelector("#game");
                      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
                      if (!gl) return { ok: false, reason: "missing webgl context" };
                      const width = 180;
                      const height = 420;
                      const x = Math.max(0, Math.floor(canvas.width * 0.5 - width * 0.5));
                      const y = Math.max(0, Math.floor(canvas.height - 510));
                      const data = new Uint8Array(width * height * 4);
                      gl.readPixels(x, y, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);
                      let brightWater = 0;
                      let samples = 0;
                      for (let i = 0; i < data.length; i += 32) {
                        samples += 1;
                        const r = data[i];
                        const g = data[i + 1];
                        const b = data[i + 2];
                        if (r > 170 && g > 205 && b > 205) brightWater += 1;
                      }
                      return { ok: brightWater > 900, brightWater, samples, x, y, width, height };
                    }
                    """
                )
                shot_state["hydrantOverlayPixelCheck"] = hydrant_overlay_pixels
                shot_state["hydrantOverlayDomCheck"] = hydrant_overlay_dom
                shot_state["hydrantWebglPixelCheck"] = hydrant_webgl_pixels
                if shot_state.get("hydrants", 0) < 20:
                    raise RuntimeError("hydrant shot mode did not expose enough hydrants")
                if shot_state.get("hydrantDetails", 0) < 80:
                    raise RuntimeError("hydrant shot mode did not expose detailed hydrant meshes")
                if shot_state.get("hydrantSprayDetails", 0) < 80:
                    raise RuntimeError("hydrant shot mode did not expose spray detail")
                if shot_state.get("activeHydrantSprays", 0) < 1:
                    raise RuntimeError("hydrant shot mode did not activate a hydrant geyser")
                if shot_state.get("activeHydrantDroplets", 0) < 6:
                    raise RuntimeError("hydrant shot mode did not expose enough water droplets")
                if shot_state.get("activeHydrantBurstVisuals", 0) < 1:
                    raise RuntimeError("hydrant shot mode did not render a scene-level burst visual")
                if not shot_state.get("hydrantShowcaseVisible"):
                    raise RuntimeError("hydrant shot mode did not expose the rendered hydrant burst")
                if (
                    not shot_state.get("hydrantOverlayVisible")
                    or not hydrant_overlay_pixels.get("ok")
                    or not hydrant_overlay_dom.get("ok")
                    or not shot_state.get("hydrantOverlayWebglVisible")
                    or not hydrant_webgl_pixels.get("ok")
                ):
                    raise RuntimeError("hydrant shot mode did not draw visible water pixels")
                if shot_state.get("hydrantSprayActivationsCreated", 0) < 1:
                    raise RuntimeError("hydrant shot mode did not record a spray activation")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("hydrant shot mode left objective chevrons visible")
            if shot_mode == "waterfront":
                if shot_state.get("marinaMooringDetails", 0) < 40:
                    raise RuntimeError("waterfront shot mode did not expose mooring ropes and cleats")
                if shot_state.get("waterRippleDetails", 0) < 25:
                    raise RuntimeError("waterfront shot mode did not expose animated water ripples")
                if shot_state.get("shorelineFoamDetails", 0) < 35:
                    raise RuntimeError("waterfront shot mode did not expose shoreline foam")
                if shot_state.get("boatWakeDetails", 0) < 20:
                    raise RuntimeError("waterfront shot mode did not expose boat wake detail")
                if shot_state.get("boatNavLightDetails", 0) < 15:
                    raise RuntimeError("waterfront shot mode did not expose boat navigation lights")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("waterfront shot mode left objective chevrons visible")
            if shot_mode == "beach":
                if shot_state.get("beachDetails", 0) < 120:
                    raise RuntimeError("beach shot mode did not expose enough beachfront detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("beach shot mode left objective chevrons visible")
            if shot_mode == "traffic":
                if shot_state.get("trafficBraking", 0) < 1:
                    raise RuntimeError("traffic shot mode did not stage a braking vehicle")
                if shot_state.get("trafficVariantDetails", 0) < 25:
                    raise RuntimeError("traffic shot mode did not expose traffic vehicle variants")
                if shot_state.get("stagedTrafficKind") != "van":
                    raise RuntimeError("traffic shot mode did not stage a van variant")
            if shot_mode == "taxi":
                if shot_state.get("trafficTaxiDetails", 0) < 40:
                    raise RuntimeError("taxi shot mode did not expose taxi detail")
                if shot_state.get("stagedTrafficKind") != "taxi":
                    raise RuntimeError("taxi shot mode did not stage a taxi variant")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("taxi shot mode left objective chevrons visible")
            if shot_mode == "motorcycle":
                if shot_state.get("trafficMotorcycles", 0) < 2:
                    raise RuntimeError("motorcycle shot mode did not expose motorcycle traffic")
                if shot_state.get("trafficMotorcycleDetails", 0) < 55:
                    raise RuntimeError("motorcycle shot mode did not expose enough motorcycle detail")
                if shot_state.get("motorcycleHeadlightBeamsVisible", 0) < 1:
                    raise RuntimeError("motorcycle shot mode did not show headlight beam")
                if shot_state.get("motorcycleWheelMotionBlurs", 0) < 2:
                    raise RuntimeError("motorcycle shot mode did not show spinning wheels")
                if shot_state.get("motorcycleTurnSignals", 0) < 4:
                    raise RuntimeError("motorcycle shot mode did not expose turn signals")
                if shot_state.get("stagedTrafficKind") != "motorcycle":
                    raise RuntimeError("motorcycle shot mode did not stage a motorcycle variant")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("motorcycle shot mode left objective chevrons visible")
            if shot_mode == "bus":
                if shot_state.get("trafficBusDetails", 0) < 35:
                    raise RuntimeError("bus shot mode did not expose bus route detail")
                if shot_state.get("stagedTrafficKind") != "bus":
                    raise RuntimeError("bus shot mode did not stage a bus variant")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("bus shot mode left objective chevrons visible")
            if shot_mode == "transit":
                if shot_state.get("trafficBusDetails", 0) < 35:
                    raise RuntimeError("transit shot mode did not expose bus detail")
                if shot_state.get("busStopDetails", 0) < 15:
                    raise RuntimeError("transit shot mode did not expose readable bus stop detail")
                if shot_state.get("busBoardingDetails", 0) < 9:
                    raise RuntimeError("transit shot mode did not expose bus boarding stepwell detail")
                if shot_state.get("busOpenDoors", 0) < 2:
                    raise RuntimeError("transit shot mode did not open bus doors")
                if shot_state.get("stagedTransitRiders", 0) < 5:
                    raise RuntimeError("transit shot mode did not stage boarding riders")
                if shot_state.get("transitQueueDetails", 0) < 25:
                    raise RuntimeError("transit shot mode did not expose waiting rider detail")
                if shot_state.get("busRouteMapDetails", 0) < 12:
                    raise RuntimeError("transit shot mode did not expose route map detail")
                if shot_state.get("stagedTrafficKind") != "bus":
                    raise RuntimeError("transit shot mode did not stage a bus variant")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("transit shot mode left objective chevrons visible")
            if shot_mode == "ambulance":
                if shot_state.get("trafficAmbulanceDetails", 0) < 20:
                    raise RuntimeError("ambulance shot mode did not expose emergency vehicle detail")
                if shot_state.get("stagedTrafficKind") != "ambulance":
                    raise RuntimeError("ambulance shot mode did not stage an ambulance variant")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("ambulance shot mode left objective chevrons visible")
            if shot_mode == "firetruck":
                if shot_state.get("trafficFireTruckDetails", 0) < 45:
                    raise RuntimeError("fire truck shot mode did not expose emergency vehicle detail")
                if shot_state.get("stagedTrafficKind") != "firetruck":
                    raise RuntimeError("fire truck shot mode did not stage a fire engine variant")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("fire truck shot mode left objective chevrons visible")
            if shot_mode == "firestation":
                if shot_state.get("fireStationDetails", 0) < 70:
                    raise RuntimeError("fire station shot mode did not expose enough station detail")
                if shot_state.get("stagedTrafficKind") != "firetruck":
                    raise RuntimeError("fire station shot mode did not stage a fire engine variant")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("fire station shot mode left objective chevrons visible")
            if shot_mode == "precinct":
                if shot_state.get("policePrecinctDetails", 0) < 80:
                    raise RuntimeError("police precinct shot mode did not expose enough precinct detail")
                if shot_state.get("policeLiveryDetails", 0) < 30:
                    raise RuntimeError("police precinct shot mode did not include enough police livery detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("police precinct shot mode left objective chevrons visible")
            if shot_mode == "civic":
                if shot_state.get("civicPlazaDetails", 0) < 95:
                    raise RuntimeError("civic plaza shot mode did not expose enough city hall detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("civic plaza shot mode left objective chevrons visible")
            if shot_mode == "suburb":
                if shot_state.get("suburbDetails", 0) < 120:
                    raise RuntimeError("suburb shot mode did not expose enough residential detail")
                if shot_state.get("parkedVehicles", 0) < 18:
                    raise RuntimeError("suburb shot mode did not include driveway parked vehicles")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("suburb shot mode left objective chevrons visible")
            if shot_mode == "industrial":
                if shot_state.get("industrialDetails", 0) < 150:
                    raise RuntimeError("industrial shot mode did not expose enough warehouse yard detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("industrial shot mode left objective chevrons visible")
            if shot_mode == "rail":
                if shot_state.get("railDetails", 0) < 120:
                    raise RuntimeError("rail shot mode did not expose enough freight crossing detail")
                if shot_state.get("railGateDetails", 0) < 16:
                    raise RuntimeError("rail shot mode did not expose animated crossing gate detail")
                if shot_state.get("railGateArms", 0) < 2:
                    raise RuntimeError("rail shot mode did not expose both crossing gate arms")
                if shot_state.get("railGateLoweredArms", 0) < 2:
                    raise RuntimeError("rail shot mode did not stage lowered crossing gates")
                if shot_state.get("railGateTipLights", 0) < 2:
                    raise RuntimeError("rail shot mode did not expose gate arm warning lights")
                if shot_state.get("railGateMotionDelta", 0) < 1.8:
                    raise RuntimeError("rail shot mode did not prove gate arms animated from raised to lowered")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("rail shot mode left objective chevrons visible")
            if shot_mode == "bank":
                if shot_state.get("bankDetails", 0) < 150:
                    raise RuntimeError("bank shot mode did not expose enough cash economy detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("bank shot mode left objective chevrons visible")
            if shot_mode == "motel":
                if shot_state.get("motelDetails", 0) < 150:
                    raise RuntimeError("motel shot mode did not expose enough roadside motel detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("motel shot mode left objective chevrons visible")
            if shot_mode == "park":
                if shot_state.get("parkDetails", 0) < 130:
                    raise RuntimeError("park shot mode did not expose enough recreation detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("park shot mode left objective chevrons visible")
            if shot_mode == "drain":
                if shot_state.get("drainDetails", 0) < 150:
                    raise RuntimeError("drain shot mode did not expose enough stormwater detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("drain shot mode left objective chevrons visible")
            if shot_mode == "impound":
                if shot_state.get("impoundDetails", 0) < 150:
                    raise RuntimeError("impound shot mode did not expose enough tow yard detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("impound shot mode left objective chevrons visible")
            if shot_mode == "range":
                if shot_state.get("rangeDetails", 0) < 170:
                    raise RuntimeError("range shot mode did not expose enough sporting range detail")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("range shot mode left objective chevrons visible")
            if shot_mode == "rangebuy":
                if shot_state.get("rangeDetails", 0) < 170:
                    raise RuntimeError("range purchase shot mode did not expose enough sporting range detail")
                if not shot_state.get("purchaseSucceeded"):
                    raise RuntimeError("range purchase shot mode did not complete an ammo purchase")
                if shot_state.get("cashDelta") != -90:
                    raise RuntimeError("range purchase shot mode did not charge the expected cash")
                if shot_state.get("ammoAfter", 0) <= shot_state.get("ammoBefore", 0):
                    raise RuntimeError("range purchase shot mode did not increase ammunition")
                if shot_state.get("weaponAmmo", 0) < 18:
                    raise RuntimeError("range purchase shot mode did not expose restocked ammunition")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("range purchase shot mode left objective chevrons visible")
            if shot_mode == "rangepractice":
                if shot_state.get("rangeTargetCount", 0) < 5:
                    raise RuntimeError("range practice shot mode did not expose enough targets")
                if not shot_state.get("targetPracticeFired"):
                    raise RuntimeError("range practice shot mode did not fire")
                if shot_state.get("rangeTargetHitsCreated", 0) < 1:
                    raise RuntimeError("range practice shot mode did not hit a target")
                if shot_state.get("ammoAfter", 0) >= shot_state.get("ammoBefore", 0):
                    raise RuntimeError("range practice shot mode did not consume ammunition")
                if shot_state.get("wanted", 0) != 0:
                    raise RuntimeError("range practice shot mode raised wanted level")
                if not shot_state.get("weaponViewVisible"):
                    raise RuntimeError("range practice shot mode did not show weapon view model")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("range practice shot mode left objective chevrons visible")
            if shot_mode == "weaponfx":
                if not shot_state.get("targetPracticeFired"):
                    raise RuntimeError("weapon effects shot mode did not fire")
                if shot_state.get("rangeTargetHitsCreated", 0) < 1:
                    raise RuntimeError("weapon effects shot mode did not hit a target")
                if shot_state.get("spentCasingsCreated", 0) < 1:
                    raise RuntimeError("weapon effects shot mode did not eject a casing")
                if shot_state.get("spentCasingsVisible", 0) < 1:
                    raise RuntimeError("weapon effects shot mode did not keep casing visible")
                if shot_state.get("weaponRecoil", 0) <= 0:
                    raise RuntimeError("weapon effects shot mode did not expose recoil")
                if shot_state.get("activeTracers", 0) < 1:
                    raise RuntimeError("weapon effects shot mode did not keep tracer visible")
                if shot_state.get("wanted", 0) != 0:
                    raise RuntimeError("weapon effects shot mode raised wanted level")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("weapon effects shot mode left objective chevrons visible")
            if shot_mode == "fuel":
                if shot_state.get("serviceStationDetails", 0) < 45:
                    raise RuntimeError("fuel shot mode did not expose service station detail")
                if shot_state.get("serviceStoreDetails", 0) < 30:
                    raise RuntimeError("fuel shot mode did not expose convenience-store detail")
                if not shot_state.get("purchaseSucceeded"):
                    raise RuntimeError("fuel shot mode did not complete a fuel purchase")
                if shot_state.get("cashDelta") != -65:
                    raise RuntimeError("fuel shot mode did not charge the expected cash")
                if shot_state.get("fuelAfter", 0) <= shot_state.get("fuelBefore", 0):
                    raise RuntimeError("fuel shot mode did not increase fuel")
                if shot_state.get("fuel", 0) < 99:
                    raise RuntimeError("fuel shot mode did not fill the tank")
                if shot_state.get("wanted", 0) != 0:
                    raise RuntimeError("fuel shot mode left wanted heat active")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("fuel shot mode left objective chevrons visible")
            if shot_mode == "hospital":
                if shot_state.get("hospitalDetails", 0) < 75:
                    raise RuntimeError("hospital shot mode did not expose enough emergency entrance detail")
                if shot_state.get("stagedTrafficKind") != "ambulance":
                    raise RuntimeError("hospital shot mode did not stage an ambulance variant")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("hospital shot mode left objective chevrons visible")
            if shot_mode == "turnsignals":
                if shot_state.get("vehicleSignalDetails", 0) < 120:
                    raise RuntimeError("turn signal shot mode did not expose enough vehicle signal detail")
                if shot_state.get("trafficTurnSignalsActive", 0) < 3:
                    raise RuntimeError("turn signal shot mode did not stage active traffic indicators")
                if shot_state.get("stagedSignalVehicles", 0) < 3:
                    raise RuntimeError("turn signal shot mode did not stage enough traffic vehicles")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("turn signal shot mode left objective chevrons visible")
            if shot_mode == "exhaust":
                if shot_state.get("exhaustDetails", 0) < 60:
                    raise RuntimeError("exhaust shot mode did not expose tailpipe details")
                if shot_state.get("exhaustPuffs", 0) < 8:
                    raise RuntimeError("exhaust shot mode did not show exhaust puffs")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("exhaust shot mode left objective chevrons visible")
            if shot_mode == "debris":
                if shot_state.get("collisionDebrisSpawned", 0) < 10:
                    raise RuntimeError("debris shot mode did not spawn collision debris")
                if shot_state.get("collisionDebrisVisible", 0) < 8:
                    raise RuntimeError("debris shot mode did not show active collision debris")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("debris shot mode left objective chevrons visible")
            if shot_mode == "construction":
                if shot_state.get("constructionDetails", 0) < 55:
                    raise RuntimeError("construction shot mode did not expose roadwork details")
                if shot_state.get("constructionWorkerDetails", 0) < 30:
                    raise RuntimeError("construction shot mode did not expose hardhat crew detail")
                if shot_state.get("constructionCrew", 0) < 2:
                    raise RuntimeError("construction shot mode did not stage enough workers")
                if shot_state.get("constructionAnimatedWorkers", 0) < 2:
                    raise RuntimeError("construction shot mode did not expose animated worker tools")
                if shot_state.get("constructionDustPuffs", 0) < 6:
                    raise RuntimeError("construction shot mode did not expose tool dust puffs")
                if shot_state.get("constructionWorkerMotion", 0) <= 0.05:
                    raise RuntimeError("construction shot mode did not animate worker tools")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("construction shot mode left objective chevrons visible")
            if shot_mode == "station":
                if shot_state.get("serviceStationDetails", 0) < 45:
                    raise RuntimeError("station shot mode did not expose service station")
                if shot_state.get("serviceStoreDetails", 0) < 30:
                    raise RuntimeError("station shot mode did not expose convenience-store detail")
                if shot_state.get("serviceCarCareDetails", 0) < 25:
                    raise RuntimeError("station shot mode did not expose car-care air/vac details")
                if shot_state.get("servicePriceDetails", 0) < 7:
                    raise RuntimeError("station shot mode did not expose pump price displays")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("station shot mode left objective chevrons visible")
            if shot_mode == "radar":
                if shot_state.get("radarRoadGridLines", 0) < 6:
                    raise RuntimeError("radar shot mode did not draw road grid")
                if shot_state.get("routeChevronsVisible", 0) != 0:
                    raise RuntimeError("radar shot mode left objective chevrons visible")
            if shot_mode == "damage":
                if shot_state.get("vehicleDamageMarksVisible", 0) < 6:
                    raise RuntimeError("damage shot mode did not show vehicle damage marks")
                if shot_state.get("vehicleDamageExtrasVisible", 0) < 7:
                    raise RuntimeError("damage shot mode did not show crumpled vehicle details")
                if shot_state.get("playerAirbagsVisible", 0) < 4:
                    raise RuntimeError("damage shot mode did not show deployed airbags")
                if shot_state.get("playerFluidLeaksVisible", 0) < 3:
                    raise RuntimeError("damage shot mode did not show crash fluid leaks")
                if shot_state.get("playerCrashDebrisVisible", 0) < 9:
                    raise RuntimeError("damage shot mode did not show crash debris field")
                if shot_state.get("playerCrashWarningsVisible", 0) < 5:
                    raise RuntimeError("damage shot mode did not show crash warning flares")
                if shot_state.get("playerEngineFiresVisible", 0) < 1:
                    raise RuntimeError("damage shot mode did not show critical engine fire")
                if not shot_state.get("playerHazardLightsArmed") or shot_state.get("playerHazardSignalsVisible", 0) < 6:
                    raise RuntimeError("damage shot mode did not show crash hazard lights")
            if shot_mode == "race":
                if not shot_state.get("raceActive"):
                    raise RuntimeError("race shot mode did not activate race")
                if shot_state.get("raceElapsed", 0) <= 0:
                    raise RuntimeError("race shot mode did not expose race timer")
                if shot_state.get("missionMarkerDetails", 0) < 15:
                    raise RuntimeError("race shot mode did not expose mission marker details")
                if shot_state.get("raceCourseDetails", 0) < 15:
                    raise RuntimeError("race shot mode did not expose checkpoint gantry/timer details")
                if shot_state.get("missionMarkerPropsVisible", 0) < 1:
                    raise RuntimeError("race shot mode did not show mission marker prop")
        if shot_mode == "hydrant":
            canvas_data_url = page.evaluate("document.querySelector('#game').toDataURL('image/png')")
            screenshot_path.write_bytes(base64.b64decode(canvas_data_url.split(",", 1)[1]))
        else:
            page.screenshot(path=str(screenshot_path), full_page=True)
        story_gameplay = None
        race_gameplay = None
        if shot_mode == "story":
            story_gameplay = page.evaluate("window.__OPEN_CITY_TEST__.runStoryMissionTest()")
        if shot_mode == "race":
            race_gameplay = page.evaluate("window.__OPEN_CITY_TEST__.runRaceMissionTest()")
        deep_gameplay = page.evaluate("window.__OPEN_CITY_TEST__.runDeepGameplayTest()")
        browser.close()

    if browser_errors:
        raise RuntimeError("browser console/page errors: " + "; ".join(browser_errors))
    if not pixels["ok"]:
        raise RuntimeError("canvas pixel check failed: " + json.dumps(pixels))

    report = {
        "url": smoke_url,
        "state": state,
        "pixels": pixels,
        "shotMode": shot_mode,
        "shotState": shot_state,
        "storyGameplay": story_gameplay,
        "raceGameplay": race_gameplay,
        "deepGameplay": deep_gameplay,
        "screenshot": str(screenshot_path),
    }
    report_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    manifest = []
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    manifest.append(
        {
            "label": label,
            "shotMode": shot_mode,
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "report": str(report_path),
            "screenshot": str(screenshot_path),
            "stateSummary": {
                "sceneObjects": state.get("sceneObjects"),
                "wanted": state.get("wanted"),
                "fuel": (shot_state or state).get("fuel"),
                "weaponAmmo": (shot_state or state).get("weaponAmmo"),
                "weaponMaxAmmo": (shot_state or state).get("weaponMaxAmmo"),
                "weaponRecoil": (shot_state or state).get("weaponRecoil"),
                "spentCasingsVisible": (shot_state or state).get("spentCasingsVisible"),
                "traffic": state.get("traffic"),
                "trafficVariantDetails": (shot_state or state).get("trafficVariantDetails"),
                "trafficTaxiDetails": (shot_state or state).get("trafficTaxiDetails"),
                "trafficBusDetails": (shot_state or state).get("trafficBusDetails"),
                "trafficMotorcycleDetails": (shot_state or state).get("trafficMotorcycleDetails"),
                "trafficMotorcycles": (shot_state or state).get("trafficMotorcycles"),
                "motorcycleHeadlightBeamsVisible": (shot_state or state).get("motorcycleHeadlightBeamsVisible"),
                "motorcycleWheelMotionBlurs": (shot_state or state).get("motorcycleWheelMotionBlurs"),
                "motorcycleTurnSignals": (shot_state or state).get("motorcycleTurnSignals"),
                "trafficAmbulanceDetails": (shot_state or state).get("trafficAmbulanceDetails"),
                "trafficFireTruckDetails": (shot_state or state).get("trafficFireTruckDetails"),
                "trafficTurnSignalsActive": (shot_state or state).get("trafficTurnSignalsActive"),
                "pedestrians": state.get("pedestrians"),
                "panickingPedestrians": (shot_state or state).get("panickingPedestrians"),
                "crosswalkPedestrians": (shot_state or state).get("crosswalkPedestrians"),
                "crosswalkActivePedestrians": (shot_state or state).get("crosswalkActivePedestrians"),
                "crosswalkBehaviorDetails": (shot_state or state).get("crosswalkBehaviorDetails"),
                "crosswalkSignalWalkOpen": (shot_state or state).get("crosswalkSignalWalkOpen"),
                "liveCountdownDisplays": (shot_state or state).get("liveCountdownDisplays"),
                "walkCountdownDisplays": (shot_state or state).get("walkCountdownDisplays"),
                "focusedCountdownValue": (shot_state or state).get("focusedCountdownValue"),
                "signageDetails": (shot_state or state).get("signageDetails"),
                "billboardDetails": (shot_state or state).get("billboardDetails"),
                "readableBillboards": (shot_state or state).get("readableBillboards"),
                "nightlifeDetails": (shot_state or state).get("nightlifeDetails"),
                "storeInteriorDetails": (shot_state or state).get("storeInteriorDetails"),
                "storeCheckoutDetails": (shot_state or state).get("storeCheckoutDetails"),
                "sidewalkCafeDetails": (shot_state or state).get("sidewalkCafeDetails"),
                "roadDamageDetails": (shot_state or state).get("roadDamageDetails"),
                "laneMarkingDetails": (shot_state or state).get("laneMarkingDetails"),
                "roadReflectorDetails": (shot_state or state).get("roadReflectorDetails"),
                "intersectionDetails": (shot_state or state).get("intersectionDetails"),
                "crossingSignalDetails": (shot_state or state).get("crossingSignalDetails"),
                "crossingCountdownDetails": (shot_state or state).get("crossingCountdownDetails"),
                "roadblocks": (shot_state or state).get("roadblocks"),
                "roadblockDetails": (shot_state or state).get("roadblockDetails"),
                "roadblockSignDetails": (shot_state or state).get("roadblockSignDetails"),
                "roadblockCruiserDetails": (shot_state or state).get("roadblockCruiserDetails"),
                "roadblockCruisersVisible": (shot_state or state).get("roadblockCruisersVisible"),
                "roadblockOfficerDetails": (shot_state or state).get("roadblockOfficerDetails"),
                "roadblockOfficersVisible": (shot_state or state).get("roadblockOfficersVisible"),
                "roadblockFloodlightDetails": (shot_state or state).get("roadblockFloodlightDetails"),
                "roadblockFloodlightsVisible": (shot_state or state).get("roadblockFloodlightsVisible"),
                "spikeStripDetails": (shot_state or state).get("spikeStripDetails"),
                "spikeStripHits": (shot_state or state).get("spikeStripHits"),
                "spikeStripSparks": (shot_state or state).get("spikeStripSparks"),
                "tireDamageTimer": (shot_state or state).get("tireDamageTimer"),
                "terrainDetails": (shot_state or state).get("terrainDetails"),
                "mountainDetails": (shot_state or state).get("mountainDetails"),
                "trailMarkerDetails": (shot_state or state).get("trailMarkerDetails"),
                "headlightDetails": (shot_state or state).get("headlightDetails"),
                "headlightBeamsVisible": (shot_state or state).get("headlightBeamsVisible"),
                "policeDetails": (shot_state or state).get("policeDetails"),
                "policeLiveryDetails": (shot_state or state).get("policeLiveryDetails"),
                "policeReflectionDetails": (shot_state or state).get("policeReflectionDetails"),
                "policeContactDetails": (shot_state or state).get("policeContactDetails"),
                "policeSpotlightDetails": (shot_state or state).get("policeSpotlightDetails"),
                "activePoliceSpotlights": (shot_state or state).get("activePoliceSpotlights"),
                "activeSirenReflections": (shot_state or state).get("activeSirenReflections"),
                "activeSirenGlows": (shot_state or state).get("activeSirenGlows"),
                "waterRippleDetails": (shot_state or state).get("waterRippleDetails"),
                "boatWakeDetails": (shot_state or state).get("boatWakeDetails"),
                "boatNavLightDetails": (shot_state or state).get("boatNavLightDetails"),
                "beachDetails": (shot_state or state).get("beachDetails"),
                "shorelineFoamDetails": (shot_state or state).get("shorelineFoamDetails"),
                "marinaMooringDetails": (shot_state or state).get("marinaMooringDetails"),
                "servicePriceDetails": (shot_state or state).get("servicePriceDetails"),
                "serviceCarCareDetails": (shot_state or state).get("serviceCarCareDetails"),
                "serviceStoreDetails": (shot_state or state).get("serviceStoreDetails"),
                "urbanProps": (shot_state or state).get("urbanProps"),
                "hydrants": (shot_state or state).get("hydrants"),
                "hydrantDetails": (shot_state or state).get("hydrantDetails"),
                "hydrantSprayDetails": (shot_state or state).get("hydrantSprayDetails"),
                "hydrantSprayActivations": (shot_state or state).get("hydrantSprayActivations"),
                "hydrantSprayActivationsCreated": (shot_state or state).get("hydrantSprayActivationsCreated"),
                "activeHydrantSprays": (shot_state or state).get("activeHydrantSprays"),
                "activeHydrantDroplets": (shot_state or state).get("activeHydrantDroplets"),
                "activeHydrantBurstVisuals": (shot_state or state).get("activeHydrantBurstVisuals"),
                "hydrantShowcaseVisible": (shot_state or state).get("hydrantShowcaseVisible"),
                "hydrantOverlayVisible": (shot_state or state).get("hydrantOverlayVisible"),
                "hydrantOverlayDomVisible": (shot_state or state).get("hydrantOverlayDomVisible"),
                "hydrantOverlayWebglVisible": (shot_state or state).get("hydrantOverlayWebglVisible"),
                "hydrantOverlayPixels": (shot_state or state).get("hydrantOverlayPixels"),
                "hydrantOverlayPixelCheck": (shot_state or state).get("hydrantOverlayPixelCheck"),
                "hydrantOverlayDomCheck": (shot_state or state).get("hydrantOverlayDomCheck"),
                "hydrantWebglPixelCheck": (shot_state or state).get("hydrantWebglPixelCheck"),
                "streetClutterDetails": (shot_state or state).get("streetClutterDetails"),
                "streetVendorDetails": (shot_state or state).get("streetVendorDetails"),
                "windLitterDetails": (shot_state or state).get("windLitterDetails"),
                "windLitterAnimated": (shot_state or state).get("windLitterAnimated"),
                "transitQueueDetails": (shot_state or state).get("transitQueueDetails"),
                "busRouteMapDetails": (shot_state or state).get("busRouteMapDetails"),
                "busStopDetails": (shot_state or state).get("busStopDetails"),
                "busBoardingDetails": (shot_state or state).get("busBoardingDetails"),
                "busOpenDoors": (shot_state or state).get("busOpenDoors"),
                "maxBusDoorOpenAmount": (shot_state or state).get("maxBusDoorOpenAmount"),
                "stagedTransitRiders": (shot_state or state).get("stagedTransitRiders"),
                "bikeRackDetails": (shot_state or state).get("bikeRackDetails"),
                "hospitalDetails": (shot_state or state).get("hospitalDetails"),
                "fireStationDetails": (shot_state or state).get("fireStationDetails"),
                "policePrecinctDetails": (shot_state or state).get("policePrecinctDetails"),
                "civicPlazaDetails": (shot_state or state).get("civicPlazaDetails"),
                "suburbDetails": (shot_state or state).get("suburbDetails"),
                "industrialDetails": (shot_state or state).get("industrialDetails"),
                "railDetails": (shot_state or state).get("railDetails"),
                "railGateDetails": (shot_state or state).get("railGateDetails"),
                "railGateArms": (shot_state or state).get("railGateArms"),
                "railGateLoweredArms": (shot_state or state).get("railGateLoweredArms"),
                "railGateTipLights": (shot_state or state).get("railGateTipLights"),
                "railGateMotionDelta": (shot_state or state).get("railGateMotionDelta"),
                "bankDetails": (shot_state or state).get("bankDetails"),
                "motelDetails": (shot_state or state).get("motelDetails"),
                "parkDetails": (shot_state or state).get("parkDetails"),
                "drainDetails": (shot_state or state).get("drainDetails"),
                "impoundDetails": (shot_state or state).get("impoundDetails"),
                "rangeDetails": (shot_state or state).get("rangeDetails"),
                "rangeTargetHits": (shot_state or state).get("rangeTargetHits"),
                "constructionDetails": (shot_state or state).get("constructionDetails"),
                "constructionWorkerDetails": (shot_state or state).get("constructionWorkerDetails"),
                "constructionCrew": (shot_state or state).get("constructionCrew"),
                "constructionAnimatedWorkers": (shot_state or state).get("constructionAnimatedWorkers"),
                "constructionDustPuffs": (shot_state or state).get("constructionDustPuffs"),
                "constructionWorkerMotion": (shot_state or state).get("constructionWorkerMotion"),
                "streetSignDetails": (shot_state or state).get("streetSignDetails"),
                "regulatorySignDetails": (shot_state or state).get("regulatorySignDetails"),
                "parkingMeterDetails": (shot_state or state).get("parkingMeterDetails"),
                "parkingMeterStatusDetails": (shot_state or state).get("parkingMeterStatusDetails"),
                "parkingTicketDetails": (shot_state or state).get("parkingTicketDetails"),
                "missionMarkerDetails": (shot_state or state).get("missionMarkerDetails"),
                "raceCourseDetails": (shot_state or state).get("raceCourseDetails"),
                "missionMarkerPropsVisible": (shot_state or state).get("missionMarkerPropsVisible"),
                "storyBriefingVisible": (shot_state or state).get("storyBriefingVisible"),
                "bulletImpactDetails": (shot_state or state).get("bulletImpactDetails"),
                "bulletImpactMarksVisible": (shot_state or state).get("bulletImpactMarksVisible"),
                "vehicleDamageExtraDetails": (shot_state or state).get("vehicleDamageExtraDetails"),
                "vehicleDamageExtrasVisible": (shot_state or state).get("vehicleDamageExtrasVisible"),
                "vehicleAirbagDetails": (shot_state or state).get("vehicleAirbagDetails"),
                "playerAirbagsVisible": (shot_state or state).get("playerAirbagsVisible"),
                "vehicleFluidLeakDetails": (shot_state or state).get("vehicleFluidLeakDetails"),
                "playerFluidLeaksVisible": (shot_state or state).get("playerFluidLeaksVisible"),
                "vehicleCrashDebrisDetails": (shot_state or state).get("vehicleCrashDebrisDetails"),
                "playerCrashDebrisVisible": (shot_state or state).get("playerCrashDebrisVisible"),
                "vehicleCrashWarningDetails": (shot_state or state).get("vehicleCrashWarningDetails"),
                "playerCrashWarningsVisible": (shot_state or state).get("playerCrashWarningsVisible"),
                "vehicleEngineFireDetails": (shot_state or state).get("vehicleEngineFireDetails"),
                "playerEngineFiresVisible": (shot_state or state).get("playerEngineFiresVisible"),
                "vehicleDoorDetails": (shot_state or state).get("vehicleDoorDetails"),
                "playerOpenDoors": (shot_state or state).get("playerOpenDoors"),
                "vehicleSignalDetails": (shot_state or state).get("vehicleSignalDetails"),
                "playerHazardLightsArmed": (shot_state or state).get("playerHazardLightsArmed"),
                "playerHazardSignalsVisible": (shot_state or state).get("playerHazardSignalsVisible"),
                "vehicleInteriorDetails": (shot_state or state).get("vehicleInteriorDetails"),
                "playerInteriorDetails": (shot_state or state).get("playerInteriorDetails"),
                "vehicleDashboardDetails": (shot_state or state).get("vehicleDashboardDetails"),
                "playerDashboardGauges": (shot_state or state).get("playerDashboardGauges"),
                "dashboardNeedleSpread": (shot_state or state).get("dashboardNeedleSpread"),
                "wheelTrimDetails": (shot_state or state).get("wheelTrimDetails"),
                "playerWheelTrim": (shot_state or state).get("playerWheelTrim"),
                "playerWheelSpin": (shot_state or state).get("playerWheelSpin"),
                "playerFrontWheelSteer": (shot_state or state).get("playerFrontWheelSteer"),
                "playerWheelMotionBlurs": (shot_state or state).get("playerWheelMotionBlurs"),
                "licensePlateDetails": (shot_state or state).get("licensePlateDetails"),
                "playerLicensePlates": (shot_state or state).get("playerLicensePlates"),
                "windshieldWiperDetails": (shot_state or state).get("windshieldWiperDetails"),
                "activeWindshieldWipers": (shot_state or state).get("activeWindshieldWipers"),
                "collisionDebrisDetails": (shot_state or state).get("collisionDebrisDetails"),
                "collisionDebrisVisible": (shot_state or state).get("collisionDebrisVisible"),
                "exhaustDetails": (shot_state or state).get("exhaustDetails"),
                "exhaustPuffs": (shot_state or state).get("exhaustPuffs"),
                "heliDownwashDetails": (shot_state or state).get("heliDownwashDetails"),
                "heliDownwashPuffs": (shot_state or state).get("heliDownwashPuffs"),
                "heliSearchlightDetails": (shot_state or state).get("heliSearchlightDetails"),
                "heliSearchlightVisible": (shot_state or state).get("heliSearchlightVisible"),
                "heliNavLightDetails": (shot_state or state).get("heliNavLightDetails"),
                "activeHeliNavLights": (shot_state or state).get("activeHeliNavLights"),
                "policeHeliLightDetails": (shot_state or state).get("policeHeliLightDetails"),
                "activePoliceHeliLights": (shot_state or state).get("activePoliceHeliLights"),
                "planeWakeDetails": (shot_state or state).get("planeWakeDetails"),
                "planeWakePuffs": (shot_state or state).get("planeWakePuffs"),
                "planeNavLightDetails": (shot_state or state).get("planeNavLightDetails"),
                "activePlaneNavLights": (shot_state or state).get("activePlaneNavLights"),
                "tireSmokeDetails": (shot_state or state).get("tireSmokeDetails"),
                "tireSmokePuffs": (shot_state or state).get("tireSmokePuffs"),
                "airportDetails": (shot_state or state).get("airportDetails"),
                "aircraftDetails": (shot_state or state).get("aircraftDetails"),
                "airportLightingDetails": (shot_state or state).get("airportLightingDetails"),
                "runwayMarkingDetails": (shot_state or state).get("runwayMarkingDetails"),
                "pedestrianDetails": (shot_state or state).get("pedestrianDetails"),
                "pedestrianAccessoryDetails": (shot_state or state).get("pedestrianAccessoryDetails"),
                "pedestrianPanicDetails": (shot_state or state).get("pedestrianPanicDetails"),
                "umbrellaDetails": (shot_state or state).get("umbrellaDetails"),
                "umbrellasVisible": (shot_state or state).get("umbrellasVisible"),
                "waterfrontDetails": (shot_state or state).get("waterfrontDetails"),
                "facadeDetails": (shot_state or state).get("facadeDetails"),
                "facadeFixtureDetails": (shot_state or state).get("facadeFixtureDetails"),
                "lightPools": (shot_state or state).get("lightPools"),
                "nightSkyDetails": (shot_state or state).get("nightSkyDetails"),
                "moonVisible": (shot_state or state).get("moonVisible"),
                "starsVisible": (shot_state or state).get("starsVisible"),
                "lightningDetails": (shot_state or state).get("lightningDetails"),
                "lightningBoltsVisible": (shot_state or state).get("lightningBoltsVisible"),
                "lightningFlash": (shot_state or state).get("lightningFlash"),
                "puddles": (shot_state or state).get("puddles"),
                "rainSplashDetails": (shot_state or state).get("rainSplashDetails"),
                "rainSplashesVisible": (shot_state or state).get("rainSplashesVisible"),
                "wetRoadDetails": (shot_state or state).get("wetRoadDetails"),
                "wetRoadReflectionsVisible": (shot_state or state).get("wetRoadReflectionsVisible"),
                "tireSprayPuffs": (shot_state or state).get("tireSprayPuffs"),
                "serviceStationDetails": (shot_state or state).get("serviceStationDetails"),
                "radarRoadGridLines": (shot_state or state).get("radarRoadGridLines"),
                "vehicle": (shot_state or state).get("vehicle"),
            },
        }
    )
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
