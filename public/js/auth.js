const API_BASE = '/api';

document.addEventListener('DOMContentLoaded', function() {
    initTabs();
    initLoginForm();
    initRegisterForm();
});

function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const formContainers = document.querySelectorAll('.form-container');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const targetTab = this.dataset.tab;
            
            tabBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            formContainers.forEach(container => {
                container.classList.remove('active');
                if (container.id === `${targetTab}-form`) {
                    container.classList.add('active');
                }
            });
            
            clearMessages();
        });
    });
}

function initLoginForm() {
    const form = document.getElementById('loginForm');
    const messageEl = document.getElementById('login-message');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = document.getElementById('login-username').value.trim();
        const password = document.getElementById('login-password').value;
        
        if (!username || !password) {
            showMessage(messageEl, '请输入用户名和密码', 'error');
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
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                showMessage(messageEl, '登录成功，正在跳转...', 'success');
                
                setTimeout(() => {
                    if (data.user.role === 'admin') {
                        window.location.href = 'admin.html';
                    } else if (data.user.role === 'expert') {
                        window.location.href = 'expert.html';
                    }
                }, 1000);
            } else {
                showMessage(messageEl, data.error || '登录失败', 'error');
            }
        } catch (error) {
            console.error('登录错误:', error);
            showMessage(messageEl, '网络错误，请稍后重试', 'error');
        }
    });
}

function initRegisterForm() {
    const form = document.getElementById('registerForm');
    const messageEl = document.getElementById('register-message');
    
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
                showMessage(messageEl, data.message + ' 请切换到登录页面试试', 'success');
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
