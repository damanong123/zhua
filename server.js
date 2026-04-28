const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'education-review-secret-key-2024';

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

let users = [
    {
        id: 1,
        username: 'admin',
        password: bcrypt.hashSync('admin', 10),
        role: 'admin',
        status: 'approved',
        name: '系统管理员',
        email: 'admin@edu.com',
        phone: '13800138000',
        createdAt: new Date().toISOString()
    }
];

let projects = [
    {
        id: 1,
        title: '高等数学课程资源建设',
        description: '建设高等数学在线课程资源，包括视频、课件、习题等',
        submitter: '张三',
        submitterId: null,
        status: 'pending',
        reviewStatus: 'unassigned',
        assignedExpert: null,
        reviewResult: null,
        reviewComment: null,
        files: [],
        createdAt: '2026-04-20T10:00:00.000Z'
    },
    {
        id: 2,
        title: '大学物理实验教学改革',
        description: '改革大学物理实验教学模式，引入虚拟仿真实验',
        submitter: '李四',
        submitterId: null,
        status: 'pending',
        reviewStatus: 'unassigned',
        assignedExpert: null,
        reviewResult: null,
        reviewComment: null,
        files: [],
        createdAt: '2026-04-22T14:30:00.000Z'
    },
    {
        id: 3,
        title: '英语听说能力提升平台',
        description: '开发在线英语听说练习平台，支持语音评测',
        submitter: '王五',
        submitterId: null,
        status: 'pending',
        reviewStatus: 'unassigned',
        assignedExpert: null,
        reviewResult: null,
        reviewComment: null,
        files: [],
        createdAt: '2026-04-25T09:00:00.000Z'
    }
];

let nextUserId = 2;
let nextProjectId = 4;

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: '未提供认证令牌' });
    }
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: '令牌无效' });
        }
        req.user = user;
        next();
    });
};

const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: '需要管理员权限' });
    }
    next();
};

const requireExpert = (req, res, next) => {
    if (req.user.role !== 'expert') {
        return res.status(403).json({ error: '需要专家权限' });
    }
    next();
};

app.post('/api/register', async (req, res) => {
    try {
        const { username, password, name, email, phone } = req.body;
        
        if (!username || !password || !name || !email) {
            return res.status(400).json({ error: '请填写所有必填字段' });
        }
        
        const existingUser = users.find(u => u.username === username);
        if (existingUser) {
            return res.status(400).json({ error: '用户名已存在' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const newUser = {
            id: nextUserId++,
            username,
            password: hashedPassword,
            role: 'expert',
            status: 'pending',
            name,
            email,
            phone: phone || '',
            createdAt: new Date().toISOString()
        };
        
        users.push(newUser);
        
        res.status(201).json({
            message: '注册成功，请等待管理员审核',
            user: {
                id: newUser.id,
                username: newUser.username,
                name: newUser.name,
                role: newUser.role,
                status: newUser.status
            }
        });
    } catch (error) {
        console.error('注册错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ error: '请输入用户名和密码' });
        }
        
        const user = users.find(u => u.username === username);
        if (!user) {
            return res.status(401).json({ error: '用户名或密码错误' });
        }
        
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ error: '用户名或密码错误' });
        }
        
        if (user.role === 'expert' && user.status !== 'approved') {
            return res.status(403).json({ 
                error: '您的账号尚未通过审核，请等待管理员审核',
                status: user.status
            });
        }
        
        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            message: '登录成功',
            token,
            user: {
                id: user.id,
                username: user.username,
                name: user.name,
                role: user.role,
                status: user.status
            }
        });
    } catch (error) {
        console.error('登录错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.get('/api/admin/experts', authenticateToken, requireAdmin, (req, res) => {
    try {
        const experts = users
            .filter(u => u.role === 'expert')
            .map(u => ({
                id: u.id,
                username: u.username,
                name: u.name,
                email: u.email,
                phone: u.phone,
                status: u.status,
                createdAt: u.createdAt
            }));
        
        res.json(experts);
    } catch (error) {
        console.error('获取专家列表错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.put('/api/admin/experts/:id/approve', authenticateToken, requireAdmin, (req, res) => {
    try {
        const expertId = parseInt(req.params.id);
        const expert = users.find(u => u.id === expertId && u.role === 'expert');
        
        if (!expert) {
            return res.status(404).json({ error: '专家不存在' });
        }
        
        expert.status = 'approved';
        
        res.json({
            message: '专家审核通过',
            expert: {
                id: expert.id,
                username: expert.username,
                name: expert.name,
                status: expert.status
            }
        });
    } catch (error) {
        console.error('审核专家错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.put('/api/admin/experts/:id/reject', authenticateToken, requireAdmin, (req, res) => {
    try {
        const expertId = parseInt(req.params.id);
        const expert = users.find(u => u.id === expertId && u.role === 'expert');
        
        if (!expert) {
            return res.status(404).json({ error: '专家不存在' });
        }
        
        expert.status = 'rejected';
        
        res.json({
            message: '专家审核已拒绝',
            expert: {
                id: expert.id,
                username: expert.username,
                name: expert.name,
                status: expert.status
            }
        });
    } catch (error) {
        console.error('拒绝专家错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.get('/api/admin/projects', authenticateToken, requireAdmin, (req, res) => {
    try {
        const projectsWithExperts = projects.map(p => {
            const assignedExpert = p.assignedExpert 
                ? users.find(u => u.id === p.assignedExpert)
                : null;
            
            return {
                ...p,
                assignedExpertName: assignedExpert ? assignedExpert.name : null,
                assignedExpertUsername: assignedExpert ? assignedExpert.username : null
            };
        });
        
        res.json(projectsWithExperts);
    } catch (error) {
        console.error('获取项目列表错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.put('/api/admin/projects/:id/assign', authenticateToken, requireAdmin, (req, res) => {
    try {
        const projectId = parseInt(req.params.id);
        const { expertId } = req.body;
        
        const project = projects.find(p => p.id === projectId);
        if (!project) {
            return res.status(404).json({ error: '项目不存在' });
        }
        
        if (project.submitterId && project.submitterId === expertId) {
            return res.status(400).json({ error: '不能将项目分配给提交该项目的专家' });
        }
        
        const expert = users.find(u => u.id === expertId && u.role === 'expert' && u.status === 'approved');
        if (!expert) {
            return res.status(400).json({ error: '专家不存在或未通过审核' });
        }
        
        project.assignedExpert = expertId;
        project.reviewStatus = 'assigned';
        
        const assignedExpert = users.find(u => u.id === project.assignedExpert);
        
        res.json({
            message: '项目分配成功',
            project: {
                ...project,
                assignedExpertName: assignedExpert ? assignedExpert.name : null
            }
        });
    } catch (error) {
        console.error('分配项目错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.get('/api/me', authenticateToken, (req, res) => {
    try {
        const user = users.find(u => u.id === req.user.id);
        if (!user) {
            return res.status(404).json({ error: '用户不存在' });
        }
        
        res.json({
            id: user.id,
            username: user.username,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            status: user.status
        });
    } catch (error) {
        console.error('获取用户信息错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.get('/api/expert/projects', authenticateToken, requireExpert, (req, res) => {
    try {
        const expertId = req.user.id;
        
        const expertProjects = projects
            .filter(p => p.assignedExpert === expertId)
            .map(p => ({
                ...p,
                assignedExpertName: users.find(u => u.id === p.assignedExpert)?.name || null
            }));
        
        res.json(expertProjects);
    } catch (error) {
        console.error('获取专家项目错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.put('/api/expert/projects/:id/review', authenticateToken, requireExpert, (req, res) => {
    try {
        const projectId = parseInt(req.params.id);
        const { reviewResult, reviewComment } = req.body;
        const expertId = req.user.id;
        
        const project = projects.find(p => p.id === projectId);
        if (!project) {
            return res.status(404).json({ error: '项目不存在' });
        }
        
        if (project.assignedExpert !== expertId) {
            return res.status(403).json({ error: '您没有权限评审此项目' });
        }
        
        if (!reviewResult || !['pass', 'fail'].includes(reviewResult)) {
            return res.status(400).json({ error: '请提供有效的评审结果' });
        }
        
        project.reviewResult = reviewResult;
        project.reviewComment = reviewComment || '';
        project.reviewStatus = 'reviewed';
        
        const assignedExpert = users.find(u => u.id === project.assignedExpert);
        
        res.json({
            message: '评审提交成功',
            project: {
                ...project,
                assignedExpertName: assignedExpert ? assignedExpert.name : null
            }
        });
    } catch (error) {
        console.error('提交评审错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.post('/api/projects/submit', authenticateToken, upload.array('files', 10), (req, res) => {
    try {
        const { title, description, submitter } = req.body;
        
        if (!title || !description || !submitter) {
            return res.status(400).json({ error: '请填写所有必填字段' });
        }
        
        const fileInfos = req.files ? req.files.map(file => ({
            filename: file.filename,
            originalname: file.originalname,
            size: file.size,
            path: `/uploads/${file.filename}`
        })) : [];
        
        const newProject = {
            id: nextProjectId++,
            title,
            description,
            submitter,
            submitterId: req.user.id,
            status: 'pending',
            reviewStatus: 'unassigned',
            assignedExpert: null,
            reviewResult: null,
            reviewComment: null,
            files: fileInfos,
            createdAt: new Date().toISOString()
        };
        
        projects.push(newProject);
        
        res.status(201).json({
            message: '项目提交成功',
            project: newProject
        });
    } catch (error) {
        console.error('提交项目错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.get('/api/projects/:id', authenticateToken, (req, res) => {
    try {
        const projectId = parseInt(req.params.id);
        const project = projects.find(p => p.id === projectId);
        
        if (!project) {
            return res.status(404).json({ error: '项目不存在' });
        }
        
        if (req.user.role === 'expert' && project.assignedExpert !== req.user.id) {
            return res.status(403).json({ error: '您没有权限查看此项目' });
        }
        
        const assignedExpert = project.assignedExpert 
            ? users.find(u => u.id === project.assignedExpert)
            : null;
        
        res.json({
            ...project,
            assignedExpertName: assignedExpert ? assignedExpert.name : null
        });
    } catch (error) {
        console.error('获取项目详情错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`教育资源评审系统已启动: http://localhost:${PORT}`);
    console.log('管理员账号: admin / admin');
});
