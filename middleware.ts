export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/vehicles/:path*",
    "/alerts/:path*",
    "/analytics/:path*",
    "/sync-logs/:path*",
    "/settings/:path*",
  ],
};
