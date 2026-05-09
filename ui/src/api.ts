import { fetchEventSource } from "@microsoft/fetch-event-source";

export type ChatEvent =
  | { event: "route"; data: any }
  | { event: "rag.start" | "rag.done"; data: any }
  | { event: "genie.start" | "genie.done"; data: any }
  | { event: "synth.start" | "synth.done"; data: any }
  | { event: "final"; data: any }
  | { event: "error"; data: any };

export async function streamChat(
  question: string,
  onEvent: (e: ChatEvent) => void,
  signal?: AbortSignal,
) {
  await fetchEventSource("/api/chat/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
    signal,
    openWhenHidden: true,
    onmessage(ev) {
      try {
        const data = JSON.parse(ev.data);
        onEvent({ event: ev.event, data } as ChatEvent);
      } catch {
        onEvent({ event: ev.event, data: ev.data } as ChatEvent);
      }
    },
    onerror(err) {
      onEvent({ event: "error", data: { error: String(err) } });
      throw err;
    },
  });
}

export async function getJSON<T = any>(path: string): Promise<T> {
  const r = await fetch(path);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
}
