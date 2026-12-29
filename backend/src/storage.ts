import crypto from 'crypto';
import { PrismaClient, Prisma } from '@prisma/client';
import { put, get, del } from '@vercel/blob';

export type StorageMode = 'postgres' | 'vercel-blob' | 'none';

export function getStorageMode(): StorageMode {
  if (process.env.DATABASE_URL) return 'postgres';
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) return 'vercel-blob';
  return 'none';
}

export interface StoredUser {
  id: string;
  matricula: string;
  name: string;
  email?: string | null;
  password: string;
  role: string;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface StoredUserWithCount extends StoredUser {
  reportsCount: number;
}

export interface StoredReport {
  id: string;
  numero: string;
  ano: string;
  solicitante: string;
  bairro: string;
  endereco: string;
  content: Record<string, any>;
  updatedBy: string | null;
  userId: string;
  userName: string;
  userMatricula: string;
  createdAt: string;
  updatedAt: string;
  hasPhotos: boolean;
}

export interface DataStore {
  readonly mode: 'postgres' | 'vercel-blob';
  countUsers(): Promise<number>;
  findUserById(id: string): Promise<StoredUser | null>;
  findUserByMatricula(matricula: string): Promise<StoredUser | null>;
  listUsers(): Promise<StoredUserWithCount[]>;
  createUser(input: {
    matricula: string;
    name: string;
    role: string;
    active: boolean;
    mustChangePassword: boolean;
    password: string;
  }): Promise<StoredUserWithCount>;
  updateUser(
    id: string,
    data: Partial<Pick<StoredUser, 'role' | 'active' | 'mustChangePassword' | 'password'>>
  ): Promise<StoredUserWithCount | null>;
  deleteUser(id: string): Promise<boolean>;
  countReportsByUser(userId: string): Promise<number>;
  listReports(opts: { userId?: string; isAdmin: boolean; summary: boolean }): Promise<any[]>;
  getReportById(id: string): Promise<StoredReport | null>;
  getNextReportNumber(ano: string): Promise<string>;
  createReport(input: {
    ano: string;
    solicitante: string;
    bairro: string;
    endereco: string;
    content: Record<string, any>;
    userId: string;
  }): Promise<any>;
  updateReport(
    id: string,
    input: {
      solicitante: string;
      bairro: string;
      endereco: string;
      content: Record<string, any>;
      updatedBy: string | null;
    }
  ): Promise<any | null>;
  deleteReport(id: string): Promise<boolean>;
  getDashboardStats(opts: { userId?: string; isAdmin: boolean }): Promise<any>;
}

function computeNextNumber(numeros: string[]): string {
  let nextNum = 1;
  if (numeros.length > 0) {
    const nums = numeros
      .map(n => parseInt(n, 10))
      .filter(n => !isNaN(n));
    if (nums.length > 0) {
      nextNum = Math.max(...nums) + 1;
    }
  }
  return String(nextNum).padStart(3, '0');
}

function computeStatsFromContents(totalReports: number, contents: Record<string, any>[]) {
  let interdicoes = 0;
  let familiasAtingidas = 0;
  let pessoasAtingidas = 0;
  let obitos = 0;
  const byRegional: Record<string, number> = {};
  const byCategoria: Record<string, number> = {};

  for (const c of contents) {
    const medidas = Array.isArray(c.medidas) ? c.medidas : [];
    if (medidas.some((m: string) => typeof m === 'string' && m.toLowerCase().includes('interdição'))) {
      interdicoes += 1;
    }

    const fam = parseInt(String(c.familias || '0'), 10);
    const adu = parseInt(String(c.adultos || '0'), 10);
    const cri = parseInt(String(c.criancas || '0'), 10);
    const ido = parseInt(String(c.idosos || '0'), 10);
    const obi = parseInt(String(c.obitos || '0'), 10);

    if (!isNaN(fam)) familiasAtingidas += fam;
    if (!isNaN(adu)) pessoasAtingidas += adu;
    if (!isNaN(cri)) pessoasAtingidas += cri;
    if (!isNaN(ido)) pessoasAtingidas += ido;
    if (!isNaN(obi)) obitos += obi;

    const reg = typeof c.regional === 'string' && c.regional.trim() ? c.regional.trim() : 'Não informada';
    byRegional[reg] = (byRegional[reg] || 0) + 1;

    const cat = typeof c.eventoCat === 'string' && c.eventoCat.trim() ? c.eventoCat.trim() : 'Não classificada';
    byCategoria[cat] = (byCategoria[cat] || 0) + 1;
  }

  return {
    total: totalReports,
    open: 0,
    critical: 0,
    scopedTotal: contents.length,
    interdicoes,
    familiasAtingidas,
    pessoasAtingidas,
    obitos,
    byRegional,
    byCategoria
  };
}

// ============================================================================
// IMPLEMENTAÇÃO 1: POSTGRESQL / PRISMA (DOCKER OU NEON/SUPABASE)
// ============================================================================

const globalForPrisma = globalThis as typeof globalThis & { __rdcPrisma?: PrismaClient };

function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.__rdcPrisma) {
    globalForPrisma.__rdcPrisma = new PrismaClient();
  }
  return globalForPrisma.__rdcPrisma;
}

class PrismaDataStore implements DataStore {
  readonly mode = 'postgres' as const;

  private get prisma(): PrismaClient {
    return getPrismaClient();
  }

  async countUsers(): Promise<number> {
    return this.prisma.user.count();
  }

  async findUserById(id: string): Promise<StoredUser | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findUserByMatricula(matricula: string): Promise<StoredUser | null> {
    return this.prisma.user.findUnique({ where: { matricula } });
  }

  async listUsers(): Promise<StoredUserWithCount[]> {
    const users = await this.prisma.user.findMany({
      include: { _count: { select: { reports: true } } },
      orderBy: { name: 'asc' }
    });
    return users.map(u => ({
      id: u.id,
      matricula: u.matricula,
      name: u.name,
      email: u.email,
      password: u.password,
      role: u.role,
      active: u.active,
      mustChangePassword: u.mustChangePassword,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      reportsCount: u._count.reports
    }));
  }

  async createUser(input: {
    matricula: string;
    name: string;
    role: string;
    active: boolean;
    mustChangePassword: boolean;
    password: string;
  }): Promise<StoredUserWithCount> {
    const u = await this.prisma.user.create({
      data: {
        matricula: input.matricula,
        name: input.name,
        role: input.role,
        active: input.active,
        mustChangePassword: input.mustChangePassword,
        password: input.password
      }
    });
    return {
      ...u,
      reportsCount: 0
    };
  }

  async updateUser(
    id: string,
    data: Partial<Pick<StoredUser, 'role' | 'active' | 'mustChangePassword' | 'password'>>
  ): Promise<StoredUserWithCount | null> {
    try {
      const updated = await this.prisma.user.update({
        where: { id },
        data,
        include: { _count: { select: { reports: true } } }
      });
      return {
        id: updated.id,
        matricula: updated.matricula,
        name: updated.name,
        email: updated.email,
        password: updated.password,
        role: updated.role,
        active: updated.active,
        mustChangePassword: updated.mustChangePassword,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
        reportsCount: updated._count.reports
      };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
        return null;
      }
      throw err;
    }
  }

  async deleteUser(id: string): Promise<boolean> {
    try {
      await this.prisma.user.delete({ where: { id } });
      return true;
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
        return false;
      }
      throw err;
    }
  }

  async countReportsByUser(userId: string): Promise<number> {
    return this.prisma.report.count({ where: { userId } });
  }

  async listReports(opts: { userId?: string; isAdmin: boolean; summary: boolean }): Promise<any[]> {
    const reports = await this.prisma.report.findMany({
      where: opts.isAdmin ? {} : { userId: opts.userId },
      include: { user: { select: { name: true, matricula: true } } },
      orderBy: { createdAt: 'desc' }
    });

    return reports.map(r => {
      const contentObj = (r.content && typeof r.content === 'object' ? r.content : {}) as Record<string, any>;
      const { summary, hasPhotos, photosCount } = stripPhotos(contentObj);

      if (opts.summary) {
        return {
          _id: r.id,
          _savedAt: r.createdAt.toISOString(),
          _updatedAt: r.updatedAt.toISOString(),
          _updatedBy: r.updatedBy || null,
          _isSummary: true,
          hasPhotos,
          photosCount,
          userId: r.userId,
          userName: r.user.name,
          userMatricula: r.user.matricula,
          ...summary,
          foto1: null,
          foto2: null,
          foto3: null,
          foto4: null,
          fotosExtras: []
        };
      }

      return {
        _id: r.id,
        _savedAt: r.createdAt.toISOString(),
        _updatedAt: r.updatedAt.toISOString(),
        _updatedBy: r.updatedBy || null,
        hasPhotos,
        photosCount,
        userId: r.userId,
        userName: r.user.name,
        userMatricula: r.user.matricula,
        ...contentObj
      };
    });
  }

  async getReportById(id: string): Promise<StoredReport | null> {
    const existing = await this.prisma.report.findUnique({
      where: { id },
      include: { user: { select: { name: true, matricula: true } } }
    });
    if (!existing) return null;

    const contentObj = (existing.content && typeof existing.content === 'object'
      ? existing.content
      : {}) as Record<string, any>;
    const hasPhotos = Boolean(contentObj.foto1 || contentObj.foto2 || contentObj.foto3 || contentObj.foto4);

    return {
      id: existing.id,
      numero: existing.numero,
      ano: existing.ano,
      solicitante: existing.solicitante,
      bairro: existing.bairro,
      endereco: existing.endereco,
      content: contentObj,
      updatedBy: existing.updatedBy || null,
      userId: existing.userId,
      userName: existing.user.name,
      userMatricula: existing.user.matricula,
      createdAt: existing.createdAt.toISOString(),
      updatedAt: existing.updatedAt.toISOString(),
      hasPhotos
    };
  }

  async getNextReportNumber(ano: string): Promise<string> {
    const reportsForYear = await this.prisma.report.findMany({
      where: { ano },
      select: { numero: true }
    });
    return computeNextNumber(reportsForYear.map(r => r.numero));
  }

  async createReport(input: {
    ano: string;
    solicitante: string;
    bairro: string;
    endereco: string;
    content: Record<string, any>;
    userId: string;
  }): Promise<any> {
    const lockKey = `rpr_seq_${input.ano}`;
    let report = null;
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        report = await this.prisma.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

          const reportsForYear = await tx.report.findMany({
            where: { ano: input.ano },
            select: { numero: true }
          });

          const autoNumero = computeNextNumber(reportsForYear.map(r => r.numero));
          const content = {
            ...input.content,
            numero: autoNumero,
            ano: input.ano
          };

          return tx.report.create({
            data: {
              numero: autoNumero,
              ano: input.ano,
              solicitante: input.solicitante,
              bairro: input.bairro,
              endereco: input.endereco,
              content,
              userId: input.userId
            }
          });
        });
        break;
      } catch (txErr) {
        const isUniqueConflict =
          txErr instanceof Prisma.PrismaClientKnownRequestError && txErr.code === 'P2002';
        if (isUniqueConflict && attempt < maxAttempts) {
          continue;
        }
        throw txErr;
      }
    }

    if (!report) {
      throw new Error('Não foi possível gerar a numeração do relatório.');
    }

    return {
      _id: report.id,
      _savedAt: report.createdAt.toISOString(),
      _updatedAt: report.updatedAt.toISOString(),
      _updatedBy: null,
      userId: report.userId,
      ...(report.content as object)
    };
  }

  async updateReport(
    id: string,
    input: {
      solicitante: string;
      bairro: string;
      endereco: string;
      content: Record<string, any>;
      updatedBy: string | null;
    }
  ): Promise<any | null> {
    const existing = await this.prisma.report.findUnique({ where: { id } });
    if (!existing) return null;

    const content = {
      ...input.content,
      numero: existing.numero,
      ano: existing.ano
    };

    const updated = await this.prisma.report.update({
      where: { id },
      data: {
        solicitante: input.solicitante || existing.solicitante,
        bairro: input.bairro || existing.bairro,
        endereco: input.endereco || existing.endereco,
        updatedBy: input.updatedBy,
        content
      }
    });

    return {
      _id: updated.id,
      _savedAt: updated.createdAt.toISOString(),
      _updatedAt: updated.updatedAt.toISOString(),
      _updatedBy: updated.updatedBy || null,
      userId: updated.userId,
      ...(updated.content as object)
    };
  }

  async deleteReport(id: string): Promise<boolean> {
    try {
      await this.prisma.report.delete({ where: { id } });
      return true;
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
        return false;
      }
      throw err;
    }
  }

  async getDashboardStats(opts: { userId?: string; isAdmin: boolean }): Promise<any> {
    const totalReports = await this.prisma.report.count();
    const scopedReports = await this.prisma.report.findMany({
      where: opts.isAdmin ? {} : { userId: opts.userId },
      select: { content: true }
    });
    const contents = scopedReports.map(r =>
      (r.content && typeof r.content === 'object' ? r.content : {}) as Record<string, any>
    );
    return computeStatsFromContents(totalReports, contents);
  }
}

// ============================================================================
// IMPLEMENTAÇÃO 2: VERCEL BLOB PRIVADO (access: 'private')
// ============================================================================

const USERS_PATH = 'rdc/users.json';
const REPORTS_INDEX_PATH = 'rdc/reports-index.json';
const reportPath = (id: string) => `rdc/reports/${id}.json`;

interface SerializedUser {
  id: string;
  matricula: string;
  name: string;
  email?: string | null;
  password: string;
  role: string;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ReportIndexEntry {
  id: string;
  numero: string;
  ano: string;
  solicitante: string;
  bairro: string;
  endereco: string;
  userId: string;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
  hasPhotos: boolean;
  photosCount?: number;
  contentSummary: Record<string, any>;
}

interface FullBlobReport {
  id: string;
  numero: string;
  ano: string;
  solicitante: string;
  bairro: string;
  endereco: string;
  userId: string;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
  content: Record<string, any>;
}

function hydrateUser(u: SerializedUser): StoredUser {
  return {
    id: u.id,
    matricula: u.matricula,
    name: u.name,
    email: u.email ?? null,
    password: u.password,
    role: u.role,
    active: u.active !== false,
    mustChangePassword: Boolean(u.mustChangePassword),
    createdAt: new Date(u.createdAt),
    updatedAt: new Date(u.updatedAt)
  };
}

function serializeUser(u: StoredUser): SerializedUser {
  return {
    id: u.id,
    matricula: u.matricula,
    name: u.name,
    email: u.email ?? null,
    password: u.password,
    role: u.role,
    active: u.active,
    mustChangePassword: u.mustChangePassword,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString()
  };
}

async function readPrivateJson<T>(pathname: string, fallback: T): Promise<T> {
  try {
    const result = await get(pathname, { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return fallback;
    }
    const text = await new Response(result.stream).text();
    if (!text) return fallback;
    return JSON.parse(text) as T;
  } catch (err: any) {
    const name = err?.name || '';
    const msg = String(err?.message || '');
    if (name === 'BlobNotFoundError' || /not found/i.test(msg)) {
      return fallback;
    }
    throw err;
  }
}

async function writePrivateJson<T>(pathname: string, value: T): Promise<void> {
  await put(pathname, JSON.stringify(value), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json'
  });
}

function stripPhotos(contentObj: Record<string, any>): { summary: Record<string, any>; hasPhotos: boolean; photosCount: number } {
  const mainCount = [contentObj.foto1, contentObj.foto2, contentObj.foto3, contentObj.foto4].filter(Boolean).length;
  const extraCount = Array.isArray(contentObj.fotosExtras) ? contentObj.fotosExtras.filter((f: any) => f && f.src).length : 0;
  const photosCount = mainCount + extraCount;
  const hasPhotos = photosCount > 0;
  const { foto1: _f1, foto2: _f2, foto3: _f3, foto4: _f4, fotosExtras: _fe, ...rest } = contentObj;
  return { summary: rest, hasPhotos, photosCount };
}

class VercelBlobDataStore implements DataStore {
  readonly mode = 'vercel-blob' as const;

  private async readUsers(): Promise<StoredUser[]> {
    const raw = await readPrivateJson<SerializedUser[]>(USERS_PATH, []);
    return Array.isArray(raw) ? raw.map(hydrateUser) : [];
  }

  private async writeUsers(users: StoredUser[]): Promise<void> {
    await writePrivateJson(USERS_PATH, users.map(serializeUser));
  }

  private async readIndex(): Promise<ReportIndexEntry[]> {
    const raw = await readPrivateJson<ReportIndexEntry[]>(REPORTS_INDEX_PATH, []);
    return Array.isArray(raw) ? raw : [];
  }

  private async writeIndex(index: ReportIndexEntry[]): Promise<void> {
    await writePrivateJson(REPORTS_INDEX_PATH, index);
  }

  async countUsers(): Promise<number> {
    const users = await this.readUsers();
    return users.length;
  }

  async findUserById(id: string): Promise<StoredUser | null> {
    const users = await this.readUsers();
    return users.find(u => u.id === id) || null;
  }

  async findUserByMatricula(matricula: string): Promise<StoredUser | null> {
    const users = await this.readUsers();
    return users.find(u => u.matricula === matricula) || null;
  }

  async listUsers(): Promise<StoredUserWithCount[]> {
    const [users, index] = await Promise.all([this.readUsers(), this.readIndex()]);
    const counts = new Map<string, number>();
    for (const r of index) {
      counts.set(r.userId, (counts.get(r.userId) || 0) + 1);
    }
    return users
      .map(u => ({
        ...u,
        reportsCount: counts.get(u.id) || 0
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }

  async createUser(input: {
    matricula: string;
    name: string;
    role: string;
    active: boolean;
    mustChangePassword: boolean;
    password: string;
  }): Promise<StoredUserWithCount> {
    const users = await this.readUsers();
    const now = new Date();
    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      matricula: input.matricula,
      name: input.name,
      email: null,
      password: input.password,
      role: input.role,
      active: input.active,
      mustChangePassword: input.mustChangePassword,
      createdAt: now,
      updatedAt: now
    };
    users.push(newUser);
    await this.writeUsers(users);
    return { ...newUser, reportsCount: 0 };
  }

  async updateUser(
    id: string,
    data: Partial<Pick<StoredUser, 'role' | 'active' | 'mustChangePassword' | 'password'>>
  ): Promise<StoredUserWithCount | null> {
    const [users, index] = await Promise.all([this.readUsers(), this.readIndex()]);
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) return null;

    const updated: StoredUser = {
      ...users[idx],
      ...(data.role !== undefined ? { role: data.role } : {}),
      ...(data.active !== undefined ? { active: data.active } : {}),
      ...(data.mustChangePassword !== undefined ? { mustChangePassword: data.mustChangePassword } : {}),
      ...(data.password !== undefined ? { password: data.password } : {}),
      updatedAt: new Date()
    };
    users[idx] = updated;
    await this.writeUsers(users);
    const reportsCount = index.filter(r => r.userId === id).length;
    return { ...updated, reportsCount };
  }

  async deleteUser(id: string): Promise<boolean> {
    const users = await this.readUsers();
    const next = users.filter(u => u.id !== id);
    if (next.length === users.length) return false;
    await this.writeUsers(next);
    return true;
  }

  async countReportsByUser(userId: string): Promise<number> {
    const index = await this.readIndex();
    return index.filter(r => r.userId === userId).length;
  }

  async listReports(opts: { userId?: string; isAdmin: boolean; summary: boolean }): Promise<any[]> {
    const [index, users] = await Promise.all([this.readIndex(), this.readUsers()]);
    const userMap = new Map(users.map(u => [u.id, u]));

    const scoped = index
      .filter(r => (opts.isAdmin ? true : r.userId === opts.userId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (opts.summary) {
      return scoped.map(r => {
        const owner = userMap.get(r.userId);
        const { summary: cleanSummary } = stripPhotos(r.contentSummary || {});
        return {
          _id: r.id,
          _savedAt: r.createdAt,
          _updatedAt: r.updatedAt,
          _updatedBy: r.updatedBy || null,
          _isSummary: true,
          hasPhotos: r.hasPhotos,
          photosCount: r.photosCount ?? (r.hasPhotos ? 1 : 0),
          userId: r.userId,
          userName: owner?.name || '',
          userMatricula: owner?.matricula || '',
          ...cleanSummary,
          foto1: null,
          foto2: null,
          foto3: null,
          foto4: null,
          fotosExtras: []
        };
      });
    }

    const fullReports = await Promise.all(
      scoped.map(r => readPrivateJson<FullBlobReport | null>(reportPath(r.id), null))
    );

    return scoped.map((r, i) => {
      const owner = userMap.get(r.userId);
      const full = fullReports[i];
      const contentObj = full?.content || r.contentSummary;
      return {
        _id: r.id,
        _savedAt: r.createdAt,
        _updatedAt: r.updatedAt,
        _updatedBy: r.updatedBy || null,
        hasPhotos: r.hasPhotos,
        userId: r.userId,
        userName: owner?.name || '',
        userMatricula: owner?.matricula || '',
        ...contentObj
      };
    });
  }

  async getReportById(id: string): Promise<StoredReport | null> {
    const full = await readPrivateJson<FullBlobReport | null>(reportPath(id), null);
    if (!full) return null;

    const users = await this.readUsers();
    const owner = users.find(u => u.id === full.userId);
    const contentObj = (full.content && typeof full.content === 'object' ? full.content : {}) as Record<string, any>;
    const hasPhotos = Boolean(contentObj.foto1 || contentObj.foto2 || contentObj.foto3 || contentObj.foto4);

    return {
      id: full.id,
      numero: full.numero,
      ano: full.ano,
      solicitante: full.solicitante,
      bairro: full.bairro,
      endereco: full.endereco,
      content: contentObj,
      updatedBy: full.updatedBy || null,
      userId: full.userId,
      userName: owner?.name || '',
      userMatricula: owner?.matricula || '',
      createdAt: full.createdAt,
      updatedAt: full.updatedAt,
      hasPhotos
    };
  }

  async getNextReportNumber(ano: string): Promise<string> {
    const index = await this.readIndex();
    const nums = index.filter(r => r.ano === ano).map(r => r.numero);
    return computeNextNumber(nums);
  }

  async createReport(input: {
    ano: string;
    solicitante: string;
    bairro: string;
    endereco: string;
    content: Record<string, any>;
    userId: string;
  }): Promise<any> {
    const index = await this.readIndex();
    const autoNumero = computeNextNumber(
      index.filter(r => r.ano === input.ano).map(r => r.numero)
    );
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const content = {
      ...input.content,
      numero: autoNumero,
      ano: input.ano
    };

    const fullReport: FullBlobReport = {
      id,
      numero: autoNumero,
      ano: input.ano,
      solicitante: input.solicitante,
      bairro: input.bairro,
      endereco: input.endereco,
      userId: input.userId,
      updatedBy: null,
      createdAt: now,
      updatedAt: now,
      content
    };

    const { summary, hasPhotos, photosCount } = stripPhotos(content);
    const indexEntry: ReportIndexEntry = {
      id,
      numero: autoNumero,
      ano: input.ano,
      solicitante: input.solicitante,
      bairro: input.bairro,
      endereco: input.endereco,
      userId: input.userId,
      updatedBy: null,
      createdAt: now,
      updatedAt: now,
      hasPhotos,
      photosCount,
      contentSummary: summary
    };

    await writePrivateJson(reportPath(id), fullReport);
    index.unshift(indexEntry);
    await this.writeIndex(index);

    return {
      _id: id,
      _savedAt: now,
      _updatedAt: now,
      _updatedBy: null,
      userId: input.userId,
      ...content
    };
  }

  async updateReport(
    id: string,
    input: {
      solicitante: string;
      bairro: string;
      endereco: string;
      content: Record<string, any>;
      updatedBy: string | null;
    }
  ): Promise<any | null> {
    const [existing, index] = await Promise.all([
      readPrivateJson<FullBlobReport | null>(reportPath(id), null),
      this.readIndex()
    ]);
    if (!existing) return null;

    const now = new Date().toISOString();
    const content = {
      ...input.content,
      numero: existing.numero,
      ano: existing.ano
    };

    const updated: FullBlobReport = {
      ...existing,
      solicitante: input.solicitante || existing.solicitante,
      bairro: input.bairro || existing.bairro,
      endereco: input.endereco || existing.endereco,
      updatedBy: input.updatedBy,
      updatedAt: now,
      content
    };

    const { summary, hasPhotos, photosCount } = stripPhotos(content);
    const idx = index.findIndex(r => r.id === id);
    const indexEntry: ReportIndexEntry = {
      id: updated.id,
      numero: updated.numero,
      ano: updated.ano,
      solicitante: updated.solicitante,
      bairro: updated.bairro,
      endereco: updated.endereco,
      userId: updated.userId,
      updatedBy: updated.updatedBy,
      createdAt: updated.createdAt,
      updatedAt: now,
      hasPhotos,
      photosCount,
      contentSummary: summary
    };

    await writePrivateJson(reportPath(id), updated);
    if (idx !== -1) {
      index[idx] = indexEntry;
    } else {
      index.unshift(indexEntry);
    }
    await this.writeIndex(index);

    return {
      _id: updated.id,
      _savedAt: updated.createdAt,
      _updatedAt: now,
      _updatedBy: updated.updatedBy,
      userId: updated.userId,
      ...content
    };
  }

  async deleteReport(id: string): Promise<boolean> {
    const index = await this.readIndex();
    const existsInIndex = index.some(r => r.id === id);

    try {
      await del(reportPath(id));
    } catch {
      // tolerante caso o arquivo já não exista
    }

    if (!existsInIndex) return false;

    const nextIndex = index.filter(r => r.id !== id);
    await this.writeIndex(nextIndex);
    return true;
  }

  async getDashboardStats(opts: { userId?: string; isAdmin: boolean }): Promise<any> {
    const index = await this.readIndex();
    const scoped = index.filter(r => (opts.isAdmin ? true : r.userId === opts.userId));
    return computeStatsFromContents(
      index.length,
      scoped.map(r => r.contentSummary || {})
    );
  }
}

let cachedStore: DataStore | null = null;

export function getDataStore(): DataStore {
  const mode = getStorageMode();
  if (mode === 'none') {
    throw new Error('Nenhum armazenamento configurado (DATABASE_URL ou Vercel Blob).');
  }
  if (!cachedStore || cachedStore.mode !== mode) {
    cachedStore = mode === 'postgres' ? new PrismaDataStore() : new VercelBlobDataStore();
  }
  return cachedStore;
}
