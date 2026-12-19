# Mimi’s Kitchen V2

## Apply the update

Use the original working Mimi’s Kitchen folder. The separate music update is unnecessary. Back up your project, then extract this patch into the folder that already contains index.html. Merge assets and replace matching files. Keep all other original files, including the manifest, app icons, font and original artwork. The patch alone is not a standalone game.

For GitHub Pages, commit the merged files to the existing Pages source directory. Keep index.html beside sw.js. Use the HTTPS site online once after deployment. Wait for the new service worker to install, then close and reopen any old tabs or the installed app. Confirm the blue Ice Cream button appears before going offline. For local testing serve the merged folder through localhost. No build command, API key or backend is required.

On Android, open the site in Chrome and choose Install app or Add to Home screen. On iPhone, open in Safari, choose Share and Add to Home Screen, then open from the new icon while online. Clearing browser site data removes cached files, settings and the local gallery.

## Play

Select one of the four food cards. On recipe grids use arrows or swipe. Tap ingredients to place them or drag to choose a spot. Page through the ingredient trays with the yellow arrows. The green button finishes the current step. Home keeps an unfinished creation in memory for each station until reload. Finish tasting to replay or choose another recipe.

- Milk Tea — choose a cup, hold dispensers for repeated doses, stir and decorate. Use the phone button to enable motion on supported devices. Start upright, tilt gently to sip and return upright to pause. Hold securely away from the face. A paw tap works without sensors.
- Pizza — mix, knead, roll, sauce and decorate. Use the oven in order. Open the door, slide the tray in, close it, turn on the heat, wait or tap to finish baking, open and remove. Cool, use the cutter, then lift slices. Choose four, six or eight cuts using the numbered wheels.
- Cake — mix and fill a mold, bake and cool before adding layers, icing, decorations and candles. Drag to pipe cream. Blow or tap the paw, then drag the toy knife or tap to slice. Use the fork or share with Mimi.
- Ice Cream — choose soft serve, scoops, popsicles or sundae. Pick flavor and container. Tap or hold the dispenser. The ice pops use a freezer step. Decorate and taste or share.
- Tap Mimi’s logo or the upper-left dots for the Playroom. Explore kitchen objects, dress Mimi, wash dishes, start a birthday cake, choose a surprise or open the local album. The album holds up to 24 creations, subject to local storage capacity. Stickers stay with the saved picture. The green button recreates the saved recipe for editing.

## Parent controls

Hold the upper-right settings button on Home for 1.2 seconds. Change music, effects volume, voice, language, motion, microphone, vibration, graphics, reduced motion and birthday number. Hold the clear button to empty the album. The speaker button is master quiet mode. Mimi’s Little Whisk loops after interaction and pauses in the background. Optional speech uses an installed local English voice if available. Cebuano mode changes the phrases. Pronunciation depends on the device.

Motion, vibration and microphone support vary by browser. Microphone access is off by default. Enable it in settings and tap the mic during cooling or candles. The game measures sustained sound level locally. Other loud sounds can trigger the effect. It makes no recordings and uploads no audio. Listening stops on completion, timeout, leaving the activity or hiding the app. Use the picture buttons when access is unavailable. No camera, ads, purchases, analytics or external runtime requests.

## Verification scope

Local Chromium checks under a nested V2 path covered the four main tap journeys, four ice cream modes, all 40 recipe or mode selections through programmatic rendering, oven, freezer, replay, six slices, interrupted holds, ingredient dragging, cream piping, cutting, playroom, gallery, saved mute, offline reload and music. Sensor tests used synthetic orientation and audio plus denied permissions. Layout checks used 320×568, 375×812, 390×844, 412×915, 568×320, 844×390 and 768×1024.

The illustrations are layered 2D sprites with simulated movement. The visual boards are design references. Actual assets and positions vary. Physical iPhone and Android installation, safe areas, microphone thresholds, tilt calibration, speaker levels and sustained 60 FPS still need device testing. For later deployments update the version in sw.js and include any new runtime files in its list.
