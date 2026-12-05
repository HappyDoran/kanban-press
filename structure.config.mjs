// 구조 검사의 프로젝트별 정답. 검사 구현은 scripts/check-structure.mjs가 소유한다.
export default {
  scope: '@kanban-press',
  // workspace → 허용하는 내부 의존. 새 workspace는 여기와 TECH_RULES.md 책임 표, docs/AI_AGENT_HARNESS.md 역할 표에 함께 등록한다.
  // package끼리 adapter를 import하지 않는다. orchestration은 apps/web만 맡는다.
  // apps/web은 src 없이 app·components·lib를 쓰므로 import 검사는 packages/*/src만 대상이다. apps/web 안의 서버·브라우저 경계는 apps/web/eslint.config.mjs가 검사한다.
  graph: {
    'apps/web': ['@kanban-press/auth', '@kanban-press/domain', '@kanban-press/github', '@kanban-press/notion', '@kanban-press/publisher'],
    'packages/domain': [],
    'packages/auth': ['@kanban-press/domain'],
    'packages/github': ['@kanban-press/domain'],
    'packages/notion': ['@kanban-press/domain'],
    'packages/publisher': ['@kanban-press/domain'],
  },
  // Node 내장 모듈·서버 런타임을 import하면 안 되는 브라우저·공통 workspace. domain은 브라우저 화면도 import한다.
  browserOwners: ['packages/domain'],
  serverPackages: [],
  forbiddenPaths: [/(^|\/)(\.env(?:\..*)?|\.data|uploads|\.private)(\/|$)/, /\.(db|sqlite|sqlite3)(-|$)/],
  allowedPaths: [/(^|\/)\.env\.example$/],
};
