import { fetchEventSource } from "@microsoft/fetch-event-source";
export async function streamChat(question, onEvent, signal) {
    await fetchEventSource("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
        signal,
        openWhenHidden: true,
        onmessage(ev) {
            try {
                const data = JSON.parse(ev.data);
                onEvent({ event: ev.event, data });
            }
            catch {
                onEvent({ event: ev.event, data: ev.data });
            }
        },
        onerror(err) {
            onEvent({ event: "error", data: { error: String(err) } });
            throw err;
        },
    });
}
export async function getJSON(path) {
    const r = await fetch(path);
    if (!r.ok)
        throw new Error(`${path}: ${r.status}`);
    return r.json();
}
