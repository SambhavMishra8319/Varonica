// Birthdays: list with countdown and age, gift ideas, reminders (while the app is open), calendar and Home integration, voice commands.
(() => {
  TYPES.bday = "Birthday";
  const nxt = (b) => {
    const [y, m, d] = b.date.split("-").map(Number),
      t = new Date(TD() + "T00:00"),
      yr = t.getFullYear();
    let n = new Date(yr, m - 1, d);
    if (n < t) n = new Date(yr + 1, m - 1, d);
    return {
      d: Math.round((n - t) / 864e5),
      age: b.noyear ? null : n.getFullYear() - y,
      on: iso(n),
    };
  };
  const list = () =>
    S.items
      .filter((i) => i.type == "bday" && i.date)
      .map((b) => Object.assign({ b }, nxt(b)))
      .sort((a, c) => a.d - c.d);
  const when = (x) =>
    x.d == 0 ? "today" : x.d == 1 ? "tomorrow" : "in " + x.d + " days";
  const row = (x) =>
    `<div class="row"><div class="grow" data-a="edit" data-id="${x.b.id}"><div class="t">${esc(x.b.title)}${x.age != null ? " · turns " + x.age : ""}</div><div class="m">${fd(x.on)} · ${when(x)}${x.b.folder ? " · " + esc(x.b.folder) : ""}</div></div></div>`;
  V_.bday = () => {
    const L = list(),
      T = L.filter((x) => x.d == 0);
    return (
      hd(
        "Birthdays",
        `${L.length} saved`,
        '<button class="btn" data-a="newbd">Add birthday</button>',
      ) +
      (T.length
        ? `<div class="card big"><b>🎉 Today</b>${T.map((x) => `<div>${esc(x.b.title)}${x.age != null ? " turns " + x.age : ""}</div>`).join("")}</div>`
        : "") +
      `<div class="card">${L.map(row).join("") || '<div class="empty">Add the birthdays you don’t want to forget.</div>'}</div>`
    );
  };
  function bdSheet(id) {
    const b = get(id);
    openSheet(
      `<div class="top"><h2>Birthday</h2><button class="btn g" data-a="shut">Done</button></div>` +
        fld("Name", "title", b) +
        fld("Birth date", "date", b, "date") +
        `<label style="color:var(--ink)"><input type="checkbox" data-f="noyear" ${b.noyear ? "checked" : ""} style="width:auto;margin-right:6px">I don’t know the year</label>` +
        sel_("Relationship", "folder", b, [
          "",
          "Family",
          "Friend",
          "Work",
          "Other",
        ]) +
        sel_("Remind me (days before)", "before", b, ["0", "1", "3", "7"]) +
        `<label>Gift ideas and notes</label><textarea data-f="body">${esc(b.body)}</textarea><div class="top"><span></span><button class="btn d" data-a="del" data-id="${id}">Delete</button></div>`,
      id,
    );
  }
  A.newbd = () =>
    edit(
      mk("bday", {
        title: "",
        date: "",
        noyear: false,
        folder: "",
        before: "1",
        body: "",
      }).id,
    );
  const E3 = edit;
  edit = function (id) {
    const i = get(id);
    if (i && i.type == "bday") return bdSheet(id);
    E3(id);
  };
  const S3 = shut;
  shut = function () {
    const i = typeof sheetFn == "string" && get(sheetFn);
    if (i && i.type == "bday" && (!i.title || !i.date)) {
      S.items = S.items.filter((x) => x !== i);
      save();
    }
    S3();
  };
  // ---------- alerts while the app is open ----------
  function check() {
    S.bn = S.bn || {};
    list().forEach((x) => {
      const k = x.b.id + x.on + ":" + x.d;
      if ((x.d == 0 || x.d == +(x.b.before || 0)) && !S.bn[k]) {
        S.bn[k] = 1;
        const m =
          x.d == 0
            ? `Today is ${x.b.title}’s birthday${x.age != null ? " (" + x.age + ")" : ""}.`
            : `${x.b.title}’s birthday is ${when(x)}.`;
        toast(m);
        window.notify && notify(m);
        save();
      }
    });
  }
  setTimeout(check, 4000);
  setInterval(check, 18e5);
  // ---------- calendar and Home ----------
  const C0 = V_.calendar;
  V_.calendar = () => {
    const B = S.items.filter(
      (i) => i.type == "bday" && i.date && i.date.slice(5) == sel.slice(5),
    );
    return (
      C0() +
      (B.length
        ? `<div class="card"><h2>🎂 Birthdays</h2>${B.map((b) => `<div class="row"><div class="grow" data-a="edit" data-id="${b.id}"><div class="t">${esc(b.title)}</div></div></div>`).join("")}</div>`
        : "")
    );
  };
  const H1 = V_.home;
  V_.home = () => {
    const L = list()
      .filter((x) => x.d <= 14)
      .slice(0, 4);
    return H1().replace(
      '<div class="wg">',
      (L.length
        ? `<div class="card"><div class="top"><b>🎂 Birthdays soon</b><a href="#bday" class="m">All</a></div>${L.map(row).join("")}</div>`
        : "") + '<div class="wg">',
    );
  };
  // ---------- voice and text ----------
  const pd = (s) => {
    const t = Date.parse(
      s.replace(/(\d)(st|nd|rd|th)\b/g, "$1") +
        (/\d{4}/.test(s) ? "" : " 2000"),
    );
    return isNaN(t) ? null : new Date(t);
  };
  const R2 = VA.route;
  VA.route = async (q) => {
    q = (q || "").trim();
    const l = q
        .toLowerCase()
        .replace(/^(hey |ok |okay )?(varonika|jarvis)[ ,.]*/, "")
        .replace(/[.!?]+$/, ""),
      u = () => VA.chat.push({ r: "u", h: esc(q) });
    let m;
    if (
      /whose birthday|upcoming birthdays?|any birthdays?|birthdays? (coming|soon)/.test(
        l,
      )
    ) {
      u();
      const L = list().slice(0, 3);
      VA.say(
        L.length
          ? "<b>Next birthdays</b><ul>" +
              L.map(
                (x) =>
                  `<li>${esc(x.b.title)}, ${when(x)}${x.age != null ? ", turning " + x.age : ""}</li>`,
              ).join("") +
              "</ul>"
          : "You haven’t saved any birthdays yet.",
      );
      return;
    }
    if ((m = l.match(/when(?:'s| is)\s+(.+?)(?:'s|s)?\s+birthday/))) {
      u();
      const x = list().find((y) =>
        y.b.title.toLowerCase().includes(m[1].trim()),
      );
      VA.say(
        x
          ? esc(`${x.b.title}’s birthday is on ${fd(x.on)}, ${when(x)}.`)
          : "I couldn’t find that birthday.",
      );
      return;
    }
    m =
      l.match(
        /^(?:add|create|save|new)\s+(?:a\s+)?birthday\s+(?:for|of)\s+(.+?)\s+(?:on|is on)\s+(.+)$/,
      ) || l.match(/^(.+?)(?:'s|s)?\s+birthday\s+is\s+(?:on\s+)?(.+)$/);
    if (m) {
      const d = pd(m[2]);
      if (d) {
        u();
        const name = m[1].trim().replace(/\b\w/g, (c) => c.toUpperCase()),
          yr = /\d{4}/.test(m[2]);
        VA.ask(
          `Save ${name}’s birthday on ${d.toLocaleDateString(undefined, { day: "numeric", month: "long" })}${yr ? " " + d.getFullYear() : ""}`,
          () => {
            mk("bday", {
              title: name,
              date: iso(d),
              noyear: !yr,
              folder: "",
              before: "1",
              body: "",
            });
            VA.say("Birthday saved.");
          },
        );
        return;
      }
    }
    return R2(q);
  };
  MORE.splice(1, 0, ["bday", "Birthdays"]);
})();
