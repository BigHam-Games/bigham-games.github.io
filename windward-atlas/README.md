# Windward Atlas

Open Windward Atlas.html in a browser with WebGL. The self-contained game runs offline. The editable HTML, CSS, and JavaScript are in dist/.

## Controls

- Arrow keys move or swim. On a skiff, up and down row and left and right steer.
- Drag to orbit the camera. Shift moves faster, and Space jumps on land.
- Press E to observe wildlife, collect clothing, board or leave a skiff, or climb onto a nearby dock.
- Press M for the atlas, J for the field journal, or C for the wardrobe. Touch screens have onscreen movement, jump, and interaction controls.

## Exploring

The atlas measures great-circle distances on a planet with Earth's mean radius. Each of the six destinations has a procedural walking area, climate-specific architecture, and two observable creatures. Skiffs and walkable docks are available in the Reach, at Tideglass, and in the Rainveil Basin. Walk into deep water to swim. The field journal has clues for finding both hidden waterfalls. Pick up a new outfit at each settlement's cloth rack.

Weather cycles through clear skies, stronger winds, showers or snow where appropriate, and golden light. Wildlife records, waterfall discoveries, collected outfits, and the equipped outfit save to the current browser. Rendering is capped at 60 fps.

## Graphics

Sunlight casts shadows from the terrain, trees, buildings, and characters. Nearby water reflects the scenery, with ripples and weather affecting the reflection. The renderer generates stone, grass, wood, cloth, and foliage materials from world coordinates. The traveler and wildlife use jointed limbs with separate planted and swing phases.
