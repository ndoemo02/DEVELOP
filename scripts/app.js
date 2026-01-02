/**
 * Developer Panel - Main JavaScript (Supabase Integrated)
 */

// ==================== STATE MANAGEMENT ====================
const state = {
    entries: [], // Populated from DB
    projects: [],
    aiSuggestions: [],
    filter: ''
};

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    await fetchEntries();
    await fetchProjects();
    // runInitialAIAnalysis(); // Run manually or on specific events to save prompt tokens
    renderBoard();
    renderProjects();
    renderAISuggestions();
    initEventListeners();
    initDragAndDrop();
}

// ==================== SUPABASE ACTIONS ====================
async function fetchEntries() {
    try {
        if (!supabase) throw new Error('Supabase client not initialized');

        const { data, error } = await supabase
            .from('entries')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        // Map database fields to app state format
        state.entries = data.map(entry => ({
            id: entry.id,
            title: entry.title,
            type: entry.type,
            tags: entry.tags || [],
            column: entry.column_id, // Map column_id from DB to column in state
            data: entry.content_data || {},
            date: new Date(entry.created_at).toLocaleString('pl-PL'),
            isArchived: entry.column_id === 'archived'
        }));
    } catch (err) {
        console.error('Błąd pobierania wpisów:', err);
        // Don't spam alert if just config missing initially
        if (err.message.includes('Supabase')) {
            showNotification('Skonfiguruj połączenie z bazą (scripts/config.js)', 'info');
        }
    }
}

async function fetchProjects() {
    try {
        // Call our secure Cloud Function
        const { data, error } = await supabase.functions.invoke('github-status');

        if (!error && data && Array.isArray(data)) {
            state.projects = data;
        } else {
            console.warn('GitHub proxy error:', error);
            // Fallback (zostawiamy, żeby nie było pusto w razie błędu konfiguracji)
            state.projects = [
                { name: 'Konfiguracja GitHub...', progress: 0, status: 'planning', statusText: 'Brak Tokenu' }
            ];
        }
    } catch (err) {
        console.error('Błąd pobierania projektów:', err);
    }
}

// ==================== ACTIONS ====================
async function addEntry() {
    const newEntry = {
        title: 'Nowy Pomysł: ' + new Date().toLocaleTimeString(),
        type: 'note',
        tags: ['Nowy'],
        column_id: 'inbox',
        content_data: {}
    };

    try {
        const { data, error } = await supabase
            .from('entries')
            .insert([newEntry])
            .select();

        if (error) throw error;

        if (data && data.length > 0) {
            const added = data[0];
            // Re-fetch to sync state fully
            await fetchEntries();
            renderBoard();

            // Client-side quick analysis for demo purposes
            analyzeEntry({
                id: added.id,
                title: added.title,
                tags: added.tags || [],
                type: added.type,
                data: added.content_data || {}
            });
            renderAISuggestions();

            const inbox = document.querySelector('[data-column="inbox"] .cards-container');
            if (inbox) inbox.scrollTop = 0;
            showNotification('Zapisano w bazie i przeanalizowano!', 'success');
        }
    } catch (err) {
        console.error(err);
        showNotification('Błąd zapisu (sprawdź konsolę)', 'info');
    }
}

// ==================== AI ANALYSIS LOGIC ====================
function runInitialAIAnalysis() {
    state.entries.forEach(entry => {
        analyzeEntry(entry);
    });
}

async function analyzeEntry(entry) {
    // Optimistic / Fallback logic if needed, but here we call Cloud Function
    try {
        const { data, error } = await supabase.functions.invoke('analyze-entry', {
            body: {
                title: entry.title,
                type: entry.type,
                content: entry.data.code || entry.data.thumbnail || '' // send minimal context
            }
        });

        if (error) throw error;

        // "data" is the JSON returned from OpenAI via our Deno function
        const { suggestedTag, summary } = data;

        // 1. Categorization Suggestion
        if (suggestedTag && !entry.tags.includes(suggestedTag)) {
            addAISuggestion({
                type: 'categorization',
                targetId: entry.id,
                suggestedTag: suggestedTag,
                text: `AI wykryło tematykę: ${suggestedTag}. Dodać tag?`
            });
        }

        // 2. Summary (If any)
        if (summary && !entry.data.summaryGenerated) {
            addAISuggestion({
                type: 'summary',
                targetId: entry.id,
                text: `AI Podsumowanie: "${summary}". Dodać do notatki?`
            });
        }
    } catch (err) {
        console.error('Edge Function Error:', err);
        // Fallback or silent fail
    }
}

function addAISuggestion(suggestion) {
    const exists = state.aiSuggestions.find(s =>
        s.targetId === suggestion.targetId && s.type === suggestion.type
    );
    if (!exists) {
        state.aiSuggestions.push({ ...suggestion, id: Date.now() + Math.random() });
    }
}

async function approveSuggestion(suggestionId) {
    const suggestion = state.aiSuggestions.find(s => s.id === suggestionId);
    if (!suggestion) return;

    const entry = state.entries.find(e => e.id === suggestion.targetId);
    if (!entry) {
        dismissSuggestion(suggestionId);
        return;
    }

    if (suggestion.type === 'categorization') {
        const newTags = [...entry.tags, suggestion.suggestedTag];
        entry.tags = newTags; // Optimistic

        try {
            const { error } = await supabase
                .from('entries')
                .update({ tags: newTags })
                .eq('id', entry.id);

            if (!error) {
                showNotification(`Tag '${suggestion.suggestedTag}' dodany!`, 'success');
                renderBoard();
            } else {
                showNotification('Błąd zapisu tagu', 'info');
            }
        } catch (e) { showNotification('Błąd bazy danych', 'info'); }

    } else if (suggestion.type === 'summary') {
        entry.data.summaryGenerated = true; // Optimistic
        try {
            await supabase
                .from('entries')
                .update({ content_data: entry.data })
                .eq('id', entry.id);
            showNotification('Podsumowanie wygenerowane!', 'success');
        } catch (e) { }
    }

    dismissSuggestion(suggestionId);
}

function dismissSuggestion(suggestionId) {
    state.aiSuggestions = state.aiSuggestions.filter(s => s.id !== suggestionId);
    renderAISuggestions();
}

// Global handlers
window.handleApprove = (id) => approveSuggestion(id);
window.handleDismiss = (id) => dismissSuggestion(id);

// ==================== RENDERING ====================
function renderBoard() {
    const columns = ['inbox', 'categorized', 'archived'];

    const filteredEntries = state.entries.filter(entry => {
        const query = state.filter.toLowerCase();
        const matchesTitle = entry.title.toLowerCase().includes(query);
        const matchesTags = entry.tags.some(tag => tag.toLowerCase().includes(query));
        return matchesTitle || matchesTags;
    });

    columns.forEach(colId => {
        const columnEl = document.querySelector(`.kanban-column[data-column="${colId}"]`);
        if (!columnEl) return;

        const container = columnEl.querySelector('.cards-container');
        container.innerHTML = '';

        const colEntries = filteredEntries.filter(e => e.column === colId);

        const countSpan = columnEl.querySelector('.column-header .card-count');
        if (countSpan) countSpan.textContent = colEntries.length;

        colEntries.forEach(entry => {
            const temp = document.createElement('div');
            temp.innerHTML = createCardHTML(entry);
            container.appendChild(temp.firstElementChild);
        });
    });

    initDragAndDrop(); // Re-bind drag events for new elements
    initCardActions();
}

function createCardHTML(entry) {
    let colorClass = 'card-purple';
    if (entry.tags.includes('Backend')) colorClass = 'card-green';
    if (entry.tags.includes('UI/UX')) colorClass = 'card-cyan';
    if (entry.type === 'reddit') colorClass = 'card-orange';
    if (entry.column === 'archived') colorClass += ' archived';

    let previewHTML = '';

    if (entry.type === 'youtube') {
        const thumb = entry.data.thumbnail || 'https://via.placeholder.com/80x50';
        previewHTML = `
            <div class="card-preview">
                <div class="preview-thumbnail youtube">
                    <img src="${thumb}" alt="Thumbnail">
                    <div class="play-overlay"><i class="fas fa-play"></i></div>
                </div>
                <button class="action-btn preview-link"><i class="fas fa-external-link-alt"></i></button>
            </div>`;
    } else if (entry.type === 'reddit') {
        previewHTML = `
            <div class="card-preview">
                <div class="preview-icon reddit"><i class="fab fa-reddit-alien"></i></div>
                <button class="action-btn preview-link"><i class="fas fa-external-link-alt"></i></button>
            </div>`;
    } else if (entry.type === 'github') {
        previewHTML = `
            <div class="card-preview">
                <div class="preview-icon github"><i class="fab fa-github"></i></div>
                <span class="card-date">${entry.date}</span>
                <button class="action-btn preview-link"><i class="fas fa-external-link-alt"></i></button>
            </div>`;
    } else if (entry.type === 'code') {
        const code = entry.data.code || '';
        previewHTML = `
            <div class="card-code">
                <pre><code>${highlightCode(code)}</code></pre>
            </div>`;
    }

    const tagsHTML = entry.tags.map(tag => {
        let tagColor = 'tag-purple';
        if (tag === 'Video') tagColor = 'tag-red';
        if (tag === 'UI/UX') tagColor = 'tag-cyan';
        if (tag === 'Backend') tagColor = 'tag-green';
        return `<span class="tag ${tagColor}">${tag}</span>`;
    }).join('');

    return `
        <article class="card ${colorClass}" draggable="true" data-id="${entry.id}">
            <div class="card-header">
                <h3 class="card-title">${entry.title}</h3>
                <div class="card-actions">
                    <button class="action-btn" aria-label="Link"><i class="fas fa-link"></i></button>
                    <button class="action-btn" aria-label="More"><i class="fas fa-ellipsis-v"></i></button>
                </div>
            </div>
            ${previewHTML}
            <div class="card-tags">
                ${tagsHTML}
            </div>
             ${(entry.type !== 'github' && entry.date && entry.type !== 'code') ? `<span class="card-date">${entry.date}</span>` : ''} 
        </article>
    `;
}

function highlightCode(code) {
    return code
        .replace(/def/g, '<span class="code-keyword">def</span>')
        .replace(/python/g, '<span class="code-function">python</span>')
        .replace(/'(.*?)'/g, '<span class="code-string">\'$1\'</span>');
}

function renderAISuggestions() {
    const container = document.querySelector('.ai-cards');
    if (!container) return;

    if (state.aiSuggestions.length === 0) {
        container.innerHTML = `<p class="section-subtitle" style="text-align:center; padding: 1rem;">Brak nowych sugestii. Jesteś na bieżąco! 🚀</p>`;
        return;
    }

    container.innerHTML = state.aiSuggestions.map(suggestion => {
        const icon = suggestion.type === 'categorization' ? 'fa-lightbulb' : 'fa-file-alt';
        const title = suggestion.type === 'categorization' ? 'Sugestia Kategorii' : 'Podsumowanie Treści';
        const approveText = suggestion.type === 'categorization' ? 'Zatwierdź' : 'Generuj';

        return `
            <div class="ai-card" data-id="${suggestion.id}">
                <h4 class="ai-card-title">
                    <i class="fas ${icon}"></i>
                    ${title}
                </h4>
                <p class="ai-card-text">${suggestion.text}</p>
                <div class="ai-card-actions">
                    <button class="btn btn-primary btn-small" onclick="handleApprove(${suggestion.id})">
                        ${approveText}
                    </button>
                    <button class="btn btn-ghost btn-small" onclick="handleDismiss(${suggestion.id})">Odrzuć</button>
                </div>
            </div>
        `;
    }).join('');
}

function renderProjects() {
    const list = document.querySelector('.project-list');
    if (!list) return;

    list.innerHTML = state.projects.map(project => `
        <div class="project-item">
            <div class="project-header">
                <div class="project-info">
                    <i class="fas fa-code-branch"></i>
                    <span class="project-name">${project.name}</span>
                </div>
                <div class="project-meta">
                    <span class="status-badge ${project.status}">${project.statusText}</span>
                </div>
            </div>
            <div class="progress-container">
                <div class="project-meta" style="margin-bottom: 4px; display: flex; justify-content: space-between;">
                     <span class="progress-text">Postęp</span>
                     <span class="progress-text">${project.progress}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${project.progress}%"></div>
                </div>
            </div>
        </div>
    `).join('');
}

// ==================== EVENT LISTENERS ====================
function initEventListeners() {
    const btn = document.querySelector('.new-entry-btn');
    if (btn) {
        const newBtn = btn.cloneNode(true); // remove old
        btn.parentNode.replaceChild(newBtn, btn);
        newBtn.addEventListener('click', addEntry);
    }

    const searchInput = document.querySelector('.search-box input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            state.filter = e.target.value;
            renderBoard();
        });
    }

    initSidebarToggle();
}

function initSidebarToggle() {
    if (window.innerWidth <= 900) createMobileMenuButton();
    window.addEventListener('resize', () => {
        if (window.innerWidth <= 900) createMobileMenuButton();
        else removeMobileMenuButton();
    });
}

function createMobileMenuButton() {
    if (document.querySelector('.mobile-menu-btn')) return;
    const btn = document.createElement('button');
    btn.className = 'mobile-menu-btn';
    btn.innerHTML = '<i class="fas fa-bars"></i>';
    btn.style.cssText = `
        position: fixed; top: 1rem; left: 1rem; z-index: 101;
        width: 40px; height: 40px; background: var(--bg-secondary);
        border: 1px solid var(--bg-tertiary); border-radius: 10px;
        color: var(--text-primary); display: flex; align-items: center; justify-content: center;
    `;
    btn.addEventListener('click', toggleSidebar);
    document.body.appendChild(btn);

    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.5); z-index: 99; opacity: 0; visibility: hidden;
        transition: opacity 0.3s;
    `;
    overlay.addEventListener('click', toggleSidebar);
    document.body.appendChild(overlay);
}

function removeMobileMenuButton() {
    const btn = document.querySelector('.mobile-menu-btn');
    const overlay = document.querySelector('.sidebar-overlay');
    if (btn) btn.remove();
    if (overlay) overlay.remove();
}

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    sidebar.classList.toggle('open');
    if (sidebar.classList.contains('open')) {
        overlay.style.opacity = '1';
        overlay.style.visibility = 'visible';
    } else {
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
    }
}

function initCardActions() {
    document.querySelectorAll('.card .action-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            showNotification('Akcja kliknięta', 'info');
        });
    });
}

// ==================== DRAG & DROP (DB-Synced) ====================
let draggedId = null;

function initDragAndDrop() {
    const cards = document.querySelectorAll('.card');
    cards.forEach(card => {
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);
    });

    const columns = document.querySelectorAll('.kanban-column');
    columns.forEach(column => {
        const container = column.querySelector('.cards-container');
        // Simple idempotency via removeEventListener
        container.removeEventListener('dragover', handleDragOver);
        container.removeEventListener('drop', handleDrop);
        container.addEventListener('dragover', handleDragOver);
        container.addEventListener('drop', handleDrop);

        // Visuals
        container.addEventListener('dragenter', (e) => {
            e.preventDefault();
            column.classList.add('drag-over');
        });
        container.addEventListener('dragleave', (e) => {
            const rect = column.getBoundingClientRect();
            if (e.clientX < rect.left || e.clientX > rect.right ||
                e.clientY < rect.top || e.clientY > rect.bottom) {
                column.classList.remove('drag-over');
            }
        });
    });
}

function handleDragStart(e) {
    this.classList.add('dragging');
    draggedId = parseInt(this.dataset.id);
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
    document.querySelectorAll('.kanban-column').forEach(col => col.classList.remove('drag-over'));
    draggedId = null;
}

function handleDragOver(e) {
    e.preventDefault();
}

async function handleDrop(e) {
    e.preventDefault();
    const columnEl = this.closest('.kanban-column');
    columnEl.classList.remove('drag-over');
    const newColumnId = columnEl.dataset.column;
    const columnNames = { 'inbox': 'Inbox', 'categorized': 'Skategoryzowane', 'archived': 'Archiwum' };

    if (draggedId) {
        // Optimistic State Update
        const entryIndex = state.entries.findIndex(e => e.id == draggedId);
        if (entryIndex > -1) {
            state.entries[entryIndex].column = newColumnId;
            renderBoard();

            // DB Update
            try {
                const { error } = await supabase
                    .from('entries')
                    .update({ column_id: newColumnId })
                    .eq('id', draggedId);

                if (!error) {
                    showNotification(`Przeniesiono do: ${columnNames[newColumnId] || newColumnId}`, 'success');
                } else {
                    throw error;
                }
            } catch (err) {
                showNotification('Błąd synchronizacji', 'info');
                console.error(err);
            }
        }
    }
}

function showNotification(message, type = 'info') {
    const div = document.createElement('div');
    div.className = `notification notification-${type}`;
    div.style.cssText = `
        position: fixed; bottom: 20px; right: 20px;
        background: var(--bg-secondary); color: var(--text-primary);
        padding: 1rem; border-radius: 8px; border: 1px solid var(--accent-primary);
        z-index: 1000; animation: fadeIn 0.3s; display: flex; gap: 10px; align-items: center;
    `;
    const icon = type === 'success' ? '<i class="fas fa-check-circle" style="color:var(--status-success);"></i>' : '<i class="fas fa-info-circle"></i>';
    div.innerHTML = `${icon} <span>${message}</span>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 2000);
}
