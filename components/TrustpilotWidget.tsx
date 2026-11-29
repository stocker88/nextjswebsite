import React, { useEffect, useRef, useState } from 'react';
import {useSiteLanguage} from '../lib/localization/use-site-language';

// Use supported Trustpilot UI locales; retain English where a locale is unavailable.
const widgetLocales = {en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', ja: 'ja-JP', ko: 'en-US', it:'it-IT', pt:'pt-PT', ar:'en-US', hi:'en-US'} as const;

interface TrustProps {
  templateId: string;
  businessUnitId: string;
  height?: string;
  isTopStrip?: boolean;
  trustpilotUrl?: string;
}

export default function TrustpilotWidget({
  templateId,
  businessUnitId,
  height = "200px",
  isTopStrip = false,
  trustpilotUrl = "https://www.trustpilot.com/review/stockstobuynow.ai"
}: TrustProps) {
  const {language} = useSiteLanguage();
  const widgetLocale = widgetLocales[language] || widgetLocales.en;
  const containerRef = useRef<HTMLDivElement>(null);

  // States: 'loading' | 'widget' | 'fallback'
  const [renderMode, setRenderMode] = useState<'loading' | 'widget' | 'fallback'>('loading');

  useEffect(() => {
    setRenderMode('loading');
    let attempts = 0;
    const maxAttempts = 20;
    let timeoutId: NodeJS.Timeout;
    let isCancelled = false;

    // Pages other than the home page may not have loaded Trustpilot yet.
    // Ask for the official widget first; the visual fallback remains available
    // when the script is blocked or slow.
    if (typeof document !== 'undefined' && !(window as any).Trustpilot && !document.querySelector('script[data-stbn-trustpilot]')) {
      const script = document.createElement('script');
      script.src = 'https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js';
      script.async = true;
      script.dataset.stbnTrustpilot = 'true';
      document.head.appendChild(script);
    }

    // Trigger fallback mode after 1.2s if widget fails to load
    const fallbackTimer = setTimeout(() => {
      if (!isCancelled) {
        setRenderMode((prev) => (prev === 'widget' ? 'widget' : 'fallback'));
      }
    }, 800);

    const renderWidget = () => {
      if (!containerRef.current || typeof window === 'undefined' || isCancelled) return;

      const trustpilotAPI = (window as any).Trustpilot;

      if (trustpilotAPI) {
        containerRef.current.innerHTML = '';

        const trustbox = document.createElement("div");
        trustbox.className = "trustpilot-widget";
        trustbox.setAttribute("data-locale", widgetLocale);
        trustbox.setAttribute("data-template-id", templateId);
        trustbox.setAttribute("data-businessunit-id", businessUnitId);
        trustbox.setAttribute("data-style-height", height);
        trustbox.setAttribute("data-style-width", "100%");
        trustbox.setAttribute("data-stars", "5");
        trustbox.setAttribute("data-theme", "dark");
        trustbox.setAttribute("data-review-languages", "en");
        trustbox.setAttribute("data-schema-type", "Organization");
        trustbox.style.minHeight = height;
        trustbox.style.display = "block";

        const fallbackAnchor = document.createElement("a");
        fallbackAnchor.href = trustpilotUrl;
        fallbackAnchor.target = "_blank";
        fallbackAnchor.rel = "noopener noreferrer";
        fallbackAnchor.textContent = "Trustpilot Reviews";
        trustbox.appendChild(fallbackAnchor);

        containerRef.current.appendChild(trustbox);

        if (trustpilotAPI.loadFromElement) {
          trustpilotAPI.loadFromElement(trustbox, true);
        }

        clearTimeout(fallbackTimer);
        if (!isCancelled) {
          setRenderMode('widget');
        }
      } else if (attempts < maxAttempts) {
        attempts++;
        timeoutId = setTimeout(renderWidget, 100);
      } else {
        if (!isCancelled) {
          setRenderMode('fallback');
        }
      }
    };

    renderWidget();

    return () => {
      isCancelled = true;
      clearTimeout(fallbackTimer);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [templateId, businessUnitId, height, isTopStrip, trustpilotUrl, widgetLocale]);

  const showFallback = renderMode === 'fallback';

  return (
    <a
      href={trustpilotUrl}
      target="_blank"
      rel="noopener noreferrer"
      style={{ display: 'block', textDecoration: 'none', cursor: 'pointer', width: '100%', minHeight: height }}
    >
      <div
        className={isTopStrip ? `trustpilot-top-strip ${renderMode === 'widget' ? 'is-loaded' : 'is-active'}` : `trustpilot-widget-container-flat ${renderMode === 'widget' ? 'is-active' : 'is-active'}`}
        style={{
          position: 'relative',
          minHeight: height,
          background: isTopStrip ? undefined : 'transparent' // Explicitly transparent when not top strip
        }}
      >
        {/* Fallback displayed only after timeout */}
        {showFallback && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: height,
            color: '#ffffff',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            textAlign: 'center',
            padding: '16px 0',
            boxSizing: 'border-box',
            background: 'transparent'
          }}>
            <div style={{ fontSize: '26px', fontWeight: '700', letterSpacing: '-0.02em', marginBottom: '8px' }}>
              Excellent
            </div>

            <div style={{ display: 'flex', gap: '3px', marginBottom: '8px' }}>
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  style={{
                    backgroundColor: '#00b67a',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#ffffff">
                    <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
                  </svg>
                </div>
              ))}
            </div>

            <div style={{ fontSize: '13px', color: '#aab3c5', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>Based on <strong style={{ color: '#fff', textDecoration: 'underline' }}>3,465 reviews</strong></span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#00b67a">
                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
              </svg>
              <span style={{ fontSize: '18px', fontWeight: '700', color: '#ffffff', letterSpacing: '-0.03em' }}>
                Trustpilot
              </span>
            </div>
          </div>
        )}

        {/* Dynamic Trustpilot Target */}
        <div
          ref={containerRef}
          style={{
            width: '100%',
            minHeight: height,
            display: renderMode === 'widget' ? 'block' : 'none',
            background: 'transparent'
          }}
        />
      </div>
    </a>
  );
}
