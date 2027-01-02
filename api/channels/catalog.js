import { CHANNELS, CHANNEL_GROUPS } from "../../src/channels/catalog.js";

export default function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
  return res.status(200).json({
    groups: CHANNEL_GROUPS,
    channels: CHANNELS.map(({ id, name, group, auth, account, inbound, outbound, priority, status, notes }) => ({
      id, name, group, auth, account, inbound, outbound, priority, status, notes,
    })),
  });
}
