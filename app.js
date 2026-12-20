(() => {
  const cfg = window.CHATBOT_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const loginView = $("login"), chatView = $("chat");
  let sb, currentUser, channel, refreshTimer;

  const showError = (id, message) => { $(id).textContent = message || ""; };
  const safeText = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const formatTime = (s) => new Date(s).toLocaleString([], {hour:"2-digit", minute:"2-digit", day:"numeric", month:"short"});
  function showView(loggedIn) {
    loginView.classList.toggle("hidden", loggedIn);
    chatView.classList.toggle("hidden", !loggedIn);
  }
  function setupClient() {
    if (!window.supabase || !cfg.SUPABASE_URL || cfg.SUPABASE_URL.includes("PASTE_") ||
        !cfg.SUPABASE_ANON_KEY || cfg.SUPABASE_ANON_KEY.includes("PASTE_")) {
      showError("loginError", "First add your Supabase Project URL and publishable/anon key in config.js.");
      $("loginBtn").disabled = true;
      return false;
    }
    sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    return true;
  }
  async function loadMessages() {
    const { data, error } = await sb.from("messages")
      .select("id,sender_id,message,image_path,created_at")
      .order("created_at", {ascending:true}).limit(200);
    if (error) throw error;
    const box = $("messages");
    box.innerHTML = "";
    for (const m of (data || [])) {
      const mine = m.sender_id === currentUser.id;
      const item = document.createElement("div");
      item.className = "msgrow " + (mine ? "mine" : "theirs");
      const bubble = document.createElement("div");
      bubble.className = "bubble";
      if (m.message) {
        const p = document.createElement("div");
        p.textContent = m.message;
        bubble.appendChild(p);
      }
      if (m.image_path) {
        const { data: signed, error: signError } = await sb.storage.from("chat-photos").createSignedUrl(m.image_path, 3600);
        if (!signError && signed?.signedUrl) {
          const img = document.createElement("img");
          img.src = signed.signedUrl; img.alt = "Shared photo"; img.loading = "lazy";
          img.addEventListener("click", () => window.open(signed.signedUrl, "_blank", "noopener"));
          bubble.appendChild(img);
        } else {
          const p = document.createElement("p"); p.textContent = "Photo unavailable"; bubble.appendChild(p);
        }
      }
      const time = document.createElement("small");
      time.textContent = formatTime(m.created_at);
      bubble.appendChild(time); item.appendChild(bubble); box.appendChild(item);
    }
    if (!data?.length) box.innerHTML = '<p class="muted center">No messages yet. Say hello!</p>';
    box.scrollTop = box.scrollHeight;
  }
  async function startChat(user) {
    currentUser = user; showView(true); $("status").textContent = user.email || "Connected";
    try { await loadMessages(); }
    catch(e) { showError("chatError", e.message); }
    if (channel) await sb.removeChannel(channel);
    channel = sb.channel("private-chat-messages")
      .on("postgres_changes", {event:"INSERT", schema:"public", table:"messages"}, () => {
        loadMessages().catch(e => showError("chatError", e.message));
      }).subscribe();
  }
  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault(); showError("loginError", "");
    $("loginBtn").disabled = true; $("loginBtn").textContent = "Logging in…";
    try {
      const {data, error} = await sb.auth.signInWithPassword({email:$("email").value.trim(), password:$("password").value});
      if (error) throw error;
      await startChat(data.user);
    } catch(err) { showError("loginError", err.message); }
    finally { $("loginBtn").disabled = false; $("loginBtn").textContent = "Login"; }
  });
  $("logoutBtn").addEventListener("click", async () => {
    if (channel) { await sb.removeChannel(channel); channel = null; }
    await sb.auth.signOut(); currentUser = null; showView(false);
  });
  $("sendForm").addEventListener("submit", async (e) => {
    e.preventDefault(); showError("chatError", "");
    const text = $("messageInput").value.trim();
    if (!text || !currentUser) return;
    const btn = $("sendForm").querySelector("button"); btn.disabled = true;
    try {
      const {error} = await sb.from("messages").insert({sender_id:currentUser.id, message:text});
      if (error) throw error;
      $("messageInput").value = "";
      await loadMessages();
    } catch(err) { showError("chatError", err.message); }
    finally { btn.disabled = false; }
  });
  $("photoInput").addEventListener("change", async (e) => {
    const file = e.target.files?.[0]; if (!file || !currentUser) return;
    showError("chatError", "");
    const allowed = ["image/jpeg","image/png","image/webp"];
    if (!allowed.includes(file.type)) { showError("chatError", "Choose a JPG, PNG or WEBP image."); e.target.value=""; return; }
    if (file.size > 5*1024*1024) { showError("chatError", "Photo must be 5 MB or smaller."); e.target.value=""; return; }
    try {
      const ext = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
      const path = currentUser.id + "/" + crypto.randomUUID() + "." + ext;
      const {error:uploadError} = await sb.storage.from("chat-photos").upload(path, file, {contentType:file.type, upsert:false});
      if (uploadError) throw uploadError;
      const {error:insertError} = await sb.from("messages").insert({sender_id:currentUser.id, image_path:path});
      if (insertError) throw insertError;
      await loadMessages();
    } catch(err) { showError("chatError", err.message); }
    finally { e.target.value = ""; }
  });
  if (setupClient()) {
    sb.auth.getSession().then(({data}) => {
      if (data.session) startChat(data.session.user);
    });
  }
  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();
