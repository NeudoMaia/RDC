import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import crypto from 'crypto';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { getDataStore, getStorageMode } from './storage';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_for_rdc';
const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.warn('[AVISO DE SEGURANÇA] JWT_SECRET não definido no ambiente de produção. Defina uma chave forte no .env!');
}

app.disable('x-powered-by');

// Security headers (sem dependências externas)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self), microphone=()');
  next();
});

// CORS configurável via CORS_ORIGINS (ex: "https://app.vercel.app,http://localhost:3000")
const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map(o => o.trim()).filter(Boolean)
  : null;

app.use(
  cors(
    allowedOrigins && allowedOrigins.length > 0
      ? {
          origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
              callback(null, true);
            } else {
              callback(new Error('Origem não permitida pelo CORS'));
            }
          },
          credentials: true,
        }
      : undefined
  )
);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Rate limiter simples em memória
interface RateEntry {
  count: number;
  resetAt: number;
}

function createRateLimiter(windowMs: number, max: number, message: string) {
  const store = new Map<string, RateEntry>();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (now > entry.resetAt) {
        store.delete(key);
      }
    }
  }, Math.max(windowMs, 60_000));
  if (typeof cleanup.unref === 'function') {
    cleanup.unref();
  }

  return (req: Request, res: Response, next: NextFunction) => {
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
      (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : null) ||
      req.ip ||
      req.socket.remoteAddress ||
      'unknown';

    const now = Date.now();
    const existing = store.get(ip);

    if (!existing || now > existing.resetAt) {
      store.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (existing.count >= max) {
      const retryAfterSec = Math.ceil((existing.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({ error: message });
    }

    existing.count += 1;
    next();
  };
}

const loginRateLimiter = createRateLimiter(
  15 * 60 * 1000,
  15,
  'Muitas tentativas de login. Aguarde alguns minutos e tente novamente.'
);

const forgotPasswordRateLimiter = createRateLimiter(
  15 * 60 * 1000,
  10,
  'Muitas tentativas de redefinição de senha. Aguarde alguns minutos e tente novamente.'
);

// Extend express Request interface for JWT User payload
export interface AuthRequest extends Request {
  user?: {
    id: string;
    matricula: string;
    role: string;
    name: string;
  };
}

// Helper para validar campos obrigatórios de um relatório
function validateReportPayload(body: any): string | null {
  const patologias = body?.patologias;
  if (patologias && typeof patologias === 'object') {
    for (const [key, entry] of Object.entries(patologias as Record<string, any>)) {
      if (entry && (entry.F || entry.S || entry.Q || entry.C || entry.B || entry.L)) {
        if (!entry.obs || typeof entry.obs !== 'string' || !entry.obs.trim()) {
          return `O campo de Observação é obrigatório para a patologia assinalada (${key}). Detalhe a percepção de risco.`;
        }
      }
    }
  }

  const parecer = typeof body?.parecer === 'string' ? body.parecer.trim() : '';
  if (!parecer) {
    return 'O campo "8 - Informações Complementares / Orientações à família/solicitante / Nexo Causal" é obrigatório.';
  }

  return null;
}

// Authentication Middleware
export function authenticateJWT(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, async (err, user) => {
      if (err) {
        return res.status(403).json({ error: 'Token inválido ou expirado' });
      }

      const payload = user as any;
      if (!payload || !payload.id) {
        return res.status(401).json({ error: 'Token inválido' });
      }

      try {
        const dbUser = await getDataStore().findUserById(payload.id);
        if (!dbUser) {
          return res.status(401).json({ error: 'Usuário não encontrado no banco de dados. Por favor, faça login novamente.' });
        }
        if (!dbUser.active) {
          return res.status(403).json({ error: 'Acesso desativado. Contate a administração.' });
        }
        req.user = {
          id: dbUser.id,
          matricula: dbUser.matricula,
          role: dbUser.role,
          name: dbUser.name
        };
        next();
      } catch (dbErr) {
        console.error('Database validation error:', dbErr);
        return res.status(500).json({ error: 'Erro interno ao validar autenticação' });
      }
    });
  } else {
    res.status(401).json({ error: 'Token de autenticação não fornecido' });
  }
}

// Admin role check middleware
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user && req.user.role === 'ADMIN') {
    next();
  } else {
    res.status(403).json({ error: 'Acesso negado: Administrador necessário' });
  }
}

// Healthcheck endpoint
app.get('/api/health', (_req, res) => {
  const storageMode = getStorageMode();
  res.status(200).json({
    status: 'ok',
    message: 'Backend is running correctly.',
    databaseConfigured: storageMode !== 'none',
    storageMode,
    runtime: process.env.VERCEL ? 'vercel' : 'node'
  });
});

// Middleware de prontidão do armazenamento e bootstrap inicial de administradores
app.use('/api', async (req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/health') {
    return next();
  }
  if (getStorageMode() === 'none') {
    return res.status(503).json({
      error: 'Banco de dados não configurado no servidor (DATABASE_URL ou Vercel Blob ausentes).'
    });
  }
  try {
    await ensureBootstrapAdmins();
    next();
  } catch (err) {
    console.error('Bootstrap admin error:', err);
    return res.status(503).json({
      error: 'Não foi possível conectar ao armazenamento de dados no momento. Tente novamente em instantes.'
    });
  }
});

// ============================================================================
// AUTHENTICATION ROUTES
// ============================================================================

// Login endpoint
app.post('/api/auth/login', loginRateLimiter, async (req, res) => {
  try {
    const matricula = typeof req.body.matricula === 'string' ? req.body.matricula.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!matricula || !password) {
      return res.status(400).json({ error: 'Matrícula e senha são obrigatórias' });
    }

    const user = await getDataStore().findUserByMatricula(matricula);

    if (!user) {
      return res.status(401).json({ error: 'Matrícula ou senha inválidas' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Matrícula ou senha inválidas' });
    }

    if (!user.active) {
      return res.status(403).json({ error: 'Acesso desativado. Contate a administração.' });
    }

    const token = jwt.sign(
      { id: user.id, matricula: user.matricula, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      token,
      user: {
        id: user.id,
        matricula: user.matricula,
        name: user.name,
        role: user.role,
        active: user.active
      }
    });
  } catch (error) {
    console.error('Error logging in:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// First Access / Authorized Password Reset endpoint
app.post('/api/auth/forgot-password', forgotPasswordRateLimiter, async (req, res) => {
  try {
    const matricula = typeof req.body.matricula === 'string' ? req.body.matricula.trim() : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (!matricula || !newPassword) {
      return res.status(400).json({ error: 'Matrícula e nova senha são obrigatórias' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres' });
    }

    const store = getDataStore();
    const user = await store.findUserByMatricula(matricula);

    if (!user) {
      return res.status(404).json({ error: 'Matrícula não encontrada' });
    }

    if (!user.active) {
      return res.status(403).json({ error: 'Acesso desativado. Contate a administração.' });
    }

    if (!user.mustChangePassword) {
      return res.status(403).json({
        error: 'Esta conta já possui senha ativa. Solicite a liberação de redefinição ao Administrador ou altere sua senha após fazer login.'
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await store.updateUser(user.id, { password: hashedPassword, mustChangePassword: false });

    res.json({ message: 'Senha definida com sucesso' });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Change Password endpoint (authenticated user)
app.post('/api/auth/change-password', authenticateJWT, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (!userId) {
      return res.status(401).json({ error: 'Não autorizado' });
    }

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Senha atual e nova senha são obrigatórias' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres' });
    }

    const store = getDataStore();
    const dbUser = await store.findUserById(userId);
    if (!dbUser) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    const isCurrentValid = await bcrypt.compare(currentPassword, dbUser.password);
    if (!isCurrentValid) {
      return res.status(401).json({ error: 'Senha atual incorreta' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await store.updateUser(userId, { password: hashedPassword, mustChangePassword: false });

    res.json({ message: 'Senha alterada com sucesso' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// ============================================================================
// REPORTS ROUTES
// ============================================================================

// Get all occurrences / reports (supports ?summary=1 to omit base64 photos)
app.get('/api/reports', authenticateJWT, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'ADMIN';
    const summary = req.query.summary === '1';

    const response = await getDataStore().listReports({ userId, isAdmin, summary });
    res.json(response);
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Get the next available report number for a given year
app.get('/api/reports/next-number', authenticateJWT, async (req, res) => {
  try {
    const ano = typeof req.query.ano === 'string' ? req.query.ano : new Date().getFullYear().toString();
    const nextNumero = await getDataStore().getNextReportNumber(ano);
    res.json({ nextNumero });
  } catch (error) {
    console.error('Error calculating next report number:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Get single full report by ID
app.get('/api/reports/:id', authenticateJWT, async (req: AuthRequest, res) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    const userId = req.user?.id;
    const role = req.user?.role;

    const existing = await getDataStore().getReportById(id);

    if (!existing) {
      return res.status(404).json({ error: 'Relatório não encontrado' });
    }

    if (role !== 'ADMIN' && existing.userId !== userId) {
      return res.status(403).json({ error: 'Acesso negado: você não pode acessar o relatório de outro agente' });
    }

    res.json({
      _id: existing.id,
      _savedAt: existing.createdAt,
      _updatedAt: existing.updatedAt,
      _updatedBy: existing.updatedBy || null,
      hasPhotos: existing.hasPhotos,
      userId: existing.userId,
      userName: existing.userName,
      userMatricula: existing.userMatricula,
      ...existing.content
    });
  } catch (error) {
    console.error('Error fetching single report:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Create report with atomic number generation
app.post('/api/reports', authenticateJWT, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Não autorizado' });

    const ano = typeof req.body.ano === 'string' ? req.body.ano : new Date().getFullYear().toString();
    const solicitante = typeof req.body.solicitante === 'string' ? req.body.solicitante : '';
    const bairro = typeof req.body.bairro === 'string' ? req.body.bairro : '';
    const endereco = typeof req.body.endereco === 'string' ? req.body.endereco : '';

    const validationError = validateReportPayload(req.body);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const created = await getDataStore().createReport({
      ano,
      solicitante,
      bairro,
      endereco,
      content: req.body,
      userId
    });

    res.status(201).json(created);
  } catch (error) {
    console.error('Error creating report:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Update report
app.put('/api/reports/:id', authenticateJWT, async (req: AuthRequest, res) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    const userId = req.user?.id;
    const role = req.user?.role;

    const store = getDataStore();
    const existing = await store.getReportById(id);

    if (!existing) {
      return res.status(404).json({ error: 'Relatório não encontrado' });
    }

    if (role !== 'ADMIN' && existing.userId !== userId) {
      return res.status(403).json({ error: 'Acesso negado: você não pode alterar o relatório de outro agente' });
    }

    const solicitante = typeof req.body.solicitante === 'string' ? req.body.solicitante : '';
    const bairro = typeof req.body.bairro === 'string' ? req.body.bairro : '';
    const endereco = typeof req.body.endereco === 'string' ? req.body.endereco : '';

    const validationError = validateReportPayload(req.body);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const updatedBy = req.user ? `${req.user.name} (${req.user.matricula})` : null;
    const updated = await store.updateReport(id, {
      solicitante,
      bairro,
      endereco,
      content: req.body,
      updatedBy
    });

    if (!updated) {
      return res.status(404).json({ error: 'Relatório não encontrado' });
    }

    res.json(updated);
  } catch (error) {
    console.error('Error updating report:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Delete report
app.delete('/api/reports/:id', authenticateJWT, async (req: AuthRequest, res) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    const userId = req.user?.id;
    const role = req.user?.role;

    const store = getDataStore();
    const existing = await store.getReportById(id);

    if (!existing) {
      return res.status(404).json({ error: 'Relatório não encontrado' });
    }

    if (role !== 'ADMIN' && existing.userId !== userId) {
      return res.status(403).json({ error: 'Acesso negado: você não pode deletar o relatório de outro agente' });
    }

    await store.deleteReport(id);
    res.json({ message: 'Relatório excluído com sucesso' });
  } catch (error) {
    console.error('Error deleting report:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// ============================================================================
// AGENT / USER MANAGEMENT ROUTES (ADMIN ONLY)
// ============================================================================

// List all users
app.get('/api/users', authenticateJWT, requireAdmin, async (_req, res) => {
  try {
    const users = await getDataStore().listUsers();
    res.json(users.map(u => ({
      id: u.id,
      matricula: u.matricula,
      name: u.name,
      role: u.role,
      active: u.active,
      mustChangePassword: u.mustChangePassword,
      reportsCount: u.reportsCount,
      createdAt: u.createdAt
    })));
  } catch (error) {
    console.error('Error listing users:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Create new user/agent
app.post('/api/users', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    const matricula = typeof req.body.matricula === 'string' ? req.body.matricula.trim() : '';
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const role = req.body.role === 'ADMIN' ? 'ADMIN' : 'AGENT';

    if (!matricula || !name) {
      return res.status(400).json({ error: 'Matrícula e nome são obrigatórios' });
    }

    const store = getDataStore();
    const existing = await store.findUserByMatricula(matricula);

    if (existing) {
      return res.status(400).json({ error: 'Esta matrícula já está cadastrada' });
    }

    // Hash a random placeholder password; user sets theirs in 'Primeiro acesso'
    const placeholderSecret = crypto.randomBytes(24).toString('hex');
    const placeholderHash = await bcrypt.hash(placeholderSecret, 10);

    const user = await store.createUser({
      matricula,
      name,
      role,
      active: true,
      mustChangePassword: true,
      password: placeholderHash
    });

    res.status(201).json({
      id: user.id,
      matricula: user.matricula,
      name: user.name,
      role: user.role,
      active: user.active,
      mustChangePassword: user.mustChangePassword,
      reportsCount: 0,
      createdAt: user.createdAt
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Activate / Deactivate user/agent
app.patch('/api/users/:id/status', authenticateJWT, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    if (id === req.user?.id) {
      return res.status(400).json({ error: 'Você não pode alterar o status da sua própria conta de administrador' });
    }

    const active = Boolean(req.body.active);
    const updated = await getDataStore().updateUser(id, { active });
    if (!updated) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    res.json({
      id: updated.id,
      matricula: updated.matricula,
      name: updated.name,
      role: updated.role,
      active: updated.active,
      mustChangePassword: updated.mustChangePassword,
      reportsCount: updated.reportsCount,
      createdAt: updated.createdAt
    });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Change user/agent role (ADMIN <-> AGENT)
app.patch('/api/users/:id/role', authenticateJWT, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    if (id === req.user?.id) {
      return res.status(400).json({ error: 'Você não pode alterar o perfil da sua própria conta de administrador' });
    }

    const role = req.body.role;
    if (role !== 'ADMIN' && role !== 'AGENT') {
      return res.status(400).json({ error: 'Perfil inválido. Utilize ADMIN ou AGENT.' });
    }

    const updated = await getDataStore().updateUser(id, { role });
    if (!updated) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    res.json({
      id: updated.id,
      matricula: updated.matricula,
      name: updated.name,
      role: updated.role,
      active: updated.active,
      mustChangePassword: updated.mustChangePassword,
      reportsCount: updated.reportsCount,
      createdAt: updated.createdAt
    });
  } catch (error) {
    console.error('Error updating user role:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Authorize password reset for a user/agent (Admin sets mustChangePassword = true)
app.post('/api/users/:id/reset-password', authenticateJWT, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    if (id === req.user?.id) {
      return res.status(400).json({ error: 'Use a opção "Alterar Senha" no menu para trocar sua própria senha' });
    }

    const store = getDataStore();
    const existing = await store.findUserById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    const placeholderSecret = crypto.randomBytes(24).toString('hex');
    const placeholderHash = await bcrypt.hash(placeholderSecret, 10);

    await store.updateUser(id, {
      password: placeholderHash,
      mustChangePassword: true
    });

    res.json({
      message: 'Redefinição liberada. O agente já pode cadastrar nova senha em "Primeiro acesso".'
    });
  } catch (error) {
    console.error('Error releasing password reset:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Delete user/agent (only allowed when no reports are linked)
app.delete('/api/users/:id', authenticateJWT, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    if (id === req.user?.id) {
      return res.status(400).json({ error: 'Você não pode excluir sua própria conta de administrador' });
    }

    const store = getDataStore();
    const reportCount = await store.countReportsByUser(id);
    if (reportCount > 0) {
      return res.status(409).json({
        error: 'Este agente possui relatórios registrados. Desative o acesso em vez de excluir para preservar o histórico oficial.'
      });
    }

    const deleted = await store.deleteUser(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    res.json({ message: 'Usuário excluído com sucesso' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Dashboard Statistics (preserves total global + adds detailed metrics)
app.get('/api/dashboard/stats', authenticateJWT, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'ADMIN';
    const stats = await getDataStore().getDashboardStats({ userId, isAdmin });
    res.json(stats);
  } catch (error) {
    console.error('Error computing dashboard stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Bootstrap inicial seguro de administradores (compatível com serverless e Vercel Blob)
let bootstrapPromise: Promise<void> | null = null;

async function ensureBootstrapAdmins(): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const store = getDataStore();
      const count = await store.countUsers();
      if (count === 0) {
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await store.createUser({
          name: 'Coordenador NUEME',
          matricula: 'admin',
          role: 'ADMIN',
          active: true,
          mustChangePassword: false,
          password: hashedPassword
        });
        console.log('Storage was empty. Seeded default admin account (matricula: admin).');
      }

      const primaryMatricula = (process.env.PRIMARY_ADMIN_MATRICULA || '51903').trim();
      const primaryName = (process.env.PRIMARY_ADMIN_NAME || 'Elineldo Pinheiro').trim();

      const existingPrimary = await store.findUserByMatricula(primaryMatricula);

      if (!existingPrimary) {
        const placeholderSecret = crypto.randomBytes(24).toString('hex');
        const placeholderHash = await bcrypt.hash(placeholderSecret, 10);
        await store.createUser({
          name: primaryName,
          matricula: primaryMatricula,
          role: 'ADMIN',
          active: true,
          mustChangePassword: true,
          password: placeholderHash
        });
        console.log(`Primary admin provisioned (matricula: ${primaryMatricula}, mustChangePassword: true).`);
      } else if (existingPrimary.role !== 'ADMIN' || !existingPrimary.active) {
        await store.updateUser(existingPrimary.id, { role: 'ADMIN', active: true });
        console.log(`Primary admin ensured active/ADMIN (matricula: ${primaryMatricula}).`);
      }
    })().catch((error) => {
      bootstrapPromise = null;
      throw error;
    });
  }
  return bootstrapPromise;
}

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
  ensureBootstrapAdmins().catch((error) => {
    console.error('Failed to bootstrap admin accounts:', error);
  });
}

export default app;
