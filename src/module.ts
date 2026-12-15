import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'

import { addServerHandler, defineNuxtModule, addPlugin, createResolver, addRouteMiddleware, addImports, addComponent, addTemplate, addTypeTemplate, resolveServerVariant } from '@nuxt/kit'
import { defu } from 'defu'
import type { CookieSerializeOptions } from 'cookie-es'
import { join } from 'pathe'

import { version } from '../package.json'

// Module options TypeScript interface definition
export interface ModuleOptions {
  password: string
  cookie: Partial<CookieSerializeOptions>
  middleware?: boolean
  endpoints?: {
    callback?: string
    login?: string
    logout?: string
    register?: string
    health?: string
    access?: string
    portal?: string
  }
  handlers?: {
    callback?: string
    login?: string
    logout?: string
    register?: string
    health?: string
    access?: string
    portal?: string
  }
  authDomain?: string
  clientId?: string
  clientSecret?: string
  redirectURL?: string
  logoutRedirectURL?: string
  postLoginRedirectURL?: string
  audience?: string
  /**
   * Hosts whose sign-in round trip should come back to the same host instead of
   * `redirectURL`, for preview deployments. A leading dot matches any subdomain
   * (`.workers.dev`); anything else must match the host exactly. Each host also needs an
   * allowed callback URL in Kinde. Can be set with `NUXT_KINDE_PREVIEW_AUTH_HOSTS`
   * (comma-separated).
   */
  previewAuthHosts?: string[]
  debug?: boolean
}

const resolver = createResolver(import.meta.url)
export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: '@nuxtjs/kinde',
    configKey: 'kinde',
    version,
  },
  // Default configuration options of the Nuxt module
  defaults: nuxt => ({
    password: process.env.NUXT_KINDE_PASSWORD || '',
    cookie: {
      sameSite: 'lax',
      secure: !nuxt.options.dev,
      httpOnly: true,
    },
    endpoints: {
      callback: '/api/callback',
      login: '/api/login',
      register: '/api/register',
      health: '/api/health',
      logout: '/api/logout',
      access: '/api/access',
      portal: '/api/portal',
    },
    middleware: true,
    authDomain: '',
    clientId: '',
    clientSecret: '',
    redirectURL: '',
    logoutRedirectURL: '',
    postLoginRedirectURL: '',
    audience: '',
    previewAuthHosts: [],
    debug: nuxt.options.dev || !!nuxt.options.debug,
  }),
  async setup(options, nuxt) {
    nuxt.options.runtimeConfig.kinde = defu(nuxt.options.runtimeConfig.kinde, {
      password: options.password,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      cookie: options.cookie as any,
      authDomain: options.authDomain,
      clientId: options.clientId,
      redirectURL: options.redirectURL,
      logoutRedirectURL: options.logoutRedirectURL,
      postLoginRedirectURL: options.postLoginRedirectURL,
      clientSecret: options.clientSecret,
      audience: options.audience,
      previewAuthHosts: (options.previewAuthHosts || []).join(','),
    })

    addTemplate({
      filename: 'kinde-routes.config.mjs',
      getContents: () => `export default ${JSON.stringify(options.endpoints)}`,
    })

    // https://github.com/Atinux/nuxt-auth-utils/blob/main/src/module.ts#L71-L80
    if (nuxt.options.dev && !nuxt.options.runtimeConfig.kinde.password) {
      nuxt.options.runtimeConfig.kinde.password = randomUUID().replace(/-/g, '')
      // Add it to .env
      const envPath = join(nuxt.options.rootDir, '.env')
      const envContent = await readFile(envPath, 'utf-8').catch(() => '')
      if (!envContent.includes('NUXT_KINDE_PASSWORD')) {
        await writeFile(envPath, `${envContent ? envContent + '\n' : envContent}NUXT_KINDE_PASSWORD=${nuxt.options.runtimeConfig.kinde.password}`, 'utf-8')
      }
    }

    nuxt.options.nitro.virtual ||= {}
    nuxt.options.nitro.virtual['kinde-version.mjs'] = () => `export const version = '${version}'`

    // Do not add the extension since the `.ts` will be transpiled to `.mjs` after `npm run prepack`
    addPlugin(resolver.resolve('./runtime/plugin'))

    // Server endpoints
    const kindeMiddleware = {
      nuxt: resolver.resolve('./runtime/server/middleware/kinde'),
      nitro2: resolver.resolve('./runtime/server/middleware/kinde.legacy'),
    }
    addServerHandler({
      middleware: true,
      // nitropack v2 mounts routed middleware as a path prefix, so it only runs globally without a route
      route: resolveServerVariant(kindeMiddleware) === kindeMiddleware.nitro2 ? undefined : '/**',
      handler: kindeMiddleware,
    })

    addServerHandler({
      route: options.endpoints!.callback!,
      handler:
        options.handlers?.callback
        || {
          nuxt: resolver.resolve('./runtime/server/api/callback.get'),
          nitro2: resolver.resolve('./runtime/server/api/callback.get.legacy'),
        },
    })
    addServerHandler({
      route: options.endpoints!.login!,
      handler:
        options.handlers?.login
        || {
          nuxt: resolver.resolve('./runtime/server/api/login.get'),
          nitro2: resolver.resolve('./runtime/server/api/login.get.legacy'),
        },
    })
    addServerHandler({
      route: options.endpoints!.register!,
      handler:
        options.handlers?.register
        || {
          nuxt: resolver.resolve('./runtime/server/api/register.get'),
          nitro2: resolver.resolve('./runtime/server/api/register.get.legacy'),
        },
    })

    if (options.debug) {
      addServerHandler({
        route: options.endpoints!.health!,
        handler:
          options.handlers?.health
          || {
            nuxt: resolver.resolve('./runtime/server/api/health.get'),
            nitro2: resolver.resolve('./runtime/server/api/health.get.legacy'),
          },
      })
    }

    addServerHandler({
      route: options.endpoints!.logout!,
      handler:
        options.handlers?.logout
        || {
          nuxt: resolver.resolve('./runtime/server/api/logout.get'),
          nitro2: resolver.resolve('./runtime/server/api/logout.get.legacy'),
        },
    })

    addServerHandler({
      route: options.endpoints!.portal!,
      handler:
        options.handlers?.portal
        || {
          nuxt: resolver.resolve('./runtime/server/api/portal.get'),
          nitro2: resolver.resolve('./runtime/server/api/portal.get.legacy'),
        },
    })

    const hasKindeRouteRules = Object.entries(nuxt.options.routeRules || {}).some(([_, value]) => value.kinde)
    if (hasKindeRouteRules) {
      addServerHandler({
        route: options.endpoints!.access!,
        handler:
          options.handlers?.access
          || {
            nuxt: resolver.resolve('./runtime/server/api/access.post'),
            nitro2: resolver.resolve('./runtime/server/api/access.post.legacy'),
          },
      })
    }
    addTemplate({
      filename: 'kinde-route-rules.mjs',
      getContents: () => `export const hasKindeRouteRules = ${hasKindeRouteRules}`,
    })

    // Composables
    addImports({ name: 'useAuth', as: 'useAuth', from: resolver.resolve('./runtime/composables') })
    addImports({ name: 'useKindeClient', as: 'useKindeClient', from: resolver.resolve('./runtime/composables') })

    // Middleware
    if (options.middleware) {
      addRouteMiddleware({
        name: 'auth-logged-in',
        path: resolver.resolve('./runtime/middleware/auth-logged-in'),
      })
      addRouteMiddleware({
        name: 'auth-logged-out',
        path: resolver.resolve('./runtime/middleware/auth-logged-out'),
      })
    }

    addComponent({
      name: 'LoginLink',
      filePath: resolver.resolve('./runtime/components/LoginLink'),
    })

    addComponent({
      name: 'RegisterLink',
      filePath: resolver.resolve('./runtime/components/RegisterLink'),
    })

    addComponent({
      name: 'PortalLink',
      filePath: resolver.resolve('./runtime/components/PortalLink'),
    })

    const typePath = resolver.resolve('./runtime/types')

    addTypeTemplate({
      filename: `types/nuxt-kinde.d.ts`,
      getContents: () => {
        return `
import type { KindeContext } from ${JSON.stringify(typePath)}

type KindeRouteRules = {
  permissions: Record<string, boolean>,
  redirectUrl: string,
  external?: boolean,
  public?: never
} | { public: boolean; permissions?: never; redirectUrl?: never; external?: never }

declare module 'h3' {
  interface H3EventContext {
    kinde: KindeContext
  }
}

declare module 'nuxt/schema' {
  interface RequestEventContext {
    kinde: KindeContext
  }
  interface RouteRuleConfigExtensions {
    kinde?: KindeRouteRules
  }
  interface AppRouteRulesExtensions {
    kinde?: KindeRouteRules
  }
}

declare module 'nitropack/types' {
  interface NitroRouteRules {
    kinde?: KindeRouteRules
  }
  interface NitroRouteConfig {
    kinde?: KindeRouteRules
  }
}
declare module 'nitropack' {
  interface NitroRouteRules {
    kinde?: KindeRouteRules
  }
  interface NitroRouteConfig {
    kinde?: KindeRouteRules
  }
}
export {}
`
      },
    }, { nitro: true, nuxt: true, node: true })
  },
})
