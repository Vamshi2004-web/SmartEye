<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>UniPortal</title>
  <link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet"/>
  <style>
    /* ══════════════════════════════════════════
       BASE RESET & VARS
    ══════════════════════════════════════════ */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #f1f3f6;
      --card: #ffffff;
      --border: #e2e5ea;
      --text: #111111;
      --muted: #717580;
      --dark: #1a1a1a;
      --input-bg: #f7f8fa;
      --sidebar-w: 240px;
      --accent: #4f46e5;
      --accent-light: #eef2ff;
      --shadow: 0 2px 16px rgba(0,0,0,0.07);
      --shadow-lg: 0 8px 40px rgba(0,0,0,0.11);
    }
    body { font-family: 'DM Sans', sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; overflow-x: hidden; }

    /* ══ ANIMATIONS ══ */
    @keyframes fadeUp   { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
    @keyframes fadeIn   { from { opacity:0; } to { opacity:1; } }
    @keyframes slideIn  { from { opacity:0; transform:translateX(-12px); } to { opacity:1; transform:translateX(0); } }

    /* ══════════════════════════════════════════
       SCREEN MANAGER
    ══════════════════════════════════════════ */
    .screen { display: none; }
    .screen.active { display: flex; }

    /* ══════════════════════════════════════════
       AUTH SCREENS  (role + login/signup)
    ══════════════════════════════════════════ */
    #screen-role,
    #screen-auth {
      min-height: 100vh;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;
      background: var(--bg);
      background-image:
        radial-gradient(circle at 18% 20%, rgba(200,210,255,0.18) 0%, transparent 50%),
        radial-gradient(circle at 82% 80%, rgba(220,200,255,0.13) 0%, transparent 50%);
    }

    /* Role picker */
    .role-header h1 { font-family:'Syne',sans-serif; font-size:30px; font-weight:800; color:var(--text); margin-bottom:8px; letter-spacing:-0.5px; text-align:center; animation:fadeUp 0.4s ease both; }
    .role-header p  { font-size:14px; color:var(--muted); margin-bottom:36px; text-align:center; animation:fadeUp 0.4s ease 0.05s both; }
    .role-cards     { display:flex; gap:22px; animation:fadeUp 0.4s ease 0.1s both; }
    .role-card {
      width:168px; background:var(--card); border:2px solid var(--border);
      border-radius:20px; padding:30px 20px 24px;
      display:flex; flex-direction:column; align-items:center; gap:14px;
      cursor:pointer; transition:border-color 0.2s, transform 0.2s, box-shadow 0.2s;
      box-shadow:var(--shadow);
    }
    .role-card:hover { border-color:var(--dark); transform:translateY(-4px); box-shadow:var(--shadow-lg); }
    .role-icon { width:58px; height:58px; border-radius:15px; background:#f0f1f4; display:flex; align-items:center; justify-content:center; }
    .role-icon svg { width:28px; height:28px; color:var(--dark); }
    .role-card span { font-family:'Syne',sans-serif; font-size:15px; font-weight:700; }
    .role-card small { font-size:12px; color:var(--muted); text-align:center; line-height:1.4; margin-top:-6px; }

    /* Auth form */
    #screen-auth { animation:fadeUp 0.38s ease both; }
    .auth-wrap    { width:100%; max-width:460px; display:flex; flex-direction:column; align-items:center; }
    .auth-topbar  { display:flex; align-items:center; justify-content:space-between; width:100%; margin-bottom:18px; }
    .back-btn     { display:flex; align-items:center; gap:5px; background:none; border:none; cursor:pointer; font-family:'DM Sans',sans-serif; font-size:13px; font-weight:500; color:var(--muted); transition:color 0.15s; }
    .back-btn:hover { color:var(--text); }
    .back-btn svg { width:15px; height:15px; }
    .role-badge   { display:inline-flex; align-items:center; gap:6px; background:var(--dark); color:#fff; font-size:11.5px; font-weight:700; font-family:'Syne',sans-serif; letter-spacing:0.05em; text-transform:uppercase; padding:5px 13px; border-radius:20px; }
    .role-badge svg { width:13px; height:13px; }

    .tab-toggle { display:flex; background:#e8eaed; border-radius:12px; padding:4px; gap:4px; margin-bottom:28px; width:100%; }
    .tab-btn    { flex:1; padding:9px 0; border:none; border-radius:9px; background:transparent; font-family:'DM Sans',sans-serif; font-size:14px; font-weight:500; color:var(--muted); cursor:pointer; display:flex; align-items:center; justify-content:center; gap:7px; transition:background 0.18s,color 0.18s,box-shadow 0.18s; }
    .tab-btn svg    { width:14px; height:14px; }
    .tab-btn.active { background:var(--card); color:var(--text); box-shadow:0 2px 10px rgba(0,0,0,0.08); font-weight:600; }

    .auth-card { background:var(--card); border-radius:22px; box-shadow:var(--shadow-lg); padding:32px 28px 28px; width:100%; border:1px solid var(--border); }

    .panel         { display:none; }
    .panel.active  { display:block; animation:fadeIn 0.25s ease both; }

    .field         { margin-bottom:16px; }
    .field label   { display:block; font-size:13px; font-weight:500; margin-bottom:6px; }
    .field-row     { display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; }
    .field-row label { margin-bottom:0; }
    .forgot        { font-size:12px; color:var(--muted); text-decoration:none; font-weight:500; transition:color 0.15s; }
    .forgot:hover  { color:var(--text); }
    .input-wrap    { position:relative; }

    input[type="email"],
    input[type="password"],
    input[type="text"] {
      width:100%; background:var(--input-bg); border:1.5px solid var(--border);
      border-radius:10px; padding:11px 14px; font-family:'DM Sans',sans-serif;
      font-size:14px; color:var(--text); outline:none;
      transition:border-color 0.18s, box-shadow 0.18s;
    }
    input::placeholder { color:#b8bbc4; }
    input:focus    { border-color:#adb0b8; box-shadow:0 0 0 3px rgba(0,0,0,0.06); }

    .eye-btn       { position:absolute; right:12px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--muted); display:flex; align-items:center; }
    .eye-btn svg   { width:17px; height:17px; }

    .btn-primary   { width:100%; background:var(--dark); color:#fff; border:none; border-radius:11px; padding:13px; font-family:'Syne',sans-serif; font-size:15px; font-weight:600; cursor:pointer; margin-top:4px; transition:opacity 0.18s,transform 0.18s; }
    .btn-primary:hover { opacity:0.87; transform:translateY(-1px); }

    .or-divider    { display:flex; align-items:center; gap:10px; margin:18px 0; color:var(--muted); font-size:11.5px; font-weight:500; letter-spacing:0.06em; }
    .or-divider::before,.or-divider::after { content:''; flex:1; height:1px; background:var(--border); }

    .btn-social    { width:100%; display:flex; align-items:center; justify-content:center; gap:10px; background:transparent; border:1.5px solid var(--border); border-radius:10px; padding:10px 14px; font-family:'DM Sans',sans-serif; font-size:13.5px; font-weight:500; color:var(--text); cursor:pointer; margin-bottom:9px; transition:background 0.15s,transform 0.15s; }
    .btn-social:hover { background:#f4f5f7; transform:translateY(-1px); }
    .btn-social svg { width:18px; height:18px; flex-shrink:0; }

    .checkbox-row  { display:flex; align-items:flex-start; gap:9px; margin-top:14px; }
    .checkbox-row input { width:15px; height:15px; margin-top:2px; flex-shrink:0; accent-color:var(--dark); cursor:pointer; }
    .checkbox-row label { font-size:12px; color:var(--muted); line-height:1.5; cursor:pointer; }

    .footer-link   { text-align:center; margin-top:20px; font-size:13px; color:var(--muted); }
    .footer-link a { color:var(--text); font-weight:600; text-decoration:none; border-bottom:1.5px solid var(--text); padding-bottom:1px; cursor:pointer; }

    /* ══════════════════════════════════════════
       APP SHELL  (sidebar + main)
    ══════════════════════════════════════════ */
    #screen-app { min-height:100vh; width:100%; flex-direction:row; }

    /* SIDEBAR */
    .sidebar {
      width: var(--sidebar-w); min-height:100vh;
      background:var(--dark); color:#fff;
      display:flex; flex-direction:column;
      padding:0; position:fixed; left:0; top:0; bottom:0;
      z-index:100; transition:transform 0.25s;
    }
    .sidebar-logo {
      display:flex; align-items:center; gap:10px;
      padding:22px 20px 18px;
      border-bottom:1px solid rgba(255,255,255,0.08);
    }
    .sidebar-logo .logo-icon { width:34px; height:34px; background:var(--accent); border-radius:9px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .sidebar-logo .logo-icon svg { width:18px; height:18px; color:#fff; }
    .sidebar-logo span { font-family:'Syne',sans-serif; font-size:16px; font-weight:800; letter-spacing:-0.3px; }

    .sidebar-user {
      display:flex; align-items:center; gap:10px;
      padding:16px 20px; border-bottom:1px solid rgba(255,255,255,0.08);
    }
    .avatar { width:36px; height:36px; border-radius:50%; background:var(--accent); display:flex; align-items:center; justify-content:center; font-family:'Syne',sans-serif; font-size:14px; font-weight:700; flex-shrink:0; }
    .sidebar-user-info { overflow:hidden; }
    .sidebar-user-info .uname { font-size:13px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sidebar-user-info .urole { font-size:11px; color:rgba(255,255,255,0.45); text-transform:capitalize; }

    .sidebar-nav { flex:1; padding:12px 10px; overflow-y:auto; }
    .nav-section-label { font-size:10px; font-weight:700; letter-spacing:0.1em; text-transform:uppercase; color:rgba(255,255,255,0.3); padding:10px 10px 4px; }
    .nav-item {
      display:flex; align-items:center; gap:10px;
      padding:10px 12px; border-radius:10px; cursor:pointer;
      font-size:13.5px; font-weight:500; color:rgba(255,255,255,0.65);
      transition:background 0.15s, color 0.15s; margin-bottom:2px;
    }
    .nav-item svg  { width:17px; height:17px; flex-shrink:0; }
    .nav-item:hover { background:rgba(255,255,255,0.07); color:#fff; }
    .nav-item.active { background:rgba(255,255,255,0.12); color:#fff; font-weight:600; }
    .nav-badge { margin-left:auto; background:var(--accent); color:#fff; font-size:10px; font-weight:700; padding:2px 7px; border-radius:20px; }

    .sidebar-bottom { padding:14px 10px; border-top:1px solid rgba(255,255,255,0.08); }

    /* MAIN CONTENT */
    .main { margin-left:var(--sidebar-w); flex:1; display:flex; flex-direction:column; min-height:100vh; }

    /* Topbar */
    .topbar {
      background:var(--card); border-bottom:1px solid var(--border);
      padding:14px 28px; display:flex; align-items:center; justify-content:space-between;
      position:sticky; top:0; z-index:50;
    }
    .topbar-title { font-family:'Syne',sans-serif; font-size:18px; font-weight:700; }
    .topbar-right  { display:flex; align-items:center; gap:12px; }
    .icon-btn      { width:36px; height:36px; border-radius:9px; border:1.5px solid var(--border); background:transparent; cursor:pointer; display:flex; align-items:center; justify-content:center; color:var(--muted); transition:background 0.15s; position:relative; }
    .icon-btn:hover { background:var(--bg); }
    .icon-btn svg  { width:16px; height:16px; }
    .notif-dot     { position:absolute; top:7px; right:7px; width:7px; height:7px; border-radius:50%; background:#ef4444; border:1.5px solid #fff; }

    /* Page content areas */
    .page-content  { padding:28px; flex:1; }
    .page          { display:none; animation:fadeIn 0.22s ease both; }
    .page.active   { display:block; }

    /* ── Cards / widgets ── */
    .section-title { font-family:'Syne',sans-serif; font-size:16px; font-weight:700; margin-bottom:16px; }
    .grid-2 { display:grid; grid-template-columns:repeat(2,1fr); gap:16px; }
    .grid-3 { display:grid; grid-template-columns:repeat(3,1fr); gap:16px; }
    .grid-4 { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; }

    .widget {
      background:var(--card); border-radius:16px; padding:20px 22px;
      border:1px solid var(--border); box-shadow:var(--shadow);
    }
    .widget-icon { width:42px; height:42px; border-radius:11px; display:flex; align-items:center; justify-content:center; margin-bottom:14px; }
    .widget-icon svg { width:20px; height:20px; }
    .widget-val  { font-family:'Syne',sans-serif; font-size:26px; font-weight:800; line-height:1; margin-bottom:4px; }
    .widget-label{ font-size:12.5px; color:var(--muted); }
    .widget-trend{ font-size:11.5px; font-weight:600; margin-top:8px; }
    .up   { color:#22c55e; }
    .down { color:#ef4444; }

    .bg-indigo  { background:#eef2ff; color:#4f46e5; }
    .bg-emerald { background:#ecfdf5; color:#10b981; }
    .bg-amber   { background:#fffbeb; color:#f59e0b; }
    .bg-rose    { background:#fff1f2; color:#f43f5e; }
    .bg-sky     { background:#f0f9ff; color:#0ea5e9; }
    .bg-violet  { background:#f5f3ff; color:#8b5cf6; }

    /* List cards */
    .list-card { background:var(--card); border-radius:16px; border:1px solid var(--border); box-shadow:var(--shadow); overflow:hidden; }
    .list-card-header { padding:16px 20px; border-bottom:1px solid var(--border); display:flex; align-items:center; justify-content:space-between; }
    .list-card-header h3 { font-family:'Syne',sans-serif; font-size:14px; font-weight:700; }
    .list-row { padding:13px 20px; border-bottom:1px solid var(--border); display:flex; align-items:center; gap:14px; transition:background 0.12s; }
    .list-row:last-child { border-bottom:none; }
    .list-row:hover { background:#fafafa; }
    .list-avatar { width:34px; height:34px; border-radius:9px; display:flex; align-items:center; justify-content:center; font-family:'Syne',sans-serif; font-size:13px; font-weight:700; flex-shrink:0; }
    .list-info   { flex:1; overflow:hidden; }
    .list-name   { font-size:13.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .list-sub    { font-size:12px; color:var(--muted); }
    .list-meta   { font-size:12px; color:var(--muted); white-space:nowrap; }
    .badge       { display:inline-flex; padding:3px 10px; border-radius:20px; font-size:11.5px; font-weight:600; }

    /* ── DASHBOARD ── */
    .welcome-banner {
      background:var(--dark); color:#fff; border-radius:18px;
      padding:24px 28px; margin-bottom:24px; display:flex; align-items:center; justify-content:space-between;
      background-image: radial-gradient(circle at 90% 50%, rgba(79,70,229,0.4) 0%, transparent 60%);
    }
    .welcome-banner h2 { font-family:'Syne',sans-serif; font-size:22px; font-weight:800; margin-bottom:4px; }
    .welcome-banner p  { font-size:13.5px; color:rgba(255,255,255,0.6); }
    .banner-icon       { width:64px; height:64px; background:rgba(255,255,255,0.1); border-radius:16px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .banner-icon svg   { width:30px; height:30px; color:#fff; }

    /* ── COURSES ── */
    .course-card { background:var(--card); border-radius:16px; border:1px solid var(--border); box-shadow:var(--shadow); overflow:hidden; }
    .course-top  { height:90px; display:flex; align-items:center; justify-content:center; }
    .course-body { padding:16px; }
    .course-body h4 { font-family:'Syne',sans-serif; font-size:14px; font-weight:700; margin-bottom:4px; }
    .course-body p  { font-size:12px; color:var(--muted); margin-bottom:12px; line-height:1.5; }
    .progress-bar   { height:5px; background:#e8eaed; border-radius:3px; overflow:hidden; margin-bottom:6px; }
    .progress-fill  { height:100%; border-radius:3px; background:var(--accent); }
    .course-meta    { display:flex; align-items:center; justify-content:space-between; font-size:11.5px; color:var(--muted); }

    /* ── ANNOUNCEMENTS ── */
    .announce-card { background:var(--card); border-radius:16px; border:1px solid var(--border); box-shadow:var(--shadow); padding:20px; margin-bottom:14px; display:flex; gap:16px; }
    .announce-dot  { width:10px; height:10px; border-radius:50%; flex-shrink:0; margin-top:5px; }
    .announce-body h4 { font-family:'Syne',sans-serif; font-size:14px; font-weight:700; margin-bottom:4px; }
    .announce-body p  { font-size:13px; color:var(--muted); line-height:1.6; }
    .announce-body .announce-date { font-size:11.5px; color:var(--muted); margin-top:8px; }

    /* ── PROFILE ── */
    .profile-hero { background:var(--card); border-radius:18px; border:1px solid var(--border); padding:28px; margin-bottom:20px; display:flex; align-items:center; gap:22px; }
    .profile-avatar { width:72px; height:72px; border-radius:50%; background:var(--accent); display:flex; align-items:center; justify-content:center; font-family:'Syne',sans-serif; font-size:26px; font-weight:800; color:#fff; flex-shrink:0; }
    .profile-info h2 { font-family:'Syne',sans-serif; font-size:20px; font-weight:800; margin-bottom:4px; }
    .profile-info p  { font-size:13px; color:var(--muted); }
    .profile-form .field-group { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px; }
    .save-btn { background:var(--accent); color:#fff; border:none; border-radius:10px; padding:11px 24px; font-family:'Syne',sans-serif; font-size:14px; font-weight:600; cursor:pointer; transition:opacity 0.15s; }
    .save-btn:hover { opacity:0.88; }

    /* ── SETTINGS ── */
    .settings-section { background:var(--card); border-radius:16px; border:1px solid var(--border); margin-bottom:18px; overflow:hidden; }
    .settings-row { display:flex; align-items:center; justify-content:space-between; padding:16px 20px; border-bottom:1px solid var(--border); }
    .settings-row:last-child { border-bottom:none; }
    .settings-row-left h4 { font-size:14px; font-weight:600; margin-bottom:2px; }
    .settings-row-left p  { font-size:12px; color:var(--muted); }
    .toggle { position:relative; width:42px; height:24px; flex-shrink:0; }
    .toggle input { opacity:0; width:0; height:0; }
    .toggle-slider { position:absolute; inset:0; background:#d1d5db; border-radius:12px; cursor:pointer; transition:background 0.2s; }
    .toggle-slider::before { content:''; position:absolute; width:18px; height:18px; left:3px; top:3px; background:#fff; border-radius:50%; transition:transform 0.2s; }
    .toggle input:checked + .toggle-slider { background:var(--accent); }
    .toggle input:checked + .toggle-slider::before { transform:translateX(18px); }

    /* ── REPORTS ── */
    .report-chart { background:var(--card); border-radius:16px; border:1px solid var(--border); padding:20px; }
    .chart-bars   { display:flex; align-items:flex-end; gap:10px; height:120px; margin-top:16px; }
    .bar-wrap     { flex:1; display:flex; flex-direction:column; align-items:center; gap:6px; }
    .bar          { width:100%; border-radius:5px 5px 0 0; background:var(--accent); opacity:0.75; transition:opacity 0.15s; }
    .bar:hover    { opacity:1; }
    .bar-label    { font-size:11px; color:var(--muted); }


    /* ══════════════════════════════════════════
       REGISTRATION PAGE
    ══════════════════════════════════════════ */
    .reg-header {
      background:var(--card); border-radius:18px; border:1px solid var(--border);
      padding:28px 32px; margin-bottom:24px;
      display:flex; align-items:center; justify-content:space-between;
      background-image: radial-gradient(circle at 95% 50%, rgba(79,70,229,0.08) 0%, transparent 60%);
    }
    .reg-header-left h2 { font-family:'Syne',sans-serif; font-size:20px; font-weight:800; margin-bottom:4px; }
    .reg-header-left p  { font-size:13px; color:var(--muted); }
    .reg-ref { font-family:'Syne',sans-serif; font-size:12px; font-weight:700; color:var(--muted); letter-spacing:0.05em; }
    .reg-section { background:var(--card); border-radius:16px; border:1px solid var(--border); box-shadow:var(--shadow); margin-bottom:20px; overflow:hidden; }
    .reg-section-header { background:linear-gradient(90deg,#f59e0b,#fbbf24); padding:11px 20px; display:flex; align-items:center; gap:8px; }
    .reg-section-header span { font-family:'Syne',sans-serif; font-size:13px; font-weight:700; color:#fff; }
    .reg-section-body { padding:22px 24px; }
    .reg-grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:16px; }
    .reg-grid-3 { display:grid; grid-template-columns:1fr 1fr 1fr; gap:14px; margin-bottom:16px; }
    .reg-field label { display:block; font-size:12.5px; font-weight:600; color:var(--text); margin-bottom:6px; }
    .reg-field input,.reg-field select,.reg-field textarea {
      width:100%; background:var(--input-bg); border:1.5px solid var(--border); border-radius:9px;
      padding:10px 13px; font-family:'DM Sans',sans-serif; font-size:13.5px; color:var(--text); outline:none;
      transition:border-color 0.18s, box-shadow 0.18s;
    }
    .reg-field select { appearance:none; background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23717580' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E"); background-repeat:no-repeat; background-position:right 12px center; }
    .reg-field textarea { resize:vertical; min-height:70px; }
    .reg-field input:focus,.reg-field select:focus,.reg-field textarea:focus { border-color:#adb0b8; box-shadow:0 0 0 3px rgba(0,0,0,0.05); }
    .reg-field input::placeholder,.reg-field textarea::placeholder { color:#b8bbc4; }
    .reg-gender-row { display:flex; gap:20px; align-items:center; margin-top:4px; }
    .reg-radio { display:flex; align-items:center; gap:6px; cursor:pointer; font-size:13.5px; }
    .reg-radio input { width:15px; height:15px; accent-color:var(--accent); }
    .subject-list { display:flex; flex-direction:column; gap:10px; }
    .subject-row { display:grid; grid-template-columns:1fr 1fr 1fr auto; gap:10px; align-items:end; }
    .add-subject-btn { display:inline-flex; align-items:center; gap:6px; background:#eef2ff; color:var(--accent); border:1.5px dashed var(--accent); border-radius:9px; padding:9px 16px; font-size:13px; font-weight:600; cursor:pointer; margin-top:12px; transition:background 0.15s; }
    .add-subject-btn:hover { background:#e0e7ff; }
    .remove-subject-btn { width:32px; height:32px; border-radius:8px; border:1.5px solid #fee2e2; background:#fff1f2; color:#f43f5e; cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .remove-subject-btn svg { width:14px; height:14px; }
    .reg-terms { display:flex; align-items:flex-start; gap:10px; margin-bottom:20px; }
    .reg-terms input { width:15px; height:15px; margin-top:2px; accent-color:var(--accent); flex-shrink:0; }
    .reg-terms label { font-size:13px; color:var(--muted); line-height:1.5; }
    .reg-terms a { color:var(--accent); text-decoration:none; font-weight:600; }
    .reg-signature-box { width:200px; height:70px; border:2px dashed var(--border); border-radius:10px; background:var(--input-bg); display:flex; align-items:center; justify-content:center; color:var(--muted); font-size:12px; cursor:pointer; }
    .reg-photo-box { width:110px; height:110px; border:2px dashed var(--border); border-radius:14px; background:var(--input-bg); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; color:var(--muted); font-size:11px; cursor:pointer; }
    .reg-photo-box svg { width:24px; height:24px; }
    .reg-submit-bar { display:flex; align-items:center; justify-content:space-between; background:var(--card); border-radius:16px; border:1px solid var(--border); padding:20px 24px; gap:16px; }
    .btn-reg-submit { background:var(--dark); color:#fff; border:none; border-radius:11px; padding:13px 36px; font-family:'Syne',sans-serif; font-size:15px; font-weight:700; cursor:pointer; transition:opacity 0.15s; }
    .btn-reg-submit:hover { opacity:0.88; }
    .btn-reg-reset { background:transparent; color:var(--muted); border:1.5px solid var(--border); border-radius:11px; padding:12px 24px; font-family:'DM Sans',sans-serif; font-size:14px; font-weight:500; cursor:pointer; }
    .reg-cta-btn { display:inline-flex; align-items:center; gap:7px; background:#fff; color:var(--dark); border:none; border-radius:10px; padding:10px 20px; font-family:'Syne',sans-serif; font-size:13px; font-weight:700; cursor:pointer; margin-top:14px; }
    .reg-cta-btn svg { width:15px; height:15px; }
    @media(max-width:768px) { .reg-grid-2,.reg-grid-3 { grid-template-columns:1fr; } .subject-row { grid-template-columns:1fr 1fr; } }

    /* ══ TOAST ══ */
    #toast {
      position:fixed; bottom:28px; left:50%;
      transform:translateX(-50%) translateY(20px);
      background:#1a1a1a; color:#fff; padding:11px 22px;
      border-radius:10px; font-size:13.5px; opacity:0;
      transition:opacity 0.25s, transform 0.25s;
      pointer-events:none; z-index:9999; white-space:nowrap;
    }

    /* ══ RESPONSIVE ══ */
    @media(max-width:900px) {
      .grid-4 { grid-template-columns:repeat(2,1fr); }
      .grid-3 { grid-template-columns:repeat(2,1fr); }
    }
    @media(max-width:640px) {
      .sidebar { transform:translateX(-100%); }
      .sidebar.open { transform:translateX(0); }
      .main { margin-left:0; }
      .grid-2,.grid-3,.grid-4 { grid-template-columns:1fr; }
      .profile-form .field-group { grid-template-columns:1fr; }
      .role-cards { gap:14px; }
      .role-card  { width:145px; }
    }
  </style>
</head>
<body>

<!-- ══════════════════════════════════════════
     SCREEN 1 — ROLE PICKER
══════════════════════════════════════════ -->
<div id="screen-role" class="screen active">
  <div class="role-header">
    <h1>Welcome to UniPortal 🎓</h1>
    <p>Select your role to continue</p>
  </div>
  <div class="role-cards">
    <div class="role-card" onclick="selectRole('Faculty')">
      <div class="role-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
          <path d="M6 12v5c3.33 2 8.67 2 12 0v-5"/>
        </svg>
      </div>
      <span>Faculty</span>
      <small>Educators & staff</small>
    </div>
    <div class="role-card" onclick="selectRole('Student')">
      <div class="role-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M12 2a5 5 0 1 1 0 10A5 5 0 0 1 12 2z"/>
          <path d="M2 20c0-4 4-7 10-7s10 3 10 7"/>
        </svg>
      </div>
      <span>Student</span>
      <small>Learners & members</small>
    </div>
  </div>
</div>

<!-- ══════════════════════════════════════════
     SCREEN 2 — AUTH (LOGIN / SIGNUP)
══════════════════════════════════════════ -->
<div id="screen-auth" class="screen">
  <div class="auth-wrap">
    <div class="auth-topbar">
      <button class="back-btn" onclick="showScreen('screen-role')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        Back
      </button>
      <div class="role-badge">
        <svg id="badge-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"></svg>
        <span id="role-badge-text"></span>
      </div>
    </div>

    <div class="tab-toggle">
      <button class="tab-btn active" id="tab-login" onclick="switchPanel('login')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
        Login
      </button>
      <button class="tab-btn" id="tab-signup" onclick="switchPanel('signup')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
        Sign Up
      </button>
    </div>

    <div class="auth-card">
      <!-- LOGIN -->
      <div class="panel active" id="panel-login">
        <form onsubmit="handleLogin(event)">
          <div class="field">
            <label>Email address</label>
            <input type="email" id="login-email" placeholder="Enter your email address" required/>
          </div>
          <div class="field">
            <div class="field-row">
              <label>Password</label>
              <a href="#" class="forgot">Forgot password?</a>
            </div>
            <div class="input-wrap">
              <input type="password" id="login-pass" placeholder="Enter your password" required/>
              <button type="button" class="eye-btn" onclick="togglePass('login-pass',this)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>
          <button type="submit" class="btn-primary">Log In</button>
        </form>
        <div class="or-divider">OR</div>
        <button class="btn-social" onclick="socialAuth('Google')">
          <svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.5 6.5 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.5 15.1 18.9 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.5 6.5 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.3 26.7 36 24 36c-5.2 0-9.7-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.6l6.2 5.2C36.9 36.9 44 31 44 24c0-1.3-.1-2.7-.4-3.9z"/></svg>
          Continue with Google
        </button>
        <button class="btn-social" onclick="socialAuth('Apple')">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
          Continue with Apple
        </button>
        <p class="footer-link">No account? <a onclick="switchPanel('signup')">Sign up</a></p>
      </div>

      <!-- SIGN UP -->
      <div class="panel" id="panel-signup">
        <button class="btn-social" onclick="socialAuth('Google')">
          <svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.5 6.5 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.5 15.1 18.9 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.5 6.5 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.3 26.7 36 24 36c-5.2 0-9.7-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.6l6.2 5.2C36.9 36.9 44 31 44 24c0-1.3-.1-2.7-.4-3.9z"/></svg>
          Continue with Google
        </button>
        <button class="btn-social" onclick="socialAuth('Apple')">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
          Continue with Apple
        </button>
        <div class="or-divider">OR</div>
        <form onsubmit="handleSignup(event)">
          <div class="field">
            <label>Email address</label>
            <input type="email" id="signup-email" placeholder="Enter your email address" required/>
          </div>
          <div class="field">
            <label>Password</label>
            <div class="input-wrap">
              <input type="password" id="signup-pass" placeholder="Create a password" required/>
              <button type="button" class="eye-btn" onclick="togglePass('signup-pass',this)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>
          <button type="submit" class="btn-primary">Create an account</button>
          <div class="checkbox-row">
            <input type="checkbox" id="newsletter"/>
            <label for="newsletter">Keep me updated with news, research findings and event updates.</label>
          </div>
        </form>
        <p class="footer-link">Already have an account? <a onclick="switchPanel('login')">Login</a></p>
      </div>
    </div>
  </div>
</div>

<!-- ══════════════════════════════════════════
     SCREEN 3 — APP (Sidebar + Pages)
══════════════════════════════════════════ -->
<div id="screen-app" class="screen">

  <!-- SIDEBAR -->
  <nav class="sidebar" id="sidebar">
    <div class="sidebar-logo">
      <div class="logo-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3.33 2 8.67 2 12 0v-5"/></svg>
      </div>
      <span>UniPortal</span>
    </div>

    <div class="sidebar-user">
      <div class="avatar" id="sb-avatar">U</div>
      <div class="sidebar-user-info">
        <div class="uname" id="sb-name">User</div>
        <div class="urole" id="sb-role">role</div>
      </div>
    </div>

    <div class="sidebar-nav">
      <div class="nav-section-label">Main</div>
      <div class="nav-item active" onclick="navTo('dashboard',this)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
        Dashboard
      </div>
      <div class="nav-item" onclick="navTo('courses',this)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
        Courses
      </div>
      <div class="nav-item" onclick="navTo('announcements',this)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        Announcements
        <span class="nav-badge">3</span>
      </div>

      <div class="nav-section-label" style="margin-top:8px;">Analytics</div>
      <div class="nav-item" onclick="navTo('reports',this)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
        Reports
      </div>

      <div class="nav-item" onclick="navTo('registration',this)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
        Registration
      </div>

      <div class="nav-section-label" style="margin-top:8px;">Account</div>
      <div class="nav-item" onclick="navTo('profile',this)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        Profile
      </div>
      <div class="nav-item" onclick="navTo('settings',this)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        Settings
      </div>
    </div>

    <div class="sidebar-bottom">
      <div class="nav-item" onclick="handleLogout()" style="color:rgba(255,100,100,0.8)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        Logout
      </div>
    </div>
  </nav>

  <!-- MAIN -->
  <div class="main">
    <div class="topbar">
      <span class="topbar-title" id="topbar-title">Dashboard</span>
      <div class="topbar-right">
        <button class="icon-btn" onclick="showToast('No new messages')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </button>
        <button class="icon-btn" onclick="navTo('announcements', document.querySelector('[onclick*=announcements]'))">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <span class="notif-dot"></span>
        </button>
        <div class="avatar" id="topbar-avatar" style="width:34px;height:34px;font-size:13px;cursor:pointer" onclick="navTo('profile',null)">U</div>
      </div>
    </div>

    <div class="page-content">

      <!-- ── DASHBOARD PAGE ── -->
      <div class="page active" id="page-dashboard">
        <div class="welcome-banner">
          <div>
            <h2 id="welcome-msg">Welcome back! 👋</h2>
            <p>Here's what's happening today.</p>
          </div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
            <div class="banner-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3.33 2 8.67 2 12 0v-5"/></svg>
            </div>
            <button class="reg-cta-btn" onclick="navTo('registration', document.querySelector('[onclick*=registration]'))">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
              Register Now
            </button>
          </div>
        </div>

        <div class="grid-4" style="margin-bottom:24px;">
          <div class="widget">
            <div class="widget-icon bg-indigo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg></div>
            <div class="widget-val">6</div>
            <div class="widget-label">Active Courses</div>
            <div class="widget-trend up">↑ 2 this semester</div>
          </div>
          <div class="widget">
            <div class="widget-icon bg-emerald"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg></div>
            <div class="widget-val">84%</div>
            <div class="widget-label">Avg. Performance</div>
            <div class="widget-trend up">↑ 5% vs last month</div>
          </div>
          <div class="widget">
            <div class="widget-icon bg-amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></div>
            <div class="widget-val">4</div>
            <div class="widget-label">Upcoming Deadlines</div>
            <div class="widget-trend down">↓ Due this week</div>
          </div>
          <div class="widget">
            <div class="widget-icon bg-rose"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/></svg></div>
            <div class="widget-val">3</div>
            <div class="widget-label">Announcements</div>
            <div class="widget-trend" style="color:#f59e0b">● Unread</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="list-card">
            <div class="list-card-header">
              <h3>Recent Courses</h3>
              <a onclick="navTo('courses',null)" style="font-size:12px;color:#4f46e5;cursor:pointer;font-weight:600;">View all</a>
            </div>
            <div class="list-row">
              <div class="list-avatar bg-indigo" style="background:#eef2ff;color:#4f46e5;">ML</div>
              <div class="list-info"><div class="list-name">Machine Learning</div><div class="list-sub">Dr. Sarah Connor</div></div>
              <div class="list-meta"><span class="badge" style="background:#eef2ff;color:#4f46e5;">78%</span></div>
            </div>
            <div class="list-row">
              <div class="list-avatar" style="background:#ecfdf5;color:#10b981;">DS</div>
              <div class="list-info"><div class="list-name">Data Structures</div><div class="list-sub">Prof. Alan Turing</div></div>
              <div class="list-meta"><span class="badge" style="background:#ecfdf5;color:#10b981;">92%</span></div>
            </div>
            <div class="list-row">
              <div class="list-avatar" style="background:#fffbeb;color:#f59e0b;">OS</div>
              <div class="list-info"><div class="list-name">Operating Systems</div><div class="list-sub">Prof. Linus T.</div></div>
              <div class="list-meta"><span class="badge" style="background:#fffbeb;color:#f59e0b;">65%</span></div>
            </div>
          </div>

          <div class="list-card">
            <div class="list-card-header">
              <h3>Upcoming Deadlines</h3>
              <span style="font-size:12px;color:var(--muted);">This week</span>
            </div>
            <div class="list-row">
              <div class="list-avatar" style="background:#fff1f2;color:#f43f5e;">A1</div>
              <div class="list-info"><div class="list-name">ML Assignment 3</div><div class="list-sub">Machine Learning</div></div>
              <div class="list-meta" style="color:#f43f5e;font-weight:600;">Tomorrow</div>
            </div>
            <div class="list-row">
              <div class="list-avatar" style="background:#eef2ff;color:#4f46e5;">Q2</div>
              <div class="list-info"><div class="list-name">DS Quiz 2</div><div class="list-sub">Data Structures</div></div>
              <div class="list-meta">Mar 5</div>
            </div>
            <div class="list-row">
              <div class="list-avatar" style="background:#f5f3ff;color:#8b5cf6;">P1</div>
              <div class="list-info"><div class="list-name">OS Project Proposal</div><div class="list-sub">Operating Systems</div></div>
              <div class="list-meta">Mar 8</div>
            </div>
          </div>
        </div>
      </div>

      <!-- ── COURSES PAGE ── -->
      <div class="page" id="page-courses">
        <p class="section-title">My Courses</p>
        <div class="grid-3">
          <div class="course-card">
            <div class="course-top" style="background:linear-gradient(135deg,#4f46e5,#818cf8);">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
            </div>
            <div class="course-body">
              <h4>Machine Learning</h4>
              <p>Neural networks, supervised & unsupervised learning, model evaluation.</p>
              <div class="progress-bar"><div class="progress-fill" style="width:78%"></div></div>
              <div class="course-meta"><span style="font-size:12px;font-weight:600;color:#4f46e5;">78% complete</span><span>32 / 41 lessons</span></div>
            </div>
          </div>
          <div class="course-card">
            <div class="course-top" style="background:linear-gradient(135deg,#10b981,#34d399);">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
            </div>
            <div class="course-body">
              <h4>Data Structures</h4>
              <p>Arrays, trees, graphs, sorting algorithms and complexity analysis.</p>
              <div class="progress-bar"><div class="progress-fill" style="width:92%;background:#10b981"></div></div>
              <div class="course-meta"><span style="font-size:12px;font-weight:600;color:#10b981;">92% complete</span><span>46 / 50 lessons</span></div>
            </div>
          </div>
          <div class="course-card">
            <div class="course-top" style="background:linear-gradient(135deg,#f59e0b,#fbbf24);">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
            </div>
            <div class="course-body">
              <h4>Operating Systems</h4>
              <p>Process management, memory, file systems and concurrency.</p>
              <div class="progress-bar"><div class="progress-fill" style="width:65%;background:#f59e0b"></div></div>
              <div class="course-meta"><span style="font-size:12px;font-weight:600;color:#f59e0b;">65% complete</span><span>28 / 43 lessons</span></div>
            </div>
          </div>
          <div class="course-card">
            <div class="course-top" style="background:linear-gradient(135deg,#f43f5e,#fb7185);">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </div>
            <div class="course-body">
              <h4>Cybersecurity</h4>
              <p>Cryptography, network security, ethical hacking basics.</p>
              <div class="progress-bar"><div class="progress-fill" style="width:45%;background:#f43f5e"></div></div>
              <div class="course-meta"><span style="font-size:12px;font-weight:600;color:#f43f5e;">45% complete</span><span>18 / 40 lessons</span></div>
            </div>
          </div>
          <div class="course-card">
            <div class="course-top" style="background:linear-gradient(135deg,#0ea5e9,#38bdf8);">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
            </div>
            <div class="course-body">
              <h4>Web Development</h4>
              <p>HTML, CSS, JavaScript, React and backend fundamentals.</p>
              <div class="progress-bar"><div class="progress-fill" style="width:55%;background:#0ea5e9"></div></div>
              <div class="course-meta"><span style="font-size:12px;font-weight:600;color:#0ea5e9;">55% complete</span><span>22 / 40 lessons</span></div>
            </div>
          </div>
          <div class="course-card">
            <div class="course-top" style="background:linear-gradient(135deg,#8b5cf6,#a78bfa);">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            </div>
            <div class="course-body">
              <h4>Computer Networks</h4>
              <p>TCP/IP, routing protocols, network architecture and design.</p>
              <div class="progress-bar"><div class="progress-fill" style="width:30%;background:#8b5cf6"></div></div>
              <div class="course-meta"><span style="font-size:12px;font-weight:600;color:#8b5cf6;">30% complete</span><span>12 / 38 lessons</span></div>
            </div>
          </div>
        </div>
      </div>

      <!-- ── ANNOUNCEMENTS PAGE ── -->
      <div class="page" id="page-announcements">
        <p class="section-title">Announcements</p>
        <div class="announce-card">
          <div class="announce-dot" style="background:#ef4444;"></div>
          <div class="announce-body">
            <h4>Mid-Semester Exam Schedule Released</h4>
            <p>The mid-semester examination timetable has been published. All students are advised to check their individual schedules on the portal and plan accordingly.</p>
            <div class="announce-date">March 1, 2026 · Academic Office</div>
          </div>
        </div>
        <div class="announce-card">
          <div class="announce-dot" style="background:#f59e0b;"></div>
          <div class="announce-body">
            <h4>Library Hours Extended During Exam Week</h4>
            <p>The university library will remain open 24/7 from March 10–17. Additional study rooms are available on a first-come, first-served basis.</p>
            <div class="announce-date">February 28, 2026 · Library Services</div>
          </div>
        </div>
        <div class="announce-card">
          <div class="announce-dot" style="background:#4f46e5;"></div>
          <div class="announce-body">
            <h4>Guest Lecture: AI in Healthcare</h4>
            <p>Dr. Priya Mehta from Stanford will deliver a guest lecture on "Artificial Intelligence Applications in Modern Healthcare" on March 12 at 3:00 PM in Auditorium B.</p>
            <div class="announce-date">February 26, 2026 · CS Department</div>
          </div>
        </div>
        <div class="announce-card">
          <div class="announce-dot" style="background:#10b981;"></div>
          <div class="announce-body">
            <h4>Scholarship Applications Now Open</h4>
            <p>Merit-based scholarship applications for the academic year 2026–27 are now open. Eligible students can apply through the student portal before April 1, 2026.</p>
            <div class="announce-date">February 22, 2026 · Finance Office</div>
          </div>
        </div>
      </div>

      <!-- ── REPORTS PAGE ── -->
      <div class="page" id="page-reports">
        <p class="section-title">Reports & Analytics</p>
        <div class="grid-4" style="margin-bottom:24px;">
          <div class="widget">
            <div class="widget-icon bg-indigo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg></div>
            <div class="widget-val">84%</div>
            <div class="widget-label">Overall Score</div>
            <div class="widget-trend up">↑ 5% this month</div>
          </div>
          <div class="widget">
            <div class="widget-icon bg-emerald"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></div>
            <div class="widget-val">91%</div>
            <div class="widget-label">Attendance</div>
            <div class="widget-trend up">↑ Good standing</div>
          </div>
          <div class="widget">
            <div class="widget-icon bg-amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg></div>
            <div class="widget-val">12</div>
            <div class="widget-label">Assignments Done</div>
            <div class="widget-trend" style="color:var(--muted)">3 pending</div>
          </div>
          <div class="widget">
            <div class="widget-icon bg-rose"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg></div>
            <div class="widget-val">A-</div>
            <div class="widget-label">Current Grade</div>
            <div class="widget-trend up">↑ Excellent</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="report-chart widget">
            <p style="font-family:'Syne',sans-serif;font-size:14px;font-weight:700;">Monthly Performance</p>
            <div class="chart-bars">
              <div class="bar-wrap"><div class="bar" style="height:60%"></div><div class="bar-label">Oct</div></div>
              <div class="bar-wrap"><div class="bar" style="height:72%"></div><div class="bar-label">Nov</div></div>
              <div class="bar-wrap"><div class="bar" style="height:65%"></div><div class="bar-label">Dec</div></div>
              <div class="bar-wrap"><div class="bar" style="height:80%"></div><div class="bar-label">Jan</div></div>
              <div class="bar-wrap"><div class="bar" style="height:75%"></div><div class="bar-label">Feb</div></div>
              <div class="bar-wrap"><div class="bar" style="height:84%;opacity:1"></div><div class="bar-label">Mar</div></div>
            </div>
          </div>
          <div class="list-card">
            <div class="list-card-header"><h3>Course Grades</h3></div>
            <div class="list-row"><div class="list-info"><div class="list-name">Machine Learning</div></div><span class="badge" style="background:#eef2ff;color:#4f46e5;">B+</span></div>
            <div class="list-row"><div class="list-info"><div class="list-name">Data Structures</div></div><span class="badge" style="background:#ecfdf5;color:#10b981;">A</span></div>
            <div class="list-row"><div class="list-info"><div class="list-name">Operating Systems</div></div><span class="badge" style="background:#fffbeb;color:#f59e0b;">B</span></div>
            <div class="list-row"><div class="list-info"><div class="list-name">Cybersecurity</div></div><span class="badge" style="background:#fff1f2;color:#f43f5e;">B-</span></div>
            <div class="list-row"><div class="list-info"><div class="list-name">Web Development</div></div><span class="badge" style="background:#f0f9ff;color:#0ea5e9;">A-</span></div>
          </div>
        </div>
      </div>

      <!-- ── PROFILE PAGE ── -->
      <div class="page" id="page-profile">
        <p class="section-title">My Profile</p>
        <div class="profile-hero">
          <div class="profile-avatar" id="profile-avatar">U</div>
          <div class="profile-info">
            <h2 id="profile-name">User Name</h2>
            <p id="profile-role-text">Role · UniPortal</p>
            <div style="display:flex;gap:8px;margin-top:10px;">
              <span class="badge" style="background:#eef2ff;color:#4f46e5;">Active</span>
              <span class="badge" style="background:#ecfdf5;color:#10b981;">Verified</span>
            </div>
          </div>
        </div>
        <div class="widget profile-form">
          <p style="font-family:'Syne',sans-serif;font-size:14px;font-weight:700;margin-bottom:18px;">Personal Information</p>
          <div class="field-group">
            <div class="field"><label>First Name</label><input type="text" id="prof-fname" placeholder="First name"/></div>
            <div class="field"><label>Last Name</label><input type="text" id="prof-lname" placeholder="Last name"/></div>
          </div>
          <div class="field-group">
            <div class="field"><label>Email</label><input type="email" id="prof-email" placeholder="Email address"/></div>
            <div class="field"><label>Phone</label><input type="text" id="prof-phone" placeholder="Phone number"/></div>
          </div>
          <div class="field-group">
            <div class="field"><label>Department</label><input type="text" id="prof-dept" placeholder="e.g. Computer Science"/></div>
            <div class="field"><label>Student ID</label><input type="text" id="prof-id" placeholder="e.g. CS2024001"/></div>
          </div>
          <button class="save-btn" onclick="showToast('✓ Profile saved successfully')">Save Changes</button>
        </div>
      </div>

      <!-- ── SETTINGS PAGE ── -->
      <div class="page" id="page-settings">
        <p class="section-title">Settings</p>

        <p style="font-size:13px;font-weight:600;color:var(--muted);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.06em;">Notifications</p>
        <div class="settings-section">
          <div class="settings-row">
            <div class="settings-row-left"><h4>Email Notifications</h4><p>Receive updates via email</p></div>
            <label class="toggle"><input type="checkbox" checked/><span class="toggle-slider"></span></label>
          </div>
          <div class="settings-row">
            <div class="settings-row-left"><h4>Announcement Alerts</h4><p>Get notified on new announcements</p></div>
            <label class="toggle"><input type="checkbox" checked/><span class="toggle-slider"></span></label>
          </div>
          <div class="settings-row">
            <div class="settings-row-left"><h4>Deadline Reminders</h4><p>Remind me 24 hours before deadlines</p></div>
            <label class="toggle"><input type="checkbox"/><span class="toggle-slider"></span></label>
          </div>
        </div>

        <p style="font-size:13px;font-weight:600;color:var(--muted);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.06em;">Appearance</p>
        <div class="settings-section">
          <div class="settings-row">
            <div class="settings-row-left"><h4>Dark Mode</h4><p>Switch to dark interface</p></div>
            <label class="toggle"><input type="checkbox" onchange="showToast('Coming soon!')"/><span class="toggle-slider"></span></label>
          </div>
          <div class="settings-row">
            <div class="settings-row-left"><h4>Compact View</h4><p>Reduce spacing in lists</p></div>
            <label class="toggle"><input type="checkbox"/><span class="toggle-slider"></span></label>
          </div>
        </div>

        <p style="font-size:13px;font-weight:600;color:var(--muted);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.06em;">Security</p>
        <div class="settings-section">
          <div class="settings-row">
            <div class="settings-row-left"><h4>Two-Factor Authentication</h4><p>Extra security on login</p></div>
            <label class="toggle"><input type="checkbox"/><span class="toggle-slider"></span></label>
          </div>
          <div class="settings-row">
            <div class="settings-row-left"><h4>Change Password</h4><p>Update your login password</p></div>
            <button class="save-btn" onclick="showToast('Password reset email sent!')" style="padding:8px 16px;font-size:13px;">Update</button>
          </div>
        </div>
      </div>


      <!-- ── REGISTRATION PAGE ── -->
      <div class="page" id="page-registration">

        <!-- Header -->
        <div class="reg-header">
          <div class="reg-header-left">
            <h2 id="reg-form-title">Registration Form</h2>
            <p id="reg-form-subtitle">ABC Institute of Technology · No 124/2, Galle Road, Mountlavinla</p>
          </div>
          <div style="text-align:right;">
            <div class="reg-ref" id="reg-ref-no">Ref No: —</div>
            <div style="margin-top:10px;">
              <input type="file" id="reg-photo-input" accept="image/jpeg,image/png,image/webp"
                style="display:none" onchange="previewPhoto(this)"/>
              <div class="reg-photo-box" id="reg-photo-box"
                onclick="document.getElementById('reg-photo-input').click()" title="Click to upload">
                <img id="reg-photo-preview" src="" alt=""
                  style="display:none;width:100%;height:100%;object-fit:cover;border-radius:12px;"/>
                <div id="reg-photo-placeholder" style="display:flex;flex-direction:column;align-items:center;gap:5px;">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="26" height="26">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                  <span style="font-size:10px;">Upload Photo</span>
                </div>
              </div>
              <p id="reg-photo-name" style="font-size:10px;color:var(--muted);margin-top:4px;text-align:center;">JPG/PNG/WEBP &middot; Max 2MB</p>
            </div>
          </div>
        </div>

        <!-- ══ STUDENT FORM ══ -->
        <div id="reg-student-form">

          <!-- Student Information -->
          <div class="reg-section">
            <div class="reg-section-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="0"><circle cx="12" cy="12" r="5"/></svg>
              <span>Student Information</span>
            </div>
            <div class="reg-section-body">
              <div class="reg-grid-3">
                <div class="reg-field"><label>First Name *</label><input type="text" id="s-fname" placeholder="First name" required/></div>
                <div class="reg-field"><label>Middle Name</label><input type="text" id="s-mname" placeholder="Middle name"/></div>
                <div class="reg-field"><label>Last Name *</label><input type="text" id="s-lname" placeholder="Last name" required/></div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Date of Birth *</label><input type="date" id="s-dob" required/></div>
                <div class="reg-field">
                  <label>Gender *</label>
                  <div class="reg-gender-row">
                    <label class="reg-radio"><input type="radio" name="s-gender" value="male" required/> Male</label>
                    <label class="reg-radio"><input type="radio" name="s-gender" value="female"/> Female</label>
                    <label class="reg-radio"><input type="radio" name="s-gender" value="other"/> Other</label>
                  </div>
                </div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Nationality *</label><input type="text" id="s-nationality" placeholder="e.g. Sri Lankan" required/></div>
                <div class="reg-field"><label>Student Number</label><input type="text" id="s-number" placeholder="e.g. ST2024001"/></div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Email Address *</label><input type="email" id="s-email" placeholder="student@email.com" required/></div>
                <div class="reg-field"><label>Mobile Number *</label><input type="tel" id="s-mobile" placeholder="(000) 000-0000" required/></div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Year Level</label>
                  <select id="s-year">
                    <option value="">Please Select</option>
                    <option>1st Year</option><option>2nd Year</option>
                    <option>3rd Year</option><option>4th Year</option>
                  </select>
                </div>
                <div class="reg-field"><label>Instructional Topic</label>
                  <select id="s-topic">
                    <option value="">Please Select</option>
                    <option>Computer Science</option><option>Information Technology</option>
                    <option>Engineering</option><option>Business</option><option>Arts & Humanities</option>
                  </select>
                </div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Home Address</label><input type="text" id="s-address" placeholder="Street address"/></div>
                <div class="reg-field"><label>City</label><input type="text" id="s-city" placeholder="City"/></div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>State / Province</label><input type="text" id="s-state" placeholder="State"/></div>
                <div class="reg-field"><label>Postal Code</label><input type="text" id="s-postal" placeholder="Postal / Zip"/></div>
              </div>
            </div>
          </div>

          <!-- Parent / Guardian Information -->
          <div class="reg-section">
            <div class="reg-section-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="0"><circle cx="12" cy="12" r="5"/></svg>
              <span>Parent / Guardian Information</span>
            </div>
            <div class="reg-section-body">
              <div class="reg-grid-2">
                <div class="reg-field"><label>Parent / Guardian Name(s) *</label><input type="text" id="s-guardian-name" placeholder="Full name" required/></div>
                <div class="reg-field"><label>Relationship to Student *</label><input type="text" id="s-guardian-rel" placeholder="e.g. Father, Mother" required/></div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Contact Phone</label><input type="tel" id="s-guardian-phone" placeholder="Phone number"/></div>
                <div class="reg-field"><label>Contact Email</label><input type="email" id="s-guardian-email" placeholder="Email address"/></div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Emergency Contact Name</label><input type="text" id="s-emergency-name" placeholder="Full name"/></div>
                <div class="reg-field"><label>Emergency Contact Phone</label><input type="tel" id="s-emergency-phone" placeholder="Phone number"/></div>
              </div>
            </div>
          </div>

          <!-- Education Information -->
          <div class="reg-section">
            <div class="reg-section-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="0"><circle cx="12" cy="12" r="5"/></svg>
              <span>Education Information</span>
            </div>
            <div class="reg-section-body">
              <div class="reg-grid-2">
                <div class="reg-field"><label>School / Institution Name</label><input type="text" id="s-school" placeholder="Previous institution"/></div>
                <div class="reg-field"><label>Graduation Date (if applicable)</label><input type="date" id="s-grad-date"/></div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>How did you hear about us?</label><input type="text" id="s-hear" placeholder="e.g. Social media, friend..."/></div>
                <div class="reg-field"><label>Why are you interested in our program?</label><input type="text" id="s-interest" placeholder="Brief reason"/></div>
              </div>
            </div>
          </div>

          <!-- Terms & Signature -->
          <div class="reg-section">
            <div class="reg-section-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="0"><circle cx="12" cy="12" r="5"/></svg>
              <span>Declaration</span>
            </div>
            <div class="reg-section-body">
              <div class="reg-terms">
                <input type="checkbox" id="s-terms" required/>
                <label for="s-terms">I agree to the <a href="#">Terms and Conditions</a> of enrollment. I confirm that all information provided is accurate and complete.</label>
              </div>
              <div>
                <label style="font-size:12.5px;font-weight:600;display:block;margin-bottom:8px;">Signature of student (and parent/guardian if minor)</label>
                <div class="reg-signature-box" onclick="showToast('Signature pad coming soon!')">Click to sign</div>
              </div>
            </div>
          </div>

        </div><!-- /#reg-student-form -->

        <!-- ══ FACULTY FORM ══ -->
        <div id="reg-faculty-form" style="display:none;">

          <!-- Personal Information -->
          <div class="reg-section">
            <div class="reg-section-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="0"><circle cx="12" cy="12" r="5"/></svg>
              <span>Personal Information</span>
            </div>
            <div class="reg-section-body">
              <div class="reg-grid-3">
                <div class="reg-field"><label>First Name *</label><input type="text" id="f-fname" placeholder="First name" required/></div>
                <div class="reg-field"><label>Middle Name</label><input type="text" id="f-mname" placeholder="Middle name"/></div>
                <div class="reg-field"><label>Last Name *</label><input type="text" id="f-lname" placeholder="Last name" required/></div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Date of Birth *</label><input type="date" id="f-dob" required/></div>
                <div class="reg-field">
                  <label>Gender *</label>
                  <div class="reg-gender-row">
                    <label class="reg-radio"><input type="radio" name="f-gender" value="male" required/> Male</label>
                    <label class="reg-radio"><input type="radio" name="f-gender" value="female"/> Female</label>
                    <label class="reg-radio"><input type="radio" name="f-gender" value="other"/> Other</label>
                  </div>
                </div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Email Address *</label><input type="email" id="f-email" placeholder="faculty@email.com" required/></div>
                <div class="reg-field"><label>Mobile Number *</label><input type="tel" id="f-mobile" placeholder="(000) 000-0000" required/></div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Employee ID</label><input type="text" id="f-empid" placeholder="e.g. FAC2024001"/></div>
                <div class="reg-field"><label>Department *</label>
                  <select id="f-dept" required>
                    <option value="">Please Select</option>
                    <option>Computer Science</option><option>Information Technology</option>
                    <option>Engineering</option><option>Business Administration</option>
                    <option>Arts & Humanities</option><option>Mathematics</option>
                  </select>
                </div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Designation / Title</label><input type="text" id="f-title" placeholder="e.g. Professor, Lecturer"/></div>
                <div class="reg-field"><label>Highest Qualification</label><input type="text" id="f-qual" placeholder="e.g. PhD, M.Sc"/></div>
              </div>
              <div class="reg-grid-2">
                <div class="reg-field"><label>Office Address</label><input type="text" id="f-office" placeholder="Room / building"/></div>
                <div class="reg-field"><label>Office Phone</label><input type="tel" id="f-offphone" placeholder="Office contact number"/></div>
              </div>
            </div>
          </div>

          <!-- Subjects (multiple) -->
          <div class="reg-section">
            <div class="reg-section-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="0"><circle cx="12" cy="12" r="5"/></svg>
              <span>Subjects / Courses to Teach</span>
            </div>
            <div class="reg-section-body">
              <div class="subject-list" id="subject-list">
                <!-- rows injected by JS -->
              </div>
              <button type="button" class="add-subject-btn" onclick="addSubject()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                Add Another Subject
              </button>
            </div>
          </div>

          <!-- Academic Background -->
          <div class="reg-section">
            <div class="reg-section-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="0"><circle cx="12" cy="12" r="5"/></svg>
              <span>Academic Background</span>
            </div>
            <div class="reg-section-body">
              <div class="reg-grid-2">
                <div class="reg-field"><label>Previous Institution</label><input type="text" id="f-prev-inst" placeholder="University / College name"/></div>
                <div class="reg-field"><label>Years of Teaching Experience</label><input type="number" id="f-exp" placeholder="e.g. 5" min="0"/></div>
              </div>
              <div class="reg-field" style="margin-bottom:16px;"><label>Research Interests / Specializations</label><textarea id="f-research" placeholder="List your research areas or specializations..."></textarea></div>
              <div class="reg-field"><label>Brief Biography</label><textarea id="f-bio" placeholder="Short professional bio (max 200 words)..."></textarea></div>
            </div>
          </div>

          <!-- Terms & Signature -->
          <div class="reg-section">
            <div class="reg-section-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="0"><circle cx="12" cy="12" r="5"/></svg>
              <span>Declaration</span>
            </div>
            <div class="reg-section-body">
              <div class="reg-terms">
                <input type="checkbox" id="f-terms" required/>
                <label for="f-terms">I agree to the <a href="#">Faculty Terms and Conditions</a>. I confirm that all information provided is accurate and I comply with institution policies.</label>
              </div>
              <div>
                <label style="font-size:12.5px;font-weight:600;display:block;margin-bottom:8px;">Faculty Signature</label>
                <div class="reg-signature-box" onclick="showToast('Signature pad coming soon!')">Click to sign</div>
              </div>
            </div>
          </div>

        </div><!-- /#reg-faculty-form -->

        <!-- Submit Bar -->
        <div class="reg-submit-bar">
          <div style="display:flex;gap:10px;">
            <button class="btn-reg-submit" onclick="submitRegistration()">Submit Registration</button>
            <button class="btn-reg-reset" onclick="resetRegistration()">Reset Form</button>
          </div>
          <p style="font-size:12px;color:var(--muted);">Tel: 011 1231231 &nbsp;·&nbsp; Email: instituteABC@gmail.com</p>
        </div>

      </div><!-- /#page-registration -->

    </div><!-- /.page-content -->
  </div><!-- /.main -->
</div><!-- /#screen-app -->

<div id="toast"></div>

<script>
  /* ══════════════════════════════════
     STATE
  ══════════════════════════════════ */
  let currentRole  = '';
  let currentUser  = { email: '', role: '' };

  /* ══════════════════════════════════
     SCREEN MANAGER
  ══════════════════════════════════ */
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
  }

  /* ══════════════════════════════════
     ROLE
  ══════════════════════════════════ */
  function selectRole(role) {
    currentRole = role;
    document.getElementById('role-badge-text').textContent = role;
    const icon = document.getElementById('badge-icon');
    icon.innerHTML = role === 'Student'
      ? `<path d="M12 2a5 5 0 1 1 0 10A5 5 0 0 1 12 2z"/><path d="M2 20c0-4 4-7 10-7s10 3 10 7"/>`
      : `<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3.33 2 8.67 2 12 0v-5"/>`;
    showScreen('screen-auth');
    switchPanel('login');
  }

  /* ══════════════════════════════════
     AUTH PANELS
  ══════════════════════════════════ */
  function switchPanel(panel) {
    ['login','signup'].forEach(p => {
      document.getElementById('panel-'+p).classList.toggle('active', p === panel);
      document.getElementById('tab-'+p).classList.toggle('active', p === panel);
    });
  }

  /* ══════════════════════════════════
     NAV (sidebar pages)
  ══════════════════════════════════ */
  const pageTitles = { dashboard:'Dashboard', courses:'Courses', announcements:'Announcements', reports:'Reports & Analytics', profile:'Profile', settings:'Settings', registration:'Registration Form' };

  function navTo(page, el) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-'+page).classList.add('active');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    if (el) el.classList.add('active');
    document.getElementById('topbar-title').textContent = pageTitles[page] || page;
  }

  /* ══════════════════════════════════
     LOGIN to App
  ══════════════════════════════════ */
  function enterApp(email, role) {
    currentUser = { email, role };
    const initial = email.charAt(0).toUpperCase();
    const name    = email.split('@')[0];

    // Sidebar + topbar
    document.getElementById('sb-avatar').textContent      = initial;
    document.getElementById('sb-name').textContent        = name;
    document.getElementById('sb-role').textContent        = role;
    document.getElementById('topbar-avatar').textContent  = initial;
    document.getElementById('welcome-msg').textContent    = `Welcome back, ${name}! 👋`;
    document.getElementById('profile-avatar').textContent = initial;
    document.getElementById('profile-name').textContent   = name;
    document.getElementById('profile-role-text').textContent = role + ' · UniPortal';
    document.getElementById('prof-email').value           = email;

    showScreen('screen-app');
    navTo('dashboard', document.querySelector('.nav-item'));
    initRegistration(role);
  }

  /* ══════════════════════════════════
     LOGOUT
  ══════════════════════════════════ */
  function handleLogout() {
    currentRole = ''; currentUser = {};
    showScreen('screen-role');
    showToast('Logged out successfully');
  }

  /* ══════════════════════════════════
     PASSWORD TOGGLE
  ══════════════════════════════════ */
  function togglePass(id, btn) {
    const inp  = document.getElementById(id);
    const show = inp.type === 'password';
    inp.type   = show ? 'text' : 'password';
    btn.innerHTML = show
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  }

  /* ══════════════════════════════════
     TOAST
  ══════════════════════════════════ */
  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.style.opacity = '1';
    t.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => {
      t.style.opacity = '0';
      t.style.transform = 'translateX(-50%) translateY(20px)';
    }, 2800);
  }

  /* ══════════════════════════════════
     SOCIAL AUTH
  ══════════════════════════════════ */
  function socialAuth(provider) {
    showToast(`Redirecting to ${provider}…`);
    // window.location.href = `/auth/${provider.toLowerCase()}?role=${currentRole}`;
  }

  /* ══════════════════════════════════
     LOGIN — Flask + MySQL
  ══════════════════════════════════ */
  async function handleLogin(e) {
    e.preventDefault();
    const email    = document.getElementById('login-email').value;
    const password = document.getElementById('login-pass').value;
    const role     = currentRole.toLowerCase();
    showToast('Logging in…');
    try {
      const res  = await fetch('http://localhost:5000/api/login', {
        method : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body   : JSON.stringify({ email, password, role })
      });
      const data = await res.json();
      if (data.success) {
        showToast(`✓ Welcome back!`);
        setTimeout(() => enterApp(email, currentRole), 600);
      } else {
        showToast(data.message || 'Invalid credentials');
      }
    } catch {
      // Demo fallback when server not running
      showToast('✓ Demo login — server offline');
      setTimeout(() => enterApp(email, currentRole), 600);
    }
  }

  /* ══════════════════════════════════
     SIGN UP — Flask + MySQL
  ══════════════════════════════════ */
  async function handleSignup(e) {
    e.preventDefault();
    const email      = document.getElementById('signup-email').value;
    const password   = document.getElementById('signup-pass').value;
    const newsletter = document.getElementById('newsletter').checked ? 1 : 0;
    const role       = currentRole.toLowerCase();
    showToast('Creating your account…');
    try {
      const res  = await fetch('http://localhost:5000/api/signup', {
        method : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body   : JSON.stringify({ email, password, role, newsletter })
      });
      const data = await res.json();
      if (data.success) {
        showToast('✓ Account created! Logging in…');
        setTimeout(() => enterApp(email, currentRole), 600);
      } else {
        showToast(data.message || 'Sign up failed');
      }
    } catch {
      // Demo fallback
      showToast('✓ Demo signup — server offline');
      setTimeout(() => enterApp(email, currentRole), 600);
    }
  }

  /* ══════════════════════════════════
     REGISTRATION
  ══════════════════════════════════ */
  let subjectCount = 0;

  function initRegistration(role) {
    const refNo = 'Ref No: ' + Math.floor(10000 + Math.random() * 89999);
    document.getElementById('reg-ref-no').textContent = refNo;

    if (role === 'Faculty') {
      document.getElementById('reg-form-title').textContent = 'Faculty Registration Form';
      document.getElementById('reg-form-subtitle').textContent = 'ABC Institute of Technology · Faculty Enrollment';
      document.getElementById('reg-student-form').style.display = 'none';
      document.getElementById('reg-faculty-form').style.display = 'block';
      // Pre-fill email from login
      const fEmail = document.getElementById('f-email');
      if (fEmail && currentUser.email) fEmail.value = currentUser.email;
      // Init with one subject row
      if (document.getElementById('subject-list').children.length === 0) addSubject();
    } else {
      document.getElementById('reg-form-title').textContent = 'Student Registration Form';
      document.getElementById('reg-form-subtitle').textContent = 'ABC Institute of Technology · No 124/2, Galle Road, Mountlavinla';
      document.getElementById('reg-student-form').style.display = 'block';
      document.getElementById('reg-faculty-form').style.display = 'none';
      const sEmail = document.getElementById('s-email');
      if (sEmail && currentUser.email) sEmail.value = currentUser.email;
    }
  }

  function addSubject() {
    subjectCount++;
    const id = subjectCount;
    const row = document.createElement('div');
    row.className = 'subject-row';
    row.id = 'subject-row-' + id;
    row.innerHTML = `
      <div class="reg-field"><label>Subject Name *</label><input type="text" placeholder="e.g. Machine Learning"/></div>
      <div class="reg-field"><label>Subject Code</label><input type="text" placeholder="e.g. CS401"/></div>
      <div class="reg-field"><label>Year Level</label>
        <select>
          <option value="">Select</option>
          <option>1st Year</option><option>2nd Year</option>
          <option>3rd Year</option><option>4th Year</option>
        </select>
      </div>
      <button type="button" class="remove-subject-btn" onclick="removeSubject(${id})" title="Remove">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>`;
    document.getElementById('subject-list').appendChild(row);
    // Don't allow removing if only 1 row
    updateRemoveBtns();
  }

  function removeSubject(id) {
    const row = document.getElementById('subject-row-' + id);
    if (row) row.remove();
    updateRemoveBtns();
  }

  function updateRemoveBtns() {
    const rows = document.querySelectorAll('#subject-list .subject-row');
    rows.forEach(r => {
      const btn = r.querySelector('.remove-subject-btn');
      if (btn) btn.style.opacity = rows.length === 1 ? '0.3' : '1';
    });
  }

  async function submitRegistration() {
    const role      = currentUser.role || currentRole;
    const isStudent = role !== 'Faculty';
    const termsId   = isStudent ? 's-terms' : 'f-terms';
    const termsEl   = document.getElementById(termsId);
    if (termsEl && !termsEl.checked) {
      showToast('Please agree to the Terms and Conditions');
      return;
    }
    let photoResult = null;
    if (isStudent) {
      const rollNo   = (document.getElementById('s-number')?.value || '').trim() || 'NOID';
      const fname    = (document.getElementById('s-fname')?.value  || '').trim();
      const lname    = (document.getElementById('s-lname')?.value  || '').trim();
      const fullName = [fname, lname].filter(Boolean).join('_') || 'student';
      const input    = document.getElementById('reg-photo-input');
      if (input && input.files[0]) {
        showToast('Uploading photo\u2026');
        photoResult = await uploadPhoto(rollNo, fullName);
      }
      /* save registration to backend */
      try {
        await fetch('http://localhost:5000/api/register-student', {
          method : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body   : JSON.stringify({
            roll_no   : rollNo,
            full_name : fname + ' ' + lname,
            email     : (document.getElementById('s-email')?.value || '').trim(),
            photo_path: photoResult?.path || '',
            photo_url : photoResult?.url  || '',
          })
        });
      } catch { /* offline — skip */ }
    }
    showToast('\u2713 Registration submitted!');
    setTimeout(() => navTo('dashboard', document.querySelector('.nav-item')), 1800);
  }

  function resetRegistration() {
    if (!confirm('Reset all form fields?')) return;
    const role = currentUser.role || currentRole;
    const formId = role === 'Faculty' ? 'reg-faculty-form' : 'reg-student-form';
    document.querySelectorAll('#' + formId + ' input, #' + formId + ' select, #' + formId + ' textarea')
      .forEach(el => { el.value = ''; if (el.type === 'checkbox' || el.type === 'radio') el.checked = false; });
    showToast('Form has been reset');
  }


  /* ══ PHOTO UPLOAD ══ */
  function previewPhoto(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('File too large — max 2MB');
      input.value = '';
      return;
    }
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['jpg','jpeg','png','webp','gif'].includes(ext)) {
      showToast('Only JPG/PNG/WEBP allowed');
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      const img = document.getElementById('reg-photo-preview');
      const ph  = document.getElementById('reg-photo-placeholder');
      const nm  = document.getElementById('reg-photo-name');
      if (img) { img.src = e.target.result; img.style.display = 'block'; }
      if (ph)  ph.style.display = 'none';
      if (nm)  nm.textContent = file.name;
    };
    reader.readAsDataURL(file);
    showToast('\u2713 Photo ready: ' + file.name);
  }

  async function uploadPhoto(rollNo, studentName) {
    const input = document.getElementById('reg-photo-input');
    if (!input || !input.files[0]) return null;
    const file = input.files[0];
    const fd   = new FormData();
    fd.append('photo',        file);
    fd.append('roll_no',      rollNo);
    fd.append('student_name', studentName);
    try {
      const res  = await fetch('http://localhost:5000/api/upload-photo', { method:'POST', body:fd });
      const data = await res.json();
      if (data.success) {
        showToast('\u2713 Saved: students/' + data.filename);
        return { path: data.path, url: data.url, filename: data.filename };
      }
      showToast('Upload failed: ' + (data.message||'error'));
      return null;
    } catch {
      /* offline demo — compute filename client-side */
      const ext   = file.name.split('.').pop().toLowerCase();
      const safeR = rollNo.replace(/[^\w-]/g,'') || 'NOID';
      const safeN = studentName.replace(/[^\w]/g,'_').replace(/_+/g,'_').replace(/^_|_$/g,'') || 'student';
      const fname = safeR + '_' + safeN + '.' + ext;
      showToast('Demo mode: would save as students/' + fname);
      return { path:'students/'+fname, url:'/students/'+fname, filename:fname };
    }
  }

</script>

</body>
</html>