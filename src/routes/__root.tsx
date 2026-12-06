import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { Shell } from "@/components/shell";
import { SocialProvider } from "@/lib/social/state";
import { UiProvider } from "@/lib/ui-state";
import { WalletProvider } from "@/lib/wallet";
import { loadBoot } from "@/lib/supra/bootstrap";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CATHEX — Supra meme trading" },
      { name: "description", content: "CATHEX is a Supra meme-coin trading terminal. It does not launch tokens." },
      { name: "theme-color", content: "#08090B" },
    ],
    links: [
      { rel: "icon", type: "image/png", href: "/cathex-logo.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,400..700;1,14..32,400..700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  loader: () => loadBoot(),
  staleTime: 30_000,
  component: Root,
});

function Root() {
  const boot = Route.useLoaderData();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <UiProvider>
            <WalletProvider>
              <SocialProvider>
                <Shell boot={boot}>
                  <Outlet />
                </Shell>
              </SocialProvider>
            </WalletProvider>
          </UiProvider>
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  );
}
