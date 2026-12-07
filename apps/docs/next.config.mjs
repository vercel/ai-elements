import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  redirects() {
    return [
      {
        destination: "https://ui.shadcn.com/docs/components/radix/spinner",
        permanent: true,
        source: "/components/loader",
      },
      // The docs moved to shadcn/ui. Only the registry stays here so the
      // CLI and `shadcn add https://elements.ai-sdk.dev/api/registry/*` keep working.
      {
        destination: "https://ui.shadcn.com/docs/ai-elements",
        permanent: true,
        source: "/:path((?!api/registry(?:/|$)).*)",
      },
    ];
  },
};

export default withMDX(config);
