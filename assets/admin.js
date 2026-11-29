import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const configured = SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE');

const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = id => document.getElementById(id);
let currentUser = null;
let activeKind = 'news';

function escapeHTML(value = '') {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
}

function showMessage(message, element = 'dashboard-message', isError = false) {
    const target = $(element);
    if (!target) return;
    target.textContent = message;
    target.style.color = isError ? '#ff9b9b' : 'var(--blue-light)';
}

function setLoggedIn(visible) {
    $('login-panel').hidden = visible;
    $('dashboard-panel').hidden = !visible;
}

async function verifyAdmin() {
    const { data, error } = await supabase.rpc('is_4b4u_admin');
    if (error) throw new Error('Admin authorization check failed. Run the Supabase setup SQL first.');
    if (data !== true) throw new Error('This account has not been granted administrator access.');
}

async function openDashboard(user) {
    await verifyAdmin();
    currentUser = user;
    setLoggedIn(true);
    $('account-email').textContent = user.email || 'Admin account';
    await loadProfile();
    await loadContentList();
    await loadSettingsForm();
}

async function loadProfile() {
    const { data, error } = await supabase
        .from('admin_profiles')
        .select('username')
        .eq('user_id', currentUser.id)
        .maybeSingle();
    if (error) {
        showMessage('Could not load your admin profile: ' + error.message, 'dashboard-message', true);
        return;
    }
    const defaultName = (currentUser.email || 'admin').split('@')[0].slice(0, 32);
    $('admin-username').value = data?.username || defaultName;
}

$('login-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (!supabase) {
        showMessage('Supabase is not configured. Add the project URL and publishable key in assets/config.js.', 'login-message', true);
        return;
    }
    const button = event.submitter;
    button.disabled = true;
    button.textContent = 'Signing in…';
    showMessage('', 'login-message');
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: $('login-email').value.trim(),
            password: $('login-password').value
        });
        if (error) throw new Error('Sign-in failed. Check your credentials and try again.');
        try {
            await openDashboard(data.user);
        } catch (authError) {
            await supabase.auth.signOut();
            setLoggedIn(false);
            throw authError;
        }
    } catch (error) {
        showMessage(error.message || 'Sign-in failed.', 'login-message', true);
    } finally {
        button.disabled = false;
        button.textContent = 'Sign in';
    }
});

$('logout-button').addEventListener('click', async () => {
    if (supabase) await supabase.auth.signOut();
    currentUser = null;
    setLoggedIn(false);
    $('login-password').value = '';
    showMessage('You have been signed out.', 'login-message');
});

$('username-form').addEventListener('submit', async event => {
    event.preventDefault();
    const username = $('admin-username').value.trim();
    if (!username) return showMessage('Enter a display username.');
    const { error } = await supabase.from('admin_profiles').upsert({
        user_id: currentUser.id,
        username,
        updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });
    showMessage(error ? error.message : 'Admin display username saved.', 'dashboard-message', Boolean(error));
});

/* Dashboard navigation */
document.querySelectorAll('.admin-tab').forEach(button => {
    button.addEventListener('click', async () => {
        document.querySelectorAll('.admin-tab').forEach(tab => tab.classList.remove('active'));
        button.classList.add('active');
        document.querySelectorAll('.admin-section').forEach(panel => panel.hidden = panel.id !== `panel-${button.dataset.panel}`);
        if (button.dataset.panel === 'gallery') await loadGallery();
        if (button.dataset.panel === 'settings') await loadSettingsForm();
    });
});

/* Content management */
async function loadContentList() {
    const list = $('content-list');
    list.innerHTML = '<p class="admin-small">Loading entries…</p>';
    const { data, error } = await supabase.from('content_items')
        .select('id,kind,title,category,published,created_at')
        .eq('kind', activeKind)
        .order('created_at', { ascending: false })
        .limit(100);
    if (error) {
        list.textContent = 'Could not load entries: ' + error.message;
        return;
    }
    if (!data?.length) {
        list.innerHTML = '<p class="admin-small">No entries in this category yet.</p>';
        return;
    }
    list.innerHTML = data.map(item => `
      <article class="admin-list-item">
        <strong>${escapeHTML(item.title)}</strong>
        <small>${escapeHTML(item.category || item.kind)} · ${item.published ? 'Published' : 'Draft'} · ${new Date(item.created_at).toLocaleDateString()}</small>
        <div class="admin-list-actions">
          <button type="button" data-edit-id="${escapeHTML(item.id)}">Edit</button>
          <button type="button" class="danger-button" data-delete-id="${escapeHTML(item.id)}">Delete</button>
        </div>
      </article>`).join('');

    list.querySelectorAll('[data-edit-id]').forEach(button => button.addEventListener('click', () => editContent(button.dataset.editId)));
    list.querySelectorAll('[data-delete-id]').forEach(button => button.addEventListener('click', () => deleteContent(button.dataset.deleteId)));
}

$('content-kind').addEventListener('change', async () => {
    activeKind = $('content-kind').value;
    resetContentForm();
    await loadContentList();
});

async function editContent(id) {
    const { data, error } = await supabase.from('content_items').select('*').eq('id', id).single();
    if (error || !data) return showMessage(error?.message || 'Entry not found.', 'dashboard-message', true);
    $('content-id').value = data.id;
    $('content-kind').value = data.kind;
    activeKind = data.kind;
    $('content-title').value = data.title || '';
    $('content-category').value = data.category || '';
    $('content-body').value = data.body || '';
    $('content-published').checked = Boolean(data.published);
    $('content-form-heading').textContent = 'Edit content';
    await loadContentList();
    $('content-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
    showMessage('Editing: ' + data.title);
}

async function deleteContent(id) {
    if (!confirm('Delete this entry permanently?')) return;
    const { error } = await supabase.from('content_items').delete().eq('id', id);
    showMessage(error ? error.message : 'Entry deleted.', 'dashboard-message', Boolean(error));
    if (!error) {
        if ($('content-id').value === id) resetContentForm();
        await loadContentList();
    }
}

function resetContentForm() {
    $('content-form').reset();
    $('content-id').value = '';
    $('content-kind').value = activeKind;
    $('content-published').checked = true;
    $('content-form-heading').textContent = 'Create content';
}

$('content-reset').addEventListener('click', resetContentForm);
$('refresh-content').addEventListener('click', loadContentList);

$('content-form').addEventListener('submit', async event => {
    event.preventDefault();
    const id = $('content-id').value;
    const payload = {
        kind: $('content-kind').value,
        title: $('content-title').value.trim(),
        category: $('content-category').value.trim(),
        body: $('content-body').value.trim(),
        published: $('content-published').checked,
        updated_at: new Date().toISOString()
    };
    if (!payload.title) return showMessage('A title is required.');
    const saveButton = $('content-form').querySelector('button[type="submit"]');
    saveButton.disabled = true;
    try {
        const result = id
            ? await supabase.from('content_items').update(payload).eq('id', id)
            : await supabase.from('content_items').insert(payload);
        if (result.error) throw result.error;
        activeKind = payload.kind;
        resetContentForm();
        await loadContentList();
        showMessage(id ? 'Entry updated.' : 'Entry created.');
    } catch (error) {
        showMessage('Could not save entry: ' + error.message, 'dashboard-message', true);
    } finally {
        saveButton.disabled = false;
    }
});

/* Gallery management */
async function loadGallery() {
    const target = $('admin-gallery-list');
    target.innerHTML = '<p class="admin-small">Loading images…</p>';
    const { data, error } = await supabase.from('gallery_items')
        .select('id,storage_path,caption,created_at')
        .order('created_at', { ascending: false }).limit(100);
    if (error) {
        target.textContent = 'Could not load gallery: ' + error.message;
        return;
    }
    if (!data?.length) {
        target.innerHTML = '<p class="admin-small">No screenshots uploaded yet.</p>';
        return;
    }
    target.innerHTML = data.map(item => {
        const { data: publicData } = supabase.storage.from('4b4u-gallery').getPublicUrl(item.storage_path);
        return `<div class="admin-gallery-item">
          <img src="${escapeHTML(publicData.publicUrl)}" alt="Gallery image">
          <div><input type="text" maxlength="160" value="${escapeHTML(item.caption || '')}" aria-label="Image caption" data-caption-id="${escapeHTML(item.id)}">
            <div class="admin-gallery-actions"><button type="button" data-save-caption="${escapeHTML(item.id)}">Save caption</button><button type="button" class="danger-button" data-delete-gallery="${escapeHTML(item.id)}" data-path="${escapeHTML(item.storage_path)}">Delete</button></div>
          </div>
        </div>`;
    }).join('');
    target.querySelectorAll('[data-save-caption]').forEach(button => button.addEventListener('click', () => saveGalleryCaption(button.dataset.saveCaption)));
    target.querySelectorAll('[data-delete-gallery]').forEach(button => button.addEventListener('click', () => deleteGalleryItem(button.dataset.deleteGallery, button.dataset.path)));
}

$('refresh-gallery').addEventListener('click', loadGallery);

$('gallery-form').addEventListener('submit', async event => {
    event.preventDefault();
    const file = $('gallery-file').files[0];
    if (!file) return showMessage('Choose an image first.');
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) return showMessage('Only JPG, PNG and WebP images are allowed.', 'dashboard-message', true);
    if (file.size > 5 * 1024 * 1024) return showMessage('The image is larger than 5 MB.', 'dashboard-message', true);

    const button = $('gallery-form').querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = 'Uploading…';
    try {
        const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
        const path = `${currentUser.id}/${crypto.randomUUID()}.${extension}`;
        const upload = await supabase.storage.from('4b4u-gallery').upload(path, file, {
            contentType: file.type,
            cacheControl: '3600',
            upsert: false
        });
        if (upload.error) throw upload.error;
        const insert = await supabase.from('gallery_items').insert({
            storage_path: path,
            caption: $('gallery-caption').value.trim()
        });
        if (insert.error) {
            await supabase.storage.from('4b4u-gallery').remove([path]);
            throw insert.error;
        }
        $('gallery-form').reset();
        await loadGallery();
        showMessage('Screenshot uploaded.');
    } catch (error) {
        showMessage('Upload failed: ' + error.message, 'dashboard-message', true);
    } finally {
        button.disabled = false;
        button.textContent = 'Upload image';
    }
});

async function saveGalleryCaption(id) {
    const input = document.querySelector(`[data-caption-id="${CSS.escape(id)}"]`);
    const { error } = await supabase.from('gallery_items').update({ caption: input.value.trim() }).eq('id', id);
    showMessage(error ? error.message : 'Caption saved.', 'dashboard-message', Boolean(error));
}

async function deleteGalleryItem(id, path) {
    if (!confirm('Delete this screenshot permanently?')) return;
    const { error: storageError } = await supabase.storage.from('4b4u-gallery').remove([path]);
    if (storageError) return showMessage('Could not delete image file: ' + storageError.message, 'dashboard-message', true);
    const { error } = await supabase.from('gallery_items').delete().eq('id', id);
    showMessage(error ? error.message : 'Screenshot deleted.', 'dashboard-message', Boolean(error));
    if (!error) await loadGallery();
}

/* Website settings */
const settingDefaults = {
    site_tagline: 'Your world. Your freedom.',
    site_description: 'No rules. No limits. No protected bases. Explore a world where everything is possible. Build, survive and make your mark.',
    eagler_ip: 'wss://4b4u.eagler.host',
    java_ip: '4b4u.eagler.host',
    discord_url: 'https://discord.gg/4Y8dMxH6zx'
};

async function loadSettingsForm() {
    const { data, error } = await supabase.from('site_settings').select('key,value');
    if (error) return showMessage('Could not load settings: ' + error.message, 'dashboard-message', true);
    const values = { ...settingDefaults };
    (data || []).forEach(row => { if (Object.hasOwn(values, row.key)) values[row.key] = row.value; });
    $('setting-tagline').value = values.site_tagline;
    $('setting-description').value = values.site_description;
    $('setting-eagler').value = values.eagler_ip;
    $('setting-java').value = values.java_ip;
    $('setting-discord').value = values.discord_url;
}

$('settings-form').addEventListener('submit', async event => {
    event.preventDefault();
    const discord = $('setting-discord').value.trim();
    try {
        const url = new URL(discord);
        if (url.protocol !== 'https:') throw new Error('Discord URL must use HTTPS.');
        if (!url.hostname.endsWith('discord.gg') && !url.hostname.endsWith('discord.com')) {
            throw new Error('Enter a valid Discord invite URL.');
        }
    } catch (error) {
        return showMessage(error.message || 'Invalid Discord URL.', 'dashboard-message', true);
    }

    const rows = [
        ['site_tagline', $('setting-tagline').value.trim()],
        ['site_description', $('setting-description').value.trim()],
        ['eagler_ip', $('setting-eagler').value.trim()],
        ['java_ip', $('setting-java').value.trim()],
        ['discord_url', discord]
    ].map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }));

    const { error } = await supabase.from('site_settings').upsert(rows, { onConflict: 'key' });
    showMessage(error ? 'Settings could not be saved: ' + error.message : 'Website settings saved. Refresh the public website to see the changes.', 'dashboard-message', Boolean(error));
});

/* Initial session */
async function initialize() {
    if (!supabase) {
        showMessage('Supabase is not configured. Add the project URL and publishable key in assets/config.js.', 'login-message', true);
        return;
    }
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) return;
    try {
        await openDashboard(data.session.user);
    } catch (authError) {
        await supabase.auth.signOut();
        setLoggedIn(false);
        showMessage(authError.message, 'login-message', true);
    }
}

initialize();
