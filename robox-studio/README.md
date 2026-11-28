# Robox Studio — Update 28

A separate, browser-based 3D world editor. Built-in low-poly food, animals, NPCs, nature, props, and primitive parts are made from real meshes. The bundled Three.js engine is MIT-licensed (see vendor/THREE-LICENSE.txt). No external asset downloads are required at runtime.

Choose an item, then click, right-click, or tap the platform. Drag to orbit, shift-drag to pan, and scroll or use the zoom buttons. Select objects in the view or Explorer; edit positions, rotation, uniform scale, tint, behavior, and proximity dialogue. Use Move followed by a platform tap, or enter coordinates. Undo/redo covers world edits. Select several items and use Make selection an asset to combine up to 80 model parts.

Play test uses the local Robox avatar passed from the main game. WASD/arrows and on-screen buttons move the character; Space or Jump jumps. Animals can wander or follow, food can be collected, and NPCs can display proximity dialogue. This is a single-player ground-plane sandbox: objects are decorative and do not yet provide platform collision, scripts, or multiplayer synchronization.

Projects and custom assets save in this browser, per local workspace. Export .roboxworld files to back up or share them across devices. Import accepts declarative, validated geometry, never scripts. Send to Robox opens the main game's normal sign-in/guest screen and transfers a draft after entry; existing Studio drafts can be reopened for editing. No account is created automatically. The older online world server cannot store Studio geometry yet; Studio sharing uses world files and is labeled accordingly.

Offline: open Studio once online and wait for Ready for offline use. Reopen it in the same browser when offline. Clearing site storage removes cached files and local projects. Export backups first. ES modules require HTTP(S), so double-clicking index.html from a ZIP is not supported for Studio. To run the source download, serve its parent folder with a static HTTP server and open robox-studio/; the public website needs no local server.

Limits: 400 objects, 6,000 model parts per world, 80 parts per reusable asset, 100 custom assets per workspace, 4 MB imported files, platform sizes 12–10,000. These keep large scenes manageable on mobile devices. Resize a platform in World settings. Expanding it does not generate thousands of geometry tiles.
