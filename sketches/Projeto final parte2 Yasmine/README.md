---
title: Through the Looking Glass
tags: [AI, Claude, WEBGL, 3D, animation, storytelling, fantasy, fragrance]
collection: projeto final/Yasmine Aissa/2
---

# Through the Looking Glass

## Concept

For my final project, I want to create a short cinematic advertisement for a fictional perfume. The inspiration comes from the aesthetics of fairy tales : an old house, a mysterious mirror, a snow-covered forest, a white owl, and an enchanted red apple.

The idea is to tell a visual story. The mirror acts as a gateway to a fantasy world. An owl guides the main character through the forest towards a glowing apple, which will eventually be revealed as the symbol of the perfume.

The working title is **Through the Looking Glass**. The perfume's name and visual identity may still change during the development process.

## First Implementation — Part 1

This first version is a 44-second horizontal (16:9) film that establishes the atmosphere and the narrative structure, in four scenes:

1. **The house** : an old room with a rug, a bookshelf, an armchair, a lamp, a moonlit window and a mysterious mirror. The camera moves towards the mirror while a silhouette raises her hand to it and the glass starts to glow.
2. **The mirror** : a flash of white light hides the crossing into another world.
3. **The forest** : a snowy pine forest with falling snow and a mist effect (distant trees fade into the colour of the fog). The silhouette walks along a winding path, guided by a white owl with flapping wings. A red glow can be seen far ahead.
4. **The apple** : the glowing red apple, with a halo and floating sparkles, while the owl circles it. The title appears at the end.

The project uses p5.js in WEBGL mode. Everything is created in code with 3D primitives (boxes, planes, spheres, ellipsoids, cylinders), transformations, materials, lights and animation. A simple timeline controls the cameras, lights and movements. This first submission is a visual study : the main character is still a simple silhouette, and the owl and the environment will be refined.

## Second Implementation — Part 2

For the second version, I focused on making the journey more detailed and cinematic, while developing the characters and the final reveal.

The main improvements are :

1. **A snowy labyrinth** : I added a 3D labyrinth made of snow-covered hedges, with small fairy lights. The path is designed as a continuous route that leads from the labyrinth into the forest.
2. **A more detailed main character** : the silhouette has become a character wearing a red cloak, with visible legs, a face and a hood. She now walks along the path with animated movements and carries a glowing lantern.
3. **A more detailed owl** : I improved its model with facial details, feathers, eyes and more elaborate wings. Its flight follows the character and guides her through the labyrinth and the forest.
4. **More cinematic camera movements** : the camera now follows the character along her journey. I also added a closer shot of the owl in flight before returning to the main tracking shot.
5. **A new final transformation** : the red apple gradually transforms into a perfume bottle. The bottle has a transparent glass body, red liquid, a golden collar and cap, and a small leaf detail. The lighting and sparkles emphasize the transformation.

The project is built with p5.js in WEBGL mode. The characters, objects and environments are created directly in code using 3D primitives, transformations, materials and lights. The labyrinth route is generated from a grid and smoothed using Chaikin corner cutting. A timeline controls the character's movement, the owl's flight, the camera and the visual effects.

## What I Plan to Add by the Third Submission

For the final version, I would like to focus on polishing the visual result and making the advertisement feel more complete, precise the characters.

1. **Visual refinement** : improve the 3D models, materials, textures and lighting, especially the perfume bottle, to give it a more realistic and elegant appearance.
2. **Visual effects** : improve the snow, mist, reflections and magical particles. I would also like to experiment with shaders and post-processing effects.
3. **Final editing** : refine the camera transitions, timing and composition of each shot to make the story flow more naturally.
4. **Sound** : add an original or royalty-free soundtrack to reinforce the atmosphere and synchronize it with the visual sequence.
5. **Perfume identity** : finalize the perfume's visual identity and improve the final product reveal.

My goal is to create a short advertisement with a coherent fairy-tale atmosphere, cinematic framing, expressive lighting and a memorable final transformation.

## How to Use

Open `index.html` in your browser, or upload the ZIP file to p5Front and press Run. The film starts by itself.

- Space or click : pause / play
- R : restart

The sketch uses p5.js 2.3.2 via jsDelivr, so an internet connection is required.

## How It Was Made

I used p5.js in WEBGL mode. The house, mirror, trees, owl and apple are built directly in the code from 3D primitives, with transformations, materials and lighting. A timeline of about 44 seconds organizes the four scenes. Snow and sparkles are animated, and the end title is a 2D texture drawn once and placed in the 3D scene.

## Use of AI

I used Claude (Anthropic) to write the code and to explore procedural modeling techniques. The artistic direction, the narrative concept and the atmosphere (the fairy-tale universe, the mirror, the owl and the apple) were defined by me. This is a first implementation that will be developed and refined in the next submissions.

Author: Yasmine
