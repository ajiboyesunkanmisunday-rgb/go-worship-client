import { headers } from 'next/headers';
import { unstable_cache } from 'next/cache';
import { resolveUpstreamFromHeaders, upstreamFetch, UPSTREAM } from './server';
import { siteLinks } from './site-links';
import { SITE_CONTEXT_TAG } from './site-changed';
import { siteContextType } from './site-context-type';
import {
  landingContent,
  templateDesign,
  templateText,
  type LandingContent,
  type TemplateDesign,
  type TemplateText,
} from './template-design';
import { sitePhotos, templatePhotos, type SitePhotos } from './site-photos';

export type SiteBranding = {
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  surfaceColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  borderColor?: string;
  fontFamily?: string;
  organizationName?: string;
  tagline?: string;
  publicEmail?: string;
  publicPhone?: string;
  publicAddress?: string;
};

export type SiteNavItem = {
  label: string;
  route: string;
};

export type SitePlatformLanding = {
  hero?: {
    eyebrow?: string;
    title?: string;
    description?: string;
  };
  features?: Array<{ title: string; description: string }>;
  detailsTitle?: string;
  actions?: SiteNavItem[];
  nextSteps?: {
    eyebrow?: string;
    title?: string;
    description?: string;
    actions?: SiteNavItem[];
  };
};

export type SiteFooterConfig = {
  headline?: string;
  description?: string;
  links?: SiteNavItem[];
  social?: SiteNavItem[];
  poweredByText?: string;
};

export type SiteTemplatePage = {
  slug: string;
  title: string;
  description?: string;
  paragraphs: string[];
  actions: SiteNavItem[];
};

export type SiteAuthentication = {
  customerPasswordLogin?: boolean;
  customerGoogleLogin?: boolean;
  tenantUserLogin?: boolean;
  systemOwnerLogin?: boolean;
};

export type SiteRegistration = {
  customerRegistration?: boolean;
  tenantRegistration?: boolean;
};

export type SubscriptionAccess = 'FULL_ACCESS' | 'MINIMAL_ACCESS' | 'NO_ACCESS';

export type SiteContext = {
  contextType: 'SYSTEM_OWNER' | 'TENANT' | 'UNKNOWN';
  tenantId?: string;
  tenantSlug?: string;
  displayName?: string;
  branding?: SiteBranding;
  authentication?: SiteAuthentication;
  registration?: SiteRegistration;
  subscriptionAccess?: SubscriptionAccess;
  navigation?: SiteNavItem[];
  platformLanding?: SitePlatformLanding;
  footer?: SiteFooterConfig;
  pages?: SiteTemplatePage[];
  photos?: SitePhotos;
  landing?: LandingContent;
  design?: TemplateDesign;
  templateText?: TemplateText;
  enquiriesEnabled?: boolean;
};

type R = Record<string, unknown>;

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v ? v : undefined;
}

function bool(v: unknown): boolean | undefined {
  return typeof v === 'boolean' ? v : undefined;
}

/**
 * Fetches the public site context for the current host.
 * Authorized by go-worship-frontend-spec.md — GET /public/site?templateType=WEB.
 * Returns null on any error or non-2xx response (caller falls back to defaults).
 * Cached per host for 60 s — avoids hitting the backend on every SSR render.
 */
async function _fetchSiteContextRaw(upstreamBase: string): Promise<SiteContext | null> {
  try {
    const res = await upstreamFetch(
      '/public/site?templateType=WEB',
      { method: 'GET' },
      upstreamBase
    );
    if (!res.ok) return null;
    const json = (await res.json()) as R;
    // response may nest payload under `data`
    const d = ((json?.data ?? json) || {}) as R;

    const raw = (
      (d.branding ?? d.brand ?? d.brandingConfig ?? {}) as R
    );
    const auth = (
      (d.authentication ?? d.authOptions ?? d.auth ?? {}) as R
    );
    const reg = ((d.registration ?? d.register ?? {}) as R);

    // Extract template content from siteTemplate.content
    const tmpl = ((d.siteTemplate as R)?.content ?? {}) as R;
    const appShell = ((tmpl.applicationShell ?? {}) as R);
    const tmplViews = ((tmpl.views ?? {}) as R);
    const platLanding = ((tmplViews.platformLanding ?? {}) as R);
    const platHero = ((platLanding.hero ?? {}) as R);
    const platNextSteps = ((platLanding.nextSteps ?? {}) as R);
    const tmplFooter = ((appShell.footer ?? {}) as R);
    const tmplNav = Array.isArray(appShell.navigation)
      ? (appShell.navigation as Array<R>)
      : [];
    const templatePages = Object.entries((tmplViews.pages ?? {}) as Record<string, R>).filter(
      ([, page]) => page?.title
    );
    const pageSlugs = templatePages.map(([slug]) => slug);
    const pages: SiteTemplatePage[] = templatePages.map(([slug, page]) => ({
      slug,
      title: String(page.title),
      description: str(page.description),
      paragraphs: Array.isArray(page.paragraphs) ? page.paragraphs.map(String) : [],
      actions: siteLinks(page.actions, pageSlugs),
    }));

    const portalBranding = ((d.portalBranding ?? {}) as R);
    const portalNav = Array.isArray(portalBranding.navigation) ? portalBranding.navigation : [];
    // The template names its own pages; the portal list adds sermons, live worship and events.
    const nav = siteLinks([...tmplNav, ...portalNav], pageSlugs);

    // Public contact details are saved on the main account, whichever template is active.
    const account = ((portalBranding.account ?? {}) as R);
    const poweredBy = ((portalBranding.footer ?? {}) as R);
    const social = Object.entries((account.social ?? {}) as R)
      .filter(([, url]) => typeof url === 'string' && /^https?:\/\//.test(url))
      .map(([network, url]) => ({
        label: network.charAt(0).toUpperCase() + network.slice(1),
        route: String(url),
      }));

    function interpolate(s: string | undefined, name: string): string | undefined {
      if (!s) return s;
      return s.replace(/\{\{tenantName\}\}/g, name).replace(/\{\{brandName\}\}/g, name);
    }

    const orgName = str(raw.organizationName ?? raw.name) ?? str(d.tenantDisplayName ?? d.displayName ?? d.name) ?? 'Go Worship';

    const platFeatures = Array.isArray(platLanding.features)
      ? (platLanding.features as Array<R>).map((f) => ({
          title: String(f.title ?? ''),
          description: String(f.description ?? ''),
        }))
      : [];
    const platActions = siteLinks(platLanding.actions, pageSlugs);
    const platNextActions = siteLinks(platNextSteps.actions, pageSlugs);

    const contextType = siteContextType(d);

    const subAccRaw = str(d.subscriptionAccess ?? d.accessLevel ?? d.access);
    const subscriptionAccess: SubscriptionAccess | undefined =
      subAccRaw === 'FULL_ACCESS' || subAccRaw === 'MINIMAL_ACCESS' || subAccRaw === 'NO_ACCESS'
        ? subAccRaw
        : undefined;

    return {
      contextType,
      tenantId: str(d.tenantId),
      tenantSlug: str(d.tenantSlug ?? d.slug),
      displayName: str(d.displayName ?? d.name ?? d.tenantDisplayName),
      subscriptionAccess,
      branding: {
        logoUrl: str(raw.logoUrl ?? raw.logo),
        faviconUrl: str(raw.faviconUrl ?? raw.favicon),
        primaryColor: str(raw.primaryColor ?? raw.primary),
        secondaryColor: str(raw.secondaryColor ?? raw.secondary),
        accentColor: str(raw.accentColor ?? raw.accent),
        backgroundColor: str(raw.backgroundColor),
        surfaceColor: str(raw.surfaceColor),
        textColor: str(raw.textColor),
        mutedTextColor: str(raw.mutedTextColor),
        borderColor: str(raw.borderColor),
        fontFamily: str(raw.primaryFont ?? raw.fontFamily ?? raw.font),
        organizationName: orgName,
        tagline: str(raw.tagline),
        publicEmail: str(account.email) ?? str(raw.supportEmail ?? raw.publicEmail ?? raw.email),
        publicPhone: str(account.phone) ?? str(raw.phone ?? raw.publicPhone),
        publicAddress: str(account.address) ?? str(raw.address ?? raw.publicAddress),
      },
      authentication: {
        customerPasswordLogin: bool(auth.customerPasswordLogin),
        customerGoogleLogin: bool(auth.customerGoogleLogin),
        tenantUserLogin: bool(auth.tenantUserLogin),
        systemOwnerLogin: bool(auth.systemOwnerLogin),
      },
      registration: {
        customerRegistration: bool(reg.customerRegistration),
        tenantRegistration: bool(reg.tenantRegistration),
      },
      navigation: nav.length ? nav : undefined,
      pages,
      photos: sitePhotos(d),
      landing: landingContent(tmpl, orgName, contextType === 'SYSTEM_OWNER' ? 'platform' : 'church', (raw) =>
        siteLinks(raw, pageSlugs)
      ),
      enquiriesEnabled: account.enquiriesEnabled !== false,
      design: templateDesign(tmpl),
      templateText: templateText(tmpl, orgName, contextType === 'SYSTEM_OWNER' ? 'platform' : 'church'),
      platformLanding: platFeatures.length
        ? {
            hero: {
              eyebrow: str(platHero.eyebrow),
              title: str(platHero.title),
              description: str(platHero.description),
            },
            features: platFeatures,
            detailsTitle: str(platLanding.detailsTitle),
            actions: platActions,
            nextSteps: {
              eyebrow: str(platNextSteps.eyebrow),
              title: str(platNextSteps.title),
              description: str(platNextSteps.description),
              actions: platNextActions,
            },
          }
        : undefined,
      footer: {
        headline: str(account.headline) ?? interpolate(str(tmplFooter.headline), orgName),
        description: str(account.description) ?? interpolate(str(tmplFooter.description), orgName),
        links: siteLinks(tmplFooter.links, pageSlugs),
        social,
        poweredByText:
          poweredBy.showPoweredBy === false
            ? undefined
            : str(poweredBy.poweredByText) ?? str(tmplFooter.poweredByText),
      },
    };
  } catch {
    return null;
  }
}

export const fetchSiteContext = unstable_cache(
  _fetchSiteContextRaw,
  ['go-worship-site-context'],
  { revalidate: 60, tags: [SITE_CONTEXT_TAG] }
);

/** The photos inside the active template. Throws when the API cannot be reached. */
export const fetchTemplatePhotos = unstable_cache(
  async (upstreamBase: string) => {
    const res = await upstreamFetch('/public/site?templateType=WEB', { method: 'GET' }, upstreamBase);
    if (!res.ok) throw new Error(`Site lookup failed with ${res.status}`);
    const json = (await res.json()) as R;
    return templatePhotos((((json.data ?? json) as R).siteTemplate as R | undefined)?.content);
  },
  ['go-worship-template-photos'],
  { revalidate: 60, tags: [SITE_CONTEXT_TAG] }
);

/** Public branding (logo, name, contact details) of the church serving the current request host. */
export async function fetchRequestBranding(): Promise<SiteBranding | undefined> {
  const context = await fetchSiteContext(resolveUpstreamFromHeaders(await headers()));
  return context?.branding;
}

