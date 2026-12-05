/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** GraphQL gateway endpoint. Default: http://localhost:4000/graphql */
  readonly VITE_GRAPHQL_URL?: string
  /** Organization code pre-filled on the login form. Default: demo */
  readonly VITE_DEFAULT_TENANT_CODE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
