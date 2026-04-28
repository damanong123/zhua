const API_BASE = '/api';

let currentUser = null;
let token = null;
let expertsData = [];
let projectsData = [];
let currentFilter = 'all';
let currentProjectId = null;
let selectedFiles = [];

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    initNavigation();
    initEventListeners();
    loadDashboard();
    loadExperts();
    loadProjects();
});

function checkAuth() {
    token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (!token || !userStr) {
        window.location.href = 'index.html';
        return;
    }
    
    currentUser = JSON.parse(userStr);
    
    if (currentUser.role !== 'admin') {
        window.location.href = 'index.html';
        return;
    }
    
    document.getElementById('admin-name').textContent = currentUser.name || currentUser.username;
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
            } else if (targetSection === 'experts') {
                loadExperts();
            } else if (targetSection === 'projects') {
                loadProjects();
            }
        });
    });
}

function initEventListeners() {
    document.getElementById('logout-btn').addEventListener('click', logout);
    
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            if (this.closest('.filter-tabs').parentElement.id === 'experts-section' ||
                this.closest('#experts-section')) {
                filterExperts(this.dataset.filter);
            }
        });
    });
    
    initSubmitForm();
    initAssignModal();
    initDetailModal();
}

function loadDashboard() {
    const projects = projectsData.length > 0 ? projectsData : [];
    const experts = expertsData.length > 0 ? expertsData : [];
    
    document.getElementById('stat-projects').textContent = projects.length;
    document.getElementById('stat-experts').textContent = experts.length;
    document.getElementById('stat-pending').textContent = experts.filter(e => e.status === 'pending').length;
    document.getElementById('stat-reviewed').textContent = projects.filter(p => p.reviewStatus === 'reviewed').length;
}

async function loadExperts() {
    try {
        const response = await fetch(`${API_BASE}/admin/experts`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            expertsData = await response.json();
            renderExpertsTable(expertsData);
            loadDashboard();
        } else if (response.status === 401) {
            logout();
        }
    } catch (error) {
        console.error('加载专家列表错误:', error);
    }
}

function renderExpertsTable(experts) {
    const tbody = document.getElementById('experts-table-body');
    
    if (experts.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    <div class="empty-state-icon">📭</div>
                    <p>暂无专家数据</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = experts.map(expert => `
        <tr>
            <td>${expert.id}</td>
            <td>${escapeHtml(expert.username)}</td>
            <td>${escapeHtml(expert.name)}</td>
            <td>${escapeHtml(expert.email)}</td>
            <td>${expert.phone || '-'}</td>
            <td>
                <span class="status-badge ${expert.status}">
                    ${getStatusText(expert.status)}
                </span>
            </td>
            <td>${formatDate(expert.createdAt)}</td>
            <td>
                <div class="action-buttons">
                    ${expert.status === 'pending' ? `
                        <button class="btn btn-success" onclick="approveExpert(${expert.id})">通过</button>
                        <button class="btn btn-danger" onclick="rejectExpert(${expert.id})">拒绝</button>
                    ` : ''}
                </div>
            </td>
        </tr>
    `).join('');
}

function filterExperts(filter) {
    currentFilter = filter;
    
    document.querySelectorAll('#experts-section .filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.filter === filter) {
            btn.classList.add('active');
        }
    });
    
    let filteredExperts = expertsData;
    if (filter !== 'all') {
        filteredExperts = expertsData.filter(e => e.status === filter);
    }
    
    renderExpertsTable(filteredExperts);
}

async function approveExpert(id) {
    if (!confirm('确定要通过该专家的注册申请吗？')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/admin/experts/${id}/approve`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            alert('专家审核通过！');
            loadExperts();
        } else if (response.status === 401) {
            logout();
        }
    } catch (error) {
        console.error('审核专家错误:', error);
        alert('操作失败，请稍后重试');
    }
}

async function rejectExpert(id) {
    if (!confirm('确定要拒绝该专家的注册申请吗？')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/admin/experts/${id}/reject`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            alert('专家审核已拒绝！');
            loadExperts();
        } else if (response.status === 401) {
            logout();
        }
    } catch (error) {
        console.error('拒绝专家错误:', error);
        alert('操作失败，请稍后重试');
    }
}

async function loadProjects() {
    try {
        const response = await fetch(`${API_BASE}/admin/projects`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            projectsData = await response.json();
            renderProjectsTable(projectsData);
            loadDashboard();
        } else if (response.status === 401) {
            logout();
        }
    } catch (error) {
        console.error('加载项目列表错误:', error);
    }
}

function renderProjectsTable(projects) {
    const tbody = document.getElementById('projects-table-body');
    
    if (projects.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <div class="empty-state-icon">📭</div>
                    <p>暂无项目数据</p>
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
            <td>${project.assignedExpertName ? escapeHtml(project.assignedExpertName) : '-'}</td>
            <td>
                <span class="status-badge ${project.reviewStatus}">
                    ${getReviewStatusText(project.reviewStatus)}
                </span>
                ${project.reviewResult ? `<br><span class="status-badge ${project.reviewResult}">${getReviewResultText(project.reviewResult)}</span>` : ''}
            </td>
            <td>${formatDate(project.createdAt)}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-info" onclick="viewProject(${project.id})">详情</button>
                    ${project.reviewStatus !== 'reviewed' ? `
                        <button class="btn btn-primary" onclick="showAssignModal(${project.id})">分配</button>
                    ` : ''}
                </div>
            </td>
        </tr>
    `).join('');
}

async function viewProject(id) {
    try {
        const response = await fetch(`${API_BASE}/projects/${id}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const project = await response.json();
            showProjectDetail(project);
        } else if (response.status === 401) {
            logout();
        }
    } catch (error) {
        console.error('获取项目详情错误:', error);
        alert('获取项目详情失败');
    }
}

function showProjectDetail(project) {
    const modal = document.getElementById('project-detail-modal');
    const content = document.getElementById('project-detail-content');
    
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
            ${project.assignedExpertName ? `
                <div class="detail-row">
                    <span class="label">分配专家：</span>
                    <span>${escapeHtml(project.assignedExpertName)}</span>
                </div>
            ` : ''}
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
    
    modal.classList.add('show');
}

function initDetailModal() {
    const modal = document.getElementById('project-detail-modal');
    const closeBtns = modal.querySelectorAll('.modal-close');
    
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

function showAssignModal(projectId) {
    const project = projectsData.find(p => p.id === projectId);
    if (!project) return;
    
    currentProjectId = projectId;
    
    document.getElementById('assign-project-title').textContent = project.title;
    
    const select = document.getElementById('assign-expert');
    const approvedExperts = expertsData.filter(e => e.status === 'approved');
    
    select.innerHTML = '<option value="">请选择专家</option>';
    approvedExperts.forEach(expert => {
        const selected = project.assignedExpert === expert.id ? 'selected' : '';
        select.innerHTML += `<option value="${expert.id}" ${selected}>${escapeHtml(expert.name)} (${escapeHtml(expert.username)})</option>`;
    });
    
    document.getElementById('assign-modal').classList.add('show');
}

function initAssignModal() {
    const modal = document.getElementById('assign-modal');
    const closeBtns = modal.querySelectorAll('.modal-close, #assign-cancel');
    const confirmBtn = document.getElementById('assign-confirm');
    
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
    
    confirmBtn.addEventListener('click', async function() {
        const expertId = parseInt(document.getElementById('assign-expert').value);
        
        if (!expertId) {
            alert('请选择专家');
            return;
        }
        
        try {
            const response = await fetch(`${API_BASE}/admin/projects/${currentProjectId}/assign`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ expertId })
            });
            
            if (response.ok) {
                alert('项目分配成功！');
                modal.classList.remove('show');
                currentProjectId = null;
                loadProjects();
            } else if (response.status === 401) {
                logout();
            } else {
                const data = await response.json();
                alert(data.error || '分配失败');
            }
        } catch (error) {
            console.error('分配项目错误:', error);
            alert('操作失败，请稍后重试');
        }
    });
}

function initSubmitForm() {
    const form = document.getElementById('submit-project-form');
    const fileInput = document.getElementById('project-files');
    const fileListEl = document.getElementById('file-list');
    const messageEl = document.getElementById('submit-message');
    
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
                loadProjects();
                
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

function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getStatusText(status) {
    const map = {
        'pending': '待审核',
        'approved': '已通过',
        'rejected': '已拒绝'
    };
    return map[status] || status;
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
