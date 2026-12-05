---
title: 개발 가이드
kind: guide
last_verified: 2026-12-05
---

# 개발 가이드

로컬 실행·provider 설정·검증 명령·환경 변수의 소유 문서다. 서비스 소개는 [README](../README.md), 제품 요구사항은 [기획서](spec/기획서.md), 구현 순서는 [gap-analysis.md](spec/gap-analysis.md)를 기준으로 한다.

서버 DB는 사용하지 않는다. 인증과 Notion 연결은 암호화된 HttpOnly 쿠키에 두고,
칸반의 보관 중 목록은 내 블로그 저장소의 `kanban-press-board` branch에 page ID로만 둔다.
게시 중 표시는 현재 화면의 메모리에만 있고, 게시 완료 여부는 사용자 GitHub repository를
source of truth로 사용한다. 저장 위치와 요청 경계는 [아키텍처](architecture/ARCHITECTURE.md)가 소유한다.

## 요구사항

- [mise](https://mise.jdx.dev/)
- Node.js 24.22.1 LTS (`mise.toml`과 `.node-version`이 고정)
- pnpm 10.34.6 (`mise.toml`이 설치하며 루트 `package.json`의 `packageManager`와 같은 버전으로 유지)

```bash
mise install
mise exec -- node --version
```

## 설치와 실행

Docker나 PostgreSQL은 필요하지 않습니다.

```bash
mise exec -- pnpm install --frozen-lockfile
mise exec -- pnpm dev
```

설치 시 `prepare`가 Git hooks(`.githooks/`)를 연결합니다. pre-commit은 구조 검사와 harness 테스트를, commit-msg는 커밋 본문(변경 이유와 검증 결과)이 있는지를 검사합니다. CI 환경과 Git 작업 트리가 아닌 설치에서는 건너뜁니다.

기본 화면은 `http://localhost:3000`, health endpoint는
`http://localhost:3000/api/health`입니다.

Web 앱만 실행하려면:

```bash
mise exec -- pnpm --filter @kanban-press/web dev
```

## GitHub 로그인 설정

`.env.example`을 기준으로 `apps/web/.env.local`을 만들고 다음 값을 설정합니다.

```text
GITHUB_OAUTH_CLIENT_ID
GITHUB_OAUTH_CLIENT_SECRET
GITHUB_API_VERSION
COOKIE_ENCRYPTION_KEY_V1
COOKIE_ACTIVE_KEY_ID
APP_ORIGIN
```

로컬 GitHub OAuth App에는 다음 주소를 등록합니다.

```text
Homepage URL: http://localhost:3000
Authorization callback URL: http://localhost:3000/auth/github/callback
```

32-byte base64url 쿠키 키는 다음과 같이 생성할 수 있습니다.

```bash
mise exec -- node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

로그인 시작 경로는 `/auth/github/start`, 현재 사용자 API는 `/api/me`,
로그아웃은 `POST /auth/logout`입니다.

로그인 OAuth는 `read:user public_repo workflow` scope를 요청합니다. 기존에
`workflow` 없이 승인한 사용자는 메인 화면에서 GitHub 권한을 한 번 다시 승인해야
합니다.

## Notion 연결 설정

Notion Creator dashboard에서 Public Connection을 만들고 다음 redirect URI를
등록합니다.

```text
http://localhost:3000/auth/notion/callback
```

`apps/web/.env.local`에 다음 값을 추가합니다.

```text
NOTION_OAUTH_CLIENT_ID
NOTION_OAUTH_CLIENT_SECRET
NOTION_API_VERSION=2026-03-11
```

GitHub 로그인 후 메인 화면의 `Notion 연결` 버튼으로 OAuth를 시작할 수 있습니다.
연결 목록은 `GET /api/notion/connections`, 연결 해제는
`POST /api/notion/connections/disconnect`를 사용합니다.

## GitHub Pages 게시 대상

별도 GitHub App은 필요하지 않습니다. 로그인한 사용자가 자신의 공개
`<GitHub login>.github.io` repository를 준비하면 서버가 OAuth credential로 소유권,
공개 여부와 push 권한을 확인합니다.

```text
예: GitHub login이 octocat이면 octocat/octocat.github.io
```

게시 기능은 이 repository에 생성된 정적 블로그 파일을 직접 commit합니다. private
repository와 다른 이름의 repository는 MVP 게시 대상으로 사용할 수 없습니다.
같은 문서를 다시 게시해도 매번 새 commit과 GitHub Actions 실행을 생성합니다.

## 검증

`lint`는 구조 검사를, `test`는 harness 테스트를 먼저 실행합니다. 구조 검사와 harness 테스트만 실행하려면 `check`를 사용합니다.

| 명령 | 검증 범위 |
|---|---|
| `pnpm structure:check` | `structure.config.mjs` 의존 그래프·`packages/*/src` import 경계·symlink·frontmatter·기획서 버전 기록·문서 상대 링크·금지 파일 추적 |
| `pnpm test:harness` | 구조 검사 자체의 위반 탐지 회귀, workspace package 이름 |
| `pnpm check` | 위 두 명령 |

```bash
mise exec -- pnpm lint
mise exec -- pnpm typecheck
mise exec -- pnpm test
mise exec -- pnpm test:integration
mise exec -- pnpm build
```

### 실제 provider smoke

release 전 read-only smoke는 예시를 복사해 `apps/web/.env.smoke.local`을 만들고 실제
테스트 credential과 identity를 설정합니다.
이 파일은 gitignore 대상이며 실제 token을 commit하거나 명령행 인자로 전달하지 않습니다.

```bash
cp apps/web/smoke.env.example apps/web/.env.smoke.local
```

```text
SMOKE_NOTION_ACCESS_TOKEN
SMOKE_NOTION_PAGE_ID
SMOKE_GITHUB_ACCESS_TOKEN
SMOKE_GITHUB_USER_ID
SMOKE_GITHUB_LOGIN
GITHUB_API_VERSION
NOTION_API_VERSION
```

테스트용 Notion page는 현재 integration에 공유되어 있어야 하며 GitHub identity는 공개
`<login>.github.io` repository를 소유하고 `public_repo workflow` scope를 가져야 합니다.

```bash
mise exec -- pnpm --filter @kanban-press/web test:smoke
```

smoke는 Notion 원문 조회, 로컬 이미지 변환, GitHub repository readiness까지만 확인하며
commit이나 Pages 설정 변경을 수행하지 않습니다.

## 구조

```text
apps/
└── web/             # stateless Next.js 애플리케이션
packages/
├── auth/            # 암호화 쿠키와 OAuth 계약
├── domain/          # provider 독립 타입과 상태 규칙
├── github/          # GitHub OAuth repository/commit 계약
├── notion/          # Notion workspace/page 계약
└── publisher/       # 결정적 게시 artifact 계약과 GitHub Pages용 Astro 블로그 생성
```
