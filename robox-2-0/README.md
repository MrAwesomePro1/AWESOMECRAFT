# BlockVerse

Play at https://mrawesomepro1.github.io/AWESOMECRAFT/blockverse/. In the download, start with blockverse/index.html or robox-2-0/index.html. Use the public HTTPS site for passwords, players, creator sales and moderation. Previously signed-in players can unlock saved local play offline after the site has been cached.

Friends → Find a player opens registered player profiles, follows and friend requests. Profiles only show worlds published by their verified account identity. The follower badge is computed at 100,000 current followers. Avatar → Creator Market offers designs, purchases, a wardrobe and an online Box Money wallet. The full sale price goes to the designer. Dates of birth and passwords are never included in player search. Legacy device saves can be upgraded from the Create account screen; stored local game balances are not imported into the shared wallet. The first three valid original admin codes each claim one password account. Previous device links are retired.

## Earlier releases (historical)


Update 32 puts Open Admin Panel at the top of the Box Money shop, with a masked one-time activation-code form. Approved browsers open the panel directly. No invite link is required for activation. The existing two server-side admin slots, confirmations, audit records, and moderation limits are unchanged. Approval is browser-specific, not granted by a local player name.

Update 31 adds local account deletion with exact player-name confirmation. It removes that main-game profile and its recovery worlds only; published worlds, Studio projects, and banking wallets are preserved. Two private one-use invitations authorize online admin tools on the separate server origin. No shop code or local profile flag grants moderation powers. Online moderation supports published-world removal/restoration, controlled block/machine placement, and name-based bans; offline play and changed-name ban evasion remain limitations of device-local profiles.

Update 30 fixes account switching: the account list no longer writes to storage just to open, storage errors are shown in the chooser, and the welcome screen includes Switch Account. Every owned world has Edit World: Studio worlds reopen in Studio and transfer back into the same world; legacy worlds start in Build mode to preserve their blocks, Box Money machines, and brainrot gameplay. Refresh the online page once to cache the updated offline files. Accounts remain local to the same browser and device.

Update 29 adds live, server-backed shared Studio projects with editor/viewer invitations, owner permissions, conflict copies, and creator/contributor credits. The main BlockVerse Create World button is removed; the Studio link opens the editor. Collaboration is for editing; shared multiplayer play remains a separate capability.

Update 28 adds a separate BlockVerse Studio website at `../robox-studio/`. Create World and the Studio links open the new mesh-based 3D editor with your local avatar. Its library includes food, animals, NPCs, nature, props, and building parts. Projects support undo/redo, custom assets, numeric transforms, tint, behavior, single-player testing, device-local saving, portable world-file export/import, and transfer back to the main game. Studio geometry is preserved in world files; the legacy online world server does not yet support it, so Studio worlds use Export to Share, not online publishing. See the Studio README for controls and current limits.

An original browser-based social and world platform prototype.

## Play

Open `index.html` in a modern browser, or serve this folder with any static web server.

New players begin signed out. Creating a local account includes a date-of-birth age check and confirmation; only the resulting age group is saved, not the birthday itself. Players can also sign into an account already saved on the device or continue as a guest without saving.

Multiple accounts can be saved on one device. Settings includes Switch Account, where players can move between profiles or add another account without mixing worlds, friends, avatars, rewards, or deletion history. Existing single-account saves migrate automatically.

Every new account begins at Day 1 of the daily streak with an empty friends list.

The original prebuilt experiences have been removed. Players can create their own named worlds, choose an environment, launch them, and save block edits to their account. In desktop Build mode, right-click places the selected block and left-click wrecks a block. The Expand control permanently grows a creator's platform by four tiles per side, up to 32 x 32.

Owned worlds are also kept in a separate per-account recovery library. Signing in merges the account copy, its recovery copy, and any published games owned by that username, while respecting confirmed deletions. Guest mode now tells players to sign in when saved worlds exist instead of incorrectly showing a clean slate.

World owners can open Invite Players on any creation, invite an exact username, and grant either play-only or build access. Permissions can be changed or removed later. Invited builders can place and wreck blocks in the published world; other visitors cannot enter Build mode.

The Updates tab provides a browsable release history. Players can choose an update directly or move through update notes with Previous and Next controls.

The home screen and in-game top bar both include a Controls button. Players can save Automatic, Keyboard & Mouse, or Touch Controls mode and change it during a paused game.

Update 7 adds a cache-busted version check. If an older copy is missing newer features, BlockVerse shows Reload Latest and opens the canonical public build. The home screen also provides a downloadable offline ZIP package.

Update 8 adds a Pet Shop with four companions purchased using saved in-game R currency (Box Money). Buying a pet deducts its price from that account only; no real-money payment is used. Equipped pets follow the player inside worlds. Press E while playing, or use the heart button on touch devices, to open the shop without losing the current world.

The home screen now includes a direct Switch Account button. Each saved account keeps its own Box Money, pets, friends, worlds, avatar, and reward progress.

Update 9 adds a full Pet Designer page. Signed-in players can name a pet, choose a Pup, Kitty, Bot, or Dragon style, select body and accent colors, and preview the result live. Creating the custom pet costs R 1,000 in-game Box Money, then saves and equips it to that account.

Update 10 adds the separate BlockVerse Skin Maker app. Players can combine body, shirt, accent, pants, and hair colors with outfit, face, and hair layers; save up to 12 named skins; export a portable `.roboxskin` file; import that file on another device; download a PNG preview; and hand a finished skin into BlockVerse for equipping. The original in-game Avatar Studio remains available. Uploading does not send credentials or assets to the official Roblox platform.

Update 11 adds a start-screen device chooser plus a Box Money Store. Players can pick iPad/iPhone for touch controls or Computer for keyboard and mouse before entering BlockVerse. The Buy Box Money buttons open an in-game-only store with R 250, R 1,000, and R 5,000 bundles. Box Money is added to the local BlockVerse profile only; no real money, payment card, or official Roblox account is used.

Update 12 adds an honest Multiplayer Setup Needed screen with a sad face. Friends can still be saved, managed, and unfriended, but Play Together now explains that real player multiplayer needs a connected realtime server before live players can join. BlockVerse does not fake real friends as NPCs.

Update 13 renames the visible app to BlockVerse. Existing public links still work, but the boot screen, top bar, profile upload copy, downloadable package, and Awesome Development listing now use the shorter BlockVerse name. Shared links can use `?version=13` to avoid old cached copies.

Update 14 adds Box Money Machines and Kidtopia Money. Build mode includes a Box Money Machine tool; owners and permitted builders can place machines in worlds, then players can press E near one to buy world boosts and items with Box Money. The Box Money Store now accepts any custom Box Money amount and spends pretend Kidtopia Money to buy it. Shared links can use `?version=14` to avoid old cached copies.

Update 15 adds the Pro One Banking website connection. The Box Money Store can connect Kidtopia Money to the public Pro One Banking website, open that banking page, and write transactions when Kidtopia Money is spent to buy Box Money. Shared links can use `?version=15` to avoid old cached copies.

Update 16 removes the old 100,000 cap from custom amounts. Pro One Banking deposits now add the exact Kidtopia Money amount entered, and the Box Money Store custom amount no longer has a fixed maximum. Shared links can use `?version=16` to avoid old cached copies.

Update 17 adds promo codes to the Box Money Store. Enter code `2017` and press Apply to make Box Money bundle and custom purchases cost K 0 Kidtopia Money for 100% off. Shared links can use `?version=17` to avoid old cached copies.

Update 18 adds an in-game SHOP button for iPad and iPhone touch controls. Touch players can open the pet shop without using a keyboard. Shared links can use `?version=18` to avoid old cached copies.

Update 19 adds a Shop Item Maker. Signed-in players can create custom items, choose a type, color, description, and Box Money price, then put those things into the in-game shop for players on the same device to buy. Shared links can use `?version=19` to avoid old cached copies.

Update 20 adds public multiplayer rooms for published worlds. Players can create a new room, join the first open public room, or select a visible room code. Up to 12 players can share a room and see each other's live positions across devices. Shared links can use `?version=20` to avoid old cached copies.

Update 21 adds world files. Players can download a starter `.roboxworld` file, edit it as JSON, import it to create a saved draft world, and export any world they made as a reusable `.roboxworld` file. Shared links can use `?version=21` to avoid old cached copies.

Update 22 adds Brainrot Bases and the new main screen photo. Worlds with Brainrot in the name or description now spawn collectible brainrots, show YOUR BASE in-game, let players carry brainrots home, and reward stored brainrots with in-game Box Money. Shared links can use `?version=22` to avoid old cached copies.

Update 23 adds the behind-the-player 3D obby view for Brainrot/base worlds and removes the old 32 x 32 expansion stop. The renderer now draws only the visible part of huge platforms, so creators can keep expanding their world size without a fixed maximum. Shared links can use `?version=23` to avoid old cached copies.

Update 24 adds mouse look to 3D Brainrot worlds. Click inside the game to lock the mouse, move the mouse to look around, press Esc to release it, and use WASD to move based on the direction you are looking. Touch players can drag on the game view to look around. Shared links can use `?version=24` to avoid old cached copies.

Update 25 adds the BlockVerse Platform Guide. The new Platform page explains the online game hub, creation tools, Box Money economy, popular genres, safety and moderation ideas, platform history notes, creator workflows, discovery, marketplace, social audio, trust, commerce, and future engine roadmap items. Shared links can use `?version=25` to avoid old cached copies.

Update 26 makes the public BlockVerse app available offline after the first online visit. It adds a web app manifest, registers a service worker, and caches the app shell, styles, scripts, main screen image, world templates, version file, and Update 26 download package. Shared links can use `?version=26` to avoid old cached copies.

Update 27 adds the All Systems Lab to the Platform page. It sorts the full requested platform list into Core, Creator, Economy, Safety, Engine, Discovery, Social, Commerce, Data, and History systems, lets players click each system to boot a simulator card, and clearly labels what is ready, simulated, or roadmap-only because it would need real servers, payments, devices, moderation, or company-level services. Shared links can use `?version=27` to avoid old cached copies.

## Publishing games

New worlds begin as private drafts. Creators can publish a draft as a game in the shared Published Games list, then use Update Live to push later block changes. Deleting a world removes its draft and published copy permanently; deletion records prevent it from returning after the next login.

Friends can be added by typing their username and removed later with the confirmed Unfriend action. Account friends, avatar choices, coins, XP, and daily rewards are saved in the browser.

## iPhone and iPad

The interface supports phone and tablet portrait/landscape layouts, Apple safe areas, and touch gameplay controls. Touch players can move, jump, talk, enter Build mode, place blocks, and choose Erase to remove blocks.

## Maintenance mode

Set `maintenance: true` in `config.js` before publishing an in-progress update. Visitors will see a temporary-unavailable message while account and creation data remains untouched. Use `?maintenance=1` to preview that screen without changing the published setting.
