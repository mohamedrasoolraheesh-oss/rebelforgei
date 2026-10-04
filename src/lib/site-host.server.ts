// Server-only helpers for hosting released ForgeAI sites at public URLs.
export const SITE_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};

export const MAX_RECORDS_PER_SITE = 2000;
export const MAX_RECORD_BYTES = 16_000;

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Returns the project if it has a live release, otherwise null. */
export async function liveProject(projectId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return null;
  const db = await admin();
  const { data: release } = await db
    .from("deployments")
    .select("id")
    .eq("project_id", projectId)
    .eq("status", "live")
    .limit(1)
    .maybeSingle();
  if (!release) return null;
  const { data: project } = await db
    .from("projects")
    .select("id, name, user_id")
    .eq("id", projectId)
    .maybeSingle();
  return project ? { db, project } : null;
}

export function sdkScript(projectId: string, origin: string) {
  const api = `${origin}/api/public/sites/${projectId}/data`;
  return `<script>(function(){var API=${JSON.stringify(api)};
function S(){var d={};return{getItem:function(k){return k in d?d[k]:null},setItem:function(k,v){d[k]=String(v)},removeItem:function(k){delete d[k]},clear:function(){d={}},key:function(i){return Object.keys(d)[i]||null},get length(){return Object.keys(d).length}}}
try{window.localStorage.length}catch(e){try{Object.defineProperty(window,"localStorage",{value:S()});Object.defineProperty(window,"sessionStorage",{value:S()})}catch(_){}}
function add(c,data){return fetch(API,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({collection:String(c),data:data})}).then(function(r){return r.json()})}
function list(c){return fetch(API+"?collection="+encodeURIComponent(String(c))).then(function(r){return r.json()}).then(function(j){return j.records||[]})}
window.forge={add:add,list:list};
document.addEventListener("submit",function(ev){var f=ev.target;if(!f||f.tagName!=="FORM"||f.hasAttribute("data-forge-ignore"))return;ev.preventDefault();var o={};new FormData(f).forEach(function(v,k){o[k]=typeof v==="string"?v:"[file]"});var name=f.getAttribute("name")||f.id||"submissions";
add(name,o).then(function(r){if(r&&r.ok){f.reset();var m=document.createElement("p");m.textContent="Saved \u2713";m.style.cssText="color:#16a34a;font:600 14px sans-serif;margin-top:8px";f.appendChild(m);setTimeout(function(){m.remove()},3000)}else{alert((r&&r.error)||"Could not save")}}).catch(function(){alert("Could not save — check your connection")})},true);
})();</script>`;
}
