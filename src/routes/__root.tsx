/// <reference types="vite/client" />
import type { ReactNode } from "react";
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router";
import { Theme } from "@astryxdesign/core/theme";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { Heading } from "@astryxdesign/core/Heading";
import { Button } from "@astryxdesign/core/Button";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import deMessages from "@astryxdesign/core/locales/de-DE.generated.js";
import appCss from "~/styles.css?url";
import { getPrefs, type ThemePref } from "~/lib/api";
import { I18nProvider, useI18n, type Lang } from "~/lib/i18n";
import { PrefsProvider, usePrefs } from "~/lib/prefs";
import { GitHubLink } from "~/components/GitHubLink";

export const Route = createRootRoute({
  loader: () => getPrefs(),
  // Preferences only change through our own setters; never refetch on navigation.
  staleTime: Infinity,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Hot Takes 🔥" },
      {
        name: "description",
        content: "The party survey for controversial opinions",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      {
        rel: "icon",
        href: "data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🔥</text></svg>",
      },
    ],
  }),
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: ({ error }) => (
    <ErrorView message={error instanceof Error ? error.message : ""} />
  ),
});

const astryxMessages = { "de-DE": deMessages };

function RootComponent() {
  const initial = Route.useLoaderData();
  return (
    <PrefsProvider initial={initial}>
      {({ lang, theme }) => (
        <RootDocument lang={lang} theme={theme}>
          <InternationalizationProvider
            locale={lang === "de" ? "de-DE" : "en"}
            messages={astryxMessages}
          >
            <I18nProvider lang={lang}>
              <Theme theme={neutralTheme} mode={theme}>
                <AppHeader />
                <main>
                  <Outlet />
                </main>
              </Theme>
            </I18nProvider>
          </InternationalizationProvider>
        </RootDocument>
      )}
    </PrefsProvider>
  );
}

function RootDocument({
  lang,
  theme,
  children,
}: {
  lang: Lang;
  theme: ThemePref;
  children: ReactNode;
}) {
  // An explicit data-theme on <html> avoids a flash of the wrong scheme before hydration.
  return (
    <html
      lang={lang}
      data-theme={theme === "system" ? undefined : theme}
      suppressHydrationWarning
    >
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function AppHeader() {
  const { t } = useI18n();
  const { lang, theme, setLang, setTheme } = usePrefs();
  return (
    <header className="ht-header">
      <Link to="/" className="ht-logo">
        🔥 {t("appName")}
      </Link>
      <HStack gap={2} wrap="wrap">
        <Link to="/gdpr" title="DSGVO" style={{ alignContent: "center" }}>
          {t("nav.gdpr")}
        </Link>
        <GitHubLink className="ht-github" />
        <SegmentedControl
          label={t("pref.language")}
          size="sm"
          value={lang}
          onChange={(v) => setLang(v as Lang)}
        >
          <SegmentedControlItem value="de" label="DE" />
          <SegmentedControlItem value="en" label="EN" />
        </SegmentedControl>
        <SegmentedControl
          label={t("pref.theme")}
          size="sm"
          value={theme}
          onChange={(v) => setTheme(v as ThemePref)}
        >
          <SegmentedControlItem value="system" label={t("pref.theme.system")} />
          <SegmentedControlItem
            value="light"
            label={"☀️ " + t("pref.theme.light")}
          />
          <SegmentedControlItem
            value="dark"
            label={"🌙 " + t("pref.theme.dark")}
          />
        </SegmentedControl>
      </HStack>
    </header>
  );
}

function NotFound() {
  const { t } = useI18n();
  return <ErrorView message={t("error.notFound")} emoji="🫥" />;
}

export function ErrorView({
  message,
  emoji = "🧯",
}: {
  message: string;
  emoji?: string;
}) {
  const { t } = useI18n();
  return (
    <div className="ht-page">
      <VStack gap={4} align="center" paddingBlock={10}>
        <div className="ht-hero-emoji">{emoji}</div>
        <Heading level={2}>{message || t("error.generic")}</Heading>
        <Button label={t("nav.home")} href="/" variant="secondary" />
      </VStack>
    </div>
  );
}
