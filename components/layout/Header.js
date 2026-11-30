import {englishPath,routePath} from '../../lib/localization/routes';
import LocalizedContent from '../localization/LocalizedContent';
import LanguageSelector from '../localization/LanguageSelector';
import {useSiteLanguage} from '../../lib/localization/use-site-language';
import {DESKTOP_ACCESS_PATH} from '../../lib/desktop-access';
import SiteMenu from '../SiteMenu';
import AccountMenu from '../AccountMenu';
import {accountLoginUrl} from '../../lib/site-auth';
import {useSiteAccount} from '../SiteAccount';
import menuStyles from '../../styles/SiteMenu.module.css';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { usesLegacySafariChrome } from '../../lib/safari-chrome';
import SocialBrowserNotice, { detectSocialBrowser } from '../SocialBrowserNotice';
import MobileStoreLink from '../MobileStoreLink';



export default function Header({
  homeHref = '/',
  forceDark = false,
  hideAppDownload = false,
  navBasePath = '',
  socialNoticeMode = 'all',
  socialNoticeVariant = 'standard',
}) {
  const { pathname } = useRouter();
  const {t,language,href:localizedHref}=useSiteLanguage();
  const {user:accountUser,ready:accountReady} = useSiteAccount();
  // /s renders the same homepage for social/referral links.
  const isHomePage = routePath(englishPath(pathname)) === '/' || pathname === '/s';
  const darkHeader = forceDark || !isHomePage;
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [chromeColor, setChromeColor] = useState(darkHeader ? '#080d1b' : '#00a3f5');
  const [bannerColors, setBannerColors] = useState({ top: darkHeader ? '#080d1b' : '#00a3f5', bottom: darkHeader ? '#080d1b' : '#00a3f5' });
  const [socialBrowserName, setSocialBrowserName] = useState(null);

  useEffect(() => {
    const detect = () => {
      let attribution = '';
      try { attribution = sessionStorage.getItem('socialBrowserAttribution') || ''; } catch { /* Storage may be unavailable in embedded browsers. */ }
      setSocialBrowserName(
        detectSocialBrowser(
          navigator.userAgent,
          document.referrer,
          window.location.href,
          attribution,
        ),
      );
    };

    detect();
    window.addEventListener('social-browser-attribution', detect);
    return () =>
      window.removeEventListener('social-browser-attribution', detect);
  }, []);

  useEffect(() => {
    let frame = 0;
    const legacySafari = usesLegacySafariChrome(navigator.userAgent, navigator.maxTouchPoints);
    const canvas = document.documentElement;
    const previousLegacyMode = canvas.getAttribute('data-legacy-safari-chrome');
    const previousLegacyColor = canvas.style.getPropertyValue('--legacy-safari-color');
    let ownsLegacyCanvas = false;
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      // Ignore tiny automatic offsets from embedded browser toolbars.
      setIsScrolled(y > (window.innerWidth <= 999 ? 48 : 0));
      if (y === 0) setIsOpen(false);
      // Match the continuous hero gradient, including the mobile status strip.
      // Keep the initial reveal blue; ease toward navy near the end of the hero.
      // Desktop visitors can use narrow windows too. Measure the visible hero,
      // rather than choosing a hidden mobile hero from the viewport width.
      const hero = ['home', 'desktop-product-intro']
        .map(id => document.getElementById(id))
        .find(element => element && element.getBoundingClientRect().height > 0);
      const heroHeight = hero?.getBoundingClientRect().height || window.innerHeight;
      const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height || 80;
      const progress = Math.min(1, y / heroHeight);
      const fade = Math.max(0, Math.min(1, (progress - .55) / .45));
      const darkness = fade * fade * (3 - 2 * fade);
      const colorAt = offset => {
        if (darkHeader) return '#080d14';
        const fraction = Math.min(1, (y + offset) / heroHeight);
        return '#' + [0, 163, 245].map((start, i) => {
          const heroChannel = start + ([21, 0, 128][i] - start) * fraction;
          return Math.round(heroChannel * (1 - darkness) + [8, 13, 27][i] * darkness)
            .toString(16).padStart(2, '0');
        }).join('');
      };
      const themeColor = colorAt(0);
      setBannerColors({ top: themeColor, bottom: colorAt(headerHeight) });
      setChromeColor(themeColor);
      // Older Safari needs a painted document canvas for its bottom toolbar.
      // Scope it to the homepage and never set this on Safari 26's glass UI.
      if (legacySafari && hero && !darkHeader) {
        canvas.setAttribute('data-legacy-safari-chrome', 'true');
        canvas.style.setProperty('--legacy-safari-color', themeColor);
        ownsLegacyCanvas = true;
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    const heroResize = new ResizeObserver(schedule);
    ['home', 'desktop-product-intro'].forEach(id => {
      const element = document.getElementById(id);
      if (element) heroResize.observe(element);
    });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      heroResize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (ownsLegacyCanvas) {
        if (previousLegacyMode === null) canvas.removeAttribute('data-legacy-safari-chrome');
        else canvas.setAttribute('data-legacy-safari-chrome', previousLegacyMode);
        if (previousLegacyColor) canvas.style.setProperty('--legacy-safari-color', previousLegacyColor);
        else canvas.style.removeProperty('--legacy-safari-color');
      }
    };
  }, [darkHeader]);

  const closeMenu = () => setIsOpen(false);

  const browserTheme = (
    <Head>
      <meta key="viewport" name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      {/* Older Safari uses this for the status bar; Safari 26 samples the
          independent top edge. Keep both tied to the same scroll tint. */}
      <meta key="theme-color" name="theme-color" content={chromeColor} />
    </Head>
  );

  // Render the normal header during SSR and browser detection so its sticky
  // footprint is present from the first paint and cannot push the hero down.

  // Embedded browsers can omit their app/device identity. On the homepage,
  // show this notice only when TikTok was positively identified.
  const hideHomeSocialNotice = isHomePage && socialBrowserName !== 'TikTok';
  const shouldShowSocialNotice = !hideHomeSocialNotice && Boolean(socialBrowserName) &&
    (socialNoticeMode === 'all' || socialBrowserName === 'TikTok');

  if (shouldShowSocialNotice) {
    return (
      <LocalizedContent><>
        {browserTheme}
        <SocialBrowserNotice
          browserName={socialBrowserName}
          variant={socialNoticeVariant}
        />
        <div
          className="social-browser-notice-spacer"
          aria-hidden="true"
          style={{
            height: socialNoticeVariant === 'insight'
              ? 'clamp(160px, 20vw, 190px)'
              : 'clamp(150px, 18vw, 180px)',
          }}
        />
      </></LocalizedContent>
    );
  }

  return (
    <LocalizedContent><>
      {browserTheme}
      <span className="site-header-edge" aria-hidden="true" style={{'--header-edge-color': chromeColor}} />
      <header className={`site-header ${isHomePage ? 'is-home' : ''} ${!isHomePage || isScrolled ? 'is-scrolled' : ''}`} style={{'--header-top-color': bannerColors.top + 'b3', '--header-bottom-color': bannerColors.bottom + 'b3', '--header-edge-color': chromeColor, '--header-surface-color': isOpen ? '#0b1323' : undefined}}>
        <nav className={menuStyles.nav} aria-label="Main navigation">
          <a className={menuStyles.brand} href={localizedHref(homeHref)} onClick={closeMenu}>
            <Image
              src="/assets/images/stockerRobotIcon.png"
              alt="Stocks To Buy Now Research"
              width={38}
              height={38}
              priority
            />
            <span className={menuStyles.brandText} data-original-language>
              Stocks To Buy Now
              <b className={menuStyles.brandResearch}>Research</b>
            </span>
          </a>

          <SiteMenu isOpen={isOpen} onClose={closeMenu} navBasePath={navBasePath} />

          {/* Right side actions (Horizontal alignment on mobile) */}
          <div className={menuStyles.actions}>
            <LanguageSelector />
            <div className={menuStyles.accountSlot}>
              {!accountReady&&<div className={menuStyles.cachedAccount} aria-hidden="true"><span className={menuStyles.cachedAvatar}/><span className={menuStyles.cachedName}/></div>}
              <AccountMenu />
            </div>
            {!hideAppDownload && <>
              {(!accountReady || !accountUser) && <span className="device-only-desktop desktop-signup"><a
                className={menuStyles.download}
                href={accountLoginUrl(pathname==='/learn/get-certified'?'/learn/get-certified/':DESKTOP_ACCESS_PATH,language)}
                onClick={closeMenu}
              >{t('Sign Up')}</a></span>}
              <span className="device-only-mobile"><MobileStoreLink placement="header" onClick={closeMenu}/></span>
            </>}

            <button
              className={menuStyles.toggle}
              type="button"
              aria-label={t('Toggle navigation')}
              aria-expanded={isOpen}
              aria-controls="site-navigation-links"
              onClick={() => setIsOpen(!isOpen)}
            >
              <b>{t(isOpen ? 'Close' : 'Explore')}</b>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={isOpen ? 'm5 5 10 10 M15 5 5 15' : 'M3 6h14 M3 14h14'} /></svg>
            </button>
          </div>
        </nav>
      </header>
    </></LocalizedContent>
  );
}
