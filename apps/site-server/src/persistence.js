import fs from 'node:fs'; import path from 'node:path';
import { BUILTIN_ROLES } from './auth.js';

export class JsonRepository {
  constructor(file) { this.file = file; }
  load() {
    if (!this.file || !fs.existsSync(this.file)) return null;
    const state = JSON.parse(fs.readFileSync(this.file, 'utf8')); state.idempotency = new Map(state.idempotency || []);state.idempotencyMeta=new Map(Array.isArray(state.idempotencyMeta)?state.idempotencyMeta:[]); return state;
  }
  save(state) {
    if (!this.file) return; fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`; const serializable = { ...state, idempotency: [...state.idempotency.entries()],idempotencyMeta:[...(state.idempotencyMeta??new Map()).entries()] };
    fs.writeFileSync(tmp, JSON.stringify(serializable, null, 2)); fs.renameSync(tmp, this.file);
  }
}

export class JsonAuthStore {
  constructor(file, site = 'IRAN') {
    this.file = file;
    this.site = site;
    this.state = {
      users: [],
      sessions: [],
      skills: [],
      roles: Object.entries(BUILTIN_ROLES).map(([code, permissions]) => ({
        id: `role:${site}:${code}`,
        code,
        name: code,
        builtIn: true,
        permissions: [...permissions],
      })),
    };
  }
  write() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2));
    fs.renameSync(tmp, this.file);
  }
  async load() {
    if (this.file && fs.existsSync(this.file)) {
      const saved = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      const now = Date.now();
      this.state = {
        users: saved.users ?? [],
        sessions: (saved.sessions ?? []).filter((s) => Number(s.expiresAt) > now),
        skills: saved.skills ?? [],
        roles: saved.roles?.length ? saved.roles : this.state.roles,
      };
    }
    return structuredClone(this.state);
  }
  async saveUser(user) {
    const idx = this.state.users.findIndex((u) => u.username === user.username || u.id === user.id);
    if (idx >= 0) this.state.users[idx] = structuredClone(user);
    else this.state.users.push(structuredClone(user));
    this.write();
  }
  async saveSession(session) {
    const idx = this.state.sessions.findIndex((s) => s.id === session.id);
    if (idx >= 0) this.state.sessions[idx] = structuredClone(session);
    else this.state.sessions.push(structuredClone(session));
    this.write();
  }
  async createSkill(skill) { this.state.skills.push(structuredClone(skill)); this.write(); }
  async assignSkill(userId, skillId) {
    const u = this.state.users.find((x) => x.id === userId);
    if (!u || !this.state.skills.some((s) => s.id === skillId)) return false;
    u.skills ??= [];
    if (!u.skills.includes(skillId)) u.skills.push(skillId);
    this.write();
    return true;
  }
  async revokeSkill(userId, skillId) {
    const u = this.state.users.find((x) => x.id === userId);
    if (!u) return false;
    const prev = u.skills?.length ?? 0;
    u.skills = (u.skills ?? []).filter((x) => x !== skillId);
    this.write();
    return u.skills.length < prev;
  }
  async saveRole(role) {
    const idx = this.state.roles.findIndex((r) => r.code === role.code);
    if (idx >= 0) this.state.roles[idx] = structuredClone(role);
    else this.state.roles.push(structuredClone(role));
    this.write();
  }
  async assignRole(userId, roleCode) {
    const u = this.state.users.find((x) => x.id === userId);
    if (!u) return false;
    u.roles ??= [];
    if (!u.roles.includes(roleCode)) u.roles.push(roleCode);
    this.write();
    return true;
  }
  async revokeRole(userId, roleCode) {
    const u = this.state.users.find((x) => x.id === userId);
    if (!u) return false;
    const prev = u.roles?.length ?? 0;
    u.roles = (u.roles ?? []).filter((r) => r !== roleCode);
    this.write();
    return u.roles.length < prev;
  }
}
