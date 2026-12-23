// The loading boundary sits below the layout on purpose. The layout's requirePortal
// check then finishes before any HTML streams, so notFound() for a workspace the
// account is not a member of still answers with a 404 status. A boundary above the
// layout (the old app/loading.tsx) flushed a 200 first.
export { PageLoading as default } from "@/components/ui/page-loading";
