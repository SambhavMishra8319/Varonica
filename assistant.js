// Varonika assistant. Local mode runs entirely on-device. Smart mode (opt-in) calls /api/ai.
(() => {
  S.ai = Object.assign(
    {
      smart: false,
      journal: false,
      voice: true,
      wakeOn: false,
      wake: "varonika",
    },
    S.ai || {},
  );
  const CH = [
    "What do I have planned tomorrow?",
    "Summarize my last 7 days",
    "Which goals have I neglected?",
    "Any schedule conflicts?",
    "Show unfinished tasks",
    "Create tasks from my notes",
  ];
  const STOP = new Set(
    "the and find search where note notes saved that this what with from about for have did show tell look where was.".split(
      " ",
    ),
  );
  let chat = [];
  const VA = (window.VA = {
    chat,
    send: (q) => send(q),
    route: (q) => send(q),
  });
  const st = document.createElement("style");
  st.textContent =
    ".bub{padding:9px 12px;border-radius:14px;margin:0 0 8px;max-width:92%}.bub.u{background:var(--acc);color:#fff;margin-left:auto}.bub.a{background:var(--acc2)}.bub ul{margin:6px 0 0;padding-left:18px}.bub a{color:var(--acc);font-weight:600}.bub.u a{color:#fff}";
  document.head.append(st);
  const ul = (a) =>
    "<ul>" + a.map((x) => "<li>" + x + "</li>").join("") + "</ul>";
  const lk = (i) =>
    `<a href="#" data-a="edit" data-id="${i.id}">${esc(i.title || i.date || "Untitled")}</a>`;
  const find = (q) => {
    const w = q
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((x) => x.length > 2 && !STOP.has(x));
    if (!w.length) return null;
    const sc = S.items
      .map((i) => {
        const t = [i.title, i.body, i.tags, i.folder, i.hl, i.grat]
          .join(" ")
          .toLowerCase();
        return [w.filter((x) => t.includes(x)).length, i];
      })
      .filter((x) => x[0] > 0)
      .sort((a, b) => b[0] - a[0])
      .slice(0, 6);
    return sc.length
      ? {
          h:
            "Best matches:" +
            ul(sc.map(([n, i]) => TYPES[i.type] + ": " + lk(i))),
        }
      : null;
  };
  function local(q) {
    const l = q.toLowerCase(),
      td = TD();
    if (/conflict|clash|overlap/.test(l)) {
      const out = [];
      for (let k = 0; k < 14; k++) {
        const d = addD(td, k),
          g = {};
        on(d)
          .filter((i) => i.time && !i.done)
          .forEach((i) => (g[i.time] = g[i.time] || []).push(i));
        for (const t in g)
          if (g[t].length > 1)
            out.push(fd(d) + " " + t + ": " + g[t].map(lk).join(" and "));
      }
      return {
        h: out.length
          ? "Possible clashes in the next 2 weeks:" + ul(out)
          : "No two items share a start time in the next 14 days.",
      };
    }
    if (/summar|recap|review/.test(l) && /week|7|seven|days/.test(l)) {
      const from = addD(td, -6),
        ts = new Date(from + "T00:00").getTime(),
        T = S.items,
        done = T.filter(
          (i) => i.type == "task" && i.done && i.doneAt >= ts,
        ).length,
        notes = T.filter((i) => i.type == "note" && i.created >= ts).length,
        J = T.filter(
          (i) => i.type == "journal" && i.date >= from && (i.body || i.hl),
        ),
        mood = J.filter((j) => j.mood),
        over = T.filter(
          (i) => i.type == "task" && !i.done && i.date && i.date < td,
        ).length;
      let ev = 0;
      for (let k = 0; k < 7; k++)
        ev += on(addD(from, k)).filter((i) => i.type == "event").length;
      const hb = T.filter((i) => i.type == "habit").map((h) => {
        let n = 0;
        for (let k = 0; k < 7; k++) if (val(h.id, addD(from, k)) > 0) n++;
        return esc(h.title) + ": " + n + "/7 days";
      });
      return {
        h:
          "<b>Your last 7 days</b>" +
          ul([
            done + " tasks completed",
            over + " tasks overdue now",
            ev + " events",
            notes + " notes written",
            J.length +
              " journal entries" +
              (mood.length
                ? ", average mood " +
                  (mood.reduce((a, j) => a + j.mood, 0) / mood.length).toFixed(
                    1,
                  ) +
                  "/5"
                : ""),
            ...hb,
          ]),
      };
    }
    if (/neglect|ignored|behind|stalled/.test(l) && /goal/.test(l)) {
      const G = S.items.filter((i) => i.type == "goal"),
        now = Date.now(),
        out = [];
      G.forEach((g) => {
        const T = S.items.filter(
            (t) => t.type == "task" && t.links.includes(g.id),
          ),
          last = Math.max(
            g.created,
            ...T.filter((t) => t.done).map((t) => t.doneAt || 0),
          ),
          days = Math.floor((now - last) / 864e5);
        if (!T.some((t) => !t.done) || days > 14)
          out.push(
            lk(g) +
              ": " +
              (T.length
                ? "no activity for " + days + " days"
                : "no tasks linked yet"),
          );
      });
      return {
        h: !G.length
          ? "You have no goals yet."
          : out.length
            ? "These goals need attention:" + ul(out)
            : "All your goals have recent activity.",
      };
    }
    if (/unfinished|pending|overdue|open task|incomplete|to ?do/.test(l)) {
      const T = tasks().filter((i) => !i.done),
        o = T.filter((i) => i.date && i.date < td);
      return {
        h:
          `${T.length} open tasks, ${o.length} overdue.` +
          (T.length
            ? ul(
                T.sort((a, b) => (a.date || "9").localeCompare(b.date || "9"))
                  .slice(0, 10)
                  .map((i) => (i.date ? fd(i.date) + " · " : "") + lk(i)),
              )
            : ""),
      };
    }
    if (/(create|make|turn|extract).*(task|todo)/.test(l) && /note/.test(l)) {
      const lines = [];
      S.items
        .filter((i) => i.type == "note" && !i.archived)
        .sort((a, b) => b.created - a.created)
        .slice(0, 5)
        .forEach((n) =>
          (n.body || "").split("\n").forEach((x) => {
            const t = x.replace(/^\s*(☐|[-*•]|\d+[.)])\s*/, "").trim();
            if (t.length > 2 && t != x.trim() && lines.length < 12)
              lines.push({ title: t, src: n.id });
          }),
        );
      return lines.length
        ? {
            h:
              "I found these action items in your recent notes. Confirm to create them:" +
              ul(lines.map((x) => esc(x.title))),
            tasks: lines,
          }
        : {
            h: "I didn’t find checklist or bullet lines in your recent notes.",
          };
    }
    if (/\b(today|tomorrow)\b/.test(l)) {
      const d = /tomorrow/.test(l) ? addD(td, 1) : td,
        L = on(d);
      return {
        h:
          `<b>${fd(d)}</b>` +
          (L.length
            ? ul(
                L.map(
                  (i) =>
                    (i.done ? "✓ " : "") + (i.time ? i.time + " " : "") + lk(i),
                ),
              )
            : "<p>Nothing scheduled.</p>"),
      };
    }
    if (/\b(find|search|where|look up)\b/.test(l))
      return find(q) || { h: "No matches in your saved items." };
    return null;
  }
  async function smart(q) {
    const tok = await (window.getToken && getToken());
    if (!tok) return "Smart mode needs you to sign in first (Settings & data).";
    const items = S.items
      .filter((i) => i.type != "journal" || S.ai.journal)
      .slice(-200)
      .map((i) => {
        const o = {
          type: i.type,
          title: i.title,
          body: (i.body || "").slice(0, 300),
          date: i.date,
          time: i.time,
          done: i.done,
          tags: i.tags,
          folder: i.folder,
        };
        if (i.type == "journal") {
          o.hl = i.hl;
          o.grat = i.grat;
          o.mood = i.mood;
        }
        return o;
      });
    const r = await fetch("/api/ai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + tok,
      },
      body: JSON.stringify({
        q,
        today: TD(),
        items,
        mem: (S.mem || []).slice(-40).map((x) => x.t),
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || r.status);
    return esc(j.text).replace(/\n/g, "<br>");
  }
  async function send(q) {
    q = (q || "").trim();
    if (!q) return;
    chat.push({ r: "u", h: esc(q) });
    let a = local(q);
    if (!a && S.ai.smart) {
      const p = { r: "a", h: "Thinking…" };
      chat.push(p);
      render();
      try {
        p.h = await smart(q);
      } catch (e) {
        p.h = esc("Smart mode failed: " + e.message);
      }
    } else
      chat.push(
        Object.assign(
          { r: "a" },
          a ||
            find(q) || {
              h: "I couldn’t find anything for that. Try other words, or turn on Smart mode in Settings & data for open-ended questions.",
            },
        ),
      );
    render();
    setTimeout(() => {
      const i = $("#aq");
      if (i) i.focus();
      scrollTo(0, document.body.scrollHeight);
    }, 50);
  }
  V_.ai = () =>
    hd("Assistant", "Ask about your plans, notes, goals and week") +
    `<div class="card">${chat.length ? chat.map((m, k) => `<div class="bub ${m.r}">${m.h}${m.tasks && !m.done ? `<div><button class="btn" data-a="mkt" data-i="${k}">Create ${m.tasks.length} tasks</button></div>` : ""}${m.act && !m.done ? `<div><button class="btn" data-a="vyes" data-i="${k}">Confirm</button> <button class="chip" data-a="vno" data-i="${k}">Cancel</button></div>` : ""}</div>`).join("") : '<div class="empty">Ask me something, or tap a suggestion.</div>'}
<div>${CH.map((c) => `<button class="chip" data-a="ask" data-q="${esc(c)}">${esc(c)}</button>`).join("")}</div><input id="aq" placeholder="Ask anything about your life…" style="margin-top:8px"><button class="btn" data-a="askgo">Ask</button>
<div class="m" style="margin-top:8px">${S.ai.smart ? "Smart mode is on: open-ended questions send a limited copy of your data to an AI service." : "Private mode: answers are computed on your device. Nothing is sent anywhere."}</div></div>`;
  A.ask = (d) => VA.route(d.q);
  A.askgo = () => VA.route($("#aq").value);
  A.mkt = (d) => {
    const m = chat[d.i];
    m.tasks.forEach((x) => mk("task", { title: x.title, links: [x.src] }));
    m.done = 1;
    toast("Tasks created");
    render();
  };
  MORE.unshift(["ai", "AI assistant"]);
  const P = V_.prefs;
  V_.prefs = () =>
    P().replace(
      '<div class="card"><h2>Integrations',
      '<div class="card"><h2>AI assistant</h2><div class="m">The built-in assistant works on your device with no AI service. Smart mode adds open-ended answers by sending a limited copy of your data to an AI provider through your own server.</div><label style="color:var(--ink);margin-top:8px"><input type="checkbox" data-ai="smart" style="width:auto;margin-right:6px" ' +
        (S.ai.smart ? "checked" : "") +
        '>Enable Smart mode</label><label style="color:var(--ink)"><input type="checkbox" data-ai="journal" style="width:auto;margin-right:6px" ' +
        (S.ai.journal ? "checked" : "") +
        '>Include journal entries (private, off by default)</label></div><div class="card"><h2>Integrations',
    );
  document.addEventListener("change", (e) => {
    const t = e.target,
      k = t.dataset && t.dataset.ai;
    if (!k) return;
    if (
      t.checked &&
      k == "smart" &&
      !confirm(
        "Smart mode sends your tasks, events, notes and goals (note text cut to 300 characters) to an AI service when you ask an open-ended question. Journal entries stay private unless you also include them. Continue?",
      )
    ) {
      t.checked = false;
      return;
    }
    if (
      t.checked &&
      k == "journal" &&
      !confirm(
        "Journal entries will be sent to the AI service with Smart mode questions. Continue?",
      )
    ) {
      t.checked = false;
      return;
    }
    S.ai[k] = t.checked;
    save();
    render();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key == "Enter" && e.target.id == "aq") VA.route(e.target.value);
  });
})();
