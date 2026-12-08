import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestUrl } from "@tanstack/react-start/server";
import Markdown from "react-markdown";

const getGdpr = createServerFn({ method: "GET" }).handler(async () => {
  const url = new URL("/gdpr.md", getRequestUrl());
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("Failed to load GDPR.");
  }
  return res.text();
});

export const Route = createFileRoute("/gdpr")({
  loader: () => getGdpr(),
  component: RouteComponent,
});

function RouteComponent() {
  const gdprMdContent = Route.useLoaderData();
  return (
    <div className="ht-page">
      <Markdown>{gdprMdContent}</Markdown>
    </div>
  );
}
