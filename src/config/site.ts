export interface SiteConfig {
  /** Primary wordmark displayed in the minimal top header */
  wordmark: string;
  /** Pill badge text displayed beside the wordmark */
  badgeText: string;
  /** Short tagline shown on the home page */
  tagline: string;
  /** Optional back-link URL (set to null or '' to hide) */
  backLinkUrl: string | null;
  /** Label for the optional back-link */
  backLinkLabel: string;
  /** Footer copyright / attribution line */
  footerText: string;
  /** Document <title> suffix */
  titleSuffix: string;
}

/**
 * Centralized branding configuration.
 * Update these values in one place to rebrand the entire microsite.
 */
export const siteConfig: SiteConfig = {
  wordmark: 'EVENT HUB',
  badgeText: 'Event Registration',
  tagline: 'Official event registrations. Select an active event below to reserve your seat.',
  backLinkUrl: null,
  backLinkLabel: '← Back to Main Site',
  footerText: '© 2026 Event Registration Hub · All rights reserved.',
  titleSuffix: 'Event Registration Hub',
};
