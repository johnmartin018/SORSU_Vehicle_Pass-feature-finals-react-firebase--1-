(function () {
  "use strict";
  const root = document.getElementById("app"),
    toastNode = document.getElementById("toast");
  const K = { data: "sorsu-vams-data-v1", logs: "sorsu-vams-logs-v1", role: "sorsu-vams-role-v1" };
  const roles = [
    "Student",
    "Faculty / Employee",
    "Security Personnel",
    "Campus Security Administrator",
    "System Administrator",
  ];
  const accounts = {
    Student: { name: "Mika Reyes", email: "mika.reyes@example.com", id: "STU-10482" },
    "Faculty / Employee": { name: "Daniel Santos", email: "daniel.santos@example.com", id: "FAC-0084" },
    "Security Personnel": { name: "Ramon Bautista", email: "ramon.bautista@example.com", id: "SEC-0003" },
    "Campus Security Administrator": {
      name: "Clara Villanueva",
      email: "clara.villanueva@example.com",
      id: "CSA-0001",
    },
    "System Administrator": { name: "Niko Peralta", email: "niko.peralta@example.com", id: "SYS-0001" },
  };
  const nav = [
    ["dashboard", "Dashboard", "▦"],
    ["register", "Vehicle Registration", "＋"],
    ["applications", "Applications", "▤"],
    ["verify", "Permit Verification", "⌕"],
    ["logs", "Access Logs", "↔"],
    ["reports", "Reports", "▥"],
    ["system", "Records", "⚙"],
    ["profile", "My profile", "○"],
  ];
  const state = {
    role: roles.includes(sessionStorage.getItem(K.role)) ? sessionStorage.getItem(K.role) : "",
    view: "dashboard",
    search: "",
    filter: "all",
    verification: null,
  };
  function iso(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    const pad = (v) => String(v).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function seed() {
    return [
      {
        id: "V-1001",
        owner: "Mika Reyes",
        affiliation: "Student",
        plate: "SRS 2184",
        make: "Toyota Vios",
        color: "Pearl White",
        doc: "OR-001872",
        docExpiry: iso(150),
        status: "approved",
        submitted: iso(-8),
        permit: "SORSU-26-4108",
        expires: iso(85),
        gate: "outside",
      },
      {
        id: "V-1002",
        owner: "Daniel Santos",
        affiliation: "Faculty / Employee",
        plate: "SRS 6042",
        make: "Honda Click 160",
        color: "Matte Black",
        doc: "OR-008316",
        docExpiry: iso(210),
        status: "pending",
        submitted: iso(-1),
        permit: "",
        expires: "",
        gate: "outside",
      },
      {
        id: "V-1003",
        owner: "Andrea Cruz",
        affiliation: "Student",
        plate: "SRS 7721",
        make: "Mitsubishi Xpander",
        color: "Gray",
        doc: "OR-003125",
        docExpiry: iso(90),
        status: "approved",
        submitted: iso(-24),
        permit: "SORSU-26-3982",
        expires: iso(3),
        gate: "inside",
      },
      {
        id: "V-1004",
        owner: "Luis Mendoza",
        affiliation: "Faculty / Employee",
        plate: "SRS 1190",
        make: "Yamaha Mio",
        color: "Blue",
        doc: "OR-007411",
        docExpiry: iso(365),
        status: "correction",
        submitted: iso(-3),
        permit: "",
        expires: "",
        gate: "outside",
      },
    ];
  }
  function records() {
    try {
      const saved = JSON.parse(localStorage.getItem(K.data));
      if (Array.isArray(saved)) return saved;
    } catch (e) {}
    const sample = seed();
    save(sample);
    return sample;
  }
  function store(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      toast("Could not save. Browser storage may be full or blocked.", true);
      return false;
    }
  }
  function save(d) {
    return store(K.data, d);
  }
  function logs() {
    try {
      const saved = JSON.parse(localStorage.getItem(K.logs));
      return Array.isArray(saved) ? saved : [];
    } catch (e) {
      return [];
    }
  }
  function saveLogs(d) {
    return store(K.logs, d);
  }
  // Compare plates and permit codes without spaces or hyphens.
  function key(v) {
    return String(v || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  }
  function permitState(r) {
    if (r.status !== "approved") return r.status;
    if (!r.expires || r.expires < iso(0)) return "expired";
    if (!r.docExpiry || r.docExpiry < iso(0)) return "document expired";
    return "active";
  }
  function isValid(r) {
    return permitState(r) === "active";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function date(s) {
    return s
      ? new Date(s + "T12:00:00").toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })
      : "—";
  }
  function initials(s) {
    return String(s || "U")
      .split(/[ /]+/)
      .map((v) => {
        return v[0];
      })
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }
  function toast(message, isError) {
    toastNode.textContent = message;
    toastNode.classList.toggle("error", !!isError);
    toastNode.classList.add("show");
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => toastNode.classList.remove("show"), 3500);
  }
  function admin() {
    return state.role === "Campus Security Administrator";
  }
  function systemAdmin() {
    return state.role === "System Administrator";
  }
  function owner() {
    return state.role === "Student" || state.role === "Faculty / Employee";
  }
  function account() {
    return accounts[state.role] || { name: "Account", email: "", id: "" };
  }
  function profileOwner(role) {
    return role === "Student" || role === "Faculty / Employee" ? accounts[role].name : "";
  }
  function myRecords() {
    const name = profileOwner(state.role);
    return records().filter((x) => {
      return x.owner === name;
    });
  }
  function roleNav() {
    const ids = owner()
      ? ["dashboard", "register", "applications", "profile"]
      : state.role === "Security Personnel"
        ? ["dashboard", "verify", "logs", "profile"]
        : admin()
          ? ["dashboard", "applications", "reports", "profile"]
          : ["dashboard", "system", "profile"];
    return nav
      .filter((n) => {
        return ids.indexOf(n[0]) >= 0;
      })
      .map((n) => {
        if (owner() && n[0] === "applications") return ["applications", "My applications", "▤"];
        return n;
      });
  }
  function badge(s) {
    let c = String(s).toLowerCase();
    if (c === "approved") c = "active";
    if (c === "document expired") c = "expired";
    return '<span class="badge ' + esc(c) + '">' + esc(s.charAt(0).toUpperCase() + s.slice(1)) + "</span>";
  }
  function login() {
    root.innerHTML =
      '<main class="login"><div class="intro"><div class="logo">SSU</div><p class="system-name">SORSU GatePass</p><h1>Campus vehicle<br>permit registry</h1><p>Vehicle permits and campus access records.</p></div><div class="login-card"><h2>Choose your profile</h2><div class="roles">' +
      roles
        .map((r) => {
          const p = accounts[r];
          return (
            '<button class="role-option" data-login="' +
            esc(r) +
            '"><span class="role-icon">' +
            initials(p.name) +
            "</span><span><strong>" +
            esc(p.name) +
            "</strong><small>" +
            esc(r) +
            "</small></span></button>"
          );
        })
        .join("") +
      "</div></div></main>";
  }
  function shell() {
    const visibleNav = roleNav(),
      p = account();
    if (
      !visibleNav.some((n) => {
        return n[0] === state.view;
      })
    )
      state.view = "dashboard";
    root.innerHTML =
      '<div class="shell"><aside class="sidebar" id="sidebar"><div class="side-brand"><div class="side-logo">SSU</div><div><strong>SORSU GatePass</strong><small>Campus security</small></div></div><nav class="nav-list" aria-label="Main navigation">' +
      visibleNav
        .map((n) => {
          return (
            '<button class="nav-item ' +
            (state.view === n[0] ? "active" : "") +
            '" data-view="' +
            n[0] +
            '"><span class="glyph" aria-hidden="true">' +
            n[2] +
            "</span>" +
            n[1] +
            "</button>"
          );
        })
        .join("") +
      '</nav><div class="side-foot">Sorsogon State University</div></aside><section class="main-area"><header class="topbar"><div class="top-left"><button class="menu-toggle" data-act="menu" aria-label="Open navigation" aria-expanded="false" aria-controls="sidebar">☰</button></div><div class="top-right"><button class="profile-chip" data-view="profile"><span class="avatar">' +
      initials(p.name) +
      "</span><span><strong>" +
      esc(p.name) +
      "</strong><small>" +
      esc(state.role) +
      '</small></span></button><button class="btn quiet small" data-act="logout">Sign out</button></div></header><main class="content" id="content"></main></section></div>';
    view();
  }
  function heading(t, d) {
    return '<div class="heading"><div><h2>' + t + "</h2>" + (d ? "<p>" + d + "</p>" : "") + "</div></div>";
  }
  function stat(label, val, icon, foot) {
    return (
      '<article class="stat"><div class="stat-top"><span>' +
      label +
      '</span><span class="stat-icon">' +
      icon +
      '</span></div><div class="stat-value">' +
      val +
      '</div><div class="stat-foot">' +
      foot +
      "</div></article>"
    );
  }
  function table(rows, heads) {
    const body = document.createElement("tbody");
    body.innerHTML = [].concat(rows).join("");
    Array.prototype.forEach.call(body.rows, (row) => {
      Array.prototype.forEach.call(row.cells, (cell, i) => {
        cell.setAttribute("data-label", heads[i] || "");
      });
    });
    return (
      '<div class="table-wrap"><table class="table"><thead><tr>' +
      heads
        .map((h) => {
          return "<th>" + h + "</th>";
        })
        .join("") +
      "</tr></thead>" +
      body.outerHTML +
      "</table></div>"
    );
  }
  function dashboard() {
    if (systemAdmin()) {
      const total = records().length;
      return (
        heading("System overview", "") +
        '<div class="grid stats">' +
        stat("Accounts", roles.length, "♙", "Sample profiles") +
        stat("Vehicle records", total, "▤", "Current records") +
        '</div><section class="card"><div class="card-head"><h3>Records</h3></div><button class="btn secondary" data-view="system">Manage system data</button></section>'
      );
    }
    const r = owner() ? myRecords() : records(),
      allLogs = owner() ? [] : logs(),
      l = allLogs.slice().reverse().slice(0, 5);
    const pending = r.filter((x) => {
      return x.status === "pending";
    }).length;
    const active = r.filter(isValid).length;
    const inside = r.filter((x) => {
      return x.gate === "inside";
    }).length;
    const todayEntries = allLogs.filter((x) => {
      return x.date === iso(0);
    }).length;
    const recent = owner()
      ? r.length
        ? appTable(r, true)
        : '<div class="empty"><strong>No vehicles registered</strong>Register a vehicle to start an application.</div>'
      : l.length
        ? '<div class="activity">' +
          l
            .map((x) => {
              return (
                '<div class="activity-row"><span class="dot"></span><div><strong>' +
                esc(x.action) +
                " recorded for " +
                esc(x.plate) +
                "</strong><small>" +
                esc(x.owner) +
                " • " +
                date(x.date) +
                " at " +
                esc(x.time) +
                " • " +
                esc(x.officer) +
                "</small></div></div>"
              );
            })
            .join("") +
          "</div>"
        : '<div class="empty"><strong>No access activity yet</strong>Verified transactions will appear here.</div>';
    const title = owner()
      ? "Welcome, " + esc(account().name.split(" ")[0])
      : admin()
        ? "Permit administration"
        : "Gate operations";
    const metrics = owner()
      ? stat("My vehicles", r.length, "▰", "Registered") +
        stat("Active permits", active, "✓", "Valid today") +
        stat("In review", pending, "◷", "Applications")
      : admin()
        ? stat("Applications", r.length, "▤", "All vehicles") +
          stat("Active permits", active, "✓", "Valid today") +
          stat("Pending", pending, "◷", "For review") +
          stat(
            "Expired",
            r.filter((x) => {
              return x.status === "approved" && x.expires < iso(0);
            }).length,
            "!",
            "Past expiry",
          )
        : stat("Valid permits", active, "✓", "Valid today") +
          stat("On campus", inside, "↗", "Current records") +
          stat("Today's gate events", todayEntries, "↔", "Entries and exits");
    const panelTitle = owner()
      ? "My vehicles and applications"
      : admin()
        ? "Applications awaiting review"
        : "Recent gate activity";
    const panelAction = owner() ? "applications" : admin() ? "applications" : "logs";
    const panelLink = owner() ? "My applications →" : admin() ? "Review applications →" : "All logs →";
    const panelContent = owner()
      ? r.length
        ? appTable(r, true)
        : '<div class="empty"><strong>No vehicles yet</strong>Register a vehicle to begin.</div>'
      : admin()
        ? appTable(
            r
              .filter((x) => {
                return x.status === "pending" || x.status === "correction";
              })
              .slice(0, 5),
            false,
          )
        : recent;
    return (
      heading(
        title,
        owner()
          ? "Your vehicles and permit status."
          : admin()
            ? "Review submitted vehicle applications."
            : "Check permits and record campus access.",
      ) +
      '<div class="grid stats">' +
      metrics +
      "</div>" +
      '<div class="grid dashboard-grid"><section class="card"><div class="card-head"><h3>' +
      panelTitle +
      '</h3><button class="link" data-view="' +
      panelAction +
      '">' +
      panelLink +
      "</button></div>" +
      panelContent +
      "</section>" +
      '<section class="card"><div class="card-head"><h3>' +
      (owner() ? "Permit expiry" : admin() ? "Expiring permits" : "Permit check") +
      "</h3></div>" +
      (state.role === "Security Personnel"
        ? '<p class="subtle">Search by permit number or plate before recording an entry or exit.</p><button class="btn primary" data-view="verify">Verify a permit</button>'
        : expiring(r)) +
      "</section></div>"
    );
  }
  function expiring(r) {
    const x = r.filter((v) => {
      return v.status === "approved" && v.expires <= iso(30);
    });
    if (!x.length) return '<div class="empty"><strong>None this month</strong></div>';
    return table(
      x.map((v) => {
        return (
          "<tr><td>" +
          esc(v.permit) +
          "</td><td>" +
          esc(v.owner) +
          "</td><td>" +
          esc(v.plate) +
          "</td><td>" +
          date(v.expires) +
          "</td><td>" +
          badge(permitState(v)) +
          "</td></tr>"
        );
      }),
      ["Permit", "Owner", "Plate", "Expires", "Status"],
    );
  }
  function registerPage() {
    if (!owner())
      return (
        heading("Vehicle registration", "") + '<div class="notice warn">This role cannot register a vehicle.</div>'
      );
    return (
      heading("Register a vehicle", "") +
      '<section class="card"><form id="vehicleForm"><div class="form-grid"><div class="field"><label for="ownerName">Owner</label><input id="ownerName" name="owner" value="' +
      esc(profileOwner(state.role)) +
      '" readonly></div><div class="field"><label for="affiliation">Campus role</label><input id="affiliation" name="affiliation" value="' +
      esc(state.role) +
      '" readonly></div><div class="field"><label for="plate">Plate number *</label><input id="plate" name="plate" required maxlength="12" placeholder="e.g. ABC 1234"></div><div class="field"><label for="make">Make and model *</label><input id="make" name="make" required maxlength="60" placeholder="e.g. Toyota Vios"></div><div class="field"><label for="color">Color *</label><input id="color" name="color" required maxlength="30" placeholder="e.g. White"></div><div class="field"><label for="docFile">Registration document *</label><input id="docFile" name="docFile" type="file" accept=".pdf,.jpg,.jpeg,.png" required><span class="help" id="fileName">PDF or image, up to 5 MB</span></div><div class="field"><label for="docExpiry">Document expiry *</label><input id="docExpiry" name="docExpiry" type="date" min="' +
      iso(0) +
      '" required></div></div><div class="form-actions"><button class="btn quiet" type="reset">Clear</button><button class="btn primary" type="submit">Submit</button></div></form></section>'
    );
  }
  function applications() {
    const base = owner() ? myRecords() : records(),
      r = base.filter((x) => {
        const h = (x.owner + " " + x.plate + " " + x.id + " " + x.status).toLowerCase();
        return (
          (!state.search || h.indexOf(state.search.toLowerCase()) >= 0) &&
          (state.filter === "all" || x.status === state.filter)
        );
      });
    return (
      heading(owner() ? "My applications" : "Permit applications", "") +
      '<section class="card"><div class="toolbar"><input class="search" id="search" placeholder="' +
      (owner() ? "Search my vehicles" : "Search owner or plate") +
      '" value="' +
      esc(state.search) +
      '"><select class="filter" id="statusFilter"><option value="all">All statuses</option>' +
      ["pending", "correction", "approved", "rejected", "revoked", "canceled"]
        .map((s) => {
          return (
            '<option value="' +
            s +
            '" ' +
            (state.filter === s ? "selected" : "") +
            ">" +
            s.charAt(0).toUpperCase() +
            s.slice(1) +
            "</option>"
          );
        })
        .join("") +
      "</select></div>" +
      appTable(r) +
      "</section>"
    );
  }
  function appTable(r, readOnly) {
    if (!r.length) return '<div class="empty"><strong>No applications yet</strong></div>';
    return table(
      r.map((x) => {
        const actions =
          admin() && !readOnly && (x.status === "pending" || x.status === "correction")
            ? '<div class="btn-row"><button class="btn success-btn small" data-act="approve" data-id="' +
              esc(x.id) +
              '">Approve</button><button class="btn secondary small" data-act="correction" data-id="' +
              esc(x.id) +
              '">Correction</button><button class="btn danger small" data-act="reject" data-id="' +
              esc(x.id) +
              '">Reject</button></div>'
            : admin() && !readOnly && x.status === "approved"
              ? '<button class="btn danger small" data-act="revoke" data-id="' + esc(x.id) + '">Revoke permit</button>'
              : owner() && !readOnly && (x.status === "pending" || x.status === "correction")
                ? '<button class="btn danger small" data-act="cancel-application" data-id="' +
                  esc(x.id) +
                  '">Cancel application</button>'
                : "";
        return (
          '<tr><td><span class="primary-text">' +
          esc(x.id) +
          " • " +
          esc(x.owner) +
          '</span><span class="secondary-text">' +
          esc(x.affiliation) +
          '</span></td><td><span class="primary-text">' +
          esc(x.plate) +
          '</span><span class="secondary-text">' +
          esc(x.make) +
          " • " +
          esc(x.color) +
          "</span></td><td>" +
          date(x.submitted) +
          "</td><td>" +
          date(x.docExpiry) +
          "</td><td>" +
          badge(x.status) +
          (x.status === "canceled"
            ? '<span class="secondary-text">Canceled ' + date(x.canceledOn) + "<br>Reason: " + esc(x.cancelReason) + "</span>"
            : "") +
          (x.permit
            ? '<span class="secondary-text">' +
              esc(x.permit) +
              "<br>" +
              (x.status === "revoked"
                ? "Revoked " + date(x.revokedOn) + "<br>Reason: " + esc(x.revokeReason)
                : "Valid through " + date(x.expires)) +
              "</span>"
            : "") +
          "</td>" +
          (readOnly ? "" : "<td>" + actions + "</td>") +
          "</tr>"
        );
      }),
      readOnly
        ? ["Application / Owner", "Vehicle", "Submitted", "Document expiry", "Status"]
        : ["Application / Owner", "Vehicle", "Submitted", "Document expiry", "Status", "Actions"],
    );
  }
  function verifyPage() {
    const v = state.verification;
    const r =
      v && v.id
        ? records().find((x) => {
            return x.id === v.id;
          })
        : null;
    const valid = !!(r && isValid(r));
    let result = "";
    if (v && !r) result = '<div class="notice warn">No matching vehicle or permit was found.</div>';
    if (r) {
      result =
        '<div class="result ' +
        (valid ? "valid" : "invalid") +
        '"><div class="result-head"><h3>Permit check ' +
        (valid ? "complete" : "failed") +
        "</h3>" +
        badge(permitState(r)) +
        "</div>" +
        '<div class="details"><div><small>Owner</small><strong>' +
        esc(r.owner) +
        "</strong></div><div><small>Vehicle / plate</small><strong>" +
        esc(r.make) +
        " / " +
        esc(r.plate) +
        "</strong></div><div><small>Permit</small><strong>" +
        esc(r.permit || "Not issued") +
        "</strong></div><div><small>Valid through</small><strong>" +
        date(r.expires) +
        "</strong></div><div><small>Document expiry</small><strong>" +
        date(r.docExpiry) +
        "</strong></div><div><small>Color</small><strong>" +
        esc(r.color) +
        "</strong></div><div><small>Application</small><strong>" +
        esc(r.status) +
        "</strong></div><div><small>Campus presence</small><strong>" +
        esc(r.gate) +
        "</strong></div></div>" +
        (r.status === "revoked"
          ? '<div class="notice warn"><strong>Revoked ' + date(r.revokedOn) + ":</strong> " + esc(r.revokeReason) + "</div>"
          : "") +
        '<div class="notice ' +
        (valid ? "success-note" : "warn") +
        '">' +
        (valid
          ? "Permit and registration document are within their validity dates. Compare the plate with the vehicle."
          : "Do not authorize entry based on this record. Check status, permit expiry, document expiry, and plate.") +
        "</div>" +
        (state.role === "Security Personnel" && (valid || r.gate === "inside")
          ? '<div class="btn-row"><button class="btn primary" data-act="entry" data-id="' +
            esc(r.id) +
            '" ' +
            (!valid || r.gate === "inside" ? "disabled" : "") +
            '>Record entry</button><button class="btn secondary" data-act="exit" data-id="' +
            esc(r.id) +
            '" ' +
            (r.gate !== "inside" ? "disabled" : "") +
            ">Record exit</button></div>"
          : "") +
        "</div>";
    }
    return (
      heading("Permit verification", "Check status, expiration, and vehicle details before recording access.") +
      '<section class="card"><div class="field"><label for="lookup">Permit code or plate number</label><div class="toolbar" style="margin:0"><input id="lookup" class="search" placeholder="e.g. SORSU-26-4108 or SRS 2184"><button class="btn primary" data-act="verify">Check permit</button></div></div>' +
      result +
      "</section>"
    );
  }
  function logsPage() {
    const q = state.search.toLowerCase(),
      r = logs()
        .slice()
        .reverse()
        .filter((x) => {
          const h = (x.owner + " " + x.plate + " " + x.action + " " + x.officer).toLowerCase();
          return (!q || h.indexOf(q) >= 0) && (state.filter === "all" || x.action.toLowerCase() === state.filter);
        });
    return (
      heading("Campus access logs", "Review vehicle entry and exit transactions.") +
      '<section class="card"><div class="toolbar"><input class="search" id="search" placeholder="Search plate, owner, or officer" value="' +
      esc(state.search) +
      '"><select class="filter" id="statusFilter"><option value="all">All transactions</option><option value="entry" ' +
      (state.filter === "entry" ? "selected" : "") +
      '>Entry</option><option value="exit" ' +
      (state.filter === "exit" ? "selected" : "") +
      '>Exit</option></select><button class="btn secondary" data-act="export-logs">Export CSV</button></div>' +
      logTable(r) +
      "</section>"
    );
  }
  function logTable(r) {
    if (!r.length)
      return '<div class="empty"><strong>No access records found</strong>Use Permit Verification to record a transaction.</div>';
    return table(
      r.map((x) => {
        return (
          "<tr><td>" +
          date(x.date) +
          '<span class="secondary-text">' +
          esc(x.time) +
          "</span></td><td>" +
          esc(x.action) +
          "</td><td>" +
          esc(x.plate) +
          "</td><td>" +
          esc(x.owner) +
          "</td><td>" +
          esc(x.permit) +
          "</td><td>" +
          esc(x.officer) +
          "</td></tr>"
        );
      }),
      ["Date and time", "Transaction", "Plate", "Owner", "Permit", "Security personnel"],
    );
  }
  function reports() {
    if (!admin())
      return (
        heading("Reports", "") +
        '<section class="card">Access is limited to the campus security administrator.</section>'
      );
    const r = records(),
      active = r.filter(isValid).length,
      pending = r.filter((x) => {
        return x.status === "pending";
      }).length,
      expired = r.filter((x) => {
        return x.status === "approved" && x.expires < iso(0);
      }).length;
    return (
      heading("Reports", "") +
      '<div class="grid stats">' +
      stat("Applications", r.length, "▤", "Total") +
      stat("Active permits", active, "✓", "Valid today") +
      stat("Pending", pending, "◷", "For review") +
      stat("Expired permits", expired, "!", "Past expiry") +
      '</div><section class="card"><div class="card-head"><h3>Vehicle records</h3><button class="btn secondary small" data-act="export-vehicles">Export CSV</button></div>' +
      appTable(r, true) +
      "</section>"
    );
  }
  function systemPage() {
    if (!systemAdmin())
      return heading("Records", "") + '<section class="card">Access is limited to the system administrator.</section>';
    return (
      heading("Records", "") +
      '<section class="card"><div class="card-head"><h3>Vehicle and access records</h3></div><p class="subtle">Records are stored on this device.</p><button class="btn danger" data-act="reset">Restore records</button></section>'
    );
  }
  function profilePage() {
    const p = account();
    const permissions = owner()
      ? ["Register a vehicle", "View personal applications", "Cancel pending applications"]
      : state.role === "Security Personnel"
        ? ["Verify permits", "Record entry and exit"]
        : admin()
          ? ["Review applications", "Issue, reject, or revoke permits", "View reports"]
          : ["View system overview", "Manage stored records"];
    return (
      heading("My profile", "") +
      '<div class="profile-layout"><section class="card profile-card"><div class="profile-avatar">' +
      initials(p.name) +
      "</div><h3>" +
      esc(p.name) +
      '</h3><span class="profile-role">' +
      esc(state.role) +
      '</span><dl class="profile-details"><div><dt>Account ID</dt><dd>' +
      esc(p.id) +
      "</dd></div><div><dt>Email</dt><dd>" +
      esc(p.email) +
      '</dd></div></dl></section><section class="card"><div class="card-head"><h3>Access</h3></div><ul class="access-list">' +
      permissions
        .map((x) => {
          return "<li>" + esc(x) + "</li>";
        })
        .join("") +
      "</ul></section></div>"
    );
  }
  function view() {
    const c = document.getElementById("content");
    if (!c) return;
    const pages = {
      dashboard: dashboard,
      register: registerPage,
      applications: applications,
      verify: verifyPage,
      logs: logsPage,
      reports: reports,
      system: systemPage,
      profile: profilePage,
    };
    c.innerHTML = (pages[state.view] || dashboard)();
    root.querySelectorAll(".nav-item").forEach((item) => {
      const current = item.dataset.view === state.view;
      item.classList.toggle("active", current);
      if (current) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
  }
  function render() {
    if (!state.role) {
      login();
      return;
    }
    shell();
  }
  function permitCode(list) {
    const used = new Set(list.concat(logs()).map((x) => x.permit));
    const prefix = "SORSU-" + String(new Date().getFullYear()).slice(-2) + "-";
    let next = 1000;
    while (used.has(prefix + next)) next += 1;
    return prefix + next;
  }
  function decide(id, status) {
    if (!admin()) {
      toast("Only the campus security administrator can review applications.", true);
      return;
    }
    const r = records(),
      x = r.find((v) => {
        return v.id === id;
      });
    if (!x) return;
    if (x.status !== "pending" && x.status !== "correction") return;
    if (status === "approved" && (!x.docExpiry || x.docExpiry < iso(0))) {
      toast("Cannot approve: the registration document has expired.", true);
      return;
    }
    if (status === "rejected" && !confirm("Reject application " + x.id + "?")) return;
    x.status = status;
    if (status === "approved") {
      x.permit = permitCode(r);
      x.expires = iso(90);
    }
    if (!save(r)) return;
    toast(
      status === "approved"
        ? "Application approved; permit issued."
        : status === "correction"
          ? "Correction requested."
          : "Application rejected.",
    );
    view();
  }
  function submit(form, confirmed) {
    const f = new FormData(form),
      r = records(),
      plate = String(f.get("plate")).trim().toUpperCase(),
      file = f.get("docFile");
    if (!file || !file.name) {
      toast("Select a registration document.", true);
      return;
    }
    if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) {
      toast("Choose a PDF, JPG, or PNG file.", true);
      return;
    }
    if (!key(plate) || !String(f.get("make")).trim() || !String(f.get("color")).trim()) {
      toast("Enter the plate number, make and model, and color.", true);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("Choose a file under 5 MB.", true);
      return;
    }
    if (r.some((x) => x.status !== "canceled" && key(x.plate) === key(plate))) {
      toast("That plate is already registered.", true);
      return;
    }
    if (!confirmed) {
      confirmSubmission(form, plate, file.name);
      return;
    }
    r.push({
      id: "V-" + (Math.max(1000, ...r.map((x) => Number(String(x.id).slice(2)) || 0)) + 1),
      owner: String(f.get("owner")).trim(),
      affiliation: String(f.get("affiliation")),
      plate: plate,
      make: String(f.get("make")).trim(),
      color: String(f.get("color")).trim(),
      doc: file.name,
      docExpiry: String(f.get("docExpiry")),
      status: "pending",
      submitted: iso(0),
      permit: "",
      expires: "",
      gate: "outside",
    });
    if (!save(r)) return;
    state.view = "applications";
    state.search = "";
    state.filter = "all";
    toast("Application submitted.");
    render();
  }
  const cancelReasons = [
    "Wrong vehicle information",
    "Wrong or outdated document",
    "I no longer need a permit",
    "I no longer use this vehicle",
    "Other",
  ];
  function canCancel(record) {
    return !!(
      owner() &&
      record &&
      record.owner === profileOwner(state.role) &&
      (record.status === "pending" || record.status === "correction")
    );
  }
  // Pop-up for canceling an application. A reason must be chosen.
  function confirmCancel(id) {
    const record = records().find((x) => x.id === id);
    if (!canCancel(record)) {
      toast("This application can no longer be canceled.", true);
      return;
    }
    const dialog = document.createElement("dialog");
    dialog.className = "confirm-dialog";
    dialog.setAttribute("aria-labelledby", "cancelTitle");
    dialog.innerHTML = `
      <form novalidate>
        <h3 id="cancelTitle">Cancel application</h3>
        <dl>
          <dt>Application</dt><dd>${esc(record.id)}</dd>
          <dt>Plate number</dt><dd>${esc(record.plate)}</dd>
        </dl>
        <fieldset class="reason-list" aria-describedby="cancelError">
          <legend>Why are you canceling? *</legend>
          ${cancelReasons
            .map((text) => `<label><input type="radio" name="reason" value="${esc(text)}"><span>${esc(text)}</span></label>`)
            .join("")}
        </fieldset>
        <div class="field" id="otherField" hidden>
          <label for="otherReason">Please state your reason *</label>
          <textarea id="otherReason" rows="2" maxlength="200"></textarea>
        </div>
        <p class="confirm-error" id="cancelError" role="alert"></p>
        <div class="form-actions">
          <button class="btn quiet" type="button">Keep application</button>
          <button class="btn danger" type="submit">Cancel application</button>
        </div>
      </form>`;
    const error = dialog.querySelector("#cancelError");
    const otherField = dialog.querySelector("#otherField");
    const other = dialog.querySelector("#otherReason");
    const chosen = () => dialog.querySelector('input[name="reason"]:checked');

    dialog.addEventListener("change", (e) => {
      if (e.target.name !== "reason") return;
      error.textContent = "";
      otherField.hidden = e.target.value !== "Other";
    });
    other.addEventListener("input", () => (error.textContent = ""));
    dialog.querySelector('button[type="button"]').addEventListener("click", () => dialog.close());
    dialog.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const option = chosen();
      if (!option) {
        error.textContent = "Select a reason before canceling your application.";
        dialog.querySelector('input[name="reason"]').focus();
        return;
      }
      let reason = option.value;
      if (reason === "Other") {
        if (other.value.trim().length < 5) {
          error.textContent = "State your reason in at least 5 characters.";
          other.focus();
          return;
        }
        reason = "Other: " + other.value.trim();
      }
      dialog.close();
      cancelApplication(id, reason);
    });
    dialog.addEventListener("close", () => dialog.remove());

    root.appendChild(dialog);
    dialog.showModal();
  }
  function cancelApplication(id, reason) {
    const list = records();
    const record = list.find((x) => x.id === id);
    if (!canCancel(record)) return;
    record.status = "canceled";
    record.canceledOn = iso(0);
    record.cancelReason = reason;
    if (!save(list)) return;
    view();
    toast("Application successfully canceled.");
  }
  // Pop-up for invalidating an issued permit. Needs a reason.
  function confirmRevoke(id) {
    if (!admin()) {
      toast("Only the campus security administrator can revoke permits.", true);
      return;
    }
    const record = records().find((x) => x.id === id);
    if (!record || record.status !== "approved") return;
    const dialog = document.createElement("dialog");
    dialog.className = "confirm-dialog";
    dialog.setAttribute("aria-labelledby", "revokeTitle");
    dialog.innerHTML = `
      <form novalidate>
        <h3 id="revokeTitle">Revoke permit</h3>
        <dl>
          <dt>Permit</dt><dd>${esc(record.permit)}</dd>
          <dt>Owner</dt><dd>${esc(record.owner)}</dd>
          <dt>Plate number</dt><dd>${esc(record.plate)}</dd>
        </dl>
        <div class="field">
          <label for="revokeReason">Reason *</label>
          <textarea id="revokeReason" rows="3" maxlength="200" aria-describedby="revokeError"></textarea>
        </div>
        <p class="confirm-error" id="revokeError" role="alert"></p>
        <div class="form-actions">
          <button class="btn quiet" type="button">Cancel</button>
          <button class="btn danger" type="submit">Revoke permit</button>
        </div>
      </form>`;
    const reason = dialog.querySelector("#revokeReason");
    const error = dialog.querySelector("#revokeError");

    reason.addEventListener("input", () => {
      error.textContent = "";
      reason.removeAttribute("aria-invalid");
    });
    dialog.querySelector('button[type="button"]').addEventListener("click", () => dialog.close());
    dialog.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const text = reason.value.trim();
      if (text.length < 5) {
        error.textContent = "Enter a reason of at least 5 characters.";
        reason.setAttribute("aria-invalid", "true");
        reason.focus();
        return;
      }
      dialog.close();
      revoke(id, text);
    });
    dialog.addEventListener("close", () => dialog.remove());

    root.appendChild(dialog);
    dialog.showModal();
    reason.focus();
  }
  function revoke(id, reason) {
    if (!admin()) return;
    const list = records();
    const record = list.find((x) => x.id === id);
    if (!record || record.status !== "approved") return;
    record.status = "revoked";
    record.revokedOn = iso(0);
    record.revokeReason = reason;
    if (!save(list)) return;
    toast("Permit " + record.permit + " revoked.");
    view();
  }
  // Pop-up shown after the form passes validation.
  function confirmSubmission(form, plate, fileName) {
    const f = new FormData(form);
    const dialog = document.createElement("dialog");
    dialog.className = "confirm-dialog";
    dialog.setAttribute("aria-labelledby", "confirmTitle");
    dialog.innerHTML = `
      <form novalidate>
        <h3 id="confirmTitle">Confirm registration</h3>
        <dl>
          <dt>Plate number</dt><dd>${esc(plate)}</dd>
          <dt>Make and model</dt><dd>${esc(f.get("make"))}</dd>
          <dt>Color</dt><dd>${esc(f.get("color"))}</dd>
          <dt>Document</dt><dd>${esc(fileName)}</dd>
          <dt>Document expiry</dt><dd>${date(f.get("docExpiry"))}</dd>
        </dl>
        <label class="confirm-check">
          <input type="checkbox" id="confirmBox" aria-describedby="confirmError">
          <span>I confirm that these details are correct and I want to submit this registration.</span>
        </label>
        <p class="confirm-error" id="confirmError" role="alert"></p>
        <div class="form-actions">
          <button class="btn quiet" type="button">Cancel</button>
          <button class="btn primary" type="submit">Confirm submission</button>
        </div>
      </form>`;
    const box = dialog.querySelector("#confirmBox");
    const error = dialog.querySelector("#confirmError");

    box.addEventListener("change", () => {
      error.textContent = "";
      box.removeAttribute("aria-invalid");
    });
    dialog.querySelector('button[type="button"]').addEventListener("click", () => dialog.close());
    dialog.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!box.checked) {
        error.textContent = "Check the box to confirm your registration.";
        box.setAttribute("aria-invalid", "true");
        box.focus();
        return;
      }
      dialog.close();
      submit(form, true);
    });
    // Closing by Cancel or Escape keeps the filled-in form as it was.
    dialog.addEventListener("close", () => dialog.remove());

    root.appendChild(dialog);
    dialog.showModal();
    box.focus();
  }
  function check() {
    const el = document.getElementById("lookup"),
      q = key(el && el.value);
    if (!q) {
      toast("Enter a permit code or plate number.", true);
      return;
    }
    const matches = records().filter((v) => (v.permit && key(v.permit) === q) || key(v.plate) === q);
    const x = matches.find((v) => v.status !== "canceled") || matches[0];
    state.verification = x ? { id: x.id } : { id: "" };
    view();
    if (x && isValid(x)) toast("Permit record found. Compare the plate with the vehicle.");
    else if (x) toast("Record found, but the permit is not valid.", true);
    else toast("No matching record found.", true);
  }
  function gate(id, action) {
    if (state.role !== "Security Personnel") {
      toast("Only Security Personnel can record gate activity.", true);
      return;
    }
    const r = records(),
      x = r.find((v) => {
        return v.id === id;
      });
    if (!x || (action === "Entry" && !isValid(x))) {
      toast("A valid permit and registration document are required for entry.", true);
      return;
    }
    if (action === "Entry" && x.gate === "inside") {
      toast("Vehicle is already marked on campus.", true);
      return;
    }
    if (action === "Exit" && x.gate !== "inside") {
      toast("Vehicle is not marked on campus.", true);
      return;
    }
    x.gate = action === "Entry" ? "inside" : "outside";
    if (!save(r)) return;
    const d = new Date(),
      l = logs();
    l.push({
      id: "L-" + Date.now(),
      owner: x.owner,
      plate: x.plate,
      permit: x.permit,
      action: action,
      officer: state.role,
      date: iso(0),
      time: d.toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" }),
    });
    if (!saveLogs(l)) return;
    state.view = "logs";
    state.verification = null;
    toast(action + " recorded.");
    render();
  }
  function csv(rows, name) {
    const txt = rows
        .map((row) => {
          return row
            .map((v) => {
              return (
                '"' +
                String(v == null ? "" : v)
                  .replace(/^[=+\-@]/, "'$&")
                  .replace(/"/g, '""') +
                '"'
              );
            })
            .join(",");
        })
        .join("\r\n"),
      a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv;charset=utf-8" }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
    toast("CSV downloaded.");
  }
  function exportLogs() {
    csv(
      [["Date", "Time", "Action", "Plate", "Owner", "Permit", "Officer"]].concat(
        logs().map((x) => {
          return [x.date, x.time, x.action, x.plate, x.owner, x.permit, x.officer];
        }),
      ),
      "campus-access-logs.csv",
    );
  }
  function exportVehicles() {
    csv(
      [["Application", "Owner", "Affiliation", "Plate", "Vehicle", "Status", "Permit", "Expiry", "Revoked on", "Revocation reason", "Canceled on", "Cancellation reason"]].concat(
        records().map((x) => {
          return [x.id, x.owner, x.affiliation, x.plate, x.make, x.status, x.permit, x.expires, x.revokedOn, x.revokeReason, x.canceledOn, x.cancelReason];
        }),
      ),
      "vehicle-registration-summary.csv",
    );
  }
  root.addEventListener("click", (e) => {
    const button = e.target.closest('[data-act="revoke"]');
    if (button) confirmRevoke(button.dataset.id);
    const cancel = e.target.closest('[data-act="cancel-application"]');
    if (cancel) confirmCancel(cancel.dataset.id);
  });
  root.addEventListener("click", (e) => {
    const t = e.target.closest("[data-view],[data-act],[data-login]");
    if (!t) return;
    if (t.dataset.login) {
      state.role = t.dataset.login;
      state.view = "dashboard";
      state.search = "";
      state.filter = "all";
      state.verification = null;
      sessionStorage.setItem(K.role, state.role);
      records();
      render();
      return;
    }
    if (t.dataset.view) {
      if (
        !roleNav().some((n) => {
          return n[0] === t.dataset.view;
        })
      ) {
        toast("That section is not available for this account.", true);
        return;
      }
      state.view = t.dataset.view;
      state.search = "";
      state.filter = "all";
      state.verification = null;
      view();
      const s = document.getElementById("sidebar");
      if (s) s.classList.remove("open");
      const menu = root.querySelector(".menu-toggle");
      if (menu) menu.setAttribute("aria-expanded", "false");
      return;
    }
    const a = t.dataset.act;
    if (a === "logout") {
      state.role = "";
      sessionStorage.removeItem(K.role);
      render();
    } else if (a === "menu") {
      const open = document.getElementById("sidebar").classList.toggle("open");
      t.setAttribute("aria-expanded", String(open));
    } else if (a === "approve" || a === "reject" || a === "correction") {
      decide(t.dataset.id, a === "approve" ? "approved" : a === "reject" ? "rejected" : "correction");
    } else if (a === "verify") {
      check();
    } else if (a === "entry" || a === "exit") {
      gate(t.dataset.id, a === "entry" ? "Entry" : "Exit");
    } else if (a === "export-logs") {
      if (state.role === "Security Personnel") exportLogs();
    } else if (a === "export-vehicles") {
      if (admin()) exportVehicles();
    } else if (a === "reset") {
      if (!systemAdmin()) {
        toast("Only the system administrator can restore records.", true);
        return;
      }
      if (confirm("Restore the original vehicle and access records? Saved changes will be removed.")) {
        if (!save(seed()) || !saveLogs([])) return;
        state.verification = null;
        toast("Records restored.");
        view();
      }
    }
  });
  root.addEventListener("submit", (e) => {
    if (e.target.id === "vehicleForm") {
      e.preventDefault();
      if (e.target.reportValidity()) submit(e.target);
    }
  });
  root.addEventListener("input", (e) => {
    if (e.target.id === "search") {
      state.search = e.target.value;
      const p = e.target.selectionStart;
      view();
      const n = document.getElementById("search");
      if (n) {
        n.focus();
        n.setSelectionRange(p, p);
      }
    }
  });
  root.addEventListener("change", (e) => {
    if (e.target.id === "statusFilter") {
      state.filter = e.target.value;
      view();
    }
    if (e.target.id === "docFile") {
      const f = e.target.files && e.target.files[0],
        label = document.getElementById("fileName");
      if (!label) return;
      if (f && f.size > 5 * 1024 * 1024) {
        e.target.value = "";
        label.textContent = "Choose a file under 5 MB";
        toast("Choose a file under 5 MB.", true);
      } else if (f) label.textContent = f.name;
    }
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.id === "lookup") check();
    const sidebar = document.getElementById("sidebar");
    if (e.key === "Escape" && sidebar && sidebar.classList.contains("open")) {
      sidebar.classList.remove("open");
      const menu = root.querySelector(".menu-toggle");
      menu.setAttribute("aria-expanded", "false");
      menu.focus();
    }
  });
  root.addEventListener("reset", (e) => {
    if (e.target.id === "vehicleForm") document.getElementById("fileName").textContent = "PDF or image, up to 5 MB";
  });
  render();
})();
