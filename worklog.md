# Worklog — Channel Platform

Project: A platform where users register, automatically get a personal channel they can configure, and can discover other channels. Backend uses Prisma + SQLite. Single-page app on `/`.

---
Task ID: 1
Agent: main (Z.ai Code)
Task: Build a platform where users register (auto-creating a personal channel they can configure) and discover other channels in a list, backed by a real database.

Work Log:
- Designed Prisma schema (User with passwordHash, Channel 1:1 with owner, Session for auth) and pushed to SQLite at db/custom.db.
- Built auth library (src/lib/auth.ts): scrypt password hashing, session token creation/validation via httpOnly cookie, getCurrentUser helper, slugify/uniqueSlug helpers.
- Built auth API routes: /api/auth/register (creates User + auto-creates Channel in a transaction, starts session), /api/auth/login, /api/auth/logout, /api/auth/me.
- Built channels API: GET /api/channels (search by name/description/tags + category filter, excludes viewer's own channel, returns categories), GET /api/channels/me, GET+PATCH /api/channels/[id] (owner-only edit), POST /api/channels/[id]/subscribe.
- Built Zustand auth store + typed API client (src/lib/api.ts).
- Built frontend: AuthScreen (split hero + tabbed login/register with Russian labels), Dashboard (header with avatar/logout, channel summary card, tabs), MyChannelPanel (live preview + edit form: name, slug, description, category pills, tags, color palette, public switch, save), DiscoverPanel (debounced search, category pills, channel cards, subscribe button, skeletons, empty state).
- Updated layout (ru lang, metadata, Sonner toaster) and page.tsx (conditional auth/dashboard render with init loading).
- Sticky footer via min-h-screen flex flex-col + mt-auto on the dashboard.

Stage Summary:
- Stack: Next.js 16 App Router, TypeScript, Tailwind, shadcn/ui, Prisma + SQLite, Zustand, Framer Motion, Sonner.
- Auto-channel-creation-on-register verified end-to-end in the browser (registered "Мария Дизайн" → channel "Канал Мария Дизайн" / slug "mariadesign" appeared immediately in the dashboard and was editable; save persisted to DB).
- Discover flow verified: search by tag ("джаз" → matched Music channel), category filter (Music), subscribe (button toggled to "Вы подписаны", subscriber count incremented).
- Mobile (390x844) layout confirmed clean; footer pinned to document bottom (natural push on overflow).
- ESLint clean; dev server runs without runtime errors.

---
Task ID: 2
Agent: main (Z.ai Code)
Task: Add ability for users to upload a channel logo and background image from their PC, displayed to everyone.

Work Log:
- Added `logoUrl` and `backgroundUrl` (String?) to Prisma Channel model; ran db:push + db:generate.
- Built `/api/channels/[id]/upload` route (POST multipart, DELETE): ownership-checked, validates type (JPG/PNG/WEBP/GIF) and size (<=8MB), uses Sharp to crop logo to 512x512 cover and background to 1600x500 cover, saves as WebP to public/uploads/channels/<channelId>/, deletes previous file of same type, updates DB, returns updated channel. DELETE nulls the field and removes the file.
- Updated select projections in /api/auth/me, /api/channels, /api/channels/[id] to include logoUrl/backgroundUrl.
- Updated TS types (MyChannel, DiscoverChannel) with logoUrl/backgroundUrl.
- Rewrote MyChannelPanel: added LogoAvatar helper (image or colored initial), live preview now shows banner + overlapped logo, new "Логотип и фон" card with two upload zones (logo + background) each with preview, "Загрузить"/"Заменить" and "Удалить" buttons, hidden file inputs, size hints.
- Updated DiscoverPanel cards: banner strip on top (uploaded bg or gradient fallback from avatarColor), logo overlapping the banner (uploaded logo or colored initial), ring-2 ring-background for overlap separation.
- Updated Dashboard summary card: banner + overlapped logo.
- Removed stray eslint-disable directives (rule disabled in project); ESLint clean.

Stage Summary:
- Verified end-to-end via Agent Browser + curl: Maria's channel now has an orange background (1600x500 WebP) and a green logo (512x512 WebP) saved to public/uploads/channels/<id>/.
- Logged in as a different user (Ivan) -> "Лента каналов" shows Maria's channel with the uploaded banner + logo visible to everyone; other channels show colored gradient fallbacks.
- DELETE upload endpoint verified: removes file from disk and nulls the DB field.
- Dev server restarted once after schema change so Prisma Client picked up new fields.
- All flows browser-verified, no runtime errors.

---
Task ID: 3
Agent: main (Z.ai Code)
Task: Make the element layout more thoughtful, and make channels viewable by all users.

Work Log:
- Built ChannelDetailDialog component (channel-detail-dialog.tsx): large modal with banner, overlapping logo, name/owner/slug, stats row (subscribers + creation date + category badge), full description, all tags, and a subscribe button (or "Это ваш канал" notice for the owner). Fetches channel via public GET /api/channels/[id]; viewable by every logged-in user. Loading skeleton + error state included.
- Made Discover cards fully clickable (role=button, tabIndex, Enter/Space keyboard support) to open the dialog. Subscribe button stops propagation so it doesn't trigger the dialog. Added hover lift effect and focus-visible ring for accessibility. Updated skeleton cards to match new banner+logo layout.
- Refactored Dashboard into an app-style layout: fixed left sidebar (lg+) with brand, user profile card, nav buttons (Мой канал / Лента каналов), and logout pinned to the bottom; mobile gets a compact top bar (brand + avatar + logout icon) and keeps the tab switch. Active view switches instantly; mobile uses Tabs, desktop renders the active panel directly. Greeting now reflects the active view.
- Refactored MyChannelPanel into a 12-col grid on desktop: left 5 cols = sticky preview + media uploads (sticky top-6 so preview stays visible while editing); right 7 cols = settings form. On mobile everything stacks vertically (preview → media → settings). Cleaner media upload UI (logo + background rows with inline hints).
- Extracted NavButton to module scope to satisfy react-hooks/static-components lint rule.
- ESLint clean; no runtime errors in dev.log.

Stage Summary:
- Desktop (1280): sidebar (brand + user + nav + logout) | main with heading + own-channel summary + 2-col editor (sticky preview left, settings right).
- Mobile (390): top bar + tabs + vertically stacked editor.
- Channel viewing: clicking ANY channel card in the Discover feed opens a detailed modal showing banner, logo, full description, all tags, stats, and subscribe — verified end-to-end (clicked Maria's channel as Ivan, dialog rendered with orange banner + green logo + tags + subscribe button; subscribing from inside the dialog worked).
- Sticky footer confirmed (content overflow pushes footer naturally; structure is min-h-screen flex-col + mt-auto footer).
- All flows browser-verified, ESLint clean.

---
Task ID: 4
Agent: main (Z.ai Code)
Task: Make the site multi-page, open each channel on its own page, and improve channel card design.

Work Log:
- Added public API route GET /api/channels/by-slug/[slug] returning full channel data by slug (with owner info).
- Created /c/[slug] route: server component (generateMetadata + direct Prisma fetch by slug, notFound() on missing) that renders <AppShell><ChannelView/></AppShell>.
- Built ChannelView client component: large banner with category chip + open-icon on hover, big overlapping logo, name + public/private badge, @owner + /c/slug, stats row (subscribers + creation date), description section, all tags, and a full-width subscribe button (or "Это ваш канал — Редактировать" notice for the owner, linking to /my-channel). Back link to the feed.
- Created /my-channel route rendering <AppShell><MyChannelPanel/></AppShell>.
- Built AppShell client component: shared sidebar (desktop) + mobile top bar + mobile nav row, uses Next <Link> for navigation and usePathname() to highlight the active section, handles auth (redirects to / when not logged in), wraps every authenticated page with the sticky footer.
- Converted / (page.tsx) into the discover feed: shows AuthScreen when logged out, else <AppShell><DiscoverPanel/></AppShell>.
- Rewrote DiscoverPanel: cards are now <Link href="/c/[slug]"> (full-card click), removed the dialog. Improved card design: subtle per-category accent gradient tint on the banner, category chip top-left, ArrowUpRight icon + "Открыть →" appearing on hover, larger logo (16x16) with ring-4 and hover scale, cleaner footer with border, hover elevation (-translate-y-1 + shadow-lg + border-primary/30).
- Added Russian pluralization helper formatSubscribers() in lib/api.ts and applied it across DiscoverPanel, ChannelView, and MyChannelPanel (1 подписчик / 2 подписчика / 5 подписчиков).
- Added "Открыть страницу" link in MyChannelPanel preview so owners can view their own public channel page.
- Removed now-unused dashboard.tsx, channel-detail-dialog.tsx, channel-avatar.tsx.
- ESLint clean; no runtime errors.

Stage Summary:
- Multi-page routing: / (discover feed), /my-channel (editor), /c/[slug] (public channel page viewable by every logged-in user).
- Navigation: sidebar (desktop) and top-bar nav row (mobile) use Next Link; active section highlighted via usePathname.
- Channel page verified end-to-end: clicked a channel card → navigated to /c/music-studio → subscribed → "Вы подписаны" → owner's own channel (/c/mariadesign) shows "Это ваш канал" + "Редактировать" linking back to /my-channel → 404 page for non-existent slugs.
- Card design improved: per-category accent, category chip, hover lift + shadow + open affordance, larger logo, cleaner footer.
- Russian pluralization fixed (was "1 подписчиков" → "1 подписчик").
- All flows browser-verified, ESLint clean, no runtime errors.

---
Task ID: 5
Agent: main (Z.ai Code)
Task: Add posts with text + images and many flexible/unique post settings.

Work Log:
- Prisma: added Post model (title, content, tags, accentColor, background [none|solid|gradient], textAlign [left|center], status [published|draft], pinned, commentsEnabled, likeCount, timestamps) and PostImage model (postId, url, order) with cascade deletes. db:push applied.
- API routes:
  - GET/POST /api/channels/[id]/posts (list with status filter for owner vs public; create with ownership check).
  - GET/PATCH/DELETE /api/posts/[id] (single post; drafts only visible to owner; owner-only edit/delete).
  - POST /api/posts/[id]/images (multipart upload, Sharp resize to max 1200px, WebP, max 10 images per post).
  - DELETE /api/posts/[id]/images/[imageId] (removes file + reindexes order).
  - POST /api/posts/[id]/like (increments likeCount).
- Types: added Post + PostImage to lib/api.ts.
- PostCard component: accent stripe, optional gradient/solid background, pinned badge, draft badge, relative time, title, content with **bold** + line breaks, image gallery (1/2/3-4 layouts with +N overlay and lightbox), tags, like button (heart fills + count), comment indicator, owner kebab menu (edit/delete).
- PostComposer component: live preview card, title, content textarea with align toggle (left/center), multi-image upload (numbered thumbnails + remove on hover), tags, accent color palette (10 colors), background style picker (none/solid/gradient cards), toggles for pinned (amber highlight), comments, draft vs published; publish + save-as-draft actions. Creates a draft shell on first image upload so images attach immediately.
- PostList component: loads posts (owner sees drafts), "Новый пост" button, animated composer, sorts pinned-first, edit/delete via dropdown, empty state, skeletons.
- Integrated PostList into ChannelView (passed isOwner from server page). Updated /c/[slug] page to fetch current user + ownerId and pass isOwner to ChannelView.
- ESLint clean; dev server restarted once to pick up new Prisma models.

Stage Summary:
- Posts verified end-to-end as Maria: created "Первый пост Марии" (orange gradient + pinned + tags + bold text) and "Галерея работ" (solid tint + 2-image gallery). Both render with all styling.
- Image upload verified (Sharp → WebP at /uploads/posts/<postId>/). Gallery shows 2 images side by side with lightbox on click.
- Cross-user visibility verified: logged in as Ivan, viewed /c/mariadesign — sees both posts with images (confirmed 2 <img> in DOM), subscribe button instead of edit controls, no kebab menus. Liked a post → count 0→1.
- Owner edit flow verified: kebab menu → Редактировать opens composer pre-filled with title/content/tags.
- Mobile layout renders cleanly.
- All flows browser-verified, ESLint clean, no runtime errors.

---
Task ID: 6
Agent: main (Z.ai Code)
Task: Switch SQLite → PostgreSQL, store files compactly in the DB, prepare for production publishing.

Work Log:
- PostgreSQL could not be installed in the sandbox (no root). Decision: made the codebase PostgreSQL-ready (schema compatible, .env.example with PG instructions, schema comment explaining the switch) while keeping SQLite for local dev. Switching to PG requires only: (1) set DATABASE_URL, (2) change `provider = "sqlite"` → `"postgresql"` in prisma/schema.prisma, (3) run db:push. The `Bytes` type maps to BLOB on SQLite and BYTEA on PostgreSQL, so the image storage code is identical.
- File-in-DB storage: added FileAsset model (id, filename, mimeType, size, data Bytes, createdAt). Replaced Channel.logoUrl/backgroundUrl (string) with logoFileId/backgroundFileId (FK → FileAsset, @unique for 1-1, onDelete: SetNull). Replaced PostImage.url with PostImage.fileId (FK → FileAsset, onDelete: Cascade). DB reset + db:push applied.
- Created src/lib/file-storage.ts: storeImage(file, {resizeWidth, quality}) → Sharp resize + WebP + writes bytes to FileAsset; fileUrl(fileId) → `/api/files/<id>`.
- Updated all upload routes (channel logo/background, post images) to store bytes in DB via storeImage and delete the orphaned FileAsset on replacement/removal.
- Added /api/files/[id] GET endpoint: streams bytes from DB with Content-Type, Content-Length, ETag, and Cache-Control: public, max-age=31536000, immutable (since file ids are immutable).
- Updated every read endpoint to map fileId → url: /api/auth/me, /api/channels (list), /api/channels/[id] (GET+PATCH), /api/channels/by-slug/[slug], /api/channels/me, /api/channels/[id]/posts (GET+POST), /api/posts/[id] (GET+PATCH). Server page /c/[slug]/page.tsx also maps via fileUrl.
- Added /api/health endpoint: DB round-trip `SELECT 1`, returns {status, db} (503 on failure) — for uptime monitoring.
- Added lazy session cleanup: pruneExpiredSessions() runs at most once/hour, triggered from getCurrentUser; deletes sessions where expiresAt < now.
- Production prep:
  - next.config.ts already had `output: "standalone"`.
  - Added `start:prod` npm script.
  - Created .env.example with SQLite + PostgreSQL instructions.
  - Created deploy/volna.service systemd template (Restart=always, hardening, journald logging).
  - Created deploy/README.md — full production publishing guide (PG install, build, systemd, Caddy/Nginx reverse-proxy, backups, monitoring, security checklist).
  - Verified `bun run build` succeeds; all routes present including /api/files/[id] and /api/health.

Stage Summary:
- Files now live entirely in the database (FileAsset.data as Bytes): 3 demo files total ~3.4 KB, single custom.db = 124 KB. No filesystem dependency for user content.
- /api/files/[id] serves images with immutable caching; verified WebP 512×512 served correctly (HTTP 200, image/webp).
- End-to-end verified: registered new user "Елена Арт", uploaded logo + background (stored as FileAsset), created a post with an image (also FileAsset). Channel page renders 3 DB-served images, 0 broken.
- /api/health returns {"status":"ok","db":"connected"}.
- Production build (`bun run build`) completes cleanly.
- ESLint clean; no runtime errors.
- Deployment is documented end-to-end: PG switch, standalone build, systemd service, reverse-proxy with TLS, DB backups (single source of truth = one DB dump), health monitoring.

---
Task ID: 7
Agent: main (Z.ai Code)
Task: Replace the site logo entirely with the user-uploaded logo (Railway deployment deferred).

Work Log:
- Read uploaded logo at upload/image (1).png (4096×4096 PNG, rainbow wave/signal icon on green gradient background, no alpha).
- Generated all icon variants via Sharp from the source PNG into /public:
  - logo.png (512×512) — main brand logo used in UI.
  - apple-touch-icon.png (180×180).
  - icon-32.png, icon-16.png.
  - favicon.png (32×32) + favicon.ico (minimal ICO container wrapping 32×32 PNG).
  - favicon.svg (64×64 raster embedded as base64 in svg).
  - og-image.png (1200×630) for OpenGraph/Twitter cards.
- Removed old Z.ai logo.svg.
- Updated src/app/layout.tsx metadata: icon array (favicon.ico any / favicon.svg svg / icon-32 / icon-16), apple-touch-icon, openGraph image (1200×630), twitter card (summary_large_image) — all pointing to local /public assets.
- Replaced the lucide `Radio` icon with the logo image in three places in AppShell (loading splash, desktop sidebar brand, mobile top-bar brand) using next/image with fill + object-cover + rounded + subtle ring.
- Replaced the lucide `Radio` icon with the logo image in two places in AuthScreen (desktop hero brand on green panel, mobile brand above the form).
- Verified all icon assets served (favicon.ico 200, logo.png 200, apple-touch-icon 200, og-image 200); confirmed link[rel=icon/apple-touch-icon] and og:* meta tags present in <head>.
- Browser-verified the logo renders correctly on the auth screen (desktop split panel) and in the dashboard sidebar (2 logo <img> in DOM via next/image optimization).
- ESLint clean; no runtime errors.

Stage Summary:
- Site brand identity fully replaced with the user's logo: UI brand marks, favicon (multi-size ICO + SVG + PNG), apple-touch-icon, and OG/Twitter social share image all use the rainbow-wave-on-green logo.
- Deployment target confirmed as Railway (deferred until site is feature-complete).
- All icon assets are local in /public (no external CDN dependency) — portable for Railway deploy.

---
Task ID: 8
Agent: main (Z.ai Code)
Task: Fix post images not displaying in published posts; make channel logo overlap the banner.

Work Log:
- Root cause of missing post images: PostCard Gallery used `max-h-96` for single-image layout but no explicit aspect-ratio/height. The <button> container had `relative w-full overflow-hidden` with the <img> positioned `absolute inset-0`, so without a defined height the container collapsed to rendered height 0 (image was fetched — naturalWidth 1000 — but invisible).
- Fix: changed single-image class from `max-h-96` to `aspect-video max-h-96` so the button gets a 16:9 aspect ratio (renders proper height). Also added `aspect-square` to the 3-image first-cell case for consistency.
- Logo-overlap fix: added `relative z-10` to the logo wrapper in three places so the logo reliably renders above the banner instead of behind it: ChannelView header (`-mt-14 relative z-10`), DiscoverPanel card (`-mt-9 relative z-10`), MyChannelPanel preview (`-mt-10 relative z-10`).
- Verified in browser: post image now renders at 854×384px (was 0×0); logo overlaps the banner (logo top=241, banner bottom=305 → 64px overlap confirmed via DOM).
- ESLint clean; no runtime errors.

Stage Summary:
- Post images now display correctly in published posts (single-image uses 16:9 aspect, multi-image uses square grid).
- Channel logo reliably overlaps the banner edge on the channel page, in discover cards, and in the my-channel preview.
- Verified on /c/elenaart (channel with banner+logo+post-with-image): all render correctly.

---
Task ID: 9
Agent: main (Z.ai Code)
Task: Add a page where users can browse and view posts from all channels, search them, with a convenient UI and functions.

Work Log:
- Built GET /api/feed endpoint: cross-channel feed of all published posts from public channels. Supports query params: q (search title/content/tags), category (filter), tag, sort (recent | popular | discussed), limit (max 60), offset (pagination). Returns posts with channel info (logoUrl mapped from fileId) + categories list. Ordering: recent = pinned desc + createdAt desc; popular = likeCount desc; discussed = commentsEnabled desc + likeCount desc.
- Built FeedPanel component:
  - Search bar with debounce (300ms) + clear (X) button.
  - Sort tabs: Новые / Популярные / Обсуждаемые (icon + label, segmented control).
  - Category chips: Все категории + dynamic from DB.
  - Trending tags: top 8 tags by frequency in current feed, clickable to toggle as active filter (AND logic across selected tags).
  - Active tags row with removable chips.
  - Result count ("Показано X из Y" when filters reduce visible set).
  - Each post preceded by a channel badge (small logo + channel name + @username) linking to /c/[slug].
  - Reuses PostCard for consistent post rendering.
  - Empty state with "Сбросить фильтры" CTA; loading skeletons; "load more hint" when ≥30 posts.
- Created /feed route rendering <AppShell><FeedPanel/></AppShell>.
- Added "Лента постов" nav item (Newspaper icon) to AppShell sidebar (desktop) and mobile top-bar nav (3-col grid: Каналы / Посты / Мой). Active state highlights via usePathname for '/feed'.
- ESLint clean; no runtime errors.

Stage Summary:
- New /feed page: browse all published posts across all public channels.
- Verified end-to-end: 3 posts from 3 channels (elenaart, asade, 11286) render with channel badges; search "пост" → matched 1 post; sort "Популярные" → post with 1 like surfaced first; category filter works; clicking channel badge navigates to /c/elenaart.
- Desktop sidebar shows: Лента каналов / Лента постов / Мой канал. Mobile shows 3-col nav.
- Mobile layout verified.
- All flows browser-verified, ESLint clean.

---
Task ID: 10
Agent: main (Z.ai Code)
Task: Make post layout settings more flexible; redesign the feed display to be more thoughtful, like other post-feed sites, with quality cross-device adaptation.

Work Log:
- Schema: added `layout` (classic | media-top | media-left | media-right | media-bg) and `imageFit` (cover | contain) fields to Post model. db:push applied.
- API: extended CreateSchema + UpdateSchema in /api/channels/[id]/posts and /api/posts/[id] with layout + imageFit enums + defaults (classic / cover).
- Updated Post type in lib/api.ts with layout + imageFit fields.
- Rewrote PostCard to support 5 layouts:
  - classic: accent stripe → header → title → content → image grid → tags → footer (unchanged, default).
  - media-top: big 16:9 hero image at the very top (no padding) → text block below; remaining images as grid.
  - media-left / media-right: 2-col grid on desktop (md+) with image column + text column, order controlled via md:order-*; on mobile stacks vertically (image first, then text) — responsive.
  - media-bg: full-bleed background image with dark gradient overlay + white text on top, min-height 280px.
  - Gallery component refactored with variants: hero (single 16:9), side (vertical strip of 4:3 thumbnails), grid (2-col with 3-image feature cell). imageFit (cover/contain) applied to all image classes.
- PostComposer: added "Расположение элементов" picker (5 layout cards with icons + descriptions) and "Как вписывать изображения" picker (cover/contain) shown only when images exist. Warning shown when a media layout is selected without images. State synced in useEffect + included in save payload.
- Redesigned FeedPanel:
  - Desktop: 2-col grid [220px sticky sidebar | flexible feed]. Sidebar contains Сортировка, Категории, Популярные теги, Активные теги, Сбросить фильтры — all as vertical lists (cleaner than chips).
  - Mobile: no sidebar; "Фильтры" toggle button reveals a collapsible filter card. Search bar full-width always visible.
  - Removed the old sort-tab segmented control + category chips row (moved into sidebar).
  - Post cards: each preceded by channel badge (logo + name + @username), rendered via PostCard with its chosen layout.
- ESLint clean; dev server restarted; no runtime errors.

Stage Summary:
- Posts now support 5 flexible layouts + 2 image-fit modes, all selectable in the composer.
- Feed page redesigned: desktop = sticky filter sidebar + feed column (modern, like Medium/Substack); mobile = collapsible filters + stacked single column.
- Verified all 5 layouts render correctly in the feed (created test posts for each: classic, media-top, media-left, media-right, media-bg).
- Mobile responsiveness verified: media-left/right stack vertically (image top, text below); no overflow; filters toggle works.
- All flows browser-verified, ESLint clean.

---
Task ID: 11
Agent: main (Z.ai Code)
Task: Make likes one-per-user-per-post; verify publish/visibility logic.

Work Log:
- Schema: added `Like` model (id, userId, postId, createdAt) with @@unique([userId, postId]) — guarantees one like per user per post. Added `likes Like[]` relations to User and Post. db:push applied.
- Rewrote /api/posts/[id]/like POST as a true toggle:
  - Tries to create a Like row. On success → likeCount++ → {liked:true}.
  - On P2002 unique-constraint error (already liked) → deletes the Like → likeCount-- → {liked:false}.
  - Returns 400 "Нельзя лайкнуть черновик" if post.status !== 'published'.
  - Requires auth (401 if not logged in).
- Added `liked` field to post responses so the UI shows the correct heart state on load:
  - /api/feed GET: fetches current user's liked postIds in the result set via Like.findMany, returns liked per post.
  - /api/channels/[id]/posts GET: same per-set liked lookup.
  - /api/channels/[id]/posts POST: returns liked:false (new post).
  - /api/posts/[id] GET + PATCH: looks up the single Like by (userId, postId) composite key.
- Added `liked?: boolean` to Post type in lib/api.ts.
- Updated PostCard:
  - Initializes liked from post.liked (was always false).
  - like() now does an optimistic toggle (UI updates instantly), then calls API and reconciles; on error reverts + shows toast (was: hard-set false).
  - Like button is no longer disabled after liking — user can unlike (disabled only during the in-flight request).
  - Liked state uses rose-500 + fill-current heart; unliked uses muted/white depending on post theme.
- Verified publish/visibility logic:
  - Feed endpoint filters status:'published' AND channel.isPublic:true — drafts and private-channel posts never appear.
  - /api/channels/[id]/posts returns only published unless the owner requests status=all.
  - /api/posts/[id] GET hides drafts from non-owners (404).
  - Tested end-to-end: created a draft → NOT in feed (0 matches) → PATCH status→published → appears in feed (1 match).
- ESLint clean; dev server restarted; no runtime errors.

Stage Summary:
- Likes are now strictly one-per-user-per-post with a real toggle (like → unlike → like). Verified: elena likes a post (1→0→1 via API); asade independently likes the same post (likeCount 2, then 1 after unlike — elena's like untouched).
- `liked` state persists across page loads (feed + channel page + single post all return it); UI heart renders filled for already-liked posts.
- Drafts cannot be liked (400 error); drafts are invisible in the feed and to non-owners; publishing a draft makes it appear in the feed immediately.
- All flows browser-verified, ESLint clean.

---
Task ID: 12
Agent: main (Z.ai Code)
Task: Add a beautiful like animation; make multi-image gallery layout more flexible.

Work Log:
- Built LikeButton component (src/components/platform/like-button.tsx) with Framer Motion:
  - Heart pop animation on like: scale keyframes [1, 1.35, 0.9, 1.1, 1] over 450ms.
  - Flying hearts burst: 5-7 small hearts fly upward from the button with random trajectory (dx ±0.7rad spread, dy upward, random rotation + scale), fading out over 800ms. Only triggers when ADDING a like (not removing).
  - Count number animates in (y: -6→0, opacity 0→1) when it changes.
  - Two variants: default (muted→rose-500) and onDark (white→rose-400) for gradient/background posts.
  - Accessible: aria-pressed + aria-label.
- Replaced the inline like button in PostCard with <LikeButton> (passes liked, likeCount, onToggle, disabled, variant).
- Schema: added `galleryLayout` field (auto | grid | masonry | carousel | stack) to Post model. db:push applied.
- Updated Post type, CreateSchema + UpdateSchema (channels/[id]/posts + posts/[id]), feed endpoint mapping, composer state/payload.
- Rewrote Gallery component with 5 multi-image layouts:
  - auto/grid: 2×2 smart grid (featured cell for 3-image case, +N overlay for 5+).
  - masonry: CSS columns (Pinterest-style) with natural image heights, break-inside-avoid.
  - carousel: single image with ‹ › arrows, dot indicators, "N / M" counter.
  - stack: cascading deck of up to 3 cards offset bottom-right with borders + shadows, hover lifts a card to front.
- PostComposer: added "Раскладка нескольких изображений" picker (5 options with icons: Авто/Сетка/Каскад/Карусель/Стопка), shown only when 2+ images uploaded.
- Iterated on stack layout: initial overflow-hidden clipped the back cards; removed clipping, made each card its own absolutely-positioned button with translate offsets (12px each) + 2px border + shadow → back cards now visibly peek out bottom-right.
- ESLint clean; dev server restarted; no runtime errors.

Stage Summary:
- Like animation verified: clicking the heart triggers a burst of 5-7 flying hearts upward + heart pops (scale 1.35→0.9→1.1→1) + turns rose-500 + count animates in. Confirmed via browser screenshot.
- All 5 gallery layouts verified in the feed (4 images each): grid (2×2 equal), masonry (variable heights), carousel (one image + arrows + dots), stack (cascading 3 cards with borders), auto (= grid).
- Composer exposes the gallery-layout picker when ≥2 images are present.
- All flows browser-verified, ESLint clean.

---
Task ID: 13
Agent: main (Z.ai Code)
Task: Verify and improve the image-positioning logic when publishing posts.

Work Log:
- Found 5 logic issues in the gallery/layout system:
  1. media-bg used only images[0] — other images were silently lost.
  2. media-top ignored galleryLayout — always hero+grid, even when carousel/masonry/stack was chosen.
  3. media-left/right had no "+N" indicator when images > 4 (the side strip capped silently).
  4. No composer warnings about layout/image-count incompatibilities.
  5. galleryLayout "auto" was a dumb alias for "grid".
- Fix 1 (media-bg): added a new Gallery variant "bg" — a background carousel. Renders the active image full-bleed, with ‹ › arrows, dot indicators, and "N / M" counter. The media-bg PostCard now uses <Gallery variant="bg"> so all images are reachable via the carousel instead of being dropped.
- Fix 2 (media-top): now respects galleryLayout. If carousel is selected (and 2+ images), the whole set renders as one carousel hero (16:10). Otherwise keeps the hero+rest-below split, where "rest below" uses the chosen galleryLayout (grid/masonry/stack).
- Fix 3 (media-left/right): the side strip already had a "+N" overlay on the 4th thumbnail when count > 4 — verified it renders. Added a composer warning for this case.
- Fix 4 (composer warnings): added contextual hints under the layout picker:
  - media-bg + 2+ images → "Фото будут переключаться стрелками на фоне поста."
  - media-top + 2+ images (non-carousel) → "Первое фото — крупно сверху, остальные — ниже в выбранной раскладке."
  - media-left/right + 5+ images → amber warning "В боковой колонке поместится до 4 фото, остальные — в просмотре по клику."
- Fix 5 (smart auto): "auto" now picks grid for 2-4 images and carousel for 5+ (cleaner for many images). Updated the GALLERY_OPTIONS description to "Сетка ≤4, карусель 5+".
- ESLint clean; no runtime errors.

Stage Summary:
- Created 4 verification posts (as elena) covering each fixed scenario:
  1. media-bg + 3 images → background carousel with arrows/dots/counter (was losing 2 images).
  2. media-top + carousel + 4 images → single carousel at top (was ignoring galleryLayout).
  3. media-left + 6 images → 4 thumbnails + "+2" overlay + composer warning.
  4. auto + 5 images → carousel with "1/5" (was always grid).
- All 4 verified via browser screenshot — every layout now correctly handles multiple images and the chosen gallery layout.
- Composer gives the user clear, contextual hints about how images will appear before publishing.

---
Task ID: 14
Agent: main (Z.ai Code)
Task: Make the Stack image viewer more convenient; remove the Carousel and Grid gallery modes.

Work Log:
- Removed `grid` and `carousel` from the galleryLayout union type across: lib/api.ts (Post type), prisma/schema.prisma (comment), API zod schemas (channels/[id]/posts + posts/[id]). db:push applied.
- Updated PostCard Gallery:
  - GalleryLayout type now `auto | masonry | stack`.
  - Removed the carousel and grid multi-image branches entirely.
  - `auto` now picks masonry for 2-4 images and stack for 5+ (was grid/carousel).
  - Rewrote the stack layout into a fully interactive viewer:
    * Large active card in front with a deep shadow.
    * Up to 4 fanned cards peeking bottom-right behind the active one (borders + shadows, 92% opacity).
    * ‹ › navigation arrows on the sides to cycle images.
    * "N/M" counter badge in the top-right with a Layers icon.
    * Clickable thumbnail strip BELOW the main image — click any thumbnail to jump to that image; the active thumbnail gets a primary ring + scale-105.
    * Click the main image opens the lightbox.
    * Fixed the hooks-order bug by hoisting `const [stackIdx, setStackIdx] = useState(0)` to the top of Gallery (was declared inside the `if (mode === 'stack')` branch).
  - masonry remains the default (CSS columns, natural heights).
- Updated media-top: removed the carousel-hero branch; now always hero (first image) + rest below in the chosen gallery layout.
- Updated PostComposer:
  - GALLERY_OPTIONS now only: Авто (Каскад ≤4, стопка 5+), Каскад (Pinterest), Стопка (Интерактивная колода).
  - Removed unused icon imports (Grid2x2, GalleryHorizontal).
  - Removed the carousel-specific warning for media-top.
- ESLint clean; dev server restarted; no runtime errors.

Stage Summary:
- Stack is now an interactive viewer: verified by clicking thumbnail "Фото 3" → active image changed + counter "3/5"; clicking "Следующее" → counter "4/5". Arrows, counter, thumbnail strip, and fanned back cards all render.
- Masonry verified: 3 images with different heights (251/419/209px) in Pinterest-style columns.
- Carousel and Grid modes fully removed from the UI and schema (no longer selectable in composer; no longer in types/API).
- auto now intelligently picks masonry (≤4) or stack (5+).
- All flows browser-verified, ESLint clean.

---
Task ID: 15
Agent: main (Z.ai Code)
Task: Make posts in the feed smaller; add image-flipping animations.

Work Log:
- Reduced post-card sizing in src/components/platform/post-card.tsx:
  - Padding p-5 → p-3.5 across all layouts (classic, media-bg, media-top, media-left/right).
  - Title text-xl → text-base, margin-bottom mb-2 → mb-1.5.
  - Content text-[15px] → text-sm.
  - Tags: gap-1.5 → gap-1, badges text-[11px] px-1.5 py-0, mt-3 → mt-2.
  - Footer: gap-4 → gap-3, mt-4 pt-3 → mt-2.5 pt-2.
  - media-bg min-height 280px → 240px.
- Reduced feed-panel sizing:
  - Page title text-2xl/3xl → text-xl/2xl; subtitle text-sm; mt-0.5.
  - Post gap space-y-4 → space-y-3 (twice).
  - Channel badge: logo h-6 w-6 → h-5 w-5, rounded-md → rounded; name text-sm → text-xs; @username text-xs → text-[11px]; margin mb-2 ml-1 → mb-1.5 ml-0.5.
- Added Framer Motion image-flip animations:
  - Imported motion + AnimatePresence into post-card.tsx.
  - media-bg "bg" variant: wrapped the active background image in <AnimatePresence mode="popLayout"> with a keyed <motion.img> that enters (opacity 0→1, scale 1.04→1) and exits (opacity→0) over 350ms — a soft crossfade+zoom when switching background photos.
  - stack layout: wrapped the active card image in <AnimatePresence mode="popLayout"> with keyed <motion.img> entering (opacity 0→1, scale 1.05→1) and exiting (opacity→0) over 300ms — the image smoothly swaps when clicking thumbnails or arrows. Added z-[1] to the click overlay so it stays above the animating image.
- ESLint clean; no runtime errors.

Stage Summary:
- Posts are now visibly more compact: ~15-18 posts visible per screen (was ~6-8), tighter padding, smaller titles/content/badges. Verified via screenshot.
- Image flipping is animated: clicking the next arrow on "Интерактивная стопка" swapped the active image with a fade+scale transition (DOM showed 4 simultaneously-present main imgs during the AnimatePresence swap: entering + exiting + 2 fanned); counter went 1/5 → 2/5.
- Both the stack viewer and the media-bg background carousel now animate photo transitions.
- All flows browser-verified, ESLint clean.

---
Task ID: 16
Agent: main (Z.ai Code)
Task: Wipe all user data and accounts; prepare the site for Railway deployment.

Work Log:
- Stopped dev server, deleted db/custom.db (SQLite file), ran `bun run db:push` to recreate an empty DB. Verified ALL tables are empty: users 0, channels 0, posts 0, sessions 0, fileAssets 0, postImages 0, likes 0.
- Restarted dev server → site shows the auth screen (no logged-in sessions); GET /api/channels → {channels:[], total:0, categories:[]}.
- Railway deployment preparation:
  - Created `railway.json` (NIXPACKS builder, railway:build/railway:start commands, healthcheck /api/health, restart on failure).
  - Created `nixpacks.toml` — declares Bun as the runtime (nixPkgs: bun), install via `bun install --frozen-lockfile`, build via `bun run railway:build`, start via `bun run railway:start`.
  - Created `prisma/schema.postgres.prisma` — identical schema with `provider = "postgresql"`.
  - Created `scripts/railway-start.sh` — auto-detects PostgreSQL (DATABASE_URL starts with postgresql:// or postgres://) and swaps in the postgres schema, otherwise keeps SQLite; then runs prisma generate + prisma db push --accept-data-loss + bun .next/standalone/server.js.
  - Added npm scripts: `railway:build` (prisma generate + next build + copy static/public into standalone), `railway:start` (bash scripts/railway-start.sh), `postinstall` (prisma generate).
  - Updated `.gitignore` to exclude db/, *.db, .env (keep .env.example).
  - Updated `.env.example` with Railway+PostgreSQL notes (DATABASE_URL auto-provided by Railway's PostgreSQL service).
  - Created `RAILWAY_DEPLOY.md` — full Railway deploy guide: GitHub push, create project, add PostgreSQL, reference DATABASE_URL, generate domain, healthcheck verification, pricing, checklist.
- Verified `bun run railway:build` completes cleanly (all routes present including /api/health, /c/[slug], /feed, /my-channel).
- ESLint clean; no runtime errors.

Stage Summary:
- ALL user data wiped: 0 users, 0 channels, 0 posts, 0 images, 0 sessions, 0 likes. DB is a fresh empty state ready for production.
- Railway deployment fully configured: railway.json + nixpacks.toml + scripts/railway-start.sh + prisma/schema.postgres.prisma. Auto-switches between SQLite (local) and PostgreSQL (Railway) based on DATABASE_URL.
- Production build verified to succeed.
- Step-by-step deploy guide in RAILWAY_DEPLOY.md (GitHub → Railway → PostgreSQL → domain → healthcheck).
