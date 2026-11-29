
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const PAGE = document.body.dataset.page || 'home';
const app = document.getElementById('site-app');
const header = document.getElementById('site-header');
const footer = document.getElementById('site-footer');

const configured = SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE');

const supabase = configured
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const defaults = {
    site_tagline: 'Your world. Your freedom.',
    site_description: 'No rules. No limits. No protected bases. Explore a world where everything is possible. Build, survive and make your mark.',
    eagler_ip: 'wss://4b4u.eagler.host',
    java_ip: '4b4u.eagler.host',
    discord_url: 'https://discord.gg/4Y8dMxH6zx'
};

let settings = { ...defaults };

function escapeHTML(value = '') {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

function safeExternalUrl(value, fallback) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' ? url.href : fallback;
    } catch {
        return fallback;
    }
}

function discordIcon() {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M19.73 5.05A19.7 19.7 0 0 0 14.9 3.56l-.59 1.2a18.2 18.2 0 0 0-4.62 0l-.6-1.2a19.7 19.7 0 0 0-4.82 1.5C1.2 9.5.37 13.84.78 18.12a19.8 19.8 0 0 0 5.91 2.98l1.27-2.08c-.7-.26-1.36-.59-1.99-.98l.49-.38c3.84 1.8 8.02 1.8 11.81 0l.5.38c-.64.39-1.3.72-2 .98l1.27 2.08a19.8 19.8 0 0 0 5.91-2.98c.5-4.97-.85-9.27-4.22-13.07ZM8.75 14.94c-1.15 0-2.09-1.05-2.09-2.34s.92-2.34 2.09-2.34 2.11 1.06 2.09 2.34c0 1.29-.92 2.34-2.09 2.34Zm6.5 0c-1.15 0-2.09-1.05-2.09-2.34s.92-2.34 2.09-2.34 2.11 1.06 2.09 2.34c0 1.29-.92 2.34-2.09 2.34Z"/>
    </svg>`;
}


/* NAVIGATION */

function renderHeader() {

    const aboutLinks = [
        ['About 4b4u', '/#about'],
        ['Server Info', '/info/'],
        ['News', '/news/'],
        ['Changelog', '/changelog/'],
        ['FAQ', '/faq/'],
        ['Gallery', '/gallery/'],
        ['Staff', '/staff/'],
        ['Events', '/events/'],
        ['History', '/history/'],
        ['Server Status', '/status/'],
        ['World Map', '/map/'],
        ['Spawn Info', '/spawn/'],
        ['Discord Feed', '/discord/']
    ];

    const aboutPages = new Set([
        'info',
        'news',
        'changelog',
        'faq',
        'gallery',
        'staff',
        'events',
        'history',
        'status',
        'map',
        'spawn',
        'discord'
    ]);

    const aboutActive = aboutPages.has(PAGE);
    const statsActive = PAGE === 'players' || PAGE === 'status';

    header.innerHTML = `
      <div class="topbar">
        <nav class="nav" aria-label="Main navigation">

          <a href="/" class="logo" aria-label="4b4u home">
            <span class="logo-blue">4b</span><span class="logo-white">4u</span>
          </a>

          <div class="nav-links">

            <!-- 1. DISCORD INVITE -->

            <a
                class="discord-btn"
                href="${escapeHTML(safeExternalUrl(settings.discord_url, defaults.discord_url))}"
                target="_blank"
                rel="noopener noreferrer"
            >
                ${discordIcon()} Discord Invite
            </a>

            <!-- 2. ABOUT DROPDOWN -->

            <details class="nav-more">

              <summary class="${aboutActive ? 'active' : ''}">
                About
              </summary>

              <div class="nav-dropdown">
                ${aboutLinks.map(([label, href]) => {
                    const isActive = href === '/#about'
                        ? PAGE === 'home'
                        : href === `/${PAGE}/`;

                    return `
                      <a
                        href="${href}"
                        ${isActive ? 'class="active" aria-current="page"' : ''}
                      >
                        ${label}
                      </a>
                    `;
                }).join('')}
              </div>

            </details>

            <!-- 3. STATS -->

            <a
                href="/players/"
                class="${statsActive ? 'active' : ''}"
                ${statsActive ? 'aria-current="page"' : ''}
            >
                Stats
            </a>

            <!-- 4. COMMANDS -->

            <a
                href="/commands/"
                class="${PAGE === 'commands' ? 'active' : ''}"
                ${PAGE === 'commands' ? 'aria-current="page"' : ''}
            >
                Commands
            </a>

            <!-- 5. PLAY NOW -->

            <a href="/#join" class="nav-cta">
                Play Now ↗
            </a>

          </div>
        </nav>
      </div>
    `;

    // Close the About menu when clicking outside or pressing Escape.

    const aboutMenu = header.querySelector('.nav-more');

    if (aboutMenu) {

        document.addEventListener('click', event => {
            if (!aboutMenu.contains(event.target)) {
                aboutMenu.removeAttribute('open');
            }
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                aboutMenu.removeAttribute('open');
            }
        });

    }
}


/* FOOTER WITHOUT WEBSITE DIRECTORY */

function renderFooter() {

    footer.innerHTML = `
      <footer>

        <div class="footer-inner">

          <div class="footer-brand">

            <strong>
              <span class="logo-blue">4b</span><span class="logo-white">4u</span>
            </strong>

            <p>${escapeHTML(settings.site_tagline)}</p>

          </div>

        </div>

        <div class="copyright">
          4b4u © ${new Date().getFullYear()}.
          Not affiliated with Mojang or Microsoft.
        </div>

      </footer>
    `;
}


/* SUPABASE SETTINGS */

async function loadSettings() {

    if (!supabase) return;

    const { data, error } = await supabase
        .from('site_settings')
        .select('key,value');

    if (error) {
        console.warn('Could not load site settings:', error.message);
        return;
    }

    for (const row of data || []) {

        if (
            Object.hasOwn(defaults, row.key) &&
            typeof row.value === 'string'
        ) {
            settings[row.key] = row.value;
        }

    }
}


/* CONTENT */

async function getContent(kind, limit = 100) {

    if (!supabase) return [];

    const { data, error } = await supabase
        .from('content_items')
        .select('id,kind,title,body,category,published,created_at')
        .eq('kind', kind)
        .eq('published', true)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) {
        console.error(`Could not load ${kind}:`, error.message);
        return [];
    }

    return data || [];
}

function formatDate(value) {

    if (!value) return '';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? ''
        : date.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
}

function contentCard(item, extraClass = '') {

    return `
      <article class="content-card ${extraClass}">

        ${item.category
            ? `<span class="content-category">${escapeHTML(item.category)}</span>`
            : ''}

        <h3>${escapeHTML(item.title)}</h3>

        ${item.created_at
            ? `<span class="content-meta">${formatDate(item.created_at)}</span>`
            : ''}

        <p>${escapeHTML(item.body || '')}</p>

      </article>
    `;
}

function noContent(message = 'Nothing has been published here yet.') {
    return `<div class="empty-state">${escapeHTML(message)}</div>`;
}

function pageHero(kicker, title, description) {

    return `
      <section class="page-hero">
        <div class="container">
          <div class="kicker">${escapeHTML(kicker)}</div>
          <h1>${escapeHTML(title)}</h1>
          <p>${escapeHTML(description)}</p>
        </div>
      </section>
    `;
}


/* HOMEPAGE */

function renderHome() {

    app.innerHTML = `
      <header class="hero" id="home">

        <div class="hero-inner">

          <div class="hero-content">

            <h1>
              Welcome to<br>
              <span class="brand-blue">4b</span><span class="brand-white">4u.</span>
            </h1>

            <p class="hero-description" data-setting="site_description">
              ${escapeHTML(settings.site_description)}
            </p>

            <div class="hero-actions">

              <a href="#join" class="btn btn-primary">
                Join the server →
              </a>

              <a href="#features" class="btn btn-secondary">
                Explore server
              </a>

              <a href="/commands/" class="btn btn-outline">
                View Commands →
              </a>

            </div>

            <div class="hero-bottom">

              <div class="hero-stat">
                <strong>Eaglercraft</strong>
                <span>Browser Minecraft</span>
              </div>

              <div class="hero-stat">
                <strong>No Rules</strong>
                <span>True Anarchy</span>
              </div>

              <div class="hero-stat">
                <strong>4b4u</strong>
                <span data-setting="site_tagline">
                  ${escapeHTML(settings.site_tagline)}
                </span>
              </div>

            </div>

          </div>

          <!-- SERVER CONNECT CARD -->

          <aside class="connect-card" id="join">

            <h2 class="connect-heading">
              Connect to 4b4u
            </h2>

            <div class="connect-method">

              <span class="method-label">Eaglercraft</span>

              <div class="ip-line">

                <span class="server-ip" data-setting="eagler_ip">
                  ${escapeHTML(settings.eagler_ip)}
                </span>

                <button
                    class="ip-copy"
                    type="button"
                    data-copy-setting="eagler_ip"
                >
                    ${copyIcon()}
                    <span>Copy</span>
                </button>

              </div>

              <div class="ip-status" aria-live="polite"></div>

            </div>

            <div class="connect-method">

              <span class="method-label">Java Edition</span>

              <div class="ip-line">

                <span class="server-ip" data-setting="java_ip">
                  ${escapeHTML(settings.java_ip)}
                </span>

                <button
                    class="ip-copy"
                    type="button"
                    data-copy-setting="java_ip"
                >
                    ${copyIcon()}
                    <span>Copy</span>
                </button>

              </div>

              <div class="ip-status" aria-live="polite"></div>

            </div>

          </aside>

        </div>

      </header>

      <!-- FEATURES -->

      <section class="section" id="features">

        <div class="container">

          <div class="section-heading">

            <div class="kicker">The experience</div>

            <h2>Built for Anarchy.</h2>

            <p>
              No protected areas. No artificial restrictions.
              Just Minecraft survival.
            </p>

          </div>

          <div class="feature-grid">

            ${[
                ['◇', 'True Anarchy', 'No claims and no protected bases. Your builds and resources are your responsibility.'],
                ['⌁', 'Hopper Duping', 'Hopper duplication is enabled on the server.'],
                ['⚔', 'PvP & Raiding', 'Other players can become allies or competitors. Be careful who you trust.'],
                ['▦', 'Build or Break', 'Create massive structures, explore the world and leave your mark.']
            ].map(([icon, title, body]) => `
                <article class="feature">
                  <div class="feature-icon">${icon}</div>
                  <h3>${title}</h3>
                  <p>${body}</p>
                </article>
            `).join('')}

          </div>

        </div>

      </section>

      <!-- NEWS -->

      <section class="section section-dark">

        <div class="container">

          <div class="section-heading">

            <div class="kicker">What's happening?</div>

            <h2>Latest News</h2>

            <p>Server announcements and community updates.</p>

          </div>

          <div class="news-grid" id="home-news">
            ${noContent(
                configured
                    ? 'No announcements have been published yet.'
                    : 'News publishing will be available after the Supabase setup.'
            )}
          </div>

          <p style="margin-top:20px">
            <a class="btn btn-secondary" href="/news/">
              View all news →
            </a>
          </p>

        </div>

      </section>

      <!-- ABOUT -->

      <section class="section" id="about">

        <div class="container">

          <div class="about-panel">

            <div class="kicker">About 4b4u</div>

            <h2>A world without limits.</h2>

            <p>
              4b4u is an Eaglercraft anarchy server inspired by
              the classic Minecraft anarchy experience.
              Explore, build, fight, raid and survive in a world
              without claims or protected bases.
            </p>

            <p class="tagline">
              Trust nobody. Survive anything.
            </p>

          </div>

        </div>

      </section>
    `;

    bindCopyButtons();
    loadHomeNews();
}


/* COPY ICON */

function copyIcon() {

    return `
      <svg viewBox="0 0 24 24"
           fill="none"
           stroke="currentColor"
           stroke-width="2"
           stroke-linecap="round"
           stroke-linejoin="round"
           aria-hidden="true">
        <rect x="8" y="8" width="13" height="13" rx="2"/>
        <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>
      </svg>
    `;
}


/* COPY IP BUTTONS */

function bindCopyButtons() {

    document.querySelectorAll('[data-copy-setting]').forEach(button => {

        button.addEventListener('click', async () => {

            const key = button.dataset.copySetting;
            const text = settings[key];

            const status = button
                .closest('.connect-method')
                ?.querySelector('.ip-status');

            try {

                await navigator.clipboard.writeText(text);

                button.querySelector('span').textContent = 'Copied!';
                button.classList.add('copied');

                if (status) {
                    status.textContent = 'Address copied.';
                }

                setTimeout(() => {

                    button.querySelector('span').textContent = 'Copy';
                    button.classList.remove('copied');

                    if (status) {
                        status.textContent = '';
                    }

                }, 1600);

            } catch {

                if (status) {
                    status.textContent =
                        'Copy failed. Select and copy the address manually.';
                }

            }

        });

    });

}


/* HOMEPAGE NEWS */

async function loadHomeNews() {

    const target = document.getElementById('home-news');

    if (!target || !supabase) return;

    const items = await getContent('news', 4);

    target.innerHTML = items.length
        ? items.map(item => contentCard(item)).join('')
        : noContent('No announcements have been published yet.');
}


/* CONTENT PAGE DEFINITIONS */

const pageDefinitions = {

    news: [
        'Announcements',
        'Latest News',
        'News and announcements from the 4b4u team.'
    ],

    changelog: [
        'Development Updates',
        'Changelog',
        'A record of updates and changes to 4b4u.'
    ],

    faq: [
        'Help Center',
        'Frequently Asked Questions',
        'Answers to common questions about 4b4u.'
    ],

    info: [
        'Server Details',
        'Server Information',
        'Important information and details about 4b4u.'
    ],

    staff: [
        'The Team',
        'Staff Members',
        'Meet the people who help manage the 4b4u community.'
    ],

    events: [
        'Community',
        'Server Events',
        'Community events, announcements and activities.'
    ],

    history: [
        'Our Journey',
        '4b4u History',
        'Explore the milestones and history of 4b4u.'
    ]

};


/* DYNAMIC CONTENT PAGES */

async function renderContentPage(kind) {

    const [kicker, title, description] = pageDefinitions[kind];

    app.innerHTML = `
      ${pageHero(kicker, title, description)}

      <section class="page-content">
        <div class="container">
          <div id="content-list">
            ${noContent(
                configured
                    ? 'Loading content…'
                    : 'Content management will be available after the Supabase setup.'
            )}
          </div>
        </div>
      </section>
    `;

    if (!supabase) return;

    const items = await getContent(kind, 200);
    const target = document.getElementById('content-list');

    if (!items.length) {
        target.innerHTML = noContent('Nothing has been published here yet.');
        return;
    }

    if (kind === 'faq') {

        target.innerHTML = items.map(item => `
            <details class="faq-item">
              <summary>${escapeHTML(item.title)}</summary>
              <p>${escapeHTML(item.body || '')}</p>
            </details>
        `).join('');

    } else if (kind === 'history') {

        target.innerHTML = `
          <div class="timeline">
            ${items.map(item => contentCard(item)).join('')}
          </div>
        `;

    } else {

        target.innerHTML = `
          <div class="content-grid">
            ${items.map(item => contentCard(item)).join('')}
          </div>
        `;

    }
}


/* GALLERY */

async function renderGallery() {

    app.innerHTML = `
      ${pageHero(
          'Community Screenshots',
          'Gallery',
          'Screenshots and moments from the 4b4u community.'
      )}

      <section class="page-content">
        <div class="container">
          <div id="gallery-list">
            ${noContent(
                configured
                    ? 'Loading gallery…'
                    : 'Gallery uploads will be available after the Supabase setup.'
            )}
          </div>
        </div>
      </section>
    `;

    if (!supabase) return;

    const { data, error } = await supabase
        .from('gallery_items')
        .select('id,storage_path,caption,created_at')
        .order('created_at', { ascending: false })
        .limit(100);

    const target = document.getElementById('gallery-list');

    if (error || !data?.length) {
        target.innerHTML = noContent('No screenshots have been published yet.');
        return;
    }

    const cards = data.map(item => {

        const { data: publicData } = supabase
            .storage
            .from('4b4u-gallery')
            .getPublicUrl(item.storage_path);

        const url = safeExternalUrl(publicData.publicUrl, '#');

        return `
          <article class="gallery-item">

            <a href="${escapeHTML(url)}"
               target="_blank"
               rel="noopener noreferrer">

              <img
                src="${escapeHTML(url)}"
                alt="${escapeHTML(item.caption || '4b4u screenshot')}"
                loading="lazy"
              >

            </a>

            ${item.caption
                ? `<p>${escapeHTML(item.caption)}</p>`
                : ''}

          </article>
        `;

    }).join('');

    target.innerHTML = `<div class="gallery-grid">${cards}</div>`;
}


/* FUTURE SERVER INTEGRATIONS */

function renderComingSoon(kind) {

    const data = {

        status: [
            'Server Integration',
            'Live Server Status',
            'Live server information will appear here once the Minecraft server connection is added.'
        ],

        players: [
            'Community Statistics',
            'Player Statistics',
            'Player statistics and leaderboards will be connected when the Minecraft server API is ready.'
        ],

        map: [
            'Explore the World',
            'Interactive World Map',
            'The interactive world map will be added after the server map data and renderer are available.'
        ],

        spawn: [
            'World Information',
            'Spawn Coordinates',
            'Verified spawn coordinates will be published here after the Minecraft server integration.'
        ],

        discord: [
            'Community Updates',
            'Discord Announcement Feed',
            'The Discord announcement feed will be connected after the server widget or bot integration is configured.'
        ]

    }[kind];

    app.innerHTML = `
      ${pageHero(data[0], data[1], data[2])}

      <section class="page-content">
        <div class="container">

          <div class="notice">
            This section is prepared, but it does not display invented or simulated server data.
            It will be connected in a later integration step.
          </div>

          <div class="status-grid">

            <div class="status-tile">
              <span>Integration</span>
              <strong>Not connected</strong>
            </div>

            <div class="status-tile">
              <span>Data source</span>
              <strong>Pending</strong>
            </div>

            <div class="status-tile">
              <span>4b4u</span>
              <strong>Coming later</strong>
            </div>

          </div>

        </div>
      </section>
    `;
}


/* COMMANDS */

function renderCommands() {

    const commands = [

        {
            category: 'Homes',
            command: '/sethome name',
            title: 'Set Home',
            description: 'Saves your current location as a home. Replace name with the name you want to give your home.'
        },

        {
            category: 'Homes',
            command: '/homes',
            title: 'List Homes',
            description: 'Displays your saved homes.'
        },

        {
            category: 'Account',
            command: '/register password password',
            title: 'Register',
            description: 'Registers your account with a password. Enter your password twice.'
        },

        {
            category: 'Account',
            command: '/login password',
            title: 'Login',
            description: 'Logs you into your registered account using your password.'
        },

        {
            category: 'Account',
            command: '/unregister password',
            title: 'Unregister',
            description: 'Unregisters your account using your current password.'
        }

    ];

    app.innerHTML = `
      ${pageHero(
          '4b4u Server Information',
          'Server Commands.',
          'Find the available commands for your 4b4u experience. Search the list and copy commands directly.'
      )}

      <section class="page-content">
        <div class="container">

          <div class="section-heading">
            <div class="kicker">Command Directory</div>
            <h2>Find a command</h2>
            <p>Search by command name or description.</p>
          </div>

          <input
            class="search-input"
            id="command-search"
            type="search"
            placeholder="Search commands…"
            aria-label="Search commands"
          >

          <div class="command-filters">

            <button class="filter-btn active" data-filter="all">
              All Commands
            </button>

            <button class="filter-btn" data-filter="Homes">
              Homes
            </button>

            <button class="filter-btn" data-filter="Account">
              Account
            </button>

          </div>

          <div class="content-grid" id="command-list">
            ${commands.map((item, index) => commandCard(item, index)).join('')}
          </div>

          <div class="empty-state" id="command-empty" hidden>
            No commands found.
          </div>

        </div>
      </section>
    `;

    let filter = 'all';

    const search = document.getElementById('command-search');
    const cards = [...document.querySelectorAll('.command-card')];

    function apply() {

        const query = search.value.toLowerCase().trim();
        let count = 0;

        cards.forEach(card => {

            const visible =
                (filter === 'all' || card.dataset.category === filter) &&
                card.textContent.toLowerCase().includes(query);

            card.hidden = !visible;

            if (visible) count++;

        });

        document.getElementById('command-empty').hidden = count !== 0;

    }

    search.addEventListener('input', apply);

    document.querySelectorAll('[data-filter]').forEach(button => {

        button.addEventListener('click', () => {

            document.querySelectorAll('[data-filter]').forEach(item => {
                item.classList.remove('active');
            });

            button.classList.add('active');

            filter = button.dataset.filter === 'all'
                ? 'all'
                : button.dataset.filter;

            apply();

        });

    });

    document.querySelectorAll('.copy-command').forEach(button => {

        button.addEventListener('click', async () => {

            try {

                await navigator.clipboard.writeText(button.dataset.copy);

                button.textContent = 'Copied!';
                button.classList.add('copied');

                setTimeout(() => {

                    button.textContent = 'Copy';
                    button.classList.remove('copied');

                }, 1400);

            } catch {

                button.textContent = 'Copy manually';

            }

        });

    });

}

function commandCard(item, index) {

    return `
      <article class="command-card" data-category="${escapeHTML(item.category)}">

        <span class="content-category">
          ${escapeHTML(item.category)}
        </span>

        <div class="command-code" style="margin-top:15px">

          <code>${escapeHTML(item.command)}</code>

          <button
            class="copy-command"
            type="button"
            data-copy="${escapeHTML(item.command)}"
          >
            Copy
          </button>

        </div>

        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.description)}</p>

      </article>
    `;
}


/* APPLY SETTINGS */

async function applySettings() {

    document.querySelectorAll('[data-setting]').forEach(node => {

        const key = node.dataset.setting;

        if (Object.hasOwn(settings, key)) {
            node.textContent = settings[key];
        }

    });

    const discordLinks = document.querySelectorAll('[data-discord-link]');

    discordLinks.forEach(link => {
        link.href = safeExternalUrl(settings.discord_url, defaults.discord_url);
    });

}


/* INITIALIZE WEBSITE */

async function boot() {

    if (!app || !header || !footer) return;

    await loadSettings();

    renderHeader();
    renderFooter();

    if (PAGE === 'home') {

        renderHome();

    } else if (PAGE === 'gallery') {

        await renderGallery();

    } else if (PAGE === 'commands') {

        renderCommands();

    } else if (['status', 'players', 'map', 'spawn', 'discord'].includes(PAGE)) {

        renderComingSoon(PAGE);

    } else if (pageDefinitions[PAGE]) {

        await renderContentPage(PAGE);

    } else {

        app.innerHTML = `
          ${pageHero(
              '4b4u',
              'Page not found',
              'The page you are looking for does not exist.'
          )}

          <section class="page-content">
            <div class="container">
              ${noContent('Return to the home page and choose another section.')}
            </div>
          </section>
        `;

    }

    await applySettings();

}

boot().catch(error => {

    console.error('Website initialization failed:', error);

    if (app) {
        app.innerHTML = `
          <section class="page-content">
            <div class="container">
              <div class="empty-state">
                The page could not be loaded. Please refresh and try again.
              </div>
            </div>
          </section>
        `;
    }

});
