
const SAT_SUPABASE_URL = 'https://aeackhrplfzcdjtsfnfu.supabase.co';
const SAT_SUPABASE_KEY = 'sb_publishable_LqdVJ63IGx3Gl0VL5ZkD5w_cCeryJFt';
const SAT_AUTH_STORAGE = 'sat_master_auth_v1';
const SAT_LOGIN_DOMAIN = 'satmaster.invalid';

let satAuth = {
  session: null,
  profile: null
};

function normalizeLoginName(value){
  return String(value || '').trim().toLowerCase();
}

function loginEmailFromUsername(username){
  const u = normalizeLoginName(username);
  if(!/^[a-z0-9._-]{3,40}$/.test(u)) throw new Error('Нэвтрэх нэр 3–40 тэмдэгттэй, латин үсэг/тоо/._- ашиглана.');
  return u + '@' + SAT_LOGIN_DOMAIN;
}

function saveAuthSession(session){
  satAuth.session = session || null;
  if(session) localStorage.setItem(SAT_AUTH_STORAGE, JSON.stringify(session));
  else localStorage.removeItem(SAT_AUTH_STORAGE);
}

function loadStoredSession(){
  try{
    const raw = localStorage.getItem(SAT_AUTH_STORAGE);
    return raw ? JSON.parse(raw) : null;
  }catch{
    return null;
  }
}

async function authEndpoint(path, options={}){
  const headers = {
    'apikey': SAT_SUPABASE_KEY,
    'Content-Type':'application/json',
    ...(options.headers || {})
  };
  const res = await fetch(SAT_SUPABASE_URL + path, {...options, headers});
  const text = await res.text();
  let data = null;
  try{ data = text ? JSON.parse(text) : null; }catch{ data = text; }
  if(!res.ok){
    const msg = data?.msg || data?.message || data?.error_description || data?.error || 'Auth request failed';
    throw new Error(msg);
  }
  return data;
}

async function restEndpoint(path, options={}){
  const session = await ensureAuthSession();
  if(!session?.access_token) throw new Error('Нэвтрээгүй байна.');
  const headers = {
    'apikey': SAT_SUPABASE_KEY,
    'Authorization':'Bearer ' + session.access_token,
    'Content-Type':'application/json',
    ...(options.headers || {})
  };
  const res = await fetch(SAT_SUPABASE_URL + '/rest/v1/' + path, {...options, headers});
  const text = await res.text();
  let data = null;
  try{ data = text ? JSON.parse(text) : null; }catch{ data = text; }
  if(res.status === 401){
    await clearAuth();
    throw new Error('Session дууссан. Дахин нэвтэрнэ үү.');
  }
  if(!res.ok){
    const msg = data?.message || data?.hint || data?.details || 'Database request failed';
    throw new Error(msg);
  }
  return data;
}

async function refreshAuthSession(){
  const current = satAuth.session || loadStoredSession();
  if(!current?.refresh_token) return null;
  const data = await authEndpoint('/auth/v1/token?grant_type=refresh_token',{
    method:'POST',
    body:JSON.stringify({refresh_token:current.refresh_token})
  });
  if(data?.access_token){
    data.expires_at_ms = Date.now() + ((data.expires_in || 3600) * 1000);
    saveAuthSession(data);
    return data;
  }
  return null;
}

async function ensureAuthSession(){
  let session = satAuth.session || loadStoredSession();
  if(!session) return null;
  satAuth.session = session;
  const expires = session.expires_at_ms || 0;
  if(expires && expires - Date.now() < 60_000){
    try{ session = await refreshAuthSession(); }
    catch{ await clearAuth(); return null; }
  }
  return session;
}

async function fetchOwnProfile(){
  const session = await ensureAuthSession();
  const userId = session?.user?.id;
  if(!userId) return null;
  const rows = await restEndpoint('profiles?select=id,username,display_name,role,created_at&id=eq.' + encodeURIComponent(userId) + '&limit=1');
  satAuth.profile = Array.isArray(rows) ? rows[0] || null : null;
  return satAuth.profile;
}

async function loginSatMaster(){
  const usernameEl = document.getElementById('loginUsername');
  const passwordEl = document.getElementById('loginPassword');
  const errorEl = document.getElementById('loginError');
  const submit = document.getElementById('loginSubmit');
  const username = normalizeLoginName(usernameEl?.value);
  const password = String(passwordEl?.value || '');

  if(errorEl) errorEl.textContent = '';
  if(!username || !password){
    if(errorEl) errorEl.textContent = 'Нэвтрэх нэр болон нууц үгээ оруулна уу.';
    return;
  }

  try{
    if(submit){ submit.disabled = true; submit.textContent = 'Нэвтэрч байна…'; }
    const email = loginEmailFromUsername(username);
    const data = await authEndpoint('/auth/v1/token?grant_type=password',{
      method:'POST',
      body:JSON.stringify({email,password})
    });
    data.expires_at_ms = Date.now() + ((data.expires_in || 3600) * 1000);
    saveAuthSession(data);
    await fetchOwnProfile();
    closeAuth();
    if(passwordEl) passwordEl.value = '';
    await updateAuthUI();
    await loadAccountDashboard();
    if(satAuth.profile?.role === 'teacher') await loadTeacherDashboard();
  }catch(err){
    if(errorEl) errorEl.textContent = err?.message === 'Invalid login credentials'
      ? 'Нэвтрэх нэр эсвэл нууц үг буруу байна.'
      : (err?.message || 'Нэвтрэх үед алдаа гарлаа.');
  }finally{
    if(submit){ submit.disabled = false; submit.textContent = 'Нэвтрэх'; }
  }
}

async function clearAuth(){
  satAuth.session = null;
  satAuth.profile = null;
  localStorage.removeItem(SAT_AUTH_STORAGE);
  updateAuthUI();
}

async function logoutSatMaster(){
  const session = satAuth.session || loadStoredSession();
  try{
    if(session?.access_token){
      await authEndpoint('/auth/v1/logout',{
        method:'POST',
        headers:{'Authorization':'Bearer ' + session.access_token},
        body:'{}'
      });
    }
  }catch{}
  await clearAuth();
  if(typeof showPage === 'function') showPage('home');
}

function openAuth(){
  const modal = document.getElementById('authOverlay');
  if(!modal) return;
  modal.hidden = false;
  modal.classList.add('active');
  setTimeout(()=>document.getElementById('loginUsername')?.focus(),30);
}

function closeAuth(){
  const modal = document.getElementById('authOverlay');
  if(!modal) return;
  modal.classList.remove('active');
  modal.hidden = true;
  const error = document.getElementById('loginError');
  if(error) error.textContent = '';
}

function escapeAuthHtml(value){
  return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}

async function updateAuthUI(){
  const loginBtn = document.getElementById('authLoginBtn');
  const userBox = document.getElementById('authUserBox');
  const name = document.getElementById('authUserName');
  const role = document.getElementById('authRoleBadge');
  const teacherBtn = document.getElementById('teacherDashboardBtn');

  const session = await ensureAuthSession();
  if(session && !satAuth.profile){
    try{ await fetchOwnProfile(); }catch{}
  }

  const logged = !!(session && satAuth.profile);
  if(loginBtn) loginBtn.hidden = logged;
  if(userBox) userBox.hidden = !logged;

  if(logged){
    if(name) name.textContent = satAuth.profile.display_name || satAuth.profile.username;
    if(role) role.textContent = satAuth.profile.role === 'teacher' ? 'TEACHER' : 'STUDENT';
    if(role) role.className = 'authRoleBadge ' + (satAuth.profile.role === 'teacher' ? 'teacher' : 'student');
    if(teacherBtn) teacherBtn.hidden = satAuth.profile.role !== 'teacher';
  }else{
    if(teacherBtn) teacherBtn.hidden = true;
  }
}

async function loadAccountDashboard(){
  const host = document.getElementById('accountResults');
  const title = document.getElementById('accountWelcome');
  if(!host) return;
  if(!satAuth.profile){
    host.innerHTML = '<div class="emptyState">Нэвтэрсний дараа test result энд хадгалагдана.</div>';
    if(title) title.textContent = 'Миний SAT';
    return;
  }
  if(title) title.textContent = (satAuth.profile.display_name || satAuth.profile.username) + ' · Миний SAT';
  try{
    const rows = await restEndpoint('test_results?select=id,test_title,difficulty,rw_correct,rw_total,math_correct,math_total,estimated_score,accuracy,completed_at&order=completed_at.desc&limit=20');
    if(!Array.isArray(rows) || !rows.length){
      host.innerHTML = '<div class="emptyState">Одоогоор хадгалсан test result алга. Test Pack эсвэл Mock SAT өгөөд үзээрэй.</div>';
      return;
    }
    host.innerHTML = rows.map(r=>{
      const date = r.completed_at ? new Date(r.completed_at).toLocaleDateString('mn-MN') : '';
      const score = r.estimated_score ? r.estimated_score : Math.round(Number(r.accuracy || 0)) + '%';
      return '<article class="accountResultCard"><div><span class="eyebrow">'+escapeAuthHtml(r.difficulty || 'PRACTICE')+'</span><h3>'+escapeAuthHtml(r.test_title || 'SAT Practice')+'</h3><p>'+date+'</p></div><div class="accountResultScore">'+escapeAuthHtml(score)+'</div></article>';
    }).join('');
  }catch(err){
    host.innerHTML = '<div class="emptyState">Result ачаалж чадсангүй: '+escapeAuthHtml(err.message)+'</div>';
  }
}

async function loadTeacherDashboard(){
  const studentsHost = document.getElementById('teacherStudents');
  const resultsHost = document.getElementById('teacherResults');
  const countHost = document.getElementById('teacherStudentCount');
  if(!studentsHost || !resultsHost) return;

  if(satAuth.profile?.role !== 'teacher'){
    studentsHost.innerHTML = '<div class="emptyState">Teacher эрх шаардлагатай.</div>';
    resultsHost.innerHTML = '';
    return;
  }

  try{
    const [profiles,results] = await Promise.all([
      restEndpoint('profiles?select=id,username,display_name,role,created_at&role=eq.student&order=created_at.asc'),
      restEndpoint('test_results?select=id,user_id,test_title,difficulty,rw_correct,rw_total,math_correct,math_total,estimated_score,accuracy,completed_at&order=completed_at.desc&limit=100')
    ]);

    const studentRows = Array.isArray(profiles) ? profiles : [];
    const resultRows = Array.isArray(results) ? results : [];
    const byId = Object.fromEntries(studentRows.map(s=>[s.id,s]));

    if(countHost) countHost.textContent = String(studentRows.length);

    studentsHost.innerHTML = studentRows.length ? studentRows.map(s=>{
      const mine = resultRows.filter(r=>r.user_id===s.id);
      const last = mine[0];
      return '<div class="teacherStudentRow"><div><b>'+escapeAuthHtml(s.display_name || s.username)+'</b><span>@'+escapeAuthHtml(s.username)+'</span></div><div><b>'+mine.length+'</b><span>tests</span></div><div><b>'+(last ? escapeAuthHtml(last.estimated_score || Math.round(Number(last.accuracy||0))+'%') : '—')+'</b><span>latest</span></div></div>';
    }).join('') : '<div class="emptyState">Student account одоогоор алга.</div>';

    resultsHost.innerHTML = resultRows.length ? resultRows.slice(0,30).map(r=>{
      const s = byId[r.user_id];
      const who = s ? (s.display_name || s.username) : 'Student';
      const date = r.completed_at ? new Date(r.completed_at).toLocaleString('mn-MN') : '';
      return '<div class="teacherResultRow"><div><b>'+escapeAuthHtml(who)+'</b><span>'+escapeAuthHtml(r.test_title || 'SAT Practice')+'</span></div><div><b>'+escapeAuthHtml(r.estimated_score || Math.round(Number(r.accuracy||0))+'%')+'</b><span>'+escapeAuthHtml(date)+'</span></div></div>';
    }).join('') : '<div class="emptyState">Test result одоогоор алга.</div>';
  }catch(err){
    studentsHost.innerHTML = '<div class="emptyState">Teacher dashboard ачаалж чадсангүй: '+escapeAuthHtml(err.message)+'</div>';
    resultsHost.innerHTML = '';
  }
}

async function openAccountPage(){
  if(!satAuth.profile){ openAuth(); return; }
  if(typeof showPage === 'function') showPage('account');
  await loadAccountDashboard();
}

async function openTeacherPage(){
  if(!satAuth.profile){ openAuth(); return; }
  if(satAuth.profile.role !== 'teacher') return;
  if(typeof showPage === 'function') showPage('teacher');
  await loadTeacherDashboard();
}

async function saveTestResult(payload){
  try{
    const session = await ensureAuthSession();
    if(!session?.user?.id || !satAuth.profile) return false;
    await restEndpoint('test_results',{
      method:'POST',
      headers:{'Prefer':'return=minimal'},
      body:JSON.stringify({
        user_id:session.user.id,
        test_key:String(payload.test_key || 'practice'),
        test_title:String(payload.test_title || 'SAT Practice'),
        difficulty:payload.difficulty || null,
        rw_correct:Number(payload.rw_correct || 0),
        rw_total:Number(payload.rw_total || 0),
        math_correct:Number(payload.math_correct || 0),
        math_total:Number(payload.math_total || 0),
        estimated_score:payload.estimated_score == null ? null : Number(payload.estimated_score),
        accuracy:payload.accuracy == null ? null : Number(payload.accuracy)
      })
    });
    loadAccountDashboard();
    if(satAuth.profile.role === 'teacher') loadTeacherDashboard();
    return true;
  }catch(err){
    console.warn('Result save failed:',err);
    return false;
  }
}

async function syncLearningProgress(){
  try{
    const session = await ensureAuthSession();
    if(!session?.user?.id || !satAuth.profile) return;
    const lessons = ['basics','setup','math','english','desmos','strategy','testday'].filter(k=>localStorage.getItem('sat_lesson_'+k)==='1');
    await restEndpoint('learning_progress?on_conflict=user_id',{
      method:'POST',
      headers:{'Prefer':'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify({
        user_id:session.user.id,
        completed_lessons:lessons,
        last_page:document.querySelector('.page.active')?.id || 'home',
        updated_at:new Date().toISOString()
      })
    });
  }catch(err){
    console.warn('Progress sync failed:',err);
  }
}

document.addEventListener('DOMContentLoaded',async()=>{
  const stored = loadStoredSession();
  if(stored) satAuth.session = stored;
  await updateAuthUI();
  if(satAuth.profile){
    await loadAccountDashboard();
    if(satAuth.profile.role === 'teacher') await loadTeacherDashboard();
  }

  document.getElementById('loginPassword')?.addEventListener('keydown',e=>{
    if(e.key === 'Enter') loginSatMaster();
  });
});
