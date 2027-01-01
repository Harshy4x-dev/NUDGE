import test from "node:test";
import assert from "node:assert/strict";
import { CHANNELS, CHANNEL_GROUPS, getChannel, getChannelsByGroup, connectionLabel } from "../src/channels/catalog.js";

test("channel IDs are unique and every channel has an honest connection state", () => {
  const ids = CHANNELS.map((channel) => channel.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const channel of CHANNELS) {
    assert.ok(channel.name && channel.group && channel.auth && channel.account);
    assert.ok(["planned", "research", "limited", "connected", "error"].includes(channel.status));
  }
});

test("directory covers requested channel categories and providers", () => {
  for (const group of CHANNEL_GROUPS) assert.ok(getChannelsByGroup(group).length > 0, group);
  for (const id of ["instagram", "messenger", "tiktok", "linkedin", "x", "whatsapp", "telegram", "discord", "slack", "sms", "rcs", "gmail", "outlook", "imessage"]) {
    assert.ok(getChannel(id), id);
  }
});

test("iMessage is not misrepresented as a generally available connector", () => {
  const channel = getChannel("imessage");
  assert.equal(channel.status, "limited");
  assert.match(channel.inbound, /Unavailable/);
});

test("unknown channel IDs and statuses fail safely", () => {
  assert.equal(getChannel("made-up"), null);
  assert.equal(connectionLabel("unknown"), "Unknown");
});
