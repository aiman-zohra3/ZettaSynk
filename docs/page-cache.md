This project includes a simple in-process Next.js middleware cache for selected pages.

- Files cached (5 minutes): /dashboard, /crm, /sales, /inventory, /forecasting, /finance, /hr, /analytics
- Implementation: `middleware.js` at the repository root. It caches full GET responses in-memory (global Map).

Notes:
- This is an in-process cache and does not persist across server restarts or across multiple server instances. For multi-instance deployments use Redis or a CDN.
- To bypass or disable during development, set the environment variable `DISABLE_PAGE_CACHE=1` and modify `middleware.js` to read it.
