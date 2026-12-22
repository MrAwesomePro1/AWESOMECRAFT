# BlockVerse Studio — Update 33

Choose **Bases → Player Base** in the Toolbox and click or tap the platform. Select the base and choose **Furnish base**. Use normal placement, move, delete, undo, and object properties inside the room; **Back to world** returns to the exterior. Each base holds up to 32 objects. Choose **Shops → Market Shop** for a wooden booth with a striped canopy, mesh SHOP sign and shopkeeper. Its greeting is editable in Properties; placing the booth does not charge visitors. Save, export, shared projects and publishing include its furnishings. Only the shared project owner can modify a base or its contents.

Choose **Publish to BlockVerse**, sign in to the account that owns the world, and confirm. Players opening the published Studio game explore a read-only copy: approach a base, press **E** or tap **Enter**, and use the green mat to go outside. Studio visits are individual explorations, not synchronized multiplayer rooms.

## Update 29 — Build together

Build together creates a persistent online project on the existing Robox Public Rooms service. Owners can issue one-use, 24-hour invitation links for editors or viewers, change permissions, remove helpers, cancel pending invites, and delete the shared project. Invitation links grant access, not verified identity; display names are self-chosen. Membership credentials stay in browser storage and are never exported with world files. Clearing storage loses that device's access; invite a second device before clearing an owner's data. Up to 20 project members can join.

Shared edits synchronize about every two seconds while editing (not during play tests or unfinished property input). Independent object changes merge using server revision checks. Conflicting changes preserve the local world as a separate saved conflict copy before loading the shared state. Offline changes are retained with their base version and retried on reconnect. Undo history resets after remote edits to avoid undoing a teammate's work. Owners set Created by and Contributors; those display credits stay separate from project ownership and travel through imports, exports, and Robox transfers. The main Robox Create World button was removed; Studio remains the place to create worlds.

A separate, browser-based 3D world editor. Built-in low-poly food, animals, NPCs, nature, props, and primitive parts are made from real meshes. The bundled Three.js engine is MIT-licensed (see vendor/THREE-LICENSE.txt). No external asset downloads are required at runtime.

Choose an item, then click, right-click, or tap the platform. Drag to orbit, shift-drag to pan, and scroll or use the zoom buttons. Select objects in the view or Explorer; edit positions, rotation, uniform scale, tint, behavior, and proximity dialogue. Use Move followed by a platform tap, or enter coordinates. Undo/redo covers world edits. Select several items and use Make selection an asset to combine up to 80 model parts.

Play test uses the local Robox avatar passed from the main game. WASD/arrows and on-screen buttons move the character; Space or Jump jumps. Animals can wander or follow, food can be collected, and NPCs can display proximity dialogue. This is a single-player ground-plane sandbox: objects are decorative and do not yet provide platform collision, scripts, or multiplayer synchronization.

Projects and custom assets save in this browser, per local workspace. Export .roboxworld files to back up or share them across devices. Import accepts declarative, validated geometry, never scripts. Send to Robox opens the main game's normal sign-in/guest screen and transfers a draft after entry; existing Studio drafts can be reopened for editing. No account is created automatically. Published Studio worlds retain their geometry and interiors. The world-file export is a portable alternative.

Offline: open Studio once online and wait for Ready for offline use. Reopen it in the same browser when offline. Clearing site storage removes cached files and local projects. Export backups first. ES modules require HTTP(S), so double-clicking index.html from a ZIP is not supported for Studio. To run the source download, serve its parent folder with a static HTTP server and open robox-studio/; the public website needs no local server.

Limits: 400 objects, 6,000 model parts per world, 80 parts per reusable asset, 100 custom assets per workspace, 4 MB imported files, platform sizes 12–10,000. These keep large scenes manageable on mobile devices. Resize a platform in World settings. Expanding it does not generate thousands of geometry tiles.
