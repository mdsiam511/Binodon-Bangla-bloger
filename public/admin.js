(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let items=[];
  const msg = (text, bad=false) => { $('message').textContent=text; $('message').style.color=bad?'#fda4af':'#fbbf24'; };
  async function api(path, options={}) {
    const r=await fetch('/api/'+path,{credentials:'same-origin',...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});
    const d=await r.json().catch(()=>({})); if(!r.ok) throw new Error(d.error||`Request failed (${r.status})`); return d;
  }
  function showDashboard(){ $('login').classList.add('hidden'); $('dashboard').classList.remove('hidden'); loadItems(); }
  async function check(){ try{const r=await api('auth/me'); if(r.user?.role==='ADMIN') showDashboard();}catch(e){} }
  $('loginForm').onsubmit=async e=>{e.preventDefault();try{const r=await api('auth/login',{method:'POST',body:JSON.stringify({email:$('email').value,password:$('password').value})});if(r.user.role!=='ADMIN')throw new Error('এই অ্যাকাউন্টটি Admin নয়।');msg('Login successful');showDashboard();}catch(err){msg(err.message,true);}};
  $('bootstrapForm').onsubmit=async e=>{e.preventDefault();try{const r=await api('admin/bootstrap',{method:'POST',body:JSON.stringify({setupSecret:$('setupSecret').value,username:$('adminUser').value,email:$('adminEmail').value,password:$('adminPassword').value})});msg(r.message||'Admin created.');showDashboard();}catch(err){msg(err.message,true);}};
  $('logout').onclick=async()=>{await api('auth/logout',{method:'POST'});$('dashboard').classList.add('hidden');$('login').classList.remove('hidden');msg('Logged out.');};
  function resetForm(){ $('contentForm').reset();$('contentId').value='';$('sortOrder').value='0';$('published').checked=true;$('formTitle').textContent='নতুন কনটেন্ট যোগ করুন'; }
  $('reset').onclick=resetForm;
  $('contentForm').onsubmit=async e=>{
    e.preventDefault(); const id=$('contentId').value;
    const b={type:$('type').value,title:$('title').value,image:$('image').value,badge:$('badge').value,author:$('author').value,genre:$('genre').value,targetUrl:$('targetUrl').value,sortOrder:Number($('sortOrder').value||0),description:$('description').value,summary:$('summary').value,body:$('body').value,published:$('published').checked};
    try{if(id){delete b.type;await api(`admin/content/${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify(b)});}else await api('admin/content',{method:'POST',body:JSON.stringify(b)});msg('Content saved.');resetForm();await loadItems();}catch(err){msg(err.message,true);}
  };
  $('chapterForm').onsubmit=async e=>{e.preventDefault();try{await api('admin/chapters',{method:'POST',body:JSON.stringify({contentId:$('chapterNovel').value,title:$('chapterTitle').value,body:$('chapterBody').value})});msg('Chapter added.');$('chapterForm').reset();await loadItems();}catch(err){msg(err.message,true);}};
  async function loadItems(){try{const r=await api('admin/content');items=r.items;renderItems();}catch(e){msg(e.message,true);}}
  function renderItems(){
    $('items').innerHTML=items.map(x=>`<div class="item"><div style="flex:1"><strong>${esc(x.title)}</strong><br><small>${esc(x.type)} · ${x.published?'Published':'Draft'} · ${x.chapters?.length||0} chapter(s)</small>${(x.chapters||[]).map(ch=>`<div style="margin:8px 0 0 12px"><small>• ${esc(ch.title)}</small> <button class="btn danger" style="padding:3px 8px;font-size:12px" data-chapter-delete="${esc(ch.id)}">Remove chapter</button></div>`).join('')}</div><div><button class="btn secondary" data-edit="${esc(x.id)}">Edit</button> <button class="btn danger" data-delete="${esc(x.id)}">Delete</button></div></div>`).join('')||'<p>কোনো কনটেন্ট নেই।</p>';
    $('chapterNovel').innerHTML=items.filter(x=>x.type==='NOVEL').map(x=>`<option value="${esc(x.id)}">${esc(x.title)}</option>`).join('');
    $('items').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>edit(b.dataset.edit));
    $('items').querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>remove(b.dataset.delete));
    $('items').querySelectorAll('[data-chapter-delete]').forEach(b=>b.onclick=()=>removeChapter(b.dataset.chapterDelete));
  }
  function edit(id){const x=items.find(i=>i.id===id);if(!x)return;$('contentId').value=x.id;$('type').value=x.type;$('type').disabled=true;for(const k of ['title','image','badge','author','genre','targetUrl','sortOrder','description','summary','body'])$(k).value=x[k]??'';$('published').checked=x.published;$('formTitle').textContent='কনটেন্ট সম্পাদনা';window.scrollTo({top:0,behavior:'smooth'});}
  async function remove(id){if(!confirm('এই কনটেন্ট এবং এর অধ্যায়গুলো মুছে ফেলবেন?'))return;try{await api(`admin/content/${encodeURIComponent(id)}`,{method:'DELETE'});msg('Content deleted.');resetForm();await loadItems();}catch(e){msg(e.message,true);}}
  async function removeChapter(id){if(!confirm('এই অধ্যায় মুছে ফেলবেন?'))return;try{await api(`admin/chapters/${encodeURIComponent(id)}`,{method:'DELETE'});msg('Chapter deleted.');await loadItems();}catch(e){msg(e.message,true);}}
  $('type').addEventListener('change',()=>{});
  $('reset').addEventListener('click',()=>{$('type').disabled=false;});
  $('contentForm').addEventListener('submit',()=>{setTimeout(()=>$('type').disabled=false,100);});
  check();
})();
