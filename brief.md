# Image Generator

## Context

We have an existing img2img workflow in stable diffusion/comfy UI running on localhost:8188.
Workflow is on workflow.json and it has the following inputs with the titles:
- input_image_1
- input_image_2
- input_positive_prompt
- input_negative_prompt
- output_file_prefix
- input_seed

It is basically an image to image workflow that accepts up to two images.

It is working through ComfyUI and saves images using the format:
{output_file_prefix}-{timestamp-format:%Y-%m-%d-%H%M%S}_00001_.png increasing suffix 00001 if there are duplicate same timestamps handled by the save image node.

## Your Job

Create a mobile-first application. Give me a recommended stack.
The idea is to have a main screen (after login) that has the fields:
- Prompt
  - User can input text manually or;
  - Select from previously selected prompts
  - Remembers what the last ran prompt was for that user
- Negative Prompt (optional)
  - Remembers the last ran prompt or;
  - Defaults to: "text, blurry, low quality, overexposed, harsh shadows, extra fingers deformed hands, extra hands, bad anatomy, watermark, text, logo, cartoon, anime style plastic skin, oversharpened"
  - This is usually hidden and is accessible below the prompt if the user clicks on "Set a Negative Prompt?" link button
- Add Image Button
  - Up to two images
  - automatically maps to input_image_1, and input_image_2
  - if no image is set, both input_image_1, and input_image_2 is disabled
  - if only 1 image is set, input_image_2 is disabled
  - Remembers the last ran images
  - Can select from previously selected images
- Configure seed? - link button
  - By default this should just randomize to a large 15 digit unsigned integer everytime
  - Configure seed opens a new screen where the user can input his own integer number
  - Or toggle: "Lock Seed" which will set a state where randomization is disabled

Actions:
- Use saved profile (see specs of save as prompt profile below)
- Save prompt profile
  - Prompt profiles are like saved combination of inputs, users can put a name in the profile and then refer to it later when used with "Use saved profile".
  - When a profile is selected, it'll populate the fields above based on what was last saved for it
  - Update prompt profile is available if a saved profile is currently in use
- View Saved Profile Output Gallery
  - When a saved profile is ran, it also records its own outputs that we can browse as a gallery
- Run prompt profile
  - If no prompt profile is selected, it'll ask for a name (or maybe default to the first sentence of the prompt? please advise) then automatically save as a prompt profile, then;
  - Run the comfy ui workflow
  - An id should be generated for the prompt profiles if not existing
  - the id will be appeneded to output_file_prefix.
  - Right now output_file_prefix is fixed to api/generated-, say the prompt profile's id is 1, then we replace the value of output_file_prefix to api/generated-00001. This is so that the sample generated image will be in the outputs folder under api/generated-00001-2026-04-17-221603_00001_.png for example. A dash is automatically added by the concatenate node so just keep output_file_prefix to api/generated-n where n is a the 0 padded prompt profile id.

Find a way to know if the workflow is currently running from ComfyUI, from what I can understand, what must be done is take the workflow.json as template, replace the values of the input nodes, then send it over as an API input to ComfyUI. But ComfyUI doesn't actually give a status (I'm not sure) so find a way to put a loading icon when something is generating.

This mobile-first application will just be accessed via browser on local LAN, maybe through tailscale via a port, but it's mostly just privately used.

All data must be saved through either and SQLite database, or in gitignored json files, users included, just hash the password.

User registration should be done via terminal here in the server, no registration in the application itself. So we just do something like node register.js and it'll ask for credentials.

It might be good to stick to just javascript the whole stack.

Apply general best practices, human readable code, DRY, good javascript design patterns - it doesn't have to be OOP, you can also do purely functional that uses higher order functions as long as everything is best practice for whatever stack you choose, it'll be up to you, but document it on a developer-notes.md

Do not leave traces of "claude" like co-authored by claude, we will push this and actual humans might collaborate later on.

Use env for sensitive stuff like the comfy ui host.

workflow.json must also be gitignored.

## Defaults

Some default saved profiles can be used with the following values:
Profile Name 01: Clothes Swap
Prompt:
```
Use Image 1 as the strict identity and body reference. Preserve the exact same face, head shape, facial features, skin tone, proportions, and body structure. Do not alter identity in any way.

Apply the outfit from Image 2 onto the subject from Image 1. Transfer only the clothing, preserving its design, structure, materials, colors, patterns, and layering accurately.

Ensure the clothing conforms naturally to the body from Image 1, with correct fit, tension, folds, and fabric behavior.

Maintain proper alignment of garments to the body (shoulders, chest, waist, hips), with realistic draping and physics.

Do not copy pose, composition, or identity from Image 2—only use it as a clothing reference.

Preserve the original pose, framing, and composition of Image 1.

Keep lighting and scene consistent with Image 1, adapting the clothing naturally into the existing environment.

Avoid distortion, warping, or fusion between body and clothing.
```

Negative Prompt: left default

Input Image 1: samples/base-body.png
Input Image 2: samples/sweater.png

Profile Name 02: Dark Floral Studio - High Fashion Gothic
Prompt:
```
Image 1: identity reference (face and body — must remain unchanged)
Image 2: clothing reference (burgundy gothic Victorian dress with sheer outer layer and black leotard structure)
((Use Image 1 as the strict identity reference. Preserve the exact same face, identity, facial structure, proportions, and body type. Do not alter or reinterpret the face in any way.))
((Apply the dress from Image 2 onto the subject from Image 1. Preserve the burgundy gothic Victorian design, including the sheer outer fabric and the black leotard-like inner structure, maintaining accurate transparency and layering.))
((Do NOT copy identity or pose from Image 2 — only use it for clothing reference.))

Studio setting with a dark floral backdrop (deep reds, blacks, and muted tones).
She stands in a sculpted editorial pose, body slightly twisted into an S-curve.
One hand under her chin, fingers poised elegantly, the other resting near her shoulder.
Controlled studio lighting with soft highlights and deep shadows, emphasizing texture and silhouette.
Expression intense yet composed, high-fashion editorial feel.
Dramatic, polished composition.
```
Negative Prompt: left default

Input Image 1: samples/base-portrait.png
Input Image 2: samples/burgundy-victorian-dress-see-through.png

## UI

Use standard, maybe tailwind existing components and make it easy to use as described in the requirments for the inputs. You have freedom to change a bit if you feel like it will make the UX better as long as requirements are met: up to two images can be uploaded/selected, and prompted, then output is viewed once ready