const API_BASE = '/api';

let currentUser = null;
let token = null;
let projectsData = [];
let currentFilter = 'all';
let currentProjectId = null;
let selectedFiles = [];

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    initNavigation();
    initEventListeners();
    loadDashboard();
    loadTasks();
});

function checkAuth() {
    token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (!token || !userStr) {
        window.location.href = 'index.html';
        return;
    }
    
    currentUser = JSON.parse(userStr);
    
    if (currentUser.role !== 'expert') {
        window.location.href = 'index.html';
        return;
    }
    
    document.getElementById('expert-name').textContent = currentUser.name || currentUser.username;
}

function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const targetSection = this.dataset.section;
            
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            document.querySelectorAll('.content-section').forEach(section => {
                section.classList.remove('active');
                if (section.id === `${targetSection}-section`) {
                    section.classList.add('active');
                }
            });
            
            if (targetSection === 'dashboard') {
                loadDashboard();
            } else if (targetSection === 'tasks') {
                loadTasks();
            }
        });
    });
}

function initEventListeners() {
    document.getElementById('logout-btn').addEventListener('click', logout);
    
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            if (this.closest('.filter-tabs').parentElement.id === 'tasks-section' ||
                this.closest('#tasks-section')) {
                filterTasks(this.dataset.filter);
            }
        });
    });
    
    initSubmitForm();
    initReviewModal();
    initViewModal();
}

function loadDashboard() {
    const projects = projectsData.length > 0 ? projectsData : [];
    
    document.getElementById('stat-total').textContent = projects.length;
    document.getElementById('stat-pending').textContent = projects.filter(p => p.reviewStatus === 'assigned').length;
    document.getElementById('stat-completed').textContent = projects.filter(p => p.reviewStatus === 'reviewed').length;
}

async function loadTasks() {
    try {
        const response = await fetch(`${API_BASE}/expert/projects`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            projectsData = await response.json();
            renderTasksTable(projectsData);
            loadDashboard();
        } else if (response.status === 401) {
            logout();
        }
    } catch (error) {
        console.error('加载任务列表错误:', error);
    }
}

function renderTasksTable(projects) {
    const tbody = document.getElementById('tasks-table-body');
    
    if (projects.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    <div class="empty-state-icon">📭</div>
                    <p>暂无评审任务</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = projects.map(project => `
        <tr>
            <td>${project.id}</td>
            <td>${escapeHtml(project.title)}</td>
            <td>${escapeHtml(project.submitter)}</td>
            <td>
                <span class="status-badge ${project.reviewStatus}">
                    ${getReviewStatusText(project.reviewStatus)}
                </span>
                ${project.reviewResult ? `<br><span class="status-badge ${project.reviewResult}">${getReviewResultText(project.reviewResult)}</span>` : ''}
            </td>
            <td>${formatDate(project.createdAt)}</td>
            <td>
                <div class="action-buttons">
                    ${project.reviewStatus === 'assigned' ? `
                        <button class="btn btn-primary" onclick="showReviewModal(${project.id})">开始评审</button>
                    ` : `
                        <button class="btn btn-info" onclick="showViewModal(${project.id})">查看详情</button>
                    `}
                </div>
            </td>
        </tr>
    `).join('');
}

function filterTasks(filter) {
    currentFilter = filter;
    
    document.querySelectorAll('#tasks-section .filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.filter === filter) {
            btn.classList.add('active');
        }
    });
    
    let filteredProjects = projectsData;
    if (filter === 'assigned') {
        filteredProjects = projectsData.filter(p => p.reviewStatus === 'assigned');
    } else if (filter === 'reviewed') {
        filteredProjects = projectsData.filter(p => p.reviewStatus === 'reviewed');
    }
    
    renderTasksTable(filteredProjects);
}

async function showReviewModal(projectId) {
    try {
        const response = await fetch(`${API_BASE}/projects/${projectId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const project = await response.json();
            currentProjectId = projectId;
            
            document.getElementById('review-project-title').textContent = project.title;
            document.getElementById('review-project-submitter').textContent = project.submitter;
            document.getElementById('review-project-description').textContent = project.description;
            
            const filesRow = document.getElementById('review-files-row');
            const filesEl = document.getElementById('review-project-files');
            
            if (project.files && project.files.length > 0) {
                filesRow.style.display = 'flex';
                filesEl.innerHTML = project.files.map(file => `
                    <a href="${file.path}" target="_blank">${escapeHtml(file.originalname)}</a><br>
                `).join('');
            } else {
                filesRow.style.display = 'none';
            }
            
            document.getElementById('review-form').reset();
            document.getElementById('review-message').className = 'message';
            document.getElementById('review-message').textContent = '';
            
            document.getElementById('review-modal').classList.add('show');
        } else if (response.status === 401) {
            logout();
        }
    } catch (error) {
        console.error('获取项目详情错误:', error);
        alert('获取项目详情失败');
    }
}

function initReviewModal() {
    const modal = document.getElementById('review-modal');
    const closeBtns = modal.querySelectorAll('.modal-close, #review-cancel');
    const submitBtn = document.getElementById('review-submit');
    const form = document.getElementById('review-form');
    const messageEl = document.getElementById('review-message');
    
    closeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modal.classList.remove('show');
            currentProjectId = null;
        });
    });
    
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.classList.remove('show');
            currentProjectId = null;
        }
    });
    
    submitBtn.addEventListener('click', async function() {
        const reviewResult = document.querySelector('input[name="reviewResult"]:checked');
        
        if (!reviewResult) {
            showMessage(messageEl, '请选择评审结果', 'error');
            return;
        }
        
        const reviewComment = document.getElementById('review-comment').value;
        
        try {
            const response = await fetch(`${API_BASE}/expert/projects/${currentProjectId}/review`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    reviewResult: reviewResult.value,
                    reviewComment: reviewComment
                })
            });
            
            if (response.ok) {
                showMessage(messageEl, '评审提交成功！', 'success');
                
                setTimeout(() => {
                    modal.classList.remove('show');
                    currentProjectId = null;
                    loadTasks();
                }, 1500);
            } else if (response.status === 401) {
                logout();
            } else {
                const data = await response.json();
                showMessage(messageEl, data.error || '提交失败', 'error');
            }
        } catch (error) {
            console.error('提交评审错误:', error);
            showMessage(messageEl, '网络错误，请稍后重试', 'error');
        }
    });
    
    form.addEventListener('submit', function(e) {
        e.preventDefault();
    });
}

async function showViewModal(projectId) {
    try {
        const response = await fetch(`${API_BASE}/projects/${projectId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const project = await response.json();
            const content = document.getElementById('view-detail-content');
            
            content.innerHTML = `
                <div class="project-detail">
                    <h4>${escapeHtml(project.title)}</h4>
                    <div class="detail-row">
                        <span class="label">提交人：</span>
                        <span>${escapeHtml(project.submitter)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="label">项目描述：</span>
                        <span>${escapeHtml(project.description)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="label">评审状态：</span>
                        <span>
                            <span class="status-badge ${project.reviewStatus}">
                                ${getReviewStatusText(project.reviewStatus)}
                            </span>
                        </span>
                    </div>
                    ${project.reviewResult ? `
                        <div class="detail-row">
                            <span class="label">评审结果：</span>
                            <span>
                                <span class="status-badge ${project.reviewResult}">
                                    ${getReviewResultText(project.reviewResult)}
                                </span>
                            </span>
                        </div>
                    ` : ''}
                    ${project.reviewComment ? `
                        <div class="detail-row">
                            <span class="label">评审意见：</span>
                            <span>${escapeHtml(project.reviewComment)}</span>
                        </div>
                    ` : ''}
                    ${project.files && project.files.length > 0 ? `
                        <div class="detail-row">
                            <span class="label">附件：</span>
                            <span>
                                ${project.files.map(file => `
                                    <a href="${file.path}" target="_blank">${escapeHtml(file.originalname)}</a>
                                `).join('<br>')}
                            </span>
                        </div>
                    ` : ''}
                    <div class="detail-row">
                        <span class="label">提交时间：</span>
                        <span>${formatDate(project.createdAt)}</span>
                    </div>
                </div>
            `;
            
            document.getElementById('view-modal').classList.add('show');
        } else if (response.status === 401) {
            logout();
        }
    } catch (error) {
        console.error('获取项目详情错误:', error);
        alert('获取项目详情失败');
    }
}

function initViewModal() {
    const modal = document.getElementById('view-modal');
    const closeBtns = modal.querySelectorAll('.modal-close, .modal-close-btn');
    
    closeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modal.classList.remove('show');
        });
    });
    
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.classList.remove('show');
        }
    });
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getReviewStatusText(status) {
    const map = {
        'unassigned': '未分配',
        'assigned': '待评审',
        'reviewed': '已评审'
    };
    return map[status] || status;
}

function getReviewResultText(result) {
    const map = {
        'pass': '通过',
        'fail': '不通过'
    };
    return map[result] || result;
}

function showMessage(element, text, type) {
    element.textContent = text;
    element.className = 'message show ' + type;
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function initSubmitForm() {
    const form = document.getElementById('submit-project-form');
    if (!form) return;
    
    const fileInput = document.getElementById('project-files');
    const fileListEl = document.getElementById('file-list');
    const messageEl = document.getElementById('submit-message');
    
    if (!fileInput || !fileListEl || !messageEl) return;
    
    fileInput.addEventListener('change', function(e) {
        const files = Array.from(e.target.files);
        selectedFiles = files;
        
        if (files.length > 0) {
            fileListEl.innerHTML = files.map((file, index) => `
                <div class="file-item">
                    <span>
                        <span class="file-name">${escapeHtml(file.name)}</span>
                        <span class="file-size">(${formatFileSize(file.size)})</span>
                    </span>
                    <button type="button" class="remove-btn" data-index="${index}">&times;</button>
                </div>
            `).join('');
        } else {
            fileListEl.innerHTML = '';
        }
    });
    
    fileListEl.addEventListener('click', function(e) {
        if (e.target.classList.contains('remove-btn')) {
            const index = parseInt(e.target.dataset.index);
            selectedFiles.splice(index, 1);
            
            const dt = new DataTransfer();
            selectedFiles.forEach(file => dt.items.add(file));
            fileInput.files = dt.files;
            
            if (selectedFiles.length > 0) {
                fileListEl.innerHTML = selectedFiles.map((file, i) => `
                    <div class="file-item">
                        <span>
                            <span class="file-name">${escapeHtml(file.name)}</span>
                            <span class="file-size">(${formatFileSize(file.size)})</span>
                        </span>
                        <button type="button" class="remove-btn" data-index="${i}">&times;</button>
                    </div>
                `).join('');
            } else {
                fileListEl.innerHTML = '';
            }
        }
    });
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = new FormData(form);
        
        if (selectedFiles.length > 0) {
            formData.delete('files');
            selectedFiles.forEach(file => {
                formData.append('files', file);
            });
        }
        
        try {
            const response = await fetch(`${API_BASE}/projects/submit`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });
            
            if (response.ok) {
                showMessage(messageEl, '项目提交成功！', 'success');
                form.reset();
                selectedFiles = [];
                fileListEl.innerHTML = '';
                
                setTimeout(() => {
                    messageEl.classList.remove('show');
                }, 3000);
            } else if (response.status === 401) {
                logout();
            } else {
                const data = await response.json();
                showMessage(messageEl, data.error || '提交失败', 'error');
            }
        } catch (error) {
            console.error('提交项目错误:', error);
            showMessage(messageEl, '网络错误，请稍后重试', 'error');
        }
    });
}
