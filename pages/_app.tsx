import Head from 'next/head';
import {conversionRoutes,englishPath,routePath} from '../lib/localization/routes';
import ConversionLanguage from '../components/localization/ConversionLanguage';
import LanguageAlternates from '../components/localization/LanguageAlternates';
import { captureAcquisition, installAcquisitionCapture } from '../lib/acquisition';
import { AppProps } from 'next/app'
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import '../styles/index.css'
import '../styles/core-locales.css'
import '../styles/motion.css'
import '../styles/interaction.css'
import InteractionPolish from '../components/InteractionPolish';
import { SessionProvider } from '../stockerSession';
import {SiteAccountProvider} from '../components/SiteAccount';
import { initializeAnalytics, trackPageView, installAppDownloadTracking } from '../lib/analytics';

export default function MyApp({ Component, pageProps }: AppProps) {
  const router = useRouter();
  useEffect(() => {const stopCapture=installAcquisitionCapture();const stopDownloads=installAppDownloadTracking();return()=>{stopCapture();stopDownloads();};}, []);

  useEffect(() => {
    initializeAnalytics();
    trackPageView(router.asPath);

    const handleRouteChange = (url: string) => { trackPageView(url); captureAcquisition(); };
    router.events.on('routeChangeComplete', handleRouteChange);

    return () => {
      router.events.off('routeChangeComplete', handleRouteChange);
    };
  }, [router]);

  return (
    <div className="App">
      <SessionProvider>
        <InteractionPolish />
        <LanguageAlternates /><ConversionLanguage />
        {(conversionRoutes as readonly string[]).includes(routePath(englishPath(router.asPath)))&&<Head><meta name="robots" content="noindex,follow"/></Head>}
        {englishPath(router.asPath).split('?')[0].replace(/\/$/,'')==='/institutional-api'?<Component {...pageProps}/>:<SiteAccountProvider><Component {...pageProps} /></SiteAccountProvider>}
      </SessionProvider>
    </div>
  );
}
