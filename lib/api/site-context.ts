import { siteLinks } from './site-links';
import { siteContextType } from './site-context-type';
import { publicContactDetails } from './public-contact';
import {
  landingContent,
  templateDesign,
  templatePageText,
  templateText,
  type LandingContent,
  type TemplateDesign,
  type TemplateText,
} from './template-design';
import { brandLogos, sitePhotos, uploadedImage, type SitePhotos } from './site-photos';
import { savedWords } from '../site-text';

export type SiteBranding = {
  logoUrl?: string;
  /** For dark backgrounds, where the account uploaded one. */
  darkLogoUrl?: string;
  /** For small squares. */
  markUrl?: string;
  faviconUrl?: string;
  /** The icon a phone shows when the site is saved to its home screen. */
  touchIconUrl?: string;
  /** The picture shown when a link to the site is shared. */
  shareImageUrl?: string;
  /** What the browser tab is called on this address. */
  pageTitle?: string;
  description?: string;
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
  homeUrl?: string;
  supportUrl?: string;
  termsUrl?: string;
  privacyUrl?: string;
  docsUrl?: string;
  twitterHandle?: string;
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
  /** Words the template saved for the parts the pages write themselves. */
  siteText?: Record<string, string>;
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
 * Reads a `GET /public/site` reply. `inlinePhotos` takes the template's photos
 * from the reply itself, for previewing a template that is not the active one.
 */
export function siteContextFrom(json: R, { inlinePhotos = false } = {}): SiteContext {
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
  const orgName = str(raw.organizationName ?? raw.name) ?? str(d.tenantDisplayName ?? d.displayName ?? d.name) ?? 'Go Worship';
  const templatePages = templatePageText(tmpl, orgName);
  const pageSlugs = templatePages.map((page) => page.slug);
  const pages: SiteTemplatePage[] = templatePages.map(({ actions, ...page }) => ({
    ...page,
    actions: siteLinks(actions, pageSlugs),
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
      ...brandLogos(raw),
      faviconUrl: uploadedImage(raw, ['FAVICON']),
      touchIconUrl: uploadedImage(raw, ['APPLE_TOUCH_ICON']),
      shareImageUrl: uploadedImage(raw, ['OG_IMAGE']),
      pageTitle: str(raw.windowTitle) ?? str(raw.title) ?? orgName,
      description: str(raw.description),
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
      ...publicContactDetails(account, raw, contextType),
      homeUrl: str(raw.homeUrl),
      supportUrl: str(raw.supportUrl),
      termsUrl: str(raw.termsUrl),
      privacyUrl: str(raw.privacyUrl),
      docsUrl: str(raw.docsUrl),
      twitterHandle: str(raw.twitterHandle),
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
    photos: sitePhotos(d, inlinePhotos),
    landing: landingContent(tmpl, orgName, contextType === 'SYSTEM_OWNER' ? 'platform' : 'church', (raw) =>
      siteLinks(raw, pageSlugs)
    ),
    enquiriesEnabled: account.enquiriesEnabled !== false,
    design: templateDesign(tmpl),
    siteText: savedWords(tmpl, orgName),
    templateText: templateText(tmpl, orgName, contextType === 'SYSTEM_OWNER' ? 'platform' : 'church'),
    platformLanding: platFeatures.length || str(platHero.title)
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
}
