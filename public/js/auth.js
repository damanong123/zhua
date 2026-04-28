const API_BASE = '/api';

document.addEventListener('DOMContentLoaded', function() {
    initRoleTabs();
    initTabs();
    initLoginForms();
    initRegisterForm();
});

function initRoleTabs() {
    const roleTabBtns = document.querySelectorAll('.role-tab-btn');
    const roleSections = document.querySelectorAll('.role-section');
    
    roleTabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const targetRole = this.dataset.role;
            
            roleTabBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            roleSections.forEach(section => {
                section.classList.remove('active');
                if (section.id === `${targetRole}-section`) {
                    section.classList.add('active');
                }
            });
            
            clearMessages();
        });
    });
}

function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const formContainers = document.querySelectorAll('.form-container');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const targetTab = this.dataset.tab;
            
            const parentSection = this.closest('.role-section');
            parentSection.querySelectorAll('.tab-btn').forEach(b => {
                b.classList.remove('active');
            });
            this.classList.add('active');
            
            parentSection.querySelectorAll('.form-container').forEach(container => {
                container.classList.remove('active');
                if (container.id === `${targetTab}-form`) {
                    container.classList.add('active');
                }
            });
            
            clearMessages();
        });
    });
}

function initLoginForms() {
    const expertLoginForm = document.getElementById('expertLoginForm');
    const expertMessageEl = document.getElementById('expert-login-message');
    
    const adminLoginForm = document.getElementById('adminLoginForm');
    const adminMessageEl = document.getElementById('admin-login-message');
    
    expertLoginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = document.getElementById('expert-login-username').value.trim();
        const password = document.getElementById('expert-login-password').value;
        
        if (!username || !password) {
            showMessage(expertMessageEl, '请输入用户名和密码', 'error');
            return;
        }
        
        try {
            const response = await fetch(`${API_BASE}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                if (data.user.role !== 'expert') {
                    showMessage(expertMessageEl, '该账号不是专家账号，请切换到管理员登录', 'error');
                    return;
                }
                
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                showMessage(expertMessageEl, '登录成功，正在跳转...', 'success');
                
                setTimeout(() => {
                    window.location.href = 'expert.html';
                }, 1000);
            } else {
                showMessage(expertMessageEl, data.error || '登录失败', 'error');
            }
        } catch (error) {
            console.error('登录错误:', error);
            showMessage(expertMessageEl, '网络错误，请稍后重试', 'error');
        }
    });
    
    adminLoginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = document.getElementById('admin-login-username').value.trim();
        const password = document.getElementById('admin-login-password').value;
        
        if (!username || !password) {
            showMessage(adminMessageEl, '请输入用户名和密码', 'error');
            return;
        }
        
        try {
            const response = await fetch(`${API_BASE}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                if (data.user.role !== 'admin') {
                    showMessage(adminMessageEl, '该账号不是管理员账号，请切换到专家登录', 'error');
                    return;
                }
                
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                showMessage(adminMessageEl, '登录成功，正在跳转...', 'success');
                
                setTimeout(() => {
                    window.location.href = 'admin.html';
                }, 1000);
            } else {
                showMessage(adminMessageEl, data.error || '登录失败', 'error');
            }
        } catch (error) {
            console.error('登录错误:', error);
            showMessage(adminMessageEl, '网络错误，请稍后重试', 'error');
        }
    });
}

function initRegisterForm() {
    const form = document.getElementById('expertRegisterForm');
    const messageEl = document.getElementById('register-message');
    const phoneInput = document.getElementById('register-phone');
    
    phoneInput.addEventListener('input', function(e) {
        this.value = this.value.replace(/[^\d]/g, '');
    });
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = document.getElementById('register-username').value.trim();
        const password = document.getElementById('register-password').value;
        const confirmPassword = document.getElementById('register-confirm-password').value;
        const name = document.getElementById('register-name').value.trim();
        const email = document.getElementById('register-email').value.trim();
        const phone = document.getElementById('register-phone').value.trim();
        
        if (!username || !password || !name || !email) {
            showMessage(messageEl, '请填写所有必填字段', 'error');
            return;
        }
        
        if (password !== confirmPassword) {
            showMessage(messageEl, '两次输入的密码不一致', 'error');
            return;
        }
        
        if (password.length < 6) {
            showMessage(messageEl, '密码长度至少为6位', 'error');
            return;
        }
        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showMessage(messageEl, '请输入有效的邮箱地址', 'error');
            return;
        }
        
        if (phone) {
            if (phone.length !== 11) {
                showMessage(messageEl, '手机号必须为11位数字', 'error');
                return;
            }
            
            const phoneRegex = /^1\d{10}$/;
            if (!phoneRegex.test(phone)) {
                showMessage(messageEl, '请输入有效的手机号（必须为11位纯数字）', 'error');
                return;
            }
        }
        
        try {
            const response = await fetch(`${API_BASE}/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    username,
                    password,
                    name,
                    email,
                    phone
                })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showMessage(messageEl, data.message + ' 请等待管理员审核', 'success');
                form.reset();
            } else {
                showMessage(messageEl, data.error || '注册失败', 'error');
            }
        } catch (error) {
            console.error('注册错误:', error);
            showMessage(messageEl, '网络错误，请稍后重试', 'error');
        }
    });
}

function showMessage(element, text, type) {
    element.textContent = text;
    element.className = 'message show ' + type;
}

function clearMessages() {
    document.querySelectorAll('.message').forEach(el => {
        el.className = 'message';
        el.textContent = '';
    });
}
